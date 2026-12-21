import { DROP_POINTS, HOSTELS, MEALS, MESS_MENU } from '../config';
import type { MealType } from '../types';
import { atTime } from './format';

export const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner'];

export const getHostel = (id: string) => HOSTELS.find((h) => h.id === id) ?? HOSTELS[0];
export const getDropPoint = (id: string) => DROP_POINTS.find((d) => d.id === id) ?? DROP_POINTS[0];
export const dropPointsFor = (hostelId: string) =>
  DROP_POINTS.filter((d) => d.hostelId === hostelId || d.hostelId === null);
export const mainGate = () => DROP_POINTS.find((d) => d.kind === 'main')!;

export const messDay = (d: Date) => MESS_MENU[d.getDay()];

/** The meal a student can still pre-book: first one whose cutoff hasn't passed. */
export function nextBookableMeal(now: Date): { meal: MealType; cutoff: Date } | null {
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
