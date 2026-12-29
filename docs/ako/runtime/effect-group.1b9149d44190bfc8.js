import { Group } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Private scene subtrees only. Hidden templates and pooled effects are not
// inputs to gameplay. The first visible update forces their whole subtree,
// including on a backward seek. Explicit point queries still use Three.js.
export class EffectGroup extends Group {
  updateMatrixWorld() {
    if (!this.visible) {
      this.matrixWorldNeedsUpdate = true;
      return;
    }
    super.updateWorldMatrix(false, false, true);
    for (const child of this.children) if (child.visible) child.updateMatrixWorld(true);
  }
}
