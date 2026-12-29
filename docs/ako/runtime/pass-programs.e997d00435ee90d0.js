import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

const casts = {
  [T.FrontSide]: T.BackSide,
  [T.BackSide]: T.FrontSide,
  [T.DoubleSide]: T.DoubleSide,
};

// Three builds the programs of a shadow map only when it first draws one, and
// the page waits for each in turn. Asking for the same programs beforehand lets
// the driver build them together with the rest.
export class ShadowPrograms {
  // Lives as long as the scene: a program without a material is deleted.
  #plain = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  constructor(renderer) {
    this.renderer = renderer;
  }
  // Three dresses the depth material like the visible one before each draw, and
  // the program depends on it.
  #dress(depth, source) {
    depth.side = source.shadowSide ?? casts[source.side];
    depth.map = source.map;
    depth.alphaMap = source.alphaMap;
    depth.alphaTest = source.alphaTest;
    return depth;
  }
  compile(scene, camera) {
    const lights = new T.Scene(),
      target = new T.WebGLRenderTarget(2, 2),
      previous = this.renderer.getRenderTarget();
    // Only borrowed: a node may have one parent, so skip add().
    scene.traverseVisible((node) => {
      if (node.isLight) lights.children.push(node);
    });
    this.renderer.setRenderTarget(target);
    try {
      scene.traverse((node) => {
        if (!node.isMesh || !node.castShadow) return;
        const own = node.material;
        try {
          for (const source of [].concat(own)) {
            node.material = this.#dress(node.customDepthMaterial ?? this.#plain, source);
            this.renderer.compile(node, camera, lights);
          }
        } finally {
          node.material = own;
        }
      });
    } finally {
      lights.children.length = 0;
      this.renderer.setRenderTarget(previous);
      target.dispose();
    }
  }
  dispose() {
    this.#plain.dispose();
  }
}
