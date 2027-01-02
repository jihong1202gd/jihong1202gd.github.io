import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { arrived, joinStage, missed, stageSupported } from '/docs/ako/runtime/stage-thread.40e5f63cf3ec861b.js';
import { makeLabels, placeLabels } from '/docs/ako/runtime/enemy-labels.7384fbc0af32e898.js';
import { partyFrame } from '/docs/ako/combat/party-view.64ba1171b3eca36b.js';
import { sceneLoader } from '/docs/ako/combat/scenes.c365d8b2227e496f.js';
import { keeps } from '/docs/ako/combat/contract.3dd0a36de1cba94a.js';

let isInline = false;
export const supported = () => !isInline && stageSupported;

function bounds(canvas, size = 'combat') {
  const width = canvas.clientWidth || 1132,
    height = canvas.clientHeight || 595;
  const { w, h } = renderSizing[size](width, height);
  return [w, h];
}

// The DOM thread owns inputs, the fixed combat clock, common byte store and HUD.
// The renderer owns its context, poses and effects. Never transfer controls,
// images from the reader or its mutable model instance to the combat worker.
// host describes a page with a stage of its own:
//   scene      which stage to build, see scenes.js
//   size       how its drawing buffer is sized, see render-sizing
//   labels     the coordinate system its enemy labels are laid out in
//   film       a second canvas for the full-screen movie
//   presented  receives what came with each picture
// The result resolves in three steps: `ready` with the first picture possible,
// `playable` once a fight may start, `complete` when nothing is left to prepare.
function background(canvas, data, current, fatal, phase, host) {
  const link = joinStage({
    kind: 'combat',
    priority: 0,
    onError: (e) => fail(Error(e.message || 'Combat worker error'), isWaiting),
  });
  const session = 'combat/' + Math.random(),
    send = (m) => link.port.postMessage({ ...m, session });
  const screens = new Map(
    [canvas, host.film].filter(Boolean).map((c) => [c, c.getContext('bitmaprenderer')])
  );
  const controller = new AbortController(),
    { signal } = controller;
  const valid = () => !signal.aborted && current();
  let resolve,
    reject,
    isWaiting = true,
    isComplete = false,
    everyStep = false,
    complete,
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
  // A stage may show its first picture before everything behind it is ready.
  const whole = new Promise((ok, no) => {
    complete = { ok, no };
  });
  whole.catch(() => { });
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
    complete.ok(false);
  }
  function fail(error, fallback = false) {
    if (!valid()) return;
    if (fallback && missed('combat')) isInline = true;
    if (isWaiting) reject(error);
    else if (!isComplete) complete.no(error);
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
      dispose() { },
    },
    observe(s) {
      if (everyStep) {
        observers.push(s);
        return;
      }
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
      const pop = events.find((e) => moveDoes(e.id).answers);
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
    render(s, cue) {
      pending = { s, cue, seq: ++seq, epoch };
      flush();
    },
    committed() {
      if (painted >= seq) return Promise.resolve(true);
      return new Promise((end) => waitingFor.push({ end, seq, epoch }));
    },
    resize() {
      if (!valid()) return;
      const size = bounds(canvas, host.size);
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
  keeps('surface', surface);
  function finish() {
    clearTimeout(job);
    isComplete = true;
    arrived('combat');
    complete.ok(true);
  }
  function lay(points, width, height) {
    if (!host.labels) return placeLabels(labels, points, width, height);
    const { w, h } = renderSizing[host.labels](width, height);
    placeLabels(labels, points, w, h);
    labels.style.transform = 'scale(' + width / w + ')';
  }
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
      isWaiting = false;
      everyStep = m.everyStep;
      if (!m.more) finish();
      labels = makeLabels(canvas);
      resolve(surface);
    } else if (m.op === 'complete') finish();
    else if (m.op === 'presented') {
      if (m.seq) inFlight--;
      if (m.epoch !== epoch) m.frame?.close();
      else {
        if (m.frame) {
          const target = m.note?.film ? host.film : canvas;
          if (target.width !== m.frame.width) target.width = m.frame.width;
          if (target.height !== m.frame.height) target.height = m.frame.height;
          screens.get(target).transferFromImageBitmap(m.frame);
          if (m.note) host.presented?.(m.note);
        }
        for (const [key, value] of Object.entries(m.props)) {
          if (value == null) delete canvas.dataset[key];
          else if (canvas.dataset[key] !== String(value)) canvas.dataset[key] = value;
        }
        const width = canvas.clientWidth,
          height = canvas.clientHeight;
        if (m.labels && width > 0) lay(m.labels, width, height);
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
    lastSize = bounds(canvas, host.size);
    send({
      op: 'hello',
      kind: 'combat',
      mobile: renderSizing.mobile,
      dpr: devicePixelRatio,
      reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
    });
    send({ op: 'load', data, size: lastSize, scene: host.scene });
    job = watchdog();
  } catch (e) {
    fail(e, true);
  }
  // A phone keeps its one GPU for the fight, so it completes the stage first.
  const playable = renderSizing.mobile ? whole : ready;
  return { ready, playable, complete: whole, dispose };
}

export function openSurface(canvas, data, current, fatal, phase, host = {}) {
  if (supported()) {
    try {
      canvas.dataset.backend = 'worker';
      return background(canvas, data, current, fatal, phase, host);
    } catch {
      isInline = true;
    }
  }
  canvas.dataset.backend = 'inline';
  let isClosed = false,
    view;
  const live = () => !isClosed && current();
  const ready = sceneLoader(host.scene).then(async (load) => {
    if (live()) view = await load(canvas, data, live, phase, undefined, undefined, host.film);
    for (const c of [canvas, host.film])
      c?.addEventListener('webglcontextlost', (e) => {
        if (!host.scene || isClosed) return;
        e.preventDefault();
        fatal(Error('GPU context lost'));
      });
    if (!view) return view;
    return keeps('surface', {
      ...view,
      render(s, cue) {
        view.render(s, cue);
        host.presented?.(view.receipt().note);
      },
      // Drawn on this thread, so it is on screen as soon as it is asked for.
      committed: async () => true,
    });
  });
  // The rest is prepared on this thread too, and would hold up a running fight.
  const complete = ready.then(async (v) => {
    await v?.finish();
    return live();
  });
  return {
    ready,
    playable: complete,
    complete,
    dispose() {
      isClosed = true;
      view?.dispose();
    },
  };
}
