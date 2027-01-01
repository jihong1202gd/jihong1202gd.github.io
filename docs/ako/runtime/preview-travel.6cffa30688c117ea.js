import { moveDoes, moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
import { definitionOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { reserveApproach, spacingRadius, shorten, attackSide } from '/docs/ako/runtime/spacing.d2b643892a3c9175.js';
// Time-addressable placement for a single page, a linked pair or a cycle.
// The cached rows are local to one world and can be read in any order.
import { actionByPage, actionById } from '/docs/ako/runtime/attack-book.1bb9b67636a31f1b.js';
import { beginPath, travelAt, entryAt } from '/docs/ako/runtime/route-travel.7b2240536d901281.js';
import {
  routeFor,
  targetInTake,
  matchHeading,
  headingOf,
  sceneBasis,
  onStage,
} from '/docs/ako/runtime/trajectory.b5a95eb391a3fc39.js';
const pages = new WeakMap();
const direction = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
const blank = { x: 0, z: 0 };
const idle = [0, 1].map((branch) => routeFor('blink', { branch }));
export function waitPoint(frame, branch = 0) {
  const row = idle[branch === 1 ? 1 : 0];
  const base = sceneBasis(blank, 0, row.from);
  return onStage(base, row.read(frame));
}
function preview(row, place, aim, field, r, freezeAim, exit) {
  const start = field(0)[0],
    minimum = spacingRadius(place, place.guarded ?? start, r);
  const path = beginPath(row, place, aim, start, place.travel),
    bank = [];
  if (exit) path.exit = exit;
  // Keep the chain's entry plane and the current strike's own approach.
  const localSide = path.line.linked && start ? attackSide(place, start, aim) : null;
  const yaw = (pose, f) => {
    const q = pose.guarded ?? field(freezeAim != null ? Math.min(f, freezeAim) : f)[0];
    pose.yaw = freezeAim === -1 ? aim : direction(pose, q);
    pose.family = row.family;
    return pose;
  };
  function step(n, prev) {
    const enemies = field(n),
      a = enemies[0];
    if (n === 0) prev = place;
    const reserved = reserveApproach(prev, a, minimum);
    const target = reserved ?? a,
      blockers = reserved ? [reserved, ...enemies.slice(1)] : enemies;
    let pose = travelAt(path, n, prev, Math.max(0, Math.ceil(n) - 1), target, blockers, r);
    if (n > 0 && localSide) {
      const { home, initial } = path.line;
      const cut = row.read(n).cut;
      const hidden = cut && ['melee', 'ranged', 'enhanced'].includes(row.family);
      const reachedHome =
        row.family === 'melee' &&
        row.returnAt === n &&
        cut &&
        Math.hypot(pose.x - home.x, pose.z - home.z) < 1e-7;
      // Only a completed return can ignore the current strike's approach.
      const sides = reachedHome ? [path.side] : [path.side, localSide];
      for (const side of sides) {
        pose = shorten(prev, pose, r, side, target, blockers, undefined, {
          minimum: initial,
          hiddenReturn: hidden,
          motion: !!target,
        });
      }
      if (pose.restricted) {
        // A tangent recovered on the second plane must still satisfy the
        // first. Trim the final segment without generating a new tangent.
        for (const side of sides) {
          const q = shorten(prev, pose, r, side, target, blockers, undefined, {
            minimum: initial,
            hiddenReturn: hidden,
          });
          pose.x = q.x;
          pose.z = q.z;
        }
        if (!pose.travel.limited) pose.travel = { ...pose.travel, limited: true };
      }
    }
    // Adjacent segments share a tick. Preserve its contact and dissolve
    // cues, just as the sampled position and the model pose are preserved.
    if (n === 0 && path.line.linked) {
      if (place.restricted) pose.restricted = place.restricted;
      if (place.cutArrival) pose.cutArrival = true;
    }
    if (reserved) pose.guarded = reserved;
    return yaw(pose, n);
  }
  return (time) => {
    const f = Math.max(0, time);
    while (bank.length <= Math.floor(f)) bank.push(step(bank.length, bank.at(-1)));
    return { ...(Number.isInteger(f) ? bank[f] : step(f, bank[Math.floor(f)])) };
  };
}
function stageStart(row, p, field, group) {
  const start = field(0),
    primary = start[0];
  const aim = targetInTake(row);
  const anchor = p.anchor;
  if (!anchor && aim) {
    // Place the independent demonstration at the author's actual starting
    // offset. A has a larger collision cylinder than the reference dummy.
    const extra = row.family === 'melee' ? Math.max(0, primary.r - 0.3) : 0;
    const basis = { x: 0, z: primary.z - aim.z - extra, yaw: 0 };
    return { point: onStage(basis, row.from), yaw: basis.yaw };
  }
  const point = anchor ?? blank;
  if (traitsOf(p.actionId).keepsHeading) return { point, yaw: headingOf(point) };
  if (anchor?.family === row.family) return { point, yaw: headingOf(point) };
  const target = p.aimAtGroup ? group(start) : primary;
  return { point, yaw: matchHeading(row, direction(point, target)) };
}
function startScene(p, mode, field, group, r, reply) {
  if (reply) {
    if (!mode.follow || !actionById('counter.' + mode.follow)) return;
    const row = routeFor('counter.' + mode.follow);
    const cancel = p.attacks[0].cancel;
    const path = preview(row, reply, matchHeading(row, reply.yaw), (f) => field(cancel + f), r);
    return (f) => (f < cancel ? { ...reply } : path(f - cancel));
  }
  const first = actionByPage(p.page);
  if (!first) return;
  const pair = first.linked && first.family !== 'melee' && mode.n === 2;
  const row = routeFor(first.id, { stance: mode.initialStance, linked: pair });
  if (moveDoes(first.id).landsOnTarget) {
    const at = field(p.attacks[0].frame),
      target = at[0];
    const yaw = direction(target, group(at));
    const base = sceneBasis(target, yaw, targetInTake(row));
    const path = { row, base };
    return (f) => ({ ...entryAt(path, f, (target.y ?? 0) + target.h), yaw, family: row.family });
  }
  const { point, yaw } = stageStart(row, p, field, group);
  // The outro changes recording stages on 5F. Keep the hand-off point
  // and the authored rotation, including in either branch of the cycle.
  if (traitsOf(p.actionId).leavesField) {
    const { x, z } = point;
    return (f) => ({
      x,
      y: 0,
      z,
      yaw,
      stageYaw: yaw,
      torsoYaw: yaw + row.read(f).heading,
      family: row.family,
      restricted: 'handoff',
    });
  }
  const freeze = definitionOf(p.actionId).turnsUntil?.(p);
  const head = preview(row, point, yaw, field, r, freeze);
  if (!pair) return head;
  const split = first.cancel,
    second = routeFor(first.next);
  // On the ranged 3–4 page, a cycle ending on 4 has exactly mode.end
  // ticks left. Only a cycle continuing to 5 has a longer field timeline.
  const { runsInto } = moveOf(second.id);
  const join =
    runsInto && p.fieldThrough > mode.end
      ? { at: actionById(second.id).cancel, point: routeFor(runsInto).from }
      : undefined;
  let tail;
  return (f) => {
    if (f < split) return head(f);
    tail ??= preview(
      second,
      head(split),
      yaw,
      (n) => field(split + n),
      r,
      second.family === 'enhanced' && second.hit === 4 ? 0 : undefined,
      join
    );
    return tail(f - split);
  };
}
export function movementAt(p, mode, frame, enemiesAt, group, r, reply, blinkEnemy) {
  let cache = pages.get(p);
  if (!cache) {
    cache = new Map();
    pages.set(p, cache);
  }
  const key = [mode.n, mode.initialStance, mode.follow, reply ? mode.id : ''].join('/');
  if (!cache.has(key)) {
    const field = blinkEnemy
      ? () => [blinkEnemy]
      : (f) => enemiesAt(p, traitsOf(p.actionId).stopsTime ? 0 : f);
    cache.set(key, startScene(p, mode, field, group, r, reply));
  }
  return cache.get(key)?.(frame);
}
