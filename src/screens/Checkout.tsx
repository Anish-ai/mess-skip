import { motion } from 'framer-motion';
import { BadgePercent, Check, Clock, Loader2, MapPin, Ticket, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MEALS, MESS_PASS, PRICING } from '../config';
import { Button, Card, Screen, SectionTitle, TopBar, VegMark } from '../components/ui';
import * as food from '../mcp/swiggyFood';
import { getDropPoint, getHostel } from '../lib/campus';
import { cx, fmtTime, rupee } from '../lib/format';
import { useStore } from '../state/store';
import type { Bill } from '../types';

export default function Checkout() {
  const { profile, meal, dayOffset, pick, slot, dropPointId, batchSize, passCredits, patch, go } = useStore();
  const drop = getDropPoint(dropPointId!);
  const hostel = getHostel(profile!.hostelId);
  const [payWith, setPayWith] = useState<'pass' | 'upi'>(passCredits > 0 ? 'pass' : 'upi');
  const [bill, setBill] = useState<Bill | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setBill(null);
    setError('');
    food
      .getBillBreakdown({ cartId: pick!.cartId, batched: drop.batched, batchSize, payWith })
      .then((b) => live && setBill(b))
      .catch(() => live && setError('Could not load the bill. Retry?'));
    return () => {
      live = false;
    };
  }, [payWith, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pick || !slot) return null;

  const place = async () => {
    if (!bill) return;
    setPlacing(true);
    try {
      const { orderId } = await food.placeFoodOrder({ cartId: pick.cartId, slot: fmtTime(slot), dropPoint: drop.name, payment: payWith });
      const lockerNo = drop.kind === 'locker' ? `${hostel.short[0]}-${Math.floor(10 + Math.random() * 30)}` : undefined;
      patch({
        order: {
          orderId,
          pick,
          meal,
          dayOffset,
          slot,
          dropPointId: drop.id,
          batchSize,
          bill,
          paidWith: payWith,
          pickupCode: String(Math.floor(1000 + Math.random() * 9000)),
          lockerNo,
          placedAt: Date.now(),
        },
        passCredits: payWith === 'pass' ? passCredits - 1 : passCredits,
      });
      go('confirmed', { root: true });
    } catch {
      setError('Order failed. You were not charged. Please retry.');
      setPlacing(false);
    }
  };

  return (
    <Screen
      header={<TopBar title="Checkout" subtitle={`${MEALS[meal].label} pre-book · ${hostel.short} batch`} />}
      footer={
        <Button data-demo="place-order" className="w-full" disabled={!bill || placing} onClick={place}>
          {placing ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Placing order with Swiggy…
            </>
          ) : (
            <>Place order · {bill ? rupee(bill.total) : '…'}</>
          )}
        </Button>
      }
    >
      <div className="space-y-5 px-4 py-4">
        <Card className="p-4">
          <div className="flex items-start gap-2">
            <VegMark veg={pick.dish.diet === 'veg'} className="mt-1" />
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-extrabold">{pick.dish.name}</div>
              <div className="text-[12px] text-muted">
                {pick.restaurant.name} · {pick.restaurant.area}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[15px] font-extrabold">{rupee(pick.dish.studentPrice)}</div>
              <div className="text-[11px] text-subtle line-through">{rupee(pick.dish.price)}</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-dashed border-line pt-3 text-[12px]">
            <div className="flex items-center gap-1.5 font-semibold">
              <Clock size={14} className="text-brand" /> {fmtTime(slot)} batch
            </div>
            <div className="flex items-center gap-1.5 truncate font-semibold">
              <MapPin size={14} className="shrink-0 text-brand" /> <span className="truncate">{drop.name}</span>
            </div>
          </div>
        </Card>

        <div>
          <SectionTitle>Pay with</SectionTitle>
          <div className="space-y-2">
            {[
              { id: 'pass' as const, icon: Ticket, title: `${MESS_PASS.name} credit`, sub: passCredits > 0 ? `${passCredits} of ${MESS_PASS.demoActivePlanMeals} credits left · covers up to ₹${MESS_PASS.creditValue}` : 'No credits left this week', disabled: passCredits <= 0 },
              { id: 'upi' as const, icon: Wallet, title: 'UPI with Student Rewards', sub: 'Student price already applied', disabled: false },
            ].map((o) => {
              const on = payWith === o.id;
              return (
                <button key={o.id} disabled={o.disabled} onClick={() => setPayWith(o.id)} className={cx('tap flex w-full items-center gap-3 rounded-2xl border-2 bg-surface p-3.5 text-left transition-colors disabled:opacity-50', on ? 'border-brand bg-brand-50/50' : 'border-line')}>
                  <span className={cx('grid h-10 w-10 place-items-center rounded-xl', on ? 'bg-brand text-white' : 'bg-canvas text-muted')}>
                    <o.icon size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold">{o.title}</span>
                    <span className="block text-[12px] text-muted">{o.sub}</span>
                  </span>
                  <span className={cx('grid h-6 w-6 place-items-center rounded-full border-2', on ? 'border-brand bg-brand text-white' : 'border-line')}>{on && <Check size={13} strokeWidth={3} />}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <SectionTitle right={<span className="font-mono text-[10px] text-subtle">get_bill_breakdown</span>}>Bill details</SectionTitle>
          <Card className="p-4">
            {!bill ? (
              <div className="space-y-2.5">
                {[70, 55, 80, 45].map((w, i) => (
                  <div key={i} className="shimmer h-4 rounded bg-canvas" style={{ width: `${w}%` }} />
                ))}
                {error && (
                  <button onClick={() => setAttempt((a) => a + 1)} className="text-[13px] font-bold text-nonveg">
                    {error}
                  </button>
                )}
              </div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2 text-[13.5px]">
                {bill.lines.map((l) => (
                  <div key={l.label} className="flex justify-between">
                    <span className={cx(l.kind === 'discount' || l.kind === 'credit' ? 'text-success' : 'text-ink/80')}>{l.label}</span>
                    <span className={cx('font-semibold', (l.kind === 'discount' || l.kind === 'credit') && 'text-success')}>
                      {l.was !== undefined && <span className="mr-1.5 font-normal text-subtle line-through">{rupee(l.was)}</span>}
                      {l.amount < 0 ? `-${rupee(-l.amount)}` : l.amount === 0 ? 'FREE' : rupee(l.amount)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-dashed border-line pt-2.5 text-[15px] font-extrabold">
                  <span>To pay</span>
                  <span>{rupee(bill.total)}</span>
                </div>
              </motion.div>
            )}
          </Card>
        </div>

        {bill && bill.savings > 0 && (
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-3 rounded-2xl bg-success/10 p-3.5">
            <BadgePercent size={22} className="text-success" />
            <div className="text-[13px] font-semibold text-success">
              You save <b>{rupee(bill.savings)}</b> vs. ordering this solo (regular price + ₹{PRICING.soloDeliveryFee} delivery)
            </div>
          </motion.div>
        )}
      </div>
    </Screen>
  );
}
