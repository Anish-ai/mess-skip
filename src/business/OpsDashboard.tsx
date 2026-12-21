import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CAMPUS, HOSTELS, MEALS, MESS_PASS, OPS, PRICING } from '../config';
import { cx, fmtTime } from '../lib/format';
import { BizLayout } from './BizLayout';
import { AXIS, ChartCard, Kpi, SERIES, seqColor, TipBox } from './charts';
import { batchHistogram, costCurve, DAYS, MEALS3, passRetention, skipGrid, slotForecast, topDishes } from './sampleData';

const MEAL_COLOR: Record<string, string> = { breakfast: SERIES[0], lunch: SERIES[1], dinner: SERIES[2], latenight: SERIES[3] };
const MEAL_LABEL: Record<string, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', latenight: 'Late-night' };

function SkipHeatmap({ dayIdx }: { dayIdx: number }) {
  const grid = skipGrid(dayIdx);
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div>
      <div className="grid grid-cols-[110px_repeat(3,1fr)] gap-[2px] text-[12px]">
        <span />
        {MEALS3.map((m) => (
          <span key={m} className="pb-1 text-center font-bold text-muted">
            {MEALS[m].label}
          </span>
        ))}
        {grid.map((row) => (
          <div key={row.hostel} className="contents">
            <span className="flex items-center font-semibold">{row.hostel}</span>
            {row.values.map((v, i) => {
              const k = `${row.hostel}-${i}`;
              return (
                <div
                  key={k}
                  onMouseEnter={() => setHover(k)}
                  onMouseLeave={() => setHover(null)}
                  className={cx('relative grid h-12 place-items-center rounded-md font-extrabold tabular-nums transition-shadow', hover === k && 'ring-2 ring-ink')}
                  style={{ background: v === null ? '#f4f4f6' : seqColor(v), color: v !== null && v >= 50 ? '#fff' : '#282c3f' }}
                >
                  {v === null ? 'closed' : `${v}%`}
                  {hover === k && v !== null && (
                    <span className="pointer-events-none absolute -top-11 left-1/2 z-10 w-max -translate-x-1/2 rounded-lg bg-surface px-2.5 py-1.5 text-[11.5px] font-semibold text-ink shadow-[0_8px_24px_rgba(40,44,63,0.16)] ring-1 ring-black/5">
                      {row.hostel} · {MEALS[MEALS3[i]].label}: {v}% skip ≈ {Math.round(((HOSTELS.find((h) => h.short === row.hostel)?.residents ?? 500) * v) / 100)} students
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
        0%
        <span className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${[0, 20, 40, 60, 80, 100].map(seqColor).join(',')})` }} />
        100% skip
      </div>
    </div>
  );
}

export default function OpsDashboard() {
  const [dayIdx, setDayIdx] = useState(2);
  const curve = useMemo(costCurve, []);
  const forecast = useMemo(slotForecast, []);
  const hist = useMemo(batchHistogram, []);
  const dishes = useMemo(topDishes, []);
  const retention = useMemo(passRetention, []);

  const mids = [2, 5.5, 9.5, 13.5, 18];
  const batches = hist.reduce((a, b) => a + b.batches, 0);
  const avgBatch = hist.reduce((a, b, i) => a + b.batches * mids[i], 0) / batches;
  const costPerOrder = Math.round(OPS.riderTripCost / avgBatch);
  const week4 = retention[3]['5-meal'];
  const monthlyOrders = Math.round(OPS.weeklyOrders * 4.3);
  const monthlySaved = monthlyOrders * (OPS.soloOrderCost - costPerOrder);

  return (
    <BizLayout
      title="Swiggy campus ops"
      sub={`${CAMPUS.name} pilot · ${HOSTELS.length} hostels · Mess-Skip batched delivery`}
      right={
        <label className="flex items-center gap-2 text-[12.5px] font-bold text-muted">
          Mess day
          <select value={dayIdx} onChange={(e) => setDayIdx(Number(e.target.value))} className="rounded-xl border border-line bg-surface px-3 py-2 text-[13px] font-bold text-ink outline-none focus:border-brand">
            {DAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </label>
      }
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Orders this week" value={OPS.weeklyOrders.toLocaleString('en-IN')} sub={`${Math.round(OPS.skipToOrderConversion * 100)}% of mess skips convert`} />
        <Kpi label="Avg orders per batch" value={avgBatch.toFixed(1)} sub={`${batches} batches in 14 days`} />
        <Kpi label="Delivery cost / order" value={`₹${costPerOrder}`} sub={`vs ₹${OPS.soloOrderCost} for a solo campus order`} good />
        <Kpi label={`${MESS_PASS.name} wk-4 retention`} value={`${week4}%`} sub={`${OPS.passHolders} active pass holders`} good />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={`Skip rate by hostel & meal · ${DAYS[dayIdx]}`}
          sub="Share of residents voting to skip the mess meal. Darker = more demand for Mess-Skip."
          table={{ head: ['Hostel', ...MEALS3.map((m) => MEALS[m].label)], rows: skipGrid(dayIdx).map((r) => [r.hostel, ...r.values.map((v) => (v === null ? 'closed' : `${v}%`))]) }}
        >
          <SkipHeatmap dayIdx={dayIdx} />
        </ChartCard>

        <ChartCard
          title="Delivery cost per order vs. batch size"
          sub={`One rider trip (₹${OPS.riderTripCost}) shared by every order in the batch. Above ${PRICING.batchFeeTiers.at(-1)!.fromOrders} orders the student pays ₹0.`}
          legend={[
            { label: 'Swiggy cost per batched order', color: SERIES[0] },
            { label: 'Delivery fee charged to student', color: SERIES[1] },
            { label: 'Solo order cost', color: 'var(--viz-axis)', dashed: true },
          ]}
          table={{ head: ['Orders in batch', 'Cost/order (₹)', 'Fee charged (₹)'], rows: curve.map((c) => [c.orders, c.batched, c.fee]) }}
        >
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={curve} margin={{ top: 8, right: 16, bottom: 4, left: -8 }}>
              <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
              <XAxis dataKey="orders" {...AXIS} />
              <YAxis {...AXIS} axisLine={false} tickFormatter={(v) => `₹${v}`} />
              <Tooltip content={<TipBox fmt={(v) => `₹${v}`} labelFmt={(l) => `${l} orders in batch`} />} />
              <ReferenceLine y={OPS.soloOrderCost} stroke="var(--viz-axis)" strokeDasharray="5 4" label={{ value: `Solo ₹${OPS.soloOrderCost}`, position: 'insideTopRight', fill: 'var(--viz-text-2)', fontSize: 11 }} />
              <Line name="Cost per batched order" dataKey="batched" stroke={SERIES[0]} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
              <Line name="Fee charged" dataKey="fee" type="stepAfter" stroke={SERIES[1]} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Demand forecast per slot · tomorrow"
          sub="Expected pre-book orders across pilot hostels, from tomorrow's mess menu and past skip votes."
          legend={['breakfast', 'lunch', 'dinner', 'latenight'].map((m) => ({ label: MEAL_LABEL[m], color: MEAL_COLOR[m] }))}
          table={{ head: ['Slot', 'Meal', 'Forecast', 'Range'], rows: forecast.map((f) => [fmtTime(f.slot), MEAL_LABEL[f.meal], f.forecast, `${f.low}–${f.high}`]) }}
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={forecast} margin={{ top: 18, right: 8, bottom: 4, left: -16 }} barCategoryGap={6}>
              <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
              <XAxis dataKey="slot" {...AXIS} tickFormatter={(s) => fmtTime(s).replace(':00', '')} interval={0} fontSize={10} />
              <YAxis {...AXIS} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(40,44,63,0.05)' }} content={<TipBox labelFmt={(l) => `${fmtTime(String(l))} slot`} fmt={(v) => `${v} orders`} />} />
              <Bar name="Forecast" dataKey="forecast" radius={[4, 4, 0, 0]} maxBarSize={28}>
                {forecast.map((f) => (
                  <Cell key={f.slot} fill={MEAL_COLOR[f.meal]} />
                ))}
                <LabelList dataKey="forecast" position="top" fill="var(--viz-text-2)" fontSize={10.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Orders per batch · last 14 days"
          sub={`Most batches clear ${PRICING.batchFeeTiers.at(-1)!.fromOrders}+ orders, the ₹0-delivery threshold.`}
          table={{ head: ['Batch size', 'Batches'], rows: hist.map((h) => [h.bucket, h.batches]) }}
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={hist} margin={{ top: 18, right: 8, bottom: 4, left: -16 }} barCategoryGap={8}>
              <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
              <XAxis dataKey="bucket" {...AXIS} tickFormatter={(b) => `${b} orders`} />
              <YAxis {...AXIS} axisLine={false} />
              <Tooltip cursor={{ fill: 'rgba(40,44,63,0.05)' }} content={<TipBox labelFmt={(l) => `${l} orders per batch`} fmt={(v) => `${v} batches`} />} />
              <Bar name="Batches" dataKey="batches" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={56}>
                <LabelList dataKey="batches" position="top" fill="var(--viz-text-2)" fontSize={11} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top dishes this week" sub="Orders across all pilot hostels. Budget combos under ₹110 lead." table={{ head: ['Dish', 'Restaurant', 'Orders'], rows: dishes.map((d) => [d.dish, d.restaurant, d.orders]) }}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={dishes} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 8 }} barCategoryGap={5}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="dish" width={150} {...AXIS} axisLine={false} tick={{ fill: 'var(--viz-text)', fontSize: 11.5 }} />
              <Tooltip cursor={{ fill: 'rgba(40,44,63,0.05)' }} content={<TipBox fmt={(v) => `${v} orders`} />} />
              <Bar name="Orders" dataKey="orders" fill={SERIES[1]} radius={[0, 4, 4, 0]}>
                <LabelList dataKey="orders" position="right" fill="var(--viz-text-2)" fontSize={11} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={`${MESS_PASS.name} retention by plan`}
          sub="Share of week-1 pass holders still renewing. Bigger plans stick better."
          legend={MESS_PASS.plans.map((p, i) => ({ label: `${p.meals}-meal plan`, color: SERIES[i] }))}
          table={{ head: ['Week', ...MESS_PASS.plans.map((p) => `${p.meals}-meal`)], rows: retention.map((r) => [r.week, ...MESS_PASS.plans.map((p) => `${r[`${p.meals}-meal`]}%`)]) }}
        >
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={retention} margin={{ top: 8, right: 16, bottom: 4, left: -8 }}>
              <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
              <XAxis dataKey="week" {...AXIS} tickFormatter={(w) => `Wk ${w}`} />
              <YAxis {...AXIS} axisLine={false} domain={[40, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<TipBox fmt={(v) => `${v}%`} labelFmt={(l) => `Week ${l}`} />} />
              {MESS_PASS.plans.map((p, i) => (
                <Line key={p.meals} name={`${p.meals}-meal`} dataKey={`${p.meals}-meal`} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <section className="mt-4 rounded-2xl bg-contrast p-6 text-white">
        <div className="text-[12px] font-bold uppercase tracking-wider text-white/50">Pilot economics · per month · sample</div>
        <div className="mt-3 grid gap-5 sm:grid-cols-3">
          <div>
            <div className="text-[28px] font-extrabold tabular-nums">{monthlyOrders.toLocaleString('en-IN')}</div>
            <div className="text-[12.5px] text-white/60">orders from {HOSTELS.length} hostels</div>
          </div>
          <div>
            <div className="text-[28px] font-extrabold tabular-nums text-emerald-400">₹{(monthlySaved / 100000).toFixed(2)}L</div>
            <div className="text-[12.5px] text-white/60">delivery cost saved vs. solo orders (₹{OPS.soloOrderCost} → ₹{costPerOrder} per order)</div>
          </div>
          <div>
            <div className="text-[28px] font-extrabold tabular-nums">{Math.round(OPS.passHolders * (week4 / 100))}</div>
            <div className="text-[12.5px] text-white/60">students on a weekly {MESS_PASS.name} after 4 weeks</div>
          </div>
        </div>
      </section>
    </BizLayout>
  );
}
