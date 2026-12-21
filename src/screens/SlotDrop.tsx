import { motion } from 'framer-motion';
import { Box, Check, DoorOpen, Soup, Footprints, TriangleAlert, Warehouse } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MEALS, PRICING } from '../config';
import { BatchMeter } from '../components/BatchMeter';
import { Button, Card, Screen, SectionTitle, TopBar, VegMark } from '../components/ui';
import { dropPointsFor, getHostel, mainGate } from '../lib/campus';
import { cx, fmtTime, rupee } from '../lib/format';
import { batchFee, computeBill } from '../lib/pricing';
import { useStore } from '../state/store';

const KIND_ICON = { gate: DoorOpen, locker: Box, main: Warehouse } as const;

export default function SlotDrop() {
  const { profile, meal, dayOffset, pick, slot, dropPointId, patch, go } = useStore();
  const hostel = getHostel(profile!.hostelId);
  const { slots, slotBaseOrders } = MEALS[meal];
  const drops = dropPointsFor(hostel.id);

  const [counts, setCounts] = useState(slotBaseOrders);
  const selSlot = slot ?? slots[slotBaseOrders.indexOf(Math.max(...slotBaseOrders))];
  const selIdx = slots.indexOf(selSlot);
  const selDrop = dropPointId ?? drops[0].id;
  const drop = drops.find((d) => d.id === selDrop)!;
  const orders = counts[selIdx] + 1; // + you

  // Others keep joining the batch while you decide.
  useEffect(() => {
    const t = setInterval(() => {
      setCounts((c) => c.map((n, i) => (Math.random() < (i === selIdx ? 0.55 : 0.25) && n < PRICING.batchCapacity - 2 ? n + 1 : n)));
    }, 2600);
    return () => clearInterval(t);
  }, [selIdx]);

  const bill = useMemo(
    () => pick && computeBill({ dish: pick.dish, batched: drop.batched, batchSize: orders, couponApplied: true }),
    [pick, drop.batched, orders],
  );
  if (!pick || !bill) return null;

  const next = () => {
    patch({ slot: selSlot, dropPointId: selDrop, batchSize: orders });
    go('checkout');
  };

  return (
    <Screen
      header={<TopBar title="Slot & drop point" subtitle={`${dayOffset ? 'Tomorrow' : 'Today'} · ${hostel.short} · pre-book by ${fmtTime(MEALS[meal].cutoff)}`} />}
      footer={
        <Button data-demo="slot-continue" className="w-full" onClick={next}>
          Continue · {rupee(bill.total)}
        </Button>
      }
    >
      <div className="space-y-5 px-4 py-4">
        <Card className="flex items-center gap-3 p-3.5">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand"><Soup size={22} /></div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <VegMark veg={pick.dish.diet === 'veg'} />
              <span className="truncate text-[14px] font-extrabold">{pick.dish.name}</span>
            </div>
            <div className="truncate text-[12px] text-muted">
              {pick.restaurant.name} · {pick.restaurant.area}
            </div>
          </div>
          <div className="text-[15px] font-extrabold">{rupee(pick.dish.studentPrice)}</div>
        </Card>

        <div>
          <SectionTitle>Delivery slot</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {slots.map((s, i) => {
              const on = s === selSlot;
              const n = counts[i] + (on ? 1 : 0);
              return (
                <button key={s} onClick={() => patch({ slot: s })} className={cx('tap relative rounded-2xl border-2 bg-surface p-3 text-left transition-colors', on ? 'border-brand bg-brand-50/60' : 'border-line')}>
                  {on && (
                    <motion.span layoutId="slotcheck" className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
                      <Check size={12} strokeWidth={3.5} />
                    </motion.span>
                  )}
                  <div className="text-[16px] font-extrabold">{fmtTime(s).replace(' PM', '').replace(' AM', '')}</div>
                  <div className="text-[10.5px] font-bold text-subtle">{fmtTime(s).slice(-2)}</div>
                  <div className="mt-1.5 text-[11.5px] font-semibold text-muted">{n} orders</div>
                  <div className={cx('text-[12px] font-extrabold', batchFee(n + (on ? 0 : 1)) === 0 ? 'text-success' : 'text-brand')}>₹{batchFee(n + (on ? 0 : 1))} delivery</div>
                </button>
              );
            })}
          </div>
        </div>

        {drop.batched ? (
          <BatchMeter orders={orders} />
        ) : (
          <Card className="flex gap-3 border border-amber-200 bg-amber-50 p-4">
            <TriangleAlert size={20} className="shrink-0 text-amber-600" />
            <div className="text-[12.5px] leading-snug text-amber-900">
              <b>Main gate pickup isn't batched.</b> It's a solo delivery: ₹{PRICING.soloDeliveryFee} fee and a {mainGate().walkMin}-min walk each way. Pick your hostel gate or locker to ride the batch.
            </div>
          </Card>
        )}

        <div>
          <SectionTitle>Drop point</SectionTitle>
          <div className="space-y-2">
            {drops.map((d) => {
              const on = d.id === selDrop;
              const Icon = KIND_ICON[d.kind];
              const saved = mainGate().walkMin - d.walkMin;
              return (
                <button key={d.id} data-demo={`drop-${d.id}`} onClick={() => patch({ dropPointId: d.id })} className={cx('tap flex w-full items-center gap-3 rounded-2xl border-2 bg-surface p-3.5 text-left transition-colors', on ? 'border-brand bg-brand-50/50' : 'border-line')}>
                  <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', on ? 'bg-brand text-white' : 'bg-canvas text-muted')}>
                    <Icon size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold">{d.name}</span>
                    <span className="flex items-center gap-1 text-[12px] text-muted">
                      <Footprints size={12} /> {d.walkMin} min walk
                      {d.batched ? <span className="font-semibold text-success"> · saves {saved} min vs main gate</span> : <span className="font-semibold text-amber-600"> · ₹{PRICING.soloDeliveryFee} solo fee</span>}
                    </span>
                  </span>
                  {/* walk-time bar vs main gate */}
                  <span className="hidden w-14 shrink-0 sm:block lg:block">
                    <span className="block h-1.5 overflow-hidden rounded-full bg-canvas">
                      <span className={cx('block h-full rounded-full', d.batched ? 'bg-success' : 'bg-amber-500')} style={{ width: `${(d.walkMin / mainGate().walkMin) * 100}%` }} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Screen>
  );
}
