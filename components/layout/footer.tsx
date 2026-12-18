"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Sign } from "@/components/brand/sign";
import { OrderButton } from "@/components/ui/button";
import { statusWords } from "@/lib/hours";
import { orderUrl, restaurant } from "@/lib/site";
import { useOpen } from "@/lib/use-open";
import { cn } from "@/lib/utils";

export function Footer() {
  const signRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const status = statusWords(useOpen(restaurant), restaurant);
  // The footer sign lights once it scrolls into view, if the shop is open.
  const lit = seen && (!status || status.lit);

  useEffect(() => {
    const el = signRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setSeen(true),
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-clip border-t border-line bg-night pb-28 pt-20 md:pb-12 md:pt-28">
      <div
        aria-hidden="true"
        className={cn(
          "absolute left-1/2 top-24 h-64 w-[80vw] -translate-x-1/2 rounded-full bg-halo/25 blur-[100px] transition-opacity duration-[1500ms]",
          lit ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={signRef}
        aria-hidden="true"
        className="relative select-none text-center"
      >
        <Sign lit={lit} className="text-[clamp(4.2rem,24vw,19rem)]" />
      </div>
      <div className="relative mx-auto mt-14 flex max-w-7xl flex-col gap-10 px-4 md:mt-20 md:flex-row md:items-end md:justify-between md:px-8">
        <div className="flex items-center gap-5">
          <Logo className="h-20 w-auto md:h-24" title={restaurant.name} />
          <div className="text-sm text-mist">
            <p>{restaurant.address}</p>
            <p className="mt-1">{restaurant.phone}</p>
          </div>
        </div>
        <OrderButton href={orderUrl}>Order now</OrderButton>
      </div>
      <div className="relative mx-auto mt-12 flex max-w-7xl flex-col gap-2 border-t border-line px-4 pt-6 text-xs text-mist/60 md:flex-row md:justify-between md:px-8">
        <p>
          © {year} {restaurant.name}
        </p>
        <p>
          Menu, prices and opening hours are live from the shop’s Swiftt system.
        </p>
      </div>
    </footer>
  );
}
