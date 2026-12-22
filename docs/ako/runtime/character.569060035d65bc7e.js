import {sources} from '/docs/ako/runtime/asset-store.84324c35bfe7ea34.js';
import {cloneAsset} from '/docs/ako/integrated-assets.bebbeb761ea74c72.js';
import {gltf} from '/docs/ako/asset-library.92390cba89e8bb62.js';
import {motionFiles} from '/docs/ako/motion-files.b8e74ca8e61118f7.js';
import {MotionLibrary,RigBindings} from '/docs/ako/runtime/motion-library.87e6ed3cc6e23f6a.js';
import {CharacterSource} from '/docs/ako/runtime/character-source.2cd0a09534cad65e.js';
import {MotionPlan} from '/docs/ako/runtime/motion-plan.68ef681e1de8ca74.js';
import {PosePlayer} from '/docs/ako/runtime/pose-player.2168a38c292d732f.js';

// This composition point is shared by the sheet, idle pair and both prototypes.
// A different file layout need only implement model.load() and motions.load(id).
export function createCharacterSource(overrides={}){
  return new CharacterSource({
    model:{load:async()=> (await gltf('AkoRig')).scene},
    plan:new MotionPlan(),
    motions:new MotionLibrary({store:sources,files:motionFiles,
      base:import.meta.url}),
    bindings:new RigBindings(),
    instantiate:cloneAsset,
    player:(root,clips)=>new PosePlayer(root,clips),
    ...overrides
  });
}
export const characters=createCharacterSource();
