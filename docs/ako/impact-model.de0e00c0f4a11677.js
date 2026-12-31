import { actionOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import { clamp, ease, mix, blinkShotFrame } from '/docs/ako/geometry.eb39cfdfd1283f05.js';

// CPU-side positions for the diagram. The scene adapter supplies its native
// vector type to this same model without making the diagram depend on WebGL.
class ImpactPoint {
  constructor(x = 0, y = 0, z = 0) {
    Object.assign(this, { x, y, z });
  }
  clone() {
    return new ImpactPoint(this.x, this.y, this.z);
  }
  setY(y) {
    this.y = y;
    return this;
  }
  addScaledVector(v, t) {
    this.x += v.x * t;
    this.y += v.y * t;
    this.z += v.z * t;
    return this;
  }
  add(v) {
    return this.addScaledVector(v, 1);
  }
  sub(v) {
    return this.addScaledVector(v, -1);
  }
  lerp(v, t) {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    this.z += (v.z - this.z) * t;
    return this;
  }
}

export function createImpactModel(point) {
  const slamContact = { side: 0.2, forward: 0.55 };
  // Use only the action portion. Lifting the sword after contact, and the change
  // of direction on the return to idle, never extend an existing trail.
  function meleeWindows(page, attack) {
    const a = attack.frame,
      ticks = attack.ticks;
    switch (actionOf(page)) {
      case 'melee.1':
        return [[a - 6, a, 3.8, 0.46, 6.4]];
      case 'melee.2':
        return [[a - 4, attack.cancel - 1, 4.5, 0.57, 9.4]];
      case 'melee.3':
        return [[a - 10, a, 4.5, 0.64, 9]];
      case 'melee.4':
        return [
          [ticks[0] - 7, ticks[0], 3.2, 0.32, 4.5],
          [ticks[1] - 3, ticks[1], 3.5, 0.36, 2.8],
        ];
      case 'melee.5':
        return ticks.map((t, i) => [
          t - (i === 2 ? 6 : 3),
          t,
          i === 2 ? 3.6 : 2.65,
          i === 2 ? 0.56 : 0.35,
          i === 2 ? 6.2 : 3.1,
        ]);
      default:
        return [];
    }
  }
  function whipHead(s) {
    const { actor, target, f, p } = s;
    const { reverse, progress } = whipPhase(f, p.attacks[0].ticks);
    const yaw = actor.yaw + (reverse ? -1 : 1) * 1.08 * (1 - 2 * progress);
    const r = p.attacks[0].radius;
    return point(
      actor.x + r * Math.sin(yaw),
      (target.y ?? 0) + target.h * 0.73,
      actor.z + r * Math.cos(yaw)
    );
  }
  function closingJets(form, contact, age) {
    if (!form?.caster) return [];
    return [
      [0, 0, 1.04],
      [-0.68, 0.41, 0.81],
      [0.66, 0.63, 0.97],
      [-0.18, 0.88, 0.78],
    ].flatMap(([side, depth, h], j) => {
      const phase = age - j * 0.16;
      if (phase < 0) return [];
      const base = j
        ? at({ ...form.caster, yaw: form.yaw }, form.width * 0.5 * side, 0.025, form.depth * depth)
        : contact.clone().setY(0.025);
      return [{ base, h, phase: clamp(phase / (1 - j * 0.16)), lean: side * 10 }];
    });
  }
  // 66f is a compact strike. Only the second tick fans out into the crown.
  // Both views use the same world-space bases, independent of the playback route.
  function bombSpray(event) {
    const { center, size, yaw, age } = event;
    const dt = age * impactStyle.geyser.duration - event.burstDelay;
    if (dt < 0)
      return [
        {
          point: center.clone().setY(0.035),
          width: size * 0.63,
          height: size * 0.47,
          phase: 0.19 + 0.135 * age * 10,
        },
      ];
    const radius = event.burstRadius;
    const jets = [
      {
        point: center.clone().setY(0.035),
        width: radius * 0.82,
        height: radius * 1.19,
        phase: 0.25 + dt * 0.126,
      },
    ];
    for (let i = 0; i < 8; i++) {
      const a = yaw + (i * Math.PI) / 4 + 0.085 * Math.cos(i * 7.6);
      const r = radius * (0.72 + 0.096 * Math.sin(i * 2.4)) * (0.92 + 0.08 * ease(dt / 2));
      const point = center.clone().setY(0.025);
      point.x += Math.sin(a) * r;
      point.z += Math.cos(a) * r;
      const k = 0.5 + 0.5 * Math.cos(i * 4.15);
      jets.push({
        point,
        width: radius * (0.39 + 0.16 * k),
        height: radius * (0.59 + 0.44 * k),
        phase: 0.16 + 0.12 * k + dt * 0.128,
      });
    }
    return jets;
  }
  function whipPhase(frame, [first, second]) {
    const reverse = frame >= second - 3;
    return {
      reverse,
      progress: ease(reverse ? (frame - second + 3) / 3 : (frame - first + 7) / 7),
    };
  }

  function whipReach(f) {
    return ease((f - 4) / 10) * (1 - ease((f - 31) / 11));
  }

  function at(actor, side, height, forward) {
    return point(
      actor.x + Math.cos(actor.yaw) * side + Math.sin(actor.yaw) * forward,
      actor.y + height,
      actor.z - Math.sin(actor.yaw) * side + Math.cos(actor.yaw) * forward
    );
  }
  const impactStyle = {
    splash: { duration: 8, color: '#b92e5c', rays: 9 },
    shards: { duration: 9, color: '#9b2857', rays: 10 },
    thorns: { duration: 6, color: '#925137', rays: 7 },
    geyser: { duration: 10, color: '#b12f59', rays: 13 },
    launch: { duration: 4, color: '#c12c59', rays: 5 },
    rings: { duration: 8, color: '#ad3264', rays: 3 },
    pressure: { duration: 8, color: '#b34065', rays: 10 },
    stone: { duration: 8, color: '#865167', rays: 9 },
    petals: { duration: 10, color: '#b12550', rays: 12 },
    pool: { color: '#843248', rays: 0 },
    mist: { color: '#a25779', rays: 0 },
  };

  const position = (center, y) => point(center.x, y, center.z);
  const direction = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

  function impactEvents({ p, f, actor, target, form, attack, counter }) {
    const events = [];
    const emit = (kind, center, size, yaw = actor.yaw) => events.push({ kind, center, size, yaw });
    const cut = p.cuts;
    if (p.move === 'stomp' && f === cut[2]) {
      emit('splash', position(target, (target.y ?? 0) + target.h), 1.62);
    }
    if (p.actionId === 'melee.1' && f === cut[2]) {
      emit('shards', at(form?.caster ?? actor, slamContact.side, 0.045, slamContact.forward), 1.65);
    }
    if (p.actionId === 'melee.3' && f === cut[2]) {
      emit('shards', at(actor, -0.4, 0.13, 1.45), 1.25);
    }
    if (p.actionId === 'melee.4' && p.attacks[0].ticks.includes(f)) {
      const { progress, reverse } = whipPhase(f, p.attacks[0].ticks);
      const sweep = (reverse ? -1 : 1) * mix(1.08, -1.08, progress);
      const tip = at(
        actor,
        Math.sin(sweep) * 4,
        (target.y ?? 0) + target.h * 0.73,
        Math.cos(sweep) * 4
      );
      emit('thorns', tip, 1.16, actor.yaw + sweep);
    }
    if (p.actionId === 'melee.5' && attack?.ticks?.includes(f)) {
      const finishing = f === cut[2];
      const center = at(actor, finishing ? 0.03 : -0.21, 0.08, finishing ? 1.24 : 0.78);
      emit(finishing ? 'geyser' : 'splash', center, finishing ? 2.4 : 0.74);
    }
    if (p.move === 'beam' && f === cut[2]) {
      emit('launch', at(actor, 0, 1.42, 0.62), 0.7);
    }
    if (form?.launch && f === attack.frame) {
      const launch = position(form.launch, form.altitude);
      const thrown = p.move === 'pitch';
      emit(thrown ? 'rings' : 'launch', launch, thrown ? 1.44 : 0.71, direction(launch, target));
    }
    if (p.move === 'bomb' && f === cut[2] && form) {
      emit('geyser', position(form.center, 0.1), form.radius * 0.86);
      const burst = events.at(-1);
      burst.burstRadius = form.radius;
      burst.burstDelay = p.attacks[0].ticks[1] - f;
    }
    if (p.actionId === 'enhanced.12' && f === cut[1]) {
      emit('splash', at(actor, 0, 0.08, 1.1), 1.78);
    }
    if (p.actionId === 'enhanced.12' && f === cut[3] && form) {
      const center = position(form.center, 0.04);
      emit('stone', center, 1.48, direction(actor, center));
    }
    if (p.actionId === 'enhanced.12' && form?.type === 'boulder' && f === p.attacks[1].ticks[1]) {
      const center = position(form.center, 0.04);
      emit('stone', center, form.radius * 1.6, direction(actor, center));
      emit('shards', position(form.center, 0.65), form.radius * 1.1, actor.yaw);
    }
    if (p.actionId === 'enhanced.34' && f === cut[1] && form?.type === 'drill') {
      const { center, axis, depth } = form;
      const tail = position(center, center.y).addScaledVector(
        point(axis.x, axis.y, axis.z),
        -depth * 0.42
      );
      emit('rings', tail, 1.72, direction(actor, center));
    }
    if (p.actionId === 'enhanced.5' && f === cut[1]) {
      emit('petals', at(actor, 0, 0.4, 0), 3.55);
    }
    if (p.move === 'outro' && f === cut[3]) {
      emit('petals', at(actor, 0, 0.6, 0.32), 1.9);
    }
    if (p.move === 'blinkSuccess' && f === p.attacks[0].frame) {
      emit('pressure', position(counter.focus, counter.focus.y), 1.7);
    }
    if (counter?.projectile && f === blinkShotFrame) {
      const { launch } = counter.projectile;
      emit('rings', position(launch, launch.y), 1.38, direction(launch, target));
    }
    return events;
  }

  function heldImpacts({ p, f, actor, mode }) {
    const { cuts } = p;
    const event = (kind, center, size, age) => ({ kind, center, size, age, yaw: actor.yaw });
    if (p.actionId === 'enhanced.12' && f < cuts[2]) {
      return [event('mist', at(actor, 0, 0.1, 0.04), 2.04, ease(f / 12) * 0.37 + 0.09)];
    }
    if (p.actionId === 'enhanced.34' && mode.n === 2 && f >= cuts[2] && f < 94) {
      return [
        event(
          'pool',
          at(actor, 0, 0.065, 0),
          mix(0.7, 4.55, ease((f - cuts[2]) / 24)),
          0.12 + 0.6 * ease((f - 83) / 11)
        ),
      ];
    }
    if (p.move === 'outro' && f >= cuts[3] && f < 100) {
      return [event('pool', at(actor, 0, 0.065, 0.36), 1.52, 0.36 + 0.63 * ease((f - 75) / 25))];
    }
    return [];
  }

  function impactMarks(event) {
    const { center, kind, size, yaw, age } = event;
    const { rays: count } = impactStyle[kind];
    const radius = size * mix(0.48, 1.03, ease(age));
    const local = (side, height, forward) => at({ ...center, yaw }, side, height, forward);
    const strength = (1 - age) * (1 - 0.36 * age);
    const loop = (fn) => Array.from({ length: 35 }, (_, i) => fn((i * Math.PI) / 17));
    if (kind === 'rings') {
      const rays = Array.from({ length: count }, (_, i) => {
        const progress = age * 0.86 + i * 0.24;
        const r = size * mix(0.25, 0.78, ease(progress));
        return loop((a) => local(Math.cos(a) * r, Math.sin(a) * r, progress * size));
      });
      return { center, kind, radius, strength, ring: [], rays };
    }
    if (kind === 'pool') {
      const ring = loop((a) => {
        const ripple = 1 + Math.sin(a * 5 + 0.3) * 0.13 + Math.cos(a * 8) * 0.06;
        return local(
          Math.cos(a) * ripple * (0.34 + size * 0.1),
          0,
          (1 + Math.sin(a)) * ripple * size * 0.5
        );
      });
      return { center, kind, radius, strength: strength * 0.72, ring, rays: [] };
    }
    if (kind === 'mist') {
      const outline = [
        [-1.3, 1.73],
        [-1.15, 2.33],
        [-0.77, 2.77],
        [-0.64, 2.45],
        [0, 2.34],
        [0.64, 2.45],
        [0.77, 2.77],
        [1.15, 2.33],
        [1.3, 1.73],
      ];
      const rays = [
        outline.map(([side, y]) => local(side, y, 0.25)),
        ...[-1, 1].map((sign) =>
          loop((a) =>
            local(
              sign * (1.04 + Math.cos(a) * 0.55),
              0.48 + 0.34 * Math.sin(a),
              0.18 + Math.sin(a) * 0.5
            )
          )
        ),
      ];
      return { center, kind, radius, strength: strength * 0.48, ring: [], rays };
    }
    const ring =
      kind === 'launch' ? [] : loop((a) => local(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    const rays = Array.from({ length: count }, (_, i) => {
      const a = (i * 2 * Math.PI) / count + 0.17;
      const reach = radius * (0.75 + (i % 3) * 0.24);
      const side = Math.cos(a) * reach,
        forward = Math.sin(a) * reach;
      const height = reach * (kind === 'geyser' ? 1.25 + (i % 4) * 0.29 : 0.22 + (i % 3) * 0.17);
      const tip = local(side, height, forward + (kind === 'launch' ? radius * 0.57 : 0));
      const base = local(side * (kind === 'geyser' ? 0.66 : 0.5), height * 0.24, forward * 0.48);
      if (kind === 'shards' || kind === 'petals' || kind === 'thorns') {
        const width = radius * (kind === 'petals' ? 0.11 : 0.061) * (1 - age * 0.48);
        const mid = base.clone().lerp(tip, 0.58);
        const dx = Math.cos(a + yaw + Math.PI / 2) * width,
          dz = Math.sin(a - yaw + Math.PI / 2) * width;
        return [
          base,
          mid.clone().add(point(dx, width * 0.42, dz)),
          tip,
          mid.clone().sub(point(dx, width * 0.42, dz)),
          base,
        ];
      }
      return [base, tip];
    });
    return { center, kind, radius, strength, ring, rays };
  }

  return {
    at,
    position,
    direction,
    slamContact,
    meleeWindows,
    whipHead,
    closingJets,
    bombSpray,
    whipPhase,
    whipReach,
    impactStyle,
    impactEvents,
    heldImpacts,
    impactMarks,
  };
}
export const {
  slamContact,
  meleeWindows,
  whipHead,
  closingJets,
  bombSpray,
  whipPhase,
  whipReach,
  impactStyle,
  impactEvents,
  heldImpacts,
  impactMarks,
} = createImpactModel((x, y, z) => new ImpactPoint(x, y, z));
