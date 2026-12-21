/**
 * SAMPLE data for the business views. Everything is generated deterministically
 * from config.ts (hostels, mess menu, restaurants, fee tiers) so the numbers stay
 * consistent with the student app. Not real Swiggy data.
 */
import { HOSTELS, MEALS, MESS_MENU, MESS_PASS, OPS, PRICING, RESTAURANTS } from '../config';
import { seeded } from '../lib/random';
import { clock } from '../lib/clock';
import { batchFee } from '../lib/pricing';
import type { MealType } from '../types';

export const MEALS3 = ['breakfast', 'lunch', 'dinner'] as const;
export const DAYS = MESS_MENU.map((d) => d.day);

/** Skip % per hostel × meal for one weekday (mirrors the crowd vote in the app). */
export function skipGrid(dayIdx: number) {
  const day = MESS_MENU[dayIdx];
  return HOSTELS.map((h) => ({
    hostel: h.short,
    values: MEALS3.map((m) => (day[m].closed ? null : Math.max(3, Math.min(97, day[m].skipPct + h.skipBias)))),
  }));
}

/** Delivery cost per order as the batch fills vs. a solo order. */
export function costCurve() {
  return Array.from({ length: PRICING.batchCapacity }, (_, i) => {
    const n = i + 1;
    return { orders: n, batched: Math.round(OPS.riderTripCost / n), fee: batchFee(n), solo: OPS.soloOrderCost };
  });
}

/** Tomorrow's forecast orders per slot (all pilot hostels). */
export function slotForecast() {
  const rnd = seeded(7);
  const meals: MealType[] = ['breakfast', 'lunch', 'dinner', 'latenight'];
  const tomorrow = MESS_MENU[(clock.now().getDay() + 1) % 7];
  return meals.flatMap((m) =>
    MEALS[m].slots.map((slot, i) => {
      const skip = m === 'latenight' ? 30 : tomorrow[m].skipPct;
      const base = MEALS[m].slotBaseOrders[i] * HOSTELS.length * (0.6 + skip / 100);
      const forecast = Math.round(base * (0.9 + rnd() * 0.25));
      return { slot, meal: m, forecast, low: Math.round(forecast * 0.85), high: Math.round(forecast * 1.15) };
    }),
  );
}

/** Distribution of batch sizes over the last 14 days. */
export function batchHistogram() {
  return [
    { bucket: '1–3', batches: 9 },
    { bucket: '4–7', batches: 21 },
    { bucket: '8–11', batches: 38 },
    { bucket: '12–15', batches: 57 },
    { bucket: '16–20', batches: 24 },
  ];
}

/** Top dishes by orders this week. */
export function topDishes() {
  const rnd = seeded(11);
  return RESTAURANTS.filter((r) => r.bulkReady)
    .flatMap((r) => r.menu.map((d) => ({ dish: d.name.split(' (')[0].split(' + ')[0], restaurant: r.name, orders: Math.round(d.rating * 22 + rnd() * 60 + (d.studentPrice <= 109 ? 35 : 0)) })))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 8);
}

/** Mess Pass weekly retention by plan (share of week-1 holders still active). */
export function passRetention() {
  const decay: Record<number, number> = { 3: 0.9, 5: 0.94, 7: 0.955 };
  return Array.from({ length: 8 }, (_, w) => {
    const row: Record<string, number> = { week: w + 1 };
    for (const p of MESS_PASS.plans) row[`${p.meals}-meal`] = Math.round(100 * Math.pow(decay[p.meals], w));
    return row;
  });
}

/** Orders for one partner kitchen per slot, split by hostel and dish (sample). */
export function partnerOrders(restaurantId: string) {
  const r = RESTAURANTS.find((x) => x.id === restaurantId) ?? RESTAURANTS[0];
  const rnd = seeded(restaurantId.length * 31 + 5);
  const meals: MealType[] = r.lateNight ? ['lunch', 'dinner', 'latenight'] : ['lunch', 'dinner'];
  return meals.flatMap((m) =>
    MEALS[m].slots.map((slot, i) => {
      const hostels = HOSTELS.map((h) => ({ hostel: h.short, orders: Math.max(0, Math.round(MEALS[m].slotBaseOrders[i] * (0.3 + rnd() * 0.5))) }));
      const total = hostels.reduce((a, h) => a + h.orders, 0);
      // spread the total over the menu, weighted by rating
      const weights = r.menu.map((d) => d.rating ** 3 * (0.6 + rnd()));
      const sum = weights.reduce((a, b) => a + b, 0);
      let left = total;
      const dishes = r.menu.map((d, j) => {
        const q = j === r.menu.length - 1 ? left : Math.round((total * weights[j]) / sum);
        left -= q;
        return { dish: d, qty: Math.max(0, q) };
      });
      return { meal: m, slot, cutoff: MEALS[m].cutoff, hostels, total, dishes };
    }),
  );
}

/** Anonymised mess dish ratings (sample) for the student-council report. */
export function messRatings() {
  const rnd = seeded(23);
  const seen = new Map<string, { dish: string; meals: string[]; skip: number[] }>();
  MESS_MENU.forEach((d) =>
    MEALS3.forEach((m) => {
      const meal = d[m];
      if (meal.closed) return;
      const main = meal.items[0];
      const e = seen.get(main) ?? { dish: main, meals: [], skip: [] };
      e.meals.push(`${d.day.slice(0, 3)} ${m}`);
      e.skip.push(meal.skipPct);
      seen.set(main, e);
    }),
  );
  return [...seen.values()]
    .map((e) => {
      const skip = Math.round(e.skip.reduce((a, b) => a + b, 0) / e.skip.length);
      const rating = Math.round((4.6 - skip / 22 + (rnd() - 0.5) * 0.3) * 10) / 10;
      return { dish: e.dish, served: e.meals.join(', '), skip, rating: Math.max(1.2, Math.min(4.8, rating)), votes: Math.round(180 + rnd() * 260) };
    })
    .sort((a, b) => a.rating - b.rating);
}
