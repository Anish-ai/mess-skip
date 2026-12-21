/**
 * Simulated campus clock (see DEMO_CLOCK in config.ts). Ticks every second.
 */
import { useSyncExternalStore } from 'react';
import { DEMO_CLOCK } from '../config';

function initialOffset(): number {
  if (!DEMO_CLOCK.enabled) return 0;
  const real = new Date();
  const target = new Date(real);
  target.setDate(real.getDate() + (DEMO_CLOCK.dayIndex - real.getDay()));
  const [h, m] = DEMO_CLOCK.startTime.split(':').map(Number);
  target.setHours(h, m, 0, 0);
  return target.getTime() - real.getTime();
}

let offset = initialOffset();
let now = Date.now() + offset;
const listeners = new Set<() => void>();
setInterval(() => {
  now = Date.now() + offset;
  listeners.forEach((l) => l());
}, 1000);

export const clock = {
  now: () => new Date(now),
  /** Jump the simulated clock forward (used by tracking fast-forward / demo). */
  advance(ms: number) {
    offset += ms;
    now = Date.now() + offset;
    listeners.forEach((l) => l());
  },
  reset() {
    offset = initialOffset();
    now = Date.now() + offset;
    listeners.forEach((l) => l());
  },
};

export function useNow(): Date {
  const t = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => now,
  );
  return new Date(t);
}
