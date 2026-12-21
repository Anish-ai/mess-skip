import { motion } from 'framer-motion';
import { Check, KeyRound, PartyPopper } from 'lucide-react';
import { MEALS } from '../config';
import { Button, Card } from '../components/ui';
import { getDropPoint, getHostel } from '../lib/campus';
import { fmtTime, rupee } from '../lib/format';
import { useStore } from '../state/store';

export default function Confirmation() {
  const { order, profile, go } = useStore();
  if (!order) return null;
  const drop = getDropPoint(order.dropPointId);
  const hostel = getHostel(profile!.hostelId);

  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto bg-white">
      <div className="relative shrink-0 overflow-hidden bg-gradient-to-b from-success to-[#24c088] px-6 pb-10 pt-7 text-center text-white">
        {Array.from({ length: 14 }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute h-2 w-2 rounded-sm"
            style={{ left: `${(i * 37) % 100}%`, top: -10, background: ['#fff', '#fc8019', '#ffe066', '#bff5df'][i % 4] }}
            animate={{ y: [0, 260], rotate: [0, 360], opacity: [1, 0] }}
            transition={{ duration: 1.8 + (i % 5) * 0.25, delay: (i % 7) * 0.08, ease: 'easeIn' }}
          />
        ))}
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-success shadow-xl">
          <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.25 }}>
            <Check size={34} strokeWidth={3.5} />
          </motion.span>
        </motion.div>
        <motion.h2 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="mt-4 text-[22px] font-extrabold leading-tight">
          {order.dayOffset ? 'Tomorrow sorted. Meal booked!' : 'Mess skipped. Meal booked!'}
        </motion.h2>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-1 text-[14px] text-white/90">
          Your {order.pick.dish.name.split(' (')[0]} joins {order.dayOffset ? "tomorrow's" : 'the'} {hostel.short} {fmtTime(order.slot)} batch
        </motion.p>
      </div>

      <div className="relative z-10 -mt-5 space-y-3 px-4 pb-6">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand">
              <KeyRound size={20} />
            </span>
            <div className="flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{order.lockerNo ? 'Locker & pickup code' : 'Pickup code'}</div>
              <div className="font-mono text-[26px] font-bold tracking-[0.25em]">
                {order.lockerNo && <span className="mr-2 tracking-normal text-brand">{order.lockerNo}</span>}
                {order.pickupCode}
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-y-2 border-t border-dashed border-line pt-3 text-[12.5px]">
            <span className="text-muted">Order ID</span>
            <span className="text-right font-mono font-semibold">{order.orderId}</span>
            <span className="text-muted">Drop point</span>
            <span className="text-right font-semibold">{drop.name}</span>
            <span className="text-muted">Batch</span>
            <span className="text-right font-semibold">{order.batchSize} orders · arrives {fmtTime(order.slot)}</span>
            <span className="text-muted">Paid</span>
            <span className="text-right font-semibold">
              {rupee(order.bill.total)} {order.paidWith === 'pass' ? '+ 1 Mess Pass credit' : 'via UPI'}
            </span>
          </div>
        </Card>

        {order.bill.savings > 0 && (
          <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-3.5 text-[13px] font-semibold text-success">
            <PartyPopper size={20} /> You saved {rupee(order.bill.savings)} vs. a solo order
          </div>
        )}
        <p className="px-2 text-center text-[12px] text-muted">
          Free cancellation until the batch locks at {fmtTime(MEALS[order.meal].cutoff)}. We'll ping you when the rider leaves the kitchen.
        </p>

        <Button className="w-full" onClick={() => go('tracking', { root: true })}>
          Track my batch
        </Button>
        <Button variant="outline" className="w-full" onClick={() => go('home', { root: true })}>
          Back to home
        </Button>
      </div>
    </div>
  );
}
