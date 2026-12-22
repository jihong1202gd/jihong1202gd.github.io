import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
import {waitForScroll} from "/docs/ako/combat/driver.59800a8fe9f92b25.js";
// src/ako/bridge/controller.mjs
import { cycleReadiness } from "/docs/ako/ako-order.b41134495a95ef93.js";

// src/ako/bridge/port.mjs
import { requestBytes, hasAsset, preparationPorts } from "/common/byte-store.d5644cbf355a58d0.js";

// src/shared/cpu/capacity.mjs
var MiB = 1048576;
function capacity({ cores, memory, coarse }) {
  if (cores < 4 || memory && memory <= 2) return { slots: 0, bytes: 0 };
  if (!memory || cores < 6) return { slots: 1, bytes: 24 * MiB };
  if (coarse || cores < 8 || memory <= 4) return { slots: 2, bytes: 48 * MiB };
  if (cores < 12) return { slots: 2, bytes: 64 * MiB };
  return { slots: 4, bytes: 96 * MiB };
}
function browserCapacity() {
  return capacity({
    cores: navigator.hardwareConcurrency || 2,
    memory: navigator.deviceMemory,
    coarse: matchMedia("(pointer:coarse)").matches
  });
}

// src/shared/cpu/policy.mjs
function schedule(limit, { moving, backlog, queued, busy, slow }) {
  if (!limit.slots) return { name: "stream", slots: 0 };
  if (moving || slow || backlog >= 2) return { name: "protect", slots: 1 };
  if (queued + busy >= 3) return { name: "batch", slots: limit.slots };
  return { name: "pipeline", slots: Math.min(2, limit.slots) };
}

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
    for (let i = 0; i < slots - 1; i++) {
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
  constructor(emit, { depth = 12, maxWait = 72 } = {}) {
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
  #plan = "";
  #slowUntil = 0;
  constructor({ primary, make, limit, emit, pressure, decide = schedule, priorityFor: priorityFor2 = () => 0 }) {
    Object.assign(this, { limit, emit, pressure, decide, priorityFor: priorityFor2 });
    this.bank = new LaneBank(primary, make);
    this.#queue = new ReadyQueue(emit);
    this.#receipts = new Receipts((elapsed) => {
      if (elapsed > 96) this.#slowUntil = performance.now() + 160;
      this.#drain();
    });
    this.memory = new StageMemory(limit.bytes, emit);
  }
  #select() {
    const { moving, disabled } = this.pressure();
    const plan = disabled ? { name: "disabled", slots: 0 } : this.decide(this.limit, {
      moving,
      slow: performance.now() < this.#slowUntil,
      backlog: this.#receipts.size,
      queued: this.#queue.length,
      busy: this.#busy
    });
    if (plan.name !== this.#plan) {
      this.#plan = plan.name;
      this.emit("cpu-" + plan.name, { rank: plan.slots }, this.limit.bytes);
    }
    return plan.slots;
  }
  // Keep compressed inputs queued. The caller defines which assets are urgent.
  offer(url, blob, signal, spec) {
    if (this.#closed || signal.aborted || !Number.isSafeInteger(spec?.[2]) || spec[2] <= 0 || spec[0] !== blob.size || spec[0] < 524288 || spec[2] > Math.min(48 * MiB, this.limit.bytes) || !String(url).endsWith(".gz") || typeof DecompressionStream === "undefined") return null;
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
      const slots = this.#select();
      if (slots && this.#busy >= slots) return;
      const job = this.#queue.next((size2) => this.memory.fits(size2));
      if (!job) return;
      const { meta, size, signal } = job;
      if (!slots || signal.aborted) {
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

// src/ako/bridge/page-paint.mjs
function afterPagePaint(signal, onReady, onCancel, clock = window) {
  let token2, done = false;
  const finish = (cancelled) => {
    if (done) return;
    done = true;
    signal.removeEventListener("abort", abort);
    if (token2 != null) clock.cancelAnimationFrame(token2);
    if (cancelled) onCancel();
    else onReady();
  };
  const abort = () => finish(true);
  if (signal.aborted) {
    abort();
    return;
  }
  signal.addEventListener("abort", abort, { once: true });
  token2 = clock.requestAnimationFrame(() => {
    if (done) return;
    token2 = clock.requestAnimationFrame(() => finish(false));
  });
}

// src/ako/bridge/wheel-window.mjs
function wheelWindow({ linkReserve = 155 } = {}) {
  let previous = -Infinity, holdUntil = -Infinity, spacing = 0;
  function note(now) {
    const gap = now - previous;
    previous = now;
    if (gap < 0 || gap > 480) {
      spacing = 0;
      holdUntil = -Infinity;
      return;
    }
    spacing = spacing ? Math.min(gap, spacing + 32) : gap;
    const guard = Math.max(360, Math.min(640, gap * 1.4));
    holdUntil = Math.max(holdUntil, now + guard);
  }
  function pending(now, requested) {
    return now < holdUntil && now - requested < 12e3;
  }
  function linkRoom(now, requested) {
    return !pending(now, requested) || spacing - (now - previous) >= linkReserve;
  }
  return { note, pending, linkRoom };
}

// src/ako/bridge/interaction-window.mjs
function interactionWindow(signal) {
  const wheel = wheelWindow();
  let atPlayer;
  let movingUntil = 0, lastInput = 0;
  const motion = (event) => {
    const now = performance.now();
    atPlayer = void 0;
    if (event.type === "wheel") wheel.note(now);
    if (event.type !== "scroll") lastInput = now;
    const touch = event.type.startsWith("touch");
    movingUntil = Math.max(movingUntil, now + (touch ? 420 : 150));
  };
  for (const type of ["wheel", "touchstart", "touchmove", "touchend", "touchcancel", "scroll"])
    window.addEventListener(type, motion, { passive: true, capture: true, signal });
  const pressure = () => ({
    moving: performance.now() < movingUntil,
    disabled: document.hidden || navigator.connection?.saveData || navigator.onLine === false
  });
  function allowTurn(reply, phase = "draw") {
    const early = phase === "setup" || phase === "link";
    const resume = () => {
      reply.postMessage(1);
      reply.close();
    };
    const requested = performance.now();
    const wait = () => {
      if (signal.aborted) {
        reply.close();
        return;
      }
      const now = performance.now();
      if(waitForScroll(now, movingUntil, requested)){setTimeout(wait,120);return}
      const touchReader = document.documentElement.classList.contains("mobile-paper");
      const conflict = phase === "link" && !touchReader && !wheel.linkRoom(now, requested);
      if (early && !conflict) {
        if (document.hidden || now - lastInput < 80) {
          setTimeout(wait, 20);
          return;
        }
        if (now >= movingUntil) {
          resume();
          return;
        }
        requestAnimationFrame(() => {
          if (signal.aborted) {
            reply.close();
            return;
          }
          const stamp = performance.now();
          if (document.hidden || stamp - lastInput < 80 || phase === "link" && !touchReader && !wheel.linkRoom(stamp, requested)) wait();
          else resume();
        });
        return;
      }
      if (!touchReader && wheel.pending(now, requested)) {
        if (document.hidden || now - lastInput < 64 || atPlayer === false) {
          setTimeout(wait, 24);
          return;
        }
        requestAnimationFrame(() => {
          if (signal.aborted) {
            reply.close();
            return;
          }
          if (!document.hidden && performance.now() - lastInput >= 64) {
            atPlayer = !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(".ako-live-sheet");
            if (atPlayer) {
              resume();
              return;
            }
          }
          setTimeout(wait, 24);
        });
        return;
      }
      if (!document.hidden && now >= movingUntil) resume();
      else if (!document.hidden && now - lastInput >= 64 && (!touchReader && now - requested > 180 || now - requested > 12e3 || touchReader && document.querySelector(".paper-current .ako-live-sheet")))
        requestAnimationFrame(() => {
          if (signal.aborted) reply.close();
          else if (document.hidden || performance.now() - lastInput < 64) wait();
          else resume();
        });
      else setTimeout(wait, 24);
    };
    if (phase === "page") afterPagePaint(signal, wait, () => reply.close());
    else wait();
  }
  return { pressure, allowTurn };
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

// src/ako/bridge/port.mjs
var endpoint = workerURL("/docs/ako/runtime/cycle-worker.82122aca304ac51a.js", import.meta.url);
var media = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
var client = 0;
var token = globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random();
function publish(phase, lane, extra = {}) {
  window.dispatchEvent(new CustomEvent("portfolio:surface", { detail: {
    phase,
    session: lane.session,
    owner: lane.kind,
    shared: lane.shared,
    at: performance.timeOrigin + performance.now(),
    ...extra
  } }));
}
function makeChannel(shared, kind) {
  const lease = new BrokerLease();
  const thread = shared ? new SharedWorker(endpoint, { name: "ako-cycle-reader-"+registration.digest, type: "module" }) : new Worker(endpoint, { name: "ako-cycle-reader-"+registration.digest, type: "module" });
  const port = thread.port ?? thread;
  const inputs = new AbortController();
  const { pressure, allowTurn } = interactionWindow(inputs.signal);
  const ports = preparationPorts();
  const pool = new PreparationPool({ ...ports, limit: browserCapacity(), pressure, priorityFor });
  const stageAsset = (url, bytes) => pool.offer(url, bytes, inputs.signal, ports.spec(url));
  let frameId = 0;
  const lane = {
    port,
    shared,
    kind,
    session: token + "/" + ++client,
    nextFrameId: () => ++frameId,
    send(m) {
      if (!lane.closed) port.postMessage({ ...m, session: lane.session });
    },
    close() {
      if (lane.closed) return;
      publish("released", lane);
      lane.send({ op: "close" });
      lease.clear();
      pool.close();
      inputs.abort();
      lane.closed = true;
      lane.message = void 0;
      port.close?.();
      thread.terminate?.();
    }
  };
  thread.onerror = (e) => {
    e.preventDefault?.();
    if (!lane.closed) {
      lane.failed = true;
      lane.message?.({ op: "unsupported", message: e.message || "Worker load" });
    }
  };
  port.onmessage = async ({ data: m, ports: ports2 }) => {
    if (lane.closed || m.session !== lane.session) {
      m.bitmap?.close();
      for (const p of ports2) p.close();
      return;
    }
    if (m.op === "lease") {
      publish(m.event, lane, { generation: m.generation, atWorker: m.atWorker, cause: m.cause, route: m.route, programs: m.programs, info: m.info });
      return;
    }
    if (m.op === "turn") {
      allowTurn(ports2[0], m.phase);
      return;
    }
    if (m.op === "asset") {
      return deliverAsset({
        lease,
        reply: ports2[0],
        url: m.url,
        help: m.help,
        signal: inputs.signal,
        priority: kind === "index" ? 2 : 1,
        hasAsset,
        requestBytes,
        stageAsset
      });
    }
    if (lane.closed) {
      m.bitmap?.close();
      return;
    }
    if (m.op === "unsupported") lane.failed = true;
    if (m.op === "retire") {
      lane.close();
      return;
    }
    if (lane.message) lane.message(m);
    else m.bitmap?.close();
  };
  publish("registered", lane);
  lane.send({ op: "hello", kind, dpr: devicePixelRatio, reduced: media?.matches });
  return lane;
}

// src/ako/bridge/controller.mjs
var waiting;
var parked;
var noShared = false;
var sharedPossible = () => !noShared && typeof SharedWorker === "function";
function open() {
  if (sharedPossible()) {
    try {
      return makeChannel(true, "reader");
    } catch {
      noShared = true;
    }
  }
  return makeChannel(false, "reader");
}
var supported = typeof Worker === "function" && typeof OffscreenCanvas === "function" && typeof createImageBitmap === "function" && typeof OffscreenCanvas.prototype.transferToImageBitmap === "function" && /^https?:$/.test(location.protocol);
var cycleWorkers = {
  supported,
  body() {
    if (waiting || parked || !supported) return;
    try {
      waiting = open();
      waiting.send({ op: "body" });
    } catch {
      this.cancel();
    }
  },
  prime() {
    waiting?.send({ op: "prime" });
  },
  cancel() {
    waiting?.close();
    waiting = null;
    parked?.close();
    parked = null;
  },
  park(lane) {
    lane.message = void 0;
    if (lane.failed || lane.closed) {
      lane.close();
      return;
    }
    parked?.close();
    lane.send({ op: "park" });
    parked = lane;
  },
  take() {
    if (waiting?.failed || waiting?.closed) {
      noShared = true;
      this.cancel();
    }
    if (parked?.failed || parked?.closed) {
      parked.close();
      parked = null;
    }
    if (parked) {
      const lane2 = parked;
      parked = null;
      lane2.send({ op: "unpark" });
      return lane2;
    }
    const lane = waiting ?? open();
    waiting = null;
    return lane;
  },
  dedicated() {
    noShared = true;
    return makeChannel(false, "reader");
  }
};
function indexPrimer() {
  if (!supported || !sharedPossible()) return;
  const complete = cycleReadiness();
  let lane;
  function stop() {
    lane?.close();
    lane = null;
  }
  addEventListener("pagehide", stop, { once: true });
  function start() {
    if (lane) return;
    try {
      lane = makeChannel(true, "index");
      lane.message = (m) => {
        if (m.op === "unsupported" || m.op === "failed") stop();
      };
      lane.send({ op: "prime" });
    } catch {
      stop();
    }
  }
  return {
    stop,
    start,
    received(path) {
      if (path.startsWith("Models/ako-body-")) start();
      if (complete(path)) lane?.send({ op: "prime" });
    }
  };
}
export {
  cycleWorkers,
  indexPrimer
};
