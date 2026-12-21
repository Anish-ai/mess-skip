import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'messskip:theme';
const listeners = new Set<() => void>();

function read(): Theme {
  // Light unless the viewer has switched to dark in the sidebar.
  return (localStorage.getItem(KEY) as Theme) || 'light';
}

export function applyTheme(t: Theme = read()) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#121318' : '#FC8019');
}

export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t);
  applyTheme(t);
  listeners.forEach((l) => l());
}

export const useTheme = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => (document.documentElement.dataset.theme as Theme) || 'light',
  );
