// src/ako/staging/worker.mjs
import { useBroker } from "../../../ako-01a27a39/ako-visualization/runtime/reader-bytes.js";
import { FrameSource, ImpactHistory, catalog } from "../../../ako-01a27a39/ako-visualization/frame-source.js";
import { renderers } from "../../../ako-01a27a39/ako-visualization/runtime/renderer-provider.js";
import { planForRoute } from "../../../ako-01a27a39/ako-visualization/runtime/route-plan.js";
import { meleeWindows } from "../../../ako-01a27a39/ako-visualization/impact-model.js";

// src/ako/staging/receive.mjs
var packets = /* @__PURE__ */ new WeakMap();
function receiveStaged(bytes, receipt) {
  let outstanding = true;
  function ack() {
    if (!outstanding) return;
    outstanding = false;
    try {
      receipt.postMessage(true);
    } finally {
      receipt.close();
    }
  }
  const response = new Response(new ReadableStream({
    pull(c) {
      c.enqueue(new Uint8Array(bytes));
      c.close();
      ack();
    },
    cancel: ack
  }, { highWaterMark: 0 }));
  packets.set(response, { bytes, ack });
  return response;
}
function consumePacket(response) {
  const packet = packets.get(response);
  if (packet) packets.delete(response);
  return packet;
}

// src/ako/staging/broker.mjs
function createBroker({ useBroker: useBroker2, current: current2, ownsDisplay, activeRecord, send: send2 }) {
  const pendingAssets2 = /* @__PURE__ */ new Set();
  useBroker2((url) => new Promise((resolve, reject) => {
    let port, timer, ended = false;
    function detach() {
      clearTimeout(timer);
      if (port) {
        port.onmessage = null;
        port.close();
        port = null;
      }
    }
    function complete(error, blob, receipt) {
      if (ended) return;
      ended = true;
      detach();
      pendingAssets2.delete(request);
      if (error) reject(Object.assign(Error(error.message), error));
      else if (receipt) resolve(receiveStaged(blob, receipt));
      else resolve(new Response(blob));
    }
    function request() {
      if (ended) return;
      detach();
      const owner = current2(), routeOwner = activeRecord();
      if (!owner) return complete(Error("No asset owner"));
      const { port1, port2 } = new MessageChannel();
      port = port1;
      const watch = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (port === port1) complete(Error("Window response timeout"));
        }, 3e4);
      };
      watch();
      port1.onmessage = ({ data: { blob, error, waiting, receipt } }) => {
        if (port !== port1 || owner !== current2()) {
          if (receipt) {
            receipt.postMessage(false);
            receipt.close();
          }
          return;
        }
        if (waiting) {
          watch();
          if (ownsDisplay(owner) && activeRecord() && activeRecord() === routeOwner && !routeOwner.done && routeOwner.seq != null)
            send2(owner, { op: "progress", key: routeOwner.route.key, seq: routeOwner.seq });
          return;
        }
        complete(error, blob, receipt);
      };
      try {
        send2(owner, { op: "asset", url, help: !!routeOwner?.route.mode.full && !routeOwner.done }, [port2]);
      } catch (e) {
        complete(e);
      }
    }
    pendingAssets2.add(request);
    request();
  }));
  return pendingAssets2;
}

// src/ako/staging/turn.mjs
function preparationTurn({ current: current2, send: send2 }) {
  const preparationWaiters2 = /* @__PURE__ */ new Set();
  async function turn2(phase = "draw") {
    for (let attempt = 0; attempt < 2; attempt++) {
      const owner = current2();
      if (!owner) return;
      const status = await new Promise((resolve, reject) => {
        const { port1, port2 } = new MessageChannel();
        let timer;
        const finish = (value, error) => {
          clearTimeout(timer);
          preparationWaiters2.delete(adopted2);
          port1.close();
          if (error) reject(error);
          else resolve(value);
        };
        const adopted2 = () => {
          if (current2() !== owner) finish("adopted");
        };
        preparationWaiters2.add(adopted2);
        timer = setTimeout(() => finish(null, Object.assign(
          Error("Document did not release display preparation"),
          { code: "preparation-wait" }
        )), 3e4);
        port1.onmessage = () => finish("ready");
        send2(owner, { op: "turn", phase }, [port2]);
      });
      if (status === "ready") return;
    }
    throw Object.assign(Error("Display owner changed twice during preparation"), { code: "preparation-wait" });
  }
  return { preparationWaiters: preparationWaiters2, turn: turn2 };
}

// src/ako/staging/glb.mjs
var StagedModelReader = class {
  constructor(base, Packed, canStage) {
    this.canStage = canStage;
    this.base = base;
    this.Packed = Packed;
  }
  async loadAsync(url) {
    const { sizes, reader: reader2 } = this.base;
    const n = sizes.get(url);
    if (n === void 0 || !this.canStage()) return this.base.loadAsync(url);
    const response = await this.base.get(url);
    const packet = consumePacket(response);
    if (!packet) return new this.Packed(reader2, sizes, () => response).loadAsync(url);
    const { bytes, ack } = packet;
    try {
      const h = new DataView(bytes);
      if (bytes.byteLength !== n || n < 12 || h.getUint32(0, true) !== 1179937895 || h.getUint32(4, true) !== 2 || h.getUint32(8, true) !== n) throw Error("Invalid GLB " + url);
      return await reader2.parseAsync(bytes, url.slice(0, url.lastIndexOf("/") + 1));
    } finally {
      ack();
    }
  }
};

// src/ako/staging/library.mjs
function routeLibrary({ canStage, stage: stage2 }) {
  let modules, rig;
  function dependencies2() {
    return modules ??= Promise.all([
      import("../../../ako-01a27a39/ako-visualization/storyboard-view.js?v=01a2253f"),
      import("../../../ako-01a27a39/ako-visualization/attack-effects.js?v=01a2253f"),
      import("../../../ako-01a27a39/ako-visualization/ako-rig.js"),
      import("../../../ako-01a27a39/ako-visualization/integrated-effects.js"),
      import("./preparation.js"),
      import("../../../ako-01a27a39/ako-visualization/asset-library.js")
    ]).then((parts) => {
      const { library, PackedModelReader } = parts[5];
      library.modelReader = new StagedModelReader(library.modelReader, PackedModelReader, canStage);
      return parts;
    });
  }
  async function body2() {
    const { gltf } = (await dependencies2())[5];
    if (!rig) {
      stage2("body-request");
      rig = gltf("AkoRig").then((x) => {
        stage2("body-parsed");
        return x;
      }, (error) => {
        rig = null;
        throw error;
      });
    }
    return rig;
  }
  return { dependencies: dependencies2, body: body2, requested: () => !!modules };
}

// src/ako/staging/lifetime.mjs
function routeLifetime({ nowGeneration, expire, clock = globalThis }) {
  let timer, token = 0;
  function resume() {
    token++;
    clock.clearTimeout(timer);
    timer = void 0;
  }
  function park(record) {
    resume();
    const owner = token, at = nowGeneration(), preparing = !!(record && !record.done);
    timer = clock.setTimeout(() => {
      if (token !== owner || at !== nowGeneration()) return;
      timer = void 0;
      token++;
      expire(preparing);
    }, preparing ? 96 : 8e3);
  }
  return { resume, park };
}

// src/ako/staging/renderer-slot.mjs
function rendererSlot(renderers2) {
  let resident = null;
  const provider = {
    acquire({ canvas, profile }) {
      if (resident && (resident.domElement !== canvas || resident.getContext().isContextLost())) release();
      const recycled = resident?.domElement === canvas ? resident : void 0;
      resident = null;
      return renderers2.acquire({ canvas, profile, recycled, park(renderer) {
        if (renderer.getContext().isContextLost()) return false;
        renderer.setRenderTarget(null);
        renderer.setScissorTest(false);
        renderer.renderLists.dispose();
        renderer.resetState();
        renderer.autoClear = true;
        if (resident && resident !== renderer) release();
        resident = renderer;
        return true;
      } });
    }
  };
  function release() {
    if (!resident) return;
    renderers2.retire(resident);
    resident = null;
  }
  return { provider, release, canvas: () => resident?.domElement ?? new OffscreenCanvas(500, 180) };
}

// src/ako/staging/frame.mjs
function sendFrame({ port, m, view: view2, record, source: source2, history: history2, stage: stage2, meleeWindows: meleeWindows2, send: send2, generation: generation2, adopted: adopted2 }) {
  const { route } = record;
  const { frame, fraction = frame, width, height } = m;
  if (width && height) view2.resize(width, height);
  const packet = source2.sample(route, frame);
  const state = packet.state;
  const read = state.prelude ? (local) => route.read(frame - state.f + local) : route.read;
  const compiled = view2.renderer.info.programs.length;
  view2.paint(state, read, record.paint(history2.collect(packet)));
  if (compiled < view2.renderer.info.programs.length) stage2("late-program", void 0, { frame, compiled });
  const trails = view2.diagramTrails();
  const sample = fraction === frame ? state : route.read(fraction);
  const pose = view2.diagramPose(sample === state ? null : sample, sample.p.page);
  const traces = [];
  if (sample.p.page === 23 && !sample.prelude) {
    const attack = sample.p.attacks[0];
    const [start] = meleeWindows2(23, attack)[0];
    for (const [from, to] of [[0, start], [start, attack.frame]]) {
      const points = view2.motionTrace(sample, route.read, from, to, "sword");
      traces.push({ from, to, points: points.map(({ frame: frame2, diagram }) => ({ frame: frame2, diagram })) });
    }
  }
  if (view2.renderer.getContext().isContextLost()) throw Object.assign(Error("Lost WebGL"), { code: "gpu" });
  const bitmap = view2.canvas.transferToImageBitmap();
  if (!record.shown) {
    record.shown = true;
    stage2("first-bitmap", void 0, { ...view2.renderer.info.memory });
  }
  try {
    send2(port, {
      op: "frame",
      seq: m.seq,
      key: route.key,
      frame,
      bitmap,
      generation: generation2,
      future: m.future,
      pose,
      trails,
      traces,
      labels: view2.labelFrame,
      data: view2.canvas.dataset,
      origin: record.owner,
      adopted: adopted2,
      programs: view2.renderer.info.programs.length
    }, [bitmap]);
  } catch (error) {
    bitmap.close();
    throw error;
  }
}

// src/ako/staging/assemble.mjs
async function assemble({
  page,
  route,
  spec,
  record,
  reader: reader2,
  send: send2,
  valid,
  stage: stage2,
  turn: turn2,
  slot: slot2,
  dependencies: dependencies2,
  body: body2,
  planForRoute: planForRoute2,
  attachView,
  lost
}) {
  const [{ StoryboardView }, effects, { attachAkoRig }, { attachIntegratedEffects }, { prepareSurface }] = await dependencies2();
  if (!valid()) return;
  const overlap = page === 8 && route.mode.full;
  if (!overlap) await body2();
  if (!valid()) return;
  await turn2("setup");
  if (!valid()) return;
  const canvas = slot2.canvas();
  canvas.observe = (event, info) => {
    if (valid()) stage2(event, void 0, info);
  };
  canvas.startInReader = record.owner === "reader";
  canvas.turn = turn2;
  canvas.dataset = {};
  canvas.fontFamily = spec.font || "sans-serif";
  if (canvas.lossHandler) canvas.removeEventListener("webglcontextlost", canvas.lossHandler);
  canvas.lossHandler = (e) => {
    e.preventDefault();
    if (valid()) lost();
  };
  canvas.addEventListener("webglcontextlost", canvas.lossHandler);
  let scene;
  try {
    scene = new StoryboardView(canvas, {}, slot2.provider);
  } catch (e) {
    throw Object.assign(e, { code: "context" });
  }
  attachView(scene);
  scene.resize(spec.width || (page === 8 ? 542 : 540), spec.height || (page === 8 ? 244 : 243));
  const plan = planForRoute2(page, route);
  stage2("attach");
  const marked = (name) => (ok) => {
    if (valid()) stage2(name);
    return ok;
  };
  const actor = attachAkoRig(scene, valid, plan).then(marked("actor-ready"));
  const effectsReady = attachIntegratedEffects(scene, plan, valid).then(marked("effects-ready"));
  const attached = Promise.all([actor, effectsReady]).then((ok) => {
    if (!valid()) return;
    if (!ok.every(Boolean)) throw Error("Required layers missing");
    stage2("attached");
    send2(reader2(), { op: "preparing", key: route.key, seq: record.seq });
  });
  attached.catch(() => {
  });
  if (overlap) await Promise.all([actor, body2()]);
  else await attached;
  if (!valid()) return;
  await prepareSurface(scene, plan, valid, () => {
    if (valid() && record.seq != null) send2(reader2(), { op: "progress", key: route.key, seq: record.seq });
  }, overlap ? attached : null);
  await attached;
  if (!valid()) return;
  if (scene.renderer.getContext().isContextLost()) throw Object.assign(Error("Lost WebGL"), { code: "gpu" });
  record.paint = effects.toSceneImpacts;
  record.done = true;
  stage2("prepared", void 0, { ...scene.renderer.info.memory });
}

// src/ako/staging/admission.mjs
function routeAdmission() {
  let wanted;
  return {
    enter(active2, request) {
      if (request.future) return false;
      wanted = request;
      if (!active2?.route.mode.full || active2.route.key === request.key) return false;
      return !active2.done || active2.page !== request.page;
    },
    owns(request) {
      return wanted === request;
    },
    revoke() {
      wanted = void 0;
    }
  };
}

// src/ako/staging/worker.mjs
if (typeof self.cancelAnimationFrame !== "function") {
  self.requestAnimationFrame = (fn) => setTimeout(() => fn(performance.now()), 16);
  self.cancelAnimationFrame = (id) => clearTimeout(id);
}
var reader;
var index;
var view;
var active;
var expiry;
var adopted = false;
var generation = 0;
var detaching = false;
var slot = rendererSlot(renderers);
var lifetime = routeLifetime({ nowGeneration: () => generation, expire: (preparing) => {
  if (!preparing) stage("expired", "route");
  clear();
  slot.release();
} });
var source = new FrameSource();
var history = new ImpactHistory();
var motionPreference = { matches: false };
var sessions = /* @__PURE__ */ new WeakMap();
var send = (p, msg, transfer = []) => {
  if (p) p.postMessage({ ...msg, session: sessions.get(p) }, transfer);
};
function stage(event, cause, info) {
  const owner = reader || index;
  if (owner) send(owner, {
    op: "lease",
    event,
    cause,
    generation,
    route: active?.route.key,
    atWorker: performance.timeOrigin + performance.now(),
    programs: view?.renderer?.info?.programs?.length,
    info
  });
}
var current = () => reader || index;
var fail = (e) => ({
  op: "failed",
  message: String(e?.message || e),
  stack: e?.stack,
  code: e?.code,
  status: e?.status,
  retryAfterMs: e?.retryAfterMs
});
var pendingAssets = createBroker({ useBroker, current, ownsDisplay: (port) => port === reader, activeRecord: () => active, send });
var { preparationWaiters, turn } = preparationTurn({ current, send });
var { dependencies, body, requested } = routeLibrary({ stage, canStage: () => active?.route.mode.full });
function clear() {
  lifetime.resume();
  ++generation;
  active = null;
  view?.dispose();
  view = null;
}
function retire() {
  clearTimeout(expiry);
  clear();
  slot.release();
  self.close();
}
function select(spec) {
  lifetime.resume();
  if (spec.key !== void 0 && active?.route.key === spec.key) return active;
  const page = spec.page ?? 8;
  const route = source.route(catalog.scene(page, { stance: spec.stance, path: spec.path }), spec.modeId, spec.branch);
  if (spec.key && route.key !== spec.key) throw Error("Invalid route binding");
  if (active?.route.key === route.key) return active;
  clear();
  const record = active = { route, page, owner: reader ? "reader" : "index", seq: spec.seq };
  const epoch = generation;
  stage("select");
  const valid = () => epoch === generation && !!current();
  record.ready = assemble({
    page,
    route,
    spec,
    record,
    reader: () => reader,
    send,
    valid,
    stage,
    turn,
    slot,
    dependencies,
    body,
    planForRoute,
    attachView: (scene) => {
      view = scene;
    },
    lost() {
      clear();
      send(current(), fail(Object.assign(Error("Context lost"), { code: "gpu" })));
    }
  });
  record.ready.catch((error) => {
    if (valid()) {
      clear();
      send(current(), error.code === "context" ? { op: "unsupported", message: error.message } : { ...fail(error), key: route.key, seq: record.seq });
    }
  });
  return record;
}
var admission = routeAdmission();
async function present(port, m) {
  if (admission.enter(active, m)) {
    send(port, { op: "accepted", key: m.key, seq: m.seq });
    await turn(active.page === m.page ? "draw" : "page");
    if (!admission.owns(m) || port !== reader || detaching || m.session !== sessions.get(port)) return;
  }
  const record = select(m);
  const awaiting = !record.done;
  if (awaiting) {
    record.seq = m.seq;
    send(port, { op: "accepted", key: record.route.key, seq: m.seq });
  }
  try {
    await record.ready;
  } catch {
    return;
  }
  if (port !== reader || active !== record || m.session !== sessions.get(port)) return;
  if (detaching || awaiting && record.seq !== m.seq) return;
  if (m.future && m.future !== record.future) return;
  sendFrame({ port, m, view, record, source, history, stage, meleeWindows, send, generation, adopted });
}
function connect(port) {
  port.onmessage = async ({ data: m }) => {
    try {
      if (m.op === "hello") {
        if (!m.session || sessions.has(port)) return;
        sessions.set(port, m.session);
        if (reader || m.kind === "index" && index) {
          send(port, { op: "unsupported", message: "Lease busy" });
          return;
        }
        self.devicePixelRatio = m.dpr || 1;
        motionPreference.matches = !!m.reduced;
        self.matchMedia = () => motionPreference;
        if (m.kind === "index") {
          index = port;
          stage("index-open");
          expiry = setTimeout(() => {
            if (!reader) {
              stage("expired", "index");
              send(index, { op: "retire" });
              retire();
            }
          }, 6e4);
        } else {
          clearTimeout(expiry);
          adopted = !!index && requested();
          reader = port;
          stage(adopted ? "adopted" : "reader-open");
          for (const resume of [...preparationWaiters]) resume();
          for (const resume of [...pendingAssets]) resume();
          if (index) {
            send(index, { op: "retire" });
            index = null;
          }
        }
        return;
      }
      if (port !== current() || m.session !== sessions.get(port)) return;
      switch (m.op) {
        case "body":
          await body();
          break;
        case "prime":
          if (!active) select({ page: 8, stance: "melee", modeId: "rotation", branch: 0 });
          break;
        case "draw":
          if (port === reader) {
            if (m.future) {
              if (!active?.done || active.route.key !== m.key || generation !== m.generation) return;
              active.future = m.future;
            } else if (active) active.future = void 0;
            await present(port, m);
          }
          break;
        case "unpark":
          detaching = false;
          lifetime.resume();
          stage("restored");
          break;
        case "park": {
          detaching = true;
          admission.revoke();
          stage("parked");
          lifetime.park(active);
          break;
        }
        case "reset":
          view?.resetActors();
          break;
        case "close":
          retire();
          break;
      }
    } catch (error) {
      if (current() === port) send(port, { ...fail(error), key: m.key, seq: m.seq });
    }
  };
}
if (typeof SharedWorkerGlobalScope !== "undefined" && self instanceof SharedWorkerGlobalScope)
  self.onconnect = (e) => connect(e.ports[0]);
else connect(self);
