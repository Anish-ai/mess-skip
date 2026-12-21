/**
 * Swiggy Food MCP adapter (https://mcp.swiggy.com/food).
 *
 * Every Food call in the app goes through this file. Today it is a MOCK that
 * reads config.ts, waits a realistic latency and logs to the Agent activity
 * panel. To go live, swap the body of each function for a real MCP
 * `tools/call` with the tool name in FOOD_TOOLS (keep the return shapes).
 * Order placement must stay mocked in the prototype.
 */
import { BATCH_MAX_ETA_MIN, PRICING, RESTAURANTS } from '../config';
import { computeBill, computeGroupBill } from '../lib/pricing';
import type { Bill, Dish, Restaurant } from '../types';
import { mcpCall } from './mockCall';

/** Tool names as exposed by the Food MCP server. Verify against the docs. */
export const FOOD_TOOLS = {
  searchRestaurants: 'search_restaurants',
  getMenu: 'get_restaurant_menu',
  updateCart: 'update_food_cart',
  getBillBreakdown: 'get_bill_breakdown',
  applyCoupon: 'apply_coupon',
  placeFoodOrder: 'place_food_order',
  trackOrder: 'track_food_order',
} as const;

export interface SearchParams {
  query: string;
  deliverTo: string;
  vegOnly?: boolean;
  maxPrice?: number;
  /** HH:MM - only kitchens open at this time (late-night batch). */
  openAt?: string;
}

export interface RestaurantSummary {
  id: string;
  name: string;
  area: string;
  etaMin: number;
  rating: number;
  bulkReady: boolean;
  batchEligible: boolean;
}

interface Cart {
  id: string;
  restaurantId: string;
  dishId: string;
  /** Extra lines for group carts. */
  extra?: { dishId: string; qty: number; note?: string }[];
  qty: number;
  coupon?: string;
  batched: boolean;
  batchSize: number;
}

const carts = new Map<string, Cart>();
let cartSeq = 1;

const findRestaurant = (id: string): Restaurant => {
  const r = RESTAURANTS.find((x) => x.id === id);
  if (!r) throw new Error(`restaurant ${id} not found`);
  return r;
};
const findDish = (r: Restaurant, id: string): Dish => {
  const d = r.menu.find((x) => x.id === id);
  if (!d) throw new Error(`item ${id} not found`);
  return d;
};

export function searchRestaurants(p: SearchParams): Promise<RestaurantSummary[]> {
  return mcpCall(
    'food',
    FOOD_TOOLS.searchRestaurants,
    { query: p.query, deliver_to: p.deliverTo, veg_only: p.vegOnly || undefined, max_price: p.maxPrice, open_at: p.openAt },
    () =>
      RESTAURANTS.filter((r) => !p.openAt || r.lateNight).filter((r) =>
        r.menu.some((d) => (!p.vegOnly || d.diet === 'veg') && (!p.maxPrice || d.studentPrice <= p.maxPrice + 30)),
      ).map((r) => ({
        id: r.id,
        name: r.name,
        area: r.area,
        etaMin: r.etaMin,
        rating: r.rating,
        bulkReady: r.bulkReady,
        batchEligible: r.bulkReady && r.etaMin <= BATCH_MAX_ETA_MIN,
      })),
    (res) => `${res.length} restaurants near ${p.deliverTo.split(' ')[0]} (${res.filter((r) => r.batchEligible).length} batch-ready)`,
  );
}

export function getMenu(restaurantId: string): Promise<Dish[]> {
  const r = findRestaurant(restaurantId);
  return mcpCall(
    'food',
    FOOD_TOOLS.getMenu,
    { restaurant_id: restaurantId },
    () => r.menu,
    (m) => `${r.name}: ${m.length} items, ₹${Math.min(...m.map((d) => d.studentPrice))}+ student`,
    0.8,
  );
}

export function updateCart(p: { restaurantId: string; dishId: string; qty?: number; batched?: boolean; batchSize?: number }): Promise<{ cartId: string }> {
  const r = findRestaurant(p.restaurantId);
  const dish = findDish(r, p.dishId);
  return mcpCall(
    'food',
    FOOD_TOOLS.updateCart,
    { restaurant_id: p.restaurantId, items: [{ id: p.dishId, qty: p.qty ?? 1 }] },
    () => {
      const id = `cart_${String(cartSeq++).padStart(3, '0')}`;
      carts.set(id, { id, restaurantId: r.id, dishId: dish.id, qty: p.qty ?? 1, batched: p.batched ?? true, batchSize: p.batchSize ?? 12 });
      return { cartId: id };
    },
    (c) => `${c.cartId} · 1× ${dish.name.split(' (')[0]}`,
    0.6,
  );
}

/** Multi-item (group) cart: one restaurant, one line per member. */
export function updateCartItems(p: { restaurantId: string; items: { dishId: string; qty: number; note?: string }[]; batchSize?: number }): Promise<{ cartId: string }> {
  const r = findRestaurant(p.restaurantId);
  p.items.forEach((i) => findDish(r, i.dishId));
  return mcpCall(
    'food',
    FOOD_TOOLS.updateCart,
    { restaurant_id: p.restaurantId, items: p.items.map((i) => ({ id: i.dishId, qty: i.qty })) },
    () => {
      const id = `cart_${String(cartSeq++).padStart(3, '0')}`;
      const [first, ...rest] = p.items;
      carts.set(id, { id, restaurantId: r.id, dishId: first.dishId, qty: first.qty, extra: rest, batched: true, batchSize: p.batchSize ?? 12 });
      return { cartId: id };
    },
    (c) => `${c.cartId} · ${p.items.length} items · ${r.name}`,
    0.7,
  );
}

function billFor(cart: Cart, payWith: 'pass' | 'upi' = 'upi'): Bill {
  const r = findRestaurant(cart.restaurantId);
  const dish = findDish(r, cart.dishId);
  if (cart.extra?.length) {
    const dishes = [dish, ...cart.extra.map((e) => findDish(r, e.dishId))];
    const { lines, total, savings } = computeGroupBill(dishes, cart.batchSize);
    return { lines, total, savings };
  }
  return computeBill({ dish, batched: cart.batched, batchSize: cart.batchSize, couponApplied: !!cart.coupon, payWith });
}

export function getBillBreakdown(p: { cartId: string; batched?: boolean; batchSize?: number; payWith?: 'pass' | 'upi' }): Promise<Bill> {
  return mcpCall(
    'food',
    FOOD_TOOLS.getBillBreakdown,
    { cart_id: p.cartId, delivery: p.batched === false ? 'solo' : `hostel_batch(${p.batchSize ?? '…'})` },
    () => {
      const cart = carts.get(p.cartId);
      if (!cart) throw new Error('cart expired');
      if (p.batched !== undefined) cart.batched = p.batched;
      if (p.batchSize !== undefined) cart.batchSize = p.batchSize;
      return billFor(cart, p.payWith);
    },
    (b) => `total ₹${b.total} · delivery ₹${b.lines.find((l) => l.kind === 'fee')?.amount ?? 0}`,
    0.6,
  );
}

export function applyCoupon(p: { cartId: string; code?: string }): Promise<Bill> {
  const code = p.code ?? PRICING.studentCoupon.code;
  return mcpCall(
    'food',
    FOOD_TOOLS.applyCoupon,
    { cart_id: p.cartId, code },
    () => {
      const cart = carts.get(p.cartId);
      if (!cart) throw new Error('cart expired');
      cart.coupon = code;
      return billFor(cart);
    },
    (b) => `applied ✓ saved ₹${-(b.lines.find((l) => l.kind === 'discount')?.amount ?? 0)} → ₹${b.total}`,
    0.6,
  );
}

export function placeFoodOrder(p: { cartId: string; slot: string; dropPoint: string; payment: 'pass' | 'upi' }): Promise<{ orderId: string; batchId: string }> {
  return mcpCall(
    'food',
    FOOD_TOOLS.placeFoodOrder,
    { cart_id: p.cartId, delivery_slot: p.slot, drop_point: p.dropPoint, payment: p.payment === 'pass' ? 'mess_pass_credit' : 'upi' },
    () => ({
      orderId: `SWG${Math.floor(1e9 + Math.random() * 9e9)}`,
      batchId: `BATCH-${p.slot.replace(/\D/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
    }),
    (r) => `order ${r.orderId} confirmed · ${r.batchId}`,
    1.4,
  );
}

export const TRACK_STAGES = ['confirmed', 'preparing', 'picked_up', 'arriving', 'delivered'] as const;
export type TrackStage = (typeof TRACK_STAGES)[number];

export function trackOrder(p: { orderId: string; stage: TrackStage; detail: string }): Promise<{ stage: TrackStage }> {
  return mcpCall(
    'food',
    FOOD_TOOLS.trackOrder,
    { order_id: p.orderId },
    () => ({ stage: p.stage }),
    () => `${p.stage} · ${p.detail}`,
    0.5,
  );
}
