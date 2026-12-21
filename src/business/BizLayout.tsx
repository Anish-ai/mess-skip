import { ArrowLeft, Database } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { APP, CAMPUS } from '../config';
import { cx } from '../lib/format';

const NAV = [
  { to: '/ops', label: 'Campus ops' },
  { to: '/partner', label: 'Restaurant partner' },
  { to: '/council', label: 'Mess feedback' },
];

export function BizLayout({ title, sub, children, right }: { title: string; sub: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-6 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[16px] font-extrabold text-white">M</span>
            <span className="leading-tight">
              <span className="block text-[15px] font-extrabold">{APP.name}</span>
              <span className="block text-[11px] font-semibold text-muted">
                {APP.poweredBy} · {CAMPUS.name}
              </span>
            </span>
          </Link>
          <nav className="ml-4 flex gap-1">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => cx('rounded-xl px-3.5 py-2 text-[13px] font-bold transition-colors', isActive ? 'bg-ink text-white' : 'text-muted hover:bg-canvas hover:text-ink')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <Link to="/" className="ml-auto flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-[12.5px] font-bold text-muted hover:text-ink">
            <ArrowLeft size={14} /> Student app
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-6 py-6">
        <div className="mb-5 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-[26px] font-extrabold leading-tight">{title}</h1>
            <p className="mt-1 text-[13.5px] text-muted">{sub}</p>
          </div>
          {right}
          <span className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[12px] font-bold text-amber-700 ring-1 ring-amber-200">
            <Database size={13} /> Sample data · simulated
          </span>
        </div>
        {children}
        <p className="mt-8 text-center text-[12px] font-semibold text-subtle">{APP.footer}</p>
      </main>
    </div>
  );
}
