// src/bindings/compat.mjs
async function legacyHash(bytes) {
  return (await import("../../../ako-01a27a39/assets/portfolio-index/byte-sha.js")).sha256(bytes);
}

// src/shared/cpu/inflate.mjs
var running = /* @__PURE__ */ new Map();
async function unpack(blob, expected, id, runtime = globalThis) {
  if (!Number.isSafeInteger(expected) || expected < 1 || expected > 48 * 1024 * 1024) throw Error("size");
  const reader = blob.stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  running.set(id, reader);
  let cursor = 0, beat = runtime.performance.now();
  const bytes = new Uint8Array(expected);
  try {
    for (; ; ) {
      const { value, done } = await reader.read();
      if (done) break;
      if (cursor + value.byteLength > expected) throw Error("oversize");
      bytes.set(value, cursor);
      cursor += value.byteLength;
      if (runtime.performance.now() - beat > 12) {
        if (runtime.scheduler?.yield) await runtime.scheduler.yield();
        else await new Promise((resolve) => runtime.setTimeout(resolve, 0));
        beat = runtime.performance.now();
      }
    }
    if (cursor !== expected) throw Error("truncated");
    return bytes.buffer;
  } catch (e) {
    await reader.cancel().catch(() => {
    });
    throw e;
  } finally {
    running.delete(id);
    reader.releaseLock();
  }
}
var cancelUnpack = (id) => running.get(id)?.cancel();

// src/shared/cpu/digest.mjs
async function hash(blob, legacyHash2) {
  const bytes = await blob.arrayBuffer();
  const digest = globalThis.crypto?.subtle ? new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)) : await legacyHash2(bytes);
  return digest;
}

// src/shared/cpu/worker.mjs
self.onmessage = async ({ data: { id, blob, size, cancel } }) => {
  try {
    if (cancel) {
      await cancelUnpack(cancel);
      return;
    }
    if (size) {
      const unpacked = await unpack(blob, size, id);
      self.postMessage({ id, unpacked }, [unpacked]);
      return;
    }
    const digest = await hash(blob, legacyHash);
    self.postMessage({ id, digest });
  } catch {
    self.postMessage({ id });
  }
};
