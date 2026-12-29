// A chain owns one entering half-plane and one return marker. The camera
// and the aim towards a moving target can change without redefining either.
import { sceneBasis, onStage, liftForHead } from '/docs/ako/runtime/trajectory.778bffe7af5eaf0a.js';
import { attackSide, shorten } from '/docs/ako/runtime/spacing.d2b643892a3c9175.js';
const tiny = 1e-7;
function sameLine(row, carry) {
  return carry && carry.family === row.family && row.hit === carry.hit + 1;
}
export function beginPath(row, origin, heading, target, prior) {
  const carry = sameLine(row, prior) ? prior : null;
  const side = carry?.side ?? attackSide(origin, target, heading);
  const home = carry?.home ?? { x: origin.x, z: origin.z };
  // Keep the unconstrained marker separate from the contact-corrected body.
  // Otherwise every truncated step moves the next segment's origin backwards.
  const base = sceneBasis(carry?.marker ?? origin, heading, row.from);
  const initial =
    carry?.initial ?? (target ? Math.hypot(origin.x - target.x, origin.z - target.z) : undefined);
  const mark = carry?.mark ?? (target && { id: target.id, x: target.x, z: target.z, r: target.r });
  const line = {
    home,
    side,
    mark,
    family: row.family,
    hit: row.hit,
    initial,
    target: mark?.id,
    linked: !!carry,
    limited: !!carry?.limited,
  };
  return { row, base, side, line };
}
export function travelAt(path, f, previous, from, target, enemies, r, bounds, fromRow = path.row) {
  const { row, base, side, line } = path;
  const here = path.exit?.at === f ? path.exit.point : row.read(f),
    goal = onStage(base, here);
  const marker = { x: goal.x, z: goal.z };
  if (f === 0 || !previous) {
    if (previous) {
      goal.x = previous.x;
      goal.z = previous.z;
    }
    goal.travel = { ...line, marker, anchored: !!previous?.travel?.anchored && line.linked };
    return goal;
  }
  const prior = onStage(base, fromRow.read(from));
  const limited = !!previous.travel?.limited;
  const home =
    row.family === 'melee' &&
    row.returnAt != null &&
    f >= row.returnAt &&
    (line.linked || limited || row.hit === 1);
  const anchored =
    row.family === 'enhanced' && (previous.travel?.anchored || (here.cut && line.linked));
  const hidden = here.cut && ['melee', 'ranged', 'enhanced'].includes(row.family);
  if (home) {
    // The disappearance at the end returns to the beginning of the chain.
    goal.x = line.home.x;
    goal.z = line.home.z;
    if (here.cut && limited) goal.restricted = 'reset';
  } else if (!anchored) {
    // Integrate each authored step once, including an unconstrained retreat
    // immediately after a shortened advance. No accumulated lost distance.
    goal.x = previous.x + (goal.x - prior.x);
    goal.z = previous.z + (goal.z - prior.z);
  }
  const guard =
    target && target.id === line.target
      ? target
      : (enemies.find((e) => e.id === line.target) ?? line.mark);
  const p = shorten(previous, goal, r, side, guard, enemies, bounds, {
    minimum: line.initial,
    hiddenReturn: hidden,
    motion: true,
  });
  if (here.cut) p.cutArrival = true;
  p.travel = { ...line, marker, anchored, limited: limited || !!p.restricted };
  return p;
}
export function entryAt(path, f, top) {
  const goal = onStage(path.base, path.row.read(f));
  goal.groundOffset = liftForHead(f, top);
  goal.y = Math.max(0, goal.y + goal.groundOffset);
  return goal;
}
export function copyPlacement(actor, p) {
  actor.x = p.x;
  actor.z = p.z;
  actor.y = p.y;
  actor.stageYaw = p.stageYaw;
  actor.torsoYaw = p.torsoYaw;
  actor.groundOffset = p.groundOffset ?? 0;
  if (p.travel) actor.travel = p.travel;
  else delete actor.travel;
  if (p.cutArrival) actor.cutArrival = true;
  else delete actor.cutArrival;
  if (p.restricted) actor.restricted = p.restricted;
  else delete actor.restricted;
}
export function endTravel(actor) {
  delete actor.stageYaw;
  delete actor.torsoYaw;
  delete actor.groundOffset;
  delete actor.restricted;
  delete actor.travel;
  delete actor.cutArrival;
}
