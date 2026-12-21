import { motion } from 'framer-motion';
import { Bot, CalendarDays, Check, Loader2, MapPin, Percent, Star, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { CAMPUS, DINEOUT_VENUES, MESS_OFF, WING_FRIENDS } from '../config';
import { Button, Card, ErrorNote, Screen, SectionTitle, TopBar } from '../components/ui';
import { activityLog } from '../mcp/activityLog';
import * as dineout from '../mcp/swiggyDineout';
import { useNow } from '../lib/clock';
import { cx, fmtTime, rupee } from '../lib/format';
import { useStore } from '../state/store';

type Venue = (typeof DINEOUT_VENUES)[number];
type Result = { venue: Venue; slots: string[]; why: string[] };

/** Rough per-head bill after the student deal (simulated). */
function perHead(v: Venue) {
  const pct = v.studentDeal.match(/(\d+)%/);
  if (pct) return Math.round(v.costPerPerson * (1 - Number(pct[1]) / 100));
  const fixed = v.studentDeal.match(/₹(\d+)/);
  return fixed ? Number(fixed[1]) : v.costPerPerson;
}

function nextSunday(now: Date) {
  const d = new Date(now);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  return d;
}

export default function MessOff() {
  const { profile, notify } = useStore();
  const now = useNow();
  const sunday = nextSunday(now);
  const dateLabel = sunday.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });

  const [phase, setPhase] = useState<'plan' | 'searching' | 'results' | 'booking' | 'booked'>('plan');
  const [party, setParty] = useState<string[]>(WING_FRIENDS.slice(0, 3).map((f) => f.id));
  const [budget, setBudget] = useState(MESS_OFF.defaultBudget);
  const [when, setWhen] = useState<'lunch' | 'dinner'>(MESS_OFF.defaultSlotPref);
  const [results, setResults] = useState<Result[]>([]);
  const [sel, setSel] = useState<{ venueId: string; slot: string } | null>(null);
  const [bookingId, setBookingId] = useState('');
  const [err, setErr] = useState('');
  const size = party.length + 1;

  const inWindow = (s: string) => (when === 'lunch' ? s < '16:00' : s >= '18:00');

  const search = async () => {
    setPhase('searching');
    setErr('');
    try {
    activityLog.note(`Mess closed ${dateLabel} · party of ${size} · ≤ ₹${budget}/head · ${when}`);
    const venues = await dineout.searchRestaurants({ near: `${CAMPUS.name}, Bihta`, partySize: size, maxPerPerson: budget + 60 });
    const ranked = [...venues]
      // Cheapest per head after the student deal; rating breaks ties.
      .map((v) => ({ v, score: -perHead(v) - Math.max(0, perHead(v) - budget) * 2 + v.rating * 5 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);
    const out: Result[] = [];
    for (const { v } of ranked) {
      const slots = (await dineout.getSlots({ venueId: v.id, date: sunday.toISOString().slice(0, 10), partySize: size })).filter(inWindow);
      const why = [
        v.studentDeal ? `Student deal: ${v.studentDeal}` : 'No student deal',
        `≈ ${rupee(perHead(v))}/head after deal (your cap ${rupee(budget)})`,
        `${v.distanceKm} km from campus · ${v.area}`,
      ];
      out.push({ venue: v, slots, why });
    }
    activityLog.note(`Recommending ${out[0]?.venue.name}: best deal-adjusted price with ${out[0]?.slots.length} ${when} slots free`);
    setResults(out);
    const first = out.find((r) => r.slots.length);
    setSel(first ? { venueId: first.venue.id, slot: first.slots[0] } : null);
    setPhase('results');
    } catch {
      setErr("Dineout didn't respond, so no tables were checked. Try again.");
      setPhase('plan');
    }
  };

  const book = async () => {
    if (!sel) return;
    setPhase('booking');
    setErr('');
    let r: { bookingId: string };
    try {
      r = await dineout.bookTable({ venueId: sel.venueId, slot: sel.slot, partySize: size, name: profile!.name });
    } catch {
      setErr('Booking failed and no table was held. Pick the slot again and retry.');
      setPhase('results');
      return;
    }
    setBookingId(r.bookingId);
    setPhase('booked');
    const v = DINEOUT_VENUES.find((x) => x.id === sel.venueId)!;
    notify({ kind: 'dineout', title: `Table for ${size} at ${v.name}`, body: `${dateLabel}, ${fmtTime(sel.slot)}. Split request of ≈ ${rupee(perHead(v))} sent to ${party.length} friends.`, action: { label: 'View', screen: 'notifications' } });
  };

  const chosen = results.find((r) => r.venue.id === sel?.venueId);

  return (
    <Screen
      header={<TopBar title="Sunday mess-off" subtitle={`${dateLabel} · mess closed for dinner`} right={<span className="mr-1 rounded-full bg-canvas px-2 py-1 text-[10px] font-extrabold uppercase text-ink">Dineout MCP</span>} />}
      footer={
        phase === 'plan' || phase === 'searching' ? (
          <Button className="w-full" disabled={phase === 'searching'} onClick={search}>
            {phase === 'searching' ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Finding tables near campus…
              </>
            ) : (
              <>Find a table for {size}</>
            )}
          </Button>
        ) : phase === 'results' || phase === 'booking' ? (
          <Button className="w-full" disabled={!sel || phase === 'booking'} onClick={book}>
            {phase === 'booking' ? <Loader2 size={18} className="animate-spin" /> : null} Book table · {sel ? fmtTime(sel.slot) : ''}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5 px-4 py-4">
        {err && <ErrorNote text={err} />}
        {(phase === 'plan' || phase === 'searching') && (
          <>
            <div className="relative overflow-hidden rounded-2xl bg-contrast p-5 text-white">
              <UtensilsCrossed size={26} />
              <div className="mt-2 text-[20px] font-extrabold leading-tight">Mess is off. Make it a wing night out.</div>
              <p className="mt-1 text-[12.5px] text-white/85">The agent finds a place near Bihta with a student deal, checks free slots, books the table and splits the bill.</p>
            </div>

            <div>
              <SectionTitle right={<span className="text-[11px] font-bold text-ink">{size} people</span>}>Who's coming</SectionTitle>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border-2 border-contrast bg-contrast px-3 py-1.5 text-[13px] font-bold text-white">{profile!.name} (you)</span>
                {WING_FRIENDS.map((f) => {
                  const on = party.includes(f.id);
                  return (
                    <button key={f.id} onClick={() => setParty(on ? party.filter((x) => x !== f.id) : [...party, f.id])} className={cx('tap flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-[13px] font-bold', on ? 'border-contrast bg-canvas text-ink' : 'border-line bg-surface text-muted')}>
                      {on && <Check size={13} strokeWidth={3} />} {f.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <SectionTitle>Budget per head</SectionTitle>
              <div className="grid grid-cols-4 gap-2">
                {MESS_OFF.budgetOptions.map((b) => (
                  <button key={b} onClick={() => setBudget(b)} className={cx('tap rounded-xl border-2 py-2.5 text-[14px] font-bold', budget === b ? 'border-contrast bg-contrast text-white' : 'border-line bg-surface')}>
                    ₹{b}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <SectionTitle>When</SectionTitle>
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-surface p-1.5 shadow-[var(--shadow-card)]">
                {(['lunch', 'dinner'] as const).map((w) => (
                  <button key={w} onClick={() => setWhen(w)} className={cx('rounded-xl py-2.5 text-[13px] font-bold capitalize', when === w ? 'bg-contrast text-white' : 'text-muted')}>
                    Sunday {w}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {(phase === 'results' || phase === 'booking') && (
          <>
            <Card className="flex gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-contrast text-white">
                <Bot size={19} />
              </span>
              <div className="text-[13px] leading-snug">
                Checked {DINEOUT_VENUES.length} places near campus for {size} people. <b>{results[0]?.venue.name}</b> gives the best price after the student deal.
              </div>
            </Card>
            {results.map((r, i) => (
              <motion.div key={r.venue.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className={cx('overflow-hidden', sel?.venueId === r.venue.id && 'ring-2 ring-contrast')}>
                  {i === 0 && <div className="bg-contrast px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">Best fit for your group</div>}
                  <div className="p-4">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-extrabold">{r.venue.name}</div>
                        <div className="flex items-center gap-1 text-[12px] text-muted">
                          <MapPin size={11} /> {r.venue.area} · {r.venue.distanceKm} km · {rupee(r.venue.costPerPerson)} for one
                        </div>
                      </div>
                      <span className="flex items-center gap-0.5 rounded-lg bg-success px-1.5 py-0.5 text-[12px] font-bold text-white">
                        {r.venue.rating} <Star size={10} fill="currentColor" />
                      </span>
                    </div>
                    {r.venue.studentDeal && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-canvas px-2 py-1 text-[11.5px] font-bold text-ink">
                        <Percent size={11} /> {r.venue.studentDeal}
                      </div>
                    )}
                    <ul className="mt-2 space-y-0.5 text-[12px] text-muted">
                      {r.why.slice(1).map((w) => (
                        <li key={w}>• {w}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.slots.length === 0 && <span className="text-[12px] font-semibold text-nonveg">No {when} slots for {size} on Sunday</span>}
                      {r.slots.map((s) => {
                        const on = sel?.venueId === r.venue.id && sel.slot === s;
                        return (
                          <button key={s} onClick={() => setSel({ venueId: r.venue.id, slot: s })} className={cx('tap rounded-xl border-2 px-3 py-1.5 text-[13px] font-bold', on ? 'border-contrast bg-contrast text-white' : 'border-line bg-surface')}>
                            {fmtTime(s)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
            <button onClick={() => setPhase('plan')} className="w-full text-center text-[12.5px] font-bold text-muted underline underline-offset-2">
              Change party or budget
            </button>
          </>
        )}

        {phase === 'booked' && chosen && sel && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
            <div className="rounded-2xl bg-contrast p-5 text-center text-white">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-surface text-ink">
                <Check size={30} strokeWidth={3.5} />
              </div>
              <div className="mt-3 text-[20px] font-extrabold">Table booked!</div>
              <div className="text-[13px] text-white/85">
                {chosen.venue.name} · {size} people
              </div>
              <div className="mt-1 flex items-center justify-center gap-1 text-[12.5px] font-semibold">
                <CalendarDays size={13} /> {dateLabel}, {fmtTime(sel.slot)}
              </div>
              <div className="mt-1 font-mono text-[11px] text-white/70">{bookingId}</div>
            </div>
            <Card className="space-y-2 p-4 text-[13px]">
              <div className="text-[13px] font-extrabold">Estimated bill split</div>
              <div className="flex justify-between">
                <span className="text-muted">Menu estimate ({size} × {rupee(chosen.venue.costPerPerson)})</span>
                <span className="font-semibold">{rupee(size * chosen.venue.costPerPerson)}</span>
              </div>
              <div className="flex justify-between text-success">
                <span>Student deal</span>
                <span className="font-semibold">-{rupee(size * (chosen.venue.costPerPerson - perHead(chosen.venue)))}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-line pt-2 text-[15px] font-extrabold">
                <span>Per head</span>
                <span>{rupee(perHead(chosen.venue))}</span>
              </div>
              <div className="text-[11.5px] text-muted">Pay at the venue with Swiggy Dineout; split requests already sent to {party.map((id) => WING_FRIENDS.find((f) => f.id === id)?.name).join(', ')}.</div>
            </Card>
          </motion.div>
        )}
      </div>
    </Screen>
  );
}
