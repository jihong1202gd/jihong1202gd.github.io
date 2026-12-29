import { stomp } from '/docs/ako/combat/intro.eb6f08a7d1bd94d4.js';
import { facing } from '/docs/ako/combat/strike.42d488ae93cf99f1.js';
import { matchHeading, routeFor } from '/docs/ako/runtime/trajectory.778bffe7af5eaf0a.js';
import { beginPath, travelAt, copyPlacement, endTravel } from '/docs/ako/runtime/route-travel.91decf604ddb646d.js';

function advance(run, frame, field) {
  const { body, target, id } = run;
  if (id === 'intro') return stomp(run, frame, field);
  const { movement: m } = run.spec;
  if (!run.path) {
    const row = routeFor(id, { stance: run.initialStance, linked: run.linked, branch: run.branch });
    if (!row) {
      endTravel(body);
      return;
    }
    const aim =
      target && !['outro', 'liberation'].includes(id) ? facing(body, target) : (body.yaw ?? 0);
    const heading = run.carry?.family === row.family ? run.carry.yaw : matchHeading(row, aim);
    body.yaw = aim;
    run.path = beginPath(row, body, heading, target, run.carry?.travel);
    run.linkedAtSample = !!run.linked;
    run.lastMove = 0;
  }
  const n = Math.max(0, frame);
  let fromRow = run.path.row;
  // Read the linked source only once the input is actually queued.
  if (run.linkedAtSample !== !!run.linked && run.spec.motion?.linked) {
    const next = routeFor(id, {
      stance: run.initialStance,
      linked: run.linked,
      branch: run.branch,
    });
    run.path = { ...run.path, row: next };
    run.linkedAtSample = !!run.linked;
  }
  const { path } = run;
  for (let f = run.lastMove === 0 && n === 0 ? 0 : run.lastMove + 1; f <= n; f++) {
    const prev = f === 0 && run.carry?.travel ? { ...body, travel: run.carry.travel } : body;
    const next = travelAt(
      path,
      f,
      prev,
      Math.max(0, f - 1),
      target,
      field.enemies,
      body.r,
      field.bounds,
      fromRow
    );
    fromRow = path.row;
    copyPlacement(body, next);
  }
  run.lastMove = n;
  // Aim selects the hit direction. It never rotates the actor's parent
  // transform a second time or feeds back into the movement trajectory.
  if (
    target &&
    (path.row.family === 'melee' ||
      id.startsWith('counter.') ||
      n <= (m.trackUntil ?? run.spec.projectile?.launch ?? m.advanceEnd ?? -1))
  )
    body.yaw = facing(body, target);
  if (id === 'blink') body.y = 0;
}
export function carryOver(run) {
  if (!run?.path) return;
  return { family: run.path.row.family, yaw: run.path.base.yaw, travel: run.body.travel };
}
export function forecastBody(run, until, field) {
  const ghost = { ...run, body: { ...run.body } };
  advance(ghost, until, field);
  return ghost.body;
}

// PC and touch select a direction on the input tick. The portfolio's
// combat player owns the samples, strike aim, reappearance and collision.
import { shorten, attackSide } from '/docs/ako/runtime/spacing.d2b643892a3c9175.js';
import { counterOrigins } from '/docs/ako/runtime/replies.41e9b95ddf87e8b0.js';
function chosen(body, enemies, x, z) {
  let result,
    score = -Infinity;
  for (const e of enemies) {
    const dx = e.x - body.x,
      dz = e.z - body.z,
      d = Math.hypot(dx, dz);
    const dot = (dx * x + dz * z) / Math.max(0.001, d);
    if (dot < 0.89) continue;
    const rank = dot * 9 - d * 0.23;
    if (rank > score) {
      result = e;
      score = rank;
    }
  }
  return result;
}
export function nextPath(run) {
  const base = carryOver(run);
  if (!base) return;
  return { ...base, first: run.first };
}
function selectHeading(run, field) {
  const { body, id, spec } = run;
  const stick = field.steering;
  const len = stick && stick.execution === run.execution ? Math.hypot(stick.x, stick.z) : 0;
  let target = run.target;
  if (
    body === field.actor &&
    stick?.pin === undefined &&
    len > 0.085 &&
    /^(melee\.|ranged\.|enhanced\.|heavy$|skill$)/.test(id)
  ) {
    body.yaw = Math.atan2(stick.x, stick.z);
    const aim = chosen(body, field.enemies, stick.x / len, stick.z / len);
    if (aim) target = aim;
    run.target = aim;
    if (!aim && spec.projectile) {
      const d = spec.projectile.formedAt !== undefined ? 6 : 12;
      run.aim = {
        x: body.x + Math.sin(body.yaw) * d,
        z: body.z + Math.cos(body.yaw) * d,
        y: 0,
        h: 1.9,
      };
    }
    const row = routeFor(id, { stance: run.initialStance, linked: run.linked });
    const yaw = matchHeading(row, body.yaw);
    run.carry = { ...run.carry, family: row.family, yaw };
  }
  const plane = (e) => (e ? { target: e, side: attackSide(body, e, body.yaw) } : null);
  const current = plane(target);
  run.first = run.carry?.first ?? current;
  run.limits = [
    run.first,
    current,
    run.first?.target !== target ? plane(run.first?.target) : null,
  ].filter(Boolean);
}
export function moveAttack(run, frame, field) {
  const { body, id } = run;
  const fresh = !run.begun;
  if (fresh) {
    run.begun = true;
    selectHeading(run, field);
  }
  const old = { x: body.x, z: body.z };
  const prev = run.lastMove;
  if (run.path && frame <= prev && id !== 'intro') return;
  if (run.path && run.joinedEndpoint && frame === run.spec.cancel)
    run.path.exit = { at: frame, point: routeFor(run.joinedEndpoint).from };
  // Keep sampling the original path even while the body is hidden. Apply
  // the original collision guards to the eased result at every visible step.
  const transfer = run.airOrigin && frame <= 17;
  if (transfer && run.airSample) Object.assign(body, run.airSample);
  advance(run, frame, field);
  if (transfer) {
    const p = run.airOrigin;
    run.airSample = { x: body.x, z: body.z };
    const u = Math.max(0, (frame - 9) / 8),
      w = u * u * (3 - 2 * u);
    if (frame <= 9) {
      run.airDrift = { x: body.x - p.x, z: body.z - p.z };
      body.x = p.x;
      body.z = p.z;
    } else if (run.airDrift) {
      body.x -= run.airDrift.x * (1 - w);
      body.z -= run.airDrift.z * (1 - w);
    }
  }
  if (!run.path || id === 'intro') return;
  const { row } = run.path;
  // Each hit already respects the target side at its start. Also keep the
  // opening side for lateral chains and manually aimed attacks that miss.
  const returning = row.family === 'melee' && row.returnAt === frame && row.read(frame).cut;
  const reachedHome =
    returning && Math.hypot(body.x - run.path.line.home.x, body.z - run.path.line.home.z) < 1e-7;
  const hidden = row.read(frame).cut && ['melee', 'ranged', 'enhanced'].includes(row.family);
  for (const limit of run.limits) {
    const { target, side } = limit;
    if (reachedHome && limit !== run.first) continue;
    const goal = shorten(old, body, body.r, side, target, field.enemies, field.bounds, {
      minimum: target === run.first?.target ? body.travel?.initial : undefined,
      hiddenReturn: hidden,
      motion: !!run.target,
    });
    body.x = goal.x;
    body.z = goal.z;
    if (goal.restricted) {
      body.restricted = goal.restricted;
      if (body.travel && !body.travel.limited) body.travel = { ...body.travel, limited: true };
    }
  }
  if (body.restricted && run.limits.length > 1)
    for (const { target, side } of run.limits) {
      if (reachedHome && side !== run.first?.side) continue;
      const q = shorten(old, body, body.r, side, target, field.enemies, field.bounds, {
        minimum: target === run.first?.target ? body.travel?.initial : undefined,
        hiddenReturn: hidden,
      });
      body.x = q.x;
      body.z = q.z;
    }
  if (field.actor === body) field.attackLimits = run.limits;
  if (field.actor === body && row.read(frame).cut) field.teleported = true;
}
export function playback(r) {
  if (!r.path) return {};
  const id = counterOrigins[r.id] ?? r.id;
  const variant =
    id === 'heavy'
      ? r.initialStance === 'ranged'
        ? 'heavy.near'
        : 'heavy.far'
      : r.linked
        ? ({ 'melee.1': 'melee.open', 'ranged.1': 'ranged.link.1', 'ranged.3': 'ranged.link.3' }[
            id
          ] ?? id)
        : id;
  const route = r.path.row,
    at = route.read(r.frame);
  return {
    take: variant,
    stageYaw: r.path.base.yaw,
    track: route.name,
    origin: route.start,
    source: [at.x, at.z],
    lift: r.body.groundOffset ?? 0,
  };
}
