import { traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
// The attacker owns this effect. The actor's exit mist and aim point do not.
export const bloodFocus = (e) => ({ x: e.x, y: (e.y ?? 0) + e.h * 0.5, z: e.z });
export function bindCapture(state) {
  const { practice, live, counter, target, enemies, f, p } = state;
  if (!counter || !traitsOf(p.actionId).answersBlow) return;
  const motion = live?.combat.motion ?? live?.combat.outgoing;
  const id =
    motion?.target ?? practice?.encounter?.attacker?.id ?? state.blink?.attacker?.id ?? target?.id;
  const enemy = enemies.find((e) => e.id === id);
  if (!enemy || (practice?.retainedEnemy && !practice.following)) return;
  const age = f - p.attacks[0].frame;
  if (age >= 8) return;
  // The existing cancel marker and hit time own this envelope, including seeks.
  const close = p.cuts[1],
    hit = p.attacks[0].frame;
  const smooth = (t) => {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  };
  const catchUp = smooth((f + 1) / (close + 1)),
    pressure = smooth((f - close) / (hit - close));
  const gap = enemy.r + 0.12;
  const radius = Math.min(gap, Math.max(enemy.r * 0.95, enemy.h * 0.46));
  const height = enemy.h * 0.545;
  return {
    enemy,
    focus: bloodFocus(enemy),
    age,
    catchUp,
    pressure,
    xz: radius * (1 - 0.13 * pressure),
    y: height * (1 - 0.062 * pressure),
  };
}
