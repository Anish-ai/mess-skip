import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Check, CircleCheck, Clock, Loader2, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LATE_NIGHT, LATE_NIGHT_PROMPTS, MEALS, QUICK_PROMPTS } from '../config';
import { pickMeals } from '../agent/mealPicker';
import { Card, TopBar, VegMark } from '../components/ui';
import { LogoMark } from '../components/Logo';
import { getHostel, messMeal, shiftDay } from '../lib/campus';
import { useNow } from '../lib/clock';
import { cx, fmtTime, rupee } from '../lib/format';
import { useStore, type ChatMsg } from '../state/store';
import type { MealPick } from '../types';

let msgId = 1;

function PickCard({ p, rank, slot, onChoose }: { p: MealPick; rank: number; slot: string; onChoose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: rank * 0.12, type: 'spring', stiffness: 260, damping: 24 }}>
      <Card className={cx('overflow-hidden', rank === 0 && 'ring-2 ring-brand')}>
        {rank === 0 && <div className="bg-brand px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">Best match</div>}
        <div className="p-4">
          <div className="flex items-start gap-2">
            <VegMark veg={p.dish.diet === 'veg'} className="mt-1" />
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-extrabold leading-snug">{p.dish.name}</div>
              <div className="mt-0.5 text-[12px] text-muted">
                {p.restaurant.name} · {p.restaurant.area} · {p.restaurant.etaMin} min
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-0.5 rounded-lg bg-success px-1.5 py-0.5 text-[12px] font-bold text-white">
              {p.dish.rating.toFixed(1)} <Star size={10} fill="currentColor" />
            </span>
          </div>
          <p className="mt-1.5 text-[12px] leading-snug text-subtle">{p.dish.desc}</p>

          <div className="mt-3 rounded-2xl bg-success/[0.06] p-3">
            <div className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-success">Why this one</div>
            <ul className="space-y-1">
              {p.reasons.map((r) => (
                <li key={r} className="flex gap-1.5 text-[12px] leading-snug text-ink/85">
                  <CircleCheck size={13} className="mt-[1px] shrink-0 text-success" /> {r}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[20px] font-extrabold">{rupee(p.dish.studentPrice)}</span>
                <span className="text-[13px] text-subtle line-through">{rupee(p.dish.price)}</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-muted">
                <Clock size={11} /> {fmtTime(slot)} batch · {rupee(p.bill.total)} all-in
              </div>
            </div>
            <button data-demo={`choose-${rank}`} onClick={onChoose} className="tap ml-auto h-11 rounded-xl bg-brand px-5 text-[14px] font-extrabold text-white shadow-[var(--shadow-float)]">
              Choose
            </button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function Thinking({ steps }: { steps: string[] }) {
  return (
    <div className="space-y-1.5">
      {steps.map((s, i) => {
        const done = i < steps.length - 1;
        return (
          <motion.div key={s} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-[13px]">
            {done ? <Check size={14} className="text-success" strokeWidth={3} /> : <Loader2 size={14} className="animate-spin text-brand" />}
            <span className={done ? 'text-muted' : 'font-semibold text-ink'}>{s}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function MealPicker() {
  const { profile, meal, dayOffset, chat, dislikes, patch, go } = useStore();
  const now = useNow();
  const hostel = getHostel(profile!.hostelId);
  const late = meal === 'latenight';
  const messItem = messMeal(shiftDay(now, dayOffset), meal).items[0];
  const dayWord = dayOffset === 1 ? 'tomorrow' : 'today';
  const slots = MEALS[meal].slots;
  // Default to the busiest slot: cheapest delivery.
  const busiest = MEALS[meal].slotBaseOrders.indexOf(Math.max(...MEALS[meal].slotBaseOrders));
  const midSlot = slots[busiest];
  const batchSize = MEALS[meal].slotBaseOrders[busiest] + 1;
  const prompts = late ? LATE_NIGHT_PROMPTS : QUICK_PROMPTS;

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const chatRef = useRef<ChatMsg[]>(chat);
  chatRef.current = chat;

  const setChat = (f: (c: ChatMsg[]) => ChatMsg[]) => {
    chatRef.current = f(chatRef.current);
    patch({ chat: chatRef.current });
  };

  useEffect(() => {
    if (chat.length === 0) {
      setChat(() => [
        {
          id: msgId++,
          from: 'agent',
          text: late
            ? `Up late, ${profile!.name}? Only a few kitchens stay open past 10, so tell me what you need and I'll check what can make the ${hostel.short} ${fmtTime(midSlot)} drop.`
            : `${messItem} for ${dayWord}'s ${meal}, ${profile!.name}. What are you in the mood for? I'll keep it under ₹${profile!.budget} and on the ${hostel.short} ${fmtTime(midSlot)} drop.`,
        },
      ]);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [chat]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput('');
    setBusy(true);
    const thinkingId = msgId++;
    setChat((c) => [...c, { id: msgId++, from: 'user', text: t }, { id: thinkingId, from: 'agent', thinking: true, steps: ['Understanding your craving'] }]);
    const step = (s: string) =>
      setChat((c) => c.map((m) => (m.id === thinkingId && !m.steps?.includes(s) ? { ...m, steps: [...(m.steps ?? []), s] } : m)));
    try {
      const { picks, relaxed, intent } = await pickMeals(t, profile!, batchSize, step, { lateNight: late, dislikes: dislikes.map((d) => d.dish) });
      const summary = picks.length
        ? `Found ${picks.length} ${intent.diet === 'nonveg' ? '' : intent.diet === 'jain' ? 'Jain ' : intent.diet + ' '}pick${picks.length > 1 ? 's' : ''}${intent.spice ? `, ${intent.spice}` : ''}, ${relaxed ? `slightly above ₹${intent.maxPrice} (nothing fit under it)` : `all under ₹${intent.maxPrice}`}. Student prices applied.`
        : `I couldn't find anything matching that from batch-ready kitchens. Try a different craving?`;
      setChat((c) => c.map((m) => (m.id === thinkingId ? { id: m.id, from: 'agent', text: summary, picks } : m)));
    } catch {
      setChat((c) => c.map((m) => (m.id === thinkingId ? { id: m.id, from: 'agent', text: "Couldn't reach Swiggy just now, so nothing was added to a cart.", retry: t } : m)));
    } finally {
      setBusy(false);
    }
  };

  const choose = (p: MealPick) => {
    patch({ pick: p, slot: midSlot });
    go('slot');
  };

  return (
    <div className="flex h-full flex-col bg-canvas">
      <TopBar
        title={late ? 'Late-night order' : 'Pick a meal'}
        subtitle={
          <>
            {late ? `${LATE_NIGHT.title} · ${hostel.short}` : `Skipping ${dayWord}'s ${meal}: ${messItem}`}
          </>
        }
        right={<span className="mr-1 rounded-full bg-brand-50 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-brand">Swiggy MCP</span>}
      />

      <div ref={scroller} className="no-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <AnimatePresence initial={false}>
          {chat.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cx('flex', m.from === 'user' ? 'justify-end' : 'justify-start')}>
              {m.from === 'user' ? (
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-contrast px-4 py-2.5 text-[14px] font-medium text-white">{m.text}</div>
              ) : (
                <div className="w-full">
                  <div className="flex gap-2">
                    <LogoMark size={28} />
                    <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-surface px-4 py-2.5 text-[14px] leading-snug shadow-[var(--shadow-card)]">
                      {m.thinking ? <Thinking steps={m.steps ?? []} /> : m.text}
                      {m.retry && (
                        <button onClick={() => send(m.retry!)} className="mt-2 block rounded-lg bg-nonveg/10 px-3 py-1.5 text-[12.5px] font-bold text-nonveg">
                          Try again
                        </button>
                      )}
                    </div>
                  </div>
                  {m.picks && m.picks.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {m.picks.map((p, i) => (
                        <PickCard key={p.cartId} p={p} rank={i} slot={midSlot} onChoose={() => choose(p)} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="border-t border-line/70 bg-surface pb-4 pt-2.5">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2.5">
          {prompts.map((q) => (
            <button key={q} disabled={busy} onClick={() => send(q)} className="tap shrink-0 rounded-full border border-brand/30 bg-brand-50 px-3 py-1.5 text-[12.5px] font-semibold text-brand disabled:opacity-50">
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mx-4 flex items-center gap-2 rounded-2xl border border-line bg-canvas py-1.5 pl-4 pr-1.5"
        >
          <input data-demo="picker-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={late ? 'e.g. coffee + something filling' : 'e.g. something spicy, veg, under 120'} className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-subtle" />
          <button data-demo="picker-send" disabled={busy || !input.trim()} className="tap grid h-9 w-9 place-items-center rounded-xl bg-brand text-white disabled:bg-subtle/40">
            {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowUp size={18} strokeWidth={2.6} />}
          </button>
        </form>
      </div>
    </div>
  );
}
