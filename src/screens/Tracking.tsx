import { motion } from 'framer-motion';
import { Bike, ChefHat, CircleCheck, FastForward, Home as HomeIcon, KeyRound, MapPin, PackageCheck, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MEALS } from '../config';
import { Button, Card } from '../components/ui';
import * as food from '../mcp/swiggyFood';
import { getDropPoint, getHostel } from '../lib/campus';
import { clock } from '../lib/clock';
import { addMinutes, cx, fmtTime } from '../lib/format';
import { useStore } from '../state/store';

const STEP_MS = 4200;

export default function Tracking() {
  const { order, profile, go, notify } = useStore();
  const [stage, setStage] = useState(0);
  const [rating, setRating] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const logged = useRef(-1);

  const drop = order ? getDropPoint(order.dropPointId) : null;
  const hostel = getHostel(profile!.hostelId);
  const r = order?.pick.restaurant;
  const n = order?.batchSize ?? 0;
  const slot = order?.slot ?? '20:30';
  // Story timeline for a 20:30 slot: 6:00 lock, 7:47 prep, 8:12 pickup, 8:27 arriving, 8:30 collected.
  const prepStart = addMinutes(slot, -43);
  const pickup = addMinutes(slot, -18);

  const steps = [
    { key: 'confirmed' as const, icon: CircleCheck, title: 'Batch locked', sub: `${n} orders from ${hostel.short} at ${fmtTime(MEALS[order?.meal ?? 'dinner'].cutoff)}`, time: MEALS[order?.meal ?? 'dinner'].cutoff },
    { key: 'preparing' as const, icon: ChefHat, title: `Kitchen prepping ${n} orders`, sub: `${r?.name} · bulk prep for one slot`, time: prepStart },
    { key: 'picked_up' as const, icon: Bike, title: 'Rider picked up the batch', sub: `1 rider · ${n} meals · ${r?.distanceKm} km from ${r?.area}`, time: pickup },
    { key: 'arriving' as const, icon: MapPin, title: `Arriving at ${drop?.name}`, sub: 'Head down in 2 min. No queue at the main gate', time: addMinutes(slot, -3) },
    { key: 'delivered' as const, icon: PackageCheck, title: 'Collected', sub: order?.lockerNo ? `Locker ${order.lockerNo} opened with your code` : 'Handed over with your pickup code', time: slot },
  ];

  // Advance the simulated timeline and poll track_food_order at each stage.
  useEffect(() => {
    if (!order) return;
    const s = steps[stage];
    clock.setTime(s.time, order.dayOffset);
    if (logged.current !== stage) {
      logged.current = stage;
      food.trackOrder({ orderId: order.orderId, stage: s.key, detail: s.title.toLowerCase() }).catch(() => {});
      if (s.key === 'picked_up') notify({ kind: 'arrival', title: 'Rider left with your batch', body: `${n} meals from ${r?.name}. Arriving ${fmtTime(slot)} at ${drop?.name}.` });
      if (s.key === 'arriving') notify({ kind: 'arrival', title: `Arriving at ${drop?.name} in 3 min`, body: `Head down now. ${order.lockerNo ? `Locker ${order.lockerNo}, ` : ''}code ${order.pickupCode}.` });
    }
    if (stage < steps.length - 1) timer.current = setTimeout(() => setStage((x) => x + 1), STEP_MS);
    return () => clearTimeout(timer.current);
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!order || !drop) return null;
  const done = stage === steps.length - 1;
  const progress = stage / (steps.length - 1);

  return (
    <div className="flex h-full flex-col bg-canvas">
      <div className="bg-surface px-4 pb-3 pt-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[16px] font-extrabold">Batch tracking</div>
            <div className="font-mono text-[11px] text-muted">{order.orderId}</div>
          </div>
          {!done && (
            <button onClick={() => setStage((x) => Math.min(x + 1, steps.length - 1))} className="tap flex items-center gap-1 rounded-full bg-canvas px-3 py-1.5 text-[11.5px] font-bold text-muted">
              <FastForward size={13} /> Skip ahead
            </button>
          )}
        </div>

        {/* Route strip */}
        <div className="relative mt-4 h-14 rounded-2xl bg-canvas px-4">
          <div className="absolute left-10 right-10 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
          <motion.div className="absolute left-10 top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand" animate={{ width: `calc((100% - 5rem) * ${progress})` }} transition={{ duration: 0.8 }} />
          <span className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-surface text-brand shadow">
            <ChefHat size={16} />
          </span>
          <span className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-surface text-success shadow">
            <HomeIcon size={16} />
          </span>
          <motion.span className="absolute top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-white shadow-sm" animate={{ left: `calc(2.5rem + (100% - 5rem) * ${progress})` }} transition={{ duration: 0.8 }}>
            <Bike size={17} />
          </motion.span>
        </div>
        <div className="mt-1.5 flex justify-between text-[10.5px] font-semibold text-muted">
          <span>{r?.name}, {r?.area}</span>
          <span>{drop.name}</span>
        </div>
      </div>

      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <Card className="p-4">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Arriving {fmtTime(slot)}</span>
            <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-bold text-subtle">Simulated timeline</span>
          </div>
          <div className="mt-2">
            {steps.map((s, i) => {
              const state = i < stage ? 'done' : i === stage ? 'now' : 'todo';
              return (
                <div key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < steps.length - 1 && <span className={cx('absolute left-[15px] top-8 h-[calc(100%-28px)] w-0.5', i < stage ? 'bg-success' : 'bg-line')} />}
                  <motion.span
                    animate={state === 'now' ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                    transition={{ repeat: state === 'now' && !done ? Infinity : 0, duration: 1.4 }}
                    className={cx('relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full', state === 'done' && 'bg-success text-white', state === 'now' && (done ? 'bg-success text-white' : 'bg-brand text-white pulse-ring'), state === 'todo' && 'bg-canvas text-subtle')}
                  >
                    <s.icon size={16} />
                  </motion.span>
                  <div className={cx('min-w-0 flex-1 pt-0.5', state === 'todo' && 'opacity-45')}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[14px] font-bold">{s.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted">{fmtTime(s.time)}</span>
                    </div>
                    <div className="text-[12px] text-muted">{s.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand">
            <KeyRound size={20} />
          </span>
          <div className="flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{order.lockerNo ? `Locker ${order.lockerNo}` : drop.name}</div>
            <div className="font-mono text-[24px] font-bold tracking-[0.25em]">{order.pickupCode}</div>
          </div>
          <span className="text-right text-[11px] font-semibold text-muted">
            Show at
            <br />
            pickup
          </span>
        </Card>

        {done && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-4 text-center">
              <div className="text-[15px] font-extrabold">How was your {order.pick.dish.name.split(' (')[0]}?</div>
              <div className="mt-1 text-[12px] text-muted">Your rating trains the AI picker for next time</div>
              <div className="mt-3 flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRating(s)} className="tap">
                    <Star size={30} className={s <= rating ? 'text-amber-400' : 'text-line'} fill="currentColor" />
                  </button>
                ))}
              </div>
              {rating > 0 && <div className="mt-2 text-[12px] font-semibold text-success">Thanks! Noted for your next pick.</div>}
            </Card>
            <Button variant="outline" className="mt-3 w-full" onClick={() => go('home', { root: true })}>
              Back to home
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
