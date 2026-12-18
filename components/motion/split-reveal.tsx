"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { cn } from "@/lib/utils";

/** Letters roll up out of a mask, one after another, on first view. */
export function SplitReveal({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const reduced = useReducedMotion();
  const words = text.split(" ");
  let index = 0;

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: matches the reference; the label stands in for the per-letter spans, which are aria-hidden
    <span ref={ref} className={cn("inline-block", className)} aria-label={text}>
      {words.map((word, w) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: static text, order never changes
          key={w}
          aria-hidden="true"
          className="inline-block whitespace-nowrap"
        >
          {Array.from(word).map((char) => {
            const i = index++;
            return (
              <span
                key={i}
                className="inline-block overflow-clip pb-[0.08em] align-bottom"
              >
                <motion.span
                  className="inline-block"
                  initial={reduced ? false : { y: "110%", rotate: 8 }}
                  animate={
                    inView || reduced ? { y: "0%", rotate: 0 } : undefined
                  }
                  transition={{
                    duration: 0.9,
                    ease: [0.16, 1, 0.3, 1],
                    delay: delay + 0.028 * i,
                  }}
                >
                  {char}
                </motion.span>
              </span>
            );
          })}
          {w < words.length - 1 && (
            <span className="inline-block">{"\u00a0"}</span>
          )}
        </span>
      ))}
    </span>
  );
}
