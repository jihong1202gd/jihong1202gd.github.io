// Shared across the portfolio prototype and the self-contained exercise.
// Units are metres, ticks at 60 Hz. The 12th page owns the position rules.
export const arena = Object.freeze({ left: -30, right: 30, near: -30, far: 30 });
export const positionLabel = {
  rear: '후방',
  right: '오른쪽',
  left: '왼쪽',
  front: '전방',
  stay: '제자리',
  ground: '직하단',
};
function blinkRearAnchor(e) {
  return offset(e, e.yaw, -(e.r + 3));
}
function offset(point, yaw, distance) {
  return {
    x: point.x + Math.sin(yaw) * distance,
    y: point.y,
    z: point.z + Math.cos(yaw) * distance,
  };
}

function positionOptions(enemy) {
  const distance = enemy.r + 3;
  return {
    rear: blinkRearAnchor(enemy),
    right: offset(enemy, enemy.yaw + Math.PI / 2, distance),
    left: offset(enemy, enemy.yaw - Math.PI / 2, distance),
    front: offset(enemy, enemy.yaw, distance),
  };
}

export function counterPosition(actor, enemy, blocked) {
  if (enemy.y > 10) return { kind: 'ground', point: { x: enemy.x, z: enemy.z, y: 0 } };
  const distance = Math.hypot(enemy.x - actor.x, enemy.z - actor.z);
  const options = positionOptions(enemy);
  const candidates =
    distance > 40 ? [] : distance > 20 ? ['front'] : ['rear', 'right', 'left', 'front'];
  for (const key of candidates) {
    const point = { ...options[key], y: 0 };
    if (!blocked(point)) return { kind: key, point };
  }
  return { kind: 'stay', point: { ...actor } };
}

// This is one free-movement layout. No distance or arrival choice is forced.
// A responds at sword distance. B, C and D cover the centre and two flanks.
export function setupDrill(name) {
  if (name !== 'blink') return {};
  const enemies = [
    { id: 'A', x: 1.65, z: 2.8, r: 0.64, h: 2.3, direct: true, yaw: Math.PI },
    { id: 'B', x: 0, z: 8.4, r: 0.45, h: 1.9, patrol: true, yaw: Math.PI },
    { id: 'C', x: -12, z: 10, r: 0.75, h: 2.5, y: 12, yaw: Math.PI },
    { id: 'D', x: 12, z: 10, r: 0.38, h: 1.55, loss: 'teleport', yaw: Math.PI },
  ];
  const walls = Object.entries(positionOptions(enemies[0])).map(([key, p]) => ({
    ...p,
    r: 1.1,
    key,
  }));
  return { enemies, walls };
}
export function challenger(enemies, actor) {
  const d = (e) => Math.hypot(actor.x - e.x, actor.z - e.z);
  const near = enemies.find((e) => e.direct && d(e) <= e.r + 1.13);
  return (
    near ??
    enemies
      .filter((e) => !e.direct && e.auto !== false)
      .reduce((a, b) => (!a || d(b) < d(a) ? b : a), null)
  );
}
export const layoutHelp =
  '가까이 가면 A는 직접 공격, B는 이동 사격, C는 공중 사격, D는 순간이동 후 다음 성공 때 사라집니다.';
export function attackerName(e) {
  return e.direct
    ? '직접 공격'
    : e.patrol
      ? '이동 사격'
      : e.y > 10
        ? '공중 사격'
        : e.loss === 'teleport'
          ? '순간이동'
          : e.loss === 'dead'
            ? '사망'
            : '투사체';
}

export function arrivalFor(field, enemy) {
  const { actor: a, bounds: b, enemies, walls = [] } = field;
  const yaw = enemy.yaw ?? Math.atan2(a.x - enemy.x, a.z - enemy.z);
  const blocked = (p) =>
    p.x - a.r < b.left ||
    p.x + a.r > b.right ||
    p.z - a.r < b.near ||
    p.z + a.r > b.far ||
    walls.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < a.r + w.r) ||
    enemies.some((e) => e.y < a.h && Math.hypot(p.x - e.x, p.z - e.z) < a.r + e.r - 1e-8);
  const jump = counterPosition(a, { ...enemy, yaw }, blocked);
  return jump.kind === 'ground' && blocked(jump.point) ? { kind: 'stay', point: { ...a } } : jump;
}
export function enemyShot(e, clock, tick, config, serial) {
  const { x, z } = clock.aim;
  const direct = e.direct === true;
  const y0 = e.y + (direct ? 1.05 : Math.min(1.18, e.h * 0.68));
  const start = e.r + (direct ? 1.15 : 0.35);
  const d = Math.max(0.25, (clock.range ?? 0) - start);
  const dy = -e.y;
  const scale = direct ? 0 : config.projectileSpeed / d;
  return {
    id: serial,
    owner: e.id,
    x: e.x + start * x,
    z: e.z + start * z,
    y: y0,
    r: direct ? 1.08 : 0.43,
    vx: x * d * scale,
    vy: dy * scale,
    vz: z * d * scale,
    minY: y0 + dy,
    born: tick,
    direct,
  };
}
export function timeToContact(s) {
  const c = s.actor;
  let next = Infinity;
  for (const q of s.shots) {
    const dx = c.x - q.x,
      dz = c.z - q.z;
    const sq = q.vx * q.vx + q.vz * q.vz;
    if (sq < 1e-12) continue;
    const dt = (dx * q.vx + dz * q.vz) / sq;
    if (dt < 0 || Math.hypot(dx - dt * q.vx, dz - dt * q.vz) > 1.6) continue;
    next = Math.min(next, Math.max(0, Math.ceil(dt - (0.78 + q.r) / Math.sqrt(sq))));
  }
  return next;
}
export { positionOptions };
