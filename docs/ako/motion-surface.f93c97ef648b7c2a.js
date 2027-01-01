import { preparingRig } from '/docs/ako/runtime/rig-barrier.e6dfd1b820d750f1.js';
import { recover, recoveryDelay } from '/docs/ako/runtime/recovery.0482edb0c67179ea.js';
import { canvasPool } from '/docs/ako/runtime/canvas-pool.0c9fc6a30582eacc.js';

async function openScene(shell, current, mount) {
  const [{ StoryboardView }, { toSceneImpacts }, { renderers }] = await Promise.all([
    import('/docs/ako/storyboard-view.ca9510bf8153792a.js'),
    import('/docs/ako/attack-effects.150ea26d942b8f28.js'),
    import('/docs/ako/runtime/renderer-provider.cdd2a0c343b81058.js'),
  ]);
  if (!current()) return;
  const lease = canvasPool.checkout(shell, renderers);
  const canvas = lease.output ?? lease.renderer.domElement;
  let isBuilt = false;
  try {
    mount(canvas);
    const provider = {
      acquire: () => ({ ...lease, release: (clean) => lease.release(isBuilt && clean) }),
    };
    const scene = new StoryboardView(canvas, {}, provider);
    isBuilt = true;
    return {
      scene,
      paint: (state, read, impacts) => scene.paint(state, read, toSceneImpacts(impacts)),
    };
  } catch (error) {
    lease.release(false);
    throw error;
  }
}

const defaults = {
  rig: async (view, page, current) =>
    (await import('/docs/ako/ako-rig.b359f3f2faa2563a.js')).attachAkoRig(view, current, page),
  effects: async (view, page, current) =>
    (await import('/docs/ako/integrated-effects.51a9c11cd71ecbd7.js')).attachIntegratedEffects(view, page, current),
  prepare: async (view, page, current) =>
    (await import('/docs/ako/runtime/preparation.e812f2460a7a840b.js')).prepareSurface(
      view,
      page,
      current
    ),
};

export class MotionSurface {
  #template;
  #lease;
  #generation = 0;
  #services;
  #scope;
  #attempt;
  #onLoss;
  #busy = false;
  #timer;
  #failures = 0;
  constructor(canvas, page, refresh, open = openScene, services = defaults) {
    this.#template = canvas.cloneNode(false);
    this.canvas = canvas;
    this.page = page;
    this.refresh = refresh;
    this.open = open;
    this.#services = services;
    this.state = 'idle';
  }
  get view() {
    return this.#lease?.scene;
  }
  get preparing() {
    return !this.available;
  }
  get available() {
    return !!this.view && !this.#busy && this.state === 'ready';
  }
  get scope() {
    return this.#scope;
  }
  #mark(state, error) {
    this.state = state;
    const data = this.canvas.dataset;
    data.preparation = state;
    data.routeKey = this.#scope?.key ?? String(this.page);
    if (error) data.lastFailure = String(error.status || error.code || 'resource');
    if (state === 'ready') delete data.lastFailure;
    this.onState?.(state);
  }
  syncPreview() {}
  // Discard the previous permission synchronously, even on a rapid A→B→A.
  select(scope) {
    if (
      this.#scope?.route === scope.route &&
      this.#scope?.key === scope.key &&
      this.state !== 'idle'
    )
      return;
    this.release();
    this.#scope = scope;
    void this.acquire();
  }
  async acquire() {
    if (this.#busy || this.#lease) return;
    this.#busy = true;
    const epoch = ++this.#generation;
    const controller = (this.#attempt = new AbortController());
    const current = () => epoch === this.#generation && !controller.signal.aborted;
    const scope = this.#scope ?? this.page;
    const signal = controller.signal;
    const shell = this.canvas;
    const mount = (canvas) => {
      if (!current()) return;
      if (canvas !== this.canvas) this.canvas.removeEventListener('webglcontextlost', this.#onLoss);
      this.canvas = canvas;
      if (canvas.style) canvas.style.visibility = 'hidden';
      Object.assign(canvas.dataset, {
        akoRig: 'loading',
        integratedEffects: 'loading',
        preparation: 'loading',
      });
      canvas.addEventListener('webglcontextlost', this.#onLoss);
    };
    this.#onLoss = (event) => {
      event.preventDefault();
      if (current()) this.invalidate(Object.assign(Error('Context lost'), { code: 'gpu' }));
    };
    mount(shell);
    this.#mark('loading');
    try {
      const lease = await this.open(shell, current, mount);
      if (!current()) {
        lease?.scene.dispose();
        return;
      }
      this.#lease = lease;
      const view = lease.scene,
        canvas = this.canvas;
      if (view.enemyLabels) view.enemyLabels.hidden = true;
      const layout = canvas.parentElement;
      if (layout?.clientWidth && layout.clientHeight)
        view.resize(layout.clientWidth, layout.clientHeight);
      const attach = async (start) =>
        recover(
          async () => {
            const ok = await start(view, scope, current);
            if (current() && !ok) throw Error('Required layer unavailable');
            return ok;
          },
          {
            current,
            signal,
            onState: (state, err) => {
              if (current() && !['ready', 'loading'].includes(state)) this.#mark(state, err);
            },
          }
        );
      const body = preparingRig(view, attach(this.#services.rig));
      await Promise.all([body, attach(this.#services.effects)]);
      if (!current()) return;
      this.#mark('preparing');
      await this.#services.prepare(view, scope, current);
      if (!current()) return;
      if (view.renderer?.getContext().isContextLost() || view.lease?.current() === false)
        throw Object.assign(Error('Renderer lost'), { code: 'gpu' });
      const packet = this.preview?.();
      if (packet) {
        const { route, state, time } = packet;
        if (scope.route && route !== scope.route) throw Error('Stale rendering plan');
        const read = state.prelude
          ? (local) => route.read(time.cursorF - state.f + local)
          : route.read;
        view.paint(state, read, [], 'warm');
      }
      if (!current()) return;
      this.#busy = false;
      this.state = 'ready';
      // This remains one synchronous commit. No frame is visible between presenters.
      this.refresh(true);
      if (!current()) return;
      canvas.dataset.akoRig = canvas.dataset.integratedEffects = 'ready';
      if (canvas.style) canvas.style.visibility = this.#template.style?.visibility ?? '';
      this.#mark('ready');
      this.#failures = 0;
    } catch (error) {
      if (current()) this.invalidate(error);
    }
  }
  invalidate(error) {
    const scope = this.#scope;
    this.release(false);
    this.#scope = scope;
    const token = this.#generation;
    this.#mark('recovering', error);
    this.canvas.dataset.akoRig = this.canvas.dataset.integratedEffects = 'loading';
    this.#timer = setTimeout(
      () => {
        if (token === this.#generation) void this.acquire();
      },
      recoveryDelay(error, this.#failures++)
    );
  }
  paint(...args) {
    if (this.available) this.#lease.paint(...args);
  }
  diagramPose(...args) {
    return this.available ? this.view.proxy.diagramPose(...args) : undefined;
  }
  diagramTrails() {
    return this.available ? this.view.proxy.diagramTrails() : undefined;
  }
  motionTrace(...args) {
    return this.available ? this.view.proxy.motionTrace(...args) : undefined;
  }
  resize(...args) {
    if (this.available) this.view.resize(...args);
  }
  resetActors() {
    if (this.available) this.view.resetActors();
  }
  release(reset = true) {
    ++this.#generation;
    clearTimeout(this.#timer);
    this.#attempt?.abort();
    this.#attempt = undefined;
    this.#busy = false;
    this.state = 'idle';
    this.#scope = undefined;
    if (reset) this.#failures = 0;
    const canvas = this.canvas;
    if (this.#onLoss) canvas.removeEventListener('webglcontextlost', this.#onLoss);
    this.#onLoss = undefined;
    const view = this.view;
    this.#lease = undefined;
    if (view || canvas.dataset.akoRig) {
      const replacement = this.#template.cloneNode(false);
      canvas.replaceWith(replacement);
      this.canvas = replacement;
    }
    view?.dispose();
  }
}
