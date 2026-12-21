import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Check, Loader2, Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { activityLog, useActivity, type ActivityEntry } from '../mcp/activityLog';
import { cx } from '../lib/format';

const SERVER_STYLE: Record<string, { label: string; dot: string; text: string }> = {
  food: { label: 'food', dot: 'bg-brand', text: 'text-brand' },
  dineout: { label: 'dineout', dot: 'bg-fuchsia-400', text: 'text-fuchsia-300' },
  agent: { label: 'agent', dot: 'bg-sky-400', text: 'text-sky-300' },
};

function Entry({ e }: { e: ActivityEntry }) {
  const st = SERVER_STYLE[e.server];
  if (e.status === 'note') {
    return (
      <div className="flex gap-2 rounded-xl bg-sky-400/[0.07] px-3 py-2 text-[12px] leading-snug text-sky-200/90">
        <Bot size={14} className="mt-0.5 shrink-0 text-sky-300" />
        <span>{e.result}</span>
      </div>
    );
  }
  return (
    <div className={cx('rounded-xl border px-3 py-2', e.status === 'running' ? 'border-brand/50 bg-brand/[0.08]' : 'border-white/[0.06] bg-white/[0.03]')}>
      <div className="flex items-center gap-2">
        <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', st.dot, e.status === 'running' && 'animate-pulse')} />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">swiggy-{st.label}</span>
        <span className={cx('font-mono text-[12.5px] font-medium', st.text)}>{e.tool}</span>
        <span className="ml-auto flex items-center gap-1 font-mono text-[10.5px] text-white/40">
          {e.status === 'running' ? (
            <Loader2 size={12} className="animate-spin text-brand" />
          ) : e.status === 'ok' ? (
            <>
              <Check size={12} className="text-emerald-400" />
              {e.ms}ms
            </>
          ) : (
            <span className="text-red-400">error</span>
          )}
        </span>
      </div>
      {e.args && <div className="mt-1 truncate font-mono text-[11px] text-white/45">{e.args}</div>}
      {e.result && <div className={cx('mt-0.5 font-mono text-[11px] leading-snug', e.status === 'error' ? 'text-red-300' : 'text-emerald-300/90')}>→ {e.result}</div>}
    </div>
  );
}

export function AgentPanel({ onClose, className }: { onClose?: () => void; className?: string }) {
  const entries = useActivity();
  const scroller = useRef<HTMLDivElement>(null);
  const calls = entries.filter((e) => e.status !== 'note');
  const running = entries.some((e) => e.status === 'running');

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [entries]);

  return (
    <div className={cx('flex flex-col overflow-hidden rounded-[28px] bg-[#14151c] text-white shadow-2xl ring-1 ring-white/5', className)}>
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
        <div className={cx('grid h-9 w-9 place-items-center rounded-xl bg-brand/15 text-brand', running && 'pulse-ring')}>
          <Bot size={19} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">Agent activity</div>
          <div className="text-[11px] text-white/45">
            Swiggy MCP · <span className="text-brand">food</span> · <span className="text-fuchsia-300">dineout</span> · {calls.length} tool calls
          </div>
        </div>
        <button onClick={() => activityLog.clear()} className="grid h-8 w-8 place-items-center rounded-lg text-white/40 hover:bg-white/5 hover:text-white" title="Clear log">
          <Trash2 size={15} />
        </button>
        {onClose && (
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-white/60 hover:bg-white/5" aria-label="Close">
            <X size={17} />
          </button>
        )}
      </div>

      <div ref={scroller} className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {entries.length === 0 && (
          <div className="mt-10 px-4 text-center text-[13px] leading-relaxed text-white/40">
            Tool calls to the Swiggy Food & Dineout MCP servers appear here live as you use the app.
            <div className="mt-3 font-mono text-[11px] text-white/25">search_restaurants → get_restaurant_menu → update_food_cart → get_bill_breakdown → apply_coupon → place_food_order</div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {entries.map((e) => (
            <motion.div key={e.id} layout initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.25 }}>
              <Entry e={e} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-2.5 font-mono text-[10.5px] text-white/35">
        <span>mode: MOCK · simulated latency</span>
        <span className="flex items-center gap-1.5">
          <span className={cx('h-1.5 w-1.5 rounded-full', running ? 'animate-pulse bg-brand' : 'bg-emerald-400')} />
          {running ? 'calling…' : 'idle'}
        </span>
      </div>
    </div>
  );
}
