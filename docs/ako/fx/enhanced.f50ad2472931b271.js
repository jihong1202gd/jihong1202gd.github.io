import { attachSkills } from '/docs/ako/skilltakes/index.03a97c7fc8b7f9b2.js';
import { projectContact } from '/docs/ako/fx/contact-space.e1c26b7167688bb3.js';
import { makeVanish } from '/docs/ako/fx/reform.76f9a555f1fea32e.js';
import { VANISH } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';

// The locomotion and the ground fog use one timeline even on a direct seek.
// The camera, rig and actual projected models are supplied by this scene.
export async function attachEnhanced(view, pages, sources, scope) {
  const selected = pages.filter((p) => [30, 31, 32].includes(p));
  const ids = [];
  if (selected.includes(30) && scope?.hits !== 1) ids.push('Boulder');
  if (selected.includes(31)) ids.push('BloodDrill');
  if (selected.includes(32)) ids.push('BloodRose');
  const art = await attachSkills(view, {
    skillPages: selected,
    project: projectContact,
    instance: sources.instance,
    definitions: [
      [
        selected[0],
        'sk6',
        ids,
        () =>
          Promise.all([
            import('/docs/ako/skilltakes/sk6-fx.a1480f7e35f9d0ab.js'),
            import('/docs/ako/skilltakes/sk6-track.83b9f4c64a902a9e.js'),
          ]),
      ],
    ],
  });
  let mist,
    stamp,
    isObscured = false;
  try {
    if (selected.includes(31) && scope?.hits !== 1) {
      mist = await makeVanish(view, (e) => e);
      mist.group.visible = false;
    }
  } catch (error) {
    art.dispose();
    throw error;
  }
  function reset() {
    if (isObscured) {
      mist.body(null);
      mist.group.visible = false;
      isObscured = false;
    }
  }
  // Keep the actual volume. The imported effects own the decorative strokes.
  const coverage = Object.freeze({ volumeOnly: true });
  return {
    before: reset,
    presentation: (s) => (s.imported?.kind === 'sk6' ? coverage : null),
    draw(s, read) {
      art.draw(s);
      const take = s.imported;
      if (!mist || s.akoHidden || take?.kind !== 'sk6' || take.step !== 4) return;
      const n = take.takeFrame - VANISH;
      if (n < 0 || n > 24) return;
      const id = 12,
        clock = s.cycleFrame ?? s.f,
        start = clock - n;
      const gen = (s.live?.combat?.motion ?? s.live?.combat?.outgoing)?.execution;
      const serial = [s.motionCycle, s.mode.id, start, gen, s.actor.yaw.toFixed(3)].join('/');
      if (stamp !== serial) {
        mist.release(id);
        stamp = serial;
      }
      if (!mist.clouds[id]?.[8]) {
        const frames = [2, 8].map((j) => read?.(start + j));
        if (frames.every((x) => x?.imported?.step === 4)) {
          let j = 0;
          view.akoRig.sampleAuthored(s, frames, () => mist.capture(id, [2, 8][j++]));
        }
        for (const f of [2, 8]) if (!mist.clouds[id]?.[f]) mist.capture(id, f);
      }
      const at = { i: id, n };
      mist.group.visible = true;
      isObscured = true;
      mist.body(at);
      mist.paint(at);
    },
    dispose() {
      reset();
      mist?.dispose();
      art.dispose();
    },
  };
}
