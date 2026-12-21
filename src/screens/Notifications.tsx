import { motion } from 'framer-motion';
import { Bell, Bike, Clock, Sparkles, Ticket, Users, UtensilsCrossed, Zap } from 'lucide-react';
import { useEffect } from 'react';
import { Screen, TopBar } from '../components/ui';
import { useNow } from '../lib/clock';
import { cx } from '../lib/format';
import { useRunAction, useStore } from '../state/store';
import type { Notification } from '../types';

export const NOTIF_STYLE: Record<Notification['kind'], { icon: typeof Bell; color: string }> = {
  cutoff: { icon: Clock, color: 'bg-brand-50 text-brand' },
  batch: { icon: Zap, color: 'bg-amber-50 text-amber-600' },
  arrival: { icon: Bike, color: 'bg-success/10 text-success' },
  nudge: { icon: Sparkles, color: 'bg-violet-50 text-violet-600' },
  pass: { icon: Ticket, color: 'bg-brand-50 text-brand' },
  group: { icon: Users, color: 'bg-sky-50 text-sky-600' },
  dineout: { icon: UtensilsCrossed, color: 'bg-fuchsia-50 text-fuchsia-600' },
};

export function ago(at: number, now: number) {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return 'now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h ago` : 'yesterday';
}

export default function Notifications() {
  const { notifications, markAllRead } = useStore();
  const run = useRunAction();
  const now = useNow().getTime();

  // Opening the centre marks everything read (after a beat so the dots are visible).
  useEffect(() => {
    const t = setTimeout(markAllRead, 2500);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen header={<TopBar title="Notifications" subtitle="Cutoffs, batches, arrivals & nudges" right={<button onClick={markAllRead} className="mr-1 text-[12px] font-bold text-brand">Mark read</button>} />}>
      <div className="space-y-2.5 px-4 py-4">
        {notifications.length === 0 && (
          <div className="mt-16 text-center text-[13px] text-muted">
            <Bell size={30} className="mx-auto mb-2 text-line" />
            You're all caught up.
          </div>
        )}
        {notifications.map((n, i) => {
          const st = NOTIF_STYLE[n.kind];
          return (
            <motion.div key={n.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className={cx('flex gap-3 rounded-2xl bg-white p-3.5 shadow-[var(--shadow-card)]', !n.read && 'ring-1 ring-brand/30')}>
              <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', st.color)}>
                <st.icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <span className="flex-1 text-[13.5px] font-extrabold leading-snug">{n.title}</span>
                  <span className="shrink-0 text-[10.5px] text-subtle">{ago(n.at, now)}</span>
                  {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand" />}
                </div>
                <div className="mt-0.5 text-[12.5px] leading-snug text-muted">{n.body}</div>
                {n.action && (
                  <button onClick={() => run(n.action!.screen)} className="mt-2 rounded-lg bg-canvas px-3 py-1.5 text-[12px] font-bold text-brand">
                    {n.action.label}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </Screen>
  );
}
