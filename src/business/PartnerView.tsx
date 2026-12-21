import { motion } from 'framer-motion';
import { Bike, CheckCircle2, ChefHat, Lock, PackageCheck, PauseCircle, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DROP_POINTS, HOSTELS, OPS, RESTAURANTS } from '../config';
import { VegMark } from '../components/ui';
import { useNow } from '../lib/clock';
import { atTime, cx, fmtCountdown, fmtTime } from '../lib/format';
import { BizLayout } from './BizLayout';
import { partnerOrders } from './sampleData';

const MEAL_LABEL: Record<string, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', latenight: 'Late-night' };

export default function PartnerView() {
  const kitchens = RESTAURANTS.filter((r) => r.bulkReady);
  const [rid, setRid] = useState(OPS.defaultPartnerId);
  const r = kitchens.find((k) => k.id === rid) ?? kitchens[0];
  const slots = useMemo(() => partnerOrders(r.id), [r.id]);
  const now = useNow();
  const [accepting, setAccepting] = useState(true);
  const [cap, setCap] = useState(OPS.partnerSlotCapacity);
  const [selIdx, setSelIdx] = useState(() => Math.max(0, slots.findIndex((s) => s.meal === 'dinner')));
  const [prepped, setPrepped] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState<Record<string, boolean>>({});

  const sel = slots[Math.min(selIdx, slots.length - 1)];
  const key = `${r.id}-${sel.slot}`;
  const lockAt = atTime(now, sel.cutoff);
  const locked = now >= lockAt;
  const allPrepped = sel.dishes.filter((d) => d.qty > 0).every((d) => prepped[`${key}-${d.dish.id}`]);

  return (
    <BizLayout
      title="Restaurant partner · batch orders"
      sub="Pre-booked hostel batches arrive before the cutoff, so the kitchen preps in bulk for a fixed slot."
      right={
        <select value={r.id} onChange={(e) => (setRid(e.target.value), setSelIdx(1), setPrepped({}), setReady({}))} className="rounded-xl border border-line bg-surface px-3 py-2 text-[13px] font-bold outline-none focus:border-brand">
          {kitchens.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name} · {k.area}
            </option>
          ))}
        </select>
      }
    >
      {/* Capacity controls */}
      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
        <button onClick={() => setAccepting(!accepting)} className={cx('flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[13.5px] font-extrabold transition-colors', accepting ? 'bg-success text-white' : 'bg-nonveg/10 text-nonveg')}>
          {accepting ? <CheckCircle2 size={17} /> : <PauseCircle size={17} />}
          {accepting ? 'Accepting batch orders' : 'Paused: kitchen full'}
        </button>
        <label className="flex flex-1 items-center gap-3 text-[13px] font-semibold text-muted">
          Max orders per slot
          <input type="range" min={10} max={80} step={5} value={cap} onChange={(e) => setCap(Number(e.target.value))} className="flex-1 accent-[#fc8019]" />
          <span className="w-10 text-right text-[15px] font-extrabold text-ink tabular-nums">{cap}</span>
        </label>
        <span className="text-[12px] text-muted">
          {r.name} · {r.distanceKm} km from campus · {r.etaMin} min
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* Slot list */}
        <div className="space-y-2.5">
          {slots.map((s, i) => {
            const isLocked = now >= atTime(now, s.cutoff);
            const full = s.total >= cap;
            return (
              <button key={`${s.meal}-${s.slot}`} onClick={() => setSelIdx(i)} className={cx('w-full rounded-2xl bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-shadow', i === selIdx && 'ring-2 ring-brand')}>
                <div className="flex items-center gap-2">
                  <span className="text-[16px] font-extrabold">{fmtTime(s.slot)}</span>
                  <span className="text-[12px] text-muted">{MEAL_LABEL[s.meal]}</span>
                  <span className={cx('ml-auto flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold', isLocked ? 'bg-contrast text-white' : 'bg-brand-50 text-brand')}>
                    {isLocked ? <Lock size={10} /> : <Timer size={10} />}
                    {isLocked ? 'Locked' : `Locks ${fmtTime(s.cutoff)}`}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-[22px] font-extrabold tabular-nums">{accepting ? s.total : 0}</span>
                  <span className="text-[12px] text-muted">orders · {HOSTELS.length} hostel drops</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas">
                  <div className={cx('h-full rounded-full', full ? 'bg-nonveg' : 'bg-brand')} style={{ width: `${Math.min(100, ((accepting ? s.total : 0) / cap) * 100)}%` }} />
                </div>
                <div className="mt-1 text-[11px] text-muted">{full ? 'At capacity: new students see "kitchen full"' : `${cap - s.total} spots left`}</div>
              </button>
            );
          })}
        </div>

        {/* Slot detail */}
        <div className="space-y-4">
          {!accepting && (
            <div className="rounded-2xl bg-nonveg/10 p-4 text-[13px] font-semibold text-nonveg">Paused. Students in the app see this kitchen as full; batches already locked still need prepping.</div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2">
                <ChefHat size={18} className="text-brand" />
                <h3 className="text-[15px] font-extrabold">Bulk prep list · {fmtTime(sel.slot)}</h3>
              </div>
              <p className="mt-0.5 text-[12px] text-muted">{locked ? 'Batch locked. Quantities are final.' : `Batch locks in ${fmtCountdown(lockAt.getTime() - now.getTime())}. Quantities can still grow.`}</p>
              <ul className="mt-3 divide-y divide-line">
                {sel.dishes.map(({ dish, qty }) => {
                  const k = `${key}-${dish.id}`;
                  return (
                    <li key={dish.id} className="flex items-center gap-3 py-2.5">
                      <input type="checkbox" disabled={qty === 0} checked={!!prepped[k]} onChange={() => setPrepped({ ...prepped, [k]: !prepped[k] })} className="h-4 w-4 accent-[#1ba672]" />
                      <VegMark veg={dish.diet === 'veg'} />
                      <span className={cx('flex-1 text-[13px] font-semibold', prepped[k] && 'text-subtle line-through')}>{dish.name}</span>
                      <span className="w-10 text-right text-[16px] font-extrabold tabular-nums">×{qty}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-2 flex justify-between border-t border-dashed border-line pt-2 text-[13px] font-extrabold">
                <span>Total meals</span>
                <span className="tabular-nums">{sel.total}</span>
              </div>
            </section>

            <section className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2">
                <PackageCheck size={18} className="text-brand" />
                <h3 className="text-[15px] font-extrabold">Pack by hostel drop</h3>
              </div>
              <p className="mt-0.5 text-[12px] text-muted">One bag per drop point, labelled. One rider carries the whole batch.</p>
              <ul className="mt-3 space-y-2">
                {sel.hostels.map((h) => {
                  const hostel = HOSTELS.find((x) => x.short === h.hostel)!;
                  const drop = DROP_POINTS.find((d) => d.hostelId === hostel.id && d.kind === 'gate');
                  return (
                    <li key={h.hostel} className="flex items-center gap-3 rounded-2xl bg-canvas px-3 py-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface text-[13px] font-extrabold text-brand">{h.hostel[0]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold">{hostel.name}</span>
                        <span className="block truncate text-[11.5px] text-muted">{drop?.name}</span>
                      </span>
                      <span className="text-[16px] font-extrabold tabular-nums">{h.orders}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-contrast p-5 text-white">
            <Bike size={26} className="text-brand" />
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-extrabold">{ready[key] ? 'Rider assigned · pickup in 6 min' : `Rider pickup for the ${fmtTime(sel.slot)} batch`}</div>
              <div className="text-[12.5px] text-white/60">
                {sel.total} meals · {HOSTELS.length} drops · 1 trip of ~{r.distanceKm} km. {ready[key] ? 'Students get a "rider picked up" push.' : 'Tick every dish to mark the batch ready.'}
              </div>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={!allPrepped || ready[key]}
              onClick={() => setReady({ ...ready, [key]: true })}
              className={cx('rounded-2xl px-5 py-3 text-[14px] font-extrabold', ready[key] ? 'bg-success text-white' : allPrepped ? 'bg-brand text-white' : 'bg-white/10 text-white/40')}
            >
              {ready[key] ? '✓ Batch handed over' : 'Mark batch ready'}
            </motion.button>
          </section>
        </div>
      </div>
    </BizLayout>
  );
}
