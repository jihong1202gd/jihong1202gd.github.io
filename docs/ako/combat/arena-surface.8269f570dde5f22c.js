import { renderSizing } from '/docs/ako/runtime/render-sizing.a2e254839f588cef.js';
import { arrived, joinStage, missed, stageSupported } from '/docs/ako/runtime/stage-thread.ce606b4e37c08450.js';
import { makeLabels, placeLabels } from '/docs/ako/runtime/enemy-labels.2870fac3c5690009.js';
import { partyFrame } from '/docs/ako/combat/party-view.1525b8deed1db518.js';

let isInline = false;
export const supported = () => !isInline && stageSupported;

function bounds(canvas) {
  const width = canvas.clientWidth || 1132,
    height = canvas.clientHeight || 595;
  const { w, h } = renderSizing.combat(width, height);
  return [w, h];
}

// The DOM thread owns inputs, the fixed combat clock, common byte store and HUD.
// The renderer owns its context, poses and effects. Never transfer controls,
// images from the reader or its mutable model instance to the combat worker.
function background(canvas, data, current, fatal, phase) {
  const link = joinStage({
    kind: 'combat',
    priority: 0,
    onError: (e) => fail(Error(e.message || 'Combat worker error'), isWaiting),
  });
  const session = 'combat/' + Math.random(),
    send = (m) => link.port.postMessage({ ...m, session });
  const screen = canvas.getContext('bitmaprenderer');
  const controller = new AbortController(),
    { signal } = controller;
  const valid = () => !signal.aborted && current();
  let resolve,
    reject,
    isWaiting = true,
    pending,
    labels,
    lastSize,
    epoch = 0,
    seq = 0,
    painted = 0,
    inFlight = 0,
    job;
  const ready = new Promise((ok, no) => {
    resolve = ok;
    reject = no;
  });
  const observers = [],
    waitingFor = [];
  const watchdog = () => setTimeout(() => fail(Error('Combat worker startup timed out')), 90000);
  function dispose() {
    if (signal.aborted) return;
    controller.abort();
    clearTimeout(job);
    send({ op: 'close' });
    link.leave();
    labels?.remove();
    for (const wait of waitingFor) wait.end(false);
    waitingFor.length = 0;
    if (isWaiting) resolve(null);
  }
  function fail(error, fallback = false) {
    if (!valid()) return;
    if (fallback && missed('combat')) isInline = true;
    if (isWaiting) reject(error);
    else fatal(error);
    dispose();
  }
  function flush() {
    if (!pending || inFlight >= 2 || !valid()) return;
    const task = pending;
    pending = null;
    send({ ...task, op: 'frame', observations: observers.splice(0) });
    ++inFlight;
  }
  const surface = {
    lease: {
      party: null,
      sample(s) {
        this.party = partyFrame(s);
      },
      dispose() {},
    },
    observe(s) {
      if (!s.events.some((e) => e.type === 'strike')) return;
      // Feedback may consume several strike ticks per paint. Keep the
      // corresponding target on each observation, not just the last frame.
      const { motion, outgoing } = s.combat;
      const combat = {
        motion: motion && { target: motion.target },
        outgoing: outgoing && { target: outgoing.target },
      };
      const events = s.events.filter((e) => e.type === 'strike');
      // A delayed paint still needs the contact position, even if the next
      // counter has already started or the launcher has moved.
      const pop = events.find((e) => e.id === 'blink.success');
      const struck = pop && s.enemies.find((e) => e.id === pop.target);
      observers.push({
        tick: s.tick,
        combat,
        events,
        blinkBody: struck && {
          id: struck.id,
          x: struck.x,
          y: struck.y,
          z: struck.z,
          h: struck.h,
          r: struck.r,
        },
      });
    },
    render(s) {
      pending = { s, seq: ++seq, epoch };
      flush();
    },
    committed() {
      if (painted >= seq) return Promise.resolve(true);
      return new Promise((end) => waitingFor.push({ end, seq, epoch }));
    },
    resize() {
      if (!valid()) return;
      const size = bounds(canvas);
      if (lastSize && size[0] === lastSize[0] && size[1] === lastSize[1]) return;
      lastSize = size;
      send({ op: 'size', size, epoch });
    },
    clear() {
      epoch++;
      pending = null;
      observers.length = 0;
      for (const wait of waitingFor) wait.end(false);
      waitingFor.length = 0;
      if (valid()) send({ op: 'clear', epoch });
    },
    dispose,
  };
  link.port.onmessage = ({ data: m, ports }) => {
    if (!valid()) {
      m.frame?.close();
      return;
    }
    if (m.op === 'asset') {
      void link.asset(m, ports[0]);
      return;
    }
    if (m.op === 'error') {
      fail(Error(m.message), m.unsupported && !m.lost);
      return;
    }
    if (m.op === 'phase') {
      phase(m.name);
      return;
    }
    if (m.op === 'ready') {
      clearTimeout(job);
      isWaiting = false;
      arrived('combat');
      labels = makeLabels(canvas);
      resolve(surface);
    } else if (m.op === 'presented') {
      if (m.seq) inFlight--;
      if (m.epoch !== epoch) m.frame?.close();
      else {
        if (m.frame) {
          if (canvas.width !== m.frame.width) canvas.width = m.frame.width;
          if (canvas.height !== m.frame.height) canvas.height = m.frame.height;
          screen.transferFromImageBitmap(m.frame);
        }
        for (const [key, value] of Object.entries(m.props)) {
          if (value == null) delete canvas.dataset[key];
          else if (canvas.dataset[key] !== String(value)) canvas.dataset[key] = value;
        }
        const width = canvas.clientWidth,
          height = canvas.clientHeight;
        if (m.labels && width > 0) placeLabels(labels, m.labels, width, height);
        if (m.seq) {
          painted = m.seq;
          while (waitingFor.length && waitingFor[0].seq <= painted) waitingFor.shift().end(true);
        }
      }
      flush();
    }
  };
  link.port.onmessageerror = () => fail(Error('Combat frame not readable'), true);
  try {
    lastSize = bounds(canvas);
    send({
      op: 'hello',
      kind: 'combat',
      mobile: renderSizing.mobile,
      dpr: devicePixelRatio,
      reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
    });
    send({ op: 'load', data, size: lastSize });
    job = watchdog();
  } catch (e) {
    fail(e, true);
  }
  return { ready, dispose };
}

export function openSurface(canvas, data, current, fatal, phase) {
  if (supported()) {
    try {
      canvas.dataset.backend = 'worker';
      return background(canvas, data, current, fatal, phase);
    } catch {
      isInline = true;
    }
  }
  canvas.dataset.backend = 'inline';
  let isClosed = false,
    view;
  const ready = import('/docs/ako/combat/arena-view.27eccf0172750581.js').then(async ({ loadArena }) => {
    if (!isClosed && current())
      view = await loadArena(canvas, data, () => !isClosed && current(), phase);
    return view;
  });
  return {
    ready,
    dispose() {
      isClosed = true;
      view?.dispose();
    },
  };
}
