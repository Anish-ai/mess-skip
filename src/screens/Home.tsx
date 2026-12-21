import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Clock, Footprints, MapPin, Sparkles, ThumbsUp, Ticket, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APP, CAMPUS, MEALS, PRICING } from '../config';
import { Card, RewardsBadge, SectionTitle } from '../components/ui';
import { dropPointsFor, getHostel, mainGate, MEAL_ORDER, messDay, nextBookableMeal, skipPct, VOTE_PARTICIPATION } from '../lib/campus';
import { useNow } from '../lib/clock';
import { cx, fmtCountdown, fmtTime } from '../lib/format';
import { batchFee } from '../lib/pricing';
import { useStore } from '../state/store';
import type { MealType } from '../types';

function useWobble(seed: number) {
  const [w, setW] = useState(0);
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setW((x) => Math.max(-2, Math.min(2, x + (Math.random() - 0.45) * 1.2)));
      setExtra((x) => x + (Math.random() < 0.6 ? 1 : 0));
    }, 2200 + seed * 150);
    return () => clearInterval(t);
  }, [seed]);
  return { w, extra };
}

function MealCard({ meal, dayIdx, highlight, past }: { meal: MealType; dayIdx: number; highlight: boolean; past: boolean }) {
  const { profile, votes, vote } = useStore();
  const now = useNow();
  const hostel = getHostel(profile!.hostelId);
  const m = messDay(now)[meal];
  const key = `${dayIdx}-${meal}`;
  const my = votes[key];
  const { w, extra } = useWobble(MEAL_ORDER.indexOf(meal));

  const baseVoters = Math.round(hostel.residents * VOTE_PARTICIPATION * (meal === 'dinner' ? 1 : 0.8));
  const voters = baseVoters + extra + (my ? 1 : 0);
  const pct = m.closed ? 100 : skipPct(hostel.id, m.skipPct + (my === 'skip' ? 0.4 : my === 'eat' ? -0.4 : 0), past ? 0 : w);

  return (
    <Card className={cx('p-4 transition-shadow', highlight && 'ring-2 ring-brand/70')}>
      <div className="flex items-center gap-2">
        <span className="text-[15px] font-extrabold">{MEALS[meal].label}</span>
        <span className="text-xs text-muted">· {MEALS[meal].messTime}</span>
        {past && <span className="ml-auto rounded-full bg-canvas px-2 py-0.5 text-[10px] font-bold uppercase text-subtle">Served</span>}
        {highlight && !past && <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase text-brand">Up next</span>}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {m.items.map((it) => (
          <span key={it} className="rounded-lg bg-canvas px-2.5 py-1 text-[12.5px] font-semibold text-ink/85">
            {it}
          </span>
        ))}
      </div>

      {!m.closed && (
        <>
          <div className="mt-3.5">
            <div className="flex items-baseline justify-between text-[12.5px]">
              <span className="font-semibold text-ink">
                <motion.span key={pct} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className={cx('font-extrabold', pct >= 50 ? 'text-nonveg' : 'text-success')}>
                  {pct}%
                </motion.span>{' '}
                of {hostel.short} {past ? 'skipped' : 'are skipping'} {meal}
              </span>
              <span className="text-[11px] text-subtle">{voters} votes</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-success/15">
              <motion.div className={cx('h-full rounded-full', pct >= 50 ? 'bg-nonveg/80' : 'bg-brand')} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
            </div>
          </div>
          {!past && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => vote(key, 'eat')} className={cx('tap flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[13px] font-bold transition-colors', my === 'eat' ? 'border-success bg-success text-white' : 'border-line text-ink')}>
                <ThumbsUp size={15} /> I'll eat
              </button>
              <button onClick={() => vote(key, 'skip')} className={cx('tap flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[13px] font-bold transition-colors', my === 'skip' ? 'border-nonveg bg-nonveg text-white' : 'border-line text-ink')}>
                <X size={15} /> Skipping
              </button>
            </div>
          )}
        </>
      )}
      {m.closed && <p className="mt-3 text-[12.5px] font-semibold text-muted">Mess is closed tonight. Weekend mess-off plans are coming soon.</p>}
    </Card>
  );
}

export default function Home() {
  const { profile, passCredits, order, patch, go } = useStore();
  const now = useNow();
  const hostel = getHostel(profile!.hostelId);
  const day = messDay(now);
  const target = nextBookableMeal(now);
  const [tab, setTab] = useState<MealType>(target?.meal ?? 'dinner');
  useEffect(() => {
    if (target) setTab(target.meal);
  }, [target?.meal]); // eslint-disable-line react-hooks/exhaustive-deps

  const targetMeal = target?.meal;
  const batchNow = targetMeal ? Math.max(...MEALS[targetMeal].slotBaseOrders) : 0;
  const hostelDrop = dropPointsFor(hostel.id).find((d) => d.kind === 'gate')!;
  const left = target ? target.cutoff.getTime() - now.getTime() : 0;
  const urgent = left < 20 * 60 * 1000;

  const start = () => {
    if (!targetMeal) return;
    patch({ meal: targetMeal, pick: null, slot: null, dropPointId: null, chat: [] });
    go('picker');
  };

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-canvas">
      {/* Header */}
      <div className="bg-white px-4 pb-4 pt-3">
        <div className="flex items-center gap-3">
          <MapPin size={22} className="shrink-0 text-brand" fill="#fff4ec" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[16px] font-extrabold">
              {hostel.name} <ChevronDown size={16} strokeWidth={3} />
            </div>
            <div className="truncate text-xs text-muted">
              {CAMPUS.name} · {CAMPUS.address}
            </div>
          </div>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand to-amber-400 text-[15px] font-extrabold text-white">{profile!.name[0]}</div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <RewardsBadge className="whitespace-nowrap" />
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand">
            <Ticket size={12} /> Pass · {passCredits} left
          </span>
        </div>
      </div>

      <div className="space-y-5 px-4 py-4">
        {order && (
          <button onClick={() => go('tracking')} className="tap flex w-full items-center gap-3 rounded-2xl bg-success px-4 py-3 text-left text-white shadow-lg">
            <Truck size={20} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-extrabold">{order.pick.dish.name.split(' (')[0]} is booked</span>
              <span className="block text-[11.5px] text-white/85">{fmtTime(order.slot)} batch · code {order.pickupCode}</span>
            </span>
            <span className="text-[12px] font-extrabold underline underline-offset-2">Track</span>
          </button>
        )}
        {/* Cutoff hero */}
        {target && targetMeal ? (
          <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand via-[#fd8c2a] to-[#ffae4f] p-5 text-white shadow-[var(--shadow-float)]">
            <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
            <div className="absolute -bottom-14 right-10 h-28 w-28 rounded-full bg-white/10" />
            <div className="relative">
              <div className="text-[12px] font-bold uppercase tracking-wider text-white/85">
                {day.day}'s {targetMeal} · {day[targetMeal].items[0]}
              </div>
              <div className="mt-1 text-[22px] font-extrabold leading-tight">Not feeling it? Skip it.</div>
              <div className="mt-3 flex items-end gap-3">
                <div>
                  <div className="whitespace-nowrap text-[11px] font-semibold text-white/80">Pre-book closes at {fmtTime(MEALS[targetMeal].cutoff)}</div>
                  <div className={cx('font-mono text-[34px] font-bold leading-none tabular-nums', urgent && 'animate-pulse')}>{fmtCountdown(left)}</div>
                </div>
                <div className="mb-0.5 ml-auto rounded-2xl bg-white/15 px-3 py-2 text-right backdrop-blur">
                  <div className="text-[11px] font-semibold text-white/85">{hostel.short} batch</div>
                  <div className="text-[13px] font-extrabold">
                    {batchNow} orders · ₹{batchFee(batchNow + 1)} delivery
                  </div>
                </div>
              </div>
              <button onClick={start} className="tap mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[16px] font-extrabold text-brand shadow-lg">
                <Sparkles size={19} /> Skip & pick a meal
              </button>
              <div className="mt-2.5 text-center text-[11.5px] font-semibold text-white/85">
                ₹{PRICING.studentMealRange.min}–{PRICING.studentMealRange.max} meals · delivered {MEALS[targetMeal].slots.map(fmtTime).join(' / ')}
              </div>
            </div>
          </motion.div>
        ) : (
          <Card className="p-5">
            <div className="flex items-center gap-2 text-[15px] font-extrabold">
              <Clock size={18} className="text-brand" /> Today's pre-book windows are closed
            </div>
            <p className="mt-1 text-[13px] text-muted">Pre-book tomorrow's breakfast by {fmtTime(MEALS.breakfast.cutoff)}. Late-night exam batches are coming soon.</p>
          </Card>
        )}

        {/* Mess menu */}
        <div>
          <SectionTitle right={<span className="text-[11px] font-semibold text-subtle">{hostel.short} mess · {day.day}</span>}>Today's mess menu</SectionTitle>
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-[var(--shadow-card)]">
            {MEAL_ORDER.map((m) => (
              <button key={m} onClick={() => setTab(m)} className={cx('relative rounded-xl py-2 text-[13px] font-bold transition-colors', tab === m ? 'text-white' : 'text-muted')}>
                {tab === m && <motion.span layoutId="mealtab" className="absolute inset-0 rounded-xl bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <span className="relative">{MEALS[m].label}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              <MealCard meal={tab} dayIdx={now.getDay()} highlight={tab === targetMeal} past={targetMeal ? MEAL_ORDER.indexOf(tab) < MEAL_ORDER.indexOf(targetMeal) : true} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Why batched */}
        <div>
          <SectionTitle>Why pre-book with your hostel</SectionTitle>
          <div className="grid grid-cols-2 gap-2.5">
            <Card className="p-3.5">
              <Truck size={18} className="text-brand" />
              <div className="mt-2 text-[18px] font-extrabold">
                ₹0 <span className="text-[13px] font-semibold text-subtle line-through">₹{PRICING.soloDeliveryFee}</span>
              </div>
              <div className="text-[11.5px] leading-snug text-muted">delivery once the batch has {PRICING.batchFeeTiers.at(-1)!.fromOrders}+ orders</div>
            </Card>
            <Card className="p-3.5">
              <Footprints size={18} className="text-brand" />
              <div className="mt-2 text-[18px] font-extrabold">
                {hostelDrop.walkMin} min <span className="text-[13px] font-semibold text-subtle line-through">{mainGate().walkMin} min</span>
              </div>
              <div className="text-[11.5px] leading-snug text-muted">walk to your hostel drop point vs. the campus main gate</div>
            </Card>
          </div>
        </div>

        <p className="pb-4 text-center text-[11px] font-medium text-subtle">{APP.footer}</p>
      </div>
    </div>
  );
}
