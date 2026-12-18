import {
  type BufferGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  SRGBColorSpace,
  Texture,
} from "three";

/** A photo texture plus its pixels, so geometry can be shaped from it. */
export interface Surface {
  texture: Texture;
  /** Same image without colour management, used as a bump map. */
  detail: Texture;
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
}

export async function loadSurface(src: string): Promise<Surface> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Food surface sampling is unavailable");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  const detail = texture.clone();
  detail.colorSpace = NoColorSpace;
  detail.needsUpdate = true;
  return {
    texture,
    detail,
    pixels,
    width: canvas.width,
    height: canvas.height,
  };
}

/** Channel value (0–1) at uv, with v pointing up. */
export function sample(
  surface: Surface,
  u: number,
  v: number,
  channel: number,
) {
  const x = Math.min(
    surface.width - 1,
    Math.max(0, Math.round(u * (surface.width - 1))),
  );
  const y = Math.min(
    surface.height - 1,
    Math.max(0, Math.round((1 - v) * (surface.height - 1))),
  );
  return surface.pixels[(y * surface.width + x) * 4 + channel] / 255;
}

/** Drop degenerate triangles and unused vertices, keeping material groups. */
export function compactGeometry<T extends BufferGeometry>(geometry: T): T {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  const index = geometry.index;
  if (!index) return geometry;
  const source = index.array;
  const groups = geometry.groups.length
    ? [...geometry.groups]
    : [{ start: 0, count: source.length, materialIndex: 0 }];

  const remap = new Map<number, number>();
  const positions: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  geometry.clearGroups();
  for (const group of groups) {
    const groupStart = indices.length;
    for (let i = group.start; i < group.start + group.count; i += 3) {
      const a = source[i];
      const b = source[i + 1];
      const c = source[i + 2];
      const abx = position.getX(b) - position.getX(a);
      const aby = position.getY(b) - position.getY(a);
      const abz = position.getZ(b) - position.getZ(a);
      const acx = position.getX(c) - position.getX(a);
      const acy = position.getY(c) - position.getY(a);
      const acz = position.getZ(c) - position.getZ(a);
      const area =
        (aby * acz - abz * acy) ** 2 +
        (abz * acx - abx * acz) ** 2 +
        (abx * acy - aby * acx) ** 2;
      if (area < 1e-18) continue;
      for (const v of [a, b, c]) {
        let mapped = remap.get(v);
        if (mapped === undefined) {
          mapped = positions.length / 3;
          remap.set(v, mapped);
          positions.push(position.getX(v), position.getY(v), position.getZ(v));
          uvs.push(uv.getX(v), uv.getY(v));
          if (normal)
            normals.push(normal.getX(v), normal.getY(v), normal.getZ(v));
        }
        indices.push(mapped);
      }
    }
    if (indices.length > groupStart) {
      geometry.addGroup(
        groupStart,
        indices.length - groupStart,
        group.materialIndex,
      );
    }
  }

  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  if (normal)
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  else geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Procedural pita/bun crumb with a matching bump map. */
export function breadMaterial(toasted = false) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const hash = (x: number, y: number) => {
    const n = 43758.5453 * Math.sin(127.1 * x + 311.7 * y + 431);
    return n - Math.floor(n);
  };
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    return MathUtils.lerp(
      MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), sx),
      MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx),
      fy * fy * (3 - 2 * fy),
    );
  };
  const light = toasted ? [234, 205, 142] : [214, 171, 113];
  const dark = toasted ? [136, 65, 22] : [119, 72, 32];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (size * y + x) * 4;
      const broad = noise(x / 21, y / 21);
      const fine = noise(x / 6, y / 6);
      const grain = hash(x, y);
      const char = toasted
        ? Math.max(0, (0.55 * broad + 0.45 * fine - 0.52) * 3)
        : Math.max(0, (broad - 0.48) * 2.1);
      const pore = toasted ? 0 : 0.24 * Number(grain > 0.93);
      for (let c = 0; c < 3; c++) {
        data[i + c] =
          MathUtils.lerp(light[c], dark[c], Math.min(1, char)) *
          (0.92 + 0.08 * grain - pore);
      }
      data[i + 3] = 255;
    }
  }
  const map = new DataTexture(data, size, size);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const bump = map.clone();
  bump.colorSpace = NoColorSpace;
  bump.needsUpdate = true;
  return new MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: toasted ? 0.022 : 0.038,
    roughness: toasted ? 0.52 : 0.9,
    envMapIntensity: 0.1,
    side: DoubleSide,
  });
}

/** Material that keeps a photo's own lighting and cuts out its alpha. */
export function photoMaterial(
  surface: Surface,
  roughness = 0.6,
  clearcoat = 0.05,
) {
  return new MeshPhysicalMaterial({
    map: surface.texture,
    color: 0x444444,
    toneMapped: false,
    bumpMap: surface.detail,
    bumpScale: 0.009,
    roughness,
    metalness: 0,
    specularIntensity: 0.14,
    alphaTest: 0.32,
    alphaToCoverage: true,
    clearcoat,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.05,
    emissiveMap: surface.texture,
    emissive: 0xffffff,
    emissiveIntensity: 0.78,
  });
}

/**
 * Inflate a cut-out photo into a closed, pillowy volume: thick in the middle,
 * thin at the silhouette edge.
 */
export function sculptedVolume(
  surface: Surface,
  width: number,
  depth: number,
  columns = 100,
) {
  const height = (width * surface.height) / surface.width;
  const rows = Math.max(14, Math.round((columns * height) / width));
  const stride = columns + 1;
  const count = stride * (rows + 1);
  const distance = new Float32Array(count);
  const solid = new Uint8Array(count);

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const i = r * stride + c;
      solid[i] = Number(sample(surface, c / columns, r / rows, 3) > 0.42);
      distance[i] = solid[i] && c && r && c < columns && r < rows ? columns : 0;
    }
  }
  // Two-pass distance transform from the silhouette edge.
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= columns; c++) {
      const i = r * stride + c;
      distance[i] = Math.min(
        distance[i],
        distance[i - 1] + 1,
        distance[i - stride] + 1,
      );
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      const i = r * stride + c;
      distance[i] = Math.min(
        distance[i],
        distance[i + 1] + 1,
        distance[i + stride] + 1,
      );
    }
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  for (let side = 0; side < 2; side++) {
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= columns; c++) {
        const u = c / columns;
        const v = r / rows;
        const swell = Math.sin(
          (Math.min(1, distance[r * stride + c] / (0.13 * columns)) * Math.PI) /
            2,
        );
        const relief = (sample(surface, u, v, 0) - 0.4) * 0.055 * swell;
        const z =
          side === 0
            ? depth * (0.06 + 0.48 * swell) + relief
            : -depth * (0.06 + 0.52 * swell);
        positions.push((u - 0.5) * width, (v - 0.5) * height, z);
        uvs.push(u, v);
      }
    }
  }

  const indices: number[] = [];
  const edges = new Map<string, [number, number]>();
  const toggleEdge = (a: number, b: number) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (edges.has(key)) edges.delete(key);
    else edges.set(key, [a, b]);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = a + stride;
      const e = d + 1;
      if (solid[a] || solid[b] || solid[d] || solid[e]) {
        indices.push(a, b, e, a, e, d);
        toggleEdge(a, b);
        toggleEdge(b, e);
        toggleEdge(e, d);
        toggleEdge(d, a);
      }
    }
  }
  const front = indices.length;
  for (let i = 0; i < front; i += 3) {
    indices.push(
      indices[i] + count,
      indices[i + 2] + count,
      indices[i + 1] + count,
    );
  }
  // Stitch the open boundary of front and back into a side wall.
  for (const [a, b] of edges.values()) {
    indices.push(a, a + count, b, b, a + count, b + count);
  }

  const geometry = new Geometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return compactGeometry(geometry);
}
