"use client";

import { useAutoAnimate } from "@formkit/auto-animate/react";
import { type CSSProperties, useEffect, useRef } from "react";
import { Sign } from "@/components/brand/sign";
import { Magnetic } from "@/components/motion/magnetic";
import { GhostButton, OrderButton } from "@/components/ui/button";
import { PhoneIcon } from "@/components/ui/icons";
import { statusWords } from "@/lib/hours";
import { orderUrl, restaurant, telHref } from "@/lib/site";
import { useOpen } from "@/lib/use-open";
import { cn } from "@/lib/utils";
import { Embers, HeroVideo } from "./hero-backdrop";

const rise = (delay: string) => ({ "--rise": delay }) as CSSProperties;

export function Hero() {
  const open = useOpen(restaurant);
  const status = statusWords(open, restaurant);
  const lit = open !== null && (!status || status.lit);

  const sectionRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // The open/closed line arrives after hydration; let it fade in.
  const [statusSlotRef] = useAutoAnimate<HTMLDivElement>();

  // Parallax: backdrop sinks and zooms, copy lifts and fades as you scroll.
  useEffect(() => {
    const section = sectionRef.current;
    const backdrop = backdropRef.current;
    const content = contentRef.current;
    if (
      !section ||
      !backdrop ||
      !content ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = Math.min(
        1,
        Math.max(
          0,
          -section.getBoundingClientRect().top / section.offsetHeight,
        ),
      );
      backdrop.style.transform = `translate3d(0,${18 * p}%,0) scale(${1 + 0.18 * p})`;
      content.style.transform = `translate3d(0,${-(140 * p)}px,0) scale(${1 - 0.06 * p})`;
      content.style.opacity = String(Math.max(0, 1 - 1.6 * p));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-labelledby="hero-title"
      className="grain relative isolate flex min-h-[100svh] flex-col overflow-clip"
    >
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="absolute inset-0 -z-10 origin-[50%_30%] will-change-transform"
      >
        <HeroVideo lit={lit} />
        <Embers lit={lit} />
        <div className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_45%,rgb(6_8_14/0.58),rgb(6_8_14/0.18)_70%,transparent)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-night/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-b from-transparent to-night" />
        <div
          className={cn(
            "absolute left-1/2 top-[40%] h-[45vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-halo/20 blur-[90px] mix-blend-screen transition-opacity duration-[1600ms]",
            lit ? "opacity-100" : "opacity-0",
          )}
        />
      </div>

      <div
        ref={contentRef}
        className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 pb-16 pt-28 text-center will-change-transform md:px-8 md:pt-32"
      >
        <p
          className="t-eyebrow rise mb-6 max-w-[21rem] text-[0.72rem] leading-relaxed tracking-[0.12em] text-mist sm:max-w-none sm:text-[0.72rem] sm:tracking-[0.22em] md:mb-9"
          style={rise("0.1s")}
        >
          {restaurant.address}
        </p>
        <h1 id="hero-title" className="relative select-none">
          <span className="sr-only">{restaurant.name}</span>
          <Sign
            lit={lit}
            reflection
            className="text-[clamp(4.6rem,min(21vw,28svh),17rem)]"
          />
        </h1>
        <p
          aria-hidden="true"
          className={cn(
            "t-wide mt-5 whitespace-nowrap text-[clamp(0.72rem,3.4vw,1.6rem)] tracking-[0.18em] sm:tracking-[0.28em] transition-[color,text-shadow] duration-700 md:mt-7",
            lit ? "led" : "led-off",
          )}
          style={{ transitionDelay: lit ? "900ms" : "0ms" }}
        >
          Kebab · Pizza · Burger
        </p>
        <div
          ref={statusSlotRef}
          className="rise mt-9 flex min-h-[1.75rem] items-center justify-center md:mt-11"
          style={rise("1.3s")}
        >
          {status && (
            <p
              className="inline-flex items-center gap-2.5 text-sm font-semibold text-led/90 md:text-base"
              aria-live="polite"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 rounded-full",
                  status.lit
                    ? "bg-box shadow-[0_0_12px_3px_rgb(140_255_90/0.7)]"
                    : "bg-mist/40",
                )}
              />
              {status.long}
            </p>
          )}
        </div>
        <div
          className="rise mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
          style={rise("1.45s")}
        >
          <Magnetic className="w-full sm:w-auto">
            <OrderButton href={orderUrl} size="lg" className="w-full sm:w-auto">
              {lit || !status ? "Order now" : "Order for later"}
            </OrderButton>
          </Magnetic>
          <Magnetic className="w-full sm:w-auto">
            <GhostButton href={telHref} size="lg" className="w-full sm:w-auto">
              <PhoneIcon /> Call the shop
            </GhostButton>
          </Magnetic>
        </div>
      </div>

      <a
        href="#big-three"
        className="t-eyebrow mx-auto mb-7 flex flex-col items-center gap-2 text-mist/80 transition-colors hover:text-led"
      >
        Kebab first
        <span
          aria-hidden="true"
          className="block h-8 w-px bg-gradient-to-b from-mist/70 to-transparent"
        />
      </a>
    </section>
  );
}
