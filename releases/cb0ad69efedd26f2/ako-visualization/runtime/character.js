import {sources} from './asset-store.js';
import {cloneAsset} from '../integrated-assets.js';
import {gltf} from '../asset-library.js';
import {motionFiles} from '../motion-files.js';
import {MotionLibrary,RigBindings} from './motion-library.js';
import {CharacterSource} from './character-source.js';
import {MotionPlan} from './motion-plan.js';
import {PosePlayer} from './pose-player.js';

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
