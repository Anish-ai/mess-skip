import { motion } from 'framer-motion';
import { CalendarClock, Check, Loader2, PauseCircle, Sparkles, Ticket, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { MESS_PASS, PRICING, RESTAURANTS } from '../config';
import { Card, SectionTitle } from '../components/ui';
import { useNow } from '../lib/clock';
import { cx, rupee } from '../lib/format';
import { useStore } from '../state/store';

/** Average solo cost of a typical student meal (regular price + solo delivery + platform). */
const AVG_SOLO = Math.round(
  RESTAURANTS.filter((r) => r.bulkReady).flatMap((r) => r.menu).reduce((a, d, _, arr) => a + d.price / arr.length, 0) + PRICING.soloDeliveryFee + PRICING.platformFee,
);

function Ring({ value, max }: { value: number; max: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
      <circle cx="44" cy="44" r={r} stroke="white" strokeOpacity="0.15" strokeWidth="8" fill="none" />
      <motion.circle cx="44" cy="44" r={r} stroke="#fc8019" strokeWidth="8" strokeLinecap="round" fill="none" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value / max) }} transition={{ duration: 1, ease: 'easeOut' }} />
    </svg>
  );
}

function nextMonday(now: Date) {
  const d = new Date(now);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function MessPass() {
  const { passCredits, passPlan, passAutoRenew, order, patch, notify } = useStore();
  const now = useNow();
  const [buying, setBuying] = useState<number | null>(null);
  const plan = MESS_PASS.plans.find((p) => p.meals === passPlan) ?? MESS_PASS.plans[1];
  const used = plan.meals - passCredits;
  const perMeal = Math.round(plan.price / plan.meals);
  const savedThisWeek = used * (AVG_SOLO - perMeal);

  const history = [
    { when: 'Mon dinner', what: 'Litti Chokha (4 pc) + Ghee', where: 'Chokha Chaupal' },
    { when: 'Sun lunch', what: 'Paneer Do Pyaza Thali', where: 'Bihta Rasoi Ghar' },
    ...(order?.paidWith === 'pass' ? [{ when: 'Today', what: order.pick.dish.name, where: order.pick.restaurant.name }] : []),
  ].slice(-Math.max(used, 0)).reverse();

  const buy = (meals: number) => {
    setBuying(meals);
    setTimeout(() => {
      const p = MESS_PASS.plans.find((x) => x.meals === meals)!;
      patch({ passPlan: meals, passCredits: meals });
      setBuying(null);
      notify({ kind: 'pass', title: `${MESS_PASS.name} activated: ${meals} meals`, body: `₹${p.price} paid via UPI. Credits refresh every Monday. Pause anytime from this screen.` });
    }, 1100);
  };

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-canvas">
      <div className="bg-white px-5 pb-4 pt-4">
        <div className="text-[22px] font-extrabold">{MESS_PASS.name}</div>
        <div className="text-[13px] text-muted">Prepaid weekly meals that beat the mess on bad days.</div>
      </div>

      <div className="space-y-5 px-4 py-4">
        {/* Active pass */}
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-ink via-[#343a55] to-[#1d2030] p-5 text-white shadow-xl">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand/20 blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="relative grid place-items-center">
              <Ring value={passCredits} max={plan.meals} />
              <div className="absolute text-center">
                <div className="text-[24px] font-extrabold leading-none">{passCredits}</div>
                <div className="text-[10px] font-semibold text-white/60">of {plan.meals} left</div>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand">
                <Ticket size={13} /> Active · {plan.label}
              </div>
              <div className="mt-0.5 text-[19px] font-extrabold">{plan.meals} meals / week</div>
              <div className="text-[12px] text-white/65">
                {rupee(plan.price)} · {rupee(perMeal)} per meal · each credit covers up to {rupee(MESS_PASS.creditValue)}
              </div>
            </div>
          </div>
          <div className="relative mt-4 grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-2xl bg-white/[0.07] p-3">
              <div className="flex items-center gap-1 text-white/60">
                <CalendarClock size={13} /> Renews
              </div>
              <div className="mt-0.5 font-bold">{nextMonday(now)}</div>
            </div>
            <div className="rounded-2xl bg-white/[0.07] p-3">
              <div className="flex items-center gap-1 text-white/60">
                <TrendingDown size={13} /> Saved this week
              </div>
              <div className="mt-0.5 font-bold text-emerald-400">{rupee(savedThisWeek)}</div>
            </div>
          </div>
          <div className="relative mt-3 flex items-center justify-between rounded-2xl bg-white/[0.07] px-3 py-2.5">
            <span className="text-[12.5px] font-semibold">Auto-renew every Monday</span>
            <button onClick={() => patch({ passAutoRenew: !passAutoRenew })} className={cx('relative h-6 w-11 rounded-full transition-colors', passAutoRenew ? 'bg-brand' : 'bg-white/20')} aria-label="Toggle auto-renew">
              <motion.span layout className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow', passAutoRenew ? 'right-0.5' : 'left-0.5')} />
            </button>
          </div>
        </div>

        {/* Savings vs solo */}
        <Card className="p-4">
          <div className="text-[13px] font-extrabold">Per meal: pass vs. ordering solo</div>
          {[
            { label: `${MESS_PASS.name} (${plan.meals}-meal plan)`, v: perMeal, color: 'bg-success' },
            { label: 'Mess-Skip without pass', v: Math.round(AVG_SOLO - PRICING.soloDeliveryFee - 40), color: 'bg-brand' },
            { label: 'Solo delivery to campus', v: AVG_SOLO, color: 'bg-nonveg/70' },
          ].map((row) => (
            <div key={row.label} className="mt-3">
              <div className="flex justify-between text-[12px]">
                <span className="text-muted">{row.label}</span>
                <span className="font-extrabold">{rupee(row.v)}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-canvas">
                <motion.div className={cx('h-full rounded-full', row.color)} initial={{ width: 0 }} animate={{ width: `${(row.v / AVG_SOLO) * 100}%` }} transition={{ duration: 0.8 }} />
              </div>
            </div>
          ))}
          <div className="mt-3 rounded-xl bg-success/10 px-3 py-2 text-[12px] font-semibold text-success">
            You keep {Math.round((1 - perMeal / AVG_SOLO) * 100)}% per meal vs. solo ordering
          </div>
        </Card>

        {/* Plans */}
        <div>
          <SectionTitle>Plans</SectionTitle>
          <div className="space-y-2.5">
            {MESS_PASS.plans.map((p) => {
              const current = p.meals === passPlan;
              const pm = Math.round(p.price / p.meals);
              return (
                <Card key={p.meals} className={cx('flex items-center gap-3 p-4', current && 'ring-2 ring-brand')}>
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-[18px] font-extrabold text-brand">{p.meals}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[14px] font-extrabold">
                      {p.meals} meals / week
                      {p.label === 'Most popular' && <span className="rounded-full bg-brand px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">Popular</span>}
                    </div>
                    <div className="text-[12px] text-muted">
                      {rupee(p.price)} · {rupee(pm)}/meal · save {Math.round((1 - pm / AVG_SOLO) * 100)}%
                    </div>
                  </div>
                  {current ? (
                    <button onClick={() => buy(p.meals)} disabled={buying !== null} className="tap rounded-xl border border-brand px-3 py-2 text-[12px] font-extrabold text-brand">
                      {buying === p.meals ? <Loader2 size={14} className="animate-spin" /> : 'Renew'}
                    </button>
                  ) : (
                    <button onClick={() => buy(p.meals)} disabled={buying !== null} className="tap rounded-xl bg-brand px-3 py-2 text-[12px] font-extrabold text-white">
                      {buying === p.meals ? <Loader2 size={14} className="animate-spin" /> : 'Switch'}
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        {/* Used credits */}
        {history.length > 0 && (
          <div>
            <SectionTitle>Used this week</SectionTitle>
            <Card className="divide-y divide-line px-4">
              {history.map((h, i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-success/10 text-success">
                    <Check size={14} strokeWidth={3} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-bold">{h.what}</div>
                    <div className="text-[11.5px] text-muted">
                      {h.when} · {h.where}
                    </div>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        <Card className="space-y-2.5 p-4 text-[12.5px]">
          <div className="flex gap-2">
            <Sparkles size={15} className="shrink-0 text-brand" /> Unused credits roll over one week, so a home trip or a fest week isn't wasted.
          </div>
          <div className="flex gap-2">
            <PauseCircle size={15} className="shrink-0 text-brand" /> Pause during end-sem break with one tap. Billing stops till you're back.
          </div>
        </Card>
        <div className="h-2" />
      </div>
    </div>
  );
}
