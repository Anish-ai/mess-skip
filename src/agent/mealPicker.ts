/**
 * AI meal picker. Turns a free-text craving + the student's profile into
 * 3 ranked meals by chaining Swiggy Food MCP tools:
 *   search_restaurants → get_restaurant_menu → update_food_cart
 *   → get_bill_breakdown → apply_coupon
 * Intent parsing is rule-based in the prototype; in production an LLM would
 * call the same tools.
 */
import { BATCH_MAX_ETA_MIN, RESTAURANTS } from '../config';
import { activityLog } from '../mcp/activityLog';
import * as food from '../mcp/swiggyFood';
import type { Diet, Dish, MealPick, Profile, Restaurant, SpiceLevel } from '../types';
import { getHostel } from '../lib/campus';

export interface Intent {
  diet: Diet;
  dietFromText: boolean;
  spice: 'spicy' | 'mild' | null;
  maxPrice: number;
  priceFromText: boolean;
  tags: string[];
}

const TAG_WORDS: Record<string, string[]> = {
  biryani: ['biryani', 'biriyani', 'dum'],
  chinese: ['chinese', 'noodles', 'manchurian', 'momos', 'schezwan', 'fried rice'],
  bihari: ['litti', 'chokha', 'bihari', 'sattu'],
  thali: ['thali', 'full meal'],
  protein: ['protein', 'gym', 'chicken', 'egg', 'mutton', 'paneer'],
  homely: ['homely', 'ghar', 'home', 'comfort', 'dal'],
  light: ['light', 'healthy', 'khichdi', 'sick', 'simple'],
  paneer: ['paneer'],
  roll: ['roll', 'wrap'],
  punjabi: ['punjabi', 'naan', 'butter', 'dal makhani'],
  studyfuel: ['study', 'exam', 'fuel', 'night', 'awake'],
  caffeine: ['coffee', 'chai', 'caffeine', 'awake'],
};

export function parseIntent(text: string, profile: Profile): Intent {
  const t = text.toLowerCase();
  let diet: Diet = profile.diet;
  let dietFromText = true;
  if (/\bjain\b/.test(t)) diet = 'jain';
  else if (/non[\s-]?veg|chicken|mutton|\begg|fish/.test(t)) diet = 'nonveg';
  else if (/\bveg\b|vegetarian|pure veg/.test(t)) diet = 'veg';
  else dietFromText = false;

  let spice: Intent['spice'] = null;
  if (/spicy|teekha|tikha|hot|fiery|mirchi/.test(t)) spice = 'spicy';
  else if (/mild|less spicy|not spicy|light|bland/.test(t)) spice = 'mild';

  const m = t.match(/(?:under|below|within|upto|up to|max|less than|<|₹|rs\.?)\s*₹?\s*(\d{2,3})/);
  const maxPrice = m ? Number(m[1]) : profile.budget;

  const tags = Object.entries(TAG_WORDS)
    .filter(([, words]) => words.some((w) => t.includes(w)))
    .map(([tag]) => tag);

  return { diet, dietFromText, spice, maxPrice, priceFromText: !!m, tags };
}

const SPICE_LABEL: Record<SpiceLevel, string> = { 0: 'no-spice', 1: 'mild', 2: 'medium-spicy', 3: 'spicy 🌶️' };

function dietOk(d: Dish, diet: Diet) {
  if (diet === 'jain') return d.jain;
  if (diet === 'veg') return d.diet === 'veg';
  return true;
}

function scoreDish(d: Dish, r: Restaurant, intent: Intent, profile: Profile) {
  let score = d.rating * 2 + r.rating;
  const reasons: string[] = [];

  if (intent.diet === 'jain') reasons.push('Jain: no onion-garlic ✓');
  else if (intent.diet === 'veg') reasons.push(`Pure veg ✓ ${intent.dietFromText ? 'as asked' : 'per your profile'}`);
  else if (d.diet === 'nonveg') {
    score += 2;
    reasons.push('Non-veg ✓');
  }

  const wantSpice = intent.spice === 'spicy' ? 3 : intent.spice === 'mild' ? 1 : profile.spice;
  if (intent.spice === 'spicy' && d.spice >= 2) {
    score += d.spice === 3 ? 6 : 3;
    reasons.push(`${SPICE_LABEL[d.spice]} as you asked`);
  } else if (intent.spice === 'mild' && d.spice <= 1) {
    score += 4;
    reasons.push('Mild & easy on the stomach');
  } else {
    score -= Math.abs(d.spice - wantSpice) * 1.5;
    if (!intent.spice && Math.abs(d.spice - wantSpice) <= 0) reasons.push(`Matches your ${SPICE_LABEL[d.spice]} spice level`);
  }

  const hits = intent.tags.filter((t) => d.tags.includes(t) || (t === 'bihari' && r.cuisines.includes('Bihari')));
  score += hits.length * 5;
  if (hits.length) reasons.push(`Hits your craving: ${hits.join(', ')}`);

  score += Math.max(0, (intent.maxPrice - d.studentPrice) / 15);
  reasons.push(`₹${d.studentPrice} student price - within your ₹${intent.maxPrice} budget`);
  reasons.push(`${r.area} kitchen, ${r.etaMin} min - makes the batch slot`);

  return { score, reasons: reasons.slice(0, 4) };
}

export interface PickerProgress {
  (step: string): void;
}

export async function pickMeals(
  text: string,
  profile: Profile,
  batchSize: number,
  onStep: PickerProgress = () => {},
  opts: { lateNight?: boolean; dislikes?: string[] } = {},
): Promise<{ intent: Intent; picks: MealPick[]; relaxed: boolean }> {
  const hostel = getHostel(profile.hostelId);
  const intent = parseIntent(text, profile);
  if (opts.lateNight && !intent.tags.includes('studyfuel')) intent.tags.push('studyfuel');

  activityLog.note(
    `Intent → ${intent.diet}${intent.spice ? `, ${intent.spice}` : ''}, ≤ ₹${intent.maxPrice}${intent.tags.length ? `, ${intent.tags.join('/')}` : ''} · deliver to ${hostel.short} batch`,
  );

  onStep('Searching restaurants that deliver to your hostel');
  const results = await food.searchRestaurants({
    query: intent.tags.join(' ') || 'student meal combo',
    deliverTo: hostel.name,
    vegOnly: intent.diet !== 'nonveg',
    maxPrice: intent.maxPrice,
    openAt: opts.lateNight ? '23:00' : undefined,
  });

  const tooFar = results.filter((r) => !r.batchEligible);
  if (tooFar.length) {
    activityLog.note(
      `Skipping ${tooFar.map((r) => `${r.name} (${r.etaMin} min)`).join(', ')}: beyond the ${BATCH_MAX_ETA_MIN}-min batch window`,
    );
  }
  const eligible = results.filter((r) => r.batchEligible);

  // Relevance (search ranking): best-matching dish per kitchen for this intent.
  const rel = (id: string) => {
    const r = RESTAURANTS.find((x) => x.id === id)!;
    const fits = r.menu.filter((d) => dietOk(d, intent.diet) && d.studentPrice <= intent.maxPrice + 20);
    return fits.length ? Math.max(...fits.map((d) => scoreDish(d, r, intent, profile).score)) : -100;
  };
  const shortlist = [...eligible].sort((a, b) => rel(b.id) - rel(a.id)).slice(0, 4);

  onStep(`Reading menus of ${shortlist.length} kitchens`);
  const menus = await Promise.all(shortlist.map((r) => food.getMenu(r.id)));

  const dl = (opts.dislikes ?? []).map((x) => x.toLowerCase());
  const disliked = (d: Dish) => dl.some((x) => d.name.toLowerCase().includes(x));
  const hidden = menus.flat().filter(disliked);
  if (hidden.length) activityLog.note(`Smart skip: hiding ${hidden.map((d) => d.name.split(' (')[0]).join(', ')} (you usually skip ${dl.filter((x) => hidden.some((d) => d.name.toLowerCase().includes(x))).join(', ')})`);

  const scored = (limit: number) =>
    shortlist
      .flatMap((s, i) => {
        const r = RESTAURANTS.find((x) => x.id === s.id)!;
        return menus[i]
          .filter((d) => dietOk(d, intent.diet) && d.studentPrice <= limit && !disliked(d))
          .map((d) => ({ d, r, ...scoreDish(d, r, intent, profile) }));
      })
      .sort((a, b) => b.score - a.score);

  let candidates = scored(intent.maxPrice);
  let relaxed = false;
  if (candidates.length < 3) {
    relaxed = true;
    activityLog.note(`Only ${candidates.length} match under ₹${intent.maxPrice} - relaxing budget by ₹20`);
    candidates = scored(intent.maxPrice + 20);
  }

  // Top 3, one per restaurant for variety.
  const seen = new Set<string>();
  const top = candidates.filter((c) => (seen.has(c.r.id) ? false : (seen.add(c.r.id), true))).slice(0, 3);
  // Few kitchens match (e.g. Jain)? Fill with more dishes from the same kitchens.
  for (const c of candidates) if (top.length < 3 && !top.includes(c)) top.push(c);
  activityLog.note(`Ranked ${candidates.length} dishes → top ${top.length}: ${top.map((c) => c.d.name.split(' (')[0]).join(' · ')}`);

  onStep('Building carts & checking the final bill');
  const picks: MealPick[] = [];
  for (const c of top) {
    const { cartId } = await food.updateCart({ restaurantId: c.r.id, dishId: c.d.id, batched: true, batchSize });
    await food.getBillBreakdown({ cartId, batched: true, batchSize });
    onStep('Applying Swiggy Student Rewards');
    const bill = await food.applyCoupon({ cartId });
    picks.push({ dish: c.d, restaurant: c.r, reasons: c.reasons, score: c.score, cartId, bill });
  }

  activityLog.note(`Done: 3 picks ready, cheapest ₹${Math.min(...picks.map((p) => p.bill.total))} all-in`);
  return { intent, picks, relaxed };
}

/* ── Group skip: one kitchen, one dish per member ─────────────────────────── */

export interface Member {
  id: string;
  name: string;
  diet: Diet;
  spice: SpiceLevel;
}

export interface GroupPlan {
  restaurant: Restaurant;
  items: { member: Member; dish: Dish }[];
  cartId: string;
}

/** Best dish for one member at a kitchen (diet is a hard rule). */
export function bestDishFor(m: Member, r: Restaurant, budget: number, exclude?: string, used: Record<string, number> = {}): Dish | null {
  const profile = { name: m.name, email: '', hostelId: '', diet: m.diet, spice: m.spice, budget };
  const intent: Intent = { diet: m.diet, dietFromText: false, spice: null, maxPrice: budget, priceFromText: false, tags: [] };
  const ok = r.menu.filter((d) => dietOk(d, m.diet) && d.studentPrice <= budget && d.id !== exclude);
  if (!ok.length) return null;
  // Non-veg eaters lean non-veg; repeats are penalised so the group gets variety.
  const score = (d: Dish) => scoreDish(d, r, intent, profile).score + (m.diet === 'nonveg' && d.diet === 'nonveg' ? 4 : 0) - (used[d.id] ?? 0) * 4;
  return ok.map((d) => ({ d, s: score(d) })).sort((a, b) => b.s - a.s)[0].d;
}

export async function planGroupOrder(members: Member[], hostelName: string, budget: number, batchSize: number): Promise<GroupPlan> {
  const diets = [...new Set(members.map((m) => m.diet))];
  activityLog.note(`Group of ${members.length}: ${diets.join(' + ')} · ≤ ₹${budget}/head · need ONE kitchen for a shared cart`);
  const results = await food.searchRestaurants({ query: 'group meal combos', deliverTo: hostelName, maxPrice: budget });
  const eligible = results.filter((r) => r.batchEligible);
  const shortlist = eligible.slice(0, 5);
  const menus = await Promise.all(shortlist.slice(0, 4).map((r) => food.getMenu(r.id)));

  const ranked = shortlist.slice(0, 4).map((s, i) => {
    const r = { ...RESTAURANTS.find((x) => x.id === s.id)!, menu: menus[i] };
    const used: Record<string, number> = {};
    const picks = members.map((m) => {
      const d = bestDishFor(m, r, budget, undefined, used);
      if (d) used[d.id] = (used[d.id] ?? 0) + 1;
      return d;
    });
    const covered = picks.filter(Boolean).length;
    const avgRating = picks.reduce((a, d) => a + (d?.rating ?? 0), 0) / members.length;
    return { r, picks, covered, score: covered * 10 + avgRating + r.rating };
  });
  ranked.sort((a, b) => b.score - a.score);
  const best = ranked[0];
  activityLog.note(
    `${best.r.name} covers ${best.covered}/${members.length} diets${ranked[1] ? `; ${ranked[1].r.name} covers ${ranked[1].covered}/${members.length}` : ''} → picking ${best.r.name}`,
  );

  const items = members.map((m, i) => ({ member: m, dish: best.picks[i] ?? best.r.menu[0] }));
  const { cartId } = await food.updateCartItems({
    restaurantId: best.r.id,
    items: items.map((x) => ({ dishId: x.dish.id, qty: 1, note: x.member.name })),
    batchSize,
  });
  await food.applyCoupon({ cartId });
  return { restaurant: best.r, items, cartId };
}
