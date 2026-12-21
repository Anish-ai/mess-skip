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
