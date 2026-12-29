import { passed, submitFence } from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import { WebGLRenderer } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { breathe } from '/docs/ako/runtime/breathe.3b2d51f6ab65edd4.js';

const pause = () => new Promise((resolve) => setTimeout(resolve, 4));

// What a scene sees as its canvas. Pixels live in the one context below and
// leave as a bitmap in the same task that drew them.
export class StageSurface extends EventTarget {
  dataset = {};
  width = 1;
  height = 1;
  #stage;
  constructor(stage, kind) {
    super();
    this.#stage = stage;
    this.kind = kind;
  }
  // Between two pieces of preparation.
  turn = () => this.#stage.turn(this);
  transferToImageBitmap() {
    return this.#stage.capture();
  }
}

// WebGL textures and programs cannot cross contexts. Every scene in this
// worker therefore draws through one renderer, so a model is uploaded once
// however many pages are prepared.
export class SharedStage {
  #renderer;
  #canvas;
  #leases = new Set();
  #size = '';
  constructor(create = (canvas) => new WebGLRenderer({ canvas, antialias: true })) {
    this.create = create;
  }
  get renderer() {
    return this.#renderer;
  }
  get scenes() {
    return this.#leases.size;
  }
  surface(kind) {
    return new StageSurface(this, kind);
  }
  // The page being read gets most turns. Other pages keep moving behind it.
  #front = null;
  #preparing = new Set();
  #meleeThrough = 0;
  prefer(kind) {
    this.#front = kind;
    if (kind !== 'combat') this.#meleeThrough = 0;
  }
  meleeBusy(active) {
    this.#meleeThrough = active && this.#front === 'combat' ? performance.now() + 160 : 0;
  }
  get holdBlink() {
    return this.#front === 'combat' && performance.now() < this.#meleeThrough;
  }
  async blinkTurn(valid) {
    while (this.holdBlink && valid()) await new Promise((done) => setTimeout(done, 8));
  }
  begin(kind) {
    this.#preparing.add(kind);
  }
  finish(kind) {
    this.#preparing.delete(kind);
  }
  #resumed = new Map();
  #behind(kind) {
    return this.#front !== kind && this.#preparing.has(this.#front);
  }
  // One context has one GPU queue. A page behind the reader always submits a
  // single piece and lets it finish, so a page turn never finds a long queue.
  // While the page being read is not on screen yet, it also leaves a gap in
  // proportion to what the piece cost.
  async turn({ kind }) {
    await breathe();
    if (this.#front !== kind && this.#leases.size > 1) {
      const began = this.#resumed.get(kind) ?? performance.now();
      await this.#drain();
      const now = performance.now(),
        until = now + Math.min((now - began) * 4, 6000);
      while (this.#behind(kind) && performance.now() < until) await pause();
    } else {
      // The page being read keeps the GPU busy with two pieces at most. The
      // reader may leave it at any time, and the next page must not queue.
      const last = this.#sent.get(kind);
      this.#sent.set(kind, this.#fence());
      await this.#passed(last);
    }
    if (kind === 'blink' && this.holdBlink) await this.blinkTurn(() => !!this.#renderer);
    this.#resumed.set(kind, performance.now());
  }
  #sent = new Map();
  #fence() {
    const gl = this.#renderer?.getContext();
    if (!gl || gl.isContextLost()) return null;
    const sync = submitFence(gl);
    return sync && { gl, sync };
  }
  async #passed(fence) {
    if (fence) await passed(fence.gl, fence.sync);
  }
  #drain() {
    return this.#passed(this.#fence());
  }
  capture() {
    return this.#canvas.transferToImageBitmap();
  }
  #open() {
    if (this.#renderer && !this.#renderer.getContext().isContextLost()) return this.#renderer;
    const canvas = new OffscreenCanvas(16, 16);
    const renderer = this.create(canvas);
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (this.#renderer !== renderer) return;
      this.#renderer = this.#canvas = null;
      this.onLost?.();
      // Each scene decides how to recover. The next acquire opens a new context.
      for (const lease of [...this.#leases])
        lease.surface.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    });
    this.#canvas = canvas;
    this.#renderer = renderer;
    this.#size = '';
    return renderer;
  }
  acquire({ canvas: surface }) {
    const renderer = this.#open(),
      record = { surface };
    let isLive = true;
    this.#leases.add(record);
    return {
      renderer,
      current: () => isLive && this.#renderer === renderer,
      // Scenes take turns. Restore this one's drawing buffer before it draws.
      focus: (width, height, ratio = 1) => {
        if (!isLive || this.#renderer !== renderer) return;
        renderer.setRenderTarget(null);
        const size = width + 'x' + height + '@' + ratio;
        if (size !== this.#size) {
          if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
          renderer.setSize(width, height, false);
          this.#size = size;
        }
        surface.width = this.#canvas.width;
        surface.height = this.#canvas.height;
      },
      release: () => {
        isLive = false;
        this.#leases.delete(record);
      },
    };
  }
  close() {
    const renderer = this.#renderer;
    this.#renderer = this.#canvas = null;
    this.#leases.clear();
    if (!renderer) return;
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }
}
