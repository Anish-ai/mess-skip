import { Download, ShieldCheck, TrendingDown, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Bar, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CAMPUS, HOSTELS, MESS_MENU, RESTAURANTS } from '../config';
import { BizLayout } from './BizLayout';
import { AXIS, ChartCard, Kpi, SERIES, TipBox } from './charts';
import { MEALS3, messRatings } from './sampleData';

const MIN_VOTES = 20;

/** Ratings students gave in the app (localStorage), keyed `${dayIdx}-${meal}`. */
function appRatings(): { dish: string; stars: number }[] {
  try {
    const raw = JSON.parse(localStorage.getItem('messskip:v2') ?? '{}');
    return Object.entries((raw.messRatings ?? {}) as Record<string, number>).flatMap(([k, stars]) => {
      const [d, m] = k.split('-');
      const meal = MESS_MENU[Number(d)]?.[m as (typeof MEALS3)[number]];
      return meal ? [{ dish: meal.items[0], stars }] : [];
    });
  } catch {
    return [];
  }
}

/** What students ordered instead (sample): popular budget dishes. */
const ALTERNATIVES = RESTAURANTS.filter((r) => r.bulkReady)
  .flatMap((r) => r.menu)
  .filter((d) => d.diet === 'veg' && d.studentPrice <= 109)
  .sort((a, b) => b.rating - a.rating)
  .map((d) => d.name.split(' (')[0].split(' + ')[0]);

export default function CouncilReport() {
  const rows = useMemo(() => {
    const extra = appRatings();
    return messRatings()
      .map((r) => {
        const mine = extra.filter((e) => e.dish === r.dish);
        if (!mine.length) return r;
        const votes = r.votes + mine.length;
        const rating = Math.round(((r.rating * r.votes + mine.reduce((a, b) => a + b.stars, 0)) / votes) * 10) / 10;
        return { ...r, votes, rating, live: true };
      })
      .filter((r) => r.votes >= MIN_VOTES)
      .sort((a, b) => a.rating - b.rating);
  }, []);

  const totalVotes = rows.reduce((a, r) => a + r.votes, 0);
  const residents = HOSTELS.reduce((a, h) => a + h.residents, 0);
  const worst = rows.slice(0, 3);
  // Rough food-waste estimate: skipped plates of the worst dishes per week (sample).
  const wastedPlates = Math.round(worst.reduce((a, r) => a + (r.skip / 100) * residents * r.served.split(',').length, 0));

  const exportCsv = () => {
    const csv = ['dish,served,avg_rating,votes,skip_pct', ...rows.map((r) => `"${r.dish}","${r.served}",${r.rating},${r.votes},${r.skip}`)].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'mess-feedback-anonymised.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <BizLayout
      title="Mess feedback for the committee"
      sub={`Anonymised dish ratings from ${CAMPUS.name} students, ready for the student council to share with the mess committee.`}
      right={
        <button onClick={exportCsv} className="flex items-center gap-1.5 rounded-xl bg-contrast px-3.5 py-2 text-[12.5px] font-bold text-white">
          <Download size={14} /> Export CSV
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Anonymous ratings" value={totalVotes.toLocaleString('en-IN')} sub={`${rows.length} mess dishes this rotation`} />
        <Kpi label="Lowest rated" value={`${worst[0]?.rating.toFixed(1)}★`} sub={worst[0]?.dish} />
        <Kpi label="Avg skip on bottom 3" value={`${Math.round(worst.reduce((a, r) => a + r.skip, 0) / worst.length)}%`} sub="of residents skip these meals" />
        <Kpi label="Plates skipped / week" value={wastedPlates.toLocaleString('en-IN')} sub="on the 3 lowest-rated dishes (est.)" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <ChartCard
          title="Average rating by mess dish"
          sub="Lowest first. Dishes below 3★ are flagged for the committee."
          legend={[
            { label: 'Below 3★ (flagged)', color: SERIES[1] },
            { label: '3★ and above', color: SERIES[0] },
          ]}
          table={{ head: ['Dish', 'Served', 'Rating', 'Votes', 'Skip %'], rows: rows.map((r) => [r.dish, r.served, r.rating.toFixed(1), r.votes, `${r.skip}%`]) }}
        >
          <ResponsiveContainer width="100%" height={Math.max(260, rows.length * 26)}>
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 8 }} barCategoryGap={4}>
              <XAxis type="number" domain={[0, 5]} hide />
              <YAxis type="category" dataKey="dish" width={170} {...AXIS} axisLine={false} interval={0} tick={{ fill: 'var(--viz-text)', fontSize: 11.5 }} />
              <ReferenceLine x={3} stroke="var(--viz-axis)" strokeDasharray="4 4" />
              <Tooltip cursor={{ fill: 'rgba(40,44,63,0.05)' }} content={<TipBox fmt={(v) => `${v}★`} />} />
              <Bar name="Rating" dataKey="rating" radius={[0, 4, 4, 0]}>
                {rows.map((r) => (
                  <Cell key={r.dish} fill={r.rating < 3 ? SERIES[1] : SERIES[0]} />
                ))}
                <LabelList dataKey="rating" position="right" fill="var(--viz-text-2)" fontSize={11} formatter={(v: number) => `${v.toFixed(1)}★`} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="space-y-4">
          <section className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <TrendingDown size={18} className="text-brand" />
              <h3 className="text-[15px] font-extrabold">Suggestions for the mess committee</h3>
            </div>
            <ol className="mt-3 space-y-3">
              {worst.map((r, i) => (
                <li key={r.dish} className="rounded-2xl bg-canvas p-3.5">
                  <div className="text-[13.5px] font-extrabold">
                    {i + 1}. {r.dish} · {r.rating.toFixed(1)}★ · {r.skip}% skip
                  </div>
                  <div className="mt-0.5 text-[12px] text-muted">Served {r.served}.</div>
                  <div className="mt-1.5 text-[12.5px]">
                    Students who skipped it ordered <b>{ALTERNATIVES[i * 2]}</b> and <b>{ALTERNATIVES[i * 2 + 1]}</b>. Try a swap or a better recipe on {r.served.split(' ')[0]}.
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-success" />
              <h3 className="text-[15px] font-extrabold">How we keep it anonymous</h3>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-ink/80">
              <li>• No names, roll numbers or emails leave the app: only dish, day and stars.</li>
              <li>• A dish shows only after {MIN_VOTES}+ ratings, so no one can be singled out.</li>
              <li>• Ratings are pooled across {HOSTELS.length} hostels ({residents.toLocaleString('en-IN')} residents).</li>
            </ul>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2 text-[12px] font-semibold text-success">
              <Users size={14} /> Ratings from the student app are included live (rate a served meal on Home)
            </div>
          </section>
        </div>
      </div>
    </BizLayout>
  );
}
