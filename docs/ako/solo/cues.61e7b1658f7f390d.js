import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
// What the player sees follows from the combat state alone. The HUD and the
// stage both read these, so they can sit on different threads and still agree.

// The liberation movie replaces the arena while Ako performs it.
export function filmOf(s) {
  const p = s.combat.motion ?? s.combat.outgoing;
  return moveDoes(p?.id).isFilm && s.owner === 'ako' ? p : null;
}

// Walking weight and how long the actor has stood still, one step at a time.
export class Gait {
  stride = { phase: 0, weight: 0, jump: 0, dash: 0 };
  resting = 0;
  #last = null;
  reset() {
    this.resting = 0;
    this.#last = null;
  }
  observe(s) {
    const { stride } = this,
      a = s.actor,
      last = this.#last;
    const distance = last ? Math.hypot(a.x - last.x, a.z - last.z) : 0;
    const walk = distance > 0.0001;
    if (
      s.tick === 0 ||
      s.owner !== 'ako' ||
      s.action ||
      s.combat.outgoing ||
      s.dash ||
      s.jumpAt != null ||
      s.travel
    ) {
      Object.assign(stride, { phase: 0, weight: 0, jump: 0, dash: 0 });
    } else {
      const airborne = s.jumpAt != null;
      if (walk) {
        const yaw = a.yaw ?? 0,
          dx = (a.x - last.x) / distance,
          dz = (a.z - last.z) / distance;
        stride.side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        stride.forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      }
      if (walk && !s.dash && !airborne)
        stride.phase = (stride.phase + Math.min(distance, 0.085) / 2.89) % 1;
      stride.weight =
        walk || s.dash || airborne
          ? Math.min(1, stride.weight + (s.dash ? 0.5 : 0.215))
          : Math.max(0, stride.weight - 0.22);
      stride.dash = s.dash
        ? Math.pow(Math.max(0, Math.sin((Math.PI * (s.tick - s.dash.at + 0.5)) / 12)), 0.68)
        : 0;
      stride.jump = airborne ? (1 - stride.dash) * Math.sin((Math.PI * (s.tick - s.jumpAt)) / 36) : 0;
    }
    const quiet =
      s.owner === 'ako' &&
      !s.action &&
      !s.travel &&
      !s.dash &&
      s.jumpAt == null &&
      !walk &&
      s.flashUntil <= s.combatTick;
    this.resting = quiet ? this.resting + 1 : 0;
    this.#last = a;
  }
}

// A quiet Ako breathes for four seconds, then plays her special wait.
export function waitingPose(s, { menu, ticks }) {
  const still =
    s.owner === 'ako' &&
    !s.combat.motion &&
    !s.combat.outgoing &&
    !s.dash &&
    s.jumpAt == null &&
    !s.airStrike &&
    !s.evadeFX &&
    !s.travel &&
    (menu || ticks >= 240);
  if (!still) return null;
  const { stance } = s.combat,
    end = stance === 'melee' ? 300 : 240,
    t = ticks % (240 + end);
  return { stance, frame: t < 300 ? t % 60 : t - 240, special: t >= 300, clock: ticks };
}
