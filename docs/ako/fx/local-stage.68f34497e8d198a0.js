import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
import { releaseLocal } from '/docs/ako/runtime/owned-visuals.311a35030215a51a.js';
import { release } from '/docs/ako/fx/blood-fx.eff6c6cb0d45320c.js';

// A take borrows its template meshes but owns all per-view particle buffers.
export class LocalStage {
  constructor(label, instantiate) {
    this.root = new EffectGroup();
    this.root.name = label;
    this.root.visible = false;
    this.owned = [];
    this.root.userData.instance = (name) => {
      if (!instantiate) throw Error('Missing asset provider for ' + label);
      const item = instantiate(name);
      this.owned.push(item);
      return item;
    };
  }
  async mount(host, build) {
    try {
      this.fx = await build(this.root);
      host.add(this.root);
      return this;
    } catch (e) {
      this.dispose();
      throw e;
    }
  }
  dispose() {
    if (!this.root) return;
    const { root, fx } = this;
    this.root = null;
    root.removeFromParent();
    fx?.release?.();
    if (fx) release(fx.group);
    for (const obj of this.owned) obj.dispose();
    this.owned.length = 0;
    releaseLocal(root);
    const geometry = new Set(),
      materials = new Set();
    root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      else if (o.geometry && !o.isSkinnedMesh) geometry.add(o.geometry);
      if (o.material) for (const m of [].concat(o.material)) materials.add(m);
    });
    for (const g of geometry) g.dispose();
    for (const m of materials) m.dispose();
    root.clear();
  }
}
