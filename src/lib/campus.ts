import { DROP_POINTS, HOSTELS, MEALS, MESS_MENU } from '../config';
import type { MealType, MessMeal } from '../types';
import { atTime } from './format';

export const MEAL_ORDER: ('breakfast' | 'lunch' | 'dinner')[] = ['breakfast', 'lunch', 'dinner'];

export const getHostel = (id: string) => HOSTELS.find((h) => h.id === id) ?? HOSTELS[0];
export const getDropPoint = (id: string) => DROP_POINTS.find((d) => d.id === id) ?? DROP_POINTS[0];
export const dropPointsFor = (hostelId: string) =>
  DROP_POINTS.filter((d) => d.hostelId === hostelId || d.hostelId === null);
export const mainGate = () => DROP_POINTS.find((d) => d.kind === 'main')!;

export const messDay = (d: Date) => MESS_MENU[d.getDay()];

/** Date shifted by whole days (0 = today, 1 = tomorrow). */
export function shiftDay(d: Date, offset: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + offset);
  return x;
}

const LATE: MessMeal = { items: ['Mess closed'], skipPct: 0, closed: true };
/** Mess meal for a date (late-night has no mess). */
export function messMeal(d: Date, meal: MealType): MessMeal {
  return meal === 'latenight' ? LATE : messDay(d)[meal];
}

/** Next upcoming mess meals (from now) that contain a disliked dish. */
export function upcomingDislikes(now: Date, dislikes: string[], days = 3) {
  const out: { dayOffset: number; meal: 'breakfast' | 'lunch' | 'dinner'; item: string; cutoff: Date }[] = [];
  for (let off = 0; off <= days; off++) {
    const d = shiftDay(now, off);
    for (const m of MEAL_ORDER) {
      const cutoff = atTime(d, MEALS[m].cutoff);
      if (cutoff <= now) continue;
      const item = messDay(d)[m].items.find((it) => dislikes.some((x) => it.toLowerCase().includes(x.toLowerCase())));
      if (item) out.push({ dayOffset: off, meal: m, item, cutoff });
    }
  }
  return out;
}

/** The meal a student can still pre-book: first one whose cutoff hasn't passed. */
export function nextBookableMeal(now: Date): { meal: (typeof MEAL_ORDER)[number]; cutoff: Date } | null {
  const day = messDay(now);
  for (const m of MEAL_ORDER) {
    const cutoff = atTime(now, MEALS[m].cutoff);
    if (cutoff > now && !day[m].closed) return { meal: m, cutoff };
  }
  return null;
}

/** Crowd skip % for a hostel+meal, with a little live wobble. */
export function skipPct(hostelId: string, base: number, wobble = 0): number {
  const h = getHostel(hostelId);
  return Math.max(3, Math.min(97, Math.round(base + h.skipBias + wobble)));
}

export const VOTE_PARTICIPATION = 0.44;
