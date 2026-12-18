"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Looping doner video over a still poster; brightens when the shop is lit. */
export function HeroVideo({ lit }: { lit: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const saveData = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    if (reduced || saveData) return;

    video.src = window.matchMedia("(min-width: 768px)").matches
      ? "/hero/doner-1080.mp4"
      : "/hero/doner-720.mp4";
    const onPlaying = () => setPlaying(true);
    video.addEventListener("playing", onPlaying);

    let inView = true;
    const sync = () => {
      if (inView && !document.hidden) video.play().catch(() => {});
      else video.pause();
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    io.observe(video);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.removeEventListener("playing", onPlaying);
      video.pause();
    };
  }, []);

  const tone = lit
    ? "brightness-[0.78] saturate-[1.15]"
    : "brightness-[0.5] saturate-[0.75]";

  return (
    <div className="absolute inset-0">
      {/* biome-ignore lint/performance/noImgElement: decorative LCP poster; must sit exactly under the video with CSS filters */}
      <img
        src="/hero/poster.jpg"
        alt=""
        fetchPriority="high"
        className={cn(
          "absolute inset-0 h-full w-full object-cover object-[50%_40%] transition-[filter] duration-[1600ms]",
          tone,
        )}
      />
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: muted background video without controls is not focusable */}
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        className={cn(
          "absolute inset-0 h-full w-full object-cover object-[50%_40%] transition-[opacity,filter] duration-[1600ms]",
          tone,
          playing ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  hue: number;
  flick: number;
}

/** Sparks drifting up off the grill; denser and brighter when lit. */
export function Embers({ lit }: { lit: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const litRef = useRef(lit);

  useEffect(() => {
    litRef.current = lit;
  }, [lit]);

  useEffect(() => {
    const canvas = ref.current;
    if (
      !canvas ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let embers: Ember[] = [];
    const spawn = (anywhere: boolean): Ember => ({
      x: width * (0.25 + 0.6 * Math.random()),
      y: anywhere
        ? Math.random() * height
        : height * (0.75 + 0.3 * Math.random()),
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.35 + 0.9 * Math.random()),
      r: 0.6 + 1.8 * Math.random(),
      life: 0,
      max: 240 + 420 * Math.random(),
      hue: 18 + 26 * Math.random(),
      flick: Math.random() * Math.PI * 2,
    });
    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      embers = Array.from({ length: width < 768 ? 40 : 90 }, () => spawn(true));
    };
    resize();

    let frame = 0;
    let visible = true;
    let tick = 0;
    const draw = () => {
      frame = 0;
      if (!visible || document.hidden) return;
      tick += 1;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      const isLit = litRef.current;
      const count = isLit ? embers.length : Math.floor(0.4 * embers.length);
      for (let i = 0; i < count; i++) {
        const e = embers[i];
        e.life += 1;
        e.vx += 0.006 * Math.sin((tick + 37 * i) * 0.012);
        e.x += e.vx;
        e.y += e.vy;
        if (e.life > e.max || e.y < -10) {
          embers[i] = spawn(false);
          continue;
        }
        const alpha =
          Math.min(1, e.life / 40) *
          (1 - e.life / e.max) *
          (0.65 + 0.35 * Math.sin(0.25 * tick + e.flick)) *
          (isLit ? 0.9 : 0.45);
        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 5 * e.r);
        glow.addColorStop(0, `hsla(${e.hue + 20}, 100%, 75%, ${alpha})`);
        glow.addColorStop(0.35, `hsla(${e.hue}, 100%, 55%, ${0.55 * alpha})`);
        glow.addColorStop(1, `hsla(${e.hue}, 100%, 45%, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 5 * e.r, 0, 2 * Math.PI);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    const onVisibility = () => {
      if (!document.hidden && visible && !frame)
        frame = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas without tabindex is not focusable; decorative only
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
