import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { NOTIF_STYLE } from '../screens/Notifications';
import { cx } from '../lib/format';
import { useRunAction, useStore } from '../state/store';

/** In-app push banner (simulated). Auto-hides after a few seconds. */
export function Toast() {
  const { toast, patch } = useStore();
  const run = useRunAction();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => patch({ toast: null }), 4800);
    return () => clearTimeout(t);
  }, [toast]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {toast && (
        <motion.button
          key={toast.id}
          initial={{ y: -90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -90, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          onDragEnd={(_, i) => i.offset.y < -20 && patch({ toast: null })}
          onClick={() => (toast.action ? run(toast.action.screen) : patch({ toast: null }))}
          className="absolute inset-x-2.5 top-2 z-50 flex items-start gap-3 rounded-[22px] bg-surface/95 p-3 text-left shadow-[0_12px_40px_rgba(40,44,63,0.25)] ring-1 ring-black/5 backdrop-blur"
        >
          {(() => {
            const st = NOTIF_STYLE[toast.kind];
            return (
              <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', st.color)}>
                <st.icon size={17} />
              </span>
            );
          })()}
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-subtle">
              Mess-Skip <span className="normal-case tracking-normal">now</span>
            </span>
            <span className="block text-[13px] font-extrabold leading-snug">{toast.title}</span>
            <span className="line-clamp-2 block text-[12px] leading-snug text-muted">{toast.body}</span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
