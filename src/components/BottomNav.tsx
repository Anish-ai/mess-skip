import { motion } from 'framer-motion';
import { CalendarClock, Home, Ticket, Users } from 'lucide-react';
import { cx } from '../lib/format';
import { TABS, useStore, type Screen } from '../state/store';

const ITEMS: { screen: Screen; label: string; icon: typeof Home }[] = [
  { screen: 'home', label: 'Home', icon: Home },
  { screen: 'group', label: 'Group', icon: Users },
  { screen: 'pass', label: 'Mess Pass', icon: Ticket },
  { screen: 'smart', label: 'Smart skip', icon: CalendarClock },
];

export function BottomNav() {
  const { screen, go } = useStore();
  if (!TABS.includes(screen)) return null;
  return (
    <nav className="relative z-30 grid shrink-0 grid-cols-4 border-t border-line/70 bg-surface px-2 pb-1.5 pt-1.5">
      {ITEMS.map((it) => {
        const on = it.screen === screen;
        return (
          <button key={it.screen} onClick={() => go(it.screen, { root: true })} className="tap relative flex flex-col items-center gap-0.5 py-1">
            {on && <motion.span layoutId="navpill" className="absolute inset-x-3 top-0 h-[3px] rounded-full bg-brand" />}
            <it.icon size={21} className={on ? 'text-brand' : 'text-subtle'} strokeWidth={on ? 2.4 : 2} />
            <span className={cx('text-[10.5px] font-bold', on ? 'text-brand' : 'text-subtle')}>{it.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
