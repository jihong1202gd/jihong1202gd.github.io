import { recover } from '/docs/ako/runtime/recovery.0482edb0c67179ea.js';

export const loadingText = {
  loading: '준비 중',
  recovering: '자료를 복구하는 중',
  offline: '연결을 기다리는 중',
  unavailable: '자료를 사용할 수 없어 복구를 기다리는 중',
  ready: '준비 완료',
};

// Preparation never queues an action. A new generation starts from a still frame.
export function preparation(life, root, { prepare, retire, display }) {
  let generation = 0,
    isActive = false,
    isReady = false,
    controller;
  // Ignore a click whose press started while locked, including a long touch
  // released after preparing finished. Document links and close stay usable.
  const blocked = new Set();
  life.on(
    root,
    'pointerdown',
    (event) => {
      if (isReady) blocked.delete(event.pointerId);
      else blocked.add(event.pointerId);
    },
    true
  );
  life.on(root, 'pointercancel', (event) => blocked.delete(event.pointerId), true);
  life.on(
    root,
    'click',
    (event) => {
      if (event.target.closest?.('a,[data-touch-close],[data-pc-close]')) return;
      if (!blocked.delete(event.pointerId)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );
  function status(state, error) {
    isReady = state === 'ready';
    root.dataset.preparation = state;
    root.dataset.ready = String(isReady);
    root.setAttribute('aria-busy', String(!isReady));
    display(state, error);
  }
  function pause() {
    ++generation;
    controller?.abort();
    isActive = false;
    status('loading');
    retire();
  }
  function resume() {
    if (isActive || life.disposed || document.hidden || !root.isConnected) return;
    const ticket = ++generation;
    controller = new AbortController();
    isActive = true;
    const current = () =>
      generation === ticket && !life.disposed && root.isConnected && !document.hidden;
    status('loading');
    const signal = controller.signal;
    void Promise.resolve()
      .then(
        () =>
          current() &&
          recover(
            async () => {
              if (!current()) return;
              try {
                await prepare(current);
                return true;
              } catch (error) {
                if (current()) retire();
                throw error;
              }
            },
            {
              current,
              signal,
              onState: (state, error) => {
                if (current() && state !== 'ready') status(state, error);
              },
            }
          )
      )
      .then((done) => {
        if (done && current()) status('ready');
      });
  }
  function invalidate() {
    if (!isActive || life.disposed) return;
    pause();
    resume();
  }
  return {
    resume,
    pause,
    invalidate,
    get ready() {
      return isReady && isActive && !life.disposed && root.isConnected && !document.hidden;
    },
  };
}

export function requireFrame(view) {
  if (
    !view?.lease.current() ||
    !view.akoRig ||
    !view.integratedEffects ||
    view.canvas.dataset.effectAssetsMissing ||
    view.renderer.getContext().isContextLost()
  )
    throw new Error('3D 장면 준비가 끝나지 않았습니다.');
}

// A failed HTML image keeps rejecting decode() until its source is requested
// again. Leave loaded or in-flight images untouched on subsequent attempts.
export function prepareImage(image) {
  // The active lane needs its hidden source images as well as the first cut.
  // A lazy, display:none image otherwise waits forever for viewport entry.
  if (image.loading === 'lazy') image.loading = 'eager';
  if (image.complete && !image.naturalWidth) image.src = image.currentSrc || image.src;
  return image.decode();
}

export async function bindScene(view, current, scope, page) {
  const [{ attachAkoRig }, { attachIntegratedEffects }] = await Promise.all([
    import('/docs/ako/ako-rig.4ce9ad04455e8cd6.js'),
    import('/docs/ako/integrated-effects.456c42dc2e26e386.js'),
  ]);
  if (!current()) return;
  const settled = await Promise.allSettled([
    attachAkoRig(view, current, scope),
    attachIntegratedEffects(view, page, current),
  ]);
  if (!current()) return;
  for (const outcome of settled) if (outcome.status === 'rejected') throw outcome.reason;
  requireFrame(view);
}

// A controller owns its observers, event listeners and pending asynchronous work.
export class ControllerLife {
  #abort = new AbortController();
  #release = [];
  get disposed() {
    return this.#abort.signal.aborted;
  }
  on(node, name, fn, options = {}) {
    if (typeof options === 'boolean') options = { capture: options };
    node.addEventListener(name, fn, { ...options, signal: this.#abort.signal });
  }
  add(release) {
    if (this.disposed) release();
    else this.#release.push(release);
  }
  observe(observer, node) {
    this.add(() => observer.disconnect());
    if (!this.disposed) observer.observe(node);
  }
  constructor() {
    this.on(window, 'pagehide', (e) => {
      if (!e.persisted) this.dispose();
    });
  }
  dispose() {
    if (this.disposed) return;
    this.#abort.abort();
    for (const fn of this.#release.splice(0).reverse()) fn();
  }
}

export class IdleSession {
  constructor(lengths, hold, fps = 60) {
    this.fps = fps;
    this.start = [0, hold, hold + lengths[1]];
    this.lengths = lengths;
    this.end = this.start[2] + lengths[2];
    this.playing = false;
    this.position = 0;
  }
  sample() {
    const position = this.position;
    const stage = position < this.start[1] ? 0 : position < this.start[2] ? 1 : 2;
    return { position, stage, frame: (position - this.start[stage]) % this.lengths[stage] };
  }
  seek(frame, time) {
    this.position = Math.max(0, Math.min(this.end - 1, Math.floor(frame)));
    this.zero = time - (this.position * 1000) / this.fps;
  }
  play(on, time) {
    this.playing = on;
    if (on) this.seek(this.position, time);
  }
  advance(time) {
    if (!this.playing) return false;
    const frame = Math.floor((Math.max(0, time - this.zero) * this.fps) / 1000) % this.end;
    if (frame === this.position) return false;
    this.position = frame;
    return true;
  }
}

export class ExplanationSession {
  constructor(contact, fps = 24) {
    this.contact = contact;
    this.frameMs = 1000 / fps;
  }
  select(scene, play, time) {
    this.scene = scene;
    this.hasPlayed = play;
    this.playing = play;
    this.frame = 0;
    this.nextAt = time + this.frameMs;
  }
  advance(time) {
    if (!this.playing || time < this.nextAt) return false;
    this.frame++;
    const hold = this.frame === 20 || this.frame === this.contact ? 250 : 0;
    this.nextAt = time + this.frameMs + hold;
    if (this.frame >= this.scene.end) this.playing = false;
    return true;
  }
  pause() {
    this.playing = false;
  }
}

// Delay reclamation across quick scrolls, but stop the clock as soon as
// a panel leaves the viewport. bfcache restores the cursor, not a stale RAF.
export class VisibleLease {
  #timer;
  #active = false;
  constructor(
    life,
    node,
    { threshold = 0.01, protectedView = () => false, resume, pause, release }
  ) {
    const clear = () => {
      clearTimeout(this.#timer);
      this.#timer = undefined;
    };
    this.sync = () => {
      if (life.disposed) return;
      clear();
      if (!document.hidden && (this.#active || protectedView())) resume();
      else {
        pause();
        this.#timer = setTimeout(() => {
          this.#timer = undefined;
          if (!protectedView() && !life.disposed) release();
        }, 1500);
      }
    };
    life.observe(
      new IntersectionObserver(
        (entries) => {
          this.#active = entries.at(-1).isIntersecting;
          this.sync();
        },
        { threshold }
      ),
      node
    );
    life.on(document, 'visibilitychange', this.sync);
    life.on(window, 'pagehide', (event) => {
      if (event.persisted) {
        clear();
        pause();
        if (!protectedView()) release();
      }
    });
    life.on(window, 'pageshow', (event) => {
      if (event.persisted) this.sync();
    });
    life.add(() => {
      clear();
      pause();
      release();
    });
  }
  get visible() {
    return this.#active;
  }
}
