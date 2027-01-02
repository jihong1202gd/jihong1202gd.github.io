import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { gltf, texture } from '/docs/ako/asset-library.a714e882da5c3fe1.js';
import { sources as assetStore } from '/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js';
import { shaped, loadForms, bindSurface } from '/docs/ako/tripo-forms.a0c1ec9cca74aa3b.js';

export function loadModel(name) {
  const source = gltf(name);
  if (!shaped[name]) return source;
  return Promise.all([source, loadForms()]).then(([model]) => ({ ...model, effectName: name }));
}
export function loadTexture(name) {
  return texture(name);
}

export function cloneAsset(template) {
  const root = template.clone(true);
  const nodes = new Map(),
    sources = new Map();
  function register(from, to) {
    nodes.set(from, to);
    sources.set(to, from);
    from.children.forEach((child, index) => register(child, to.children[index]));
  }
  register(template, root);
  const materials = new Map();
  const skeletons = new Set();
  root.traverse((node) => {
    const from = sources.get(node);
    if (node.isSkinnedMesh) {
      const skeleton = from.skeleton.clone();
      skeleton.bones = from.skeleton.bones.map((bone) => nodes.get(bone));
      if (skeleton.bones.some((bone) => !bone))
        throw new Error('Missing bone in Ako skinned clone');
      node.bind(skeleton, from.bindMatrix);
      skeletons.add(skeleton);
    }
    if (node.material) {
      const copy = (material) => {
        if (!materials.has(material)) materials.set(material, material.clone());
        return materials.get(material);
      };
      node.material = Array.isArray(node.material) ? node.material.map(copy) : copy(node.material);
    }
  });
  const release = assetStore.retain(template);
  let isDisposed = false;
  return {
    root,
    materials: [...materials.values()],
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      root.removeFromParent();
      for (const material of materials.values()) material.dispose();
      for (const skeleton of skeletons) skeleton.dispose();
      release();
    },
  };
}

export function instantiateModel(gltf) {
  const asset = cloneAsset(gltf.scene);
  const container = new T.Group();
  container.add(asset.root);
  const box = new T.Box3().setFromObject(asset.root);
  const sockets = new Map();
  asset.root.traverse((node) => {
    const key = node.name.replaceAll('.', '');
    const socket = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (
      socket.startsWith('socket') ||
      socket.startsWith('bloodswordgrip') ||
      socket === 'bloodswordtip'
    )
      sockets.set(socket, node);
  });
  const clip = gltf.animations[0];
  const mixer = clip ? new T.AnimationMixer(asset.root) : null;
  if (mixer) mixer.clipAction(clip).setLoop(T.LoopOnce, 1).play().clampWhenFinished = true;
  let phase = NaN;
  const original = {
    container,
    root: asset.root,
    bounds: box,
    sockets,
    setPhase(next) {
      if (!mixer || next === phase) return;
      phase = next;
      const action = mixer.existingAction(clip);
      action.paused = false;
      action.enabled = true;
      mixer.setTime(Math.max(0, Math.min(phase, 0.9999)) * clip.duration);
    },
    dispose() {
      mixer?.stopAllAction();
      mixer?.uncacheRoot(asset.root);
      container.removeFromParent();
      asset.dispose();
    },
  };
  return gltf.effectName ? bindSurface(gltf.effectName, original) : original;
}
