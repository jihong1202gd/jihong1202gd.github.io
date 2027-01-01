import { actionOf, definitionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import {
  visibleHitEnemies,
  ringPoints,
  drillEnvelope,
  touches,
  blinkShotFrame,
} from '/docs/ako/geometry.d37008e9d44e9ef2.js';

// Screen-space punctuation for confirmed contacts. No wall clock, previous-frame
// buffer or animation time scaling: a seek and a replay sample the same pulse.
// Direction is in view space (positive y up). Opposite cuts have opposite recoil.
const still = [0, 0, 0];
function accent(page, tick, attack, counter) {
  return definitionOf(actionOf(page)).recoil?.(tick, attack, counter) ?? still;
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
  if (state.done || state.prelude || traitsOf(p.actionId).isCutscene || (!attack && !counter)) return out;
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
  } else if (traitsOf(p.actionId).firesBeam) {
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
