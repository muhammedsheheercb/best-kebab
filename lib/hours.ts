import type { Restaurant, Weekday } from "./site";

export const WEEKDAYS: Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

/** "12:30" → minutes after midnight. */
export function toMinutes(value: string | undefined): number | null {
  const match = value ? /^(\d{1,2}):(\d{2})/.exec(value.trim()) : null;
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h > 23 || m > 59 ? null : 60 * h + m;
}

/** "22:00" → "10pm", "12:30" → "12:30pm". */
export function formatTime(value: string, locale: string): string | null {
  const minutes = toMinutes(value);
  if (minutes === null) return null;
  if (minutes === 0) return "midnight";
  const date = new Date(
    Date.UTC(2000, 0, 1, Math.floor(minutes / 60), minutes % 60),
  );
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: minutes % 60 ? "2-digit" : undefined,
      hour12: true,
      timeZone: "UTC",
    })
      .format(date)
      .replace(/\s?([ap])\.?m\.?$/i, (_, ap: string) => `${ap.toLowerCase()}m`);
  } catch {
    return value;
  }
}

export function weekdayLabel(
  day: Weekday,
  locale: string,
  style: "long" | "short" = "long",
): string {
  const date = new Date(Date.UTC(2024, 0, 1 + WEEKDAYS.indexOf(day)));
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: style,
      timeZone: "UTC",
    }).format(date);
  } catch {
    return day;
  }
}

export interface ZonedNow {
  weekday: Weekday;
  minutes: number;
}

export function nowInZone(timezone: string, now = new Date()): ZonedNow {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-GB", {
      ...options,
      timeZone: timezone,
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-GB", options).formatToParts(now);
  }
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const weekday = part("weekday").toLowerCase() as Weekday;
  return {
    weekday: WEEKDAYS.includes(weekday) ? weekday : "monday",
    minutes: (Number(part("hour")) % 24) * 60 + Number(part("minute")),
  };
}

export type OpenState =
  | { state: "open" | "closing-soon"; until: string | null }
  | {
      state: "closed";
      next: { weekday: Weekday; time: string | null } | null;
    };

export function openState(r: Restaurant, now = new Date()): OpenState {
  const hours = r.openingHours;
  const { weekday, minutes } = nowInZone(r.timezone, now);
  const index = WEEKDAYS.indexOf(weekday);
  const dayAt = (offset: number) => {
    const d = WEEKDAYS[(index + offset + 7) % 7];
    return { d, row: hours[d] };
  };

  // Still inside yesterday's past-midnight shift?
  const yesterday = dayAt(-1).row;
  if (!yesterday.closed) {
    const open = toMinutes(yesterday.open);
    const close = toMinutes(yesterday.close);
    if (open !== null && close !== null && close < open && minutes < close) {
      return {
        state: close - minutes <= 45 ? "closing-soon" : "open",
        until: formatTime(yesterday.close, r.locale),
      };
    }
  }

  const today = hours[weekday];
  if (!today.closed) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (open !== null && close !== null) {
      const overnight = close < open;
      const isOpen = overnight
        ? minutes >= open
        : minutes >= open && minutes < close;
      if (isOpen) {
        const left = overnight ? close + 1440 - minutes : close - minutes;
        return {
          state: left <= 45 ? "closing-soon" : "open",
          until: formatTime(today.close, r.locale),
        };
      }
      if (minutes < open) {
        return {
          state: "closed",
          next: { weekday, time: formatTime(today.open, r.locale) },
        };
      }
    }
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const { d, row } = dayAt(offset);
    if (!row.closed && toMinutes(row.open) !== null) {
      return {
        state: "closed",
        next: { weekday: d, time: formatTime(row.open, r.locale) },
      };
    }
  }
  return { state: "closed", next: null };
}

export interface StatusWords {
  lit: boolean;
  short: string;
  long: string;
}

export function statusWords(
  state: OpenState | null,
  r: Restaurant,
): StatusWords | null {
  if (!state) return null;
  if (state.state !== "closed") {
    return state.state === "open"
      ? {
          lit: true,
          short: "Open now",
          long: state.until ? `Open now, till ${state.until}` : "Open now",
        }
      : {
          lit: true,
          short: "Closing soon",
          long: state.until
            ? `Closing soon, at ${state.until}`
            : "Closing soon",
        };
  }
  if (!state.next) return { lit: false, short: "Closed", long: "Closed" };
  const today = nowInZone(r.timezone).weekday;
  const day =
    state.next.weekday === today
      ? "today"
      : weekdayLabel(state.next.weekday, r.locale);
  const time = state.next.time ? ` ${state.next.time}` : "";
  return {
    lit: false,
    short:
      `Opens ${day === "today" ? "" : `${day} `}${state.next.time ?? ""}`.trim(),
    long: `Lights on ${day}${time ? `,${time}` : ""}`,
  };
}

/** Position of a time on the noon → 2am bar, as a 0–1 fraction. */
export function barPosition(minutes: number, openedAt?: number): number {
  const m =
    openedAt !== undefined && minutes <= openedAt ? minutes + 1440 : minutes;
  return Math.min(1, Math.max(0, (m - 720) / 840));
}

export function formatPrice(value: number, r: Restaurant): string {
  try {
    return new Intl.NumberFormat(r.locale, {
      style: "currency",
      currency: r.currency,
    }).format(value);
  } catch {
    return value.toFixed(2);
  }
}
