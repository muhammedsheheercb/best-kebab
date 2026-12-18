"use client";

import { useMemo, useSyncExternalStore } from "react";
import { type OpenState, openState } from "./hours";
import type { Restaurant } from "./site";

const TICK_MS = 30_000;

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, TICK_MS);
  return () => window.clearInterval(id);
}

const getTick = () => Math.floor(Date.now() / TICK_MS);
const getServerTick = () => null;

/**
 * The current time, refreshed every 30 seconds. `null` on the server and
 * during hydration, so the prerendered HTML never bakes in a time.
 */
export function useNowTick(): Date | null {
  const tick = useSyncExternalStore(subscribe, getTick, getServerTick);
  return useMemo(
    () => (tick === null ? null : new Date(tick * TICK_MS)),
    [tick],
  );
}

export function useOpen(r: Restaurant): OpenState | null {
  const now = useNowTick();
  return useMemo(() => (now ? openState(r, now) : null), [now, r]);
}
