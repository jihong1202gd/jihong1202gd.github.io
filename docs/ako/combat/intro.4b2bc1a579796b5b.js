import { routeFor, sceneBasis, targetInTake } from '/docs/ako/runtime/trajectory.ad5d273f86e26158.js';
import { entryAt, copyPlacement, endTravel } from '/docs/ako/runtime/route-travel.a03efabcd842e076.js';
import { offset, facing } from '/docs/ako/combat/strike.42d488ae93cf99f1.js';
const free = (p, r, field) => {
  const { left, right, near, far } = field.bounds;
  return (
    p.x >= left + r &&
    p.x <= right - r &&
    p.z >= near + r &&
    p.z <= far - r &&
    field.enemies.every((e) => Math.hypot(e.x - p.x, e.z - p.z) >= e.r + r - 1e-9)
  );
};

// At 25f lock the contact point. Turning never reads a future enemy position.
export function stomp(run, f, field) {
  const { target, body, spec } = run;
  if (!target) return;
  const impact = spec.contacts[0].at;
  if (f <= impact) {
    run.safe ??= { x: body.x, y: 0, z: body.z };
    run.approach ??= facing(body, target);
    const group = field.enemies.reduce(
      (pt, e) => ({ x: pt.x + e.x - target.x, z: pt.z + e.z - target.z }),
      { x: 0, z: 0 }
    );
    const yaw = Math.hypot(group.x, group.z) < 1e-7 ? run.approach : Math.atan2(group.x, group.z);
    run.anchor = { x: target.x, y: target.y, z: target.z, yaw };
    run.top = target.y + target.h;
    const row = run.path?.row ?? routeFor('intro');
    run.path = { row, base: sceneBasis(run.anchor, yaw, targetInTake(row)) };
  }
  const aim = run.anchor.yaw;
  let place = entryAt(run.path, f, run.top);
  // The head is a designated contact. It is the only grounded attack
  // allowed directly over the target. A blocked landing uses the field solver.
  if (f >= spec.movement.landAt && !free(place, body.r, field))
    place = { ...place, ...landingPoint(run, field) };
  copyPlacement(body, place);
  body.yaw = aim;
  run.landedIntro = f >= spec.movement.landAt;
}
function landingPoint(run, field) {
  const { anchor, body, spec } = run;
  // Try the prescribed retreat first. Near a wall or a large monster use
  // the closest available direction, then extend beyond its capsule.
  for (const d of [
    spec.movement.retreat,
    Math.max(spec.movement.retreat, run.target.r + body.r + 0.05),
    2.8,
    4,
    6,
  ]) {
    for (let i = 0; i < 24; i++) {
      const yaw = anchor.yaw + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12;
      const p = offset({ ...anchor, y: 0, yaw }, 0, 0, -d);
      if (free(p, body.r, field)) return p;
    }
  }
  if (free(run.safe, body.r, field)) return run.safe;
  // The previous pilot's location may have filled since the swap.
  const { left, right, near, far } = field.bounds;
  for (let z = near + body.r; z <= far - body.r; z += body.r) {
    for (let x = left + body.r; x <= right - body.r; x += body.r) {
      if (free({ x, z }, body.r, field)) return { x, y: 0, z };
    }
  }
  throw RangeError('No safe intro landing');
}

// A cancel before landing (including E at 31f) must never start inside the target.
export function land(run, field) {
  if (!run.anchor || run.landedIntro) return;
  const p = landingPoint(run, field);
  Object.assign(run.body, p, { yaw: facing(p, run.anchor) });
  endTravel(run.body);
  run.landedIntro = true;
}
