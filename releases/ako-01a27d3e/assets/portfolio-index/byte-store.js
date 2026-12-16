import {files,hints,profileImages} from '../../../ako-01a27a39/assets/portfolio-index/byte-catalog.js';

// This module knows addresses and bytes only. No Three.js, DOM rendering or
// decoder is loaded by the index. Hashes identify both compressed and decoded
// responses because a static host may serve .gz with Content-Encoding: gzip.
// Resolve the requested member, never the directory itself.
const resourceURL = name => {
  const member = '../../../ako-01a27a39/ako-visualization/assets/integrated/' + name;
  return new URL(member, import.meta.url).href;
};
const releaseEntryURL = new URL('../../../cb0ad69efedd26f2/index.html', import.meta.url);
const catalog = new Map(Object.entries(files).map(([name, spec]) => [resourceURL(name), spec]));
for (const [name, spec] of Object.entries(profileImages)) {
  catalog.set(new URL(name, releaseEntryURL).href, spec);
}
const body = resourceURL(hints.body);
const cycle = resourceURL(hints.cycle);
const cacheName = 'portfolio-bytes-v1';

// A same-origin reader frame can adopt the shell's in-flight Promise, even
// with storage disabled. Other tabs use a lock and recheck storage under it.
function createStore() {
  return {pending: new Map(), ready: new Map(), waits: new Map(), failed: new Set()};
}
function sessionStore() {
  try {
    if (typeof window !== 'undefined' && window.top.location.origin === location.origin) {
      return window.top[Symbol.for(cacheName)] ??= createStore();
    }
  } catch {} // Cross-origin embedding.
  return createStore();
}
const store = sessionStore();
const hintQueues = store.hintQueues ??= new Map();
const orderSource = new URL('../../../ako-01a27a39/assets/portfolio-index/ako-order.js', import.meta.url);
if (!hintQueues.has(orderSource.href)) {
  hintQueues.set(orderSource.href, {active: null, completed: new Map(), orderFailures: 0});
}
const akoWarm = hintQueues.get(orderSource.href);
const optional = async operation => {
  try {return await operation();} catch {return undefined;}
};
const cacheTimeout = 2500;
const lockTimeout = 20000;

// CacheStorage cannot be cancelled. Ignore late results and keep mutations of
// the in-memory store outside the timed operation. Lock requests can also be
// withdrawn, and must stop their queue timer before the transfer starts.
async function bounded(signal, ms, operation) {
  if (signal.aborted) throw signal.reason;
  const controller = new AbortController();
  const timeout = new DOMException('Storage wait expired', 'TimeoutError');
  let timer, cancel;
  const stop = () => {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  };
  const expired = new Promise((_, reject) => {
    const end = reason => {
      reject(reason);
      controller.abort(reason);
    };
    cancel = () => end(signal.reason);
    signal.addEventListener('abort', cancel, {once:true});
    timer = setTimeout(() => end(timeout), ms);
  });
  try {
    return await Promise.race([expired, operation(controller.signal, stop)]);
  } finally {stop();}
}
async function storage(signal, operation) {
  try {return await bounded(signal, cacheTimeout, operation);}
  catch {
    if (signal.aborted) throw signal.reason;
    return undefined;
  }
}
async function withLock(key, signal, run, url) {
  const locks = await optional(() => navigator.locks);
  if (signal.aborted) throw signal.reason;
  if (!locks?.request) return run();
  let started = false;
  try {
    return await bounded(signal, lockTimeout, (queue, acquired) =>
      locks.request(key, {signal: queue}, () => {
        if (queue.aborted || signal.aborted) throw queue.reason ?? signal.reason;
        acquired();
        started = true;
        return run();
      }));
  } catch (error) {
    // A rejected loader must never be mistaken for unavailable storage.
    if (started || signal.aborted) throw error;
    if (error?.name === 'TimeoutError') {
      const state = await storage(signal, () => locks.query());
      // A large, healthy download in another tab can outlast our queue
      // budget. Let the caller's recovery policy retry under the same lock.
      if (state?.held?.some(lock => lock.name === key)) throw failure(url, 'timeout');
    }
    return run();
  }
}

function failure(url, code, status = 0, retryAfterMs = 0) {
  return Object.assign(new Error('Asset ' + code + ' ' + status + ' ' + url),
    {url, code, status, retryAfterMs});
}
function delay(response) {
  const value = response.headers?.get('Retry-After');
  if (!value) return 0;
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(ms) ? Math.max(ms, 0) : 0;
}
export async function checkedResponse(response, url) {
  if (response.ok && response.status !== 206) return response;
  await optional(() => response.body?.cancel());
  throw failure(url, 'http', response.status, delay(response));
}
async function verify(blob, spec, url) {
  const expected = blob.size === spec[0] ? spec[1] : blob.size === spec[2] ? spec[3] : null;
  if (!expected) throw failure(url, 'integrity');
  const bytes = await blob.arrayBuffer();
  const actual = globalThis.crypto?.subtle
    ? new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    : await (await import('../../../ako-01a27a39/assets/portfolio-index/byte-sha.js')).sha256(bytes);
  const hex = Array.from(actual, n => n.toString(16).padStart(2, '0')).join('');
  if (hex !== expected) throw failure(url, 'integrity');
  return blob;
}
// Only one incomplete body per tab. It is private to this exact revision and
// never appears in CacheStorage or a reader until the full digest matches.
function forgetPrefix(prefix) {
  if (prefix && store.prefix === prefix) {
    clearTimeout(prefix.timer);
    store.prefix = null;
  }
}
function keepPrefix(url, spec, job, previous, blob, etag) {
  if (store.pending.get(spec[1]) !== job || !blob.size || blob.size >= spec[0]) return;
  const expires = previous?.expires ?? Date.now() + 120000;
  const attempts = (previous?.attempts || 0) + 1;
  forgetPrefix(store.prefix);
  if (attempts > 3 || expires <= Date.now()) return;
  const prefix = {url, hash: spec[1], blob, etag, expires, attempts, speculative: job.priority === 'low'};
  store.prefix = prefix;
  prefix.timer = setTimeout(() => forgetPrefix(prefix), expires - Date.now());
  prefix.timer.unref?.();
}
function validSuffix(response, prefix, total) {
  const h = response.headers;
  const match = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(h.get('Content-Range') || '');
  return response.status === 206 && !response.redirected && !h.has('Content-Encoding') &&
    match && Number(match[1]) === prefix.blob.size && Number(match[2]) === total - 1 &&
    Number(match[3]) === total && Number(h.get('Content-Length')) === total - prefix.blob.size &&
    (!prefix.etag || h.get('ETag') === prefix.etag);
}
async function readBody(response, url, spec, job, prefix, progress) {
  // Compact incoming chunks in bounded batches; a retry references the old
  // immutable Blob instead of copying all previously received bytes again.
  const parts = prefix ? [prefix.blob] : [];
  let length = prefix?.blob.size || 0;
  let batch = [], bytes = 0;
  try {
    await response.body.pipeTo(new WritableStream({
      write(chunk) {
        if (!chunk.byteLength) return;
        if ((length += chunk.byteLength) > spec[0]) throw failure(url, 'integrity');
        batch.push(chunk);
        if ((bytes += chunk.byteLength) >= 1048576) {
          parts.push(new Blob(batch));
          batch = [];
          bytes = 0;
        }
        progress();
      }
    }), {signal: job.controller.signal});
    if (length !== spec[0]) throw failure(url, 'network');
    return new Blob([...parts, ...batch]);
  } catch (error) {
    if (error.code !== 'integrity' && length > (prefix?.blob.size || 0) && length < spec[0]) {
      keepPrefix(url, spec, job, prefix, new Blob([...parts, ...batch]), response.headers.get('ETag'));
    }
    throw error;
  }
}
async function download(url, spec, job) {
  let prefix = url === body ? store.prefix : null;
  if (prefix && (prefix.url !== url || prefix.hash !== spec[1] || prefix.expires <= Date.now())) {
    forgetPrefix(prefix);
    prefix = null;
  }
  if (prefix && job.priority === 'high') prefix.speculative = false;
  try {
    const blob = await transfer(url, spec, job, prefix);
    forgetPrefix(prefix);
    return blob;
  } catch (error) {
    // Refused ranges, mismatched validators and corrupt joins fall back once.
    // Ordinary network failures remain with the route's recovery scheduler.
    if (!prefix || !['range', 'integrity'].includes(error.code)) throw error;
    forgetPrefix(prefix);
    if (error.retryAfterMs) throw error;
    return transfer(url, spec, job, null);
  }
}
async function transfer(url, spec, job, prefix) {
  const controller = job.controller;
  if (controller.signal.aborted) throw controller.signal.reason;
  const timeout = failure(url, 'timeout');
  let timer;
  const progress = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(timeout), 15000);
  };
  let blob;
  try {
    progress();
    const headers = {};
    if (prefix) {
      headers.Range = 'bytes=' + prefix.blob.size + '-';
      if (prefix.etag?.startsWith('"')) headers['If-Range'] = prefix.etag;
    }
    const response = await fetch(url, {
      signal: controller.signal,
      headers,
      priority: job.priority,
      cache: prefix || store.failed.has(spec[1]) ? 'reload' : 'default',
    });
    if (prefix && response.status === 200 && !response.headers.has('Content-Range')) {
      // A non-range server already sent the complete replacement in this GET.
      forgetPrefix(prefix);
      prefix = null;
    }
    if (prefix && (response.ok || response.status === 416)) {
      if (!validSuffix(response, prefix, spec[0])) {
        await optional(() => response.body?.cancel());
        throw failure(url, 'range', response.status, delay(response));
      }
    } else await checkedResponse(response, url);
    if (!response.body) throw failure(url, 'integrity');
    const h = response.headers;
    const resumable = url === body && response.status === 200 && !response.redirected &&
      !h.has('Content-Encoding') && !h.has('Content-Range') && h.get('Accept-Ranges') !== 'none' &&
      Number(h.get('Content-Length')) === spec[0];
    if (prefix || resumable) {
      blob = await readBody(response, url, spec, job, prefix, progress);
    } else {
      let length = 0;
      const bound = Math.max(spec[0], spec[2] || 0);
      const stream = response.body.pipeThrough(new TransformStream({
        transform(chunk, output) {
          if ((length += chunk.byteLength) > bound) throw failure(url, 'integrity');
          if (chunk.byteLength) progress();
          output.enqueue(chunk);
        },
      }), {signal: controller.signal});
      blob = await new Response(stream).blob();
    }
  } catch (error) {
    if (controller.signal.aborted) throw controller.signal.reason;
    if (error.url) throw error;
    throw Object.assign(failure(url, 'network'), {cause: error});
  } finally {clearTimeout(timer);}
  return verify(blob, spec, url);
}

async function acquire(url, spec, job) {
  const key = spec[1];
  // CacheStorage key only. It has no backing file or network request.
  const slot = new URL(import.meta.url);
  slot.pathname = '/.portfolio-cache/' + key;
  slot.search = slot.hash = '';
  const io = operation => storage(job.controller.signal, operation);
  const cache = await io(() => caches.open(cacheName));
  const hit = cache && await io(() => cache.match(slot));
  if (hit) {
    const blob = await io(async () => {
      const data = await hit.blob();
      try {return await verify(data, spec, url);}
      catch (error) {
        if (error?.code === 'integrity') return null;
        throw error;
      }
    });
    if (blob) {
      if (url === body) forgetPrefix(store.prefix);
      job.persisted = true;
      return blob;
    }
    // A stalled read has not proved that a cached copy is corrupt.
    if (blob === null) await io(() => cache.delete(slot));
  }
  const deadline = store.waits.get(key) ?? (cache && await io(async () =>
    (await cache.match(slot + '/wait'))?.json()));
  if (deadline) {
    const remaining = deadline.until - Date.now();
    if (remaining > 0) throw failure(url, 'http', deadline.status, remaining);
    store.waits.delete(key);
    if (cache) await io(() => cache.delete(slot + '/wait'));
  }

  try {
    const blob = await download(url, spec, job);
    store.failed.delete(key);
    // Publish only verified bytes, while still holding the digest lock.
    job.persisted = cache && await io(async () => {
      await cache.put(slot, new Response(blob));
      return true;
    });
    return blob;
  } catch (error) {
    if (error.name !== 'AbortError') store.failed.add(key);
    if (error.retryAfterMs > 0) {
      const wait = {until: Date.now() + error.retryAfterMs, status: error.status};
      store.waits.set(key, wait);
      if (cache) await io(() => cache.put(slot + '/wait', new Response(JSON.stringify(wait))));
    }
    throw error;
  }
}

function request(url, speculative = false, keepCachedInMemory = true) {
  const spec = catalog.get(url);
  const key = spec[1];
  const ready = store.ready.get(key);
  if (ready) {
    if (!speculative) {
      clearTimeout(ready.timer);
      store.ready.delete(key);
    }
    return Promise.resolve(ready.blob);
  }
  const pending = store.pending.get(key);
  if (pending) {
    if (!speculative) pending.priority = 'high';
    return pending.result;
  }
  const job = {priority: speculative ? 'low' : 'high', controller: new AbortController()};
  store.pending.set(key, job);
  job.result = withLock(cacheName + ':' + key, job.controller.signal, () => acquire(url, spec, job), url)
    .then(blob => {
      if (job.priority === 'low' && !job.controller.signal.aborted && (keepCachedInMemory || !job.persisted)) {
        const record = {blob, persisted: job.persisted};
        store.ready.set(key, record);
        // Keep the in-memory shortcut only through the initial handoff.
        // If storage was unavailable this is the sole copy until consumed.
        if (job.persisted) record.timer = setTimeout(() => store.ready.delete(key), 30000);
      }
      return blob;
    }).finally(() => {
      if (store.pending.get(key) === job) store.pending.delete(key);
    });
  return job.result;
}

export function hasAsset(url) {return catalog.has(String(url));}
export async function assetResponse(url) {
  url = String(url);
  if (!hasAsset(url)) return checkedResponse(await fetch(url), url);
  // Independent readers consume independent Blob streams. No Response is
  // cloned or tee'd while a slow consumer is idle.
  return new Response(await request(url));
}
export function canWarm() {
  const net = navigator.connection;
  return !document.hidden && navigator.onLine !== false && !net?.saveData &&
    !/^(slow-)?2g$/.test(net?.effectiveType || '') && !(net?.downlink > 0 && net.downlink < 1);
}
export function warmCycle() {
  if (canWarm()) return request(cycle, true);
}
export function warmAko() {
  if (canWarm()) return request(body, true);
}
// One queue per same-origin shell. A reader frame joining the index's run
// keeps it eligible even if the initiating document is no longer visible.
export function warmQueue(onReady) {
  if (!canWarm()) return Promise.resolve(false);
  const run = akoWarm.active ??= {owners: new Set(), listeners: new Map()};
  run.owners.add(canWarm);
  const result = run.result ??= warmOrdered(run).finally(() => {
    if (akoWarm.active === run) akoWarm.active = null;
  });
  if (typeof onReady === 'function' && !run.listeners.has(onReady)) {
    run.listeners.set(onReady, canWarm);
    for (const path of akoWarm.completed.values()) void optional(() => onReady(path));
  }
  return result;
}

async function warmOrdered(run) {
  const eligible = () => akoWarm.active === run && [...run.owners].some(allowed => allowed());
  // Ordering is optional to byte access; a failed hint module must not prevent
  // the current reader from requesting a required resource.
  const suffix = akoWarm.orderFailures ? '?resume=' + akoWarm.orderFailures : '';
  const {orderedAkoPaths} = await import('../../../ako-01a27a39/assets/portfolio-index/ako-order.js' + suffix).catch(error => {
    akoWarm.orderFailures++;
    throw error;
  });
  // Start transfers in catalog order. Bound in-flight work rather than
  // paying a full round trip per file. On a constrained link stay serial.
  const net=navigator.connection;
  const width=net?.effectiveType==='3g'?2:4;
  const paths=orderedAkoPaths(files)[Symbol.iterator]();
  let stopped=false, failure;
  const allowed=()=>!stopped&&eligible();
  async function consume(){
    while(allowed()){
      let required;
      while(allowed()&&(required=[...store.pending.values()].filter(job=>job.priority==='high')).length){
        await Promise.allSettled(required.map(job=>job.result));
      }
      if(!allowed())return;
      if([...store.ready.values()].some(record=>!record.persisted&&!record.timer)){
        stopped=true;
        return;
      }
      const {value:path,done}=paths.next();
      if(done)return;
      const url=resourceURL(path),key=catalog.get(url)[1];
      if(akoWarm.completed.has(key))continue;
      try{await request(url,true,url===body);}
      catch(error){
        if(eligible())failure??=error;
        stopped=true;
        return;
      }
      if(akoWarm.active!==run)return;
      akoWarm.completed.set(key,path);
      for(const [notify,canReceive] of run.listeners){
        if(canReceive())void optional(()=>notify(path));
      }
      const cached=store.ready.get(key);
      if(cached&&!cached.persisted&&!cached.timer)stopped=true;
    }
  }
  await Promise.all(Array.from({length:width},consume));
  if(failure)throw failure;
  return allowed();
}

export function stopHints() {
  for (const state of hintQueues.values()) state.active = null;
  if (store.prefix?.speculative && store.pending.get(store.prefix.hash)?.priority !== 'high') {
    forgetPrefix(store.prefix);
  }
  for (const [key, job] of store.pending) {
    if (job.priority !== 'low') continue;
    store.pending.delete(key);
    job.controller.abort();
  }
}
