import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
const {files,members,warm}=registration;
const hints=warm.hints||{}, melee=warm.protected||[];
const profileImages={};
const releaseEntryURL=new URL('/index.html',import.meta.url);
const locations={
  releaseEntryURL,
  orderSource:warm.orderModule? new URL(warm.orderModule,import.meta.url):registration.url,
  resourceURL:(key)=>key?new URL(assetPath(key),import.meta.url).href:null,
  manifestFile:()=>registration.url
};
export function indexPrimerModule() {
  if (!warm.primerModule) return Promise.reject(new Error('No primer registered'));
  return import(warm.primerModule);
}
var readOrder = async (url) => (await import(url)).orderedPaths;

// src/bindings/compat.mjs
async function legacyHash(bytes) {
  return (await import("/common/byte-sha.26ea5f3187de65df.js")).sha256(bytes);
}

// src/shared/transfer/manifest.mjs
function createCatalog(files2, hints2, profileImages2, members2, { resourceURL: resourceURL2, releaseEntryURL: releaseEntryURL3 }) {
  const catalog2 = new Map(Object.entries(files2).map(([name, spec]) => [resourceURL2(name), spec]));
  for (const [name, spec] of Object.entries(profileImages2)) {
    catalog2.set(new URL(name, releaseEntryURL3).href, spec);
  }
  const body2 = resourceURL2(hints2.body);
  const cycle2 = resourceURL2(hints2.cycle);
  for (const [path, spec] of Object.entries(members2)) catalog2.set(new URL(path, releaseEntryURL3).href, spec);
  return { catalog: catalog2, body: body2, cycle: cycle2, resourceURL: resourceURL2, releaseEntryURL: releaseEntryURL3 };
}

// src/shared/transfer/session.mjs
var cacheName = "portfolio-bytes-v1";
function createStore() {
  return { pending: /* @__PURE__ */ new Map(), ready: /* @__PURE__ */ new Map(), waits: /* @__PURE__ */ new Map(), failed: /* @__PURE__ */ new Set() };
}
function sessionStore() {
  try {
    if (typeof window !== "undefined" && window.top.location.origin === location.origin) {
      return window.top[Symbol.for(cacheName+":"+registration.digest)] ??= createStore();
    }
  } catch {
  }
  return createStore();
}

// src/shared/transfer/response.mjs
var optional = async (operation) => {
  try {
    return await operation();
  } catch {
    return void 0;
  }
};
function failure(url, code, status = 0, retryAfterMs = 0) {
  return Object.assign(
    new Error("Asset " + code + " " + status + " " + url),
    { url, code, status, retryAfterMs }
  );
}
function delay(response) {
  const value = response.headers?.get("Retry-After");
  if (!value) return 0;
  const ms = /^\d+$/.test(value) ? Number(value) * 1e3 : Date.parse(value) - Date.now();
  return Number.isFinite(ms) ? Math.max(ms, 0) : 0;
}
async function checkedResponse(response, url) {
  if (response.ok && response.status !== 206) return response;
  await optional(() => response.body?.cancel());
  throw failure(url, "http", response.status, delay(response));
}

// src/shared/transfer/storage-timeout.mjs
var cacheTimeout = 2500;
var lockTimeout = 2e4;
async function bounded(signal, ms, operation) {
  if (signal.aborted) throw signal.reason;
  const controller = new AbortController();
  const timeout = new DOMException("Storage wait expired", "TimeoutError");
  let timer, cancel;
  const stop = () => {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  };
  const expired = new Promise((_, reject) => {
    const end = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
    cancel = () => end(signal.reason);
    signal.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(() => end(timeout), ms);
  });
  try {
    return await Promise.race([expired, operation(controller.signal, stop)]);
  } finally {
    stop();
  }
}
async function storage(signal, operation) {
  try {
    return await bounded(signal, cacheTimeout, operation);
  } catch {
    if (signal.aborted) throw signal.reason;
    return void 0;
  }
}
async function withLock(key, signal, run, url) {
  const locks = await optional(() => navigator.locks);
  if (signal.aborted) throw signal.reason;
  if (!locks?.request) return run();
  let started = false;
  try {
    return await bounded(signal, lockTimeout, (queue, acquired) => locks.request(key, { signal: queue }, () => {
      if (queue.aborted || signal.aborted) throw queue.reason ?? signal.reason;
      acquired();
      started = true;
      return run();
    }));
  } catch (error) {
    if (started || signal.aborted) throw error;
    if (error?.name === "TimeoutError") {
      const state = await storage(signal, () => locks.query());
      if (state?.held?.some((lock) => lock.name === key)) throw failure(url, "timeout");
    }
    return run();
  }
}

// src/shared/transfer/worker-lane.mjs
var ByteChecker = class {
  #worker = null;
  #jobs = /* @__PURE__ */ new Map();
  #seq = 0;
  #retryAt = 0;
  #idle;
  #release() {
    clearTimeout(this.#idle);
    this.#worker?.terminate();
    this.#worker = null;
    for (const finish of [...this.#jobs.values()]) finish(null);
  }
  #retire() {
    if (this.#jobs.size || !this.#worker) return;
    clearTimeout(this.#idle);
    this.#idle = setTimeout(() => this.#release(), 8e3);
  }
  #open() {
    if (this.#worker) return this.#worker;
    if (typeof Worker !== "function" || typeof window === "undefined" || Date.now() < this.#retryAt) return;
    try {
      const w = this.#worker = new Worker(
        new URL("/common/content-check.f6ca211366cbfc64.js", import.meta.url),
        { type: "module", name: "portfolio-byte-check" }
      );
      w.onmessage = ({ data }) => {
        if (this.#worker === w) this.#jobs.get(data.id)?.(data.unpacked ?? data.digest);
      };
      w.onerror = w.onmessageerror = (e) => {
        e.preventDefault?.();
        if (this.#worker !== w) return;
        this.#retryAt = Date.now() + 3e4;
        this.#release();
      };
      return w;
    } catch {
      this.#retryAt = Date.now() + 3e4;
      return null;
    }
  }
  start() {
    if (this.#open()) this.#retire();
  }
  #checked = false;
  // Reserve checksum priority on the primary lane.
  tryHelp(blob, signal, size, spawn = false) {
    if (!spawn && (!this.#checked || !this.#worker) || this.#jobs.size || signal?.aborted || typeof DecompressionStream === "undefined") return null;
    return this.check(blob, signal, size);
  }
  async check(blob, signal, size = 0) {
    const w = this.#open();
    if (!w) return null;
    clearTimeout(this.#idle);
    return new Promise((resolve) => {
      const id = ++this.#seq;
      const stop = () => {
        if (size && this.#worker === w) {
          try {
            w.postMessage({ cancel: id });
          } catch {
          }
        }
        finish(null);
      };
      const timer = setTimeout(() => {
        if (w === this.#worker) {
          this.#retryAt = Date.now() + 3e4;
          this.#release();
        }
      }, 5e3);
      const finish = (digest) => {
        if (!this.#jobs.delete(id)) return;
        signal?.removeEventListener("abort", stop);
        clearTimeout(timer);
        if (size) resolve(digest instanceof ArrayBuffer && digest.byteLength === size ? digest : null);
        else {
          this.#checked = digest instanceof Uint8Array && digest.length === 32;
          resolve(this.#checked ? digest : null);
        }
        this.#retire();
      };
      this.#jobs.set(id, finish);
      if (signal?.aborted) return stop();
      signal?.addEventListener("abort", stop, { once: true });
      try {
        w.postMessage({ id, blob, size });
      } catch {
        finish(null);
      }
    });
  }
  close() {
    this.#release();
  }
};

// src/shared/cpu/digest.mjs
async function hash(blob, legacyHash2) {
  const bytes = await blob.arrayBuffer();
  const digest = globalThis.crypto?.subtle ? new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)) : await legacyHash2(bytes);
  return digest;
}

// src/shared/transfer/integrity.mjs
function createVerifier({ checker: checker2, legacyHash: legacyHash2 }) {
  const heavyBytes2 = 1024 * 1024;
  async function verifiedDigest(blob, signal) {
    signal?.throwIfAborted();
    if (blob.size >= heavyBytes2) {
      const digest = await checker2.check(blob, signal);
      signal?.throwIfAborted();
      if (digest) return digest;
    }
    return hash(blob, legacyHash2);
  }
  async function verify2(blob, spec, url, signal) {
    const expected = blob.size === spec[0] ? spec[1] : blob.size === spec[2] ? spec[3] : null;
    if (!expected) throw failure(url, "integrity");
    const actual = await verifiedDigest(blob, signal);
    const hex = Array.from(actual, (n) => n.toString(16).padStart(2, "0")).join("");
    if (hex !== expected) throw failure(url, "integrity");
    return blob;
  }
  return { verify: verify2, heavyBytes: heavyBytes2 };
}

// src/shared/transfer/resume.mjs
function createResume({ store: store2, currentJob }) {
  function forgetPrefix2(prefix) {
    if (prefix && store2.prefix === prefix) {
      clearTimeout(prefix.timer);
      store2.prefix = null;
    }
  }
  function keepPrefix2(url, spec, job, previous, blob, etag) {
    if (currentJob(spec[1]) !== job || !blob.size || blob.size >= spec[0]) return;
    const expires = previous?.expires ?? Date.now() + 12e4;
    const attempts = (previous?.attempts || 0) + 1;
    forgetPrefix2(store2.prefix);
    if (attempts > 3 || expires <= Date.now()) return;
    const prefix = { url, hash: spec[1], blob, etag, expires, attempts, speculative: job.priority === "low" };
    store2.prefix = prefix;
    prefix.timer = setTimeout(() => forgetPrefix2(prefix), expires - Date.now());
    prefix.timer.unref?.();
  }
  function validSuffix2(response, prefix, total) {
    const h = response.headers;
    const match = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(h.get("Content-Range") || "");
    return response.status === 206 && !response.redirected && !h.has("Content-Encoding") && match && Number(match[1]) === prefix.blob.size && Number(match[2]) === total - 1 && Number(match[3]) === total && Number(h.get("Content-Length")) === total - prefix.blob.size && (!prefix.etag || h.get("ETag") === prefix.etag);
  }
  async function readBody2(response, url, spec, job, prefix, progress) {
    const parts = prefix ? [prefix.blob] : [];
    let length = prefix?.blob.size || 0;
    const step = 256 * 1024;
    let batch = null, bytes = 0;
    const flush = () => {
      if (bytes) parts.push(new Blob([batch.subarray(0, bytes)]));
      batch = null;
      bytes = 0;
    };
    const finish = () => {
      flush();
      return new Blob(parts);
    };
    try {
      await response.body.pipeTo(new WritableStream({
        write(chunk) {
          if (!chunk.byteLength) return;
          if ((length += chunk.byteLength) > spec[0]) throw failure(url, "integrity");
          for (let offset = 0; offset < chunk.byteLength; ) {
            batch ??= new Uint8Array(step);
            const count = Math.min(step - bytes, chunk.byteLength - offset);
            batch.set(chunk.subarray(offset, offset + count), bytes);
            bytes += count;
            offset += count;
            if (bytes === step) flush();
          }
          progress();
        }
      }), { signal: job.controller.signal });
      if (length !== spec[0]) throw failure(url, "network");
      return finish();
    } catch (error) {
      if (error.code !== "integrity" && length > (prefix?.blob.size || 0) && length < spec[0]) {
        keepPrefix2(url, spec, job, prefix, finish(), response.headers.get("ETag"));
      }
      throw error;
    }
  }
  return { forgetPrefix: forgetPrefix2, validSuffix: validSuffix2, readBody: readBody2, keepPrefix: keepPrefix2 };
}

// src/shared/transfer/download.mjs
function createDownload({ store: store2, body: body2, verify: verify2, readBody: readBody2, forgetPrefix: forgetPrefix2, validSuffix: validSuffix2, record: record2, onHeaders, onProgress }) {
  async function download2(url, spec, job) {
    let prefix = url === body2 ? store2.prefix : null;
    if (prefix && (prefix.url !== url || prefix.hash !== spec[1] || prefix.expires <= Date.now())) {
      forgetPrefix2(prefix);
      prefix = null;
    }
    if (prefix && job.priority === "high") prefix.speculative = false;
    try {
      const blob = await transfer(url, spec, job, prefix);
      forgetPrefix2(prefix);
      return blob;
    } catch (error) {
      if (!prefix || !["range", "integrity"].includes(error.code)) throw error;
      forgetPrefix2(prefix);
      if (error.retryAfterMs) throw error;
      return transfer(url, spec, job, null);
    }
  }
  async function transfer(url, spec, job, prefix) {
    const controller = job.controller;
    if (controller.signal.aborted) throw controller.signal.reason;
    const timeout = failure(url, "timeout");
    let timer;
    const arm = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(timeout), ms);
    };
    let lastByte = 0, lastNotice = 0;
    const checkProgress = () => {
      const left = 15e3 - (performance.now() - lastByte);
      if (left <= 0) controller.abort(timeout);
      else timer = setTimeout(checkProgress, Math.ceil(left));
    };
    const progress = () => {
      if (!lastByte) {
        clearTimeout(timer);
        timer = setTimeout(checkProgress, 15e3);
      }
      lastByte = performance.now();
      if (onProgress && lastByte - lastNotice > 1500) {
        lastNotice = lastByte;
        onProgress();
      }
    };
    let blob;
    try {
      arm(6e4);
      const headers = {};
      if (prefix) {
        headers.Range = "bytes=" + prefix.blob.size + "-";
        if (prefix.etag?.startsWith('"')) headers["If-Range"] = prefix.etag;
      }
      record2("GET", job);
      const response = await fetch(url, {
        signal: controller.signal,
        headers,
        priority: job.priority,
        cache: prefix || store2.failed.has(spec[1]) ? "reload" : "default"
      });
      progress();
      job.received = true;
      onHeaders?.();
      if (prefix && response.status === 200 && !response.headers.has("Content-Range")) {
        forgetPrefix2(prefix);
        prefix = null;
      }
      if (prefix && (response.ok || response.status === 416)) {
        if (!validSuffix2(response, prefix, spec[0])) {
          await optional(() => response.body?.cancel());
          throw failure(url, "range", response.status, delay(response));
        }
      } else await checkedResponse(response, url);
      if (!response.body) throw failure(url, "integrity");
      const h = response.headers;
      const resumable = url === body2 && response.status === 200 && !response.redirected && !h.has("Content-Encoding") && !h.has("Content-Range") && h.get("Accept-Ranges") !== "none" && Number(h.get("Content-Length")) === spec[0];
      if (prefix || resumable) {
        blob = await readBody2(response, url, spec, job, prefix, progress);
      } else {
        let length = 0;
        const bound = Math.max(spec[0], spec[2] || 0);
        const stream = response.body.pipeThrough(new TransformStream({
          transform(chunk, output) {
            if ((length += chunk.byteLength) > bound) throw failure(url, "integrity");
            if (chunk.byteLength) progress();
            output.enqueue(chunk);
          }
        }), { signal: controller.signal });
        blob = await new Response(stream).blob();
      }
    } catch (error) {
      if (controller.signal.aborted) throw controller.signal.reason;
      if (error.url) throw error;
      throw Object.assign(failure(url, "network"), { cause: error });
    } finally {
      clearTimeout(timer);
    }
    return verify2(blob, spec, url, controller.signal);
  }
  return download2;
}

// src/shared/transfer/cache.mjs
function createCacheReader({ store: store2, cacheName: cacheName2, body: body2, verify: verify2, download: download2, forgetPrefix: forgetPrefix2, checker: checker2, heavyBytes: heavyBytes2, storage: storage2 }) {
  async function acquire2(url, spec, job) {
    const key = spec[1];
    if (spec[0] >= heavyBytes2) checker2.start();
    const slot = new URL(import.meta.url);
    slot.pathname = "/.portfolio-cache/" + key;
    slot.search = slot.hash = "";
    const io = (operation) => storage2(job.controller.signal, operation);
    const cache = await io(() => caches.open(cacheName2));
    const hit = cache && await io(() => cache.match(slot));
    if (hit) {
      const blob = await io(async () => {
        const data = await hit.blob();
        try {
          return await verify2(data, spec, url, job.controller.signal);
        } catch (error) {
          if (error?.code === "integrity") return null;
          throw error;
        }
      });
      if (blob) {
        if (url === body2) forgetPrefix2(store2.prefix);
        job.persisted = true;
        return blob;
      }
      if (blob === null) await io(() => cache.delete(slot));
    }
    const deadline = store2.waits.get(key) ?? (cache && await io(async () => (await cache.match(slot + "/wait"))?.json()));
    if (deadline) {
      const remaining = deadline.until - Date.now();
      if (remaining > 0) throw failure(url, "http", deadline.status, remaining);
      store2.waits.delete(key);
      if (cache) await io(() => cache.delete(slot + "/wait"));
    }
    try {
      const blob = await download2(url, spec, job);
      store2.failed.delete(key);
      job.persisted = cache && await io(async () => {
        await cache.put(slot, new Response(blob));
        return true;
      });
      return blob;
    } catch (error) {
      if (error.name !== "AbortError") store2.failed.add(key);
      if (error.retryAfterMs > 0) {
        const wait = { until: Date.now() + error.retryAfterMs, status: error.status };
        store2.waits.set(key, wait);
        if (cache) await io(() => cache.put(slot + "/wait", new Response(JSON.stringify(wait))));
      }
      throw error;
    }
  }
  return acquire2;
}

// src/shared/transfer/dispatch.mjs
import { TransferPool } from "/common/transfer-pool.d886239480333469.js";
function createTransfers({ store: store2, cacheName: cacheName2, melee: melee2, resourceURL: resourceURL2, manifestFile, acquire: acquire2, withLock: withLock2, record: record2, lane: lane2 }) {
  const protectedCycle = new Set(melee2.map(resourceURL2));
  const recent2 = store2.recent ??= /* @__PURE__ */ new Map();
  const pool2 = store2.pool ??= new TransferPool({
    online: () => navigator.onLine !== false,
    // Two streams until the first selected body is available, then the
    // normal cap. Explicit 3G limits and unrelated page hints stay unchanged.
    limit: () => navigator.connection?.effectiveType === "3g" || lane2.single ? 2 : 4,
    emit: record2,
    protectedKey: (job, selected) => protectedCycle.has(selected.url) && protectedCycle.has(job.url),
    refresh: async (j) => {
      const file = manifestFile(j.url);
      const response = await fetch(new URL(file, import.meta.url), { cache: "reload" });
      if (response.ok) record2((await response.text()).includes(j.key) ? "same-version" : "manifest-mismatch", j);
    },
    load: async (j) => {
      const { key, url, spec } = j;
      const blob = await withLock2(cacheName2 + ":" + key, j.controller.signal, () => acquire2(url, spec, j), url);
      if (!j.controller.signal.aborted) {
        if (!j.persisted) store2.ready.set(key, { blob });
        else if (typeof WeakRef === "function" && protectedCycle.has(url)) recent2.set(key, new WeakRef(blob));
      }
      return blob;
    }
  });
  return { pool: pool2, recent: recent2 };
}

// src/shared/transfer/preload.mjs
function createPreload({ catalog: catalog2, store: store2, requestBytes: requestBytes2, pool: pool2, lane: lane2, body: body2, cycle: cycle2, protectedCycle, resourceURL: resourceURL2, files: files2, orderSource, readOrder: readOrder2 }) {
  const hintQueues = store2.hintQueues ??= /* @__PURE__ */ new Map();
  if (!hintQueues.has(orderSource.href)) {
    hintQueues.set(orderSource.href, { active: null, completed: /* @__PURE__ */ new Map(), orderFailures: 0 });
  }
  const queueState = hintQueues.get(orderSource.href);
  function canWarm2() {
    const net = navigator.connection;
    return !document.hidden && navigator.onLine !== false && !net?.saveData && !/^(slow-)?2g$/.test(net?.effectiveType || "") && !(net?.downlink > 0 && net.downlink < 1);
  }
  let lease = new AbortController();
  const hint = (url) => requestBytes2(url, { priority: 2, signal: lease.signal });
  function warmCycle2() {
    if (canWarm2()) return hint(cycle2);
  }
  function warmBody() {
    if (canWarm2()) return hint(body2);
  }
  async function preferCycle2() {
    if (!canWarm2()) return;
    const controller = new AbortController(), { signal } = controller;
    const stop = () => controller.abort();
    const guard = lease.signal;
    guard.addEventListener("abort", stop, { once: true });
    window.addEventListener("hashchange", stop, { once: true });
    window.addEventListener("pagehide", stop, { once: true });
    try {
      const orderedPaths = await readOrder2(orderSource.href);
      if (signal.aborted || !canWarm2()) return;
      lane2.single = true;
      await Promise.allSettled(orderedPaths(files2).map(resourceURL2).filter((url) => protectedCycle.has(url)).map(async (url) => {
        try {
          await requestBytes2(url, { priority: 1, signal });
        } finally {
          if (url === body2) {
            lane2.single = false;
            pool2.pump();
          }
        }
      }));
    } catch {
    } finally {
      guard.removeEventListener("abort", stop);
      window.removeEventListener("hashchange", stop);
      window.removeEventListener("pagehide", stop);
    }
  }
  async function warmQueue2(onReady, onQueued) {
    if (!warm.orderModule) return true;
    if (!canWarm2()) return false;
    const signal = lease.signal;
    const suffix = queueState.orderFailures ? "?resume=" + queueState.orderFailures : "";
    const orderedPaths = await readOrder2(orderSource.href + suffix).catch((e) => {
      queueState.orderFailures++;
      throw e;
    });
    if (signal.aborted || !canWarm2()) return false;
    const jobs = orderedPaths(files2).map(async (path) => {
      const url = resourceURL2(path), key = catalog2.get(url)[1];
      if (!queueState.completed.has(key)) {
        await requestBytes2(url, { priority: 2, signal });
        queueState.completed.set(key, path);
      }
      if (!signal.aborted && typeof onReady === "function" && canWarm2()) void optional(() => onReady(path));
    });
    if (!signal.aborted && canWarm2() && onQueued) void optional(onQueued);
    try {
      await Promise.all(jobs);
      return !signal.aborted;
    } catch (error) {
      if (!signal.aborted) throw error;
      return false;
    }
  }
  // Assets beyond the queue above, for a page the reader may open next.
  async function warmPaths2(paths) {
    if (!canWarm2()) return;
    await Promise.all(paths.map((path) => hint(resourceURL2(path))));
  }
  function stopHints2() {
    lease.abort();
    lease = new AbortController();
  }
  return { canWarm: canWarm2, warmCycle: warmCycle2, warmBody, preferCycle: preferCycle2, warmQueue: warmQueue2, warmPaths: warmPaths2, stopHints: stopHints2 };
}

// src/shared/transfer/body-reader.mjs
function bodyReader({ open, record: record2, remember, portTimeout = 2500, headerTimeout = 65e3, idleTimeout = 2e4 }) {
  let backoff = 0;
  function read(url, spec, job, reload) {
    const { signal } = job.controller;
    signal.throwIfAborted();
    if (Date.now() < backoff) return null;
    let worker;
    try {
      worker = open();
    } catch {
      backoff = Date.now() + 3e4;
      return null;
    }
    if (!worker) return null;
    return new Promise((resolve, reject) => {
      let sent = false, closed = false, timer;
      const finish = (value, error) => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        worker.terminate();
        signal.removeEventListener("abort", cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = () => finish(null, signal.reason);
      const unavailable = (event) => {
        event?.preventDefault?.();
        backoff = Date.now() + 3e4;
        finish(null, sent ? failure(url, "network") : null);
      };
      const watch = (ms) => {
        clearTimeout(timer);
        timer = setTimeout(unavailable, ms);
      };
      worker.onerror = worker.onmessageerror = unavailable;
      worker.onmessage = ({ data }) => {
        if (closed) return;
        if (!sent) {
          if (data?.type !== "available") return unavailable();
          try {
            worker.postMessage({ type: "receive", key: spec[1], priority: job.priority, reload });
            sent = true;
            watch(headerTimeout);
          } catch {
            unavailable();
          }
          return;
        }
        switch (data?.type) {
          case "GET":
            record2("GET", job);
            break;
          case "headers":
            job.received = true;
            watch(idleTimeout);
            break;
          case "progress":
            watch(idleTimeout);
            break;
          case "complete":
            if (data.blob instanceof Blob) finish(data.blob);
            else unavailable();
            break;
          case "failed":
            if (data.partial?.blob instanceof Blob && data.code !== "integrity")
              remember(url, spec, job, null, data.partial.blob, data.partial.etag);
            finish(null, failure(url, data.code || "network", data.status, data.retryAfterMs));
            break;
          default:
            unavailable();
        }
      };
      signal.addEventListener("abort", cancel, { once: true });
      if (signal.aborted) cancel();
      else watch(portTimeout);
    });
  }
  return read;
}

// src/shared/transfer/body-receiver.mjs
function serveBody({ scope, body: body2, spec, createDownload: createDownload2, createResume: createResume2 }) {
  let accepted = false;
  scope.onmessage = async ({ data }) => {
    if (accepted || data?.type !== "receive" || data.key !== spec[1]) return;
    accepted = true;
    const store2 = { failed: new Set(data.reload ? [spec[1]] : []) };
    const job = { controller: new AbortController(), priority: data.priority };
    const send = (type, detail = {}) => scope.postMessage({ type, ...detail });
    const record2 = (type) => send(type);
    const resume = createResume2({ store: store2, currentJob: () => job });
    const read = createDownload2({
      store: store2,
      body: body2,
      verify: (blob) => blob,
      ...resume,
      record: record2,
      onHeaders: () => send("headers"),
      onProgress: () => send("progress")
    });
    try {
      const blob = await read(body2, spec, job);
      send("complete", { blob });
    } catch (error) {
      const { code, status, retryAfterMs } = error;
      const partial = store2.prefix;
      send("failed", {
        code,
        status,
        retryAfterMs,
        partial: partial && { blob: partial.blob, etag: partial.etag }
      });
    }
  };
  scope.postMessage({ type: "available" });
}

// src/shared/transfer/store.mjs
var store = sessionStore();
var { catalog, body, cycle, resourceURL } = createCatalog(files, hints, profileImages, members, locations);
var checker = new ByteChecker();
var { verify, heavyBytes } = createVerifier({ checker, legacyHash });
var { forgetPrefix, readBody, validSuffix, keepPrefix } = createResume({ store, currentJob: (key) => store.pool?.jobs.get(key) });
var localDownload = createDownload({ store, body, verify, readBody, forgetPrefix, validSuffix, record });
var bodyLane = "portfolio-body-receiver";
if (typeof window === "undefined" && globalThis.name === bodyLane)
  serveBody({ scope: globalThis, body, spec: catalog.get(body), createDownload, createResume });
var receive = bodyReader({
  open: () => typeof window !== "undefined" && typeof Worker === "function" ? new Worker(workerURL(import.meta.url), { type: "module", name: bodyLane }) : null,
  remember: keepPrefix,
  record
});
async function download(url, spec, job) {
  if (url === body && !store.prefix) {
    const blob = await receive(url, spec, job, store.failed.has(spec[1]));
    if (blob) return verify(blob, spec, url, job.controller.signal);
  }
  return localDownload(url, spec, job);
}
var acquire = createCacheReader({ store, cacheName, body, verify, download, forgetPrefix, checker, heavyBytes, storage });
var lane = store.lane ??= { single: false };
var log = store.events ??= [];
function record(event, { url, rank, key }, ms) {
  if (log.length >= 2048) log.splice(0, 256);
  log.push({ event, url, key, rank, ms, at: Date.now() });
}
var { pool, recent } = createTransfers({ store, cacheName, melee, resourceURL, manifestFile: locations.manifestFile, acquire, withLock, record, lane });
if (typeof window !== "undefined") {
  addEventListener("online", () => pool.wake());
  addEventListener("pageshow", (event) => {
    if (event.persisted) pool.wake();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) pool.pump();
  });
}
function events() {
  return log.slice();
}
function requestBytes(url, { priority = 0, signal } = {}) {
  const spec = catalog.get(String(url));
  if (!spec) throw new Error("Unregistered resource " + url);
  if (signal?.aborted) return Promise.reject(signal.reason);
  const memory = store.ready.get(spec[1]);
  if (memory) return Promise.resolve(memory.blob);
  const reusable = recent.get(spec[1])?.deref();
  if (reusable) return Promise.resolve(reusable);
  return pool.request(spec[1], String(url), spec, { priority, signal });
}
function hasAsset(url) {
  return catalog.has(String(url));
}
async function assetResponse(url, options = {}) {
  if (!hasAsset(url)) return checkedResponse(await fetch(url, { signal: options.signal }), String(url));
  const data = await requestBytes(url, options);
  options.signal?.throwIfAborted();
  return new Response(data);
}
// The resource list names the body and the first scene. Unpack in that order.
var openingAssets = new Set(melee.map(resourceURL));
function unpackRank(url) {
  if (String(url) === body) return 0;
  return openingAssets.has(String(url)) ? 1 : 2;
}
function preparationPorts() {
  return { primary: checker, make: () => new ByteChecker(), emit: record, spec: (url) => catalog.get(String(url)), priorityFor: unpackRank };
}
var { canWarm, warmCycle, warmBody: warmAko, preferCycle, warmQueue, warmPaths, stopHints } = createPreload({
  catalog,
  store,
  requestBytes,
  pool,
  lane,
  body,
  cycle,
  protectedCycle: openingAssets,
  resourceURL,
  files,
  orderSource: locations.orderSource,
  readOrder
});
if (typeof window !== "undefined") addEventListener("pagehide", () => {
  stopHints();
  checker.close();
});
export {
  assetResponse,
  canWarm,
  checkedResponse,
  events,
  hasAsset,
  preferCycle,
  preparationPorts,
  requestBytes,
  stopHints,
  warmAko,
  warmCycle,
  warmPaths,
  warmQueue
};
