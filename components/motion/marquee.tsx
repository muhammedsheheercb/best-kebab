"use client";

import { useReducedMotion } from "framer-motion";
import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { scrollBoost } from "./scroll-velocity";

interface MarqueeProps {
  children: ReactNode;
  /** Seconds per loop at rest. */
  duration?: number;
  reverse?: boolean;
  className?: string;
}

/**
 * Endless ticker. Speeds up with scroll velocity and runs backwards while
 * the page scrolls up.
 */
export function Marquee({
  children,
  duration = 40,
  reverse = false,
  className,
}: MarqueeProps) {
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const copy = copyRef.current;
    if (!track || !copy || reduced) return;

    let width = copy.offsetWidth;
    const resize = new ResizeObserver(() => {
      width = copy.offsetWidth;
    });
    resize.observe(copy);

    let offset = 0;
    let speed = 1;
    let frame = 0;
    let last = performance.now();
    let visible = true;
    const direction = reverse ? -1 : 1;

    const tick = (time: number) => {
      frame = 0;
      if (!visible) return;
      const dt = Math.min(50, time - last) / 1000;
      last = time;
      const boost = scrollBoost.get();
      speed += (1 + 5 * Math.abs(boost) - speed) * Math.min(1, 4 * dt);
      if (width > 0) {
        offset +=
          (width / duration) *
          speed *
          dt *
          direction *
          (boost < -0.05 ? -1 : 1);
        offset = ((offset % width) + width) % width;
        track.style.transform = `translate3d(${-offset}px,0,0)`;
      }
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    io.observe(track);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      io.disconnect();
    };
  }, [reduced, duration, reverse]);

  return (
    <div className={cn("overflow-clip", className)} aria-hidden="true">
      <div ref={trackRef} className="flex w-max will-change-transform">
        <div ref={copyRef} className="flex shrink-0 items-center">
          {children}
        </div>
        <div className="flex shrink-0 items-center">{children}</div>
      </div>
    </div>
  );
}
