"use client";

import { useEffect, useRef } from "react";
import type { DonerStage } from "@/lib/three/doner-stage";
import { cn } from "@/lib/utils";

const MEAT_GRADIENT =
  "rounded-[3px] bg-[linear-gradient(180deg,#ff8a2a,#ff5a12)]";

/**
 * A doner turning on its spit. Rendered in WebGL when available, otherwise
 * a flat CSS illustration of the grill and meat cone.
 */
export function DonerSpit({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    if (!root || !canvas || !fallback) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let still = motionQuery.matches;
    let stage: DonerStage | undefined;
    let inView = false;
    let requested = false;
    let controller = new AbortController();
    let frame = 0;
    let lastTime = 0;
    let lastDraw = 0;
    let spin = 0;
    let pointerX = 0;
    let pointerY = 0;

    const draw = () => {
      if (!stage) return;
      const box = root.getBoundingClientRect();
      const progress = Math.min(
        1,
        Math.max(
          0,
          (window.innerHeight - box.top) / (window.innerHeight + box.height),
        ),
      );
      stage.draw(
        spin,
        progress,
        pointerX,
        pointerY,
        box.width,
        box.height,
        still,
      );
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    };
    // Turn continuously, but only repaint at ~30fps.
    const tick = (time: number) => {
      frame = 0;
      if (!inView || document.hidden || still || !stage) return;
      if (lastTime) spin += Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      if (time - lastDraw >= 1000 / 30) {
        draw();
        lastDraw = time;
      }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!inView || document.hidden || !stage) return;
      draw();
      if (!still && !frame) frame = requestAnimationFrame(tick);
    };
    const showFallback = () => {
      stop();
      stage?.dispose();
      stage = undefined;
      canvas.style.opacity = "0";
      fallback.style.visibility = "visible";
      root.dataset.donerRenderer = "fallback";
    };
    const load = async () => {
      if (requested) return;
      requested = true;
      const signal = controller.signal;
      try {
        const { createDonerStage } = await import("@/lib/three/doner-stage");
        if (signal.aborted) return;
        const created = await createDonerStage(canvas, signal);
        if (signal.aborted) {
          created.dispose();
          return;
        }
        stage = created;
        draw();
        fallback.style.visibility = "hidden";
        canvas.style.opacity = "1";
        root.dataset.donerRenderer = "webgl";
        start();
      } catch {
        if (!signal.aborted) showFallback();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          load();
          start();
        } else {
          stop();
        }
      },
      { rootMargin: "120px 0px" },
    );
    const ro = new ResizeObserver(() => {
      if (inView) draw();
    });
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still) return;
      const box = root.getBoundingClientRect();
      pointerX = ((event.clientX - box.left) / box.width) * 2 - 1;
      pointerY = ((event.clientY - box.top) / box.height) * 2 - 1;
    };
    const onLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotionChange = () => {
      still = motionQuery.matches;
      stop();
      start();
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      controller.abort();
      showFallback();
    };
    const onContextRestored = () => {
      controller = new AbortController();
      requested = false;
      if (inView) load();
    };

    io.observe(root);
    ro.observe(root);
    root.addEventListener("pointermove", onPointer);
    root.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      controller.abort();
      stop();
      stage?.dispose();
      io.disconnect();
      ro.disconnect();
      root.removeEventListener("pointermove", onPointer);
      root.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-doner-renderer="fallback"
      className={cn("relative aspect-[3/5]", className)}
      role="img"
      aria-label="Roasted doner meat slowly rotating on a steel spit in front of a glowing ceramic grill"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-14%] inset-y-[6%] rounded-[50%] bg-[radial-gradient(ellipse,rgb(227_93_27/0.18),transparent_68%)] blur-2xl"
      />
      <div
        ref={fallbackRef}
        aria-hidden="true"
        className="absolute inset-0 mx-auto w-[85%]"
      >
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <clipPath
            id="doner-fallback-silhouette"
            clipPathUnits="objectBoundingBox"
          >
            <path d="M0.07,0.035 C0.3,0.0 0.7,0.0 0.93,0.035 C1,0.2 0.985,0.46 0.86,0.75 C0.8,0.88 0.74,0.95 0.66,0.985 C0.56,1.005 0.44,1.005 0.34,0.985 C0.26,0.95 0.2,0.88 0.14,0.75 C0.015,0.46 0,0.2 0.07,0.035 Z" />
          </clipPath>
        </svg>
        <div
          aria-hidden="true"
          className="absolute inset-x-[-18%] inset-y-[-6%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_120_40/0.45),transparent)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[5%] h-[84%] w-[78%] -translate-x-1/2 rounded-2xl border border-[#2e2520] bg-[#140e0b] p-[4%] shadow-[0_0_60px_10px_rgb(255_110_30/0.25)]"
        >
          <div className="grid h-full grid-cols-3 gap-[5%]">
            {[0, 1, 2].map((col) => (
              <div key={col} className="grid grid-rows-8 gap-[5%]">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
                  <span key={row} className={MEAT_GRADIENT} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 h-full w-[3.4%] -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#4b5363,#e6ebf3_45%,#454c5b)]"
        />
        <div
          className="absolute left-[12%] top-[9.5%] h-[80%] w-[76%]"
          style={{ clipPath: "url(#doner-fallback-silhouette)" }}
        >
          <div className="flex h-full w-[200%]">
            <span className="h-full w-1/2 bg-[url(/images/doner-roasted-meat.webp)] bg-[length:100%_100%]" />
            <span className="h-full w-1/2 bg-[url(/images/doner-roasted-meat.webp)] bg-[length:100%_100%]" />
          </div>
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.88),rgb(0_0_0/0.25)_22%,rgb(255_210_160/0.14)_42%,transparent_58%,rgb(0_0_0/0.35)_80%,rgb(0_0_0/0.85))]" />
          <div className="absolute inset-y-0 right-0 w-[16%] bg-[linear-gradient(90deg,transparent,rgb(255_150_70/0.45))] mix-blend-screen" />
          <div className="absolute inset-x-0 top-0 h-[8%] bg-gradient-to-b from-black/60 to-transparent" />
        </div>
        <div
          aria-hidden="true"
          className="absolute left-[8%] top-[8.2%] h-[3%] w-[84%] rounded-[50%] bg-[linear-gradient(90deg,#5d6678,#e2e8f2_45%,#4a5263)] shadow-[0_4px_10px_rgb(0_0_0/0.5)]"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-[3.5%] left-[6%] h-[4.5%] w-[88%] rounded-[50%] border border-[#3a4252] bg-[radial-gradient(closest-side,#0b0e14,#1d2330)]"
        />
      </div>
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas without tabindex is not focusable; decorative only */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500 motion-reduce:transition-none"
      />
    </div>
  );
}
