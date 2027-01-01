// A small explanatory panel as a guest of the shared 3D worker. The document
// owns the clock and the buttons, and asks for one numbered picture at a time.
function servePanel(port, stage, kind, open) {
  let isActive = true,
    scene;
  const canvas = stage.surface(kind);
  const send = (m, transfer = []) => port.postMessage(m, transfer);
  function leave() {
    isActive = false;
    stage.finish(kind);
    scene?.dispose();
    scene = null;
  }
  function fail(error, lost = false) {
    if (!isActive) return;
    send({ op: 'error', message: error?.stack ?? String(error), lost });
    leave();
  }
  canvas.addEventListener('webglcontextlost', () => fail(Error('Panel WebGL context lost'), true));
  async function setup(m) {
    stage.begin(kind);
    const built = await open(canvas, m, () => isActive, stage);
    if (!isActive) {
      built?.dispose();
      return;
    }
    scene = built;
    stage.finish(kind);
    send({ op: 'built' });
  }
  return {
    leave,
    receive(m) {
      if (!isActive) return;
      if (m.op === 'init') setup(m).catch((e) => fail(e));
      else if (m.op === 'paint' && scene)
        try {
          const { props, labels } = scene.draw(m);
          const frame = canvas.transferToImageBitmap();
          send({ op: 'frame', seq: m.seq, props, labels, frame }, [frame]);
        } catch (error) {
          fail(error);
        }
    },
  };
}

export const serveActivation = (port, stage) =>
  servePanel(port, stage, 'activation', async (canvas, m, current, provider) => {
    const { openActivation } = await import('/docs/ako/ako-blink-activation-scene.5c753af63af32155.js');
    if (!current()) return;
    const scene = await openActivation(canvas, m.entry, current, provider);
    return (
      scene && {
        dispose: scene.dispose,
        draw({ w, h, name, frame }) {
          scene.resize(w, h);
          scene.paint(name, frame);
          return {
            props: canvas.dataset,
            labels: { ...scene.view.labelFrame, attacker: name === 'success' },
          };
        },
      }
    );
  });

export const serveIdle = (port, stage) =>
  servePanel(port, stage, 'idle', async (canvas, m, current, provider) => {
    const { createIdleScene } = await import('/docs/ako/ako-idle-render.66bd032faf7fc0a4.js');
    if (!current()) return;
    const scene = await createIdleScene(
      m.side,
      () => canvas.dispatchEvent(new Event('webglcontextlost')),
      { canvas: provider.surface('idle'), provider }
    );
    return {
      dispose: scene.dispose,
      draw: ({ w, h, stage: step, frame, position }) => ({
        props: scene.render(w, h, step, frame, position),
      }),
    };
  });
