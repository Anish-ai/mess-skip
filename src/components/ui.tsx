import { ChevronLeft } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { APP } from '../config';
import { cx } from '../lib/format';
import { useStore } from '../state/store';

export function Button({
  variant = 'primary',
  size = 'lg',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'outline' | 'dark'; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...rest}
      className={cx(
        'tap inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'lg' && 'h-14 px-5 text-[15px]',
        size === 'md' && 'h-11 px-4 text-sm',
        size === 'sm' && 'h-8 px-3 text-xs rounded-xl',
        variant === 'primary' && 'bg-brand text-white shadow-[var(--shadow-float)] hover:bg-brand-600',
        variant === 'dark' && 'bg-contrast text-white hover:opacity-90',
        variant === 'outline' && 'border border-line bg-surface text-ink hover:border-brand hover:text-brand',
        variant === 'ghost' && 'text-brand hover:bg-brand-50',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick()) : undefined}
      className={cx('rounded-2xl bg-surface shadow-[var(--shadow-card)]', onClick && 'tap cursor-pointer', className)}
    >
      {children}
    </div>
  );
}

export function VegMark({ veg, className }: { veg: boolean; className?: string }) {
  return (
    <span
      title={veg ? 'Veg' : 'Non-veg'}
      className={cx('inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px]', veg ? 'border-veg' : 'border-nonveg', className)}
    >
      {veg ? <span className="h-1.5 w-1.5 rounded-full bg-veg" /> : <span className="h-0 w-0 border-x-[4px] border-b-[6px] border-x-transparent border-b-nonveg" />}
    </span>
  );
}

export function Chip({ active, children, onClick, className }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'tap shrink-0 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors',
        active ? 'border-brand bg-brand-50 text-brand' : 'border-line bg-surface text-ink hover:border-brand/60',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function TopBar({ title, subtitle, right, onBack }: { title: string; subtitle?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  const { back } = useStore();
  return (
    <div className="sticky top-0 z-20 flex items-center gap-2 border-b border-line/70 bg-surface/90 px-3 py-3 backdrop-blur">
      <button onClick={onBack ?? back} className="tap grid h-9 w-9 place-items-center rounded-full hover:bg-canvas" aria-label="Back">
        <ChevronLeft size={22} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[16px] font-extrabold leading-tight">{title}</div>
        {subtitle && <div className="truncate text-xs text-muted">{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}

/** Standard screen: sticky header, scrolling body, optional sticky footer. */
export function Screen({ header, footer, children, className }: { header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className="flex h-full flex-col bg-canvas">
      {header}
      <div className={cx('no-scrollbar flex-1 overflow-y-auto', className)}>{children}</div>
      {footer && <div className="border-t border-line/70 bg-surface px-4 pb-5 pt-3">{footer}</div>}
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-end justify-between px-1">
      <h3 className="text-[13px] font-extrabold uppercase tracking-wider text-muted">{children}</h3>
      {right}
    </div>
  );
}

export function RewardsBadge({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-bold text-success', className)}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1 3 1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1L2.7 15.5l1-3-1-3 2.8-1.6.9-3.1 3.2.3z" fill="currentColor"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      {APP.rewardsBadge}
    </span>
  );
}

/** Inline error with an optional retry (used when an MCP call fails). */
export function ErrorNote({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-nonveg/25 bg-nonveg/[0.06] px-3.5 py-3 text-[12.5px] text-ink">
      <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-nonveg" />
      <span className="flex-1 leading-snug">{text}</span>
      {onRetry && (
        <button onClick={onRetry} className="shrink-0 font-bold text-nonveg underline underline-offset-2">
          Retry
        </button>
      )}
    </div>
  );
}
