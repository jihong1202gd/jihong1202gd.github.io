import {sources} from '/docs/ako/runtime/asset-store.8c94baeb3c92b577.js';
import {cloneAsset} from '/docs/ako/integrated-assets.dace7f878a2bfa74.js';
import {gltf} from '/docs/ako/asset-library.88b3d1359bc7abdb.js';
import {motionFiles} from '/docs/ako/motion-files.5ac003550a92e24a.js';
import {MotionLibrary,RigBindings} from '/docs/ako/runtime/motion-library.49bde33f9a274634.js';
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
