import { actionOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import {
  visibleHitEnemies,
  ringPoints,
  drillEnvelope,
  touches,
  blinkShotFrame,
} from '/docs/ako/geometry.eb39cfdfd1283f05.js';

// Screen-space punctuation for confirmed contacts. No wall clock, previous-frame
// buffer or animation time scaling: a seek and a replay sample the same pulse.
// Direction is in view space (positive y up). Opposite cuts have opposite recoil.
function accent(page, tick, attack, counter) {
  switch (actionOf(page)) {
    case 'counter':
      return counter.part === 'rupture'
        ? [0.79, 0, 0.6]
        : counter.part === 'melee'
          ? [0.63, 0.54, 0.92]
          : [0.45, 0.84, 0.26];
    case 'intro':
      return [0.59, 0, -1];
    case 'resonance':
      return [0.38, 0.52, 0.13];
    case 'stance':
      return [0.73, 0, -1];
    case 'melee.1':
      return [0.65, 0.12, -1];
    case 'melee.2':
      return [0.55, 1, 0.13];
    case 'melee.3':
      return [0.65, 0.61, 0.86];
    case 'melee.4':
      return tick === attack.frame ? [0.55, -1, -0.38] : [0.73, 1, -0.29];
    case 'melee.5':
      return tick === attack.frame
        ? [0.38, -0.85, -0.54]
        : tick === attack.ticks[1]
          ? [0.42, 0.85, 0.54]
          : [1, 0, -1];
    case 'ranged.12':
      return [0.28, attack.frame === 20 ? 0.86 : -0.86, 0.12];
    case 'ranged.34':
      return [0.37, attack.frame === 39 ? 0.91 : -0.91, 0.18];
    case 'ranged.5':
      return tick === attack.frame ? [0.49, 0.13, -0.8] : [0.99, 0, 0.89];
    case 'enhanced.12':
      return attack.type === 'v'
        ? [0.79, 0.26, -0.85]
        : tick === attack.frame
          ? [0.58, 0.61, -0.41]
          : [0.94, 0.14, -1];
    case 'enhanced.34':
      return attack.type === 'drill'
        ? [0.32, 0.9, -0.1]
        : tick === attack.frame
          ? [0.65, -0.72, 0.65]
          : [0.81, 0.87, -0.74];
    case 'enhanced.5':
      return [0.93, 0, 0.95];
    case 'outro':
      return tick === attack.ticks.at(-1)
        ? [0.88, 0, 0.73]
        : [0.45, tick === attack.frame ? -0.62 : 0.62, 0.41];
    default:
      return [0, 0, 0];
  }
}

const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const recoil = [1, 0.66, -0.26, -0.19, 0.065, 0.022, 0];
const focus = [0.86, 1, 0.68, 0.38, 0.16, 0.039, 0];
const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// Return individual contact times. The gameplay HUD sometimes retains the
// entire hit history, in particular along the travelling drill.
export function contactBeat(state, frameAt) {
  const { p, attack, form, counter, f, practice, contact } = state;
  const out = { power: 0, dx: 0, dy: 0, zoom: 1, hits: [] };
  if (state.done || state.prelude || p.actionId === 'liberation' || (!attack && !counter)) return out;
  const current = visibleHitEnemies(state);
  const sample = (t) => (t === f ? state : frameAt?.((state.cycleFrame ?? f) - f + t));
  const add = (id, tick, weight = 1) => {
    const age = f - tick;
    if (tick == null || age < 0 || age >= 6) return;
    const [scale, x, y] = accent(p.page, tick, attack, counter);
    if (!scale) return;
    out.hits.push({ id, age, strength: scale, x, y });
    // A group hit may light every enemy but must not stack camera impulses.
    const onscreen = state.swapped ? 0.43 : practice ? 0.65 : 1;
    const k = weight * scale * onscreen;
    const i = Math.floor(age);
    if (k * focus[i] <= out.power) return;
    out.power = k * focus[i];
    out.dx = -x * k * recoil[i] * 0.0068;
    out.dy = -y * k * recoil[i] * 0.012;
    out.zoom = 1 + out.power * 0.028;
  };
  if (counter) {
    if (!counter.hit) return out;
    const tick = practice
      ? counter.part === 'rupture'
        ? practice.hitAt
        : practice.followHitAt
      : counter.part === 'rupture'
        ? attack?.frame
        : counter.part === 'melee'
          ? 51
          : blinkShotFrame + 12;
    for (const id of current) add(id, tick);
  } else if (p.move === 'beam') {
    if (!form?.active) return out;
    const first = contact?.first;
    if (first?.size) {
      const initial = Math.min(...first.values());
      for (const id of current) {
        const tick = first.get(id);
        add(id, tick, tick === initial ? 1 : 0.27);
      }
    }
  } else if (form?.type === 'shot') {
    // For each enemy the leading edge, not the launch, gives the light.
    // A second designated tick can land while the projectile is still touching.
    const since = form.latest;
    if (!form.active) return out;
    const seeking = new Set(current);
    for (let t = f; t >= since && t > f - 6 && seeking.size; t--) {
      const last = t > since ? sample(t - 1)?.contact?.current : null;
      for (const id of seeking)
        if (!last?.has(id)) {
          add(id, t);
          seeking.delete(id);
        }
    }
  } else if (form?.active && f - form.latest < 6) {
    let outline;
    let scene;
    if (form.type === 'drill') {
      scene = sample(form.latest);
      if (!scene?.form || scene.p.page !== p.page) return out;
      outline = ringPoints(drillEnvelope(scene.form));
    }
    for (const id of current) {
      if (outline) {
        const e = scene.enemies.find((e) => e.id === id);
        if (!e || !touches(e, outline)) continue;
      }
      add(id, form.latest);
    }
  }
  return out;
}

// Transform the *fitted* lens, including any existing asymmetric HUD offset.
// The Three.js camera pose and the user's orbit / zoom controls stay untouched.
export function impactLens(view, beat) {
  const camera = view.camera;
  if (reduced?.matches) {
    beat.dx = beat.dy = 0;
    beat.zoom = 1;
  }
  if (beat.zoom !== 1) {
    const m = camera.projectionMatrix.elements;
    // Do not zoom through a frame edge on an already wide group shot.
    const room = clamp((0.987 - (+view.canvas.dataset.actorFrameLimit || 0.91)) / 0.061, 0.24, 1);
    beat.zoom = 1 + (beat.zoom - 1) * room;
    beat.dx *= room;
    beat.dy *= room;
    m[0] *= beat.zoom;
    m[5] *= beat.zoom;
    m[8] = m[8] * beat.zoom - 2 * beat.dx;
    m[9] = m[9] * beat.zoom - 2 * beat.dy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  view.canvas.dataset.impact8 = JSON.stringify(beat);
}
