import { copyPlacement, endTravel } from '/docs/ako/runtime/route-travel.91decf604ddb646d.js';
// The focused practice ends after the first continuation. Reuse the full
// simulator's spec, movement, sweep tests and projectile pipeline for that step.
import { followSpecs } from '/docs/ako/runtime/replies.41e9b95ddf87e8b0.js';
import { moveAttack } from '/docs/ako/combat/attack-movement.30eae1295d1423fd.js';
import { touches, volumeAt } from '/docs/ako/combat/attack-volumes.4bf71a60283d64ed.js';
import { Flights } from '/docs/ako/combat/flights.214b9224fefa243a.js';
import { actorRadius, frameState, modesFor } from '/docs/ako/geometry.055ec6dfa0640f65.js';

const silent = () => {},
  linkGrace = 16;
// The focused exercise owns a narrower event loop. It uses the same
// input-local trajectory and obstacle policy as the free-combat reader.
export class PracticeTravel {
  reset(actor) {
    this.run = null;
    endTravel(actor);
  }
  step(id, frame, actor, enemy, bounds, walls, branch = 0) {
    if (frame === 0 || this.run?.id !== id) {
      this.run = {
        id,
        branch,
        body: { ...actor, r: actorRadius, h: 1.8 },
        target: enemy,
        spec: { movement: {} },
        field: { bounds, enemies: [enemy, ...walls] },
      };
    }
    const run = this.run;
    moveAttack(run, frame, run.field);
    copyPlacement(actor, run.body);
    actor.yaw = run.body.yaw;
  }
}
export class FourthInput {
  reset() {
    this.due = null;
    this.run = null;
  }
  constructor() {
    this.reset();
  }
  accepts(mode, f) {
    const spec = followSpecs[mode];
    // Once step 3 has started, a single tap may reserve step 4.
    // After a short clip ends its link may outlive the last pose.
    const last = Math.max(spec.end - 1, spec.cancel + linkGrace);
    return this.due == null && !this.run && f >= 1 && f <= last;
  }
  request(mode, f) {
    if (!this.accepts(mode, f)) return;
    this.due = Math.max(f, followSpecs[mode].cancel);
  }
  advance(mode, local, actor, enemy, bounds, walls) {
    if (!this.run && this.due != null && local >= this.due) {
      this.run = new FourthAction(followSpecs[mode].next, actor, enemy, bounds, walls);
    }
    if (this.run) this.run.step(actor);
    return this.run;
  }
}

class FourthAction {
  constructor(spec, actor, enemy, bounds, walls) {
    this.spec = spec;
    this.body = { ...actor, h: 1.8, r: actorRadius };
    this.target = enemy;
    this.field = { bounds, enemies: [enemy, ...walls.map((w) => ({ ...w, y: 0, h: 4 }))] };
    this.carry = {
      family: spec.id.split('.')[0],
      yaw: actor.stageYaw ?? actor.yaw,
      travel: actor.travel,
    };
    this.id = spec.id;
    this.execution = 1;
    this.owner = 'ako';
    this.frame = -1;
    this.flights = new Flights();
    this.hitAt = null;
    this.hitIndices = new Set();
  }
  connect(i) {
    if (this.hitIndices.has(i)) return;
    this.hitIndices.add(i);
    this.hitAt = this.frame;
  }
  step(actor) {
    const { spec, body, target, field } = this;
    const f = ++this.frame;
    moveAttack(this, f, field);
    copyPlacement(actor, body);
    actor.yaw = body.yaw;
    if (spec.projectile) {
      if (f === spec.projectile.launch) this.flights.fire(this, f, field.bounds, silent);
      this.flights.step(f, [target], [target], (_, i) => this.connect(i), silent);
    } else {
      this.volume = volumeAt(this);
      spec.contacts.forEach(({ at, shape }, i) => {
        if (at === f && touches(this, shape, target, target)) this.connect(i);
      });
    }
  }
  snapshot() {
    return {
      id: this.id,
      frame: this.frame,
      hitAt: this.hitAt,
      hits: this.hitIndices.size,
      shot: this.flights.snapshot()[0] ?? null,
    };
  }
}

// The two readers request only serializable state. World-space coordinates
// come from the practice run. The page provides the visual pose and phases.
export class FourthProjection {
  constructor(pages) {
    this.rows = new Map(
      Object.values(followSpecs).map(({ next: a }) => {
        const p = pages[a.internal],
          offset = a.motion.primary.offset;
        const mode = modesFor(p).find((m) => !m.swap && m.n === (offset ? 2 : 1)) ?? modesFor(p)[0];
        return [a.id, { p, mode, offset, origin: a.projectile?.launch }];
      })
    );
  }
  sample(state) {
    const { fourth, actor, enemy } = state;
    const { p, mode, offset, origin } = this.rows.get(fourth.id);
    const source = offset + fourth.frame;
    const sample = frameState(p, mode, source);
    const { shot, hitAt } = fourth;
    const hits = new Set(
      hitAt != null && fourth.frame >= hitAt && fourth.frame < hitAt + 5 ? [enemy.id] : []
    );
    // Do not resurrect the preceding right-hand projectile at the join.
    const active = origin == null || fourth.frame >= origin;
    const form =
      active && sample.form
        ? { ...sample.form, center: actor, caster: actor, yaw: actor.yaw }
        : null;
    if (form && origin != null) {
      form.active = !!shot;
      form.center = shot?.point ?? enemy;
      form.altitude = shot?.point.y ?? enemy.h * 0.74;
      if (shot) {
        form.launch = shot.origin;
        form.yaw = Math.atan2(
          shot.destination.x - shot.origin.x,
          shot.destination.z - shot.origin.z
        );
      }
    }
    return {
      ...sample,
      practice: state,
      actor,
      form,
      hits,
      contact: { current: hits, past: new Set() },
      attack: active ? sample.attack : null,
      target: enemy,
      enemies: [enemy],
      blink: null,
    };
  }
}
