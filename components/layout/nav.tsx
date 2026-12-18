"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { OrderButton } from "@/components/ui/button";
import { SmartLink } from "@/components/ui/smart-link";
import { statusWords } from "@/lib/hours";
import { navLinks, orderUrl, restaurant } from "@/lib/site";
import { useOpen } from "@/lib/use-open";
import { cn } from "@/lib/utils";

export function Nav() {
  const status = statusWords(useOpen(restaurant), restaurant);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-500",
        scrolled
          ? "border-b border-line/70 bg-night/85 backdrop-blur-md"
          : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:h-[4.5rem] md:px-8">
        <a
          href="#top"
          className="shrink-0"
          aria-label={`${restaurant.name}, back to top`}
        >
          <Logo
            priority
            className="h-11 w-auto md:h-12"
            title={restaurant.name}
          />
        </a>
        <nav
          aria-label="Sections"
          className="ml-6 hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((link) => (
            <SmartLink
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-sm font-bold uppercase tracking-wider text-mist transition-colors hover:text-led aria-[current=page]:text-led"
              style={{ fontVariationSettings: '"wdth" 110' }}
            >
              {link.label}
            </SmartLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {status && (
            <span className="hidden items-center gap-2 rounded-full border border-line bg-night-2/70 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-mist sm:inline-flex">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 rounded-full",
                  status.lit
                    ? "bg-box shadow-[0_0_10px_2px_rgb(140_255_90/0.7)]"
                    : "bg-mist/40",
                )}
              />
              {status.short}
            </span>
          )}
          <OrderButton href={orderUrl} size="sm">
            Order
          </OrderButton>
        </div>
      </div>
    </header>
  );
}
