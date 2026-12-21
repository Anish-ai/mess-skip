import { MESS_PASS, PRICING } from '../config';
import type { Bill, BillLine, Dish } from '../types';

/** Delivery fee for an order that joins a batch of `orders` (including itself). */
export function batchFee(orders: number): number {
  let fee = PRICING.batchFeeTiers[0].fee;
  for (const t of PRICING.batchFeeTiers) if (orders >= t.fromOrders) fee = t.fee;
  return fee;
}

/** Orders still needed to reach the next cheaper fee tier (null at the floor). */
export function nextTier(orders: number): { need: number; fee: number } | null {
  const t = PRICING.batchFeeTiers.find((x) => x.fromOrders > orders);
  return t ? { need: t.fromOrders - orders, fee: t.fee } : null;
}

export interface BillInput {
  dish: Dish;
  batched: boolean;
  batchSize: number;
  couponApplied: boolean;
  payWith?: 'pass' | 'upi';
}

export function computeBill({ dish, batched, batchSize, couponApplied, payWith = 'upi' }: BillInput): Bill {
  const lines: BillLine[] = [{ label: 'Item total', amount: dish.price, kind: 'item' }];
  let total = dish.price;

  if (couponApplied) {
    const d = dish.price - dish.studentPrice;
    lines.push({ label: 'Student Rewards price', amount: -d, kind: 'discount' });
    total -= d;
  }

  const fee = batched ? batchFee(batchSize) : PRICING.soloDeliveryFee;
  lines.push({
    label: batched ? `Batch delivery (${batchSize} orders)` : 'Delivery fee (solo)',
    amount: fee,
    was: batched ? PRICING.soloDeliveryFee : undefined,
    kind: 'fee',
  });
  total += fee;

  lines.push({ label: 'Platform fee', amount: PRICING.platformFee, kind: 'fee' });
  total += PRICING.platformFee;

  const beforeCredit = total;
  if (payWith === 'pass') {
    const credit = Math.min(MESS_PASS.creditValue, total);
    lines.push({ label: `${MESS_PASS.name} credit`, amount: -credit, kind: 'credit' });
    total -= credit;
  }

  /** Savings vs. ordering the same dish solo at the regular price. */
  const soloTotal = dish.price + PRICING.soloDeliveryFee + PRICING.platformFee;
  return { lines, total, savings: Math.max(0, soloTotal - beforeCredit) };
}

/** Group (shared) cart: one delivery fee for the whole cart, split equally with the platform fee. */
export function computeGroupBill(dishes: Dish[], batchSize: number) {
  const itemTotal = dishes.reduce((a, d) => a + d.price, 0);
  const student = dishes.reduce((a, d) => a + d.studentPrice, 0);
  const fee = batchFee(batchSize);
  const platform = PRICING.platformFee;
  const lines: BillLine[] = [
    { label: `Item total (${dishes.length} meals)`, amount: itemTotal, kind: 'item' },
    { label: 'Student Rewards price', amount: student - itemTotal, kind: 'discount' },
    { label: `Batch delivery (one drop)`, amount: fee, was: PRICING.soloDeliveryFee * dishes.length, kind: 'fee' },
    { label: 'Platform fee (one cart)', amount: platform, kind: 'fee' },
  ];
  const total = student + fee + platform;
  const sharedPerHead = (fee + platform) / dishes.length;
  const perMember = dishes.map((d) => Math.round(d.studentPrice + sharedPerHead));
  const soloTotal = dishes.reduce((a, d) => a + d.price + PRICING.soloDeliveryFee + PRICING.platformFee, 0);
  return { lines, total, savings: soloTotal - total, perMember } satisfies Bill & { perMember: number[] };
}
