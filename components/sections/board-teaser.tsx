import type { CSSProperties } from "react";
import { SplitReveal } from "@/components/motion/split-reveal";
import { SmartLink } from "@/components/ui/smart-link";
import { excludedRoutes, menuAnchor, menuSections } from "@/lib/site";

export function BoardTeaser() {
  return (
    <section
      id="board"
      aria-labelledby="teaser-title"
      className="relative overflow-clip bg-night py-20 md:py-32"
    >
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-[60%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-halo/10 blur-[110px]"
      />
      <div className="relative mx-auto max-w-7xl px-4 text-center md:px-8">
        <p className="t-eyebrow text-box">Live from the shop</p>
        <h2
          id="teaser-title"
          className="t-sign mt-4 text-[clamp(3.2rem,11vw,8rem)]"
        >
          <SplitReveal text="The full" />{" "}
          <span
            className="led rise inline-block"
            style={{ "--rise": "0.35s" } as CSSProperties}
          >
            menu.
          </span>
        </h2>
        <p className="mx-auto mt-6 max-w-md text-lg text-mist">
          Every dish and every price, straight from the shop&apos;s system.
        </p>
        <ul
          className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2.5"
          aria-label="Menu sections"
        >
          {menuSections.map((section) => (
            <li key={section.anchor}>
              <SmartLink
                href={menuAnchor(section.anchor)}
                className="inline-flex h-11 items-center rounded-full border border-line px-5 text-sm font-extrabold uppercase tracking-wider text-mist transition-[color,border-color,box-shadow] duration-300 hover:border-halo/60 hover:text-led hover:shadow-[0_0_24px_rgb(91_127_224/0.35)]"
                style={{ fontVariationSettings: '"wdth" 105' }}
              >
                {section.name}
              </SmartLink>
            </li>
          ))}
        </ul>
        <SmartLink
          href={excludedRoutes.menu}
          className="group mt-10 inline-flex h-14 items-center gap-3 rounded-full bg-led px-8 text-base font-extrabold uppercase tracking-wide text-night shadow-[0_0_40px_rgb(91_127_224/0.45)] transition-[box-shadow,transform] duration-300 hover:shadow-[0_0_60px_rgb(91_127_224/0.7)] active:scale-[0.98]"
          style={{ fontVariationSettings: '"wdth" 112' }}
        >
          View the menu
          <span
            aria-hidden="true"
            className="transition-transform duration-300 group-hover:translate-x-1"
          >
            →
          </span>
        </SmartLink>
      </div>
    </section>
  );
}
