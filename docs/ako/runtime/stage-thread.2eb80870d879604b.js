import { registration, workerURL } from '/common/document-resources.2b33799fa6e1773d.js';
import { requestBytes, hasAsset, preparationPorts } from "/common/byte-store.d5644cbf355a58d0.js";

// The document thread turns pages. One worker draws every 3D page, and these
// helpers unpack for it. They keep working while the reader moves; only the
// order of waiting jobs changes.
var MiB = 1048576;
var helpers = { slots: 4, bytes: 96 * MiB };

// src/shared/cpu/stage-memory.mjs
var StageMemory = class {
  used = 0;
  constructor(max, emit) {
    this.max = max;
    this.emit = emit;
  }
  fits(bytes) {
    return Number.isSafeInteger(bytes) && bytes > 0 && bytes <= this.max - this.used;
  }
  take(bytes, meta) {
    if (!this.fits(bytes)) throw RangeError("staging budget");
    this.used += bytes;
    this.emit("help-take", meta, this.used);
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      this.used -= bytes;
      this.emit("help-free", meta, this.used);
    };
  }
};

// src/shared/cpu/lane-bank.mjs
var LaneBank = class {
  #extra = [];
  constructor(primary, make) {
    this.primary = primary;
    this.make = make;
  }
  next(job, slots) {
    const { blob, signal, size } = job;
    const borrowed = this.primary.tryHelp(blob, signal, size);
    if (borrowed) return [borrowed, 0];
    for (let i = 0; i < slots; i++) {
      const worker = this.#extra[i] ??= this.make();
      const task = worker.tryHelp(blob, signal, size, true);
      if (task) return [task, i + 1];
    }
    return [];
  }
  close() {
    for (const w of this.#extra) w.close();
    this.#extra.length = 0;
  }
};

// src/shared/cpu/ready-queue.mjs
var ReadyQueue = class {
  #queue = [];
  constructor(emit, { depth = 64, maxWait = 2e4 } = {}) {
    Object.assign(this, { emit, depth, maxWait });
  }
  get length() {
    return this.#queue.length;
  }
  push({ meta, priority, signal, blob, size }, onInsert) {
    if (signal.aborted) return null;
    if (this.#queue.length >= this.depth) {
      this.emit("help-limit", meta);
      return null;
    }
    return new Promise((resolve) => {
      const job = { signal, blob, size, meta, priority, resolve };
      const drop = () => {
        const i = this.#queue.indexOf(job);
        if (i < 0) return;
        this.#queue.splice(i, 1);
        job.clear();
        this.emit("help-stream", meta);
        resolve(null);
      };
      const timer = setTimeout(drop, this.maxWait);
      signal.addEventListener("abort", drop, { once: true });
      job.clear = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", drop);
      };
      this.#queue.push(job);
      onInsert();
    });
  }
  next(fits) {
    const i = this.#queue.sort((a, b) => a.priority - b.priority).findIndex((j) => fits(j.size));
    if (i < 0) return;
    const [job] = this.#queue.splice(i, 1);
    job.clear();
    return job;
  }
  close() {
    for (const job of this.#queue) {
      job.clear();
      job.resolve(null);
    }
    this.#queue.length = 0;
  }
};

// src/shared/cpu/receipts.mjs
var Receipts = class {
  #receipts = /* @__PURE__ */ new Set();
  constructor(onRelease) {
    this.onRelease = onRelease;
  }
  get size() {
    return this.#receipts.size;
  }
  hold(data, signal, release) {
    const { port1, port2 } = new MessageChannel();
    const start = performance.now();
    const stop = () => {
      if (!this.#receipts.delete(stop)) return;
      signal.removeEventListener("abort", stop);
      port1.close();
      port2.close();
      release();
      this.onRelease(performance.now() - start);
    };
    this.#receipts.add(stop);
    port1.onmessage = stop;
    port1.onmessageerror = stop;
    signal.addEventListener("abort", stop, { once: true });
    return { data, receipt: port2, stop };
  }
  close() {
    for (const stop of this.#receipts) stop();
  }
};

// src/shared/cpu/pool.mjs
var PreparationPool = class {
  #queue;
  #receipts;
  #busy = 0;
  #closed = false;
  constructor({ primary, make, limit, emit, priorityFor: priorityFor2 = () => 0 }) {
    Object.assign(this, { limit, emit, priorityFor: priorityFor2 });
    this.bank = new LaneBank(primary, make);
    this.#queue = new ReadyQueue(emit);
    this.#receipts = new Receipts(() => this.#drain());
    this.memory = new StageMemory(limit.bytes, emit);
  }
  // Keep compressed inputs queued. The caller defines which assets are urgent.
  offer(url, blob, signal, spec) {
    if (this.#closed || signal.aborted || !Number.isSafeInteger(spec?.[2]) || spec[2] <= 0 || spec[0] !== blob.size || spec[0] < 65536 || spec[2] > Math.min(48 * MiB, this.limit.bytes) || !String(url).endsWith(".gz") || typeof DecompressionStream === "undefined") return null;
    const meta = { url, key: spec[1] };
    const priority = this.priorityFor(url, spec);
    return this.#queue.push({ meta, priority, signal, blob, size: spec[2] }, () => {
      if (this.#busy) this.emit("help-pending", meta);
      this.#drain();
    });
  }
  #drain() {
    if (this.#closed) return;
    while (this.#queue.length) {
      const { slots } = this.limit;
      if (this.#busy >= slots) return;
      const job = this.#queue.next((size2) => this.memory.fits(size2));
      if (!job) return;
      const { meta, size, signal } = job;
      if (signal.aborted) {
        job.resolve(null);
        continue;
      }
      const free = this.memory.take(size, meta);
      let task, rank;
      try {
        [task, rank] = this.bank.next(job, slots);
      } catch {
        free();
        this.emit("help-unavailable", meta);
        job.resolve(null);
        continue;
      }
      if (!task) {
        free();
        this.emit("help-busy", meta);
        job.resolve(null);
        continue;
      }
      const at = performance.now();
      meta.rank = rank;
      this.#busy++;
      this.emit("help-start", meta);
      Promise.resolve(task).then((data) => {
        if (!data || signal.aborted || this.#closed) {
          free();
          this.emit("help-fallback", meta, performance.now() - at);
          job.resolve(null);
          return;
        }
        const packet = this.#receipts.hold(data, signal, free);
        this.emit("help-ok", meta, performance.now() - at);
        job.resolve(packet);
      }).catch(() => {
        free();
        job.resolve(null);
      }).finally(() => {
        this.#busy--;
        if (this.#queue.length) this.emit("help-next", meta, this.#queue.length);
        this.#drain();
      });
    }
  }
  close() {
    this.#closed = true;
    this.#queue.close();
    this.#receipts.close();
    this.bank.close();
  }
};

// src/ako/bridge/priority.mjs
function priorityFor(url) {
  if (url.includes("/ako-body-")) return 0;
  if (url.includes("/Motions/cycle-")) return 1;
  return 2;
}

// src/ako/bridge/deliver.mjs
var serialize = (e) => ({ message: e.message, status: e.status, code: e.code, retryAfterMs: e.retryAfterMs });
async function deliverAsset({ lease, reply, url, help, signal, priority, hasAsset: hasAsset2, requestBytes: requestBytes2, stageAsset }) {
  lease.add(reply);
  try {
    if (!hasAsset2(url)) throw Error("Unregistered resource");
    const blob = await requestBytes2(url, { signal, priority });
    let supplied;
    if (help) try {
      supplied = await stageAsset(url, blob);
    } catch {
    }
    signal.throwIfAborted();
    if (supplied) {
      const { data, receipt, stop } = supplied;
      try {
        reply.postMessage({ blob: data, receipt }, [data, receipt]);
      } catch {
        stop();
        reply.postMessage({ blob });
      }
    } else reply.postMessage({ blob });
  } catch (error) {
    reply.postMessage({ error: serialize(error) });
  } finally {
    lease.forget(reply);
    reply.close();
  }
}

// src/ako/bridge/lease.mjs
var BrokerLease = class {
  #pending = /* @__PURE__ */ new Set();
  #timer;
  add(port) {
    this.#pending.add(port);
    this.#timer ??= setInterval(() => {
      for (const reply of this.#pending) reply.postMessage({ waiting: true });
    }, 9e3);
  }
  forget(port) {
    this.#pending.delete(port);
    if (!this.#pending.size) this.clear();
  }
  clear() {
    clearInterval(this.#timer);
    this.#timer = void 0;
    this.#pending.clear();
  }
};

// src/ako/bridge/thread.mjs
var endpoint = workerURL("/docs/ako/runtime/cycle-worker.8032f5eca1fcb124.js", import.meta.url);
var name = "ako-stage-" + registration.digest;
var pool, lease, dedicated;
var links = new Set();
function preparation() {
  if (!pool) {
    const ports = preparationPorts();
    pool = new PreparationPool({ ...ports, limit: helpers, priorityFor });
    pool.spec = ports.spec;
    lease = new BrokerLease();
  }
  return pool;
}
function openPort(shared) {
  if (shared) {
    const thread = new SharedWorker(endpoint, { name, type: "module" });
    return { port: thread.port, thread };
  }
  dedicated ??= new Worker(endpoint, { name, type: "module" });
  const { port1, port2 } = new MessageChannel();
  dedicated.postMessage({ op: "connect" }, [port2]);
  return { port: port1, thread: dedicated };
}
var noShared = false;
export var refuseShared = () => {
  noShared = true;
};
export var sharedPossible = () => !noShared && typeof SharedWorker === "function";
export var stageSupported = typeof Worker === "function" && typeof OffscreenCanvas === "function" && typeof createImageBitmap === "function" && typeof OffscreenCanvas.prototype.transferToImageBitmap === "function" && /^https?:$/.test(location.protocol);
// A second Ako on the document thread is the last resort. A lost context or a
// single failure is retried in the worker; only two misses in a row give up.
var misses = new Map();
export var missed = (kind) => {
  misses.set(kind, (misses.get(kind) ?? 0) + 1);
  return !threaded(kind);
};
export var arrived = (kind) => {
  misses.delete(kind);
};
export var threaded = (kind) => stageSupported && (misses.get(kind) ?? 0) < 2;
var front = null, turns = 0, watching;
var page = Math.random();
function kindOf(slide) {
  if (slide.id === "slide-blink-practice") return "blink";
  if (slide.id === "slide-combat-practice") return "combat";
  if (slide.querySelector("[data-blink-activation]")) return "activation";
  if (slide.querySelector(".idle-compare")) return "idle";
  return slide.querySelector(".ako-live-sheet") ? "cycle" : null;
}
// While the reader is on a page without 3D, the next one ahead goes first.
function nearest(slide) {
  const slides = [...document.querySelectorAll(".slide")], at = slides.indexOf(slide);
  for (const next of [...slides.slice(at), ...slides.slice(0, at).reverse()]) {
    const kind = kindOf(next);
    if (kind) return kind;
  }
  return null;
}
// Visibility is reported by the browser. Nothing here measures the layout.
function watchPages() {
  if (watching) return;
  const shown = new Map();
  watching = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) shown.set(target, intersectionRatio);
    const [slide, ratio] = [...shown].reduce((a, b) => b[1] > a[1] ? b : a);
    const kind = ratio ? nearest(slide) : null;
    if (kind === front) return;
    front = kind;
    turns++;
    // Channels can overtake each other, so every notice carries its number.
    for (const link of links) link.port.postMessage({ op: "front", kind, order: turns, page });
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  for (const slide of document.querySelectorAll(".slide")) watching.observe(slide);
}
// Every page of this document joins the same worker, so Ako is loaded once.
export function joinStage({ kind, shared = sharedPossible(), priority = 1, onError }) {
  const { port, thread } = openPort(shared);
  const inputs = new AbortController(), { signal } = inputs;
  const helperPool = preparation();
  const failed = (event) => {
    event.preventDefault?.();
    onError?.(event);
  };
  thread.addEventListener("error", failed, { signal });
  const link = {
    port,
    shared,
    signal,
    asset(m, reply) {
      return deliverAsset({
        lease,
        reply,
        url: m.url,
        help: m.help,
        signal,
        priority,
        hasAsset,
        requestBytes,
        stageAsset: (url, bytes) => helperPool.offer(url, bytes, signal, helperPool.spec(url))
      });
    },
    leave() {
      if (signal.aborted) return;
      inputs.abort();
      port.close();
      links.delete(link);
      if (links.size) return;
      pool?.close();
      lease?.clear();
      pool = lease = null;
      dedicated?.terminate();
      dedicated = null;
    }
  };
  links.add(link);
  port.start();
  port.postMessage({ op: "front", kind: front, order: turns, page });
  watchPages();
  return link;
}
