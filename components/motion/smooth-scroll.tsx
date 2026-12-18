"use client";

import { useReducedMotion } from "framer-motion";
import Lenis from "lenis";
import { useEffect } from "react";
import { scrollVelocity, setScrollVelocity } from "./scroll-velocity";

const NAV_OFFSET = -72;

/** Lenis smooth scrolling, plus eased in-page anchor jumps. */
export function SmoothScroll() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      touchMultiplier: 1.5,
    });
    lenis.on("scroll", ({ velocity }: Lenis) => setScrollVelocity(velocity));

    let frame = 0;
    let parity = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      // Let the velocity decay when Lenis stops emitting scroll events.
      parity = (parity + 1) % 2;
      if (!parity) setScrollVelocity(0.86 * scrollVelocity.get());
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
      const hash = link?.getAttribute("href");
      if (!hash || hash === "#" || hash.startsWith("#s-")) return;
      const target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      lenis.resize();
      lenis.scrollTo(hash === "#top" ? 0 : (target as HTMLElement), {
        offset: NAV_OFFSET,
      });
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [reduced]);

  return null;
}
