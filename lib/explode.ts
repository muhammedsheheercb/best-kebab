import manifest from "./explode-manifest.json";

export interface Sprite {
  src: string;
  /** Size on the 1000px design sheet. */
  w: number;
  h: number;
  /** Centre on the sheet, as fractions. */
  cx: number;
  cy: number;
}

export const kebabSprite: Sprite = manifest.kebab;
export const pizzaSprite: Sprite = manifest.pizza;
export const kebabBitSprites: Sprite[] = manifest["kebab-bits"];
export const burgerLayers: Sprite[] = manifest.burger;

export interface KebabBit {
  sprite: Sprite;
  /** Direction the bit flies out in, radians. */
  angle: number;
  reach: number;
  /** >1 flies in front of the wrap, <1 behind it. */
  depth: number;
  spin: number;
  phase: number;
}

/**
 * Pick and scatter the kebab fragments. Seeded LCG, so the server and client
 * render the same layout.
 */
export const kebabBits: KebabBit[] = (() => {
  let seed = 97;
  const random = () => {
    seed = (1664525 * seed + 0x3c6ef35f) % 0x100000000;
    return seed / 0x100000000;
  };
  const big = (s: Sprite) => s.w * s.h > 2200;
  const picked = [
    ...kebabBitSprites.filter(big).slice(0, 22),
    ...kebabBitSprites.filter((s) => !big(s)).slice(0, 6),
  ];
  const count = picked.length;
  return picked
    .map((sprite) => ({ sprite, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ sprite }, i) => ({
      sprite,
      angle: (i / count) * Math.PI * 2 + (random() - 0.5) * 0.5,
      reach: 0.62 + 0.6 * random(),
      depth: big(sprite)
        ? 0.55 + random() * random() * 1.8
        : 0.8 + 0.6 * random(),
      spin: (random() - 0.5) * 520,
      phase: random() * Math.PI * 2,
    }));
})();
