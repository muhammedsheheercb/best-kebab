import {
  ACESFilmicToneMapping,
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  type Material,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { burgerLayers, kebabSprite, pizzaSprite } from "@/lib/explode";
import type { ChapterKey } from "@/lib/site";
import {
  breadMaterial,
  compactGeometry,
  loadSurface,
  photoMaterial,
  type Surface,
  sample,
  sculptedVolume,
} from "./surface";

type Vec2 = [number, number];
type Vec3 = [number, number, number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const TAU = 2 * Math.PI;

const PIZZA_TEXTURES = {
  base: "/explode/pizza-3d/cheese-base.webp",
  pepperoni: "/explode/pizza-3d/pepperoni.webp",
  crumb: "/explode/pizza-3d/bread-crumb.webp",
  pepper: "/explode/pizza-3d/pepper-surface.webp",
  olive: "/explode/pizza-3d/olive-surface.webp",
  onion: "/explode/pizza-3d/onion-surface.webp",
} as const;

/* ---------------------------------------------------------------------------
 * Photo masks used when slicing a flat food photo into owned regions.
 * (Coordinates are fractions of the photo, y pointing down.)
 * ------------------------------------------------------------------------ */

function insidePolygon(x: number, y: number, polygon: Vec2[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

interface KebabRegion {
  name: string;
  depth: number;
  outline: Vec2[];
}

const KEBAB_REGIONS: KebabRegion[] = [
  {
    name: "pickled-pepper",
    depth: 0.16,
    outline: [
      [0.342, 0.276],
      [0.36, 0.242],
      [0.415, 0.205],
      [0.47, 0.155],
      [0.59, 0.106],
      [0.682, 0.074],
      [0.727, 0.067],
      [0.79, 0.012],
      [0.807, 0.007],
      [0.816, 0.021],
      [0.747, 0.094],
      [0.731, 0.137],
      [0.71, 0.173],
      [0.651, 0.207],
      [0.553, 0.243],
      [0.44, 0.284],
      [0.369, 0.292],
    ],
  },
  {
    name: "tomato-and-onion",
    depth: 0.13,
    outline: [
      [0.193, 0.534],
      [0.225, 0.489],
      [0.29, 0.454],
      [0.327, 0.402],
      [0.38, 0.355],
      [0.43, 0.297],
      [0.48, 0.274],
      [0.506, 0.315],
      [0.516, 0.37],
      [0.487, 0.418],
      [0.439, 0.464],
      [0.379, 0.501],
      [0.306, 0.532],
      [0.245, 0.572],
    ],
  },
  {
    name: "tomato-garlic-crown",
    depth: 0.13,
    outline: [
      [0.603, 0.188],
      [0.666, 0.158],
      [0.702, 0.127],
      [0.738, 0.13],
      [0.795, 0.171],
      [0.828, 0.204],
      [0.845, 0.256],
      [0.812, 0.282],
      [0.746, 0.288],
      [0.668, 0.259],
    ],
  },
  {
    name: "red-cabbage-folds",
    depth: 0.09,
    outline: [
      [0.757, 0.142],
      [0.797, 0.123],
      [0.844, 0.14],
      [0.858, 0.17],
      [0.906, 0.186],
      [0.926, 0.218],
      [0.899, 0.244],
      [0.93, 0.266],
      [0.904, 0.291],
      [0.852, 0.267],
      [0.827, 0.205],
    ],
  },
  {
    name: "lettuce-upper",
    depth: 0.09,
    outline: [
      [0.17, 0.429],
      [0.209, 0.355],
      [0.262, 0.293],
      [0.325, 0.25],
      [0.392, 0.256],
      [0.44, 0.275],
      [0.449, 0.304],
      [0.405, 0.328],
      [0.358, 0.35],
      [0.303, 0.39],
      [0.271, 0.451],
      [0.229, 0.463],
    ],
  },
  {
    name: "lettuce-lower",
    depth: 0.08,
    outline: [
      [0.103, 0.59],
      [0.145, 0.535],
      [0.174, 0.479],
      [0.215, 0.45],
      [0.271, 0.442],
      [0.256, 0.483],
      [0.22, 0.531],
      [0.233, 0.553],
      [0.293, 0.55],
      [0.315, 0.588],
      [0.271, 0.624],
      [0.198, 0.649],
      [0.17, 0.688],
      [0.137, 0.675],
      [0.106, 0.646],
      [0.088, 0.615],
    ],
  },
  {
    name: "onion-and-cabbage",
    depth: 0.1,
    outline: [
      [0.507, 0.254],
      [0.564, 0.23],
      [0.604, 0.247],
      [0.64, 0.242],
      [0.68, 0.28],
      [0.739, 0.272],
      [0.764, 0.306],
      [0.731, 0.337],
      [0.664, 0.324],
      [0.612, 0.293],
      [0.554, 0.298],
    ],
  },
  {
    name: "doner-upper-ribbon",
    depth: 0.14,
    outline: [
      [0.59, 0.328],
      [0.65, 0.328],
      [0.7, 0.346],
      [0.742, 0.358],
      [0.77, 0.4],
      [0.784, 0.441],
      [0.755, 0.469],
      [0.697, 0.441],
      [0.687, 0.414],
      [0.618, 0.408],
      [0.58, 0.38],
    ],
  },
  {
    name: "doner-garlic-ribbon",
    depth: 0.13,
    outline: [
      [0.82, 0.283],
      [0.871, 0.272],
      [0.911, 0.301],
      [0.94, 0.342],
      [0.948, 0.387],
      [0.982, 0.419],
      [0.973, 0.46],
      [0.934, 0.452],
      [0.903, 0.404],
      [0.896, 0.364],
      [0.858, 0.345],
    ],
  },
  {
    name: "doner-centre-fold",
    depth: 0.15,
    outline: [
      [0.489, 0.448],
      [0.527, 0.452],
      [0.554, 0.417],
      [0.583, 0.404],
      [0.611, 0.438],
      [0.624, 0.479],
      [0.667, 0.48],
      [0.689, 0.515],
      [0.671, 0.554],
      [0.63, 0.576],
      [0.593, 0.566],
      [0.559, 0.591],
      [0.526, 0.564],
      [0.501, 0.528],
    ],
  },
  {
    name: "doner-long-shaving",
    depth: 0.12,
    outline: [
      [0.679, 0.481],
      [0.72, 0.457],
      [0.752, 0.489],
      [0.769, 0.541],
      [0.758, 0.581],
      [0.787, 0.638],
      [0.765, 0.682],
      [0.738, 0.7],
      [0.718, 0.659],
      // biome-ignore lint/suspicious/noApproximativeNumericConstant: photo coordinate, not √½
      [0.707, 0.61],
      [0.691, 0.567],
    ],
  },
  {
    name: "doner-right-fold",
    depth: 0.16,
    outline: [
      [0.803, 0.43],
      [0.843, 0.42],
      [0.872, 0.455],
      [0.895, 0.473],
      [0.93, 0.468],
      [0.963, 0.489],
      [0.974, 0.529],
      [0.953, 0.559],
      [0.989, 0.583],
      [0.974, 0.625],
      [0.931, 0.641],
      [0.915, 0.616],
      [0.881, 0.593],
      [0.863, 0.544],
      [0.837, 0.531],
    ],
  },
  {
    name: "doner-sauce-fold",
    depth: 0.16,
    outline: [
      [0.33, 0.546],
      [0.365, 0.508],
      [0.411, 0.504],
      [0.446, 0.534],
      [0.469, 0.591],
      [0.511, 0.632],
      [0.52, 0.676],
      [0.497, 0.708],
      [0.458, 0.709],
      [0.416, 0.672],
      [0.384, 0.635],
      [0.349, 0.646],
      [0.319, 0.607],
    ],
  },
  {
    name: "doner-lower-centre",
    depth: 0.15,
    outline: [
      [0.52, 0.599],
      [0.57, 0.579],
      [0.617, 0.583],
      [0.644, 0.62],
      [0.672, 0.663],
      [0.648, 0.702],
      [0.607, 0.727],
      [0.557, 0.7],
      [0.526, 0.715],
      [0.504, 0.681],
    ],
  },
  {
    name: "doner-charred-edge",
    depth: 0.14,
    outline: [
      [0.639, 0.716],
      [0.685, 0.702],
      [0.737, 0.695],
      [0.776, 0.685],
      [0.836, 0.661],
      [0.88, 0.64],
      [0.907, 0.663],
      [0.871, 0.702],
      [0.824, 0.735],
      [0.79, 0.769],
      [0.735, 0.762],
      [0.712, 0.794],
      [0.672, 0.784],
    ],
  },
  {
    name: "doner-front-shaving",
    depth: 0.12,
    outline: [
      [0.247, 0.69],
      [0.287, 0.666],
      [0.323, 0.682],
      [0.367, 0.685],
      [0.402, 0.71],
      [0.441, 0.726],
      [0.451, 0.777],
      [0.427, 0.815],
      [0.414, 0.861],
      [0.384, 0.895],
      [0.353, 0.871],
      [0.312, 0.839],
      [0.287, 0.801],
      [0.257, 0.757],
    ],
  },
  {
    name: "doner-toasted-tip",
    depth: 0.12,
    outline: [
      [0.443, 0.772],
      [0.495, 0.755],
      [0.548, 0.754],
      [0.581, 0.777],
      [0.631, 0.797],
      [0.673, 0.798],
      [0.703, 0.822],
      [0.71, 0.845],
      [0.68, 0.861],
      [0.626, 0.841],
      [0.576, 0.856],
      [0.537, 0.828],
      [0.493, 0.812],
    ],
  },
  {
    name: "doner-bottom-ribbon",
    depth: 0.13,
    outline: [
      [0.431, 0.851],
      [0.468, 0.83],
      [0.517, 0.843],
      [0.552, 0.867],
      [0.585, 0.871],
      [0.576, 0.904],
      [0.547, 0.923],
      [0.506, 0.905],
      [0.469, 0.908],
      [0.433, 0.89],
    ],
  },
];

const KEBAB_PITA: Vec2[] = [
  [0.118, 0.639],
  [0.205, 0.428],
  [0.378, 0.28],
  [0.587, 0.211],
  [0.75, 0.144],
  [0.858, 0.23],
  [0.925, 0.328],
  [0.998, 0.445],
  [0.997, 0.597],
  [0.931, 0.684],
  [0.84, 0.744],
  [0.735, 0.803],
  [0.587, 0.895],
  [0.433, 0.934],
  [0.282, 0.861],
  [0.149, 0.788],
  [0.098, 0.705],
];

/* ---------------------------------------------------------------------------
 * Geometry builders
 * ------------------------------------------------------------------------ */

type PatchFn = (
  u: number,
  v: number,
) => [number, number, number, number, number];

/** Collects parametric surface patches into one grouped geometry. */
class PatchBuilder {
  positions: number[] = [];
  uv: number[] = [];
  indices: number[] = [];
  groups: { start: number; count: number; materialIndex: number }[] = [];

  patch(
    cols: number,
    rows: number,
    materialIndex: number,
    fn: PatchFn,
    flip = false,
  ) {
    const base = this.positions.length / 3;
    const start = this.indices.length;
    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        const p = fn(i / cols, j / rows);
        this.positions.push(p[0], p[1], p[2]);
        this.uv.push(p[3], p[4]);
      }
    }
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const a = base + i * (rows + 1) + j;
        const b = a + rows + 1;
        const c = a + 1;
        const d = b + 1;
        this.indices.push(...(flip ? [a, d, b, a, c, d] : [a, b, d, a, d, c]));
      }
    }
    this.groups.push({
      start,
      count: this.indices.length - start,
      materialIndex,
    });
  }

  finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new Float32BufferAttribute(this.positions, 3),
    );
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.indices);
    for (const g of this.groups)
      geometry.addGroup(g.start, g.count, g.materialIndex);
    return compactGeometry(geometry);
  }
}

/** Maps (angle, radius 0–1) onto the pizza photo, following its real rim. */
function pizzaUv(surface: Surface) {
  const rim = Array.from({ length: 512 }, (_, i) => {
    const angle = (i / 512) * TAU;
    for (let r = 0.495; r > 0.28; r -= 0.001) {
      const u = 0.5 + Math.cos(angle) * r;
      const v = 0.5 + Math.sin(angle) * r;
      if (sample(surface, u, v, 0) > 0.22 && sample(surface, u, v, 1) > 0.07) {
        return r - 0.004;
      }
    }
    return 0.43;
  });
  return (angle: number, radius: number): [number, number] => {
    const f = ((((angle / TAU) % 1) + 1) % 1) * rim.length;
    const i = Math.floor(f);
    const t = f - i;
    const r = (rim[i] * (1 - t) + rim[(i + 1) % rim.length] * t) * radius;
    return [0.5 + Math.cos(angle) * r, 0.5 + Math.sin(angle) * r];
  };
}

const pizzaRadius = (angle: number) =>
  1.82 * (1 + 0.007 * Math.sin(7 * angle) + 0.004 * Math.cos(13 * angle));

/** Pizza top height: thin centre with a puffed crust ring. */
function pizzaHeight(r: number, angle: number) {
  return (
    0.044 +
    Math.exp(-(((r - 0.925) / 0.054) ** 2)) *
      (0.205 + 0.017 * Math.sin(9 * angle)) +
    0.005 * Math.sin(56 * r + 9 * angle) * Math.sin(Math.PI * r) +
    0.004 * Math.cos(32 * r - 13 * angle) * Math.sin(Math.PI * r)
  );
}

/** Olive ring, pepper strip or onion arc as a closed swept tube. */
function toppingGeometry(kind: "olive" | "pepper" | "onion", index: number) {
  const builder = new PatchBuilder();
  const olive = kind === "olive";
  const onion = kind === "onion";
  const radius = olive
    ? 0.074
    : onion
      ? 0.22 + (index % 4) * 0.018
      : 0.22 + (index % 3) * 0.025;
  const thickness = olive ? 0.031 : onion ? 0.015 : 0.036;
  const height = olive ? 0.026 : onion ? 0.014 : 0.023;
  const sweep = olive ? TAU : (onion ? 3.7 : 2.5) + 0.4 * Math.sin(index);
  const start = 2.399 * index;
  const point = (a: number, b: number): [number, number, number] => {
    const cos = Math.cos(b);
    const sin = Math.sin(b);
    const r =
      radius *
        (1 +
          (olive ? 0.027 : 0.085) * Math.sin(3 * a + index) +
          (olive ? 0.015 : 0.04) * Math.sin(7 * a - index)) +
      thickness *
        (1 + 0.16 * Math.sin(5 * a + index)) *
        Math.sign(cos) *
        Math.abs(cos) ** 0.63;
    return [
      Math.cos(a) * r,
      Math.sin(a) * r * (olive ? 0.92 : 1),
      height * Math.sign(sin) * Math.abs(sin) ** 0.6 +
        (olive ? 0.003 : 0.018) * Math.sin(4 * a + index),
    ];
  };
  builder.patch(olive ? 48 : 40, 12, 0, (u, v) => [
    ...point(u * sweep + start, v * TAU),
    u,
    v,
  ]);
  if (!olive) {
    // Cap both open ends of the arc.
    for (const end of [0, 1]) {
      const a = end * sweep + start;
      const centre = point(a, 0);
      const opposite = point(a, Math.PI);
      centre[0] = (centre[0] + opposite[0]) * 0.5;
      centre[1] = (centre[1] + opposite[1]) * 0.5;
      builder.patch(
        1,
        12,
        0,
        (t, v) => {
          const p = point(a, v * TAU);
          return [
            centre[0] + (p[0] - centre[0]) * t,
            centre[1] + (p[1] - centre[1]) * t,
            centre[2] + (p[2] - centre[2]) * t,
            end,
            v,
          ];
        },
        end === 1,
      );
    }
  }
  const geometry = builder.finish();
  geometry.userData = { construction: `solid-${kind}`, closedVolume: true };
  return geometry;
}

function foodMaterial(surface: Surface, roughness: number, bumpScale: number) {
  return new MeshPhysicalMaterial({
    map: surface.texture,
    bumpMap: surface.detail,
    bumpScale,
    color: 0xcec4ba,
    roughness,
    metalness: 0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.44,
    specularIntensity: 0.22,
    envMapIntensity: 0.32,
  });
}

/* ---------------------------------------------------------------------------
 * Dishes: each is a group of parts that fly from "home" to "target".
 * ------------------------------------------------------------------------ */

interface Part {
  object: Mesh;
  home: Vector3;
  target: Vector3;
  turn: Vector3;
  launch: Vector3;
  arc: Vector3;
  delay: number;
  role: "foundation" | "filling";
}

interface Dish {
  kind: ChapterKey;
  root: Group;
  parts: Part[];
  materials: Material[];
  strands: Mesh[];
}

function newDish(kind: ChapterKey): Dish {
  const root = new Group();
  root.name = `${kind}-sculpture`;
  return { kind, root, parts: [], materials: [], strands: [] };
}

function addPart(
  dish: Dish,
  mesh: Mesh,
  home: Vec3,
  target: Vec3,
  turn: Vec3,
  role: Part["role"] = "filling",
): Part {
  const n = dish.parts.length;
  const part: Part = {
    object: mesh,
    home: new Vector3(...home),
    target: new Vector3(...target),
    turn: new Vector3(...turn),
    launch: new Vector3(0.34 * home[0], 0.3 * home[1], 0.35 + (n % 4) * 0.12),
    arc: new Vector3(0.08 * Math.sin(2.4 * n), 0.06 * Math.cos(1.7 * n), 0.1),
    delay: role === "foundation" ? 0.14 : (n % 4) * 0.025,
    role,
  };
  mesh.position.copy(part.home);
  mesh.userData = {
    ...mesh.geometry.userData,
    sourcePiece: true,
    role,
    assembledPosition: home,
  };
  dish.parts.push(part);
  dish.root.add(mesh);
  return part;
}

const flatMaterial = (color: number, roughness: number) =>
  new MeshStandardMaterial({ color, roughness, side: DoubleSide });

const BURGER_Y = [0.88, 0.43, 0.2, 0.025, -0.3, -0.58, -0.96];
const BURGER_DEPTH = [0.94, 0.2, 0.29, 0.15, 0.19, 0.76, 0.74];

function buildBurger(surfaces: Map<string, Surface>): Dish {
  const dish = newDish("burger");
  const roughness = [0.65, 0.64, 0.38, 0.38, 0.35, 0.68, 0.85];
  const names = [
    "sesame-crown",
    "folded-lettuce",
    "tomato",
    "red-onion",
    "draped-cheddar",
    "chargrilled-patty",
    "toasted-base",
  ];
  burgerLayers.forEach((layer, i) => {
    const surface = surfaces.get(layer.src);
    if (!surface) throw new Error(`Missing surface ${layer.src}`);
    const material = photoMaterial(
      surface,
      roughness[i],
      i === 2 || i === 4 ? 0.24 : 0.05,
    );
    dish.materials.push(material);
    const width = (layer.w / 531) * 3;
    const mesh = new Mesh(
      sculptedVolume(surface, width, BURGER_DEPTH[i], 128),
      material,
    );
    mesh.name = names[i];
    const part = addPart(
      dish,
      mesh,
      [(layer.cx - 0.5) * 3, BURGER_Y[i], 0.13 * Number(i === 4)],
      [
        0.22 * Math.sin(1.2 * i),
        BURGER_Y[i] + (3 - i) * 0.4,
        0.25 * Math.sin(0.9 * i),
      ],
      [-((i - 3) * 0.04), 0.3 * Math.sin(1.3 * i), -((i - 3) * 0.035)],
    );
    part.delay = 0.024 * i;
    part.arc.set(0.15 * Math.sin(i), (3 - i) * 0.04, 0.12);
  });
  return dish;
}

interface PizzaPiece {
  mesh: Mesh;
  home: Vec3;
  target: Vec3;
  turn: Vec3;
  foundation: boolean;
}

function pizzaSlice(index: number, base: Surface, centre: Vec3) {
  const uvAt = pizzaUv(base);
  const builder = new PatchBuilder();
  const start = (index / 8) * TAU;
  const angle = (t: number) => start + (t * TAU) / 8;
  const vertex = (
    r: number,
    a: number,
    z: number,
    uv: [number, number],
  ): [number, number, number, number, number] => [
    Math.cos(a) * pizzaRadius(a) * r - centre[0],
    Math.sin(a) * pizzaRadius(a) * r - centre[1],
    z,
    ...uv,
  ];
  const BOTTOM = -0.084;

  // Top, underside and outer crust wall.
  builder.patch(68, 36, 0, (r, t) =>
    vertex(r, angle(t), pizzaHeight(r, angle(t)), uvAt(angle(t), r)),
  );
  builder.patch(
    68,
    36,
    1,
    (r, t) =>
      vertex(r, angle(t), BOTTOM, [
        0.5 + Math.cos(angle(t)) * r * 0.45,
        0.5 + Math.sin(angle(t)) * r * 0.45,
      ]),
    true,
  );
  builder.patch(36, 8, 0, (t, h) => {
    const a = angle(t);
    return vertex(
      1 + 0.003 * Math.sin(h * Math.PI),
      a,
      BOTTOM + (pizzaHeight(1, a) - BOTTOM) * h,
      uvAt(a, 0.93 + 0.07 * h),
    );
  });
  // The two cut faces show the airy crumb.
  for (const side of [0, 1]) {
    builder.patch(
      68,
      8,
      1,
      (r, h) => {
        const a = angle(side);
        const z = BOTTOM + (pizzaHeight(r, a) - BOTTOM) * h;
        return vertex(r + 0.003 * Math.sin(h * Math.PI) * r ** 20, a, z, [
          0.94 * r,
          0.22 + (z - BOTTOM) * 1.3,
        ]);
      },
      side === 1,
    );
  }
  // A thin seam of tomato sauce just under the cheese on each cut.
  for (const side of [0, 1]) {
    builder.patch(
      52,
      1,
      2,
      (t, h) => {
        const r = 0.835 * t;
        const a = angle(side) + (side ? 15e-5 : -15e-5);
        const z =
          pizzaHeight(r, a) - 0.011 - h * (0.014 + 0.004 * Math.sin(73 * r));
        return vertex(r, a, z, [r, h]);
      },
      side === 0,
    );
  }
  const geometry = builder.finish();
  geometry.userData = {
    construction: "continuous-cheese-base",
    sliceIndex: index,
    closedVolume: true,
  };
  return geometry;
}

function pepperoniGeometry(index: number, pepperoni: Surface) {
  const size = 0.215 + (index % 3) * 0.015;
  const builder = new PatchBuilder();
  const uvAt = pizzaUv(pepperoni);
  const twist = 1.73 * index;
  const edge = (a: number) =>
    size *
    (1 + 0.025 * Math.sin(9 * a + index) + 0.013 * Math.cos(17 * a - index));
  // Cupped: edges curl up as the slice cooks.
  const cup = (r: number, a: number) =>
    0.006 +
    0.032 * r ** 5 * (1 + 0.35 * Math.sin(3 * a + index)) +
    0.002 * Math.sin(11 * a + 22 * r) * r;
  builder.patch(18, 56, 0, (r, t) => {
    const a = t * TAU;
    return [
      Math.cos(a) * edge(a) * r,
      Math.sin(a) * edge(a) * r,
      cup(r, a),
      ...uvAt(a + twist, r),
    ];
  });
  builder.patch(
    8,
    56,
    0,
    (r, t) => {
      const a = t * TAU;
      return [
        Math.cos(a) * edge(a) * r,
        Math.sin(a) * edge(a) * r,
        cup(r, a) - 0.018,
        ...uvAt(a + twist, r),
      ];
    },
    true,
  );
  builder.patch(56, 3, 1, (t, h) => {
    const a = t * TAU;
    return [
      Math.cos(a) * edge(a),
      Math.sin(a) * edge(a),
      cup(1, a) - 0.018 + 0.018 * h,
      t,
      h,
    ];
  });
  const geometry = builder.finish();
  geometry.userData = { construction: "cupped-pepperoni", closedVolume: true };
  return geometry;
}

function buildPizza(surfaces: Map<string, Surface>): Dish {
  const dish = newDish("pizza");
  const get = (src: string) => {
    const s = surfaces.get(src);
    if (!s) throw new Error(`Missing surface ${src}`);
    return s;
  };
  const base = get(PIZZA_TEXTURES.base);
  const pepperoni = get(PIZZA_TEXTURES.pepperoni);
  const crumb = get(PIZZA_TEXTURES.crumb);

  const cheese = foodMaterial(base, 0.68, 0.013);
  cheese.color.set(0xddd1c0);
  cheese.name = "blistered-crust-and-melted-mozzarella";
  const bread = foodMaterial(crumb, 0.95, 0.007);
  bread.name = "airy-cut-bread";
  const sauce = new MeshStandardMaterial({ color: 0x8c2910, roughness: 0.62 });
  sauce.name = "thin-tomato-seam";
  const salami = foodMaterial(pepperoni, 0.49, 0.004);
  salami.color.set(0xcdb5a5);
  salami.name = "roasted-pepperoni";
  const salamiEdge = new MeshStandardMaterial({
    color: 0x742210,
    roughness: 0.65,
  });
  salamiEdge.name = "pepperoni-edge";
  const veg = (["olive", "pepper", "onion"] as const).map((kind) => {
    const m = foodMaterial(
      get(PIZZA_TEXTURES[kind]),
      kind === "olive" ? 0.52 : 0.64,
      0.002,
    );
    m.color.set(0xffffff);
    m.clearcoat = 0.025;
    m.envMapIntensity = 0.26;
    m.specularIntensity = 0.18;
    m.name = `${kind}-skin-and-cut-surface`;
    return m;
  });
  const mozzarella = new MeshStandardMaterial({
    color: 0xe9c980,
    roughness: 0.62,
  });
  mozzarella.name = "stretched-mozzarella";
  dish.materials.push(
    cheese,
    bread,
    sauce,
    salami,
    salamiEdge,
    ...veg,
    mozzarella,
  );

  const pieces: PizzaPiece[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const home: Vec3 = [0.99 * cos, 0.99 * sin, 0];
    const mesh = new Mesh(pizzaSlice(i, base, home), [cheese, bread, sauce]);
    mesh.name = `pizza-slice-${i + 1}`;
    pieces.push({
      mesh,
      home,
      target: [
        home[0] + 0.25 * cos,
        home[1] + 0.25 * sin,
        0.065 * Math.sin(1.8 * i),
      ],
      turn: [0.1 * sin, -(0.12 * cos), 0.025 * Math.sin(2 * i)],
      foundation: true,
    });
  }
  const topping = (
    mesh: Mesh,
    x: number,
    y: number,
    z: number,
    i: number,
    name: string,
  ) => {
    const d = Math.max(0.3, Math.hypot(x, y));
    const nx = x / d;
    const ny = y / d;
    mesh.name = `${name}-${i + 1}`;
    pieces.push({
      mesh,
      home: [x, y, z],
      target: [
        x + 0.28 * nx - 0.1 * ny,
        y + 0.3 * ny + 0.08 * nx,
        z + (0.55 + (i % 4) * 0.16),
      ],
      turn: [0.34 * ny + 0.12, -(0.37 * nx), 0.4 * Math.sin(1.6 * i)],
      foundation: false,
    });
  };

  const PEPPERONI_AT: Vec2[] = [
    [-0.15, 1.08],
    [0.66, 1.01],
    [-0.92, 0.81],
    [0.04, 0.54],
    [1.12, 0.42],
    [-1.2, 0.12],
    [-0.58, 0.19],
    [0.64, 0.1],
    [-1.02, -0.58],
    [-0.15, -0.42],
    [1.1, -0.4],
    [0.5, -0.75],
    [-0.59, -1.05],
    [0.02, -1.23],
    [0.84, -1.02],
  ];
  PEPPERONI_AT.forEach(([x, y], i) => {
    topping(
      new Mesh(pepperoniGeometry(i, pepperoni), [salami, salamiEdge]),
      x,
      y,
      0.063,
      i,
      "pepperoni",
    );
  });
  const OLIVES_AT: Vec2[] = [
    [-0.52, 1.23],
    [0.33, 1.26],
    [1.03, 0.86],
    [-1.22, 0.59],
    [-0.54, 0.72],
    [0.51, 0.64],
    [1.37, 0.03],
    [-1.34, -0.27],
    [-0.74, -0.18],
    [0.03, 0.01],
    [0.85, -0.18],
    [-0.88, -0.94],
    [-0.27, -0.89],
    [0.32, -1.11],
    [1.13, -0.82],
    [-0.34, 0.35],
    [0.36, -0.31],
    [0.64, -1.25],
    [0.04, 1.39],
    [1.24, 0.63],
    [-1.18, -0.78],
    [-0.24, -1.35],
  ];
  OLIVES_AT.forEach(([x, y], i) => {
    topping(
      new Mesh(toppingGeometry("olive", i), veg[0]),
      x,
      y,
      0.077,
      i,
      "olive-ring",
    );
  });
  const PEPPERS_AT: Vec2[] = [
    [-0.7, 1.01],
    [0.51, 0.86],
    [-0.94, 0.34],
    [0.15, 0.16],
    [0.88, 0.62],
    [-1.01, -0.36],
    [-0.51, -0.55],
    [0.85, -0.61],
    [0.17, -1.01],
    [-0.55, -1.12],
    [1.07, -0.06],
  ];
  PEPPERS_AT.forEach(([x, y], i) => {
    topping(
      new Mesh(toppingGeometry("pepper", i), veg[1]),
      x,
      y,
      0.081,
      i,
      "roasted-green-pepper",
    );
  });
  const ONIONS_AT: Vec2[] = [
    [-0.35, 0.92],
    [0.89, 0.61],
    [-0.81, 0.41],
    [0.22, 0.39],
    [-0.84, -0.59],
    [0.52, -0.47],
    [-0.23, -1.02],
    [0.94, -0.81],
    [0.12, -0.23],
  ];
  ONIONS_AT.forEach(([x, y], i) => {
    topping(
      new Mesh(toppingGeometry("onion", i), veg[2]),
      x,
      y,
      0.073,
      i,
      "red-onion-arc",
    );
  });

  pieces.forEach((piece, i) => {
    const part = addPart(
      dish,
      piece.mesh,
      piece.home,
      piece.target,
      piece.turn,
      piece.foundation ? "foundation" : "filling",
    );
    part.delay = piece.foundation ? 0.22 : (i % 5) * 0.022;
    part.arc.set(
      piece.foundation ? 0 : 0.045 * Math.sin(1.7 * i),
      piece.foundation ? 0 : 0.045 * Math.cos(1.3 * i),
      0.11 * Number(!piece.foundation),
    );
    part.launch.multiplyScalar(0.55);
  });

  // Cheese strings that stretch between neighbouring slices as they part.
  for (let i = 0; i < 16; i++) {
    const strand = new Mesh(new CylinderGeometry(1, 1, 1, 6, 10), mozzarella);
    strand.geometry.userData.restPositions = Float32Array.from(
      strand.geometry.getAttribute("position").array,
    );
    strand.name = `mozzarella-thread-${i + 1}`;
    dish.root.add(strand);
    dish.strands.push(strand);
  }
  return dish;
}

interface Region {
  id: number;
  name: string;
  geometry: BufferGeometry;
  center: Vector3;
  cells: number;
  role: Part["role"];
}

/**
 * Cut a flat food photo into extruded pieces: one foundation (the pita) and
 * one piece per masked region (each topping or ribbon of meat).
 */
function sliceKebabPhoto(surface: Surface): Region[] {
  const width = 3.62;
  const height = (width * surface.height) / surface.width;
  const cols = 240;
  const rows = Math.round((cols * height) / width);
  const cellsByOwner = new Map<
    number,
    { x: number; y: number; exposed: boolean }[]
  >();
  const names = new Map<number, string>();
  const depths = new Map<number, number>();
  const foundations = 1;
  const own = (id: number, x: number, y: number, exposed: boolean) => {
    if (!cellsByOwner.has(id)) cellsByOwner.set(id, []);
    cellsByOwner.get(id)?.push({ x, y, exposed });
  };

  const regionAt = (u: number, v: number) => {
    const y = 1 - v;
    for (let i = 0; i < KEBAB_REGIONS.length; i++) {
      if (insidePolygon(u, y, KEBAB_REGIONS[i].outline)) return 10 + i;
    }
    if (!insidePolygon(u, y, KEBAB_PITA)) return 0;
    // Inside the pita but unmasked: give it to the nearest region.
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    KEBAB_REGIONS.forEach((region, i) => {
      const centre = region.outline.reduce<Vec2>(
        (sum, p) => [
          sum[0] + p[0] / region.outline.length,
          sum[1] + p[1] / region.outline.length,
        ],
        [0, 0],
      );
      const d = (u - centre[0]) ** 2 + (y - centre[1]) ** 2;
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    });
    return 10 + best;
  };

  const owner = new Int16Array(cols * rows).fill(-1);
  let visible = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const u = (x + 0.5) / cols;
      const v = (y + 0.5) / rows;
      if (sample(surface, u, v, 3) < 0.5) continue;
      visible++;
      const id = regionAt(u, v);
      owner[y * cols + x] = id;
      own(0, x, y, id !== 0);
      if (id) own(id, x, y, false);
    }
  }

  names.set(0, "opened-pita");
  KEBAB_REGIONS.forEach((region, i) => {
    names.set(10 + i, region.name);
    depths.set(10 + i, region.depth);
  });

  // Gentle dome so the wrap bulges in the middle.
  const dome = (u: number, v: number) =>
    0.09 + 0.22 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);

  const regions: Region[] = [];
  let owned = 0;
  for (const [id, cells] of cellsByOwner) {
    const isFoundation = id < foundations;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const groups: number[][] = [[], [], []];
    const stride = cols + 1;
    const edgeDistance = new Float32Array(stride * (rows + 1));

    if (!isFoundation) {
      edgeDistance.fill(1e3);
      for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= cols; x++) {
          if (
            x === 0 ||
            y === 0 ||
            x === cols ||
            y === rows ||
            owner[(y - 1) * cols + x - 1] !== id ||
            owner[(y - 1) * cols + x] !== id ||
            owner[y * cols + x - 1] !== id ||
            owner[y * cols + x] !== id
          ) {
            edgeDistance[y * stride + x] = 0;
          }
        }
      }
      for (let y = 1; y <= rows; y++) {
        for (let x = 1; x <= cols; x++) {
          const i = y * stride + x;
          edgeDistance[i] = Math.min(
            edgeDistance[i],
            edgeDistance[i - 1] + 1,
            edgeDistance[i - stride] + 1,
          );
        }
      }
      for (let y = rows - 1; y >= 0; y--) {
        for (let x = cols - 1; x >= 0; x--) {
          const i = y * stride + x;
          edgeDistance[i] = Math.min(
            edgeDistance[i],
            edgeDistance[i + 1] + 1,
            edgeDistance[i + stride] + 1,
          );
        }
      }
    }

    const vertexCache = new Map<string, number>();
    const openEdges = new Map<string, [number, number, boolean]>();
    const vertex = (x: number, y: number, back: boolean, exposed: boolean) => {
      const key = `${x}:${y}:${back}:${exposed}`;
      const cached = vertexCache.get(key);
      if (cached !== undefined) return cached;
      // Nudge lone corners so cut edges follow the mask diagonally.
      let dx = 0;
      let dy = 0;
      if (x > 0 && y > 0 && x < cols && y < rows) {
        const quad = [
          owner[(y - 1) * cols + x - 1],
          owner[(y - 1) * cols + x],
          owner[y * cols + x - 1],
          owner[y * cols + x],
        ];
        for (let k = 0; k < 4; k++) {
          if (
            quad.filter((q) => q === quad[k]).length === 1 &&
            quad.filter((q) => q === quad[(k + 1) % 4]).length === 3
          ) {
            dx = (k % 2 ? 1 : -1) * 0.24;
            dy = (k < 2 ? -1 : 1) * 0.24;
            break;
          }
        }
      }
      const u = (x + dx) / cols;
      const v = (y + dy) / rows;
      const surfaceZ = dome(u, v);
      const recess = isFoundation && exposed ? 0.25 : 0;
      const thickness = isFoundation ? 0.36 : (depths.get(id) ?? 0.08);
      const depth = isFoundation
        ? thickness
        : 0.012 +
          (thickness - 0.012) *
            Math.sin(
              (Math.min(1, edgeDistance[y * stride + x] / 3) * Math.PI) / 2,
            );
      const z = back ? surfaceZ - depth : surfaceZ - recess;
      const index = positions.length / 3;
      positions.push((u - 0.5) * width, (v - 0.5) * height, z);
      uvs.push(u, v);
      const gx = (dome(u + 0.001, v) - dome(u - 0.001, v)) / (0.002 * width);
      const gy = (dome(u, v + 0.001) - dome(u, v - 0.001)) / (0.002 * height);
      const normal = new Vector3(-gx, -gy, 1).normalize();
      normals.push(...(back ? [0, 0, -1] : normal.toArray()));
      vertexCache.set(key, index);
      return index;
    };
    const edge = (a: number, b: number, exposed: boolean) => {
      const ka = `${uvs[2 * a]}:${uvs[2 * a + 1]}`;
      const kb = `${uvs[2 * b]}:${uvs[2 * b + 1]}`;
      const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const seen = openEdges.get(key);
      if (seen) {
        if (seen[2] !== exposed) {
          // Step between recessed and raised pita: add a little wall.
          const base = positions.length / 3;
          const n = new Vector3(
            positions[3 * b + 1] - positions[3 * a + 1],
            positions[3 * a] - positions[3 * b],
            0,
          ).normalize();
          for (const v of [a, b, seen[1], seen[0]]) {
            positions.push(
              positions[3 * v],
              positions[3 * v + 1],
              positions[3 * v + 2],
            );
            uvs.push(uvs[2 * v], uvs[2 * v + 1]);
            normals.push(...n.toArray());
          }
          groups[2].push(
            base,
            base + 1,
            base + 2,
            base + 1,
            base + 3,
            base + 2,
          );
        }
        openEdges.delete(key);
      } else {
        openEdges.set(key, [a, b, exposed]);
      }
    };

    for (const { x, y, exposed } of cells) {
      if (!isFoundation || !exposed) owned++;
      const a = vertex(x, y, false, exposed);
      const b = vertex(x + 1, y, false, exposed);
      const c = vertex(x, y + 1, false, exposed);
      const d = vertex(x + 1, y + 1, false, exposed);
      groups[2 * Number(exposed)].push(a, b, d, a, d, c);
      const ba = vertex(x, y, true, exposed);
      const bb = vertex(x + 1, y, true, exposed);
      const bc = vertex(x, y + 1, true, exposed);
      const bd = vertex(x + 1, y + 1, true, exposed);
      groups[1].push(ba, bd, bb, ba, bc, bd);
      edge(a, b, exposed);
      edge(b, d, exposed);
      edge(d, c, exposed);
      edge(c, a, exposed);
    }
    // Close the outline with side walls.
    for (const [a, b, exposed] of openEdges.values()) {
      const backA = vertex(
        Math.round(uvs[2 * a] * cols),
        Math.round(uvs[2 * a + 1] * rows),
        true,
        exposed,
      );
      const backB = vertex(
        Math.round(uvs[2 * b] * cols),
        Math.round(uvs[2 * b + 1] * rows),
        true,
        exposed,
      );
      const n = new Vector3(
        positions[3 * b + 1] - positions[3 * a + 1],
        positions[3 * a] - positions[3 * b],
        0,
      ).normalize();
      const base = positions.length / 3;
      for (const v of [a, backA, b, backB]) {
        positions.push(
          positions[3 * v],
          positions[3 * v + 1],
          positions[3 * v + 2],
        );
        uvs.push(uvs[2 * v], uvs[2 * v + 1]);
        normals.push(...n.toArray());
      }
      groups[1].push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    geometry.setIndex(groups.flat());
    let offset = 0;
    groups.forEach((g, materialIndex) => {
      if (g.length) geometry.addGroup(offset, g.length, materialIndex);
      offset += g.length;
    });
    compactGeometry(geometry);
    geometry.computeBoundingBox();
    const center =
      geometry.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
    geometry.translate(-center.x, -center.y, -center.z);
    geometry.userData = {
      source: "kebab",
      ownedPhotoCells: cells.filter((c) => !c.exposed).length,
      substrateCells: cells.filter((c) => c.exposed).length,
    };
    regions.push({
      id,
      name: names.get(id) ?? `region-${id}`,
      geometry,
      center,
      cells: cells.length,
      role: isFoundation ? "foundation" : "filling",
    });
  }
  if (owned !== visible) {
    throw new Error(
      "kebab: the assembled surface must have exactly one owner per cell",
    );
  }
  return regions;
}

function buildKebab(surfaces: Map<string, Surface>): Dish {
  const dish = newDish("kebab");
  const surface = surfaces.get(kebabSprite.src);
  if (!surface) throw new Error(`Missing surface ${kebabSprite.src}`);
  const photo = photoMaterial(surface, 0.72, 0.05);
  const bread = breadMaterial();
  const meatSide = flatMaterial(0x85502d, 0.78);
  const saladSide = flatMaterial(0x81983f, 0.55);
  dish.materials.push(photo, bread, meatSide, saladSide);

  for (const region of sliceKebabPhoto(surface).sort((a, b) => a.id - b.id)) {
    const mesh = new Mesh(region.geometry, [
      photo,
      region.id === 0 ? bread : region.id < 17 ? saladSide : meatSide,
      bread,
    ]);
    mesh.name = region.name;
    const c = region.center;
    const foundation = region.role === "foundation";
    const dx = foundation ? -0.25 : 0.4 * c.x + 0.26;
    const dy = foundation ? -0.16 : 0.36 * c.y + 0.2;
    const dz = foundation ? -0.32 : 0.44 + (region.id % 4) * 0.16;
    const part = addPart(
      dish,
      mesh,
      c.toArray() as Vec3,
      [c.x + dx, c.y + dy, c.z + dz],
      foundation
        ? [0.03, -0.15, -0.05]
        : [
            0.12 * c.y,
            0.28 * Math.sin(1.4 * region.id),
            0.15 * Math.sin(0.8 * region.id),
          ],
      region.role,
    );
    if (region.id === 10) {
      part.target.y += 0.35;
      part.target.z += 0.12;
      part.turn.set(-0.14, 0.26, 0.16);
    }
    part.arc.set(
      0.08 * Math.sin(region.id),
      foundation ? -0.05 : 0.12,
      foundation ? -0.06 : 0.12,
    );
    part.delay = foundation ? 0.05 : (region.id % 4) * 0.03;
  }
  return dish;
}

function buildDishes(
  surfaces: Map<string, Surface>,
  kinds: ChapterKey[],
): Dish[] {
  return kinds.map((kind) => {
    const dish =
      kind === "burger"
        ? buildBurger(surfaces)
        : kind === "pizza"
          ? buildPizza(surfaces)
          : buildKebab(surfaces);
    dish.root.traverse((o: Object3D) => {
      if (o instanceof Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return dish;
  });
}

const ab = new Vector3();
const a = new Vector3();
const b = new Vector3();
const UP = new Vector3(0, 1, 0);

/** Pose every part for the explode progress, launch and fade. */
function animateDish(
  dish: Dish,
  reveal: number,
  flight: number,
  opacity: number,
  compact: boolean,
) {
  for (const part of dish.parts) {
    const t = smooth((reveal - part.delay) / (1 - part.delay));
    const lift = Math.sin(t * Math.PI);
    const fling = flight * flight * (compact ? 0.7 : 1);
    part.object.position
      .copy(part.home)
      .lerp(part.target, t)
      .addScaledVector(part.arc, lift)
      .addScaledVector(part.launch, fling);
    part.object.rotation.set(
      part.turn.x * t + 0.1 * fling,
      part.turn.y * t + 0.16 * fling,
      part.turn.z * t + 0.06 * fling,
    );
    part.object.scale.setScalar(1);
    part.object.visible = true;
  }
  for (const material of dish.materials) {
    const fading = opacity < 0.995;
    if (material.transparent !== fading) {
      material.transparent = fading;
      material.needsUpdate = true;
    }
    material.opacity = opacity;
    material.depthWrite = !fading;
  }
  dish.strands.forEach((strand, i) => {
    const from = dish.parts[Math.floor(i / 2)];
    const to = dish.parts[(Math.floor(i / 2) + 1) % 8];
    const angle = ((Math.floor(i / 2) + 1) / 8) * Math.PI * 2;
    const r = i % 2 ? 1.22 : 0.73;
    a.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.06)
      .sub(from.home)
      .applyQuaternion(from.object.quaternion)
      .add(from.object.position);
    b.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.06)
      .sub(to.home)
      .applyQuaternion(to.object.quaternion)
      .add(to.object.position);
    ab.copy(b).sub(a);
    const length = ab.length();
    strand.position.copy(a).add(b).multiplyScalar(0.5);
    if (length > 1e-4) strand.quaternion.setFromUnitVectors(UP, ab.normalize());
    const thickness = 0.009 * (1 - smooth((reveal - 0.62) / 0.22));
    strand.scale.set(thickness, length, thickness);
    strand.visible = length > 0.002 && thickness > 1e-4;
    if (!strand.visible) return;
    // Sag the string in the middle.
    const position = strand.geometry.getAttribute("position");
    const rest = strand.geometry.userData.restPositions as Float32Array;
    const sag = Math.min(0.048, 0.12 * length);
    for (let k = 0; k < position.count; k++) {
      const y = rest[3 * k + 1];
      position.setZ(
        k,
        rest[3 * k + 2] -
          (Math.sin((y + 0.5) * Math.PI) * sag) / Math.max(thickness, 1e-4),
      );
    }
    position.needsUpdate = true;
    strand.geometry.computeVertexNormals();
  });
}

export interface FoodStage {
  draw(
    progress: number,
    width: number,
    height: number,
    pointerX: number,
    pointerY: number,
  ): void;
  dispose(): void;
}

/**
 * WebGL stage for the scroll-driven "big three" section. Dishes listed in
 * `skip` are left to the DOM renderer.
 */
export async function createFoodStage(
  canvas: HTMLCanvasElement,
  order: ChapterKey[],
  signal: AbortSignal,
  skip: ChapterKey[] = [],
): Promise<FoodStage> {
  const kinds = order.filter((k) => !skip.includes(k));
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0, 9.6);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new HemisphereLight(0xf7f3e9, 0x493323, 0.65));
  const key = new DirectionalLight(0xffedd5, 0.65);
  key.position.set(-3, 5, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -6;
  key.shadow.camera.right = key.shadow.camera.top = 6;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 24;
  key.shadow.bias = -5e-4;
  key.shadow.normalBias = 0.025;
  scene.add(key);
  const rim = new DirectionalLight(0xb8d0ff, 0.85);
  rim.position.set(4, 2, -3);
  scene.add(rim);
  const warm = new DirectionalLight(0xffb563, 0.22);
  warm.position.set(-5, -2, 2);
  scene.add(warm);

  const surfaces = new Map<string, Surface>();
  const sources = new Set<string>();
  for (const kind of kinds) {
    if (kind === "burger") for (const l of burgerLayers) sources.add(l.src);
    else if (kind === "pizza")
      for (const s of Object.values(PIZZA_TEXTURES)) sources.add(s);
    else sources.add(kind === "kebab" ? kebabSprite.src : pizzaSprite.src);
  }

  let disposed = false;
  const dishes: Dish[] = [];
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    const textures = new Set<Texture>();
    scene.traverse((o: Object3D) => {
      if (o instanceof Mesh) {
        geometries.add(o.geometry);
        const list: Material[] = Array.isArray(o.material)
          ? o.material
          : [o.material];
        for (const m of list) materials.add(m);
      }
    });
    for (const m of materials) {
      for (const value of Object.values(m))
        if (value instanceof Texture) textures.add(value);
      m.dispose();
    }
    for (const s of surfaces.values()) {
      textures.add(s.texture);
      textures.add(s.detail);
    }
    for (const t of textures) t.dispose();
    for (const g of geometries) g.dispose();
    key.shadow.dispose();
    envTarget.dispose();
    renderer.dispose();
  };

  try {
    const loads = await Promise.allSettled(
      [...sources].map(async (src) => {
        surfaces.set(src, await loadSurface(src));
      }),
    );
    if (signal.aborted)
      throw new DOMException("Food stage cancelled", "AbortError");
    if (loads.some((r) => r.status === "rejected")) {
      throw new Error("A food surface could not be loaded");
    }
    for (const dish of buildDishes(surfaces, kinds)) {
      dishes.push(dish);
      scene.add(dish.root);
    }
    await renderer.compileAsync(scene, camera);
    if (signal.aborted)
      throw new DOMException("Food stage cancelled", "AbortError");
  } catch (error) {
    dispose();
    throw error;
  }

  let lastWidth = 0;
  let lastHeight = 0;
  let progressEased = -1;
  let pointerXEased = 0;
  let pointerYEased = 0;
  let lastTime = performance.now();
  let drawnProgress = -2;
  let drawnX = -2;
  let drawnY = -2;

  return {
    draw(progress, width, height, pointerX, pointerY) {
      if (disposed || signal.aborted || width < 1 || height < 1) return;
      const now = performance.now();
      const ease = 1 - Math.exp(-(14 * Math.min(0.1, (now - lastTime) / 1000)));
      lastTime = now;
      if (progressEased < 0 || Math.abs(progress - progressEased) > 0.7)
        progressEased = progress;
      else progressEased += (progress - progressEased) * ease;
      pointerXEased += (pointerX - pointerXEased) * ease;
      pointerYEased += (pointerY - pointerYEased) * ease;

      const resized = width !== lastWidth || height !== lastHeight;
      if (resized) {
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio, width < 900 ? 1.5 : 1.75),
        );
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        lastWidth = width;
        lastHeight = height;
      }
      if (
        !resized &&
        Math.abs(drawnProgress - progressEased) < 2e-5 &&
        Math.abs(drawnX - pointerXEased) < 5e-4 &&
        Math.abs(drawnY - pointerYEased) < 5e-4
      ) {
        return;
      }
      drawnProgress = progressEased;
      drawnX = pointerXEased;
      drawnY = pointerYEased;

      const compact = width < 900;
      const viewHeight =
        2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const viewWidth = viewHeight * camera.aspect;
      const fit = compact
        ? Math.min(viewWidth / 5.6, (0.48 * viewHeight) / 4.7)
        : Math.min(1.08, (0.48 * viewWidth) / 4.7);

      for (const dish of dishes) {
        const index = order.indexOf(dish.kind);
        const local = progressEased * order.length - index;
        dish.root.visible = local > -0.14 && local < 1.02;
        if (!dish.root.visible) continue;
        const first = index === 0;
        const last = index === order.length - 1;
        const enter = first ? 1 : smooth((local + 0.13) / 0.22);
        const reveal = smooth((local - 0.1) / 0.44);
        const flightRaw = smooth((local - 0.68) / 0.33);
        const exit = last
          ? 0.35 * smooth((local - 0.95) / 0.15)
          : smooth((local - 0.83) / 0.17);
        const flight = last ? 0.26 * flightRaw : flightRaw;
        const opacity = enter * (1 - exit);
        const turn = smooth((local - 0.12) / 0.66);
        const scale =
          fit *
          (0.96 + 0.04 * enter) *
          (dish.kind === "burger" ? 1 - 0.13 * reveal : 1 - 0.06 * reveal);
        dish.root.scale.setScalar(scale);
        dish.root.position.set(
          compact ? 0 : 0.175 * viewWidth,
          compact ? 0.19 * viewHeight : 0,
          -((1 - enter) * 2.2),
        );
        dish.root.rotation.set(
          (dish.kind === "pizza"
            ? -0.29 - 0.49 * reveal
            : 0.015 + 0.1 * reveal) +
            0.05 * pointerYEased,
          (dish.kind === "pizza" ? -0.14 + 0.35 * turn : -0.08 + 0.28 * turn) +
            0.065 * pointerXEased,
          dish.kind === "pizza" ? -0.1 + 0.18 * reveal : -0.035 + 0.07 * reveal,
        );
        animateDish(dish, reveal, flight, opacity, compact);
      }
      renderer.render(scene, camera);
    },
    dispose,
  };
}
