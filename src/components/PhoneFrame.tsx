import { BatteryFull, SignalHigh, Wifi } from 'lucide-react';
import type { ReactNode } from 'react';
import { fmtClock } from '../lib/format';
import { useNow } from '../lib/clock';

function StatusBar() {
  const now = useNow();
  return (
    <div className="relative z-30 flex h-11 shrink-0 items-center justify-between bg-surface px-7 pt-1 text-[13px] font-bold">
      <span>{fmtClock(now).replace(' PM', '').replace(' AM', '')}</span>
      <span className="absolute left-1/2 top-2 h-[26px] w-[104px] -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1">
        <SignalHigh size={15} strokeWidth={2.6} />
        <Wifi size={15} strokeWidth={2.6} />
        <BatteryFull size={20} strokeWidth={2} />
      </span>
    </div>
  );
}

/** iPhone-style frame on desktop; full-bleed on real phones. */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-full w-full lg:h-[var(--stage-h)] lg:w-[var(--phone-w)] lg:shrink-0 lg:rounded-[56px] lg:bg-[#111] lg:p-[11px] lg:shadow-[0_40px_80px_-20px_rgba(40,44,63,0.45),0_0_0_2px_#2c2c2e_inset]">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-surface lg:rounded-[46px]">
        <div className="hidden lg:block">
          <StatusBar />
        </div>
        <div className="relative flex-1 overflow-hidden">{children}</div>
        <div className="hidden h-6 shrink-0 items-center justify-center bg-surface lg:flex">
          <span className="h-[5px] w-32 rounded-full bg-black/80" />
        </div>
      </div>
    </div>
  );
}
