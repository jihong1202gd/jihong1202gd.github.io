import { mirrorTarget } from '/docs/ako/runtime/mirror-target.bd983d51f52a84c4.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Render the reflected view at a bounded resolution. The camera below
// the floor has its vertical axis flipped back to keep face culling valid.
export function wetFloor(renderer, scene, select, idle = false) {
  const exact = renderer.render.bind(renderer);
  const wet = scene.userData.contiWet;
  const rt = mirrorTarget({
    depthBuffer: true,
    generateMipmaps: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  });
  const mirror = new T.PerspectiveCamera(),
    flip = new T.Matrix4().makeScale(1, -1, 1);
  const dim = new T.Vector2(),
    prior = new T.Color();
  const hidden = [],
    keep = new Set();
  mirror.matrixAutoUpdate = false;
  mirror.userData.akoReflection = true;
  const draw = (camera) => {
    wet.wetGain.value = 0;
    if (camera.position.y <= 0.08 || renderer.getRenderTarget()) return;
    keep.clear();
    hidden.length = 0;
    const list = select();
    for (let el of list) {
      if (!el?.visible) continue;
      while (el.parent && el.parent !== scene) el = el.parent;
      if (el.parent === scene) keep.add(el);
    }
    if (!keep.size) return;
    renderer.getDrawingBufferSize(dim);
    const k = Math.min(0.45, (idle ? 240 : 384) / dim.x, 228 / dim.y);
    rt.setSize(Math.max(2, Math.round(dim.x * k)), Math.max(2, Math.round(dim.y * k)));
    wet.wetPixel.value.set(1 / rt.width, 1 / rt.height);
    camera.updateMatrixWorld();
    mirror.matrix.copy(flip).multiply(camera.matrixWorld).multiply(flip);
    mirror.matrix.decompose(mirror.position, mirror.quaternion, mirror.scale);
    mirror.near = camera.near;
    mirror.far = camera.far;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrix.elements[9] *= -1;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    mirror.updateMatrixWorld(true);
    const background = scene.background,
      alpha = renderer.getClearAlpha(),
      shadows = renderer.shadowMap.autoUpdate;
    renderer.getClearColor(prior);
    try {
      for (const el of scene.children) {
        if (!el.visible || el.isLight || keep.has(el)) continue;
        el.visible = false;
        hidden.push(el);
      }
      renderer.shadowMap.autoUpdate = false;
      scene.background = null;
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(rt);
      exact(scene, mirror);
    } finally {
      renderer.setRenderTarget(null);
      renderer.setClearColor(prior, alpha);
      scene.background = background;
      renderer.shadowMap.autoUpdate = shadows;
      for (const el of hidden) el.visible = true;
    }
    wet.wetScene.value = rt.texture;
    wet.wetGain.value = idle ? 0.88 : 1;
  };
  let hasFinished = false;
  return {
    draw,
    dispose() {
      if (hasFinished) return;
      hasFinished = true;
      rt.dispose();
      wet.wetScene.value = null;
    },
  };
}
