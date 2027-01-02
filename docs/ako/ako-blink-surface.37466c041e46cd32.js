import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { arrived, joinStage, missed, stageSupported } from '/docs/ako/runtime/stage-thread.40e5f63cf3ec861b.js';
import { requireFrame } from '/docs/ako/combat/reader-preparation.4a451a2c6bfb502f.js';
import { counterCamera } from '/docs/ako/ako-blink-cues.d59d0e32feb92215.js';
import { pages } from '/docs/ako/pages-data.1e22df3f6d687c59.js';

export const allowsWorker = () => stageSupported;

function inlineScene(canvas, { current, invalidate, phase, apply }) {
  let view,
    aimMarker,
    isAlive = true;
  const valid = () => isAlive && current();
  const lost = (e) => {
    e.preventDefault();
    if (valid()) invalidate();
  };
  function paint(sample) {
    aimMarker(sample.practice);
    view.paint(sample);
    if (view.enemyLabels) view.enemyLabels.hidden = true;
    requireFrame(view);
  }
  return {
    async load() {
      canvas.dataset.backend = 'inline';
      canvas.addEventListener('webglcontextlost', lost);
      const { buildScene } = await import('/docs/ako/ako-blink-scene.1283ac7e4c93cb38.js');
      if (!valid()) return;
      const built = await buildScene(canvas, valid, (c) => (view = c), apply, null, phase);
      if (valid()) aimMarker = built.aimMarker;
    },
    check: () => requireFrame(view),
    get camera() {
      return view?.camera;
    },
    resize(w, h, expanded) {
      view.resize(w, h);
      view.camera.zoom = expanded ? Math.min(1, Math.max(0.54, w / h)) : 1;
      view.camera.updateProjectionMatrix();
    },
    paint,
    first: paint,
    replay(sample, target, w, h) {
      if (view.viewportWidth !== w || view.viewportHeight !== h) view.resize(w, h);
      paint(sample);
      target.getContext('2d').drawImage(canvas, 0, 0, w, h);
    },
    dispose() {
      isAlive = false;
      canvas.removeEventListener('webglcontextlost', lost);
      view?.dispose();
    },
  };
}

// Input and simulation remain on the original clock. A worker prepares the
// 3D scene, and returns only completed frames. Never queue a backlog of poses.
export function launchPractice(canvas, options) {
  if (!options.threaded) return inlineScene(canvas, options);
  const { current, phase, invalidate, apply, activateFallback } = options;
  const controller = new AbortController(),
    { signal } = controller;
  let link,
    camera,
    output,
    w = 160,
    h = 90,
    seq = 0,
    epoch = 0,
    hasFailed = false,
    pending,
    latestTarget;
  let end, reject, timer;
  const frames = new Map();
  const valid = () => !signal.aborted && current();
  const watch = () =>
    new Promise((ok, no) => {
      end = ok;
      reject = no;
      timer = setTimeout(() => failure(Error('Practice initialization timed out')), 60000);
    });
  function finish() {
    clearTimeout(timer);
    const done = end;
    end = reject = null;
    done?.();
  }
  function dispose() {
    link?.port.postMessage({ op: 'close', session });
    link?.leave();
    controller.abort();
    frames.clear();
    pending = null;
    finish();
  }
  function failure(e, lost) {
    if (!valid() || hasFailed) return;
    hasFailed = true;
    console.warn('Practice worker', e);
    if (!lost && missed('blink')) activateFallback();
    const notify = reject;
    end = null;
    dispose();
    if (notify) notify(e);
    else invalidate();
  }
  const session = 'blink/' + Math.random();
  const send = (m) => link.port.postMessage({ ...m, session });
  function flush() {
    if (!valid() || !pending || frames.size >= 2) return;
    const { message, dest, version } = pending;
    pending = null;
    frames.set(message.seq, { dest, version });
    send(message);
  }
  function present(m) {
    const job = frames.get(m.seq);
    frames.delete(m.seq);
    try {
      if (!job || job.version !== epoch || !valid()) return;
      const dest = job.dest;
      if (dest.width !== m.frame.width) dest.width = m.frame.width;
      if (dest.height !== m.frame.height) dest.height = m.frame.height;
      if (dest === canvas && output) output.transferFromImageBitmap(m.frame);
      else dest.getContext('2d').drawImage(m.frame, 0, 0);
      if (dest === canvas) {
        for (const [key, val] of Object.entries(m.props)) {
          if (canvas.dataset[key] !== String(val)) canvas.dataset[key] = val;
        }
      }
      arrived('blink');
      finish();
    } finally {
      m.frame.close();
      flush();
    }
  }
  async function load() {
    canvas.dataset.backend = 'worker';
    phase('scene');
    const { PerspectiveCamera } = await import('/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js');
    if (!valid()) return;
    camera = new PerspectiveCamera(34, w / h, 0.1, 200);
    output = canvas.getContext('bitmaprenderer');
    const built = watch();
    try {
      link = joinStage({
        kind: 'blink',
        onError: (e) => failure(Error(e.message || 'Practice worker error')),
      });
      link.port.onmessage = ({ data: m, ports }) => {
        if (!valid()) {
          m.frame?.close();
          return;
        }
        try {
          if (m.op === 'asset') void link.asset(m, ports[0]);
          if (m.op === 'phase') phase(m.name);
          if (m.op === 'built') finish();
          if (m.op === 'error') failure(Error(m.message), m.lost);
          if (m.op === 'frame') present(m);
        } catch (e) {
          failure(e);
        }
      };
      link.port.onmessageerror = () => failure(Error('Practice frame could not be read'));
      send({
        op: 'hello',
        kind: 'blink',
        mobile: renderSizing.mobile,
        dpr: devicePixelRatio,
        reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
      });
      send({ op: 'init', pages: { wait: pages[14], counter: pages[15], expiry: pages[16] } });
    } catch (e) {
      failure(e);
    }
    return built;
  }
  function paint(sample, dest = canvas, width = w, height = h) {
    if (!valid()) return;
    if (latestTarget !== dest) {
      epoch++;
      latestTarget = dest;
    }
    let pose = null;
    if (dest === canvas) {
      counterCamera({ canvas, camera }, sample);
      apply(camera, sample.practice);
      pose = { position: camera.position.toArray(), orientation: camera.quaternion.toArray() };
    }
    pending = {
      dest,
      version: epoch,
      message: {
        op: 'paint',
        seq: ++seq,
        w: width,
        h: height,
        zoom: camera.zoom,
        state: sample.practice,
        pose,
      },
    };
    flush();
  }
  return {
    load,
    dispose,
    paint,
    replay: paint,
    get camera() {
      return camera;
    },
    first(sample) {
      const ready = watch();
      try {
        paint(sample);
      } catch (e) {
        failure(e);
      }
      return ready;
    },
    resize(width, height, expanded) {
      if (latestTarget && latestTarget !== canvas) {
        epoch++;
        pending = null;
        latestTarget = canvas;
      }
      w = width;
      h = height;
      camera.aspect = w / h;
      camera.zoom = expanded ? Math.min(1, Math.max(0.54, w / h)) : 1;
      camera.updateProjectionMatrix();
    },
    check() {
      if (!valid() || hasFailed) throw Error('Practice surface unavailable');
    },
  };
}
