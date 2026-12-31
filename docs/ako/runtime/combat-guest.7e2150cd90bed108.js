import { sceneLoader } from '/docs/ako/combat/scenes.64c797b46c007c4d.js';

// The combat arena as a guest of the shared 3D worker. The document owns
// inputs, the fixed combat clock and the HUD.
export function serveCombat(port, stage) {
  let isActive = true,
    arena,
    epoch = 0;
  const canvas = stage.surface('combat');
  const send = (m, transfer = []) => port.postMessage(m, transfer);
  function leave() {
    isActive = false;
    stage.meleeBusy(false);
    stage.finish('combat');
    arena?.dispose();
    arena = null;
  }
  function fail(error, unsupported = false, lost = false) {
    if (!isActive) return;
    send({ op: 'error', message: error?.stack ?? String(error), unsupported, lost });
    leave();
  }
  canvas.addEventListener('webglcontextlost', () =>
    fail(Error('Combat renderer context lost'), false, true)
  );
  function present(seq) {
    const { labels, props, drawn = !!labels, note } = arena.receipt();
    // A resize before the first pose has nothing to show yet.
    const frame = drawn ? canvas.transferToImageBitmap() : null;
    send({ op: 'presented', seq, epoch, labels, props, note, frame }, frame ? [frame] : []);
  }
  async function load(m) {
    canvas.dimensions = m.size;
    stage.begin('combat');
    const build = await sceneLoader(m.scene);
    if (!isActive) return;
    const built = await build(
      canvas,
      m.data,
      () => isActive,
      (name) => send({ op: 'phase', name }),
      null,
      stage
    );
    if (!built) return;
    if (!isActive) {
      built.dispose();
      return;
    }
    arena = built;
    const { finish, everyStep = false } = built;
    send({ op: 'ready', everyStep, more: !!finish });
    if (finish) {
      await finish();
      if (!isActive) return;
      send({ op: 'complete' });
    }
    stage.finish('combat');
  }
  return {
    leave,
    receive(m) {
      if (!isActive) return;
      try {
        if (m.op === 'load') {
          load(m).catch((e) => fail(e, e instanceof ReferenceError || e instanceof TypeError));
          return;
        }
        if (!arena) return;
        if (m.op === 'clear') {
          stage.meleeBusy(false);
          epoch = m.epoch;
          arena.clear();
          return;
        }
        if (m.op === 'size') {
          canvas.dimensions = m.size;
          arena.resize();
          present(0);
          return;
        }
        if (m.op === 'frame') {
          const action = m.s.combat.motion ?? m.s.combat.outgoing;
          stage.meleeBusy(/^melee\.[1-5]$/.test(action?.id));
          for (const step of m.observations) arena.observe(step);
          if (!arena.everyStep) arena.observe({ tick: m.s.tick, events: [] });
          arena.lease.sample(m.s);
          arena.render(m.s, m.cue);
          present(m.seq);
        }
      } catch (e) {
        fail(e);
      }
    },
  };
}
