import { AnimatePresence, motion } from 'framer-motion';
import { Bike, Check, ChevronLeft, Flame, ListChecks, Mail, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APP, CAMPUS, DEMO_USER, HOSTELS, PRICING } from '../config';
import { Button, RewardsBadge } from '../components/ui';
import { LogoMark } from '../components/Logo';
import { cx } from '../lib/format';
import { useStore } from '../state/store';
import type { Diet, SpiceLevel } from '../types';

const STEPS = 4;

function Progress({ step }: { step: number }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: STEPS - 1 }).map((_, i) => (
        <span key={i} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-500', i < step ? 'bg-brand' : 'bg-line')} />
      ))}
    </div>
  );
}

function Welcome({ next }: { next: () => void }) {
  return (
    <div className="flex h-full flex-col bg-brand text-white">
      <div className="flex flex-1 flex-col justify-center px-7">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} className="mb-7">
          <LogoMark size={72} tone="white" />
        </motion.div>
        <div className="text-[13px] font-bold uppercase tracking-[0.18em] text-white/80">{APP.poweredBy} · {CAMPUS.name}</div>
        <h1 className="mt-2 text-[38px] font-extrabold leading-[1.05]">{APP.name}</h1>
        <p className="mt-2 text-xl font-semibold text-white/90">{APP.tagline}.</p>

        <div className="mt-8 space-y-3.5">
          {[
            { icon: Wallet, t: `₹${PRICING.studentMealRange.min}–${PRICING.studentMealRange.max} meals when the mess has lauki, tinda or a lab clash` },
            { icon: Bike, t: 'One rider brings your hostel’s orders together, so delivery is usually free' },
            { icon: ListChecks, t: 'Tell it what you feel like. It shortlists 3 meals in your budget' },
          ].map(({ icon: Icon, t }, i) => (
            <motion.div key={i} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.12 }} className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/20">
                <Icon size={18} />
              </span>
              <span className="pt-1.5 text-[15px] font-medium leading-snug">{t}</span>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="px-6 pb-8">
        <Button data-demo="ob-start" variant="dark" className="w-full" onClick={next}>
          <Mail size={18} /> Continue with college email
        </Button>
        <p className="mt-3 text-center text-[11px] text-white/75">Only @{CAMPUS.emailDomain} students · {APP.footer}</p>
      </div>
    </div>
  );
}

function EmailStep({ next }: { next: (email: string) => void }) {
  const [email, setEmail] = useState(DEMO_USER.email);
  const [phase, setPhase] = useState<'idle' | 'otp' | 'verified'>('idle');
  const [typed, setTyped] = useState('');
  const valid = email.trim().toLowerCase().endsWith(`@${CAMPUS.emailDomain}`);

  useEffect(() => {
    if (phase !== 'otp') return;
    if (typed.length < DEMO_USER.otp.length) {
      const t = setTimeout(() => setTyped(DEMO_USER.otp.slice(0, typed.length + 1)), 170);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setPhase('verified'), 450);
    return () => clearTimeout(t);
  }, [phase, typed]);

  return (
    <div className="flex h-full flex-col px-6 pt-2">
      <h2 className="text-[26px] font-extrabold leading-tight">Verify you're a student</h2>
      <p className="mt-1.5 text-[14px] text-muted">Student prices and Mess Pass are unlocked with your {CAMPUS.name} email.</p>

      <label className="mt-7 text-xs font-bold uppercase tracking-wider text-muted">College email</label>
      <div className={cx('mt-2 flex items-center gap-2 rounded-2xl border-2 bg-surface px-4 py-3.5 transition-colors', valid ? 'border-brand' : 'border-line')}>
        <Mail size={18} className="text-subtle" />
        <input value={email} onChange={(e) => setEmail(e.target.value)} disabled={phase !== 'idle'} className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none" />
      </div>
      {!valid && <p className="mt-2 text-xs font-semibold text-nonveg">Use your @{CAMPUS.emailDomain} address</p>}

      <AnimatePresence>
        {phase !== 'idle' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-7">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">OTP sent to your inbox</div>
            <div className="mt-2 flex gap-2">
              {DEMO_USER.otp.split('').map((_, i) => (
                <div key={i} className={cx('grid h-13 flex-1 place-items-center rounded-xl border-2 py-3 text-xl font-extrabold transition-colors', typed[i] ? 'border-brand bg-brand-50' : 'border-line bg-surface')}>
                  {typed[i] ?? ''}
                </div>
              ))}
            </div>
            {phase === 'verified' && (
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-5 flex justify-center">
                <RewardsBadge className="px-3.5 py-2 text-[12.5px]" />
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-auto pb-7">
        {phase === 'verified' ? (
          <Button data-demo="ob-next" className="w-full" onClick={() => next(email.trim())}>
            Continue
          </Button>
        ) : (
          <Button data-demo="ob-otp" className="w-full" disabled={!valid || phase === 'otp'} onClick={() => setPhase('otp')}>
            {phase === 'otp' ? 'Verifying…' : 'Send OTP'}
          </Button>
        )}
      </div>
    </div>
  );
}

function HostelStep({ value, onChange, next }: { value: string; onChange: (id: string) => void; next: () => void }) {
  return (
    <div className="flex h-full flex-col px-6 pt-2">
      <h2 className="text-[26px] font-extrabold leading-tight">Which hostel are you in?</h2>
      <p className="mt-1.5 text-[14px] text-muted">We batch orders per hostel, so your meal comes to your gate, not the campus main gate.</p>
      <div className="no-scrollbar mt-6 flex-1 space-y-2.5 overflow-y-auto pb-2">
        {HOSTELS.map((h) => {
          const on = h.id === value;
          return (
            <button key={h.id} onClick={() => onChange(h.id)} className={cx('tap flex w-full items-center gap-3.5 rounded-2xl border-2 bg-surface p-4 text-left transition-colors', on ? 'border-brand bg-brand-50/50' : 'border-line')}>
              <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg font-extrabold', on ? 'bg-brand text-white' : 'bg-canvas text-muted')}>{h.short[0]}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{h.name}</span>
                <span className="text-xs text-muted">
                  {h.residents} residents · {h.gender === 'girls' ? 'Girls hostel' : 'Boys hostel'}
                </span>
              </span>
              <span className={cx('grid h-6 w-6 place-items-center rounded-full border-2 transition-colors', on ? 'border-brand bg-brand text-white' : 'border-line')}>{on && <Check size={14} strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
      <div className="pb-7 pt-3">
        <Button data-demo="ob-next" className="w-full" onClick={next}>
          Continue
        </Button>
      </div>
    </div>
  );
}

const DIETS: { id: Diet; label: string; sub: string; dot: string }[] = [
  { id: 'veg', label: 'Veg', sub: 'No meat or egg', dot: 'bg-veg' },
  { id: 'nonveg', label: 'Non-veg', sub: 'Everything', dot: 'bg-nonveg' },
  { id: 'jain', label: 'Jain', sub: 'No onion-garlic', dot: 'bg-amber-500' },
];
const SPICES: { v: SpiceLevel; label: string }[] = [
  { v: 0, label: 'None' },
  { v: 1, label: 'Mild' },
  { v: 2, label: 'Medium' },
  { v: 3, label: 'Spicy' },
];

function PrefsStep({ diet, spice, budget, set, done }: { diet: Diet; spice: SpiceLevel; budget: number; set: (p: { diet?: Diet; spice?: SpiceLevel; budget?: number }) => void; done: () => void }) {
  return (
    <div className="flex h-full flex-col px-6 pt-2">
      <h2 className="text-[26px] font-extrabold leading-tight">Your food, your rules</h2>
      <p className="mt-1.5 text-[14px] text-muted">The AI picker uses these every time. Change them anytime.</p>

      <div className="no-scrollbar flex-1 overflow-y-auto pb-2">
        <div className="mt-6 text-xs font-bold uppercase tracking-wider text-muted">I eat</div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {DIETS.map((d) => (
            <button key={d.id} data-demo={`diet-${d.id}`} onClick={() => set({ diet: d.id })} className={cx('tap rounded-2xl border-2 bg-surface p-3 text-left transition-colors', diet === d.id ? 'border-brand bg-brand-50/50' : 'border-line')}>
              <span className={cx('mb-2 block h-2.5 w-2.5 rounded-full', d.dot)} />
              <span className="block text-[15px] font-bold">{d.label}</span>
              <span className="text-[11px] text-muted">{d.sub}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 text-xs font-bold uppercase tracking-wider text-muted">Spice level</div>
        <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-2xl bg-canvas p-1.5">
          {SPICES.map((s) => (
            <button key={s.v} data-demo={`spice-${s.v}`} onClick={() => set({ spice: s.v })} className={cx('tap rounded-xl py-2.5 text-center transition-all', spice === s.v ? 'bg-surface shadow-[var(--shadow-card)]' : 'text-muted')}>
              <span className="block h-5 text-[13px] leading-5">{s.v === 0 ? <span className="text-subtle">—</span> : Array.from({ length: s.v }).map((_, k) => <Flame key={k} size={13} className="inline text-nonveg" />)}</span>
              <span className="text-[12px] font-bold">{s.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-end justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Budget per meal</span>
          <span className="text-[22px] font-extrabold text-brand">₹{budget}</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {PRICING.budgetOptions.map((b) => (
            <button key={b} onClick={() => set({ budget: b })} className={cx('tap rounded-xl border-2 py-2.5 text-[14px] font-bold transition-colors', budget === b ? 'border-brand bg-brand text-white' : 'border-line bg-surface')}>
              ₹{b}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-xs text-muted">A solo delivery to campus usually costs ₹{PRICING.soloMinOrder}+ with fees. Batched meals stay in your budget.</p>
      </div>
      <div className="pb-7 pt-3">
        <Button data-demo="ob-done" className="w-full" onClick={done}>
          Let's eat
        </Button>
      </div>
    </div>
  );
}

export default function Onboarding() {
  const { patch, go } = useStore();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState(DEMO_USER.email);
  const [hostelId, setHostelId] = useState(DEMO_USER.defaultHostelId);
  const [prefs, setPrefs] = useState<{ diet: Diet; spice: SpiceLevel; budget: number }>({ diet: 'veg', spice: 2, budget: PRICING.defaultBudget });

  const finish = () => {
    const local = email.split('@')[0].split(/[_.]/)[0];
    const name = local ? local[0].toUpperCase() + local.slice(1) : DEMO_USER.name;
    patch({ profile: { name, email, hostelId, ...prefs } });
    go('home', { root: true });
  };

  const body = [
    <Welcome key="w" next={() => setStep(1)} />,
    <EmailStep key="e" next={(e) => (setEmail(e), setStep(2))} />,
    <HostelStep key="h" value={hostelId} onChange={setHostelId} next={() => setStep(3)} />,
    <PrefsStep key="p" {...prefs} set={(p) => setPrefs((x) => ({ ...x, ...p }))} done={finish} />,
  ][step];

  return (
    <div className="flex h-full flex-col bg-surface">
      {step > 0 && (
        <div className="flex items-center gap-3 px-4 pb-2 pt-3">
          <button onClick={() => setStep(step - 1)} className="tap grid h-9 w-9 place-items-center rounded-full hover:bg-canvas" aria-label="Back">
            <ChevronLeft size={22} />
          </button>
          <div className="flex-1">
            <Progress step={step} />
          </div>
          <span className="w-9 text-right text-xs font-bold text-subtle">{step}/{STEPS - 1}</span>
        </div>
      )}
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className="absolute inset-0" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
            {body}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
