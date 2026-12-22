/**
 * Global "Agent activity" log. Every MCP call (mock or real) and every agent
 * reasoning note is pushed here and rendered live by <AgentPanel/>.
 */
import { useSyncExternalStore } from 'react';
import { clock } from '../lib/clock';

export type McpServer = 'food' | 'dineout' | 'agent';

export interface ActivityEntry {
  id: number;
  server: McpServer;
  /** MCP tool name, e.g. place_food_order. For agent notes: 'note'. */
  tool: string;
  args?: string;
  result?: string;
  status: 'running' | 'ok' | 'error' | 'note';
  startedAt: number;
  /** Story-clock time the entry was logged (matches the phone status bar). */
  simAt?: number;
  ms?: number;
  /** Marks real (non-mock) network calls when USE_REAL_MCP is on. */
  live?: boolean;
}

let entries: ActivityEntry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  entries = [...entries];
  listeners.forEach((l) => l());
}

export const activityLog = {
  start(server: McpServer, tool: string, args: string, live = false): number {
    const id = nextId++;
    entries.push({ id, server, tool, args, status: 'running', startedAt: Date.now(), simAt: Date.now() + clock.offset(), live });
    if (entries.length > 120) entries.splice(0, entries.length - 120);
    emit();
    return id;
  },
  finish(id: number, result: string, ok = true) {
    const e = entries.find((x) => x.id === id);
    if (!e) return;
    Object.assign(e, { result, status: ok ? 'ok' : 'error', ms: Date.now() - e.startedAt });
    emit();
  },
  note(text: string) {
    entries.push({ id: nextId++, server: 'agent', tool: 'note', result: text, status: 'note', startedAt: Date.now(), simAt: Date.now() + clock.offset() });
    emit();
  },
  clear() {
    entries = [];
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => entries,
};

export function useActivity(): ActivityEntry[] {
  return useSyncExternalStore(activityLog.subscribe, activityLog.get);
}

/** Compact one-line rendering of tool args: {query:"spicy", max_price:120} */
export function shortArgs(args: Record<string, unknown>): string {
  const parts = Object.entries(args)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => {
      let s = typeof v === 'string' ? `"${v}"` : Array.isArray(v) ? `[${v.length === 1 ? JSON.stringify(v[0]) : v.length + ' items'}]` : JSON.stringify(v);
      if (s.length > 34) s = s.slice(0, 31) + '…"';
      return `${k}: ${s}`;
    });
  return `{ ${parts.join(', ')} }`;
}
