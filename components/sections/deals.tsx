import type { CSSProperties } from "react";
import { Reveal } from "@/components/motion/reveal";
import { SmartLink } from "@/components/ui/smart-link";
import { deals, menuAnchor } from "@/lib/site";

/** Ticket notches punched into both edges, level with the dashed tear line. */
const notch =
  "radial-gradient(circle 11px at 0 calc(100% - 6.25rem), transparent 10.5px, #000 11px), radial-gradient(circle 11px at 100% calc(100% - 6.25rem), transparent 10.5px, #000 11px)";

const ticketMask: CSSProperties = {
  WebkitMaskImage: notch,
  WebkitMaskComposite: "source-in",
  maskImage: notch,
  maskComposite: "intersect",
};

export function Deals() {
  return (
    <section
      id="deals"
      aria-labelledby="deals-title"
      className="relative overflow-clip bg-red py-16 md:py-32"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(80%_60%_at_20%_0%,rgb(255_255_255/0.16),transparent_60%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 md:px-8">
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2
            id="deals-title"
            className="t-sign text-[clamp(2.2rem,9.4vw,7rem)] text-white"
          >
            Feeding
            <br />
            everyone?
          </h2>
          <p className="max-w-sm text-lg text-white/85 md:text-right">
            Boxes and deals from the board, for the whole house or just a hungry
            one.
          </p>
        </Reveal>
      </div>
      <ul className="no-scrollbar relative mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-auto md:mt-16 md:grid md:max-w-7xl md:grid-cols-3 md:gap-5 md:overflow-visible md:px-8">
        {deals.map((deal, i) => (
          <li
            key={deal.id}
            className="w-[80vw] shrink-0 snap-center sm:w-[55vw] md:w-auto"
          >
            <Reveal delay={(i % 3) * 0.06} className="h-full">
              <SmartLink
                href={menuAnchor(deal.anchor)}
                className="group flex h-full flex-col rounded-2xl bg-night p-7 text-led shadow-[0_24px_60px_-24px_rgb(0_0_0/0.7)] transition-transform duration-500 ease-out hover:-translate-y-1"
                style={ticketMask}
              >
                <span className="t-eyebrow text-chair">{deal.section}</span>
                <span className="t-wide mt-3 text-2xl leading-tight">
                  {deal.name}
                </span>
                <span className="mt-2 text-mist">{deal.description}</span>
                <span aria-hidden="true" className="min-h-6 flex-1" />
                <span className="flex h-[4.5rem] items-end justify-between border-t border-dashed border-line pt-5">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-mist transition-colors group-hover:text-led">
                    On the board →
                  </span>
                  <span className="t-sign text-4xl tabular-nums text-led">
                    {deal.price}
                  </span>
                </span>
              </SmartLink>
            </Reveal>
          </li>
        ))}
        <li aria-hidden="true" className="w-1 shrink-0 md:hidden" />
      </ul>
    </section>
  );
}
