const EPS = 1e-9;
const clamp = (v, l, r) => Math.min(r, Math.max(l, v));
const length = (x, z) => Math.hypot(x, z);

// Sweep in relative space so fast, crossing actors cannot tunnel between ticks.
export function sweep(a, b, c, d, r) {
  const x = a.x - c.x,
    z = a.z - c.z,
    u = b.x - d.x - x,
    v = b.z - d.z - z;
  const A = u * u + v * v,
    B = x * u + z * v,
    C = x * x + z * z - r * r;
  if (A < EPS) return C <= EPS ? [0, 1] : null;
  const disc = B * B - A * C;
  if (disc < -EPS) return null;
  const q = Math.sqrt(Math.max(0, disc));
  const entry = Math.max(0, (-B - q) / A),
    leave = Math.min(1, (-B + q) / A);
  return entry <= leave + EPS ? [entry, leave] : null;
}

// Capsule against a swept spherical hit. y is the foot of an upright body.
export function contact(a, b, from, to) {
  const lo = to.r,
    hi = Math.max(lo, to.h - to.r),
    reach = b.r + to.r;
  const start = a.y - from.y,
    dy = b.y - to.y - start;
  const times = [0, 1];
  if (dy)
    for (const y of [lo, hi]) {
      const t = (y - start) / dy;
      if (t > 0 && t < 1) times.push(t);
    }
  times.sort((x, y) => x - y);
  const x = a.x - from.x,
    z = a.z - from.z,
    u = b.x - to.x - x,
    v = b.z - to.z - z;
  for (let i = 1; i < times.length; i++) {
    const l = times[i - 1],
      h = times[i],
      mid = start + (dy * (l + h)) / 2;
    const inside = mid >= lo && mid <= hi;
    const y = inside ? 0 : start - clamp(mid, lo, hi),
      w = inside ? 0 : dy;
    const t = clamp(-(x * u + z * v + y * w) / (u * u + v * v + w * w || 1), l, h);
    if (Math.hypot(x + u * t, z + v * t, y + w * t) <= reach + EPS) return true;
  }
  return false;
}

// Jumping actors reserve their floor footprint for landing. Only horizontal
// movement uses this interval. Shot contacts still use the true capsule height.
export function shareHeight(a, b) {
  return Math.min(a.floorY ?? a.y, a.y) < b.y + b.h && Math.min(b.floorY ?? b.y, b.y) < a.y + a.h;
}

// Project a blocked segment onto the nearest tangent. Do not push through enemies.
export function advanceBody(actor, dx, dz, others, bounds) {
  const r = actor.r;
  for (let pass = 0; pass < 3 && length(dx, dz) > EPS; pass++) {
    const end = {
      x: clamp(actor.x + dx, bounds.left + r, bounds.right - r),
      z: clamp(actor.z + dz, bounds.near + r, bounds.far - r),
    };
    dx = end.x - actor.x;
    dz = end.z - actor.z;
    let limit = 1,
      obstacle = null;
    for (const other of others) {
      if (other === actor || !shareHeight(actor, other)) continue;
      const x = actor.x - other.x,
        z = actor.z - other.z;
      if (dx * x + dz * z >= -EPS) continue;
      const span = sweep(actor, end, other, other, r + other.r);
      if (span && span[0] < limit) {
        limit = span[0];
        obstacle = other;
      }
    }
    actor.x += dx * limit;
    actor.z += dz * limit;
    if (!obstacle) break;
    const x = actor.x - obstacle.x,
      z = actor.z - obstacle.z;
    const k = (dx * x + dz * z) / (x * x + z * z || 1);
    dx = (dx - k * x) * (1 - limit);
    dz = (dz - k * z) * (1 - limit);
  }
}

export function makeBody(id, values = {}) {
  const body = { x: 0, y: 0, z: 0, r: 0.36, h: 1.8, ...values, id };
  if (
    !id ||
    ![body.x, body.y, body.z, body.r, body.h].every(Number.isFinite) ||
    body.r <= 0 ||
    body.h < 2 * body.r
  )
    throw new TypeError('Invalid body: ' + id);
  return body;
}
