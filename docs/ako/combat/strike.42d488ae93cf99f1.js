// All distances in metres. Local +X is left, +Z forward.
export const facing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export function offset(a, x, y, z) {
  const c = Math.cos(a.yaw),
    s = Math.sin(a.yaw);
  return { x: a.x + c * x + s * z, y: a.y + y, z: a.z - s * x + c * z };
}
const sq = (x) => x * x;
const clamp = (x, l, r) => Math.min(r, Math.max(l, x));
function distance2(shape, x, z) {
  if (shape.type === 'box')
    return sq(Math.max(0, Math.abs(x) - shape.width / 2)) + sq(z - clamp(z, 0, shape.depth));
  const d = Math.hypot(x, z);
  if (shape.type === 'v') {
    const half = shape.width / 2;
    const k = clamp((Math.abs(x) * half + z * shape.depth) / (half ** 2 + shape.depth ** 2), 0, 1);
    if (z >= 0 && z <= shape.depth && Math.abs(x) * shape.depth <= half * z) return 0;
    return Math.min(
      sq(Math.abs(x) - k * half) + sq(z - k * shape.depth),
      sq(Math.max(0, Math.abs(x) - half)) + sq(z - shape.depth)
    );
  }
  if (shape.type === 'circle') return sq(Math.max(0, d - shape.radius));
  if (shape.type !== 'fan' || shape.angle > 180) throw RangeError('Unknown strike');
  const theta = (shape.angle * Math.PI) / 360;
  if (Math.atan2(Math.abs(x), z) <= theta) return sq(Math.max(0, d - shape.radius));
  // Outside the arc, the nearest point is on the finite radial edge.
  const s = Math.sin(theta),
    c = Math.cos(theta),
    u = clamp(s * Math.abs(x) + c * z, 0, shape.radius);
  return sq(Math.abs(x) - s * u) + sq(z - c * u);
}
export function intersects(shape, body, from, to) {
  const c = Math.cos(body.yaw),
    s = Math.sin(body.yaw);
  const dy = Math.max(
    0,
    body.y - (to.y + to.h - to.r),
    to.y + to.r - body.y - (shape.height ?? body.h)
  );
  const max = to.r ** 2 - dy ** 2 + 1e-9;
  if (max < 0) return false;
  const at = (t) => {
    const x = from.x + (to.x - from.x) * t - body.x,
      z = from.z + (to.z - from.z) * t - body.z;
    return distance2(shape, x * c - z * s, x * s + z * c - (shape.forwardOffset ?? 0));
  };
  if (at(1) <= max) return true;
  if (from.x === to.x && from.z === to.z) return false;
  if (at(0) <= max) return true;
  // Squared distance to each convex footprint is convex along a segment.
  let l = 0,
    r = 1;
  for (let n = 0; n < 54; n++) {
    const a = (2 * l + r) / 3,
      b = (l + 2 * r) / 3;
    if (at(a) < at(b)) r = b;
    else l = a;
  }
  return at((l + r) / 2) <= max;
}
