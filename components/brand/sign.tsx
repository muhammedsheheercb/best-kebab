import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const TOP = ["T", "H", "E"];
const BOTTOM = ["B", "E", "S", "T"];

function Letter({
  char,
  index,
  lit,
}: {
  char: string;
  index: number;
  lit: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-block transition-[color,text-shadow] duration-300",
        lit ? "led ignite" : "led-off",
      )}
      style={{ "--d": `${0.15 + 0.13 * index}s` } as CSSProperties}
    >
      {char}
    </span>
  );
}

function Letters({ lit }: { lit: boolean }) {
  return (
    <>
      <span className="block text-left text-[0.4em] leading-none tracking-[0.04em]">
        {TOP.map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed letters; "T" and "E" repeat so position is the identity
          <Letter key={`t${i}`} char={c} index={i} lit={lit} />
        ))}
      </span>
      <span className="-mt-[0.02em] block">
        {BOTTOM.map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed letters; "T" and "E" repeat so position is the identity
          <Letter key={`b${i}`} char={c} index={i + 3} lit={lit} />
        ))}
      </span>
    </>
  );
}

/** The shop's "THE BEST" fascia, letter by letter, lit or unlit. */
export function Sign({
  lit,
  className,
  reflection = false,
}: {
  lit: boolean;
  className?: string;
  reflection?: boolean;
}) {
  return (
    <span
      className={cn(
        "t-sign relative inline-block whitespace-nowrap pr-[0.06em]",
        className,
      )}
    >
      <Letters lit={lit} />
      {reflection && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-full block -scale-y-100 opacity-[0.16] blur-[3px] [mask-image:linear-gradient(to_top,black,transparent_60%)]"
        >
          <Letters lit={lit} />
        </span>
      )}
    </span>
  );
}
