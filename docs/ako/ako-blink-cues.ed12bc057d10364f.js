import { arena, fogRadius } from '/docs/ako/ako-blink-practice-state.0f10f591c5d46aa3.js';
import { actorRadius, clamp, ease } from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { blinkStaging } from '/docs/ako/blink-staging.108b560f7f2e805e.js';
function waitingFog(now) {
  if (now.phase !== 'waiting') return null;
  return { point: now.actor, kind: 'mist', opacity: 0.57, size: 2.15, phase: 0 };
}

function threatProgress(now) {
  return (now.tick - now.shot.start) / (now.shot.release - now.shot.start);
}

function counterCue(sample) {
  const now = sample.practice;
  if (now.fourth || now.action !== 'success') return null;
  const hit = sample.p.attacks[0].frame;
  const capture = clamp(sample.f / hit);
  const age = sample.f - hit;
  return {
    capture,
    burst: age >= 0 && age < 13 ? age / 13 : null,
    squeeze: sample.f >= 8 && age < 3,
  };
}

function counterCamera(view, sample) {
  const now = sample?.practice;
  const reach = (now?.bounds.far ?? arena.far) - arena.far;
  const lift = now?.enemy.y ?? 0;
  const stagingEye = [-9 - reach * 0.32, 13.2 + reach * 0.43 + lift * 0.92, -9 - reach * 0.32];
  const stagingFocus = [0.15, 0.85 + lift * 0.42, 6 + reach * 0.43];

  if (lift > 3) {
    // Frame the airborne attacker before contact as well as at the burst.
    stagingFocus[1] = 0.95 + lift * 0.52;
    for (let i = 0; i < 3; i++)
      stagingEye[i] = stagingFocus[i] + (stagingEye[i] - stagingFocus[i]) * 1.58;
  }
  const contact = now?.encounter;
  const active = contact && (now.action === 'success' || now.action === 'return');
  const entry = active ? ease(now.actionFrame / 18) : 0;
  const blend = !active ? 0 : now.action === 'return' ? 1 - ease(now.actionFrame / 32) : entry;
  if (blend > 0) {
    const { attacker: e, to: a } = contact;
    const dx = a.x - e.x,
      dz = a.z - e.z,
      gap = Math.hypot(dx, dz);
    const high = Math.max(0, (e.y || 0) - (a.y || 0));
    // Stay on the establishing side even if a wall forces a frontal landing.
    // Keep headroom for the melee step, the fourth input and aerial targets.
    const side = gap > 0.1 ? Math.atan2(-dz, dx) : -Math.PI * 0.63;
    const fieldYaw = Math.atan2(stagingEye[0] - e.x, stagingEye[2] - e.z);
    const turn = Math.atan2(Math.sin(side - fieldYaw), Math.cos(side - fieldYaw));
    const arc = Math.abs(turn) > Math.PI / 2 ? turn - Math.sign(turn) * Math.PI : turn;
    const bearing = fieldYaw + arc * 0.82;
    const dist = Math.max(10.25, gap * 1.14, (high + (e.h || 2)) * 1.95);
    const focus = [e.x + dx * 0.55, 1.38 + high * 0.49, e.z + dz * 0.55];
    const eye = [
      focus[0] + Math.sin(bearing) * dist,
      focus[1] + 4.8 + dist * 0.075,
      focus[2] + Math.cos(bearing) * dist,
    ];
    // The camera never follows a root-motion cut or a recycled fourth-frame index.
    const mix = (from, to) => from.map((v, i) => v + (to[i] - v) * blend);
    view.camera.position.set(...mix(stagingEye, eye));
    view.camera.lookAt(...mix(stagingFocus, focus));
  } else {
    view.camera.position.set(...stagingEye);
    view.camera.lookAt(...stagingFocus);
  }
  view.camera.updateMatrixWorld();
  view.canvas.dataset.practiceCamera =
    blend > 0.8 ? 'rear-counter' : blend > 0 ? 'transition' : 'field';
}

export { counterCamera, counterCue, waitingFog, threatProgress };
