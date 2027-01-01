import { rockAt, rockContact } from '/docs/ako/combat/attack-volumes.6dead86dafe429f6.js';
import { counterFlightFrames } from '/docs/ako/combat/counter-kinematics.8ed319e8af263347.js';
import { contact } from '/docs/ako/combat/space.7fe3fc6f829044f4.js';
import { offset, facing } from '/docs/ako/combat/strike.42d488ae93cf99f1.js';

const mix = (a, b, t) => a + (b - a) * t;
function launch(run, t, bounds) {
  const { body, spec, target } = run;
  const p = spec.projectile,
    bomb = p.formedAt !== undefined;
  if (run.rock)
    return {
      born: t,
      ...run.rock,
      rock: true,
      source: { id: run.id, execution: run.execution, owner: run.owner, spec, ledger: run.ledger },
      point: rockAt(run.rock, p, p.launch),
      hit: false,
      frames: p.flightFrames,
    };
  const start = offset(body, ...p.origin);
  const span = Math.hypot(bounds.right - bounds.left, bounds.far - bounds.near);
  const aim = run.aim ?? target ?? { ...offset(body, 0, 0, span), h: body.h };
  const end = bomb
    ? { x: aim.x, z: aim.z, y: aim.y + p.endHeight }
    : offset(
        { ...aim, yaw: facing(start, aim) },
        0,
        Math.min(aim.h * p.aimHeightRatio, p.aimHeightCap ?? Infinity),
        p.overshoot ?? 0
      );
  // Only immutable release coordinates survive. No renderer or actor is sampled in flight.
  const frames =
    p.flightFrames ??
    counterFlightFrames(spec, Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z));
  return {
    born: t,
    start,
    end,
    frames,
    bomb,
    source: { id: run.id, execution: run.execution, owner: run.owner, spec, ledger: run.ledger },
    point: start,
    hit: false,
  };
}
export class Flights {
  #shots = [];
  fire(run, t, bounds, emit) {
    const shot = launch(run, t, bounds);
    this.#shots.push(shot);
    const { owner, id, execution, spec } = run;
    emit({
      type: 'release',
      owner,
      id,
      execution,
      hand: spec.projectile.hand,
      origin: { ...shot.start },
      destination: { ...shot.end },
    });
  }
  step(t, enemies, previous, connect, emit) {
    this.#shots = this.#shots.filter((shot) => {
      const { source, start, end, bomb, point } = shot;
      const { owner, id, execution, spec } = source,
        p = spec.projectile;
      const age = t - shot.born,
        alpha = Math.min(1, age / shot.frames);
      const next = (shot.point = shot.rock
        ? rockAt(shot, p, p.launch + age)
        : {
            x: mix(start.x, end.x, alpha),
            y: mix(start.y, end.y, alpha ** (p.fallPower ?? 1)),
            z: mix(start.z, end.z, alpha),
          });
      const f = age + p.launch;
      const index = bomb || shot.rock ? spec.contacts.findIndex((c) => c.at === f) : 0;
      if (index !== -1) {
        const r = spec.contacts[index].shape.radius;
        const b = { ...next, r };
        enemies.forEach((e, i) => {
          // Bomb contacts are instantaneous. A normal shot sweeps the entire interval.
          if (
            shot.rock
              ? rockContact(shot, spec.contacts[index].shape, e)
              : contact(bomb ? b : point, b, age && !bomb ? previous[i] : e, e)
          ) {
            connect(source, index, e, emit);
            shot.hit = true;
          }
        });
        if (bomb || shot.rock || age === shot.frames) {
          if (!shot.hit) emit({ type: 'strike-miss', owner, id, execution, index });
          shot.hit = false;
        }
      }
      const keep = bomb || shot.rock ? f < spec.contacts.at(-1).at : age < shot.frames;
      if (!keep) emit({ type: 'flight-end', id, owner, execution, point: { ...next } });
      return keep;
    });
  }
  get active() {
    return this.#shots.length > 0;
  }
  snapshot() {
    return this.#shots.map(({ point, source, start, end, born }) => ({
      id: source.id,
      owner: source.owner,
      execution: source.execution,
      born,
      origin: { ...start },
      destination: { ...end },
      point: { ...point },
    }));
  }
}
