import { actionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import { bodyFrameFor } from '/docs/ako/body-motion-map.3b46e30fbd596d31.js';

// FrameSource owns the itinerary. A take changes only at a step, the
// end of a prelude, or the counter's follow-up. The outgoing pose of a
// blend belongs to the preceding interval, already included here. In a
// full rotation even the outgoing pose uses the continuous cycle clock.
const plans = new WeakMap();
export function planForRoute(page, route) {
  if (!Number.isInteger(page) || route?.p?.page !== page || !route.key)
    throw RangeError('Unexpected motion route for ' + page);
  if (plans.has(route)) return plans.get(route);
  const { key, first, last, mode } = route;
  const ticks = new Set([first, 0]);
  if (traitsOf(actionOf(page)).playsCycle && !mode.list?.length) throw RangeError('Empty cycle ' + key);
  for (const step of mode.list ?? []) ticks.add(step.start);
  if (mode.follow) ticks.add(route.p.attacks[0].cancel);
  ticks.add(last);

  const slots = new Set(),
    effectPages = new Set();
  let swap = false;
  for (const tick of ticks) {
    if (!Number.isInteger(tick) || tick < first || tick > last)
      throw RangeError('Bad transition ' + key);
    const state = route.read(tick),
      pose = bodyFrameFor(state);
    if (!pose || !Number.isInteger(pose.clip) || !Number.isFinite(pose.frame))
      throw RangeError('Missing body motion ' + key + ' at ' + tick);
    slots.add(pose.clip);
    effectPages.add(state.p.page);
    if (state.mode.swap !== undefined || state.swapped) swap = true;
  }
  const plan = Object.freeze({
    page,
    key,
    route,
    first,
    last,
    follow: mode.follow ?? null,
    hits: mode.n,
    swap,
    slots: Object.freeze([...slots]),
    effectPages: Object.freeze([...effectPages]),
  });
  plans.set(route, plan);
  return plan;
}
