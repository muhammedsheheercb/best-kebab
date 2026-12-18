import { motionValue } from "framer-motion";

/** Raw Lenis scroll velocity (px per frame). */
export const scrollVelocity = motionValue(0);
/** Velocity normalised to −1…1; marquees speed up and flip with it. */
export const scrollBoost = motionValue(0);
/** Last non-zero scroll direction. */
export const scrollDirection = motionValue(1);

export function setScrollVelocity(velocity: number) {
  scrollVelocity.set(velocity);
  scrollBoost.set(Math.max(-1, Math.min(1, velocity / 160)));
  if (Math.abs(velocity) > 0.5) scrollDirection.set(velocity > 0 ? 1 : -1);
}
