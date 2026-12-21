import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Play, RotateCcw, Square } from 'lucide-react';
import { lazy, Suspense, useState, type ComponentType } from 'react';
import { Link, Route, Routes } from 'react-router-dom';

const OpsDashboard = lazy(() => import('./business/OpsDashboard'));
const PartnerView = lazy(() => import('./business/PartnerView'));
const CouncilReport = lazy(() => import('./business/CouncilReport'));
import { APP, CAMPUS, DEMO_USER } from './config';
import { Logo } from './components/Logo';
import { playDemo, stopDemo, useDemo } from './demo/director';
import { faults } from './mcp/mockCall';
import { setTheme, useTheme } from './lib/theme';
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
  { screen: ['onboarding'], label: 'Sign in & preferences' },
  { screen: ['home'], label: 'Mess menu, skip vote, cutoff' },
  { screen: ['picker'], label: 'Agent picks 3 meals', mcp: 'search → menu → cart → bill → coupon' },
  { screen: ['slot'], label: 'Slot, drop point, batch fee' },
  { screen: ['checkout'], label: 'Checkout with Mess Pass', mcp: 'get_bill_breakdown' },
  { screen: ['confirmed'], label: 'Order placed', mcp: 'place_food_order' },
  { screen: ['tracking'], label: 'Batch tracking', mcp: 'track_food_order' },
];

const MORE: { screen: Screen; label: string; mcp?: string }[] = [
  { screen: 'pass', label: 'Mess Pass' },
  { screen: 'group', label: 'Group skip', mcp: 'shared cart + split' },
  { screen: 'smart', label: 'Smart skip' },
  { screen: 'messoff', label: 'Sunday mess-off' },
  { screen: 'notifications', label: 'Notifications' },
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
  const demo = useDemo();
  const theme = useTheme();
  const [outage, setOutage] = useState(faults.outage);
  const idx = JOURNEY.findIndex((j) => j.screen.includes(screen));
  return (
    <aside className="no-scrollbar hidden max-h-[var(--stage-h)] w-[272px] shrink-0 overflow-y-auto xl:block">
      <Logo sub={`${APP.poweredBy} · ${CAMPUS.name}`} />
      <p className="mt-4 text-[13.5px] leading-relaxed text-ink/75">
        Hostel students skip a bad mess meal and pre-book a ₹99–129 one. Orders are batched per hostel, so one rider brings them all and delivery is usually free.
      </p>

      <button
        onClick={() => (demo.running ? stopDemo() : playDemo({ reset: resetDemo, hostelId: profile?.hostelId ?? DEMO_USER.defaultHostelId }))}
        className={cx('tap mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-bold text-white', demo.running ? 'bg-contrast' : 'bg-brand hover:bg-brand-600')}
      >
        {demo.running ? <Square size={14} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        {demo.running ? `Stop demo (${demo.step}/${demo.total})` : 'Play demo'}
      </button>

      <div className="mt-6 text-[11px] font-bold uppercase tracking-wider text-subtle">Core journey</div>
      <ol className="mt-2 border-l border-line">
        {JOURNEY.map((j, i) => (
          <li key={j.label} className={cx('-ml-px border-l-2 py-1.5 pl-3.5', i === idx ? 'border-brand' : 'border-transparent')}>
            <span className={cx('block text-[13px]', i === idx ? 'font-bold text-ink' : i < idx ? 'text-ink/70' : 'text-muted')}>
              <span className="mr-1.5 font-mono text-[11px] text-subtle">{String(i + 1).padStart(2, '0')}</span>
              {j.label}
            </span>
            {j.mcp && <span className="ml-6 block font-mono text-[10.5px] text-subtle">{j.mcp}</span>}
          </li>
        ))}
      </ol>

      {profile && (
        <>
          <div className="mt-5 text-[11px] font-bold uppercase tracking-wider text-subtle">Also in the app</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MORE.map((m) => (
              <button key={m.label} onClick={() => go(m.screen, TABS.includes(m.screen) ? { root: true } : undefined)} className={cx('rounded-lg border px-2.5 py-1 text-[12px] font-semibold', screen === m.screen ? 'border-contrast bg-contrast text-white' : 'border-line bg-surface text-ink/80 hover:border-brand')}>
                {m.label}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-5 text-[11px] font-bold uppercase tracking-wider text-subtle">Business side</div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[
          ['/ops', 'Campus ops'],
          ['/partner', 'Partner'],
          ['/council', 'Mess feedback'],
        ].map(([to, label]) => (
          <Link key={to} to={to} className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink/80 hover:border-brand hover:text-brand">
            {label} ↗
          </Link>
        ))}
      </div>

      <div className="mt-5 space-y-1 border-t border-line pt-4 text-[12.5px]">
        <label className="flex cursor-pointer items-center justify-between py-1 text-ink/80">
          Dark mode
          <input type="checkbox" checked={theme === 'dark'} onChange={(e) => setTheme(e.target.checked ? 'dark' : 'light')} className="h-4 w-4 accent-[#fc8019]" />
        </label>
        <label className="flex cursor-pointer items-center justify-between py-1 text-ink/80" title="Every mock MCP call fails, to show the error states">
          Simulate Swiggy outage
          <input type="checkbox" checked={outage} onChange={(e) => ((faults.outage = e.target.checked), setOutage(e.target.checked))} className="h-4 w-4 accent-[#fc8019]" />
        </label>
        <button onClick={resetDemo} className="flex items-center gap-1.5 py-1 text-muted hover:text-ink">
          <RotateCcw size={13} /> Reset demo data
        </button>
      </div>
    </aside>
  );
}

function DemoOverlay() {
  const demo = useDemo();
  return (
    <>
      <div
        className={cx('pointer-events-none fixed z-[100] -ml-4 -mt-4 h-8 w-8 rounded-full border-2 border-white bg-contrast/60 shadow-lg transition-[left,top,transform,opacity] duration-500 ease-out', !demo.cursor.visible && 'opacity-0')}
        style={{ left: demo.cursor.x, top: demo.cursor.y, transform: demo.cursor.pressing ? 'scale(0.7)' : 'scale(1)' }}
      />
      <AnimatePresence>
        {demo.running && demo.caption && (
          <motion.div
            key={demo.caption}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-7 left-1/2 z-[90] max-w-[640px] -translate-x-1/2 rounded-xl bg-contrast px-5 py-3 text-center text-[14.5px] font-semibold leading-snug text-white shadow-lg"
          >
            <span className="mr-2 font-mono text-[12px] text-brand">
              {demo.step}/{demo.total}
            </span>
            {demo.caption}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MobileAgentButton({ onOpen }: { onOpen: () => void }) {
  const entries = useActivity();
  const running = entries.some((e) => e.status === 'running');
  const calls = entries.filter((e) => e.status !== 'note').length;
  return (
    <button onClick={onOpen} className={cx('tap fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-1 rounded-l-2xl bg-contrast px-2 py-3 text-[11px] font-bold text-white shadow-sm lg:hidden', running && 'pulse-ring')}>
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

      <DemoOverlay />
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
