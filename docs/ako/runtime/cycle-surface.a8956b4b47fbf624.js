import { actionOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { FrameWindow } from '/docs/ako/runtime/frame-window.75725b62747294ee.js';
import { SurfaceAdapter } from '/docs/ako/runtime/surface-adapter.36981336d233eb23.js';
import { MotionSurface } from '/docs/ako/motion-surface.9aa6d907a10558f2.js';
import { makeLabels, placeLabels } from '/docs/ako/runtime/enemy-labels.ee39e684134d1845.js';
import { cycleWorkers } from '/docs/ako/runtime/cycle-channel.d82fa11a00183de3.js';
import { recoveryDelay } from '/docs/ako/runtime/recovery.0482edb0c67179ea.js';

export function createSurface(canvas, page, refresh, open, diagrams) {
  if (open || !cycleWorkers.supported)
    return new SurfaceAdapter(new MotionSurface(canvas, page, refresh, open));
  const backend = new CycleSurface(canvas, page, refresh);
  backend.diagrams = diagrams;
  const surface = new SurfaceAdapter(backend);
  backend.fallbackTo = (shell, scope) =>
    surface.use(new MotionSurface(shell, page, refresh)).select(scope);
  return surface;
}

class CycleSurface {
  constructor(canvas, page, refresh) {
    this.page = page;
    this.canvas = canvas;
    this.template = canvas.cloneNode(false);
    this.refresh = refresh;
    this.state = 'idle';
    this.revision = this.failures = 0;
    this.window = new FrameWindow(this);
    this.labels = makeLabels(canvas);
    // Match the unscaled paper slot when mobile display:none hides its size.
    this.width = actionOf(page) === 'rotation' ? 542 : 540;
    this.height = actionOf(page) === 'rotation' ? 244 : 243;
  }
  get receipt() {
    return this.last;
  }
  get preparing() {
    return !this.available;
  }
  get available() {
    return this.state === 'ready';
  }
  mark(state) {
    this.state = state;
    this.canvas.dataset.preparation = state;
    this.onState?.(state);
  }
  select(scope) {
    if (this.scope?.route === scope.route && this.state !== 'idle') return;
    this.scope = scope;
    this.aux = this.diagrams?.();
    this.stopQueue();
    this.failures = 0;
    this.acquire();
  }
  acquire(dedicated = false) {
    const { canvas, scope } = this;
    this.aux?.open();
    canvas.style.visibility = 'hidden';
    this.labels.hidden = true;
    Object.assign(canvas.dataset, {
      preparation: 'loading',
      routeKey: scope.key,
      akoRig: 'loading',
      integratedEffects: 'loading',
    });
    this.mark('loading');
    try {
      this.lane ??= dedicated ? cycleWorkers.dedicated() : cycleWorkers.take();
      const lane = this.lane;
      lane.message = (m) => {
        if (lane !== this.lane) {
          m.bitmap?.close();
          return;
        }
        try {
          this.accept(m);
        } catch (e) {
          m.bitmap?.close();
          this.invalidate(e);
        }
      };
      const parent = canvas.parentElement;
      if (parent.clientWidth && parent.clientHeight)
        this.resize(parent.clientWidth, parent.clientHeight);
      this.request({ packet: this.preview(), initial: true });
    } catch (error) {
      this.fallback(error);
    }
  }
  fallback(error) {
    const scope = this.scope;
    console.warn('[ako-worker] fallback', error?.message);
    this.release(false);
    this.labels.remove();
    const canvas = this.template.cloneNode(false);
    this.canvas.replaceWith(canvas);
    this.canvas = canvas;
    this.fallbackTo(canvas, scope);
  }
  stopQueue() {
    this.window.reset();
    ++this.revision;
    clearTimeout(this.timer);
    this.inflight = this.next = this.last = null;
  }
  release(reuse = true) {
    this.stopQueue();
    if (this.lane) {
      if (reuse) cycleWorkers.park(this.lane);
      else this.lane.close();
    }
    this.lane = null;
    this.aux?.close();
    this.scope = undefined;
    this.state = 'idle';
    this.labels.hidden = true;
    this.canvas.style.visibility = 'hidden';
    this.canvas.width = 1;
    this.canvas.height = 1;
    // Resizing alone leaves the last picture with the canvas.
    this.display?.transferFromImageBitmap(null);
    this.display = undefined;
    this.canvas.dataset.preparation = 'idle';
  }
  invalidate(error) {
    console.warn('[ako-worker]', error.stack || error.message);
    const scope = this.scope;
    this.release(false);
    this.scope = scope;
    this.canvas.dataset.lastFailure = String(error.status || error.code || 'resource');
    this.mark(navigator.onLine === false ? 'offline' : 'recovering');
    const revision = this.revision;
    this.timer = setTimeout(
      () => {
        // Rejoin the running worker first. Another one would load Ako again.
        if (revision === this.revision && this.scope === scope) this.acquire(this.failures > 1);
      },
      recoveryDelay(error, this.failures++)
    );
  }
  resetActors() {
    this.lane?.send({ op: 'reset' });
  }
  motionTrace(state, read, from, to) {
    return this.last?.traces?.find((t) => t.from === from && t.to === to)?.points;
  }
  resize(width, height) {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    if (this.available) {
      this.window.reset();
      ++this.revision;
    }
  }
  submit(packet, fraction, advance, commit, steady = false) {
    if (!this.available || packet.route !== this.scope.route) return;
    const sample = { packet, fraction, commit, steady };
    if (!advance) {
      this.next = null;
      if (
        this.last?.frame === packet.time.cursorF &&
        this.last.fraction === fraction &&
        this.last.w === this.width &&
        this.last.h === this.height
      ) {
        if (this.inflight || !steady) {
          this.window.reset();
          this.inflight = null;
          clearTimeout(this.timer);
          ++this.revision;
        }
        commit(this.last);
        if (steady) this.window.fill();
        return;
      }
      this.window.reset();
      ++this.revision;
    }
    if (this.inflight) {
      const current = this.inflight;
      const exact =
        current.revision === this.revision && current.packet.time.cursorF === packet.time.cursorF;
      if (advance && exact) {
        this.window.resume(current.seq, packet.time.cursorF);
        return;
      }
      this.next = sample;
      return;
    }
    if (steady && advance && fraction === packet.time.cursorF && this.window.demand(sample)) return;
    this.window.reset();
    this.request(sample);
  }
  request(sample) {
    const { route, time } = sample.packet;
    const seq = this.lane.nextFrameId(),
      frame = time.cursorF,
      fraction = sample.fraction ?? frame;
    const width = this.width,
      height = this.height;
    this.inflight = { ...sample, seq, fraction, width, height, revision: this.revision };
    this.lane.send({
      op: 'draw',
      seq,
      revision: this.revision,
      page: this.page,
      key: route.key,
      path: route.path,
      stance: route.stance,
      modeId: route.modeId,
      branch: route.branch,
      frame,
      fraction,
      width,
      height,
    });
    this.watch(sample.initial ? 7000 : 10000);
  }
  watch(ms) {
    clearTimeout(this.timer);
    const token = this.inflight,
      lane = this.lane;
    this.timer = setTimeout(() => {
      if (this.lane !== lane || this.inflight !== token) return;
      if (document.hidden) {
        this.watch(ms);
        return;
      }
      this.invalidate(Error('Frame timeout'));
    }, ms);
  }
  accept(m) {
    if (m.future && m.op === 'frame') {
      this.window.receive(m);
      return;
    }
    if (m.op === 'unsupported') {
      const shared = this.lane.shared;
      this.lane.close();
      this.lane = null;
      this.stopQueue();
      if (shared) this.acquire(true);
      else this.fallback(m);
      return;
    }
    // Old messages can arrive after A -> B -> A. Matching the route alone
    // would let an obsolete failure or progress reset a newer request.
    if (m.seq != null && m.seq !== this.inflight?.seq) {
      m.bitmap?.close();
      return;
    }
    if (m.op === 'failed') {
      if (!m.key || m.key === this.scope?.key) this.invalidate(m);
      return;
    }
    if (m.op === 'accepted' || m.op === 'progress') {
      if (this.inflight?.initial && m.key === this.scope.key) {
        // The byte store has its own timeout, retries and offline handling.
        // Do not restart a slow but healthy transfer while awaiting assets.
        this.watch(36000);
      }
      return;
    }
    if (m.op === 'preparing') {
      if (m.key === this.scope.key && !this.available) {
        this.mark('preparing');
        if (this.inflight?.initial) this.watch(36000);
      }
      return;
    }
    const sample = this.inflight;
    if (!sample || m.seq !== sample.seq || m.key !== this.scope.key) {
      m.bitmap?.close();
      return;
    }
    clearTimeout(this.timer);
    this.inflight = null;
    if (sample.revision !== this.revision) m.bitmap.close();
    else {
      const canvas = this.canvas;
      if (canvas.width !== m.bitmap.width) canvas.width = m.bitmap.width;
      if (canvas.height !== m.bitmap.height) canvas.height = m.bitmap.height;
      const display = (this.display = canvas.getContext('bitmaprenderer'));
      if (display) display.transferFromImageBitmap(m.bitmap);
      else {
        canvas.getContext('2d').drawImage(m.bitmap, 0, 0);
        m.bitmap.close();
      }
      delete m.bitmap;
      // A transferred frame belongs to this surface. Reuse its metadata
      // rather than allocating a clone and a list of key/value pairs per tick.
      const data = m.data,
        attrs = canvas.dataset;
      for (const k in this.metadata) if (!(k in data)) delete attrs[k];
      this.metadata = data;
      m.w = sample.width;
      m.h = sample.height;
      m.fraction = sample.fraction;
      this.last = m;
      for (const k in data) {
        const value = String(data[k]);
        if (attrs[k] !== value) attrs[k] = value;
      }
      if (attrs.akoRig !== 'ready') attrs.akoRig = 'ready';
      if (attrs.integratedEffects !== 'ready') attrs.integratedEffects = 'ready';
      const channel = this.lane.shared ? 'shared' : 'dedicated';
      if (attrs.worker !== channel) attrs.worker = channel;
      if (attrs.workerOrigin !== String(m.origin)) attrs.workerOrigin = m.origin;
      if (attrs.adopted !== String(m.adopted)) attrs.adopted = m.adopted;
      if (attrs.workerFrame !== String(m.frame)) attrs.workerFrame = m.frame;
      if (attrs.workerGeneration !== String(m.generation)) attrs.workerGeneration = m.generation;
      if (attrs.programs !== String(m.programs)) attrs.programs = m.programs;
      if (sample.initial) {
        placeLabels(this.labels, m.labels, this.width, this.height);
        this.failures = 0;
        delete canvas.dataset.lastFailure;
        this.state = 'ready';
        this.refresh(true);
        canvas.style.visibility = this.template.style.visibility;
        // Reserve the real first samples before the first play input. A
        // message delivered after rAF cannot share the next visible commit.
        this.window.fill();
        this.mark('ready');
        window.dispatchEvent(
          new CustomEvent('portfolio:surface', {
            detail: {
              phase: 'ready',
              at: performance.timeOrigin + performance.now(),
              session: this.lane?.session,
              generation: m.generation,
              route: m.key,
            },
          })
        );
      } else {
        const place = () => placeLabels(this.labels, m.labels, this.width, this.height);
        sample.commit({ ...m, place });
        if (sample.steady) this.window.fill();
      }
    }
    if (this.next && !this.inflight) {
      const next = this.next;
      this.next = null;
      this.request(next);
    }
  }
}
