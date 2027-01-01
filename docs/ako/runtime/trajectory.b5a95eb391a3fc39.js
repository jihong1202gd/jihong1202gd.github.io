import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
// The trajectory comes straight from the delivered model-space animation channel.
// The two actors sharing this module (dossier and free combat) never estimate
// a distance from a cancel frame, a hit shape, or the camera's follow path.
import { bind, takes } from '/docs/ako/runtime/take-data.5ae78d0172a27124.js';
import { motionId } from '/docs/ako/runtime/motion-plan.e5311462717fba23.js';
import { actionById, actionByPage } from '/docs/ako/runtime/attack-book.1bb9b67636a31f1b.js';
import { blinkPose } from '/docs/ako/runtime/idle-clock.d24b6aede44ac843.js';
const curves = new Map();
function bytes(text) {
  const binary = atob(text),
    data = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
  return data.buffer;
}
function track(name) {
  if (curves.has(name)) return curves.get(name);
  const source = takes[name];
  if (!source) return;
  const [step, channel, diagram, cuts] = source;
  const local = new Float32Array(bytes(channel)),
    aux = new Int16Array(bytes(diagram));
  const count = local.length / 3,
    points = new Array(count);
  if (aux.length !== 2 * count) throw Error('Motion data length: ' + name);
  for (let i = 0; i < count; i++) {
    const dx = local[i * 3],
      dy = local[i * 3 + 1],
      dz = local[i * 3 + 2];
    points[i] = Object.freeze({
      x: bind[0] * dx + bind[8] * dz + bind[12],
      y: bind[5] * dy + bind[13],
      z: bind[2] * dx + bind[10] * dz + bind[14],
      floor: (aux[i * 2] & 65535) / 1e4,
      heading: aux[i * 2 + 1] / 2048,
      cut: cuts.includes(i / step) || (name === 'v68-enhanced' && i === 128 * step),
    });
  }
  const last = points.at(-1);
  const homeKey = points.findIndex((p) => p.cut && p.x === last.x && p.z === last.z);
  const result = {
    points,
    step,
    end: (count - 1) / step,
    homeKey: homeKey < 0 ? null : homeKey / step,
  };
  curves.set(name, result);
  return result;
}
const mix = (a, b, f) => a + (b - a) * f;
export function atTake(name, time) {
  const path = track(name);
  if (!path) return;
  const { step, points, end } = path;
  const tick = Math.max(0, Math.min(end, time)) * step,
    i = Math.floor(tick),
    a = points[i],
    w = tick - i;
  if (w === 0) return a;
  const b = points[i + 1];
  return {
    x: mix(a.x, b.x, w),
    y: mix(a.y, b.y, w),
    z: mix(a.z, b.z, w),
    floor: mix(a.floor, b.floor, w),
    heading: mix(a.heading, b.heading, w),
    cut: false,
  };
}
export function positionKey(key) {
  if (!key || key.clip == null) return;
  const name = motionId(key.clip),
    f = key.seconds * 60;
  if (!takes[name] || f > track(name).end + 1e-6) return;
  return atTake(name, f);
}
// Start means the point from which *this* input began. It is not necessarily
// zero in a joined clip. Standalone release tails have no new displacement.
export function routeFor(id, { stance = 'melee', linked = false, branch = 0 } = {}) {
  if (moveDoes(id).waits) {
    const base = blinkPose(0, branch);
    return makeRoute(id, 'blink-entry', base.frame, 72, 'blink');
  }
  const row = actionById(id);
  if (!row) return;
  const first = actionByPage(row.page);
  const paired = first !== row && first.next === row.id;
  const name =
    row.reverse && stance === 'ranged'
      ? row.reverse
      : row.linked && linked
        ? row.linked
        : row.primary;
  const start = row.sequence?.at ?? (paired ? first.cancel : 0);
  const end = row.sequence?.active ?? row.end;
  return makeRoute(row.id, name, start, end, row.family);
}
function makeRoute(id, name, start, length, family) {
  const data = track(name);
  if (!data) throw Error('Missing source channel for ' + id);
  const end = Math.min(data.end, start + length);
  const from = atTake(name, start);
  return {
    id,
    name,
    start,
    end,
    family,
    from,
    hit: actionById(id)?.hit,
    returnAt: data.homeKey == null ? null : data.homeKey - start,
    read(frame) {
      return atTake(name, Math.max(start, Math.min(end, start + frame)));
    },
  };
}
export function shift(local, yaw) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  return { x: local.x * c + local.z * s, z: local.z * c - local.x * s };
}
export function sceneBasis(origin, yaw, from) {
  const d = shift(from, yaw);
  return { x: origin.x - d.x, z: origin.z - d.z, yaw };
}
export function onStage(base, at) {
  const d = shift(at, base.yaw);
  return {
    x: base.x + d.x,
    z: base.z + d.z,
    y: at.floor,
    stageYaw: base.yaw,
    torsoYaw: base.yaw + at.heading,
  };
}
export function targetInTake(row) {
  // Coordinates of the authoring dummy. These are placement anchors only.
  if (row.family === 'melee') return { x: 0.05, z: 2.3501928383549067 };
  if (row.family === 'ranged' || row.family === 'enhanced') return { x: 0, z: 5 };
  if (moveDoes(row.id).landsOnTarget) return { x: 0, z: 1.4 };
}
export function matchHeading(row, yaw) {
  const aim = targetInTake(row);
  return !aim || moveDoes(row.id).landsOnTarget
    ? yaw
    : yaw - Math.atan2(aim.x - row.from.x, aim.z - row.from.z);
}
export const headingOf = (a) => a.stageYaw ?? a.yaw ?? 0;
export function liftForHead(f, top) {
  if (f < 5 || f >= 69) return 0;
  const u = Math.max(0, Math.min(1, (f - 54) / 15));
  return (top - 1.82) * (1 - u * u * (3 - 2 * u));
}
