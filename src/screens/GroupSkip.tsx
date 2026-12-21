import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Check, Copy, Link2, Loader2, MapPin, RefreshCw, Search, Send, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MEALS, PRICING, WING, WING_FRIENDS } from '../config';
import { bestDishFor, planGroupOrder, type GroupPlan, type Member } from '../agent/mealPicker';
import { Button, Card, ErrorNote, SectionTitle, VegMark } from '../components/ui';
import * as food from '../mcp/swiggyFood';
import { dropPointsFor, getHostel, messDay, nextBookableMeal } from '../lib/campus';
import { useNow } from '../lib/clock';
import { cx, fmtTime, rupee } from '../lib/format';
import { computeGroupBill } from '../lib/pricing';
import { useStore } from '../state/store';
import type { Diet, Dish } from '../types';

type Phase = 'start' | 'lobby' | 'planning' | 'cart' | 'placed';

const DIET_LABEL: Record<Diet, string> = { veg: 'Veg', nonveg: 'Non-veg', jain: 'Jain' };
const AVATAR = ['bg-canvas0', 'bg-brand-500', 'bg-emerald-500', 'bg-rose-500', 'bg-amber-500', 'bg-teal-500'];

function Avatar({ name, i, size = 'md' }: { name: string; i: number; size?: 'sm' | 'md' }) {
  return <span className={cx('grid shrink-0 place-items-center rounded-full font-extrabold text-white ring-2 ring-white', AVATAR[i % AVATAR.length], size === 'md' ? 'h-9 w-9 text-[13px]' : 'h-7 w-7 text-[11px]')}>{name[0]}</span>;
}

export default function GroupSkip() {
  const { profile, notify } = useStore();
  const now = useNow();
  const hostel = getHostel(profile!.hostelId);
  const target = nextBookableMeal(now);
  const meal = target?.meal ?? 'dinner';
  const slots = MEALS[meal].slots;
  const drop = dropPointsFor(hostel.id).find((d) => d.kind === 'gate')!;

  const me: Member = { id: 'me', name: profile!.name, diet: profile!.diet, spice: profile!.spice };
  const [phase, setPhase] = useState<Phase>('start');
  const [joined, setJoined] = useState<Member[]>([me]);
  const [plan, setPlan] = useState<GroupPlan | null>(null);
  const [slot, setSlot] = useState(slots[Math.min(1, slots.length - 1)]);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');
  const [placing, setPlacing] = useState(false);
  const [orderId, setOrderId] = useState('');
  const code = useMemo(() => `${hostel.short.slice(0, 3).toUpperCase()}-${WING.name.split(' ')[1]}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`, [hostel.short]);
  const batchSize = MEALS[meal].slotBaseOrders[slots.indexOf(slot)] + 1;

  // Friends trickle in after the invite goes out.
  useEffect(() => {
    if (phase !== 'lobby') return;
    const pending = WING_FRIENDS.slice(0, 4).filter((f) => !joined.some((j) => j.id === f.id));
    if (!pending.length) return;
    const t = setTimeout(() => {
      const f = pending[0];
      setJoined((j) => [...j, { id: f.id, name: f.name, diet: f.diet, spice: f.spice }]);
    }, 1300);
    return () => clearTimeout(t);
  }, [phase, joined]);

  const bill = useMemo(() => (plan ? computeGroupBill(plan.items.map((x) => x.dish), batchSize) : null), [plan, batchSize]);

  const planIt = async () => {
    setPhase('planning');
    setErr('');
    try {
      const p = await planGroupOrder(joined, hostel.name, PRICING.studentMealRange.max, batchSize);
      await food.getBillBreakdown({ cartId: p.cartId, batched: true, batchSize });
      setPlan(p);
      setPhase('cart');
    } catch {
      setErr("Couldn't build the shared cart: Swiggy didn't respond. Your group is still here.");
      setPhase('lobby');
    }
  };

  const swap = (idx: number) => {
    if (!plan) return;
    const it = plan.items[idx];
    const alt = bestDishFor(it.member, plan.restaurant, PRICING.studentMealRange.max + 20, it.dish.id);
    if (!alt) return;
    const items = plan.items.map((x, i) => (i === idx ? { ...x, dish: alt as Dish } : x));
    setPlan({ ...plan, items });
    food.updateCartItems({ restaurantId: plan.restaurant.id, items: items.map((x) => ({ dishId: x.dish.id, qty: 1 })), batchSize }).then(({ cartId }) => setPlan((p) => (p ? { ...p, cartId } : p))).catch(() => setErr('Swap saved here but not synced to Swiggy yet.'));
  };

  const place = async () => {
    if (!plan) return;
    setPlacing(true);
    setErr('');
    let r: { orderId: string };
    try {
      r = await food.placeFoodOrder({ cartId: plan.cartId, slot: fmtTime(slot), dropPoint: drop.name, payment: 'upi' });
    } catch {
      setPlacing(false);
      setErr('Order not placed and nobody was charged. Try again in a moment.');
      return;
    }
    setOrderId(r.orderId);
    setPlacing(false);
    setPhase('placed');
    notify({ kind: 'group', title: `${WING.name} order placed: ${plan.items.length} meals`, body: `Arrives ${fmtTime(slot)} at ${drop.name}. Split requests sent to ${plan.items.length - 1} friends on UPI.`, action: { label: 'View', screen: 'group' } });
  };

  const copy = () => {
    navigator.clipboard?.writeText(`https://${WING.inviteBase}${code}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-canvas">
      <div className="bg-surface px-5 pb-4 pt-4">
        <div className="text-[22px] font-extrabold">Group skip</div>
        <div className="text-[13px] text-muted">
          One shared cart for your room or wing. One drop, auto bill-split.
        </div>
      </div>

      <div className="space-y-4 px-4 py-4">
        {phase === 'start' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl bg-contrast p-5 text-white shadow-sm">
              <Users size={28} />
              <div className="mt-3 text-[21px] font-extrabold leading-tight">
                {messDay(now)[meal].items[0]} {meal === 'dinner' ? 'tonight' : 'today'}? Skip it together.
              </div>
              <p className="mt-1.5 text-[13px] text-white/85">The agent finds one kitchen that suits every diet in your wing, picks a dish per person and splits the bill to the rupee.</p>
              <div className="mt-4 flex -space-x-2">
                {[me, ...WING_FRIENDS.slice(0, 4)].map((f, i) => (
                  <Avatar key={f.id} name={f.name} i={i} />
                ))}
              </div>
            </div>
            <Card className="space-y-3 p-4 text-[13px]">
              {[
                ['1', 'Start a wing order and share the invite link'],
                ['2', 'Friends join; the AI builds one cart for everyone'],
                ['3', 'Single drop at your hostel gate, UPI split requests go out automatically'],
              ].map(([n, t]) => (
                <div key={n} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-canvas text-[11px] font-extrabold text-ink">{n}</span>
                  {t}
                </div>
              ))}
            </Card>
            <Button className="w-full" onClick={() => setPhase('lobby')}>
              <Users size={18} /> Start {WING.name} order
            </Button>
          </motion.div>
        )}

        {(phase === 'lobby' || phase === 'planning') && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-muted">
                <Link2 size={14} /> Invite link
              </div>
              <div className="mt-2 flex items-center gap-2 rounded-2xl bg-canvas py-2 pl-3 pr-1.5">
                <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">
                  {WING.inviteBase}
                  {code}
                </span>
                <button onClick={copy} className="tap flex items-center gap-1 rounded-xl bg-contrast px-3 py-1.5 text-[12px] font-bold text-white">
                  {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="mt-2 text-[11.5px] text-muted">Shared to "{WING.name} · {hostel.short}" group · closes at {fmtTime(MEALS[meal].cutoff)}</div>
            </Card>

            <div>
              <SectionTitle right={<span className="text-[11px] font-bold text-ink">{joined.length} joined</span>}>In this order</SectionTitle>
              <Card className="divide-y divide-line px-4">
                <AnimatePresence initial={false}>
                  {joined.map((m, i) => (
                    <motion.div key={m.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 py-3">
                      <Avatar name={m.name} i={i} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-bold">
                          {m.name} {m.id === 'me' && <span className="text-[11px] font-semibold text-subtle">(you, host)</span>}
                        </div>
                        <div className="text-[11.5px] text-muted">{m.id === 'me' ? 'Started the order' : `Room ${WING_FRIENDS.find((f) => f.id === m.id)?.room} · joined via link`}</div>
                      </div>
                      <span className={cx('rounded-full px-2 py-0.5 text-[10.5px] font-bold', m.diet === 'nonveg' ? 'bg-nonveg/10 text-nonveg' : 'bg-veg/10 text-veg')}>{DIET_LABEL[m.diet]}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {joined.length < 5 && (
                  <div className="flex items-center gap-2 py-3 text-[12.5px] text-subtle">
                    <Loader2 size={14} className="animate-spin" /> Waiting for others…
                  </div>
                )}
              </Card>
            </div>

            {err && <ErrorNote text={err} onRetry={planIt} />}
            <Button className="w-full" disabled={joined.length < 2 || phase === 'planning'} onClick={planIt}>
              {phase === 'planning' ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Agent is building one cart…
                </>
              ) : (
                <>
                  <Search size={18} /> Find one kitchen for all {joined.length}
                </>
              )}
            </Button>
          </motion.div>
        )}

        {phase === 'cart' && plan && bill && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <Card className="flex gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
                <Bot size={19} />
              </span>
              <div className="text-[13px] leading-snug">
                <b>{plan.restaurant.name}</b> ({plan.restaurant.area}, {plan.restaurant.etaMin} min) has something for every diet in the group. One cart, one rider, one drop.
              </div>
            </Card>

            <div>
              <SectionTitle right={<span className="font-mono text-[10px] text-subtle">update_food_cart</span>}>Shared cart · auto-split</SectionTitle>
              <Card className="divide-y divide-line px-4">
                {plan.items.map((x, i) => (
                  <div key={x.member.id} className="flex items-center gap-3 py-3">
                    <Avatar name={x.member.name} i={i} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <VegMark veg={x.dish.diet === 'veg'} />
                        <span className="truncate text-[13px] font-bold">{x.dish.name}</span>
                      </div>
                      <div className="text-[11.5px] text-muted">
                        {x.member.name} · {rupee(x.dish.studentPrice)} + {rupee(bill.perMember[i] - x.dish.studentPrice)} shared fees
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[14px] font-extrabold">{rupee(bill.perMember[i])}</div>
                      <button onClick={() => swap(i)} className="flex items-center gap-0.5 text-[11px] font-bold text-brand">
                        <RefreshCw size={10} /> swap
                      </button>
                    </div>
                  </div>
                ))}
              </Card>
            </div>

            <div>
              <SectionTitle>Slot & drop</SectionTitle>
              <div className="flex gap-2">
                {slots.map((s) => (
                  <button key={s} onClick={() => setSlot(s)} className={cx('tap flex-1 rounded-xl border-2 py-2 text-[13px] font-bold', s === slot ? 'border-brand bg-brand-50 text-brand' : 'border-line bg-surface')}>
                    {fmtTime(s)}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-1.5 px-1 text-[12px] text-muted">
                <MapPin size={13} className="text-brand" /> Single drop: {drop.name} · {drop.walkMin} min walk for everyone
              </div>
            </div>

            <Card className="space-y-2 p-4 text-[13px]">
              {bill.lines.map((l) => (
                <div key={l.label} className="flex justify-between">
                  <span className={l.kind === 'discount' ? 'text-success' : 'text-ink/80'}>{l.label}</span>
                  <span className={cx('font-semibold', l.kind === 'discount' && 'text-success')}>
                    {l.was !== undefined && <span className="mr-1.5 font-normal text-subtle line-through">{rupee(l.was)}</span>}
                    {l.amount < 0 ? `-${rupee(-l.amount)}` : l.amount === 0 ? 'FREE' : rupee(l.amount)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-dashed border-line pt-2 text-[15px] font-extrabold">
                <span>Group total</span>
                <span>{rupee(bill.total)}</span>
              </div>
              <div className="rounded-xl bg-success/10 px-3 py-2 text-[12px] font-semibold text-success">
                The wing saves {rupee(bill.savings)} vs. {plan.items.length} solo orders
              </div>
            </Card>

            {err && <ErrorNote text={err} onRetry={place} />}
            <Button className="w-full" disabled={placing} onClick={place}>
              {placing ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} />} Place group order · you pay {rupee(bill.perMember[0])}
            </Button>
          </motion.div>
        )}

        {phase === 'placed' && plan && bill && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
            <div className="rounded-2xl bg-success p-5 text-center text-white">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-surface text-success">
                <Check size={30} strokeWidth={3.5} />
              </div>
              <div className="mt-3 text-[20px] font-extrabold">{WING.name} is sorted!</div>
              <div className="text-[13px] text-white/85">
                {plan.items.length} meals · {fmtTime(slot)} · {drop.name}
              </div>
              <div className="mt-1 font-mono text-[11px] text-white/70">{orderId}</div>
            </div>
            <div>
              <SectionTitle>UPI split requests</SectionTitle>
              <Card className="divide-y divide-line px-4">
                {plan.items.map((x, i) => (
                  <div key={x.member.id} className="flex items-center gap-3 py-3">
                    <Avatar name={x.member.name} i={i} size="sm" />
                    <span className="flex-1 text-[13px] font-bold">{x.member.name}</span>
                    <span className="text-[13px] font-extrabold">{rupee(bill.perMember[i])}</span>
                    <span className={cx('rounded-full px-2 py-0.5 text-[10.5px] font-bold', i === 0 ? 'bg-success/10 text-success' : 'bg-amber-50 text-amber-600')}>{i === 0 ? 'Paid' : 'Requested'}</span>
                  </div>
                ))}
              </Card>
            </div>
            <Button variant="outline" className="w-full" onClick={() => (setPhase('start'), setJoined([me]), setPlan(null))}>
              Start another group order
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
