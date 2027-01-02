import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
// src/ako/bridge/controller.mjs
import { cycleReadiness, practicePage, practicePaths } from "/docs/ako/ako-order.eaa5bf84a22e1139.js";
import { registration } from "/common/document-resources.2b33799fa6e1773d.js";
import { warmPaths } from "/common/byte-store.6366bb61ed5032c8.js";

// src/ako/bridge/port.mjs
import { joinStage, refuseShared, sharedPossible, stageSupported as supported } from "/docs/ako/runtime/stage-thread.40e5f63cf3ec861b.js";

// src/ako/bridge/port.mjs
var media = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
var client = 0, order = 0;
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
  let lane;
  const link = joinStage({ kind, shared, priority: kind === "index" ? 2 : 1, onError(e) {
    if (lane.closed) return;
    lane.failed = true;
    lane.message?.({ op: "unsupported", message: e.message || "Worker load" });
  } });
  const { port } = link;
  let frameId = 0;
  lane = {
    port,
    shared,
    kind,
    session: token + "/" + ++client,
    nextFrameId: () => ++frameId,
    send(m) {
      if (!lane.closed) port.postMessage({ ...m, session: lane.session, order: ++order });
    },
    close() {
      if (lane.closed) return;
      publish("released", lane);
      lane.send({ op: "close" });
      lane.closed = true;
      lane.message = void 0;
      link.leave();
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
    if (m.op === "asset") return link.asset(m, ports2[0]);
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
  lane.send({ op: "hello", kind, mobile: renderSizing.mobile, dpr: devicePixelRatio, reduced: media?.matches });
  return lane;
}

// src/ako/bridge/controller.mjs
var waiting;
var parked;
function open() {
  if (sharedPossible()) {
    try {
      return makeChannel(true, "reader");
    } catch {
      refuseShared();
    }
  }
  return makeChannel(false, "reader");
}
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
      refuseShared();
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
    refuseShared();
    return makeChannel(false, "reader");
  }
};
// The practice page opens in a window like this one. A stage that already has
// that size needs no new drawing buffer when the page takes it over.
var practiceView = () => renderSizing.solo(innerWidth, innerHeight);
// Fetch the rest of the practice page while the cycle is being built, so that
// its stage can follow at once. A phone builds no stage here and stays with the
// cycle.
function fetchPractice() {
  if (renderSizing.mobile || !window.portfolioHints?.allowed()) return;
  void warmPaths(practicePaths(registration.files)).catch(() => {});
  for (const url of practicePage)
    void fetch(url, { priority: "low" }).then((r) => r.blob()).catch(() => {});
}
function indexPrimer() {
  if (!supported || !sharedPossible()) return;
  const complete = cycleReadiness();
  let lane, wanted = false, resized;
  const prime = () => lane?.send({ op: "prime", view: practiceView() });
  function stop() {
    wanted = false;
    lane?.close();
    lane = null;
  }
  addEventListener("pagehide", stop, { once: true });
  // Out of sight the preparation is kept for a minute. A reader who comes back
  // later finds it being made again.
  document.addEventListener("visibilitychange", () => {
    if (lane?.closed) lane = null;
    if (document.hidden) lane?.send({ op: "rest" });
    else if (lane) lane.send({ op: "stay" });
    else if (wanted) start();
  });
  addEventListener("resize", () => {
    clearTimeout(resized);
    resized = setTimeout(() => lane?.send({ op: "view", view: practiceView() }), 300);
  });
  function start() {
    if (lane?.closed) lane = null;
    if (lane) return;
    wanted = true;
    try {
      lane = makeChannel(true, "index");
      lane.message = (m) => {
        if (m.op === "unsupported" || m.op === "failed") stop();
      };
      prime();
    } catch {
      stop();
    }
  }
  return {
    stop,
    start,
    received(path) {
      if (path.startsWith("Models/ako-body-")) start();
      if (!complete(path)) return;
      prime();
      fetchPractice();
    }
  };
}
export {
  cycleWorkers,
  indexPrimer
};
