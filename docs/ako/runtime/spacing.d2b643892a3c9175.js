// Contact limits are evaluated in the arena, never in the imported clip.
// The front half-plane is fixed on entry. Looking at a target a second time
// must not turn a diagonal overshoot into a valid "frontal" attack.
export const padding = 0.15;
const epsilon = 1e-9;
const gap = (r, e) => r + e.r + padding;
const open = { left: -Infinity, right: Infinity, near: -Infinity, far: Infinity };
export function attackSide(actor, target, heading) {
  const dx = (target?.x ?? actor.x) - actor.x,
    dz = (target?.z ?? actor.z) - actor.z;
  const d = Math.hypot(dx, dz);
  return d > epsilon ? { x: dx / d, z: dz / d } : { x: Math.sin(heading), z: Math.cos(heading) };
}
// Use a stable first ray-circle intersection even for the last micrometres
// of a settle. A general collision sweep treats such steps as stationary.
function entry(start, dx, dz, e, reach) {
  const x = e.x - start.x,
    z = e.z - start.z,
    step = x * dx + z * dz;
  if (step <= 1e-14) return 1;
  const c = x * x + z * z - reach * reach;
  if (c <= 0) return 0;
  const disc = step * step - (dx * dx + dz * dz) * c;
  return disc < 0 ? 1 : c / (step + Math.sqrt(disc));
}
export function shorten(start, goal, r, side, target, enemies, bounds = open, options = {}) {
  const first = trim(start, goal, r, side, target, enemies, bounds, options);
  if (!options.motion || !side || !first.restricted) return first;
  // A legal side step is not lost when a forward step meets the enemy.
  // Test components of the original segment, never add a push or slide.
  const mx = goal.x - start.x,
    mz = goal.z - start.z;
  const longitudinal = mx * side.x + mz * side.z;
  const lateral = mx * side.z - mz * side.x;
  if (Math.abs(mx) + Math.abs(mz) < epsilon) return first;
  const dx = first.x - start.x,
    dz = first.z - start.z;
  const part = (dx * mx + dz * mz) / (mx * mx + mz * mz);
  if (part >= 1 - epsilon) return first;
  const attempt = (a, b) =>
    trim(
      start,
      {
        ...goal,
        x: start.x + longitudinal * a * side.x + lateral * b * side.z,
        z: start.z + longitudinal * a * side.z - lateral * b * side.x,
      },
      r,
      side,
      target,
      enemies,
      bounds,
      options
    );
  let best = first,
    error = (goal.x - first.x) ** 2 + (goal.z - first.z) ** 2;
  const choices = [
    [part, 1],
    [1, part],
    [0, 1],
    [1, 0],
  ];
  if (target && longitudinal > epsilon && options.hiddenReturn) {
    const available = (target.x - start.x) * side.x + (target.z - start.z) * side.z - r - padding;
    choices.push([Math.max(0, Math.min(1, available / longitudinal)), 1]);
  }
  for (const [a, b] of choices) {
    const q = attempt(a, b),
      e = (q.x - goal.x) ** 2 + (q.z - goal.z) ** 2;
    if (e < error - 1e-14) {
      best = q;
      error = e;
    }
  }
  // Resolve only the incoming normal of a capsule contact. The tangent
  // comes from the authored motion and is itself swept for every obstacle.
  if (first.restricted === 'capsule' && !options.hiddenReturn)
    for (const e of enemies) {
      const x = e.x - first.x,
        z = e.z - first.z,
        d = x * x + z * z;
      if (d < epsilon || d > (gap(r, e) + epsilon) ** 2) continue;
      const inward = ((goal.x - first.x) * x + (goal.z - first.z) * z) / d;
      if (inward <= epsilon) continue;
      const tx = goal.x - x * inward - first.x,
        tz = goal.z - z * inward - first.z;
      const tangent = tx * side.z - tz * side.x,
        remaining = lateral - (dx * side.z - dz * side.x);
      if (tangent * remaining <= 0) continue;
      const u = Math.min(1, remaining / tangent);
      const q = trim(
        start,
        { ...goal, x: first.x + tx * u, z: first.z + tz * u },
        r,
        side,
        target,
        enemies,
        bounds,
        options
      );
      const dist = (q.x - goal.x) ** 2 + (q.z - goal.z) ** 2;
      if (dist < error - 1e-14) {
        best = q;
        error = dist;
      }
    }
  return { ...best, restricted: first.restricted };
}
function trim(start, goal, r, side, target, enemies, bounds = open, options = {}) {
  const { minimum, hiddenReturn } = options;
  const margin = (e) =>
    e === target && minimum != null ? Math.min(gap(r, e), minimum) : gap(r, e);
  const dx = goal.x - start.x,
    dz = goal.z - start.z;
  if (Math.abs(dx) + Math.abs(dz) < epsilon) return goal;
  let limit = 1,
    reason = '';
  const clamp = (u, what) => {
    if (u < limit) {
      limit = Math.max(0, u);
      reason = what;
    }
  };
  if (target && side) {
    const ahead = (target.x - start.x) * side.x + (target.z - start.z) * side.z;
    const step = dx * side.x + dz * side.z;
    // The surface gap is radial. A diagonal still stays on the entering
    // side even when the path would miss the circular obstacle entirely.
    if (step > epsilon) clamp((ahead - (r + padding)) / step, 'front');
  }
  if (dx > epsilon) clamp((bounds.right - r - start.x) / dx, 'wall');
  else if (dx < -epsilon) clamp((bounds.left + r - start.x) / dx, 'wall');
  if (dz > epsilon) clamp((bounds.far - r - start.z) / dz, 'wall');
  else if (dz < -epsilon) clamp((bounds.near + r - start.z) / dz, 'wall');
  // A hidden return is a destination check. It never visits hypothetical
  // points on the chord between its two endpoints. Keep the front and bounds.
  if (
    hiddenReturn &&
    limit >= 1 - epsilon &&
    enemies.every(
      (e) => e === start || Math.hypot(e.x - goal.x, e.z - goal.z) >= margin(e) - epsilon
    )
  )
    return goal;
  for (const e of enemies) if (e !== start) clamp(entry(start, dx, dz, e, margin(e)), 'capsule');
  if (limit === 1) return goal;
  // Consume just this step. Blocked travel cannot be repaid on a later tick.
  return { ...goal, x: start.x + dx * limit, z: start.z + dz * limit, restricted: reason };
}

// Reserve the resting distance *on the incoming opponent*. A stationary
// attacker is never nudged backwards by a target walking towards it.
export function reserveApproach(p, e, minimum) {
  if (!p || !e || minimum == null) return;
  const x = e.x - p.x,
    z = e.z - p.z,
    d = Math.hypot(x, z);
  if (d >= minimum - epsilon || d <= epsilon) return;
  const k = minimum / d;
  return { ...e, x: p.x + x * k, z: p.z + z * k };
}
export function spacingRadius(p, e, r) {
  return e ? Math.min(gap(r, e), Math.hypot(e.x - p.x, e.z - p.z)) : undefined;
}

// An enemy approaching diagonally must not cross the active attacker's
// original facing plane in its own update, after the attacker's turn.
export function enemyStep(actor, enemy, startX, startZ) {
  const line = actor.travel;
  if (!line || line.target !== enemy.id) return;
  const side = line.side;
  const from = (startX - actor.x) * side.x + (startZ - actor.z) * side.z;
  const to = (enemy.x - actor.x) * side.x + (enemy.z - actor.z) * side.z;
  const limit = actor.r + padding;
  if (to >= limit - epsilon || from <= to) return;
  const u = Math.max(0, (from - limit) / (from - to));
  const dx = enemy.x - startX,
    dz = enemy.z - startZ;
  const v = Math.min(u, entry({ x: startX, z: startZ }, dx, dz, actor, gap(actor.r, enemy)));
  enemy.x = startX + v * dx;
  enemy.z = startZ + v * dz;
}
