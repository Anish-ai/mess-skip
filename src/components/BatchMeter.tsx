import { motion } from 'framer-motion';
import { PRICING } from '../config';
import { batchFee, nextTier } from '../lib/pricing';

/** Live batch meter + step chart of delivery fee vs. orders in the batch. */
export function BatchMeter({ orders }: { orders: number }) {
  const cap = PRICING.batchCapacity;
  const fee = batchFee(orders);
  const next = nextTier(orders);
  const maxFee = PRICING.batchFeeTiers[0].fee;

  const W = 300;
  const H = 92;
  const padL = 26;
  const padB = 18;
  const x = (n: number) => padL + ((n - 1) / (cap - 1)) * (W - padL - 6);
  const y = (f: number) => 8 + (1 - f / maxFee) * (H - padB - 8);

  let path = `M ${x(1)} ${y(batchFee(1))}`;
  for (let n = 2; n <= cap; n++) {
    path += ` L ${x(n)} ${y(batchFee(n - 1))} L ${x(n)} ${y(batchFee(n))}`;
  }
  const area = `${path} L ${x(cap)} ${H - padB} L ${x(1)} ${H - padB} Z`;

  return (
    <div className="rounded-3xl bg-ink p-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/50">Live batch</div>
          <div className="mt-0.5 text-[17px] font-extrabold leading-snug">
            <motion.span key={orders} initial={{ scale: 1.4, color: '#fc8019' }} animate={{ scale: 1, color: '#ffffff' }} className="inline-block tabular-nums">
              {orders}
            </motion.span>{' '}
            orders in this batch
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/50">Delivery</div>
          <motion.div key={fee} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={fee === 0 ? 'text-[22px] font-extrabold text-emerald-400' : 'text-[22px] font-extrabold text-brand'}>
            ₹{fee}
          </motion.div>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full">
        <defs>
          <linearGradient id="feeArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#fc8019" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fc8019" stopOpacity="0" />
          </linearGradient>
        </defs>
        {PRICING.batchFeeTiers.map((t) => (
          <g key={t.fromOrders}>
            <line x1={padL} x2={W - 6} y1={y(t.fee)} y2={y(t.fee)} stroke="white" strokeOpacity="0.06" />
            <text x={padL - 5} y={y(t.fee) + 3} textAnchor="end" fontSize="8.5" fill="white" fillOpacity="0.45">
              ₹{t.fee}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#feeArea)" />
        <path d={path} fill="none" stroke="#fc8019" strokeWidth="2" strokeLinejoin="round" />
        {[1, 5, 10, 15, cap].map((n) => (
          <text key={n} x={x(n)} y={H - 4} textAnchor="middle" fontSize="8.5" fill="white" fillOpacity="0.4">
            {n}
          </text>
        ))}
        <motion.g animate={{ x: x(orders), y: y(fee) }} initial={false} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
          <circle r="9" fill="#fc8019" fillOpacity="0.25" />
          <circle r="4.5" fill="#fff" stroke="#fc8019" strokeWidth="2.5" />
        </motion.g>
      </svg>
      <div className="-mt-0.5 text-center text-[9.5px] font-semibold uppercase tracking-wider text-white/35">orders in batch → delivery fee per order</div>

      <div className="mt-3 rounded-2xl bg-white/[0.07] px-3 py-2.5 text-[12.5px] font-semibold">
        {next ? (
          <>
            <span className="text-brand">{next.need} more order{next.need > 1 ? 's' : ''}</span> and delivery drops to ₹{next.fee} for everyone
          </>
        ) : (
          <span className="text-emerald-400">₹0 delivery unlocked 🎉 You saved ₹{PRICING.soloDeliveryFee} vs. ordering solo</span>
        )}
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-brand to-amber-300" animate={{ width: `${(orders / cap) * 100}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-[10.5px] text-white/45">
          <span>1 rider · 1 trip</span>
          <span>
            {orders}/{cap} spots filled
          </span>
        </div>
      </div>
    </div>
  );
}
