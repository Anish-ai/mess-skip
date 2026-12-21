import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MESS_PASS, SEED_NOTIFICATIONS, SMART_SKIP } from '../config';
import { activityLog } from '../mcp/activityLog';
import { clock } from '../lib/clock';
import type { MealPick, MealType, Notification, Order, Profile } from '../types';

export type Screen =
  | 'onboarding'
  | 'home'
  | 'picker'
  | 'slot'
  | 'checkout'
  | 'confirmed'
  | 'tracking'
  | 'pass'
  | 'group'
  | 'smart'
  | 'notifications'
  | 'messoff';

export const TABS: Screen[] = ['home', 'group', 'pass', 'smart'];

export interface ChatMsg {
  id: number;
  from: 'user' | 'agent';
  text?: string;
  picks?: MealPick[];
  steps?: string[];
  thinking?: boolean;
  /** Prompt to resend when the call failed. */
  retry?: string;
}

interface Persisted {
  profile: Profile | null;
  votes: Record<string, 'eat' | 'skip'>;
  passCredits: number;
  passPlan: number;
  passAutoRenew: boolean;
  dislikes: { dish: string; skips: number }[];
  rules: Record<string, boolean>;
  /** Anonymous mess ratings: key `${dayIdx}-${meal}` → 1–5 stars. */
  messRatings: Record<string, number>;
}

interface State extends Persisted {
  stack: Screen[];
  /** 1 = push, -1 = pop, 0 = tab switch (fade). */
  dir: 1 | -1 | 0;
  meal: MealType;
  /** 0 = today, 1 = tomorrow (smart-skip pre-booking). */
  dayOffset: number;
  pick: MealPick | null;
  slot: string | null;
  dropPointId: string | null;
  batchSize: number;
  order: Order | null;
  chat: ChatMsg[];
  notifications: Notification[];
  toast: Notification | null;
}

const KEY = 'messskip:v2';
let notifSeq = 1;

function defaults(): Persisted {
  return {
    profile: null,
    votes: {},
    passCredits: MESS_PASS.demoCreditsLeft,
    passPlan: MESS_PASS.demoActivePlanMeals,
    passAutoRenew: true,
    dislikes: SMART_SKIP.learnedDislikes.map((d) => ({ ...d })),
    rules: Object.fromEntries(SMART_SKIP.autoRules.map((r) => [r.id, r.on])),
    messRatings: {},
  };
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults(), ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return defaults();
}

function seedNotifications(): Notification[] {
  const now = clock.now().getTime();
  return SEED_NOTIFICATIONS.map((n) => ({
    id: notifSeq++,
    kind: n.kind,
    title: n.title,
    body: n.body,
    at: now - n.minsAgo * 60_000,
    read: false,
    action: n.action ? { ...n.action } : undefined,
  })).sort((a, b) => b.at - a.at);
}

function initial(): State {
  const p = load();
  return {
    ...p,
    stack: [p.profile ? 'home' : 'onboarding'],
    dir: 1,
    meal: 'dinner',
    dayOffset: 0,
    pick: null,
    slot: null,
    dropPointId: null,
    batchSize: 0,
    order: null,
    chat: [],
    notifications: seedNotifications(),
    toast: null,
  };
}

function useStoreValue() {
  const [s, set] = useState<State>(initial);

  useEffect(() => {
    const { profile, votes, passCredits, passPlan, passAutoRenew, dislikes, rules, messRatings } = s;
    localStorage.setItem(KEY, JSON.stringify({ profile, votes, passCredits, passPlan, passAutoRenew, dislikes, rules, messRatings }));
  }, [s.profile, s.votes, s.passCredits, s.passPlan, s.passAutoRenew, s.dislikes, s.rules, s.messRatings]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = useCallback((p: Partial<State>) => set((x) => ({ ...x, ...p })), []);

  const go = useCallback((screen: Screen, opts?: { replace?: boolean; root?: boolean }) => {
    set((x) => {
      const isTab = !!opts?.root && TABS.includes(screen) && TABS.includes(x.stack[x.stack.length - 1]);
      const stack = opts?.root ? [screen] : opts?.replace ? [...x.stack.slice(0, -1), screen] : [...x.stack, screen];
      return { ...x, stack, dir: isTab ? 0 : 1 };
    });
  }, []);

  const back = useCallback(() => {
    set((x) => (x.stack.length > 1 ? { ...x, stack: x.stack.slice(0, -1), dir: -1 } : { ...x, stack: ['home'], dir: -1 }));
  }, []);

  /** Simulated push notification: lands in the centre and shows a toast. */
  const notify = useCallback((n: Omit<Notification, 'id' | 'at' | 'read'>) => {
    const full: Notification = { ...n, id: notifSeq++, at: clock.now().getTime(), read: false };
    set((x) => ({ ...x, notifications: [full, ...x.notifications], toast: full }));
  }, []);

  /** Start a pre-book flow for a meal (today or tomorrow). */
  const startPrebook = useCallback((meal: MealType, dayOffset = 0) => {
    set((x) => ({
      ...x,
      meal,
      dayOffset,
      pick: null,
      slot: null,
      dropPointId: null,
      chat: [],
      stack: [...x.stack, 'picker'],
      dir: 1,
    }));
  }, []);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(KEY);
    activityLog.clear();
    clock.reset();
    set(initial());
  }, []);

  return useMemo(
    () => ({
      ...s,
      screen: s.stack[s.stack.length - 1],
      patch,
      go,
      back,
      notify,
      startPrebook,
      resetDemo,
      vote: (key: string, v: 'eat' | 'skip') => set((x) => ({ ...x, votes: { ...x.votes, [key]: v } })),
      markAllRead: () => set((x) => ({ ...x, notifications: x.notifications.map((n) => ({ ...n, read: true })) })),
    }),
    [s, patch, go, back, notify, startPrebook, resetDemo],
  );
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside provider');
  return v;
}

/** Runs a notification action (screen name or special 'nudge'). */
export function useRunAction() {
  const { go, startPrebook, patch } = useStore();
  return (screen: string) => {
    patch({ toast: null });
    if (screen === 'nudge') startPrebook('lunch', 1);
    else if (screen === 'picker') startPrebook('dinner', 0);
    else go(screen as Screen, TABS.includes(screen as Screen) ? { root: true } : undefined);
  };
}
