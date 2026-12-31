import { sources } from '/docs/ako/runtime/asset-store.js';
import { cloneAsset } from '/docs/ako/integrated-assets.js';
import { gltf } from '/docs/ako/asset-library.js';
import { motionFiles } from '/docs/ako/motion-files.js';
import { MotionLibrary, RigBindings } from '/docs/ako/runtime/motion-library.js';
import { CharacterSource } from '/docs/ako/runtime/character-source.js';
import { MotionPlan } from '/docs/ako/runtime/motion-plan.js';
import { PosePlayer } from '/docs/ako/runtime/pose-player.js';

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
