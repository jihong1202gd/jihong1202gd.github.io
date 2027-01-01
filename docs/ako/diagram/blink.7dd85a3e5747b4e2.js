import { actorRadius, ease, mix } from '/docs/ako/geometry.d37008e9d44e9ef2.js';
import { blinkStaging } from '/docs/ako/blink-staging.0fbaca9f6fb52357.js';

export const blinkMarksNeeds = {
  reads: ['arrowPath', 'circle', 'ctx', 'label', 'line', 'meter', 'screen', 'swift'],
};

// The blink: who attacks, who turns and where the mist stands.
export function createBlinkMarks(plan) {
  function drawBlinkAttack({ blink, f }) {
    if (!blink) return;
    const { projectile, success, contact, from, to } = blink;
    const hostile = '#9c5926';
    if (projectile) {
      const launch = plan.screen(projectile.launch),
        end = plan.screen(projectile.center);
      const start = [mix(launch[0], end[0], 0.58), mix(launch[1], end[1], 0.58)];
      plan.line([start, end], '#b973356b', 8);
      plan.arrowPath([start, end], hostile, 2.4);
      plan.circle(...end, projectile.radius * plan.meter, '#f1b666c9', hostile, 2.3);
      plan.circle(...end, 3.7, '#fff0dc', hostile, 1.1);
    }
    if (!success) return;
    const age = f - contact,
      base = plan.screen(from),
      rear = plan.screen(to);
    if (age < 19) {
      const alpha = 1 - ease(age / 19);
      plan.ctx.save();
      plan.ctx.globalAlpha = alpha;
      plan.circle(...base, actorRadius * plan.meter + 5 + age, null, hostile, 2.4);
      plan.circle(...rear, actorRadius * plan.meter + 5 + age, null, plan.swift.ako, 2.4);
      plan.ctx.restore();
      plan.label('공격 접촉 위치', base[0], base[1] + 45, hostile, 13);
      plan.label('적 배후 재출현', rear[0], rear[1] + 48, plan.swift.ako, 13);
    }
  }
  function drawBlinkFacing(actor, attacker) {
    const [x, y] = plan.screen(actor),
      [tx, ty] = plan.screen(attacker);
    const distance = Math.hypot(tx - x, ty - y);
    const start = (actorRadius + 0.12) * plan.meter,
      end = distance - (attacker.r + 0.13) * plan.meter;
    if (end <= start + 10) return;
    const along = (length) => [
      x + ((tx - x) * length) / distance,
      y + ((ty - y) * length) / distance,
    ];
    plan.line([along(start), along(end)], plan.swift.aim, 1.85, [5, 4]);
    plan.arrowPath([along(start), along(start + Math.min(19, end - start))], plan.swift.aim, 2.7);
  }
  function drawBlinkFog(state) {
    for (const { point, kind, opacity, size, phase } of blinkStaging(state)?.fog ?? []) {
      const [x, y] = plan.screen(point);
      const radius = size * plan.meter * 0.5;
      plan.ctx.save();
      plan.ctx.globalAlpha = opacity;
      for (const [dx, dy, scale] of [
        [0, 0, 0.82],
        [-0.29, -0.22, 0.54],
        [0.3, -0.23, 0.63],
        [-0.24, 0.24, 0.51],
        [0.27, 0.2, 0.48],
      ]) {
        const ax = x + radius * (dx + 0.06 * phase),
          ay = y + radius * (dy - 0.11 * phase);
        const gradient = plan.ctx.createRadialGradient(ax, ay, 0, ax, ay, radius * scale);
        gradient.addColorStop(0, kind === 'departure' ? '#9d385fd0' : '#a63261ea');
        gradient.addColorStop(0.53, '#c64975a2');
        gradient.addColorStop(1, '#d88ba500');
        plan.circle(ax, ay, radius * scale, gradient);
      }
      plan.ctx.restore();
    }
  }
  return { drawBlinkAttack, drawBlinkFacing, drawBlinkFog };
}
