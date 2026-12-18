"use client";

import { useEffect, useRef } from "react";

/** Soft blue light that trails a fine pointer around the page. */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      !window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 3;
    let targetX = x;
    let targetY = y;
    let frame = 0;
    let shown = false;

    const step = () => {
      x += (targetX - x) * 0.14;
      y += (targetY - y) * 0.14;
      el.style.transform = `translate3d(${x - 300}px, ${y - 300}px, 0)`;
      frame =
        Math.abs(targetX - x) + Math.abs(targetY - y) > 0.3
          ? requestAnimationFrame(step)
          : 0;
    };
    const move = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!shown) {
        shown = true;
        el.style.opacity = "1";
      }
      if (!frame) frame = requestAnimationFrame(step);
    };
    const leave = () => {
      shown = false;
      el.style.opacity = "0";
    };

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[45] hidden size-[600px] rounded-full opacity-0 mix-blend-screen transition-opacity duration-700 will-change-transform [@media(pointer:fine)]:block"
      style={{
        background:
          "radial-gradient(closest-side, rgb(91 127 224 / 0.12), rgb(255 138 61 / 0.05) 55%, transparent)",
      }}
    />
  );
}
