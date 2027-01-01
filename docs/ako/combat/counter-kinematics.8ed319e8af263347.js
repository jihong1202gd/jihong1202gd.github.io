import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
// All times are local to the follow-up, not to the blink that led into it.
// The field still limits this requested displacement against actual bodies.
export function counterAdvanceAt(action, localFrame) {
  if (!moveDoes(action?.id).rushes || !Number.isFinite(localFrame))
    throw new TypeError('Melee counter and local frame required');
  const { advanceStart, advanceEnd, advance } = action.movement;
  const u = Math.max(0, Math.min(1, (localFrame - advanceStart) / (advanceEnd - advanceStart)));
  return advance * u * u * (3 - 2 * u);
}

// Distance is measured in 3D from the collision origin to the target point
// locked at release. A swept contact may occur before the full trip finishes.
export function counterFlightFrames(action, distance) {
  if (!moveDoes(action?.id).fliesToTarget || !Number.isFinite(distance) || distance < 0)
    throw new TypeError('Ranged counter and non-negative distance required');
  const ticks = distance / action.contacts[0].shape.speed;
  const nearest = Math.round(ticks);
  // Keep a mathematically exact multiple on its tick, e.g. (7*.34)/.34.
  // The tolerance scales with the quotient, not with the input time window.
  const whole = Math.abs(ticks - nearest) <= 4 * Number.EPSILON * ticks;
  return Math.max(action.projectile.minFlightFrames, whole ? nearest : Math.ceil(ticks));
}
