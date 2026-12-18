"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { OrderButton } from "@/components/ui/button";
import { orderUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

interface Shot {
  src: string;
  alt: string;
  w: number;
  h: number;
}

interface StoryChapter {
  label: string;
  title: string;
  body: string;
  main: Shot;
  side?: Shot;
  corner?: Shot;
}

const CHAPTERS: StoryChapter[] = [
  {
    label: "Lights on",
    title: "The sign goes on.",
    body: "When the letters on the fascia light up, the grill is already warming and the counter is being set for the night.",
    main: {
      src: "/images/story/shopfront.webp",
      alt: "The shopfront at night, its THE BEST sign lit white above the window menu boards",
      w: 1344,
      h: 1800,
    },
  },
  {
    label: "Prep",
    title: "Cut for tonight.",
    body: "Cabbage, lettuce, red cabbage and tomato go into steel trays on the counter. The sauces line up behind the glass, so every order is finished the way you ask for it.",
    main: {
      src: "/images/story/salad.webp",
      alt: "Steel trays of shredded white cabbage, lettuce, red cabbage and sliced tomato on the counter",
      w: 1800,
      h: 1344,
    },
    side: {
      src: "/images/story/sauces.webp",
      alt: "Rows of sauce bottles and trays of marinated meat behind the counter glass",
      w: 1800,
      h: 1344,
    },
  },
  {
    label: "The grill",
    title: "Off the grill.",
    body: "Lamb and chicken come off the grill and straight into the box, with salad and warm bread. Garlic sauce, chilli sauce, a pickled pepper on top if you want one.",
    main: {
      src: "/images/story/kebab-naan.webp",
      alt: "Chargrilled lamb and chicken with shredded salad and naan bread in a takeaway box",
      w: 1800,
      h: 1344,
    },
    side: {
      src: "/images/story/mixed.webp",
      alt: "A mixed kebab with salad, garlic sauce and a green chilli, topped with pitta bread",
      w: 1344,
      h: 1800,
    },
  },
  {
    label: "To your door",
    title: "Boxed up, still hot.",
    body: "Pizza out of the oven, a burger with chips, cheesy chips for the walk home. Collect it from the counter, or have it brought to your door.",
    main: {
      src: "/images/story/pizza.webp",
      alt: "A cheese pizza fresh from the oven in an open box on the steel counter",
      w: 1344,
      h: 1800,
    },
    side: {
      src: "/images/food-burger-restored.webp",
      alt: "A burger and chips in a takeaway box",
      w: 1672,
      h: 941,
    },
    corner: {
      src: "/images/food-cheesy-chips-restored.webp",
      alt: "Chips covered in melted cheese",
      w: 1448,
      h: 1086,
    },
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Rounded photo that eases from a slight zoom to rest when its chapter is active. */
function Photo({
  shot,
  lit,
  className,
  sizes,
  delayed = false,
}: {
  shot: Shot;
  lit: boolean;
  className: string;
  sizes: string;
  delayed?: boolean;
}) {
  return (
    <figure className={`overflow-clip rounded-3xl bg-night-3 ${className}`}>
      <div
        className={`relative h-full w-full transition-transform duration-[1400ms] ease-out ${lit ? "scale-100" : "scale-[1.06]"}`}
        style={{ transitionDelay: delayed && lit ? "150ms" : "0ms" }}
      >
        <Image
          src={shot.src}
          alt={shot.alt}
          fill
          sizes={sizes}
          className="object-cover"
        />
      </div>
    </figure>
  );
}

function Collage({ chapter, lit }: { chapter: StoryChapter; lit: boolean }) {
  const { main, side, corner } = chapter;
  const portrait = main.h > main.w;
  return (
    <div className={side ? "relative pb-[18%] lg:pb-[14%]" : "relative"}>
      <Photo
        shot={main}
        lit={lit}
        className={
          portrait
            ? "mx-auto aspect-[4/5] w-full sm:w-[82%] lg:w-[78%]"
            : "aspect-[4/3] w-full"
        }
        sizes="(min-width: 1024px) 50vw, 100vw"
      />
      {side && (
        <Photo
          shot={side}
          lit={lit}
          delayed
          className={`absolute bottom-0 right-0 w-[52%] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)] ring-4 ring-night-2 ${side.h > side.w ? "aspect-[4/5] w-[42%]" : "aspect-[4/3]"}`}
          sizes="(min-width: 1024px) 28vw, 52vw"
        />
      )}
      {corner && (
        <Photo
          shot={corner}
          lit={lit}
          delayed
          className="absolute -top-6 left-0 aspect-square w-[30%] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)] ring-4 ring-night-2 lg:-left-6"
          sizes="(min-width: 1024px) 16vw, 30vw"
        />
      )}
    </div>
  );
}

/** "One night at The Best": sticky chapter index beside scrolling photo collages. */
export function Story() {
  const [active, setActive] = useState(0);
  const articles = useRef<(HTMLElement | null)[]>([]);
  const progressRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  // The chapter whose article crosses the middle band of the viewport is active.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(Number((entry.target as HTMLElement).dataset.step));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const el of articles.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, []);

  // Fill the vertical rule as the chapters scroll past.
  useEffect(() => {
    const track = trackRef.current;
    const bar = progressRef.current;
    if (!track || !bar) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = track.getBoundingClientRect();
      const p = Math.min(
        1,
        Math.max(0, (0.5 * window.innerHeight - box.top) / box.height),
      );
      bar.style.transform = `scaleY(${p})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <section
      id="story"
      aria-labelledby="story-title"
      className="relative bg-night-2 pb-16 pt-16 md:pb-32 md:pt-32"
    >
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="t-eyebrow text-halo">One night at The Best</p>
            <h2
              id="story-title"
              className="t-sign mt-4 text-[clamp(2.8rem,9vw,6.5rem)]"
            >
              From the counter
              <br />
              <span className="text-transparent [-webkit-text-stroke:2px_var(--color-led)]">
                to your door.
              </span>
            </h2>
          </div>
          <p className="max-w-xs text-sm text-mist md:text-right">
            Real photos from the shop, taken by customers and AI-enhanced for
            clarity. No stock photography.
          </p>
        </div>

        <div
          ref={trackRef}
          className="relative mt-14 lg:mt-20 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"
        >
          <div className="hidden lg:block">
            <div className="sticky top-28 flex h-[calc(100svh-9rem)] items-center">
              <div className="relative flex w-full gap-8">
                <div
                  aria-hidden="true"
                  className="relative w-px shrink-0 self-stretch bg-line"
                >
                  <span
                    ref={progressRef}
                    className="absolute inset-0 origin-top scale-y-0 bg-gradient-to-b from-halo to-chair"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <ol
                    className="flex flex-nowrap gap-x-4"
                    aria-label="Chapters"
                  >
                    {CHAPTERS.map((chapter, i) => (
                      <li key={chapter.label}>
                        <button
                          type="button"
                          onClick={() =>
                            articles.current[i]?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            })
                          }
                          className={cn(
                            "whitespace-nowrap py-2 text-[0.68rem] font-extrabold uppercase tracking-[0.12em] transition-colors",
                            i === active
                              ? "text-led"
                              : "text-mist/50 hover:text-mist",
                          )}
                          aria-current={i === active ? "step" : undefined}
                        >
                          {pad(i + 1)} {chapter.label}
                        </button>
                      </li>
                    ))}
                  </ol>
                  <div className="relative mt-8 grid">
                    {CHAPTERS.map((chapter, i) => (
                      <div
                        key={chapter.label}
                        aria-hidden={i !== active}
                        className={cn(
                          "col-start-1 row-start-1 transition-[opacity,transform] duration-700 ease-out",
                          i === active
                            ? "translate-y-0 opacity-100"
                            : "pointer-events-none translate-y-4 opacity-0",
                        )}
                      >
                        <p className="t-sign text-[7rem] leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(91_127_224/0.55)]">
                          {pad(i + 1)}
                        </p>
                        <h3 className="t-sign mt-4 text-5xl xl:text-6xl">
                          {chapter.title}
                        </h3>
                        <p className="mt-5 max-w-md text-lg leading-relaxed text-mist">
                          {chapter.body}
                        </p>
                        {i === CHAPTERS.length - 1 && (
                          <div className="mt-8">
                            <OrderButton href={orderUrl}>Order now</OrderButton>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-14 lg:space-y-0">
            {CHAPTERS.map((chapter, i) => (
              <article
                key={chapter.label}
                ref={(el) => {
                  articles.current[i] = el;
                }}
                data-step={i}
                aria-label={`${pad(i + 1)} ${chapter.label}: ${chapter.title}`}
                className="lg:flex lg:min-h-[100svh] lg:items-center"
              >
                <div className="w-full">
                  <div className="mb-7 lg:hidden">
                    <p className="t-eyebrow text-chair">
                      {pad(i + 1)} · {chapter.label}
                    </p>
                    <h3 className="t-sign mt-3 text-[clamp(2.2rem,10vw,3.5rem)]">
                      {chapter.title}
                    </h3>
                    <p className="mt-3 text-base leading-relaxed text-mist">
                      {chapter.body}
                    </p>
                  </div>
                  <Collage chapter={chapter} lit={i === active} />
                </div>
              </article>
            ))}
            <div className="lg:hidden">
              <OrderButton href={orderUrl} size="lg" className="w-full">
                Order now
              </OrderButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
