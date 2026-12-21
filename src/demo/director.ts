/**
 * "Play demo": walks the core journey by clicking the real UI (elements carry
 * data-demo="…" hooks), with an on-screen cursor and captions for recording.
 */
import { useSyncExternalStore } from 'react';

export interface DemoState {
  running: boolean;
  step: number;
  total: number;
  caption: string;
  cursor: { x: number; y: number; visible: boolean; pressing: boolean };
}

let state: DemoState = { running: false, step: 0, total: 0, caption: '', cursor: { x: 0, y: 0, visible: false, pressing: false } };
const listeners = new Set<() => void>();
const set = (p: Partial<DemoState>) => {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
};
export const useDemo = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );

class Aborted extends Error {}
let aborted = false;

const sleep = (ms: number) =>
  new Promise<void>((res, rej) => {
    const t0 = Date.now();
    const tick = () => (aborted ? rej(new Aborted()) : Date.now() - t0 >= ms ? res() : setTimeout(tick, 50));
    tick();
  });

const q = (hook: string) => document.querySelector<HTMLElement>(`[data-demo="${hook}"]`);

async function waitFor(hook: string, timeout = 15000): Promise<HTMLElement> {
  const t0 = Date.now();
  for (;;) {
    const el = q(hook);
    if (el && !(el as HTMLButtonElement).disabled) return el;
    if (Date.now() - t0 > timeout) throw new Error(`Demo: "${hook}" never appeared`);
    await sleep(120);
  }
}

async function moveTo(el: HTMLElement) {
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  await sleep(250);
  const r = el.getBoundingClientRect();
  set({ cursor: { ...state.cursor, x: r.left + r.width / 2, y: r.top + r.height / 2, visible: true } });
  await sleep(700);
}

async function click(hook: string, timeout?: number) {
  const el = await waitFor(hook, timeout);
  await moveTo(el);
  set({ cursor: { ...state.cursor, pressing: true } });
  await sleep(160);
  el.click();
  set({ cursor: { ...state.cursor, pressing: false } });
  await sleep(350);
}

async function type(hook: string, text: string) {
  const el = (await waitFor(hook)) as HTMLInputElement;
  await moveTo(el);
  el.focus();
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  for (let i = 1; i <= text.length; i++) {
    setter.call(el, text.slice(0, i));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(45);
  }
  await sleep(400);
}

const caption = (step: number, text: string) => set({ step, caption: text });

export async function playDemo(opts: { reset: () => void; hostelId: string }) {
  if (state.running) return;
  aborted = false;
  set({ running: true, step: 0, total: 7, caption: 'Starting…' });
  try {
    opts.reset();
    await sleep(900);

    caption(1, 'A student signs in with the college email. Student pricing is verified.');
    await click('ob-start');
    await click('ob-otp');
    await sleep(2300);
    await click('ob-next');
    caption(1, 'Pick the hostel. Orders are batched per hostel.');
    await sleep(900);
    await click('ob-next');
    caption(1, 'Diet, spice and budget are set once. The agent uses them every time.');
    await click('diet-veg');
    await click('spice-3');
    await click('ob-done');

    caption(2, "Tuesday dinner is lauki. 68% of the hostel is skipping it, and pre-book closes at 6:00 PM.");
    await sleep(2600);
    await click('vote-skip');
    await sleep(700);
    await click('skip-cta');

    caption(3, 'The agent calls Swiggy Food MCP: search, menu, cart, bill, then the student coupon.');
    await type('picker-input', 'something spicy, veg, under 120');
    await click('picker-send');
    await waitFor('choose-0', 25000);
    caption(3, 'Three picks within budget, each with the reasons it was chosen.');
    await sleep(2800);
    await click('choose-0');

    caption(4, 'Fixed 8:30 PM slot. Every order in the batch shares one rider, so delivery drops to ₹0.');
    await sleep(3600);
    caption(4, 'Drop at the hostel locker: a 1-minute walk instead of 14 to the main gate.');
    await click(`drop-${opts.hostelId}-locker`);
    await sleep(900);
    await click('slot-continue');

    caption(5, 'Checkout uses a Mess Pass credit. The bill comes from get_bill_breakdown.');
    await sleep(3000);
    await click('place-order');

    caption(6, 'place_food_order confirms it. Pickup code and locker number are ready.');
    await sleep(3200);
    await click('track');

    caption(7, 'One rider, one trip, the whole hostel batch. Tracking polls track_food_order.');
    await sleep(17500);
    caption(7, 'Demo complete.');
    await sleep(2500);
  } catch (e) {
    if (!(e instanceof Aborted)) {
      console.error(e);
      set({ caption: 'Demo stopped: the screen changed unexpectedly.' });
      await new Promise((r) => setTimeout(r, 2500));
    }
  } finally {
    set({ running: false, caption: '', cursor: { ...state.cursor, visible: false } });
  }
}

export function stopDemo() {
  aborted = true;
}
