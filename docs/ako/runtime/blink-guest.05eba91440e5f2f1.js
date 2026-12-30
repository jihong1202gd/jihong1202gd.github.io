import { requireFrame } from '/docs/ako/combat/reader-preparation.9e6bb10ea3a426bb.js';

// The blink exercise as a guest of the shared 3D worker. The document keeps
// its input and simulation, and receives only completed frames.
export function serveBlink(port, stage) {
  let isActive = true,
    view,
    project,
    mark,
    pose;
  const send = (m, transfer = []) => port.postMessage(m, transfer);
  function leave() {
    isActive = false;
    stage.finish('blink');
    view?.dispose();
    view = null;
  }
  function fail(error, lost = false) {
    if (!isActive) return;
    send({ op: 'error', message: error?.stack ?? String(error), lost });
    leave();
  }
  async function setup(m) {
    const canvas = stage.surface('blink');
    stage.begin('blink');
    canvas.addEventListener('webglcontextlost', () =>
      fail(Error('Practice WebGL context lost'), true)
    );
    // Workers do not inherit the reader import map. Bind its exact three page definitions.
    const { pages } = await import('/docs/ako/render-events.dbd3e34837dfdbf5.js');
    Object.assign(pages, m.pages);
    const [{ createPractice }, { buildScene }, { preparePrograms }] = await Promise.all([
      import('/docs/ako/ako-blink-practice-state.338edf898f8dd621.js'),
      import('/docs/ako/ako-blink-scene.373a0b65b8c7d841.js'),
      import('/docs/ako/combat/programs.ab56deb4df15dd08.js'),
    ]);
    if (!isActive) return;
    if (stage.holdBlink) await stage.blinkTurn(() => isActive);
    if (!isActive) return;
    project = createPractice(() => 0).visualState;
    function camera(c) {
      if (!pose) return;
      c.position.fromArray(pose.position);
      c.quaternion.fromArray(pose.orientation);
      c.updateMatrixWorld();
    }
    const built = await buildScene(
      canvas,
      () => isActive,
      (c) => (view = c),
      camera,
      preparePrograms,
      (name) => send({ op: 'phase', name }),
      stage
    );
    if (!isActive) return;
    mark = built.aimMarker;
    stage.finish('blink');
    send({ op: 'built' });
  }
  function paint({ w, h, zoom, state, seq, pose: next }) {
    if (view.viewportWidth !== w || view.viewportHeight !== h) view.resize(w, h);
    if (view.camera.zoom !== zoom) {
      view.camera.zoom = zoom;
      view.camera.updateProjectionMatrix();
    }
    pose = next;
    mark(state);
    view.paint(project(state));
    requireFrame(view);
    const frame = view.canvas.transferToImageBitmap();
    send({ op: 'frame', seq, props: view.canvas.dataset, frame }, [frame]);
  }
  // The initial frame after preparation also takes the shared drawing buffer.
  // Preserve submission order if the reader switches to this scene mid-attack.
  let waiting = null;
  function paintWhenFree(m) {
    if (!waiting && !stage.holdBlink) {
      paint(m);
      return;
    }
    waiting = (waiting ?? Promise.resolve())
      .then(async () => {
        if (stage.holdBlink) await stage.blinkTurn(() => isActive);
        if (isActive) paint(m);
      })
      .catch((e) => fail(e));
    const job = waiting;
    job.then(() => {
      if (waiting === job) waiting = null;
    });
  }
  return {
    leave,
    receive(m) {
      if (!isActive) return;
      if (m.op === 'init') setup(m).catch((e) => fail(e));
      else if (m.op === 'paint')
        try {
          paintWhenFree(m);
        } catch (e) {
          fail(e);
        }
    },
  };
}
