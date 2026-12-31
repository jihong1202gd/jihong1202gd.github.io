// Ground contact is chosen once, in world space. The camera and mesh do not
// feed their later offsets back into targeting, hit tests or steering.
export function partnerSeat(a, e, yaw, stick, valid, charged) {
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw),
    dist = (u, v) => Math.hypot(u.x - v.x, u.z - v.z);
  const axis = charged && e ? Math.atan2(e.x - a.x, e.z - a.z) : yaw;
  const side = stick.x * cs - stick.z * sn,
    front = stick.x * sn + stick.z * cs;
  const across = (q) => (q.x - a.x) * cs - (q.z - a.z) * sn;
  const z = (q) => (q.x - a.x) * sn + (q.z - a.z) * cs;
  const center = charged && e ? e : a;
  const range = charged && e ? Math.max(1.44, (e.r || 0.45) + 1.07) : 1.68;
  let best = null,
    cost = Infinity;
  // Prefer the open shoulder in the existing view. A lateral command
  // dominates the tie breaker, including on the exact swap tick.
  for (const dr of [0, 0.45, 0.94, 1.42]) {
    for (const angle of [
      65, -65, 48, -48, 83, -83, 32, -32, 100, -100, 15, -15, 0, 120, -120, 145, -145, 180,
    ]) {
      const phi = axis + (angle * Math.PI) / 180,
        r = range + dr;
      const q = { x: center.x + Math.sin(phi) * r, z: center.z + Math.cos(phi) * r };
      if (!valid(q)) continue;
      const gap = dist(a, q),
        lat = across(q),
        rel = lat - (e ? across(e) : 0);
      const nearEnemy = charged && e ? Math.max(0, 1.28 - Math.abs(rel)) : 0;
      const wanted = side > 0.08 ? 1 : side < -0.08 ? -1 : e && across(e) > 0.08 ? -1 : 1;
      const wrong = wanted * lat < 0.08;
      const heading =
        charged && e
          ? Math.abs(Math.abs(angle) - (front > 0.23 ? 92 : front < -0.23 ? 43 : 65))
          : Math.abs(Math.abs(angle) - 72);
      const score =
        dr * 0.65 +
        heading * 0.012 +
        0.52 * Math.abs(Math.min(gap, 2.05) - 2.05) +
        Math.max(0, 1.52 - Math.abs(lat)) * 2.9 +
        nearEnemy * 1.1 +
        Math.max(0, 1.6 - gap) * 5 +
        (wrong ? (Math.abs(side) > 0.08 ? 8 : 0.23) : 0) -
        (0.13 * (side * lat + front * z(q))) / Math.max(gap, 0.1);
      if (score < cost) {
        cost = score;
        best = q;
      }
    }
  }
  return best;
}
// The two partners are practice actors. Their wind-up is a visual cue,
// never an extra attack, an input lock, or a new damage event.
export function partnerPlan(a, b, yaw, intro, outro) {
  const gap = Math.hypot(b.x - a.x, b.z - a.z);
  const landing = intro ? Math.min(14, 9 + Math.round(0.53 * gap)) : 5;
  const ready = intro ? landing + 9 : outro ? 13 : 8;
  return {
    x: a.x,
    z: a.z,
    dx: b.x - a.x,
    dz: b.z - a.z,
    yaw,
    landing,
    ready,
    mid: intro ? Math.min(9, landing - 2) : 4,
    side: (b.x - a.x) * Math.cos(yaw) - (b.z - a.z) * Math.sin(yaw) >= 0 ? 1 : -1,
    strength: intro ? 1 : outro ? 0.62 : 0.38,
    intro,
    outro,
  };
}
