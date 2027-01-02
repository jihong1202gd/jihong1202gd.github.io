import { sources } from '/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js';
import { cloneAsset } from '/docs/ako/integrated-assets.739851dddd01ad6c.js';
import { gltf } from '/docs/ako/asset-library.a714e882da5c3fe1.js';
import { motionFiles } from '/docs/ako/motion-files.f9d8b8b45dc8a002.js';
import { MotionLibrary, RigBindings } from '/docs/ako/runtime/motion-library.22edba5cfbb62537.js';
import { CharacterSource } from '/docs/ako/runtime/character-source.35caccc95e267169.js';
import { MotionPlan } from '/docs/ako/runtime/motion-plan.e5311462717fba23.js';
import { PosePlayer } from '/docs/ako/runtime/pose-player.cf1e4b4ba8bc37d0.js';

// This composition point is shared by the sheet, idle pair and both prototypes.
// A different file layout need only implement model.load() and motions.load(id).
export function createCharacterSource(overrides = {}) {
  return new CharacterSource({
    model: { load: async () => (await gltf('AkoRig')).scene },
    plan: new MotionPlan(),
    motions: new MotionLibrary({ store: sources, files: motionFiles, base: import.meta.url }),
    bindings: new RigBindings(),
    instantiate: cloneAsset,
    player: (root, clips) => new PosePlayer(root, clips),
    ...overrides,
  });
}
export const characters = createCharacterSource();
