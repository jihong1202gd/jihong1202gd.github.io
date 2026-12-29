import { ShadowPrograms } from '/docs/ako/runtime/pass-programs.e997d00435ee90d0.js';
import { FirstDraws } from '/docs/ako/runtime/first-draws.4120671d6aaf765d.js';

// WebGL resources are local to their canvas. A returned lease cannot draw
// into a new generation, even when the browser later restores its context.
export class RenderPool {
  constructor() {
    this.leases = new Map();
    this.sequence = 0;
    this.peak = 0;
  }
  acquire(canvas) {
    const generation = ++this.sequence;
    this.leases.set(canvas, generation);
    this.peak = Math.max(this.peak, this.leases.size);
    const current = () => this.leases.get(canvas) === generation;
    return {
      generation,
      current,
      release: () => {
        if (current()) this.leases.delete(canvas);
      },
    };
  }
  stats() {
    return { views: this.leases.size, peak: this.peak, generations: this.sequence };
  }
}
export const renderPool = new RenderPool();

export class RenderPasses {
  constructor(view, reflection, optics) {
    this.view = view;
    this.reflection = reflection;
    this.optics = optics;
  }
  // Submit the programs the passes own: shadows and the lens. The scene's
  // materials belong to whoever prepares that scene.
  compile() {
    const v = this.view;
    if (!v || !v.lease.current()) return;
    (this.shadows ??= new ShadowPrograms(v.renderer)).compile(v.scene, v.camera);
    this.optics?.compile();
  }
  // While warming, draw only what this scene has not drawn before.
  draw(state, warming = false) {
    const v = this.view;
    if (!v || !v.lease.current() || v.renderer.getContext().isContextLost()) return;
    v.focus();
    v.hooks?.beforeRender?.(v, v.scene, v.camera, state);
    if (!v.lease.current()) return;
    const first = warming && (this.first ??= new FirstDraws(v.scene, v.renderer)).only();
    // Reflection and color differ only in camera and visibility. Share the
    // transform pass. Warm-up can move/hide objects and keeps standard updates.
    const scene = v.scene,
      share = !warming && this.reflection && scene.matrixWorldAutoUpdate;
    if (share) {
      scene.updateMatrixWorld();
      scene.matrixWorldAutoUpdate = false;
    }
    try {
      if (first) first.sketch();
      this.reflection?.draw(v.camera);
      if (first) first.full();
      v.renderer.render(v.scene, v.camera);
    } finally {
      if (share) scene.matrixWorldAutoUpdate = true;
      if (first) first.restore();
    }
    // The lens always runs the same programs. One warm pass covers them.
    if (warming && this.lensReady) return;
    this.optics?.apply(v.camera, state, v.integratedEffects);
    if (!warming) v.lease.present?.();
    this.lensReady = true;
  }
  dispose() {
    const v = this.view;
    if (!v) return;
    this.view = null;
    let isClean = false;
    try {
      v.integratedEffects?.dispose();
      v.akoRig?.dispose();
      v.enemyLabels?.remove();
      this.shadows?.dispose();
      this.optics?.dispose();
      this.reflection?.dispose();
      // Shared templates were detached by the two owners above.
      const resources = new Set();
      v.scene?.traverse((node) => {
        if (node.shadow?.dispose) resources.add(node.shadow);
        if (node.geometry) resources.add(node.geometry);
        for (const material of [].concat(node.material || [])) {
          if (material.map) resources.add(material.map);
          resources.add(material);
        }
      });
      for (const r of resources) r.dispose();
      v.scene?.clear();
      isClean = true;
    } finally {
      v.lease.release(isClean);
    }
  }
}
