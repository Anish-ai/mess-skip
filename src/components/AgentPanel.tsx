import { motion } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { activityLog, useActivity, type ActivityEntry } from '../mcp/activityLog';
import { clock } from '../lib/clock';
import { cx } from '../lib/format';

const SERVER: Record<string, { name: string; color: string }> = {
  food: { name: 'swiggy-food', color: 'text-[#ff9a4d]' },
  dineout: { name: 'swiggy-dineout', color: 'text-[#d7a6ff]' },
  agent: { name: 'agent', color: 'text-[#7cc4ff]' },
};

/** Timestamps follow the simulated campus clock so they match the phone. */
function ts(at: number) {
  const d = new Date(at + (clock.now().getTime() - Date.now()));
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

function Line({ e }: { e: ActivityEntry }) {
  const sv = SERVER[e.server];
  if (e.status === 'note') {
    return (
      <div className="py-1 text-[#8fa3b8]">
        <span className="text-white/30">{ts(e.startedAt)}</span> <span className="text-[#7cc4ff]"># </span>
        {e.result}
      </div>
    );
  }
  return (
    <div className={cx('border-l-2 py-1 pl-2', e.status === 'running' ? 'border-[#ff9a4d] bg-white/[0.03]' : e.status === 'error' ? 'border-red-400/70' : 'border-transparent')}>
      <div className="flex gap-1.5">
        <span className="shrink-0 text-white/30">{ts(e.startedAt)}</span>
        <span className="shrink-0 text-white/40">→</span>
        <span className="min-w-0">
          <span className="text-white/45">{sv.name}.</span>
          <span className={cx('font-semibold', sv.color)}>{e.tool}</span>
        </span>
        <span className="ml-auto shrink-0 text-white/35">{e.status === 'running' ? <span className="animate-pulse text-[#ff9a4d]">…</span> : e.ms !== undefined ? `${e.ms}ms` : ''}</span>
      </div>
      {e.args && <div className="truncate pl-[86px] text-white/40">{e.args}</div>}
      {e.result && (
        <div className={cx('pl-[86px]', e.status === 'error' ? 'text-red-300' : 'text-[#8be0b0]')}>
          <span className="text-white/35">← </span>
          {e.status === 'error' ? `error: ${e.result}` : e.result}
        </div>
      )}
    </div>
  );
}

export function AgentPanel({ onClose, className }: { onClose?: () => void; className?: string }) {
  const entries = useActivity();
  const scroller = useRef<HTMLDivElement>(null);
  const calls = entries.filter((e) => e.status !== 'note');
  const running = entries.some((e) => e.status === 'running');
  const errors = calls.filter((e) => e.status === 'error').length;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [entries]);

  return (
    <div className={cx('flex flex-col overflow-hidden rounded-2xl bg-[#101116] font-mono text-[11.5px] leading-[1.55] text-white/85 ring-1 ring-black/40', className)}>
      <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-3">
        <span className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="ml-2 font-sans text-[13px] font-semibold text-white">Agent activity</span>
        <span className="text-white/35">· MCP tool calls</span>
        <button onClick={() => activityLog.clear()} className="ml-auto grid h-7 w-7 place-items-center rounded-md text-white/35 hover:bg-white/5 hover:text-white" title="Clear log">
          <Trash2 size={14} />
        </button>
        {onClose && (
          <button onClick={onClose} className="grid h-7 w-7 place-items-center rounded-md text-white/60 hover:bg-white/5" aria-label="Close">
            <X size={16} />
          </button>
        )}
      </div>

      <div ref={scroller} className="no-scrollbar flex-1 overflow-y-auto px-4 py-3">
        <div className="text-white/30">
          $ connect https://mcp.swiggy.com/food
          <br />$ connect https://mcp.swiggy.com/dineout
          <br /># mock transport · simulated latency · order tools never hit the real API
        </div>
        {entries.length === 0 && <div className="mt-3 text-white/45">waiting for the first tool call…</div>}
        <div className="mt-2 space-y-0.5">
          {entries.map((e) => (
            <motion.div key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              <Line e={e} />
            </motion.div>
          ))}
        </div>
        {running && <span className="mt-1 inline-block h-3.5 w-2 animate-pulse bg-white/60" />}
      </div>

      <div className="flex items-center gap-3 border-t border-white/[0.07] px-4 py-2 text-[10.5px] text-white/40">
        <span>{calls.length} calls</span>
        <span>{calls.filter((c) => c.server === 'food').length} food</span>
        <span>{calls.filter((c) => c.server === 'dineout').length} dineout</span>
        {errors > 0 && <span className="text-red-300">{errors} failed</span>}
        <span className="ml-auto flex items-center gap-1.5">
          <span className={cx('h-1.5 w-1.5 rounded-full', running ? 'animate-pulse bg-[#ff9a4d]' : 'bg-[#28c840]')} />
          {running ? 'calling' : 'idle'}
        </span>
      </div>
    </div>
  );
}
