import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MESS_PASS } from '../config';
import { activityLog } from '../mcp/activityLog';
import { clock } from '../lib/clock';
import type { MealPick, MealType, Order, Profile } from '../types';

export type Screen = 'onboarding' | 'home' | 'picker' | 'slot' | 'checkout' | 'confirmed' | 'tracking';

export interface ChatMsg {
  id: number;
  from: 'user' | 'agent';
  text?: string;
  picks?: MealPick[];
  steps?: string[];
  thinking?: boolean;
}

interface Persisted {
  profile: Profile | null;
  votes: Record<string, 'eat' | 'skip'>;
  passCredits: number;
}

interface State extends Persisted {
  stack: Screen[];
  dir: 1 | -1;
  meal: MealType;
  pick: MealPick | null;
  slot: string | null;
  dropPointId: string | null;
  batchSize: number;
  order: Order | null;
  chat: ChatMsg[];
}

const KEY = 'messskip:v1';

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { profile: null, votes: {}, passCredits: MESS_PASS.demoCreditsLeft };
}

function initial(): State {
  const p = load();
  return {
    ...p,
    stack: [p.profile ? 'home' : 'onboarding'],
    dir: 1,
    meal: 'dinner',
    pick: null,
    slot: null,
    dropPointId: null,
    batchSize: 0,
    order: null,
    chat: [],
  };
}

function useStoreValue() {
  const [s, set] = useState<State>(initial);

  useEffect(() => {
    const { profile, votes, passCredits } = s;
    localStorage.setItem(KEY, JSON.stringify({ profile, votes, passCredits }));
  }, [s.profile, s.votes, s.passCredits]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = useCallback((p: Partial<State>) => set((x) => ({ ...x, ...p })), []);

  const go = useCallback((screen: Screen, opts?: { replace?: boolean; root?: boolean }) => {
    set((x) => {
      const stack = opts?.root ? [screen] : opts?.replace ? [...x.stack.slice(0, -1), screen] : [...x.stack, screen];
      return { ...x, stack, dir: 1 };
    });
  }, []);

  const back = useCallback(() => {
    set((x) => (x.stack.length > 1 ? { ...x, stack: x.stack.slice(0, -1), dir: -1 } : x));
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
      resetDemo,
      vote: (key: string, v: 'eat' | 'skip') => set((x) => ({ ...x, votes: { ...x.votes, [key]: v } })),
    }),
    [s, patch, go, back, resetDemo],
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
