import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { arrived, joinStage, missed } from '/docs/ako/runtime/stage-thread.c0d9a2ac3115a134.js';

// The document side of an explanatory panel. Only the newest picture is ever
// waiting, and a finished picture is copied onto the page's own canvas.
export function openPanel({ kind, id = kind, canvas, init, current, onFrame, onLost }) {
  const controller = new AbortController(),
    { signal } = controller;
  const valid = () => !signal.aborted && current();
  const session = kind + '/' + Math.random();
  const target = canvas.getContext('2d', { alpha: false });
  let pending,
    flying = 0,
    seq = 0,
    settle,
    timer;
  const link = joinStage({
    kind,
    onError: (event) => fail(Error(event.message || 'Panel worker error')),
  });
  const send = (m) => link.port.postMessage({ ...m, session });
  function wait() {
    return new Promise((resolve, reject) => {
      settle = { resolve, reject };
      timer = setTimeout(() => fail(Error('Panel preparation timed out')), 90000);
    });
  }
  function done(error) {
    clearTimeout(timer);
    const waiting = settle;
    settle = null;
    if (error) waiting?.reject(error);
    else waiting?.resolve();
    return !!waiting;
  }
  function dispose() {
    if (signal.aborted) return;
    controller.abort();
    pending = null;
    send({ op: 'close' });
    link.leave();
    done();
  }
  function fail(error, lost) {
    if (!valid()) return;
    console.warn('Panel worker', error);
    if (!lost) missed(id);
    if (!done(error)) onLost();
    dispose();
  }
  function flush() {
    if (!pending || flying >= 2 || !valid()) return;
    const task = pending;
    pending = null;
    flying++;
    send(task);
  }
  function present({ frame, props, labels }) {
    flying--;
    if (canvas.width !== frame.width) canvas.width = frame.width;
    if (canvas.height !== frame.height) canvas.height = frame.height;
    target.drawImage(frame, 0, 0);
    for (const [key, value] of Object.entries(props))
      if (canvas.dataset[key] !== String(value)) canvas.dataset[key] = value;
    onFrame?.(labels);
    arrived(id);
    done();
    flush();
  }
  link.port.onmessage = ({ data: m, ports }) => {
    try {
      if (!valid()) return;
      if (m.op === 'asset') void link.asset(m, ports[0]);
      else if (m.op === 'built') done();
      else if (m.op === 'error') fail(Error(m.message), m.lost);
      else if (m.op === 'frame') present(m);
    } catch (error) {
      fail(error);
    } finally {
      m.frame?.close();
    }
  };
  link.port.onmessageerror = () => fail(Error('Panel picture could not be read'));
  const ready = wait();
  send({
    op: 'hello',
    kind,
    mobile: renderSizing.mobile,
    dpr: devicePixelRatio,
    reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
  });
  send({ ...init, op: 'init' });
  const paint = (task) => {
    pending = { ...task, op: 'paint', seq: ++seq };
    flush();
  };
  return {
    ready,
    dispose,
    paint,
    current: valid,
    // The panel becomes usable once its first picture is on the page.
    first(task) {
      const shown = wait();
      paint(task);
      return shown;
    },
  };
}
