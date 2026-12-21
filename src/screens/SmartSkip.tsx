import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Brain, Plus, Sparkles, X } from 'lucide-react';
import { MEALS, SMART_SKIP } from '../config';
import { Card, SectionTitle } from '../components/ui';
import { getHostel, messDay, shiftDay, upcomingDislikes } from '../lib/campus';
import { useNow } from '../lib/clock';
import { cx, fmtTime } from '../lib/format';
import { useStore } from '../state/store';

const SPICE = ['No spice', 'Mild', 'Medium', 'Spicy'];
const DIET = { veg: 'Veg', nonveg: 'Non-veg', jain: 'Jain' };

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-brand' : 'bg-line')} aria-pressed={on}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow', on ? 'right-0.5' : 'left-0.5')} />
    </button>
  );
}

export default function SmartSkip() {
  const { profile, dislikes, rules, patch, notify, startPrebook, resetDemo } = useStore();
  const now = useNow();
  const hostel = getHostel(profile!.hostelId);
  const flagged = upcomingDislikes(now, dislikes.map((d) => d.dish), 4);
  const suggestions = SMART_SKIP.suggestions.filter((s) => !dislikes.some((d) => d.dish === s));

  const dayName = (off: number) => (off === 0 ? 'Today' : off === 1 ? 'Tomorrow' : messDay(shiftDay(now, off)).day);

  const testNudge = () => {
    const f = flagged.find((x) => x.dayOffset === 1) ?? flagged[0];
    if (!f) return;
    notify({
      kind: 'nudge',
      title: `${dayName(f.dayOffset)}'s ${f.meal} is ${f.item.toLowerCase()} 🥒`,
      body: `Pre-book something better by ${fmtTime(MEALS[f.meal].cutoff)}? Your top pick is ready.`,
      action: { label: 'Pre-book', screen: f.dayOffset === 1 && f.meal === 'lunch' ? 'nudge' : 'picker' },
    });
  };

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-canvas">
      <div className="bg-white px-5 pb-4 pt-4">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-brand to-amber-400 text-[18px] font-extrabold text-white">{profile!.name[0]}</div>
          <div className="min-w-0 flex-1">
            <div className="text-[19px] font-extrabold">{profile!.name}</div>
            <div className="truncate text-[12px] text-muted">{profile!.email}</div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11.5px] font-bold">
          <span className="rounded-full bg-canvas px-2.5 py-1">{hostel.short}</span>
          <span className="rounded-full bg-canvas px-2.5 py-1">{DIET[profile!.diet]}</span>
          <span className="rounded-full bg-canvas px-2.5 py-1">{SPICE[profile!.spice]}</span>
          <span className="rounded-full bg-canvas px-2.5 py-1">₹{profile!.budget}/meal</span>
        </div>
      </div>

      <div className="space-y-5 px-4 py-4">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white">
          <Brain size={26} />
          <div className="mt-2 text-[20px] font-extrabold leading-tight">Smart skip learns what you skip</div>
          <p className="mt-1 text-[12.5px] text-white/85">
            Every skip vote and pre-book teaches the agent. It reads the mess menu ahead and nudges you the night before, at {fmtTime(SMART_SKIP.nudgeTime)}.
          </p>
        </div>

        <div>
          <SectionTitle>Dishes you usually skip</SectionTitle>
          <Card className="p-4">
            <div className="flex flex-wrap gap-2">
              <AnimatePresence>
                {dislikes.map((d) => (
                  <motion.span key={d.dish} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="inline-flex items-center gap-1.5 rounded-full bg-nonveg/10 py-1.5 pl-3 pr-1.5 text-[13px] font-bold text-nonveg">
                    {d.dish}
                    <span className="text-[10.5px] font-semibold text-nonveg/70">{d.skips ? `skipped ${d.skips}×` : 'added'}</span>
                    <button onClick={() => patch({ dislikes: dislikes.filter((x) => x.dish !== d.dish) })} className="grid h-5 w-5 place-items-center rounded-full bg-white/70" aria-label={`Remove ${d.dish}`}>
                      <X size={11} />
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
            {suggestions.length > 0 && (
              <div className="mt-3 border-t border-dashed border-line pt-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-subtle">Add more</div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button key={s} onClick={() => patch({ dislikes: [...dislikes, { dish: s, skips: 0 }] })} className="tap inline-flex items-center gap-1 rounded-full border border-dashed border-line px-3 py-1.5 text-[12.5px] font-semibold text-muted hover:border-brand hover:text-brand">
                      <Plus size={12} /> {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        <div>
          <SectionTitle right={<span className="text-[11px] font-semibold text-subtle">next 4 days</span>}>Flagged on your mess menu</SectionTitle>
          <Card className="divide-y divide-line px-4">
            {flagged.length === 0 && <div className="py-4 text-[13px] text-muted">Nothing you dislike coming up. Enjoy the mess!</div>}
            {flagged.slice(0, 4).map((f) => (
              <div key={`${f.dayOffset}-${f.meal}`} className="flex items-center gap-3 py-3">
                <div className="w-[72px] shrink-0">
                  <div className="text-[12.5px] font-extrabold">{dayName(f.dayOffset)}</div>
                  <div className="text-[11px] capitalize text-muted">{f.meal}</div>
                </div>
                <div className="min-w-0 flex-1 truncate text-[13px] font-semibold">{f.item}</div>
                {f.dayOffset <= 1 ? (
                  <button onClick={() => startPrebook(f.meal, f.dayOffset)} className="tap rounded-xl bg-ink px-3 py-1.5 text-[12px] font-bold text-white">
                    Pre-book
                  </button>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-violet-600">
                    <BellRing size={12} /> Nudge set
                  </span>
                )}
              </div>
            ))}
          </Card>
        </div>

        <div>
          <SectionTitle>Auto-skip rules</SectionTitle>
          <Card className="divide-y divide-line px-4">
            {SMART_SKIP.autoRules.map((r) => (
              <div key={r.id} className="flex items-start gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-bold leading-snug">{r.label}</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-muted">{r.sub}</div>
                </div>
                <Toggle on={!!rules[r.id]} onClick={() => patch({ rules: { ...rules, [r.id]: !rules[r.id] } })} />
              </div>
            ))}
          </Card>
        </div>

        <button onClick={testNudge} className="tap flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50 py-3 text-[13.5px] font-bold text-violet-700">
          <Sparkles size={16} /> Preview tonight's {fmtTime(SMART_SKIP.nudgeTime)} nudge
        </button>

        <button onClick={resetDemo} className="w-full py-2 text-center text-[12px] font-semibold text-subtle underline underline-offset-2">
          Sign out & reset demo
        </button>
      </div>
    </div>
  );
}
