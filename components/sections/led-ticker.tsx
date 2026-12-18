"use client";

import { Marquee } from "@/components/motion/marquee";
import { statusWords } from "@/lib/hours";
import { restaurant } from "@/lib/site";
import { useOpen } from "@/lib/use-open";

// "…, Thornton-Cleveleys FY5 3NE" → "Thornton-Cleveleys"
const town = restaurant.address
  .match(/([A-Za-z][A-Za-z -]+?)\s+[A-Z]{1,2}\d/)?.[1]
  ?.split(",")
  .pop()
  ?.trim();

const dotMatrixMask = {
  WebkitMaskImage: "radial-gradient(circle, #000 52%, transparent 58%)",
  maskImage: "radial-gradient(circle, #000 52%, transparent 58%)",
  WebkitMaskSize: "7px 7px",
  maskSize: "7px 7px",
};

const strapline = [
  "The Best",
  "Pizza & Kebab House",
  ...(town ? [town] : []),
  "Order online",
];

/** Red dot-matrix shop sign over a tilted outline strapline. */
export function LedTicker() {
  const status = statusWords(useOpen(restaurant), restaurant);
  const words = [
    "Kebab",
    "Pizza",
    "Burger",
    ...(status ? [status.long] : []),
    "Collection & delivery",
    ...(town ? [town] : []),
    "Order online",
  ];

  return (
    <section
      aria-label="Shop sign"
      className="relative z-10 overflow-clip bg-night py-10 md:py-14"
    >
      <div className="relative mx-auto border-y border-[#1d1410] bg-[#0b0706] shadow-[inset_0_0_40px_rgb(0_0_0/0.9),0_0_60px_-10px_rgb(227_36_27/0.35)]">
        <div className="py-3 md:py-4" style={dotMatrixMask}>
          <Marquee
            duration={38}
            className="t-sign text-[clamp(2.6rem,7vw,5.5rem)] leading-none text-[#ff3b1f] [text-shadow:0_0_12px_rgb(255_80_30/0.9),0_0_30px_rgb(255_60_20/0.6)]"
          >
            {words.map((word, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the status word changes text in place
              <span key={i} className="flex items-center">
                <span className="px-6 md:px-10">{word}</span>
                <span className="text-chair">✦</span>
              </span>
            ))}
          </Marquee>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgb(255 90 50 / 0.5) 1.4px, transparent 1.8px)",
            backgroundSize: "7px 7px",
          }}
        />
      </div>
      <div className="relative -mt-3 rotate-[-2.5deg] scale-[1.04] border-y border-line bg-night-2/95 py-3 md:-mt-4">
        <Marquee
          duration={52}
          reverse
          className="t-wide text-sm tracking-[0.3em] text-transparent [-webkit-text-stroke:1px_rgb(243_246_255/0.7)] md:text-lg"
        >
          {[0, 1].map((copy) => (
            <span key={copy} className="flex items-center">
              {strapline.map((word) => (
                <span key={word} className="flex items-center">
                  <span className="px-8">{word}</span>
                  <span className="size-1.5 rounded-full bg-halo shadow-[0_0_8px_2px_rgb(91_127_224/0.8)]" />
                </span>
              ))}
            </span>
          ))}
        </Marquee>
      </div>
    </section>
  );
}
