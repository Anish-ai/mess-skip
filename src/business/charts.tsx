import { Table2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cx } from '../lib/format';

export const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'];
export const AXIS = { stroke: 'var(--viz-grid)', tick: { fill: 'var(--viz-axis)', fontSize: 11 }, tickLine: false };

/** Card for one chart with a Chart/Table toggle (table view = accessibility relief). */
export function ChartCard({
  title,
  sub,
  children,
  table,
  legend,
  className,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  table?: { head: string[]; rows: (string | number)[][] };
  legend?: { label: string; color: string; dashed?: boolean }[];
  className?: string;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={cx('viz-root rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]', className)}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-extrabold">{title}</h3>
          {sub && <p className="mt-0.5 text-[12.5px] text-muted">{sub}</p>}
        </div>
        {table && (
          <button onClick={() => setAsTable(!asTable)} className={cx('flex items-center gap-1 rounded-lg border px-2 py-1 text-[11.5px] font-bold transition-colors', asTable ? 'border-contrast bg-contrast text-white' : 'border-line text-muted hover:text-ink')}>
            <Table2 size={13} /> Table
          </button>
        )}
      </div>
      {legend && !asTable && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5 text-[12px] text-muted">
              {l.dashed ? <span className="w-4 border-t-2 border-dashed" style={{ borderColor: l.color }} /> : <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: l.color }} />}
              {l.label}
            </span>
          ))}
        </div>
      )}
      <div className="mt-4">
        {asTable && table ? (
          <div className="max-h-[280px] overflow-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="sticky top-0 bg-surface text-muted">
                <tr>
                  {table.head.map((h) => (
                    <th key={h} className="border-b border-line py-1.5 pr-3 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-line/60">
                    {r.map((c, j) => (
                      <td key={j} className={cx('py-1.5 pr-3', j > 0 && 'tabular-nums')}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/** Hero KPI tile (a stat, not a chart). */
export function Kpi({ label, value, sub, good }: { label: string; value: string; sub?: string; good?: boolean }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]">
      <div className="text-[12px] font-bold uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1.5 text-[28px] font-extrabold leading-none tabular-nums">{value}</div>
      {sub && <div className={cx('mt-1.5 text-[12px] font-semibold', good ? 'text-success' : 'text-muted')}>{sub}</div>}
    </div>
  );
}

/** Recharts tooltip body in text tokens. */
export function TipBox({ active, payload, label, fmt, labelFmt }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string | number; fmt?: (v: number, name: string) => string; labelFmt?: (l: string | number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-surface px-3 py-2 text-[12px] shadow-[0_8px_24px_rgba(40,44,63,0.16)] ring-1 ring-black/5">
      <div className="mb-1 font-bold text-ink">{labelFmt ? labelFmt(label ?? '') : label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-muted">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="font-bold text-ink tabular-nums">{fmt ? fmt(p.value, p.name) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Sequential single-hue ramp (light → dark brand orange) for 0–100. */
export function seqColor(v: number) {
  const stops = ['#fff4ec', '#ffd9bd', '#ffb37f', '#fc8019', '#d35f07', '#9a4304'];
  const t = Math.max(0, Math.min(0.9999, v / 100)) * (stops.length - 1);
  const i = Math.floor(t);
  const f = t - i;
  const hex = (s: string) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16));
  const a = hex(stops[i]);
  const b = hex(stops[i + 1]);
  return `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * f)).join(',')})`;
}
