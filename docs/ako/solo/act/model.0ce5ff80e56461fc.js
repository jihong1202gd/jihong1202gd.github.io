// The actors live for the page lifetime. Each keeps its own bones and materials.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { gltf } from '/docs/ako/asset-library.5637fbac6f498b36.js';
import { cloneAsset } from '/docs/ako/integrated-assets.76636ebc82be3cf4.js';
import { installSourceSkin } from '/docs/ako/authored-motion.d1c0e0854e76aa42.js';
export { T };
// root: 미터 단위. +Z가 앞, +X가 아코의 왼쪽, 바닥은 y=0.
export async function makeActor() {
  const [body, weapon] = await Promise.all([gltf('AkoRig'), gltf('BloodSword')]);
  const model = cloneAsset(body.scene).root,
    sword = cloneAsset(weapon.scene).root;
  installSourceSkin(model);
  model.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
  });
  const root = new T.Group(),
    align = new T.Group();
  root.add(align);
  align.add(model);
  model.updateWorldMatrix(true, true);
  const bones = {};
  model.traverse((n) => {
    if (n.isBone || /Control/.test(n.name))
      bones[n.name.replace(/[^A-Za-z0-9_]/g, '').replace(/^mixamorig/, '')] = n;
  });
  const at = (n) => bones[n].getWorldPosition(new T.Vector3());
  const front = at('LeftToeBase')
    .sub(at('LeftFoot'))
    .add(at('RightToeBase').sub(at('RightFoot')));
  align.rotation.y = -Math.atan2(front.x, front.z);
  align.updateWorldMatrix(true, true);
  const box = new T.Box3().setFromObject(model),
    hip = at('Hips'),
    scale = 1.86 / (box.max.y - box.min.y);
  align.scale.setScalar(scale);
  align.position.set(-hip.x * scale, -box.min.y * scale + 0.008, -hip.z * scale);
  root.updateWorldMatrix(true, true);
  sword.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.frustumCulled = false;
    }
  });
  const blade = new T.Group();
  blade.add(sword);
  return { root, align, model, bones, blade, scale, ground: align.position.y };
}
