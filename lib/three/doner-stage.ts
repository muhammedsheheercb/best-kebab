import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  type BufferGeometry as BufferGeometryType,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LatheGeometry,
  LinearFilter,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  Scene,
  ShaderChunk,
  ShadowMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { loadSurface, type Surface, sample } from "./surface";

export interface DonerStage {
  /**
   * @param time seconds of spin
   * @param progress how far the spit has scrolled through the viewport, 0–1
   * @param pointerX pointer over the spit, −1…1
   * @param pointerY pointer over the spit, −1…1
   * @param width canvas CSS width
   * @param height canvas CSS height
   * @param still reduced motion
   */
  draw(
    time: number,
    progress: number,
    pointerX: number,
    pointerY: number,
    width: number,
    height: number,
    still: boolean,
  ): void;
  dispose(): void;
}

const aborted = () => new DOMException("Cancelled", "AbortError");

/** Brushed steel with fine horizontal grain. */
function brushedSteel() {
  const data = new Uint8Array(128 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const i = (128 * y + x) * 4;
      const v = 172 + 12 * Math.sin(24.1 * y) + 3 * Math.sin(3.1 * x + 7.3 * y);
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const map = new DataTexture(data, 128, 128);
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  return new MeshStandardMaterial({
    map,
    color: 0xc9ced2,
    metalness: 0.96,
    roughness: 0.31,
  });
}

/** Glowing ceramic burner tile with a staggered hole pattern. */
function burnerTexture() {
  const data = new Uint8Array(128 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const i = (128 * y + x) * 4;
      const hx = ((x + (Math.floor(y / 8) % 2) * 4) % 8) - 4;
      const hy = (y % 8) - 4;
      const glow =
        Math.sqrt(hx * hx + hy * hy) < 1.8
          ? 0.2
          : 0.78 + 0.17 * Math.sin(0.21 * x) * Math.sin(0.17 * y);
      data[i] = 255 * glow;
      data[i + 1] = 104 * glow;
      data[i + 2] = 29 * glow;
      data[i + 3] = 255;
    }
  }
  const map = new DataTexture(data, 128, 128);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Tapered, ridged cone of stacked meat wrapped in the roast photo. */
function donerGeometry(surface: Surface) {
  const rings = 240;
  const segments = 160;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    for (let s = 0; s <= segments; s++) {
      const u = s / segments;
      const theta = u * Math.PI * 2;
      const layer =
        v * Math.PI * 86 +
        0.48 * Math.sin(3 * theta + 12 * v) +
        0.22 * Math.sin(9 * theta - 5 * v);
      const ridges = 0.011 * Math.sin(layer) + 0.004 * Math.sin(2 * layer);
      const lumps =
        0.016 * Math.sin(7 * theta + 13 * v) +
        0.009 * Math.sin(19 * theta - 23 * v);
      const seamFade = Math.min(1, 35 * Math.min(u, 1 - u));
      const relief = (sample(surface, u, v, 0) - 0.45) * 0.025 * seamFade;
      const radius =
        0.43 +
        0.42 * v ** 0.65 +
        0.035 * Math.sin(v * Math.PI) +
        ridges +
        lumps +
        relief;
      const y = -1.66 + 3.32 * v + 0.016 * Math.sin(4 * theta + 9 * v);
      positions.push(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      uvs.push(u, v);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const a = (segments + 1) * r + s;
      const b = a + segments + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  // Caps.
  for (const top of [false, true]) {
    const centre = positions.length / 3;
    positions.push(0, top ? 1.674 : -1.67, 0);
    uvs.push(0.5, Number(top));
    const ring = top ? rings * (segments + 1) : 0;
    for (let s = 0; s < segments; s++) {
      if (top) indices.push(centre, ring + s + 1, ring + s);
      else indices.push(centre, ring + s, ring + s + 1);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Weld the normals across the texture seam.
  const normals = geometry.getAttribute("normal");
  const n = new Vector3();
  for (let r = 0; r <= rings; r++) {
    const first = (segments + 1) * r;
    const last = first + segments;
    n.set(
      normals.getX(first) + normals.getX(last),
      normals.getY(first) + normals.getY(last),
      normals.getZ(first) + normals.getZ(last),
    ).normalize();
    normals.setXYZ(first, n.x, n.y, n.z);
    normals.setXYZ(last, n.x, n.y, n.z);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

/** A doner turning on its spit in front of a vertical ceramic grill. */
export async function createDonerStage(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<DonerStage> {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const rotisserie = new Group();
  const spit = new Group();
  rotisserie.name = "doner-rotisserie";
  spit.name = "rotating-meat-and-skewer";
  scene.add(rotisserie);
  rotisserie.add(spit);

  const camera = new PerspectiveCamera(33, 1, 0.1, 30);
  camera.position.set(0.25, 0.55, 8.9);
  camera.lookAt(0, -0.03, 0);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.4;
  room.dispose();
  pmrem.dispose();

  const key = new DirectionalLight(0xfff0da, 2.6);
  key.position.set(-3, 4, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 15;
  key.shadow.bias = -3e-4;
  key.shadow.normalBias = 0.015;
  scene.add(key, new HemisphereLight(0xe7eef7, 0x25160d, 0.4));
  const rim = new DirectionalLight(0xd5e5ff, 1.5);
  rim.position.set(4, 2, -2);
  scene.add(rim);
  const heatLeft = new PointLight(0xff6825, 5, 6, 2);
  heatLeft.position.set(-0.98, 0.5, -0.3);
  rotisserie.add(heatLeft);
  const heatRight = new PointLight(0xff843c, 3, 5, 2);
  heatRight.position.set(0.98, -0.6, -0.3);
  rotisserie.add(heatRight);

  let surface: Surface | undefined;
  let burner: MeshStandardMaterial | undefined;
  let disposed = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    const geometries = new Set<BufferGeometryType>();
    const materials = new Set<Material>();
    const textures = new Set<Texture>();
    scene.traverse((object: Object3D) => {
      if (object instanceof Mesh) {
        geometries.add(object.geometry);
        const list: Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const m of list) materials.add(m);
      }
    });
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value);
      }
      material.dispose();
    }
    if (surface) {
      textures.add(surface.texture);
      textures.add(surface.detail);
    }
    for (const g of geometries) g.dispose();
    for (const t of textures) t.dispose();
    key.shadow.dispose();
    envTarget.dispose();
    renderer.dispose();
  };

  try {
    surface = await loadSurface("/images/doner-roasted-meat.webp");
    if (signal.aborted) throw aborted();
    surface.texture.wrapS = RepeatWrapping;
    surface.detail.wrapS = RepeatWrapping;

    const meat = new MeshPhysicalMaterial({
      map: surface.texture,
      bumpMap: surface.detail,
      bumpScale: 0.025,
      color: 0xc8c3bb,
      roughness: 0.67,
      metalness: 0,
      clearcoat: 0.11,
      clearcoatRoughness: 0.5,
      specularIntensity: 0.35,
      envMapIntensity: 0.45,
    });
    // Mirror-blend the photo across its wrap seam so it tiles invisibly.
    meat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `
        #include <common>
        vec4 donerSample(sampler2D sourceMap, vec2 uv) {
          uv.x = fract(uv.x);
          float edge = min(uv.x, 1.0 - uv.x);
          float blend = .5 * (1.0 - smoothstep(0.0, .045, edge));
          return mix(texture2D(sourceMap, uv), texture2D(sourceMap, vec2(1.0 - uv.x, uv.y)), blend);
        }
      `,
        )
        .replace(
          "#include <map_fragment>",
          ShaderChunk.map_fragment.replace(
            "texture2D( map, vMapUv )",
            "donerSample( map, vMapUv )",
          ),
        )
        .replace(
          "#include <bumpmap_pars_fragment>",
          ShaderChunk.bumpmap_pars_fragment.replaceAll(
            "texture2D( bumpMap,",
            "donerSample( bumpMap,",
          ),
        );
    };
    meat.customProgramCacheKey = () => "doner-seam-v1";

    const steel = brushedSteel();
    const darkSteel = new MeshStandardMaterial({
      color: 0x282a2d,
      roughness: 0.42,
      metalness: 0.9,
    });
    const chrome = new MeshStandardMaterial({
      color: 0xb7bfc7,
      metalness: 1,
      roughness: 0.22,
    });

    const add = (
      geometry: BufferGeometryType,
      material: Material,
      name: string,
      at: [number, number, number],
      parent: Group = rotisserie,
    ) => {
      const mesh = new Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(at[0], at[1], at[2]);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    add(donerGeometry(surface), meat, "layered-roasted-doner", [0, 0, 0], spit);
    add(
      new CylinderGeometry(0.025, 0.029, 4.55, 20),
      chrome,
      "steel-spindle",
      [0, 0.02, 0],
      spit,
    );
    add(
      new CylinderGeometry(0.33, 0.29, 0.055, 64),
      steel,
      "upper-meat-retainer",
      [0, 1.695, 0],
      spit,
    );
    add(
      new CylinderGeometry(0.41, 0.35, 0.055, 64),
      darkSteel,
      "lower-meat-support",
      [0, -1.69, 0],
      spit,
    );
    add(
      new CylinderGeometry(0.125, 0.145, 0.16, 40),
      chrome,
      "drive-collar",
      [0, -2.1, 0],
      spit,
    );
    add(
      new BoxGeometry(0.06, 0.11, 0.86),
      chrome,
      "retaining-fork",
      [0, 1.71, 0],
      spit,
    );
    add(
      new RoundedBoxGeometry(2.02, 3.87, 0.12, 2, 0.035),
      darkSteel,
      "recessed-grill-cabinet",
      [0, -0.015, -1.16],
    );
    for (const x of [-1.07, 1.07]) {
      add(
        new RoundedBoxGeometry(0.09, 3.98, 0.58, 2, 0.035),
        steel,
        "folded-steel-side",
        [x, -0.015, -0.94],
      );
      add(new BoxGeometry(0.035, 3.9, 0.035), chrome, "rolled-front-edge", [
        x + 0.035 * Math.sign(x),
        -0.015,
        -0.64,
      ]);
    }
    for (const y of [-2.01, 1.98]) {
      add(
        new RoundedBoxGeometry(2.2, 0.1, 0.58, 2, 0.03),
        steel,
        "grill-crossmember",
        [0, y, -0.94],
      );
    }

    const tiles = burnerTexture();
    burner = new MeshStandardMaterial({
      map: tiles,
      emissiveMap: tiles,
      emissive: 0xff9c57,
      emissiveIntensity: 1.3,
      roughness: 0.95,
    });
    for (let row = 0; row < 6; row++) {
      for (const x of [-0.48, 0.48]) {
        add(
          new RoundedBoxGeometry(0.87, 0.52, 0.075, 2, 0.025),
          burner,
          `ceramic-burner-${row}`,
          [x, -1.56 + 0.625 * row, -1.05],
        );
      }
    }

    const guard = new Group();
    guard.name = "wire-burner-guard";
    rotisserie.add(guard);
    for (let i = 0; i < 11; i++) {
      add(
        new CylinderGeometry(0.006, 0.006, 3.7, 6),
        darkSteel,
        "vertical-guard-wire",
        [-0.96 + 0.192 * i, -0.02, -0.86],
        guard,
      );
    }
    for (let i = 0; i < 7; i++) {
      add(
        new CylinderGeometry(0.009, 0.009, 1.98, 6),
        chrome,
        "horizontal-guard-wire",
        [0, -1.85 + 0.61 * i, -0.84],
        guard,
      ).rotation.z = Math.PI / 2;
    }

    const trayProfile = [
      [0, -0.04],
      [0.35, -0.04],
      [0.8, -0.015],
      [1.04, 0.02],
      [1.1, 0.085],
      [1.1, 0.1],
      [1.075, 0.1],
      [1.045, 0.06],
      [0.8, 0.014],
      [0.35, 0.006],
      [0, 0.006],
    ].map(([x, y]) => new Vector2(x, y));
    add(
      new LatheGeometry(trayProfile, 96),
      steel,
      "dished-drip-tray",
      [0, -1.97, 0.02],
    );
    add(
      new BoxGeometry(0.19, 0.09, 1.24),
      steel,
      "top-bearing-arm",
      [0, 2.14, -0.55],
    );
    add(
      new CylinderGeometry(0.085, 0.085, 0.15, 28),
      darkSteel,
      "top-bearing",
      [0, 2.14, 0],
    );

    const shadow = add(
      new PlaneGeometry(5, 4),
      new ShadowMaterial({ opacity: 0.23 }),
      "contact-shadow",
      [0, -2.24, 0],
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.castShadow = false;

    await renderer.compileAsync(scene, camera);
    if (signal.aborted) throw aborted();
  } catch (error) {
    dispose();
    throw error;
  }

  let lastWidth = 0;
  let lastHeight = 0;
  let easedX = 0;
  let easedY = 0;
  const glow = burner;

  return {
    draw(time, progress, pointerX, pointerY, width, height, still) {
      if (disposed || signal.aborted || !width || !height) return;
      if (lastWidth !== width || lastHeight !== height) {
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio, width < 300 ? 1.5 : 1.75),
        );
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        lastWidth = width;
        lastHeight = height;
      }
      easedX += ((still ? 0 : pointerX) - easedX) * 0.08;
      easedY += ((still ? 0 : pointerY) - easedY) * 0.08;
      rotisserie.rotation.set(
        0.035 * easedY,
        -0.27 + 0.1 * easedX + (still ? 0 : (progress - 0.5) * 0.12),
        0,
      );
      spit.rotation.y = 0.8 + (still ? 0 : 0.2 * time + 0.22 * progress);
      if (glow) {
        glow.emissiveIntensity = still
          ? 1.25
          : 1.25 + 0.035 * Math.sin(1.4 * time);
      }
      renderer.render(scene, camera);
    },
    dispose,
  };
}
