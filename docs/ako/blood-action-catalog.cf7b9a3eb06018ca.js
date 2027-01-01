import { definitionOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import { incomingRanged, held } from '/docs/ako/actions/material.c4689841b38e2e60.js';
// One material can outlive a view, a mesh and a shape. These are visual cues
// in local action frames; the combat rules remain the sole source of hits.
export const bladeSize = 0.6126542901234567;
const clamp = (t) => Math.min(1, Math.max(0, t));
const ramp = (f, a, b) => {
  const t = clamp((f - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export class MaterialLifecycle {
  sample(cue) {
    if (!cue) return null;
    const { frame: f, assemble, release } = cue;
    if (assemble && f < assemble[0]) return { ...cue, phase: 'waiting', fill: 0 };
    if (assemble && f < assemble[1]) {
      const residual = cue.residual ?? 0;
      return { ...cue, phase: 'gather', fill: residual + (1 - residual) * ramp(f, ...assemble) };
    }
    if (!release || f < release[0]) return { ...cue, phase: 'solid', fill: 1 };
    if (f < release[1]) return { ...cue, phase: 'scatter', fill: 1 - ramp(f, ...release) };
    return { ...cue, phase: 'mist', fill: 0 };
  }
}



function orbit(s, { slot = 0 }) {
  const id = 'orbit-' + slot;
  const f = s.f;
  if (s.p.actionId === 'stance')
    return incomingRanged(s) ? held(f, null, [0, 13], id) : held(f, [30, 40], null, id);
  if (s.p.actionId === 'ranged.5')
    return f < 7 ? held(f, null, [0, 7], id) : held(f, [s.mode.end - 10, s.mode.end], null, id);
  const first = s.p.actionId === 'ranged.12' ? 0 : 2;
  const attack = s.p.attacks.slice(0, s.mode.n === 2 ? 2 : 1)[slot - first];
  const returning = attack && f >= attack.cancel;
  const draining =
    attack && first === 2 && f < attack.cancel ? [attack.cancel - 3, attack.cancel] : null;
  // Empty orbit slots replenish from a small nucleus, including on the
  // exact cancel frame. The firing orb itself still expends its own mass.
  return {
    ...held(f, returning ? [attack.cancel, attack.cancel + 4] : null, draining, id),
    residual: 0.34,
  };
}

const shapes = {
  // The opening veil is already present on the first visible frame.
  AkoParasol: (s) => {
    // The opening support actor has the screen to herself through cycle 3F.
    const entry = s.entrySupport ? 4 : 0;
    return {
      ...held(s.f, [entry - 1, entry + 9], [s.p.cuts[3] - 10, s.p.cuts[3] - 1], 'parasol'),
      mistPoints: 150,
      mistSpan: 0.59,
    };
  },
  Candelabrum: (s) => ({
    ...held(s.f, [s.p.cuts[1] - 1, s.p.cuts[1] + 9], [s.p.end - 13, s.p.end - 4], 'candelabrum'),
    mistPoints: 39,
  }),
  BloodSword: (s, props) => definitionOf(s.p.actionId).material?.blade?.(s, props),
  BloodHeart: (s) => definitionOf(s.p.actionId).material?.heart?.(s),
  BloodWhip: (s) => held(s.f, [4, 13], s.motionEnd === 30 ? [27, 30] : [31, 42]),
  BloodOrbIdle: orbit,
  BloodOrbThrown: (s, props) =>
    s.p.actionId === 'counter'
      ? held(s.f, [props.release - 10, props.release], null, 'counter')
      : orbit(s, props),
  BloodOrbPressure: (s, props) => (s.p.actionId === 'resonance' ? held(s.f, [0, 10]) : orbit(s, props)),
  BloodOrbBomb: (s) => held(s.f, [0, 8], [66, 70], 'orbit-combined'),
  BloodClaws: (s, { index }) => held(s.f, [5, 18], [30, 36], 'paw-' + index),
  ThornTether: (s, { release }) => held(s.f, [36, 43], [release, release + 5], 'tether'),
  BloodDrill: (s) => held(s.f, [9, 29], [40, 50], 'drill'),
  DrillSpiral: (s) => held(s.f, [12, 30], [40, 50], 'helix'),
  RoseThornSpiral: (s) =>
    s.p.actionId === 'outro' ? held(s.f, [15, 23], [51, 59], 'stem') : held(s.f, [0, 9], [29, 34], 'stem'),
  BloodRose: (s, { index, start }) =>
    index == null
      ? held(s.f, [56, 61], [62, 66], 'flower')
      : held(s.f, [start, start + 5], s.p.actionId === 'outro' ? [53, 59] : [30, 34], 'bud-' + index),
};

export class BloodActionCatalog {
  // Emission marks are action-local and sampled independently of render order.
  // A released particle never needs to look up the current owner of a prop.
  aftermath(state) {
    const marks = definitionOf(state.p.actionId).material?.residue?.(state) ?? [];
    return marks.filter((m) => state.f >= m.birth && state.f < m.birth + m.life);
  }
  cue(state, name, props = {}) {
    return shapes[name]?.(state, props) ?? null;
  }
}

