import { forecastBody } from '/docs/ako/combat/attack-movement.dbeec76f0ec6dfaa.js';
import { offset, intersects } from '/docs/ako/combat/strike.42d488ae93cf99f1.js';
import { contact } from '/docs/ako/combat/space.7fe3fc6f829044f4.js';
const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
const mix = (a, b, t) => a + (b - a) * t;
const xyz = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t) });

// Distance to a convex solid is convex on any segment. Check endpoints too.
function closest(fn) {
  let l = 0,
    h = 1;
  for (let n = 0; n < 36; n++) {
    const a = (2 * l + h) / 3,
      b = (l + 2 * h) / 3;
    if (fn(a) < fn(b)) h = b;
    else l = a;
  }
  return Math.min(fn(0), fn(1), fn((l + h) / 2));
}
function swept(from, to, metric) {
  const threshold = to.r + 1e-8;
  if (metric(to) <= threshold) return true;
  if (from.x === to.x && from.z === to.z) return false;
  return closest((t) => metric(xyz(from, to, t))) <= threshold;
}

export function volumeAt({ body, spec, frame }) {
  const first = spec.contacts[0];
  if (first?.emission) {
    const [start, end] = first.emission;
    if (frame < start || frame >= end) return null;
    const { initialDepth, depth: full, radius: r, heightOffset } = first.shape;
    const depth = mix(initialDepth, full, clamp((frame - start) / (first.fullAt - start)));
    return {
      type: 'capsule',
      index: spec.contacts.findLastIndex((e) => e.at <= frame),
      center: offset(body, 0, heightOffset, 0),
      yaw: body.yaw,
      depth,
      radius: Math.min(r, depth / 2),
    };
  }
  if (spec.trajectory) {
    const { from, to, startAt, travelFrames } = spec.trajectory;
    if (frame < startAt || frame >= startAt + travelFrames) return null;
    const a = offset(body, ...from),
      b = offset(body, ...to);
    const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const axis = { x: (b.x - a.x) / length, y: (b.y - a.y) / length, z: (b.z - a.z) / length };
    const { radius, depth, centerOffset } = first.shape;
    const center = xyz(a, b, (frame - startAt) / travelFrames + centerOffset / length);
    return { type: 'cone', center, axis, radius, depth };
  }
  return null;
}

function coneDistance(form, p) {
  const { center, axis, depth, radius } = form;
  const dx = p.x - center.x,
    dy = p.y - center.y,
    dz = p.z - center.z;
  const f = dx * axis.x + dy * axis.y + dz * axis.z;
  const side = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - f * f));
  const z = f + depth / 2;
  if (z >= 0 && z <= depth && side <= radius * (1 - z / depth)) return 0;
  const u = clamp((depth * z + radius * (radius - side)) / (depth ** 2 + radius ** 2));
  return Math.min(
    Math.hypot(z, Math.max(0, side - radius)),
    Math.hypot(z - u * depth, side - radius * (1 - u))
  );
}

export function touches(run, shape, from, to) {
  const { body, volume } = run;
  const bottom = to.y + to.r,
    top = to.y + to.h - to.r;
  if (shape.type === 'capsule') {
    const { center, yaw, radius, depth } = volume;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return swept(from, to, (p) => {
      const x = p.x - center.x,
        z = p.z - center.z,
        ahead = clamp(x * s + z * c, radius, depth - radius);
      return (
        Math.hypot(x - s * ahead, z - c * ahead, center.y - clamp(center.y, bottom, top)) - radius
      );
    });
  }
  if (shape.type === 'cone') {
    return swept(from, to, (p) =>
      closest((u) => coneDistance(volume, { ...p, y: mix(bottom, top, u) }))
    );
  }
  if (shape.type === 'hemisphere') {
    return swept(from, to, (p) => {
      const d = Math.hypot(p.x - body.x, p.z - body.z);
      if (top < body.y) return Math.hypot(body.y - top, Math.max(0, d - shape.radius));
      return Math.max(0, Math.hypot(d, Math.max(0, bottom - body.y)) - shape.radius);
    });
  }
  if (shape.center === 'target') return !!run.anchor && intersects(shape, run.anchor, from, to);
  if (shape.type === 'target') return to.id === run.target?.id;
  if (shape.type === 'counter-range')
    return (
      to.id === run.target?.id &&
      intersects({ type: 'circle', radius: shape.reach, height: shape.maxY }, body, from, to)
    );
  return intersects(shape, body, from, to);
}

// Predict only the caster's planned step from the current field. The landing
// point locks on release. No future enemy coordinates or slide hits are read.
export function rockPath(run, field) {
  const {
    body,
    target,
    spec: { projectile: p, movement: m },
    frame,
  } = run;
  const release = forecastBody(run, p.launch, field);
  const start = offset({ ...release, y: 0 }, ...p.origin);
  const basis = forecastBody(run, m.advanceEnd, field);
  basis.y = 0;
  const reach = target
    ? clamp(
        (target.x - basis.x) * Math.sin(basis.yaw) +
          (target.z - basis.z) * Math.cos(basis.yaw) +
          0.72,
        ...p.reach
      )
    : p.reach[1];
  const end = offset(basis, p.side, p.origin[1], reach);
  return { start, end, yaw: basis.yaw };
}
export function rockAt(path, p, frame) {
  const angle =
    2 * Math.PI * clamp((frame - p.liftFrom) / (p.launch + p.flightFrames - p.liftFrom));
  const pos = xyz(path.start, path.end, (angle - Math.sin(angle)) / (2 * Math.PI));
  pos.y += (p.lift * (1 - Math.cos(angle))) / 2;
  return { ...pos, roll: angle };
}
export function rockContact(shot, shape, e) {
  if (shape.type === 'cube') {
    const half = shape.side / 2;
    const { point, yaw } = shot;
    return intersects(
      {
        type: 'box',
        width: shape.side,
        depth: shape.side,
        height: shape.side,
        forwardOffset: -half,
      },
      { ...point, y: point.y - half, yaw },
      e,
      e
    );
  }
  const sphere = { ...shot.point, r: shape.radius };
  return contact(sphere, sphere, e, e);
}

// The two central claw paths follow R3 mistScratch. The shared V is the
// contact area. Crossing both visual paths must not award a second hit.
export function clawPaths({ body, spec, frame }) {
  if (spec.movement.kind !== 'claw') return null;
  const hit = spec.contacts[0].at;
  if (frame < hit - 7 || frame >= hit + 8) return null;
  const u = clamp((frame - hit + 7) / 9);
  const side = 1.66 - 2.24 * u + 0.075 * Math.sin(Math.PI * u);
  const y = 3.1 - 2.74 * u * u * (3 - 2 * u);
  return [1, -1].map((sign) => offset(body, sign * side, y, 2 + 2.72 * u));
}
