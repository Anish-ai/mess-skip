/**
 * Simulated campus clock (see DEMO_CLOCK in config.ts). In demo mode the clock
 * is frozen at the story time and only moves when a screen sets it (tracking);
 * with the demo clock off it follows the device clock.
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
function emit() {
  listeners.forEach((l) => l());
}
if (!DEMO_CLOCK.enabled) {
  setInterval(() => {
    now = Date.now();
    emit();
  }, 1000);
}

export const clock = {
  now: () => new Date(now),
  /** Sim-minus-real offset (ms), for stamping log entries in story time. */
  offset: () => offset,
  /** Jump the simulated clock forward (used by tracking fast-forward / demo). */
  advance(ms: number) {
    offset += ms;
    now += ms;
    emit();
  },
  /** Set the story time to HH:MM, `dayOffset` days after the demo day. */
  setTime(hhmm: string, dayOffset = 0) {
    if (!DEMO_CLOCK.enabled) return;
    const [h, m] = hhmm.split(':').map(Number);
    const base = new Date(Date.now() + initialOffset());
    base.setDate(base.getDate() + dayOffset);
    base.setHours(h, m, 0, 0);
    offset = base.getTime() - Date.now();
    now = base.getTime();
    emit();
  },
  reset() {
    offset = initialOffset();
    now = Date.now() + offset;
    emit();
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
