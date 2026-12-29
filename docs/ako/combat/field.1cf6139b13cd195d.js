import { enemyShot, challenger } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { shorten } from '/docs/ako/runtime/spacing.d2b643892a3c9175.js';
import { padding, enemyStep } from '/docs/ako/runtime/spacing.d2b643892a3c9175.js';
import { advanceBody, makeBody, contact, shareHeight } from '/docs/ako/combat/space.7fe3fc6f829044f4.js';

// One deterministic, telegraphed shot at a time per enemy. Each shot locks
// direction at the warning, then travels independently of its owner's pose.
export class Field {
  constructor({ practice, bounds, enemies, actor, auto = true, walls = [], drill = null }) {
    this.walls = walls.map((w) => ({ ...w }));
    this.drill = drill;
    this.pursuit = this.blink = null;
    this.config = practice;
    this.bounds = bounds;
    this.actor = makeBody('actor', { r: practice.actorRadius, ...actor, floorY: 0 });
    this.enemies = enemies.map((e) => makeBody(e.id, { r: 0.45, ...e }));
    const all = [this.actor, ...this.enemies];
    if (new Set(all.map((e) => e.id)).size !== all.length) throw Error('Duplicate body ID');
    for (const [i, b] of all.entries()) {
      if (
        b.x - b.r < bounds.left ||
        b.x + b.r > bounds.right ||
        b.z - b.r < bounds.near ||
        b.z + b.r > bounds.far
      )
        throw RangeError('Body outside arena');
      if (
        all
          .slice(i + 1)
          .some((q) => Math.hypot(q.x - b.x, q.z - b.z) < b.r + q.r - 1e-9 && shareHeight(b, q))
      )
        throw RangeError('Overlapping starting positions');
    }
    this.auto = auto;
    this.timeline = new Map(this.enemies.map((e) => [e.id, { next: practice.openingDelay }]));
    if (drill === 'blink') {
      this.schedule = practice.openingDelay;
      for (const t of this.timeline.values()) t.next = null;
    }
    this.shots = [];
    this.serial = 0;
  }
  update(tick, previous, dash, emit, defense) {
    const c = this.config;
    // In the mixed layout only one foe winds up at a time. Once committed,
    // the owner is independent of movement, camera direction and lock-on.
    if (this.drill === 'blink' && this.auto && tick === this.schedule) {
      const e = challenger(this.enemies, this.actor);
      if (e) this.timeline.get(e.id).next = tick;
      this.schedule = null;
    }
    for (const e of this.enemies) {
      const clock = this.timeline.get(e.id);
      if (e.patrol && e.vx && Math.abs(e.x) > 2.2 && e.x * e.vx > 0) e.vx = -e.vx;
      if (e.vx || e.vz) {
        const a = this.actor;
        const obstacle = a.travel ? { ...a, r: a.r + padding } : a;
        const x = e.x,
          z = e.z;
        advanceBody(e, e.vx ?? 0, e.vz ?? 0, [obstacle, ...this.enemies], this.bounds);
        enemyStep(a, e, x, z);
        const p = { x, z };
        for (const { target, side } of this.attackLimits ?? [])
          if (target === e) {
            const q = shorten(p, e, a.r, { x: -side.x, z: -side.z }, a, []);
            e.x = q.x;
            e.z = q.z;
          }
      }
      if (!this.auto || e.auto === false) continue;
      if (tick === clock.next) {
        const yaw = Math.atan2(this.actor.x - e.x, this.actor.z - e.z);
        if (e.patrol) e.vx = 0;
        e.yaw = yaw;
        clock.aim = { x: Math.sin(yaw), z: Math.cos(yaw) };
        clock.range = Math.hypot(this.actor.x - e.x, this.actor.z - e.z);
        clock.release = tick + c.windup;
        emit({ type: 'warning', owner: e.id, release: clock.release });
      }
      if (tick === clock.release) {
        const shot = enemyShot(e, clock, tick, c, ++this.serial);
        if (e.patrol) e.vx = e.x > 0 ? -0.033 : 0.033;
        this.shots.push(shot);
        clock.next = null;
        clock.release = null;
        clock.aim = null;
        emit({ type: 'launch', owner: e.id, shot: shot.id });
      }
    }
    // A dodge replaces horizontal movement only. The undodged capsule follows
    // the same jump arc (including its landing) over this tick's sweep.
    const from = dash && { ...dash.origin, y: previous.y };
    const to = dash && { ...dash.origin, y: this.actor.y };
    this.shots = this.shots.filter((shot) => {
      const before = { ...shot };
      if (shot.born !== tick) {
        shot.x += shot.vx;
        shot.z += shot.vz;
        shot.y = Math.max(shot.minY ?? -Infinity, shot.y + (shot.vy ?? 0));
      }
      const resolve = (type) => {
        emit({ type, owner: shot.owner, shot: shot.id, direct: !!shot.direct });
        if (this.drill === 'blink') this.schedule = tick + c.attackPause;
        else this.timeline.get(shot.owner).next = tick + c.attackPause;
        return false;
      };
      // Same order as Part 3: expire before both real and undodged contacts.
      const b = this.bounds;
      const life =
        Math.ceil(
          Math.hypot(b.right - b.left, b.far - b.near, Math.abs(shot.y) + 2) / c.projectileSpeed
        ) + 3;
      if (
        tick - shot.born > life ||
        shot.x < b.left - shot.r ||
        shot.x > b.right + shot.r ||
        shot.z < b.near - shot.r ||
        shot.z > b.far + shot.r
      )
        return resolve('miss');
      // A shot that already crossed an invulnerable body cannot hit it again
      // when recovery begins. While the same dash lasts it can still reach
      // the original footprint, e.g. when dodging toward the projectile.
      if (shot.passedDuring !== undefined && shot.passedDuring !== dash?.at) return resolve('miss');
      if (defense?.fog) {
        const mist = (b) => ({ ...b, r: defense.fog });
        if (
          contact(before, shot, mist(shot.born === tick ? this.actor : previous), mist(this.actor))
        )
          return resolve('mist-contact');
      }
      if (dash && contact(before, shot, shot.born === tick ? to : from, to))
        return resolve('evade-contact');
      if (contact(before, shot, shot.born === tick ? this.actor : previous, this.actor)) {
        if (defense?.invulnerable) return resolve('miss');
        if (!dash) return resolve('hit');
        shot.passedDuring = dash.at;
      }
      return shot.direct ? resolve('miss') : true;
    });
  }
  snapshot() {
    return {
      drill: this.drill,
      walls: this.walls,
      blink: this.blink,
      pursuit: this.pursuit,
      actor: { ...this.actor },
      enemies: this.enemies.map((e) => ({ ...e })),
      shots: this.shots.map((s) => ({ ...s })),
      telegraphs: Array.from(this.timeline, ([id, c]) => ({
        id,
        ...c,
        aim: c.aim && { ...c.aim },
      })),
    };
  }
}
