"use client";

import { GhostButton, OrderButton } from "@/components/ui/button";
import { PhoneIcon } from "@/components/ui/icons";
import {
  barPosition,
  formatTime,
  nowInZone,
  toMinutes,
  WEEKDAYS,
  weekdayLabel,
} from "@/lib/hours";
import { mapsUrl, orderUrl, restaurant, telHref } from "@/lib/site";
import { useNowTick } from "@/lib/use-open";

/** Opening hours drawn as bars on a noon → 2am axis, plus the address card. */
export function FindUs() {
  const tick = useNowTick();
  const now = tick ? nowInZone(restaurant.timezone, tick) : null;
  const hours = restaurant.openingHours;
  const addressLines = restaurant.address
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section
      id="find-us"
      aria-labelledby="find-title"
      className="relative bg-night py-16 md:py-36"
    >
      <div className="mx-auto grid max-w-7xl gap-14 px-4 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
        <div className="min-w-0">
          <p className="t-eyebrow text-box">When the sign is on</p>
          <h2
            id="find-title"
            className="t-sign mt-4 text-[clamp(3rem,10vw,7rem)]"
          >
            Lights
            <br />
            <span className="led">on.</span>
          </h2>
          <ol className="mt-10 space-y-1.5" aria-label="Opening hours">
            {WEEKDAYS.map((day) => {
              const entry = hours[day];
              const today = now?.weekday === day;
              const open = toMinutes(entry?.open);
              const close = toMinutes(entry?.close);
              const runs = !entry?.closed && open !== null && close !== null;
              const start = runs ? barPosition(open) : 0;
              const end = runs ? barPosition(close, open) : 0;
              const marker =
                today && now && now.minutes >= 720
                  ? barPosition(now.minutes)
                  : null;
              return (
                <li
                  key={day}
                  className={`grid grid-cols-[2.6rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-3 py-2.5 sm:grid-cols-[6.5rem_minmax(0,1fr)_10.5rem] sm:gap-x-4 sm:py-3 ${today ? "bg-night-3 ring-1 ring-halo/40" : ""}`}
                >
                  <span
                    className={`text-sm font-extrabold uppercase tracking-wider ${today ? "text-led" : "text-mist"}`}
                  >
                    <span className="sm:hidden">
                      {weekdayLabel(day, restaurant.locale, "short")}
                    </span>
                    <span className="hidden sm:inline">
                      {weekdayLabel(day, restaurant.locale)}
                    </span>
                    {today && <span className="sr-only"> (today)</span>}
                  </span>
                  <span className="relative block h-2.5 rounded-full bg-line/70">
                    {runs && (
                      <span
                        className={`absolute inset-y-0 rounded-full ${today ? "bg-led shadow-[0_0_14px_2px_rgb(91_127_224/0.9)]" : "bg-halo/55"}`}
                        style={{
                          left: `${100 * start}%`,
                          width: `${100 * Math.max(0.02, end - start)}%`,
                        }}
                      />
                    )}
                    {marker !== null && marker > 0 && marker < 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 h-5.5 w-0.5 -translate-x-1/2 rounded bg-chair"
                        style={{ left: `${100 * marker}%` }}
                      />
                    )}
                  </span>
                  <span
                    className={`col-start-3 text-right text-xs tabular-nums sm:text-sm ${today ? "text-led" : "text-mist"}`}
                  >
                    {runs
                      ? `${formatTime(entry.open, restaurant.locale)} – ${formatTime(entry.close, restaurant.locale)}`
                      : "Closed"}
                  </span>
                </li>
              );
            })}
          </ol>
          <div
            aria-hidden="true"
            className="mt-3 hidden justify-between px-3 text-[0.7rem] uppercase tracking-widest text-mist/50 sm:ml-[7.5rem] sm:mr-[11.5rem] sm:flex"
          >
            <span>Noon</span>
            <span>6pm</span>
            <span>Midnight</span>
            <span>2am</span>
          </div>
        </div>
        <div className="lightbox grain flex min-w-0 flex-col self-start rounded-3xl p-6 md:p-9">
          <p className="t-eyebrow text-mist">Find the shop</p>
          <address className="t-wide mt-4 text-lg not-italic leading-snug sm:text-2xl sm:leading-tight md:text-3xl">
            {addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <a
            href={telHref}
            className="mt-4 inline-flex items-center gap-2 py-2 text-lg font-bold text-led hover:text-chair"
          >
            <PhoneIcon className="size-5" />
            {restaurant.phone}
          </a>
          <p className="mt-6 text-mist">
            Collect from the counter or have it delivered. Order ahead and it
            will be ready when you walk in.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <OrderButton href={orderUrl} size="lg" className="w-full">
              Order now
            </OrderButton>
            <div className="grid grid-cols-2 gap-3">
              <GhostButton href={mapsUrl} external className="w-full">
                Directions
              </GhostButton>
              <GhostButton href={telHref} className="w-full">
                Call
              </GhostButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
