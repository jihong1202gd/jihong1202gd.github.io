import { clamp, ease, mix } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { actionOf, definitionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import { bloodFocus } from '/docs/ako/fx/blink-center.2fc4f88630cee168.js';
import { movementAt, waitPoint } from '/docs/ako/runtime/preview-travel.cf1020d35d499df9.js';
export { clamp, mix, ease };
const radians = (degrees) => (degrees * Math.PI) / 180;
const offset = (point, yaw, forward, side = 0) => ({
  x: point.x + Math.sin(yaw) * forward + Math.cos(yaw) * side,
  z: point.z + Math.cos(yaw) * forward - Math.sin(yaw) * side,
});
export const actorRadius = 0.36;
const origin = { x: 0, z: 0 };
// The accepted page 19 formation, in metres relative to A's start.
// +X is the actor's left when looking towards +Z.
const formation = [
  ['B', 2.16, 3.22],
  ['C', -2.0, 9.0],
  ['D', -2.0, 3.0],
  ['E', 2.0, 11.0],
  ['F', 1.56, 5.78],
  ['G', -0.95, 2.2],
];
// Unless an action says otherwise, the first opponent drifts past on the ground.
const drift = (f) => 0.34 - 0.82 * (1 - Math.exp(-f / 58));
const ground = () => 0;
export function enemiesAt(source, f) {
  const { page, field } = typeof source === 'number' ? { page: source } : source;
  if (field) return typeof field === 'function' ? field(f) : field;
  const action = actionOf(page);
  const { distance: z = 4.2, field: own = {} } = definitionOf(action);
  const { x = drift, y = ground, closing = ground, spread = 1, others = formation } = own;
  return [
    {
      id: 'A',
      x: x(f),
      z: z + closing(f),
      r: 0.5,
      h: 1.8,
      y: y(f),
    },
    ...others.map(([id, x, depth]) => ({
      id,
      x: id === 'E' && (traitsOf(action).branchesOnWait) ? x + 1.6 : x,
      z: z + depth * spread,
      r: id === 'F' ? 1.5 : 0.5,
      h: id === 'F' ? 3.7 : 1.8,
    })),
  ];
}
// The waiting preview uses the existing boss in the field. The path is an example
// attack; the acceptance window and rear offset come from the Blink specification.
const blinkWaitStart = 30;
const blinkWaitEnd = 72;
export const blinkWaitingPosition = waitPoint;
const blinkOwner = enemiesAt(14, 0).find((enemy) => enemy.id === 'F');
const blinkFacing = aimFrom(blinkOwner, blinkWaitingPosition(blinkWaitStart));
const blinkAttacker = { ...blinkOwner, yaw: blinkFacing };

function blinkRearAnchor(attacker) {
  return offset(attacker, attacker.yaw, -(attacker.r + 3));
}

export function blinkAttackPreview(route) {
  const attacker = blinkAttacker;
  const from = blinkWaitingPosition(blinkWaitStart);
  const to = blinkRearAnchor(attacker);
  const start = 32,
    end = 62,
    radius = 0.43,
    altitude = 1.18;
  const launch = offset(attacker, attacker.yaw, attacker.r + 0.35);
  const reach = Math.hypot(launch.x - from.x, launch.z - from.z) + 2.0;
  const destination = offset(launch, attacker.yaw, reach, route === 'across' ? 3.8 : 0);
  const projectileAt = (f) => {
    if (f < start || f > end) return null;
    const t = (f - start) / (end - start);
    return {
      radius,
      altitude,
      launch,
      center: { x: mix(launch.x, destination.x, t), z: mix(launch.z, destination.z, t) },
    };
  };
  let contact = null;
  for (let f = blinkWaitStart; f < blinkWaitEnd; f++) {
    const projectile = projectileAt(f);
    const defender = { ...blinkWaitingPosition(f), r: actorRadius, h: 1.8 };
    if (projectile && sphereTouches(defender, projectile)) {
      contact = f;
      break;
    }
  }
  return { attacker, from, to, start, contact, projectileAt };
}

export function modesFor(p) {
  if (p.replays) return p.replays;
  if (traitsOf(p.actionId).branchesOnWait) {
    const base = ['A', 'B'].map((label, branch) => ({
      id: 'branch' + label,
      title: p.sections[branch].title,
      end: p.end,
      n: 0,
      branch,
    }));
    if (!traitsOf(p.actionId).waitsForBlow) return base;
    const contact = p.blinkPreview?.contact;
    const event =
      contact == null
        ? {
          frame: blinkWaitEnd,
          kind: 'phase',
          label: '72f · 대기 만료',
          description: '공격이 닿지 않아 대기가 끝납니다.',
        }
        : {
          frame: contact,
          kind: 'phase',
          label: contact + 'f · 반격 성공',
          description: '대기 중 투사체가 아코와 충돌해 공격자 뒤로 이동합니다.',
        };
    const events = [...p.events, event];
    return [
      ...base.map((m) => ({ ...m, events })),
      ...base.map((m, i) => ({
        ...m,
        id: 'swap' + m.id,
        title: (i ? 'B' : 'A') + ' · 10f 교대',
        swap: 10,
        events,
      })),
    ];
  }
  if (traitsOf(p.actionId).isCutscene) return [{ id: 'normal', title: '컷씬 재생', end: p.end, n: 0 }];
  const [first, second] = p.attacks;
  if (traitsOf(p.actionId).leavesField)
    return [{ id: 'outro', title: '교대 후 발동', end: p.end, swap: 0, n: 1 }];
  if (!second)
    return [
      { id: 'normal', title: '기본 재생', end: p.end, n: 1 },
      { id: 'swap1', title: first.swap + 'f 이후 교대', end: p.end, swap: first.swap, n: 1 },
    ];
  const [soloEnd, performance] = p.solo;
  const from = p.segments.find((s) => s.performance)?.start ?? p.end;
  const attacks = { end: soloEnd + performance, n: 1, soloEnd, from, performance };
  const number = definitionOf(p.actionId).firstHit;
  return [
    { id: 'normal', title: '연계 재생', end: p.end, n: 2 },
    { id: 'solo', title: number + '타 후 복귀', ...attacks },
    { id: 'swap1', title: first.swap + 'f 이후 교대', swap: first.swap, ...attacks },
    { id: 'swap2', title: second.swap + 'f 이후 교대', swap: second.swap, end: p.end, n: 2 },
  ];
}
export function segmentsFor(p, mode) {
  if (mode.segments) return mode.segments;
  if (!mode.soloEnd) return p.segments;
  const first = p.attacks[0];
  return [
    { start: 0, length: first.frame },
    { start: first.frame, length: first.cancel - first.frame },
    { start: first.cancel, length: mode.soloEnd - first.cancel },
    ...(mode.performance
      ? [{ start: mode.soloEnd, length: mode.performance, performance: true }]
      : []),
  ];
}
function aimFrom(actor, target) {
  return Math.atan2(target.x - actor.x, target.z - actor.z);
}
function groupCenter(enemies) {
  let x = 0,
    z = 0;
  for (const enemy of enemies) {
    x += enemy.x;
    z += enemy.z;
  }
  return { x: x / enemies.length, z: z / enemies.length };
}
export const boulderFlightFrames = 12;
export const boulderLiftFrames = 10;
const boulderGroundCenter = 0.95;
function moveAt(p, mode, frame) {
  if (traitsOf(p.actionId).answersBlow)
    return blinkMotion(p, mode, frame);
  if (traitsOf(p.actionId).waitsForBlow) {
    const { contact, to, attacker } = p.blinkPreview ?? {};
    const success = contact != null && frame >= contact;
    const point = blinkWaitingPosition(frame, mode.branch);
    if (success) {
      const arrival = blinkWaitingPosition(contact, mode.branch),
        yaw = aimFrom(to, attacker);
      const pose = offset(to, yaw, point.z - arrival.z, point.x - arrival.x);
      return {
        ...pose,
        y: 0,
        yaw,
        stageYaw: yaw,
        torsoYaw: yaw + point.torsoYaw,
        ...(frame === contact ? { restricted: 'blink' } : {}),
      };
    }
    return { ...point, y: 0, yaw: aimFrom(point, enemiesAt(p, frame)[0]) };
  }
  const actor = movementAt(p, mode, frame, enemiesAt, groupCenter, actorRadius);
  if (actor) return actor;
  const anchor = p.anchor ?? origin;
  return { x: anchor.x, y: 0, z: anchor.z, yaw: aimFrom(anchor, enemiesAt(p, frame)[0]) };
}
// Match the release pose used by the back-view rig. Local x is handedness.
function rangedAction(p, mode, frame) {
  if (!definitionOf(p.actionId).wrist) return null;
  const first = p.attacks[0],
    following = mode.n === 2 && frame >= first.cancel;
  const attack = following ? p.attacks[1] : first,
    start = following ? first.cancel : 0;
  const end = (definitionOf(p.actionId).handRestsAlone && mode.soloEnd) || attack.cancel;
  return frame < end ? { attack, start, end, hand: following ? 'left' : 'right' } : null;
}
function boulderImpact(p, mode, attack) {
  const end = moveAt(p, mode, attack.frame);
  const target = enemiesAt(p, attack.frame)[0];
  const targetDistance =
    (target.x - end.x) * Math.sin(end.yaw) + (target.z - end.z) * Math.cos(end.yaw);
  const reach = p.anchor ? clamp(targetDistance + 0.72, 1.2, 5.1) : 5.1;
  // The impact point stays fixed in the individual demonstration.
  const landingBasis = end;
  const impact = offset(landingBasis, end.yaw, reach, -1.15);
  return { x: impact.x, y: boulderGroundCenter, z: impact.z, age: 1 };
}
function thrownBoulder(p, mode, attack, f) {
  const releaseAt = attack.frame - boulderFlightFrames;
  const liftAt = releaseAt - boulderLiftFrames;
  const caster = moveAt(p, mode, releaseAt);
  // The vine reaches this ground point while AKo retreats.
  const ground = offset(caster, caster.yaw, 1.34, 1.7);
  const impact = boulderImpact(p, mode, attack);
  const angle = 2 * Math.PI * clamp((f - liftAt) / (attack.frame - liftAt));
  const travel = (angle - Math.sin(angle)) / (2 * Math.PI);
  const lift = 1.68 * (1 - Math.cos(angle)) * 0.5;
  return {
    x: mix(ground.x, impact.x, travel),
    y: boulderGroundCenter + lift,
    z: mix(ground.z, impact.z, travel),
    destination: impact,
    age: ease((f - releaseAt) / boulderFlightFrames),
    lift,
    roll: angle,
    yaw: Math.atan2(impact.x - ground.x, impact.z - ground.z),
  };
}
function drillAt(caster, age) {
  const start = { ...offset(caster, caster.yaw, 0.88, 0.36), y: caster.y + 2.1 };
  const end = { ...offset(caster, caster.yaw, 6.08, -0.66), y: caster.y + 0.91 };
  const dx = end.x - start.x,
    dy = end.y - start.y,
    dz = end.z - start.z;
  const length = Math.hypot(dx, dy, dz);
  return {
    center: {
      x: mix(start.x, end.x, age),
      y: mix(start.y, end.y, age),
      z: mix(start.z, end.z, age),
    },
    axis: { x: dx / length, y: dy / length, z: dz / length },
  };
}
export function formAt(p, mode, attack, f) {
  const at = attack.frame,
    caster = moveAt(p, mode, at);
  const target = enemiesAt(p, at)[0],
    yaw = caster.yaw;
  const latest = (attack.ticks ?? [at]).findLast((tick) => tick <= f) ?? at;
  const depth = attack.depths ? attack.depths[attack.ticks.indexOf(latest)] : attack.depth;
  const t = f - at,
    pulse = f - latest;
  if (t < 0) return null;
  if (traitsOf(p.actionId).firesBeam) {
    const emitter = moveAt(p, mode, f);
    const age = clamp(t / (attack.cancel - at));
    const depth = mix(attack.width / 2, attack.depth, age);
    const radius = Math.min(attack.width / 2, depth / 2);
    return {
      ...attack,
      type: 'capsule',
      center: emitter,
      caster: emitter,
      yaw: emitter.yaw,
      latest: at,
      depth,
      radius,
      altitude: emitter.y + 1.42,
      age,
      active: f < p.cuts[3],
      alpha: mix(0.84, 0.28, ease((f - 33) / 8)),
    };
  }
  const active = mode.n > 1 && attack === p.attacks[0] ? f < p.attacks[1].frame : f < mode.end;
  if (!active) return null;
  const type = attack.type === 'boulder' && latest === at ? 'cube' : attack.type;
  // Envelopes show the stated dimensions; the fading trail is a presentation aid.
  const travelling = type === 'shot' || type === 'drill';
  const displayFrames = travelling ? Math.min(12, attack.cancel - at) : 8;
  const age = clamp(t / displayFrames);
  const fade = clamp(pulse / displayFrames);
  const alpha = pulse <= displayFrames ? mix(0.85, 0.19, fade) : 0;
  let center = attack.center === 'target' ? target : caster;
  if (attack.type === 'boulder') center = boulderImpact(p, mode, attack);
  if (traitsOf(p.actionId).answersBlow) center = target;
  let launch, altitude, hand, axis;
  if (traitsOf(p.actionId).lobsBomb) altitude = attack.radius;
  const action = travelling ? rangedAction(p, mode, at) : null;
  if (action) {
    hand = action.hand;
    const [side, height, forward] = definitionOf(p.actionId).wrist;
    launch = offset(caster, yaw, forward, hand === 'left' ? side : -side);
    const flightYaw = Math.atan2(target.x - launch.x, target.z - launch.z);
    const distance = Math.hypot(target.x - launch.x, target.z - launch.z) + 0.5;
    center = offset(launch, flightYaw, distance * age);
    altitude = mix(caster.y + height, (target.y ?? 0) + target.h * 0.74, age);
  } else if (type === 'drill') {
    ({ center, axis } = drillAt(caster, age));
  }
  const { boxAhead } = definitionOf(p.actionId);
  if (boxAhead && type === 'box') center = offset(caster, yaw, boxAhead);
  return {
    ...attack,
    type,
    center,
    yaw,
    caster,
    alpha,
    age,
    latest,
    launch,
    altitude,
    hand,
    axis,
    depth,
    active: alpha > 0,
  };
}
export function ringPoints(form) {
  const { width, depth, radius, yaw, center, type } = form;
  if (type === 'capsule') {
    const rear = offset(center, yaw, radius),
      front = offset(center, yaw, depth - radius);
    const arc = (origin, start) =>
      Array.from({ length: 17 }, (_, i) =>
        offset(origin, yaw + start + (i * Math.PI) / 16, radius)
      );
    return [...arc(front, -Math.PI / 2), ...arc(rear, Math.PI / 2)];
  }
  if (type === 'cube')
    return [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ].map(([forward, side]) => offset(center, yaw, forward, side));
  if (type === 'box')
    return [
      [0, -width / 2],
      [depth, -width / 2],
      [depth, width / 2],
      [0, width / 2],
    ].map(([forward, side]) => offset(center, yaw, forward, side));
  if (type === 'v')
    return [
      [0, 0],
      [depth, -width / 2],
      [depth, width / 2],
    ].map(([forward, side]) => offset(center, yaw, forward, side));
  if (type === 'fan') {
    return [
      center,
      ...Array.from({ length: 33 }, (_, i) =>
        offset(center, yaw + radians(form.angle) * (i / 32 - 0.5), radius)
      ),
    ];
  }
  if (type === 'target') return [];
  const rad = form.radius;
  if (type === 'drill') {
    // Project the apex and the exposed arc of the circular base.
    const { axis } = form;
    const horizontal = Math.hypot(axis.x, axis.z);
    const heading = Math.atan2(axis.x, axis.z);
    const tip = offset(center, heading, (depth * horizontal) / 2);
    const base = offset(center, heading, (-depth * horizontal) / 2);
    const minor = rad * Math.abs(axis.y);
    const tangent = Math.acos(clamp(minor / (depth * horizontal), 0, 1));
    return [
      tip,
      ...Array.from({ length: 25 }, (_, i) => {
        const a = mix(tangent, 2 * Math.PI - tangent, i / 24);
        return offset(base, heading, minor * Math.cos(a), rad * Math.sin(a));
      }),
    ];
  }
  return Array.from({ length: 48 }, (_, i) => offset(center, (i * 2 * Math.PI) / 48, rad));
}
export function touches(e, points) {
  let isInside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j],
      b = points[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const n = dx * dx + dz * dz;
    const along = n ? clamp(((e.x - a.x) * dx + (e.z - a.z) * dz) / n) : 0;
    if (Math.hypot(e.x - a.x - along * dx, e.z - a.z - along * dz) <= e.r) return true;
    if (a.z > e.z !== b.z > e.z && e.x < ((b.x - a.x) * (e.z - a.z)) / (b.z - a.z) + a.x)
      isInside = !isInside;
  }
  return isInside;
}
function sphereTouches(enemy, form) {
  const low = enemy.y ?? 0;
  const horizontal = Math.max(
    0,
    Math.hypot(enemy.x - form.center.x, enemy.z - form.center.z) - enemy.r
  );
  const vertical = Math.max(0, low - form.altitude, form.altitude - (low + enemy.h));
  return Math.hypot(horizontal, vertical) <= form.radius;
}

function capsuleTouches(enemy, form) {
  const dx = enemy.x - form.center.x,
    dz = enemy.z - form.center.z;
  const x = Math.sin(form.yaw),
    z = Math.cos(form.yaw);
  const ahead = clamp(dx * x + dz * z, form.radius, form.depth - form.radius);
  const horizontal = Math.max(0, Math.hypot(dx - ahead * x, dz - ahead * z) - enemy.r);
  const low = enemy.y ?? 0;
  const vertical = Math.max(0, low - form.altitude, form.altitude - (low + enemy.h));
  return Math.hypot(horizontal, vertical) <= form.radius;
}

export function drillEnvelope(form) {
  const rearExtension = 1.22,
    frontExtension = 0.12;
  const offset = (frontExtension - rearExtension) / 2;
  const { center, axis } = form;
  return {
    ...form,
    radius: form.radius + 0.68,
    depth: form.depth + rearExtension + frontExtension,
    center: {
      x: center.x + axis.x * offset,
      y: center.y + axis.y * offset,
      z: center.z + axis.z * offset,
    },
  };
}

export function drillSpiral(form, frame) {
  const { center, axis, radius, depth } = drillEnvelope(form);
  const horizontal = Math.hypot(axis.x, axis.z);
  const side = { x: axis.z / horizontal, y: 0, z: -axis.x / horizontal };
  const up = { x: axis.y * side.z, y: horizontal, z: -axis.y * side.x };
  return Array.from({ length: 2 }, (_, strand) =>
    Array.from({ length: 55 }, (_, i) => {
      const t = i / 54,
        along = (t - 0.5) * depth;
      const angle = t * Math.PI * 6 - frame * 0.74 + strand * Math.PI;
      const rim = radius * (1 - t);
      const point = (radial) => ({
        x: center.x + axis.x * along + radial * (side.x * Math.cos(angle) + up.x * Math.sin(angle)),
        y: center.y + axis.y * along + radial * up.y * Math.sin(angle),
        z: center.z + axis.z * along + radial * (side.z * Math.cos(angle) + up.z * Math.sin(angle)),
      });
      return [point(rim), point(rim * 0.75)];
    })
  );
}

export const blinkShotFrame = 63;
function blinkCounter(frame, mode, actor, target) {
  const y = target.y ?? 0;
  const focus = bloodFocus(target);
  const part =
    frame < 12
      ? 'catch'
      : frame < 18
        ? 'compress'
        : frame < 24
          ? 'rupture'
          : (mode.follow ?? 'return');
  const counter = { part, focus, hit: part === 'rupture' };
  if (part === 'melee' && frame >= 48 && frame < 58) {
    const swing = [
      [-1.1, 0.2, 0.61],
      [-0.32, 0.82, 1.15],
      [0.42, 1.65, 1.62],
      [1.21, 2.22, 2.48],
    ].map(([side, height, forward]) => ({
      ...offset(actor, actor.yaw, forward, side),
      y: actor.y + height,
    }));
    const active = frame >= 51 && frame < 57;
    return {
      ...counter,
      swing,
      active,
      hit: active && y <= swing.at(-1).y && y + target.h >= swing[0].y,
    };
  }
  if (part !== 'ranged' || frame < blinkShotFrame) return counter;
  const impact = blinkShotFrame + 12;
  const [side, height, forward] = definitionOf('ranged.34').wrist;
  const launch = { ...offset(actor, actor.yaw, forward, -side), y: actor.y + height };
  const chest = { ...focus, y: y + Math.min(1.4, target.h * 0.8) };
  const progress = clamp((frame - blinkShotFrame) / (impact - blinkShotFrame));
  const point = {
    x: mix(launch.x, chest.x, progress),
    y: mix(launch.y, chest.y, progress),
    z: mix(launch.z, chest.z, progress),
  };
  return {
    ...counter,
    hit: frame >= impact && frame < impact + 6,
    projectile: frame < impact + 2 ? { launch, point } : null,
  };
}

function bombAt(p, mode, frame) {
  if (!traitsOf(p.actionId).lobsBomb || frame >= p.attacks[0].frame) return null;
  const impact = p.attacks[0].frame;
  const release = impact - 10;
  const origin = moveAt(p, mode, Math.min(frame, release));
  const charge = ease(frame / 15);
  const windup = ease((frame - 15) / (release - 15));
  const flight = clamp((frame - release) / (impact - release));
  const held = offset(origin, origin.yaw, mix(0.35, -0.43, windup));
  const target = enemiesAt(p, impact)[0];
  const radius = 1.75 * mix(0.1, 1, charge);
  return {
    x: mix(held.x, target.x, flight),
    z: mix(held.z, target.z, flight),
    y: mix(origin.y + mix(1.8, 3.32, charge), (target.y ?? 0) + 1.75, flight ** 1.45),
    radius,
    flight,
    formed: frame >= 15,
  };
}
const beamFirstContact = new WeakMap();
function beamContacts(p, mode, attack) {
  if (!beamFirstContact.has(p)) {
    const frames = new Map();
    for (let tick = attack.frame; tick < p.cuts[3]; tick++) {
      const form = formAt(p, mode, attack, tick);
      for (const enemy of enemiesAt(p, tick)) {
        if (!frames.has(enemy.id) && capsuleTouches(enemy, form)) frames.set(enemy.id, tick);
      }
    }
    beamFirstContact.set(p, frames);
  }
  return beamFirstContact.get(p);
}

function contactDisplay(p, mode, f, attack, form, enemies, hits) {
  const beam = traitsOf(p.actionId).firesBeam;
  if (!beam && !traitsOf(p.actionId).throwsPair) return null;
  const current = new Set(),
    past = new Set();
  if (form?.active) {
    for (const enemy of enemies) {
      if (beam ? hits.has(enemy.id) : sphereTouches(enemy, form)) current.add(enemy.id);
    }
  }
  const first = beam && attack ? beamContacts(p, mode, attack) : null;
  const earlier = first ? [...first].filter(([, tick]) => tick <= f).map(([id]) => id) : hits;
  for (const id of earlier) {
    if (!current.has(id)) past.add(id);
  }
  return { current, past, first };
}

export function visibleHitEnemies(state) {
  if (state.contact) return state.contact.current;
  const active = state.counter ? state.counter.hit : state.form?.active;
  return active ? state.hits : new Set();
}

// The strip needs the same cut boundaries as the combat sampler, but not
// its collision checks, geometry, or poses for hundreds of future frames.
export function storyboardState(p, mode, f) {
  const phaseFrame =
    mode.soloEnd && mode.performance && f >= mode.soloEnd ? f - mode.soloEnd + mode.from : f;
  let cut = mode.branch ?? p.cuts.findLastIndex((start) => start <= phaseFrame);
  if (mode.soloEnd && (!mode.performance || f < mode.soloEnd)) {
    cut = Math.min(p.solo[2], cut);
  }
  const ranged = rangedAction(p, mode, f);
  if (traitsOf(p.actionId).pitches && ranged) cut = f < ranged.attack.frame ? 0 : 1;
  if (mode.cuts) cut = mode.cuts.findLastIndex((start) => start <= f);
  if (traitsOf(p.actionId).answersBlow && mode.follow && f >= 24) cut = mode.follow === 'melee' ? 4 : 5;
  return { phaseFrame, cut, ranged };
}

function opponentsAt(p, mode, f, actor = moveAt(p, mode, f)) {
  const list = blinkEnemies(p, mode) ?? enemiesAt(p, traitsOf(p.actionId).stopsTime ? 0 : f);
  return actor.guarded ? [actor.guarded, ...list.slice(1)] : list;
}
export function frameState(p, mode, f) {
  const actor = moveAt(p, mode, f),
    enemies = opponentsAt(p, mode, f, actor),
    target = enemies[0];
  const attack = p.attacks.slice(0, mode.n).findLast((a) => a.frame <= f);
  const form = attack ? formAt(p, mode, attack, f) : null;
  const counter =
    traitsOf(p.actionId).answersBlow
      ? blinkCounter(
        f,
        mode,
        mode.follow === 'ranged' && f > blinkShotFrame ? moveAt(p, mode, blinkShotFrame) : actor,
        target
      )
      : null;
  const hits = new Set();
  const travel = form?.type === 'shot' || form?.type === 'drill';
  if (traitsOf(p.actionId).firesBeam) {
    if (form?.active) {
      for (const e of enemies) {
        if (capsuleTouches(e, form)) hits.add(e.id);
      }
    }
  } else if (counter) {
    if (counter.hit) hits.add(target.id);
  } else if (form) {
    const count = travel
      ? Math.min(Math.floor(f) - attack.frame, Math.min(12, attack.cancel - attack.frame))
      : 0;
    for (let i = 0; i <= count; i++) {
      const at = travel ? attack.frame + i : form.latest;
      if (form.type === 'drill' && !(attack.ticks ?? [attack.frame]).includes(at)) continue;
      const slice = formAt(p, mode, attack, at),
        hitEnemies = opponentsAt(p, mode, at);
      const spherical = slice.type === 'shot' || traitsOf(p.actionId).lobsBomb;
      const points = spherical
        ? null
        : ringPoints(slice.type === 'drill' ? drillEnvelope(slice) : slice);
      for (const e of hitEnemies) {
        if (spherical ? sphereTouches(e, slice) : touches(e, points)) hits.add(e.id);
      }
    }
  }
  const contact = contactDisplay(p, mode, f, attack, form, enemies, hits);
  const heightMisses =
    traitsOf(p.actionId).lobsBomb && form?.active
      ? enemies.filter((enemy) => touches(enemy, ringPoints(form)) && !sphereTouches(enemy, form))
      : [];
  const swapped = mode.swap !== undefined && f >= mode.swap;
  const swapAge = swapped ? f - mode.swap : -1;
  const anchor = mode.swap === undefined ? actor : moveAt(p, mode, mode.swap);
  const [ahead, side] = definitionOf(p.actionId).partnerSpot ?? [-0.55, -1.45];
  const incoming = offset(anchor, anchor.yaw, ahead, side);
  incoming.yaw = Math.atan2(target.x - incoming.x, target.z - incoming.z);
  const { phaseFrame, cut, ranged } = storyboardState(p, mode, f);
  const bomb = bombAt(p, mode, f);
  const throwAttack = traitsOf(p.actionId).hurlsBoulder && mode.n === 2 ? p.attacks[1] : null;
  const boulder =
    throwAttack && f >= p.attacks[0].cancel && f < throwAttack.ticks[1]
      ? thrownBoulder(p, mode, throwAttack, f)
      : null;
  // Resolve in world space before cycleAt restores the original page metadata.
  // The art can anticipate a trajectory but cannot generate any contact itself.
  const impact =
    boulder?.destination ?? (throwAttack && attack === throwAttack ? form?.center : null);
  const drill = p.attacks[0]?.type === 'drill' ? p.attacks[0] : null;
  const drillProjection =
    drill && f >= drill.frame - 5 && f <= drill.cancel + 25
      ? f >= drill.frame && f < drill.cancel
        ? form
        : formAt(p, mode, drill, Math.max(drill.frame, Math.min(f, drill.cancel - 1)))
      : null;
  const preview = p.blinkPreview;
  const blink = preview
    ? {
      attacker: preview.attacker,
      from: preview.from,
      to: preview.to,
      contact: preview.contact,
      start: preview.start,
      success: preview.contact !== null && f >= preview.contact,
      projectile:
        preview.contact === null || f <= preview.contact ? preview.projectileAt(f) : null,
    }
    : null;
  const poseFrom =
    mode.n > 1 && f >= p.attacks[0].cancel && f < p.attacks[0].cancel + 6
      ? frameState(p, { ...mode, n: 1 }, p.attacks[0].cancel - 0.001)
      : null;
  const poseBlend = poseFrom ? ease((f - p.attacks[0].cancel) / 6) : 1;
  const outroAlpha =
    traitsOf(p.actionId).leavesField ? 1 - ease((f - p.cuts.at(-1)) / (p.end - p.cuts.at(-1))) : 1;
  return {
    f,
    actor,
    target,
    enemies,
    form,
    hits,
    contact,
    heightMisses,
    swapped,
    swapAge,
    incoming,
    cut,
    phaseFrame,
    done: f >= mode.end,
    mode,
    p,
    attack,
    ranged,
    bomb,
    boulder,
    impact,
    drillProjection,
    outroAlpha,
    blink,
    counter,
    poseFrom,
    poseBlend,
  };
}

function blinkEnemies(p, mode) {
  if (traitsOf(p.actionId).answersBlow) return p.field ?? [blinkAttacker];
  return null;
}
function blinkMotion(p, mode, f) {
  const target = blinkEnemies(p, mode)[0];
  const rear = blinkRearAnchor(target);
  const yaw = aimFrom(rear, target);
  const reply = { ...rear, y: 0, yaw };
  return mode.follow
    ? (movementAt(p, mode, f, enemiesAt, groupCenter, actorRadius, reply, target) ?? reply)
    : reply;
}
export { aimFrom, blinkRearAnchor, blinkWaitStart, blinkWaitEnd, sphereTouches };
