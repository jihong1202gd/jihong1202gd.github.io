import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { isWaiting, reveal } from '/docs/ako/runtime/idle-clock.d24b6aede44ac843.js';
import { clamp, ease, mix } from '/docs/ako/geometry.63d07759aa15242c.js';

const clear = { bodyOpacity: 1, fog: [] };

function cloud(point, kind, opacity, size, phase) {
  return { point, kind, opacity, size, phase };
}

function arrival(at, age, capturing = false) {
  // The re-entry wisp stays within the actor's silhouette during capture.
  if (capturing)
    return cloud(
      at,
      'arrival',
      0.65 * (1 - ease(age / 12)),
      mix(1.04, 1.52, ease(age / 12)),
      clamp(age / 12)
    );
  return cloud(
    at,
    'arrival',
    0.92 * (1 - ease(age / 17)),
    mix(1.72, 2.76, ease(age / 14)),
    clamp(age / 16)
  );
}

// Presentation only. The actor, collision, and attack frames come from frameState.
export function blinkStaging(state) {
  const { p, f, actor, blink } = state;
  if (!traitsOf(p.actionId).waitsForBlow && !traitsOf(p.actionId).answersBlow) return null;
  if (blink?.success) {
    const age = f - blink.contact;
    if (age >= 19) return clear;
    return {
      bodyOpacity: mix(0.23, 1, ease(age / 9)),
      fog: [
        cloud(
          blink.from,
          'departure',
          0.98 * (1 - ease(age / 19)),
          mix(2.2, 3.1, ease(age / 15)),
          clamp(age / 17)
        ),
        arrival(blink.to, age, traitsOf(p.actionId).answersBlow),
      ],
    };
  }
  if (traitsOf(p.actionId).answersBlow) {
    if (f >= 17) return clear;
    return { bodyOpacity: mix(0.23, 1, ease(f / 9)), fog: [arrival(actor, f, true)] };
  }
  if (isWaiting(state)) {
    return {
      bodyOpacity: reveal(f),
      authoredMist: true,
      fog:
        f < 5 || f >= 44
          ? []
          : [cloud(actor, 'mist', 0.94 * (1 - ease((f - 30) / 14)), 2.3, clamp((f - 5) / 36))],
    };
  }
  if (f < 10 || f >= 44) return clear;
  const fade = ease((f - 30) / 13);
  const swelling = ease((f - 10) / 11);
  return {
    bodyOpacity: f < 30 ? 0 : mix(0.23, 1, fade),
    fog: [
      cloud(
        actor,
        'mist',
        mix(0.82, 0.97, swelling) * (1 - ease((f - 30) / 14)),
        mix(2.1, 2.95, swelling),
        clamp((f - 10) / 31)
      ),
    ],
  };
}
