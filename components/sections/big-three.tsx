"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { SmartLink } from "@/components/ui/smart-link";
import {
  burgerLayers,
  kebabBits,
  kebabSprite,
  pizzaSprite,
} from "@/lib/explode";
import { formatPrice } from "@/lib/hours";
import { type ChapterKey, chapters, menuAnchor, restaurant } from "@/lib/site";
import type { FoodStage } from "@/lib/three/food-stage";

const COPY: Record<ChapterKey, { line: string; glow: string }> = {
  kebab: {
    line: "Shaved off the spit, piled into warm bread, salad and sauce on top.",
    glow: "255 122 42",
  },
  pizza: {
    line: "Out of the oven and loaded to the edge. Pick your size when you order.",
    glow: "227 36 27",
  },
  burger: {
    line: "Stacked high, cheese melting down the sides, chips on the side.",
    glow: "255 176 61",
  },
};

/** Dishes always drawn with DOM sprites, even when WebGL is available. */
const DOM_RENDERED: ChapterKey[] = ["kebab"];

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Pinned, scroll-scrubbed reveal of the kebab, pizza and burger. The kebab
 * explodes into DOM sprites; pizza and burger are built in WebGL when
 * available, with flat image fallbacks.
 */
export function BigThree() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const order = chapters.map((c) => c.key);
  const orderKey = order.join(",");

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let still = motionQuery.matches;
    const canvas = canvasRef.current;
    let controller = new AbortController();
    let webgl: FoodStage | undefined;
    let requested = false;
    let pointerX = 0;
    let pointerY = 0;
    const kinds = orderKey.split(",") as ChapterKey[];

    const all = <T extends Element>(selector: string) =>
      Array.from(stage.querySelectorAll<T>(selector));
    const panels = all<HTMLElement>("[data-ch]");
    const fallbacks = all<HTMLElement>("[data-food-fallback]");

    const showFallback = () => {
      webgl?.dispose();
      webgl = undefined;
      if (canvas) canvas.style.opacity = "0";
      for (const el of fallbacks) el.style.visibility = "";
      stage.dataset.foodRenderer = "fallback";
    };

    const loadWebgl = () => {
      if (requested || still || !canvas || !orderKey) return;
      requested = true;
      const signal = controller.signal;
      import("@/lib/three/food-stage")
        .then((mod) => {
          if (!signal.aborted)
            return mod.createFoodStage(canvas, kinds, signal, DOM_RENDERED);
        })
        .then((created) => {
          if (!created) return;
          if (signal.aborted) {
            created.dispose();
            return;
          }
          webgl = created;
          stage.dataset.foodRenderer = "webgl";
          for (const el of fallbacks) el.style.visibility = "hidden";
          canvas.style.opacity = "1";
          render();
        })
        .catch(() => {
          if (!signal.aborted) showFallback();
        });
    };

    let width = 0;
    let height = 0;
    let unit = 0;
    let centreX = 0;
    let centreY = 0;
    let wide = false;

    const measure = () => {
      width = stage.clientWidth;
      height = still ? window.innerHeight : stage.clientHeight;
      wide = width >= 900;
      unit = wide
        ? Math.min(0.36 * width, 0.6 * height)
        : Math.min(0.74 * width, 0.42 * height);
      centreX = wide ? 0.6 * width : 0.5 * width;
      centreY = wide ? 0.52 * height : 0.4 * height;
      for (const panel of panels) {
        for (const img of panel.querySelectorAll<HTMLImageElement>(
          "img[data-w]",
        )) {
          const k =
            (unit / Number(img.dataset.sheet || 1024)) *
            Number(img.dataset.k || 1);
          const w = Number(img.dataset.w) * k;
          const h = Number(img.dataset.h) * k;
          img.style.width = `${w}px`;
          img.style.height = `${h}px`;
          img.style.marginLeft = `${-w / 2}px`;
          img.style.marginTop = `${-h / 2}px`;
        }
      }
    };

    const place = (
      el: HTMLElement,
      x: number,
      y: number,
      scale: number,
      rotate: number,
      opacity: number,
    ) => {
      el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rotate}deg) scale(${scale})`;
      el.style.opacity = String(opacity);
    };

    const render = () => {
      const box = section.getBoundingClientRect();
      const travel = box.height - height;
      const progress = still ? 0 : clamp(-box.top / Math.max(1, travel));
      const position = progress * kinds.length;

      panels.forEach((panel, i) => {
        const local = still ? 0.06 : position - i;
        const shown = local > -0.35 && local < 1.2;
        panel.style.visibility = shown ? "visible" : "hidden";
        if (!shown) return;
        const first = i === 0;
        const last = i === kinds.length - 1;
        const enter = still || first ? 1 : smooth((local + 0.3) / 0.38);
        const burst = still
          ? 0.9 * Number(panel.dataset.ch === "kebab")
          : smooth((local - (first ? 0.06 : 0.12)) / 0.5);
        const leave = last ? 0 : smooth((local - 0.78) / 0.26);
        const kind = panel.dataset.ch;

        const word = panel.querySelector<HTMLElement>("[data-word]");
        if (word) {
          word.style.transform = `translate3d(0,${(1 - enter) * 60 - 40 * leave}px,0) scale(${0.92 + 0.08 * burst})`;
          word.style.opacity = String(enter * (1 - leave));
        }

        const copy = panel.querySelector<HTMLElement>("[data-copy]");
        if (copy) {
          copy.style.transform = `translate3d(0,${(1 - enter) * 50 - 30 * leave}px,0)`;
          const fadeIn = still || first ? 1 : clamp((local + 0.04) / 0.14);
          const fadeOut = last ? 0 : clamp((local - 0.8) / 0.1);
          copy.style.opacity = String(fadeIn * (1 - fadeOut));
          copy.inert = fadeIn < 0.6 || fadeOut > 0.4;
        }

        const glow = panel.querySelector<HTMLElement>("[data-glow]");
        if (glow)
          glow.style.opacity = String(
            (0.35 + 0.65 * burst) * enter * (1 - leave),
          );

        if (kind === "kebab") {
          const drop = (1 - enter) * height * 0.5;
          const bob = (phase: number) =>
            still ? 0 : Math.sin(performance.now() / 1300 + phase);
          const whole = panel.querySelector<HTMLElement>("[data-whole]");
          if (whole) {
            place(
              whole,
              centreX,
              centreY + drop + 4 * bob(0) * burst,
              (0.85 + 0.15 * enter + 0.06 * burst) * (1 + 0.9 * leave),
              -6 * burst + (1 - enter) * 12,
              enter * (1 - leave),
            );
          }
          for (const bit of panel.querySelectorAll<HTMLElement>("[data-bit]")) {
            const angle = Number(bit.dataset.a);
            const reach = Number(bit.dataset.r);
            const depth = Number(bit.dataset.z);
            const spin = Number(bit.dataset.s);
            const phase = Number(bit.dataset.p);
            const out = 1 - (1 - clamp(burst)) ** 3;
            const dx =
              unit * reach * (wide ? 1.25 : 0.62) * out +
              leave * unit * reach * 1.6;
            const dy =
              unit * reach * (wide ? 0.78 : 1.05) * out +
              leave * unit * reach * 1.1;
            const scale =
              depth *
              (0.25 + 0.75 * clamp(1.6 * burst)) *
              (1 + leave * (depth > 1 ? 1.6 : 0.5));
            place(
              bit,
              centreX + Math.cos(angle) * dx + 8 * bob(phase) * out,
              centreY +
                0.6 * drop -
                0.06 * unit +
                Math.sin(angle) * dy +
                10 * bob(phase + 1) * out,
              scale,
              spin * out + leave * spin * 0.3 + 6 * bob(phase),
              clamp(5 * burst) * (1 - leave) * enter,
            );
          }
        } else if (!webgl) {
          const opacity = enter * (1 - leave);
          const whole = panel.querySelector<HTMLElement>("[data-whole]");
          if (whole) place(whole, centreX, centreY, 1, 0, opacity);
          if (kind === "burger") {
            for (const layer of panel.querySelectorAll<HTMLElement>(
              "[data-layer]",
            )) {
              const cy = Number(layer.dataset.cy);
              const stack = (1024 / 688) * unit;
              const squash = wide
                ? 0.98
                : Math.min(0.98, (0.47 * height) / stack);
              place(
                layer,
                centreX,
                centreY + (cy - 0.5) * stack * squash * 0.3,
                1,
                0,
                opacity,
              );
            }
          }
        }
      });

      webgl?.draw(progress, width, height, pointerX, pointerY);
      all<HTMLElement>("[data-tick]").forEach((tick, i) => {
        tick.style.transform = `scaleX(${clamp(position - i)})`;
      });
    };

    let frame = 0;
    let inView = false;
    const loop = () => {
      render();
      frame =
        !inView || still || document.hidden ? 0 : requestAnimationFrame(loop);
    };

    let eager = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) loadWebgl();
        if (inView && !eager) {
          eager = true;
          for (const img of stage.querySelectorAll("img")) {
            img.loading = "eager";
            img.decode().catch(() => {});
          }
        }
        if (inView && !frame) frame = requestAnimationFrame(loop);
      },
      { rootMargin: "100% 0px" },
    );

    const onResize = () => {
      measure();
      render();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    const onLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (inView && !still && !frame) {
        frame = requestAnimationFrame(loop);
      }
    };
    const onMotionChange = () => {
      still = motionQuery.matches;
      if (still) {
        controller.abort();
        showFallback();
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        controller = new AbortController();
        requested = false;
        if (inView) {
          loadWebgl();
          if (!frame) frame = requestAnimationFrame(loop);
        }
      }
      onResize();
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      controller.abort();
      showFallback();
      render();
    };

    measure();
    render();
    io.observe(section);
    window.addEventListener("resize", onResize);
    stage.addEventListener("pointermove", onPointer);
    stage.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);
    canvas?.addEventListener("webglcontextlost", onContextLost);

    return () => {
      controller.abort();
      showFallback();
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      stage.removeEventListener("pointermove", onPointer);
      stage.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      canvas?.removeEventListener("webglcontextlost", onContextLost);
    };
  }, [orderKey]);

  return (
    <section
      id="big-three"
      ref={sectionRef}
      aria-label="Kebab, pizza and burger"
      className="relative h-[var(--bt-h)] bg-night motion-reduce:!h-auto md:h-[var(--bt-h-md)]"
      style={
        {
          "--bt-h": `${125 * chapters.length + 40}svh`,
          "--bt-h-md": `${190 * chapters.length + 60}svh`,
        } as CSSProperties
      }
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-[100svh] overflow-clip motion-reduce:relative motion-reduce:h-auto"
      >
        {chapters.map((chapter, i) => {
          const copy = COPY[chapter.key];
          const from = formatPrice(chapter.from, restaurant);
          return (
            <div
              key={chapter.key}
              data-ch={chapter.key}
              className="absolute inset-0 motion-reduce:relative motion-reduce:h-[100svh]"
              style={{ visibility: i === 0 ? "visible" : "hidden" }}
            >
              <div
                data-glow
                aria-hidden="true"
                className="absolute inset-0 opacity-0"
                style={{
                  background: `radial-gradient(55% 50% at 60% 52%, rgb(${copy.glow} / 0.32), transparent 70%)`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[4vw]"
              >
                <span
                  data-word
                  className="t-sign select-none text-[clamp(4.5rem,min(22vw,30svh),19rem)] text-transparent opacity-0"
                  style={{
                    WebkitTextStroke: `1.5px rgb(${copy.glow} / 0.6)`,
                    textShadow: `0 0 40px rgb(${copy.glow} / 0.35)`,
                  }}
                >
                  {chapter.key}
                </span>
              </div>
              <div
                {...(DOM_RENDERED.includes(chapter.key)
                  ? {}
                  : { "data-food-fallback": "" })}
                aria-hidden="true"
                className="absolute inset-0"
              >
                <FoodSprites kind={chapter.key} />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[35] bg-[linear-gradient(to_top,var(--color-night)_0%,rgb(6_8_14/0.85)_30%,transparent_50%)] lg:bg-[linear-gradient(90deg,var(--color-night)_0%,rgb(6_8_14/0.75)_30%,transparent_48%)]"
              />
              <div
                data-copy
                className="absolute inset-x-4 bottom-[max(6rem,10svh)] z-40 max-w-md opacity-0 md:inset-x-8 lg:bottom-auto lg:left-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:top-1/2 lg:-translate-y-1/2"
              >
                <p className="t-eyebrow text-chair">
                  {pad(i + 1)} / {pad(chapters.length)}
                </p>
                <h2 className="t-sign mt-3 text-[clamp(2.6rem,7vw,5.5rem)]">
                  {chapter.name}
                </h2>
                <p className="mt-4 max-w-sm text-base leading-relaxed text-mist md:text-lg">
                  {copy.line}
                </p>
                {chapter.count > 0 && (
                  <p className="mt-5 text-sm font-bold uppercase tracking-[0.16em] text-led">
                    {chapter.count} on the board{from ? ` · from ${from}` : ""}
                  </p>
                )}
                <SmartLink
                  href={menuAnchor(chapter.anchor)}
                  className="mt-6 inline-flex h-12 items-center gap-3 rounded-full border border-led/25 px-5 text-sm font-extrabold uppercase tracking-wider text-led transition-colors hover:border-led/60 hover:bg-led/5"
                >
                  See the {chapter.name.toLowerCase()}{" "}
                  <span aria-hidden="true">→</span>
                </SmartLink>
              </div>
            </div>
          );
        })}
        {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas without tabindex is not focusable; decorative only */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full opacity-0 transition-opacity duration-700 motion-reduce:hidden"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-6 left-1/2 z-40 flex -translate-x-1/2 gap-2 motion-reduce:hidden lg:bottom-8"
        >
          {chapters.map((c) => (
            <span
              key={c.key}
              className="relative h-1 w-10 overflow-clip rounded-full bg-line md:w-14"
            >
              <span
                data-tick
                className="absolute inset-0 origin-left scale-x-0 rounded-full bg-led"
              />
            </span>
          ))}
        </div>
        <p className="absolute bottom-6 right-4 z-40 hidden text-[0.68rem] uppercase tracking-[0.18em] text-mist/50 md:block lg:bottom-8 lg:right-8">
          Illustration · the real menu is below
        </p>
      </div>
    </section>
  );
}

/* biome-ignore-start lint/performance/noImgElement: sprites are sized and
   transformed every frame by the scroll stage; next/image adds nothing here */
function FoodSprites({ kind }: { kind: ChapterKey }) {
  if (kind === "pizza") {
    return (
      <img
        data-whole
        data-w={pizzaSprite.w}
        data-h={pizzaSprite.h}
        data-k={0.98}
        data-sheet={pizzaSprite.w}
        src={pizzaSprite.src}
        alt=""
        decoding="async"
        className="absolute left-0 top-0 will-change-transform"
      />
    );
  }
  if (kind === "kebab") {
    return (
      <>
        <img
          data-whole
          data-w={kebabSprite.w}
          data-h={kebabSprite.h}
          data-k={1.05}
          data-sheet={kebabSprite.w}
          src={kebabSprite.src}
          alt=""
          decoding="async"
          className="absolute left-0 top-0 z-[5] will-change-transform"
        />
        {kebabBits.map((bit) => (
          <img
            key={bit.sprite.src}
            data-bit
            data-a={bit.angle}
            data-r={bit.reach}
            data-z={bit.depth}
            data-s={bit.spin}
            data-p={bit.phase}
            data-w={bit.sprite.w}
            data-h={bit.sprite.h}
            data-k={1}
            src={bit.sprite.src}
            alt=""
            decoding="async"
            className="absolute left-0 top-0 opacity-0 will-change-transform"
            style={{ zIndex: bit.depth > 1 ? 30 : 1 }}
          />
        ))}
      </>
    );
  }
  return (
    <>
      {burgerLayers.map((layer, i) => (
        <img
          key={layer.src}
          data-layer
          data-cy={layer.cy}
          data-w={layer.w}
          data-h={layer.h}
          data-k={1}
          data-sheet={688}
          src={layer.src}
          alt=""
          decoding="async"
          className="absolute left-0 top-0 will-change-transform"
          style={{ zIndex: 10 + burgerLayers.length - i }}
        />
      ))}
    </>
  );
}
/* biome-ignore-end lint/performance/noImgElement: see above */
