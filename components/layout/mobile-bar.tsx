"use client";

import { useEffect, useState } from "react";
import { PhoneIcon } from "@/components/ui/icons";
import { SmartLink } from "@/components/ui/smart-link";
import { orderUrl, telHref } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Sticky call / order bar on small screens, shown after the hero. */
export function MobileBar() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > 0.7 * window.innerHeight);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div
      inert={!shown}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-night/90 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-transform duration-500 ease-out md:hidden",
        shown ? "translate-y-0" : "translate-y-full",
      )}
    >
      <div className="flex gap-3">
        <a
          href={telHref}
          aria-label="Call the shop"
          className="grid size-12 shrink-0 place-items-center rounded-full border border-led/25 text-led"
        >
          <PhoneIcon className="size-5" />
        </a>
        <SmartLink
          href={orderUrl}
          external
          className="flex h-12 flex-1 items-center justify-center rounded-full bg-red text-[0.95rem] font-extrabold uppercase tracking-wide text-white shadow-[0_10px_30px_-10px_rgb(227_36_27/0.9)]"
        >
          Order now
        </SmartLink>
      </div>
    </div>
  );
}
