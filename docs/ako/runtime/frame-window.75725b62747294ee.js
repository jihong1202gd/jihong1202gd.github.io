// src/ako/playback/first-presentation.mjs
function watchStart(submit, signal, env = globalThis) {
  const P = env.PerformanceObserver;
  if (!P?.supportedEntryTypes?.includes("event")) return () => {
  };
  let live = true, observer, timeout;
  const close = () => {
    if (!live) return;
    live = false;
    if (timeout !== void 0) env.clearTimeout(timeout);
    observer?.disconnect();
  };
  try {
    observer = new P((batch) => {
      if (!live) return;
      for (const event of batch.getEntries()) {
        if (!["click", "keydown"].includes(event.name)) continue;
        const age = submit - event.startTime;
        if (!(age >= 0 && age <= 16.67 && event.processingEnd <= submit + 0.5)) continue;
        const minimum = event.duration - 4 - age;
        close();
        signal(minimum);
        return;
      }
    });
    observer.observe({ type: "event", durationThreshold: 16 });
    timeout = env.setTimeout(close, 60);
  } catch {
    close();
  }
  return close;
}

// src/ako/playback/display-pacer.mjs
var DisplayPacer = class {
  #cancelAck;
  #minDelay = 0;
  #observeStart;
  constructor(observeStart = watchStart) {
    this.#observeStart = observeStart;
  }
  #last;
  #start;
  #interval = 0;
  #slower = 0;
  #reserve = 0;
  #entryCost = 0;
  #phase = 0;
  get spare() {
    return this.#interval > 0 && this.#interval < 10;
  }
  start(now, submitted = now) {
    this.#cancelAck?.();
    this.#minDelay = 0;
    this.#cancelAck = this.#observeStart(submitted, (value) => {
      this.#minDelay = value;
    });
    this.#entryCost = Math.max(0, submitted - now);
    this.#phase = 0;
    this.#last = now;
    this.#start = true;
    this.#interval = this.#slower = this.#reserve = 0;
  }
  #observe(now) {
    const dt = now - this.#last;
    this.#last = now;
    if (!(dt > 3 && dt < 19)) return;
    if (!this.#interval || dt < this.#interval * 0.72) {
      this.#interval = dt;
    } else if (dt < this.#interval * 1.45) {
      this.#interval += 0.125 * (dt - this.#interval);
    } else if (++this.#slower >= 3) {
      this.#interval = dt;
    } else return;
    this.#slower = 0;
  }
  adjust(now, session, surface, presenter) {
    this.#observe(now);
    const buffered = surface.asynchronous;
    const shown = buffered ? surface.receipt?.frame ?? null : session.tick;
    if (!buffered || session.speed !== 1) {
      this.#reserve = 0;
      session.advance(now, shown);
      return;
    }
    const r = this.#interval;
    const period = 1e3 / 60;
    let lead = r > 0 && 2 * r < period ? r * 0.82 : r / 2;
    const spare = r > 0 && r < period / 2.25;
    if (!spare && r > 0 && 2 * r < period && this.#minDelay > r + 0.5) lead = 0;
    if (spare) {
      const ratio = period / r;
      const slack = Math.ceil(ratio) - ratio;
      if (this.#start && this.#entryCost > r / 3 && slack >= 0.08 && slack <= 0.92) {
        this.#phase = r * Math.min(1, 0.86 + slack);
      }
      if (slack < 0.08 || slack > 0.92) this.#reserve = 0;
      else if (presenter.sceneChange) this.#reserve = r;
      else if (this.#start) this.#reserve = r * 0.34;
      else if (presenter.finishing) this.#reserve = Math.max(0, this.#reserve - r * slack);
      lead = r * 0.56 + this.#reserve;
    } else this.#reserve = 0;
    this.#start = false;
    const target = now + Math.min(period / 2, lead) - this.#phase;
    session.advance(target, spare && presenter.finishing ? null : shown);
  }
};

// src/ako/playback/frame-window.mjs
var FrameWindow = class {
  constructor(surface, limit = 3) {
    this.surface = surface;
    this.limit = limit;
    this.serial = 0;
    this.entries = /* @__PURE__ */ new Map();
  }
  reset() {
    ++this.serial;
    this.surface.aux?.clear();
    for (const entry of this.entries.values()) {
      entry.value?.bitmap?.close();
      const s = this.surface;
      if (entry.waiter && s.inflight?.seq === entry.seq) {
        s.inflight = null;
        clearTimeout(s.timer);
      }
    }
    this.entries.clear();
  }
  fill() {
    const s = this.surface, route = s.scope?.route, now = s.last;
    if (!s.available || !route || !now || now.key !== route.key || !now.generation || s.inflight || s.next || document.hidden) return;
    for (let frame = now.frame + 1; frame <= Math.min(route.last, now.frame + this.limit); frame++) {
      if (this.entries.has(frame)) continue;
      const seq = s.lane.nextFrameId(), future = this.serial + 1;
      const item = { seq, future, frame, generation: now.generation, width: s.width, height: s.height, revision: s.revision };
      this.entries.set(frame, item);
      s.lane.send({ op: "draw", key: route.key, page: s.page, path: route.path, stance: route.stance, modeId: route.modeId, branch: route.branch, ...item });
    }
  }
  receive(m) {
    const e = this.entries.get(m.frame);
    if (!e || m.seq !== e.seq || e.future !== m.future || m.generation !== e.generation) {
      m.bitmap?.close();
      return;
    }
    e.value = m;
    if (!e.waiter) this.surface.aux?.plan(this.surface.scope.route, m);
  }
  resume(seq, frame) {
    const slot = this.entries.get(frame);
    if (slot?.seq === seq && slot.waiter && slot.value) this.flush(slot);
  }
  demand(sample) {
    const frame = sample.packet.time.cursorF, e = this.entries.get(frame), s = this.surface;
    if (!e || e.width !== s.width || e.height !== s.height || e.revision !== s.revision) return false;
    s.inflight = { ...sample, seq: e.seq, revision: e.revision, width: e.width, height: e.height };
    e.waiter = true;
    if (e.value) this.flush(e);
    else s.watch(6e3);
    return true;
  }
  flush(e) {
    const { value } = e;
    this.entries.delete(e.frame);
    delete value.future;
    this.surface.accept(value);
  }
};
export {
  DisplayPacer,
  FrameWindow
};
