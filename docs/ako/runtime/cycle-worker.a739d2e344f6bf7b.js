import { actionOf, paperOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { acceptPending } from '/docs/ako/runtime/worker-inbox.a92c73dc1d2ef4e7.js';
// src/ako/staging/worker.mjs
import { useBroker } from "/docs/ako/runtime/reader-bytes.59970581e07b6c22.js";
import { FrameSource, ImpactHistory, catalog } from "/docs/ako/frame-source.2181f535fd432696.js";
import { library, PackedModelReader } from "/docs/ako/asset-library.5637fbac6f498b36.js";
import { sources } from "/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js";
import { SharedStage } from "/docs/ako/runtime/shared-stage.ba14876b1eba0a5c.js";
import { serveBlink } from "/docs/ako/runtime/blink-guest.9077d28d2dc0c13d.js";
import { serveCombat } from "/docs/ako/runtime/combat-guest.9d7eaeb1654794c8.js";
import { CombatStandby } from "/docs/ako/runtime/combat-standby.c584e5a6bf8b779e.js";
import { serveActivation, serveIdle } from "/docs/ako/runtime/panel-guest.026d78c72fbd8015.js";
import { planForRoute } from "/docs/ako/runtime/route-plan.195267d1b9d2353a.js";
import { meleeWindows } from "/docs/ako/impact-model.8a90f516a64e75b2.js";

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
function createBroker({ useBroker: useBroker2, current: current2, open, ownsDisplay, activeRecord, send: send2 }) {
  const pendingAssets2 = /* @__PURE__ */ new Set();
  useBroker2((url) => new Promise((resolve, reject) => {
    let port, timer, asked, ended = false;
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
      // An answer already on its way holds unpacking memory until it is read.
      // Ask again only when the page that was asked has gone.
      if (ended || port && open(asked)) return;
      detach();
      const owner = asked = current2(), routeOwner = activeRecord();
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
        // Another page may have joined since. The one asked can still answer.
        if (port !== port1 || !open(owner)) {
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
        send2(owner, { op: "asset", url, help: true }, [port2]);
      } catch (e) {
        complete(e);
      }
    }
    pendingAssets2.add(request);
    request();
  }));
  return pendingAssets2;
}

// src/ako/staging/glb.mjs
var StagedModelReader = class {
  constructor(base, Packed) {
    this.base = base;
    this.Packed = Packed;
  }
  async loadAsync(url) {
    const { sizes, reader: reader2 } = this.base;
    const n = sizes.get(url);
    if (n === void 0) return this.base.loadAsync(url);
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
function routeLibrary({ stage: stage2 }) {
  let modules, rig;
  function dependencies2() {
    return modules ??= Promise.all([
      import("/docs/ako/storyboard-view.ca9510bf8153792a.js"),
      import("/docs/ako/attack-effects.150ea26d942b8f28.js"),
      import("/docs/ako/ako-rig.b359f3f2faa2563a.js"),
      import("/docs/ako/integrated-effects.51a9c11cd71ecbd7.js"),
      import("/docs/ako/runtime/preparation.e812f2460a7a840b.js"),
      import("/docs/ako/asset-library.5637fbac6f498b36.js")
    ]);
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
  return { dependencies: dependencies2, body: body2, requested: () => !!modules, forget: () => rig = null };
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
    // Unfinished work is kept as long as finished work. Turning away for a
    // moment must not start the preparation over.
    const owner = token, at = nowGeneration(), preparing = !!(record && !record.done);
    timer = clock.setTimeout(() => {
      if (token !== owner || at !== nowGeneration()) return;
      timer = void 0;
      token++;
      expire(preparing);
    }, 8e3);
  }
  return { resume, park };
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
  const trails = view2.proxy.diagramTrails();
  const sample = fraction === frame ? state : route.read(fraction);
  const pose = view2.proxy.diagramPose(sample === state ? null : sample, sample.p.page);
  const traces = [];
  if (pose?.source !== 'rig' && traitsOf(sample.p.actionId).lifts && !sample.prelude) {
    const attack = sample.p.attacks[0];
    const [start] = meleeWindows2(23, attack)[0];
    for (const [from, to] of [[0, start], [start, attack.frame]]) {
      const points = view2.proxy.motionTrace(sample, route.read, from, to, "sword");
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
  const overlap = traitsOf(actionOf(page)).playsCycle && route.mode.full;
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
  const [paperWidth, paperHeight] = paperOf(actionOf(page));
  scene.resize(spec.width || paperWidth, spec.height || paperHeight);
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
var stage3d = new SharedStage();
var slot = { provider: stage3d, canvas: () => stage3d.surface("cycle") };
var guests = /* @__PURE__ */ new Map();
var standby = new CombatStandby(stage3d);
// The practice page has its stage. The first cycle of the index is not needed
// beside it, and the index asks again when the reader comes back.
function practiceSettled() {
  if (!index || reader) return;
  send(index, { op: "retire" });
  retire();
}
var turn = () => stage3d.turn({ kind: "cycle" });
var lifetime = routeLifetime({
  nowGeneration: () => generation, expire: (preparing) => {
    if (!preparing) stage("expired", "route");
    clear();
  }
});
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
var current = () => reader || index || [...guests.keys()].at(-1);
var fail = (e) => ({
  op: "failed",
  message: String(e?.message || e),
  stack: e?.stack,
  code: e?.code,
  status: e?.status,
  retryAfterMs: e?.retryAfterMs
});
var pendingAssets = createBroker({ useBroker, current, open: (port) => port === index || places.has(port) || guests.has(port), ownsDisplay: (port) => port === reader, activeRecord: () => active, send });
var { dependencies, body, requested, forget } = routeLibrary({ stage });
stage3d.onLost = () => {
  sources.forget();
  forget();
};
function clear() {
  lifetime.resume();
  ++generation;
  stage3d.finish("cycle");
  active = null;
  view?.dispose();
  view = null;
}
function retire() {
  clearTimeout(expiry);
  standby.drop();
  clear();
  reader = index = null;
  detaching = false;
  adopted = false;
  settlePorts();
}
// The models stay while any page still uses this worker, and a little longer:
// neighbouring pages leave and join in the same moment. The worker itself never
// quits, because a page could be joining it just then. The browser ends it with
// its last document.
var idle;
function settlePorts() {
  clearTimeout(idle);
  if (current()) {
    for (const resume of [...pendingAssets]) resume();
    return;
  }
  idle = setTimeout(() => {
    if (current()) return;
    stage3d.close();
    sources.forget();
    forget();
  }, 8e3);
}
var documentOf = (port) => sessions.get(port).split("/")[0];
var fronts = {};
var sameDocument = (a, b) => documentOf(a) === documentOf(b);
// Neighbouring pages of one document may both hold a place while the reader
// moves. Whichever asked for a picture last is the one being read. Only the
// document closes a place.
var places = new Set();
// Each place has its own channel, so their messages can cross. The document
// numbers every request; one older than the picture in hand is out of date.
var latest = 0;
function takeTurn(port) {
  admission.revoke();
  reader = port;
  detaching = false;
  lifetime.resume();
  for (const resume of [...pendingAssets]) resume();
}
function vacate(port) {
  places.delete(port);
  if (port !== reader) return;
  clear();
  reader = [...places].at(-1) ?? null;
  detaching = !!reader;
  settlePorts();
}
function admit(port, m) {
  const serve = { blink: serveBlink, combat: serveCombat, activation: serveActivation, idle: serveIdle }[m.kind];
  if (!serve) return false;
  self.devicePixelRatio ||= m.dpr || 1;
  motionPreference.matches = !!m.reduced;
  self.matchMedia = () => motionPreference;
  const guest = serve({ postMessage: (msg, transfer) => send(port, msg, transfer) }, stage3d, { standby, settled: practiceSettled });
  guests.set(port, guest);
  return true;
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
  stage3d.begin("cycle");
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
  record.ready.then(() => {
    if (valid() && !asked) stage3d.finish("cycle");
  }, () => {
  });
  record.ready.catch((error) => {
    if (valid()) {
      clear();
      send(current(), error.code === "context" ? { op: "unsupported", message: error.message } : { ...fail(error), key: route.key, seq: record.seq });
    }
  });
  return record;
}
library.modelReader = new StagedModelReader(library.modelReader, PackedModelReader);
var admission = routeAdmission();
// The page being read keeps its precedence from the request to its picture.
var asked = 0;
async function present(port, m) {
  asked++;
  if (!active?.shown || active.route.key !== m.key) stage3d.begin("cycle");
  try {
    await draw(port, m);
  } finally {
    if (!--asked && (!active || active.done)) stage3d.finish("cycle");
  }
}
async function draw(port, m) {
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
        renderSizing.useClient(m.mobile);
        if (!m.session || sessions.has(port)) return;
        sessions.set(port, m.session);
        if (admit(port, m)) return;
        if (reader && m.kind !== "index" && sameDocument(reader, port)) {
          places.add(port);
          return;
        }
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
        } else {
          clearTimeout(expiry);
          standby.drop();
          adopted = !!index && requested();
          reader = port;
          latest = 0;
          places.add(port);
          stage(adopted ? "adopted" : "reader-open");
          for (const resume of [...pendingAssets]) resume();
          if (index) {
            send(index, { op: "retire" });
            index = null;
          }
        }
        return;
      }
      if (m.op === "front") {
        if (fronts.page !== m.page) fronts = { page: m.page, order: -1 };
        if (m.order < fronts.order) return;
        fronts.order = m.order;
        stage3d.prefer(m.kind);
        return;
      }
      if (m.session !== sessions.get(port)) return;
      const guest = guests.get(port);
      if (guest) {
        if (m.op === "close") {
          guests.delete(port);
          guest.leave();
          settlePorts();
        } else guest.receive(m);
        return;
      }
      if (places.has(port)) {
        if (m.op === "close") {
          vacate(port);
          return;
        }
        if (m.op === "draw" && !m.future) {
          if (m.order < latest) return;
          latest = m.order;
          if (port !== reader) takeTurn(port);
        } else if (port !== reader) return;
      } else if (port !== index) return;
      switch (m.op) {
        // The index keeps its preparation for as long as it is on screen.
        case "rest":
          clearTimeout(expiry);
          expiry = setTimeout(() => {
            if (reader || port !== index) return;
            stage("expired", "index");
            send(index, { op: "retire" });
            retire();
          }, 6e4);
          break;
        case "stay":
          clearTimeout(expiry);
          break;
        case "body":
          await body();
          break;
        case "prime":
          if (!active) select({ page: 8, stance: "melee", modeId: "rotation", branch: 0 });
          // Phones keep one scene in memory at a time.
          if (port === index && !renderSizing.mobile)
            active.ready.then(() => {
              if (port === index && !reader && !guests.size) standby.prepare();
            }, () => { });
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
else self.onmessage = ({ data, ports }) => {
  if (data.op === "connect") connect(ports[0]);
};

acceptPending();
