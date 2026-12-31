import { Vector3 } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { LocalStage } from '/docs/ako/fx/local-stage.aa4c123457f07504.js';
import { makeFx as near } from '/docs/ako/fx/idle-near.0ca9b0bb3dd0c0d2.js';
import { makeFx as far } from '/docs/ako/fx/idle-far.32d21ea7b882db69.js';
import { contacts, hipX } from '/docs/ako/fx/idle-dust.477a9b9533388595.js';

// Sample the hand and forearm of the displayed pose, never an independent action.
export async function idleArt(scene, bone, instance, builders = [near, far]) {
  const grip = bone('lefthand'),
    elbow = bone('leftforearm');
  const left = new Vector3(),
    fore = new Vector3(),
    center = new Vector3();
  const handPath = { at: (f, name) => (name === 'LeftHand' ? left : fore).clone() };
  const path = {
    at(f, k) {
      if (k === 'Hips') {
        const i = Math.max(0, Math.min(f * 2, hipX.length - 1)),
          a = Math.floor(i);
        return new Vector3(hipX[a] + (hipX[Math.ceil(i)] - hipX[a]) * (i - a), 0, 0);
      }
      return new Vector3().fromArray(contacts[Math.round((f - 81.6) / 9)]);
    },
  };
  const stages = [];
  try {
    for (const i of [0, 1]) {
      const layer = new LocalStage(i ? 'Idle/Far' : 'Idle/Near', instance);
      stages.push(await layer.mount(scene, (root) => builders[i](root, i ? path : handPath)));
    }
  } catch (e) {
    for (const stage of stages) stage.dispose();
    throw e;
  }
  return {
    roots: stages.map((l) => l.root),
    dispose() {
      for (const l of stages) l.dispose();
    },
    draw(near, f, camera, h, drift) {
      const layer = stages[near ? 0 : 1],
        art = layer.fx;
      for (const l of stages) l.root.visible = l === layer;
      art.clear();
      if (near) {
        left.setFromMatrixPosition(grip.matrixWorld);
        fore.setFromMatrixPosition(elbow.matrixWorld);
        center.copy(left).sub(fore).normalize().multiplyScalar(0.055).add(left);
      }
      art.paint(f, camera, h, drift);
      return near ? center : art.orbs[0].container.position;
    },
  };
}
