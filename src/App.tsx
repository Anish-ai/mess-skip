import { AnimatePresence, motion } from 'framer-motion';
import { Bot, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useState, type ComponentType } from 'react';
import { Link, Route, Routes } from 'react-router-dom';

const OpsDashboard = lazy(() => import('./business/OpsDashboard'));
const PartnerView = lazy(() => import('./business/PartnerView'));
const CouncilReport = lazy(() => import('./business/CouncilReport'));
import { APP, CAMPUS } from './config';
import { AgentPanel } from './components/AgentPanel';
import { PhoneFrame } from './components/PhoneFrame';
import { useActivity } from './mcp/activityLog';
import { cx } from './lib/format';
import { StoreProvider, TABS, useStore, type Screen } from './state/store';
import Checkout from './screens/Checkout';
import Confirmation from './screens/Confirmation';
import Home from './screens/Home';
import MealPicker from './screens/MealPicker';
import Onboarding from './screens/Onboarding';
import SlotDrop from './screens/SlotDrop';
import Tracking from './screens/Tracking';
import MessPass from './screens/MessPass';
import GroupSkip from './screens/GroupSkip';
import SmartSkip from './screens/SmartSkip';
import Notifications from './screens/Notifications';
import MessOff from './screens/MessOff';
import { BottomNav } from './components/BottomNav';
import { Toast } from './components/Toast';

const SCREENS: Record<Screen, ComponentType> = {
  onboarding: Onboarding,
  home: Home,
  picker: MealPicker,
  slot: SlotDrop,
  checkout: Checkout,
  confirmed: Confirmation,
  tracking: Tracking,
  pass: MessPass,
  group: GroupSkip,
  smart: SmartSkip,
  notifications: Notifications,
  messoff: MessOff,
};

const JOURNEY: { screen: Screen[]; label: string; mcp?: string }[] = [
  { screen: ['onboarding'], label: 'Verify student & set preferences' },
  { screen: ['home'], label: 'Mess menu, crowd vote & cutoff' },
  { screen: ['picker'], label: 'AI meal picker', mcp: 'search → menu → cart → bill → coupon' },
  { screen: ['slot'], label: 'Slot, drop point & batch fee curve' },
  { screen: ['checkout'], label: 'Checkout with Mess Pass', mcp: 'get_bill_breakdown' },
  { screen: ['confirmed'], label: 'Order placed', mcp: 'place_food_order' },
  { screen: ['tracking'], label: 'Batch tracking', mcp: 'track_food_order' },
];

const MORE: { screen: Screen; label: string; mcp?: string }[] = [
  { screen: 'pass', label: 'Mess Pass' },
  { screen: 'group', label: 'Group skip', mcp: 'shared cart + split' },
  { screen: 'smart', label: 'Smart skip & auto rules' },
  { screen: 'messoff', label: 'Sunday mess-off', mcp: 'dineout · book_table' },
  { screen: 'notifications', label: 'Notifications centre' },
];

function ScreenStack() {
  const { screen, stack, dir } = useStore();
  const Comp = SCREENS[screen];
  return (
    <AnimatePresence initial={false} custom={dir}>
      <motion.div
        key={`${screen}-${stack.length}`}
        custom={dir}
        className="absolute inset-0"
        variants={{
          enter: (d: number) => (d === 0 ? { x: 0, opacity: 0 } : { x: d > 0 ? '100%' : '-30%', opacity: d > 0 ? 1 : 0.6 }),
          center: { x: 0, opacity: 1 },
          exit: (d: number) => (d === 0 ? { x: 0, opacity: 0, zIndex: 0 } : { x: d > 0 ? '-30%' : '100%', opacity: d > 0 ? 0.6 : 1, zIndex: d > 0 ? 0 : 1 }),
        }}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ type: 'tween', ease: [0.32, 0.72, 0, 1], duration: dir === 0 ? 0.2 : 0.38 }}
        style={{ zIndex: 1 }}
      >
        <Comp />
      </motion.div>
    </AnimatePresence>
  );
}

function DemoSidebar() {
  const { screen, resetDemo, go, profile } = useStore();
  const idx = JOURNEY.findIndex((j) => j.screen.includes(screen));
  return (
    <aside className="no-scrollbar hidden max-h-[var(--stage-h)] w-[280px] shrink-0 overflow-y-auto xl:block">
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-lg font-extrabold text-white shadow-[var(--shadow-float)]">M</span>
        <div>
          <div className="text-[19px] font-extrabold leading-tight">{APP.name}</div>
          <div className="text-[12px] font-semibold text-muted">
            {APP.poweredBy} · {CAMPUS.name}
          </div>
        </div>
      </div>
      <p className="mt-4 text-[14px] leading-relaxed text-ink/75">
        Skip a bad mess meal and pre-book a ₹99–129 meal, batched per hostel so delivery costs fall to ₹0. Powered by Swiggy Food & Dineout MCP.
      </p>

      <div className="mt-7 text-[11px] font-extrabold uppercase tracking-wider text-subtle">Core journey</div>
      <ol className="mt-3 space-y-1">
        {JOURNEY.map((j, i) => (
          <li key={j.label} className={cx('flex gap-3 rounded-xl px-3 py-2 transition-colors', i === idx && 'bg-white shadow-[var(--shadow-card)]')}>
            <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold', i < idx ? 'bg-success text-white' : i === idx ? 'bg-brand text-white' : 'bg-line text-muted')}>{i + 1}</span>
            <span>
              <span className={cx('block text-[13px] font-bold', i > idx && 'text-muted')}>{j.label}</span>
              {j.mcp && <span className="block font-mono text-[10.5px] text-brand/80">{j.mcp}</span>}
            </span>
          </li>
        ))}
      </ol>

      {profile && <>
      <div className="mt-5 text-[11px] font-extrabold uppercase tracking-wider text-subtle">Loyalty, groups & occasions</div>
      <ul className="mt-2 space-y-0.5">
        {MORE.map((m) => (
          <li key={m.label}>
            <button onClick={() => go(m.screen, TABS.includes(m.screen) ? { root: true } : undefined)} className={cx('w-full rounded-xl px-3 py-1.5 text-left transition-colors hover:bg-white/70', screen === m.screen && 'bg-white shadow-[var(--shadow-card)]')}>
              <span className="block text-[12.5px] font-bold">{m.label}</span>
              {m.mcp && <span className="block font-mono text-[10px] text-brand/80">{m.mcp}</span>}
            </button>
          </li>
        ))}
      </ul>
      </>}

      <div className="mt-5 text-[11px] font-extrabold uppercase tracking-wider text-subtle">Business side</div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[
          ['/ops', 'Campus ops'],
          ['/partner', 'Partner'],
          ['/council', 'Mess feedback'],
        ].map(([to, label]) => (
          <Link key={to} to={to} className="rounded-lg border border-line bg-white px-2.5 py-1 text-[12px] font-bold text-muted hover:border-brand hover:text-brand">
            {label} ↗
          </Link>
        ))}
      </div>

      <button onClick={resetDemo} className="tap mt-6 flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-[12.5px] font-bold text-muted hover:text-ink">
        <RotateCcw size={14} /> Reset demo
      </button>
    </aside>
  );
}

function MobileAgentButton({ onOpen }: { onOpen: () => void }) {
  const entries = useActivity();
  const running = entries.some((e) => e.status === 'running');
  const calls = entries.filter((e) => e.status !== 'note').length;
  return (
    <button onClick={onOpen} className={cx('tap fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-1 rounded-l-2xl bg-ink px-2 py-3 text-[11px] font-bold text-white shadow-xl lg:hidden', running && 'pulse-ring')}>
      <Bot size={16} className="text-brand" />
      <span>MCP</span>
      <span className="text-brand">{calls}</span>
    </button>
  );
}

function PhoneApp() {
  const [sheet, setSheet] = useState(false);
  return (
    <div className="relative flex h-[100dvh] flex-col lg:min-h-[616px]">
      <main className="flex flex-1 items-stretch justify-center lg:items-center lg:gap-8 lg:px-6 xl:gap-10">
        <DemoSidebar />
        <PhoneFrame>
          <div className="phone-ui relative flex h-full flex-col">
            <div className="relative flex-1 overflow-hidden">
              <ScreenStack />
              <Toast />
            </div>
            <BottomNav />
          </div>
        </PhoneFrame>
        <AgentPanel className="hidden h-[var(--stage-h)] w-[380px] shrink-0 lg:flex xl:w-[400px]" />
      </main>
      <footer className="absolute inset-x-0 bottom-1.5 hidden text-center text-[11.5px] font-semibold text-subtle lg:block">{APP.footer}</footer>

      <MobileAgentButton onOpen={() => setSheet(true)} />
      <AnimatePresence>
        {sheet && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div className="fixed inset-x-0 bottom-0 z-50 h-[75dvh] lg:hidden" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
              <AgentPanel className="h-full rounded-b-none" onClose={() => setSheet(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Loading() {
  return <div className="grid min-h-screen place-items-center text-[13px] font-semibold text-muted">Loading…</div>;
}

export default function App() {
  return (
    <StoreProvider>
      <Routes>
        <Route path="/ops" element={<Suspense fallback={<Loading />}><OpsDashboard /></Suspense>} />
        <Route path="/partner" element={<Suspense fallback={<Loading />}><PartnerView /></Suspense>} />
        <Route path="/council" element={<Suspense fallback={<Loading />}><CouncilReport /></Suspense>} />
        <Route path="*" element={<PhoneApp />} />
      </Routes>
    </StoreProvider>
  );
}
