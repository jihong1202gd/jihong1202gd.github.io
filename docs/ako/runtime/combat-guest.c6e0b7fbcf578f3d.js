import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
import { sceneLoader } from '/docs/ako/combat/scenes.c365d8b2227e496f.js';

// The combat arena as a guest of the shared 3D worker. The document owns
// inputs, the fixed combat clock and the HUD.
export function serveCombat(port, stage, { standby, settled = () => { } } = {}) {
  let isActive = true,
    arena,
    epoch = 0,
    adopted = null,
    canvas;
  const send = (m, transfer = []) => port.postMessage(m, transfer);
  function leave() {
    isActive = false;
    stage.meleeBusy(false);
    stage.finish('combat');
    // A stage that is still being completed disposes of itself once it notices.
    if (adopted) adopted.abandon();
    else arena?.dispose();
    arena = adopted = null;
  }
  function fail(error, unsupported = false, lost = false) {
    if (!isActive) return;
    send({ op: 'error', message: error?.stack ?? String(error), unsupported, lost });
    leave();
  }
  function watch(surface) {
    canvas = surface;
    canvas.addEventListener('webglcontextlost', () =>
      fail(Error('Combat renderer context lost'), false, true)
    );
  }
  function present(seq) {
    const { labels, props, drawn = !!labels, note } = arena.receipt();
    // A resize before the first pose has nothing to show yet.
    const frame = drawn ? canvas.transferToImageBitmap() : null;
    send({ op: 'presented', seq, epoch, labels, props, note, frame }, frame ? [frame] : []);
  }
  async function load(m) {
    stage.begin('combat');
    adopted = standby?.take(m.scene) ?? null;
    if (adopted) {
      watch(adopted.canvas);
      send({ op: 'phase', name: 'programs' });
      const kept = await adopted.basis;
      if (!isActive) return;
      if (kept) {
        arena = kept;
        canvas.unattended = false;
        if (String(canvas.dimensions) !== String(m.size)) {
          canvas.dimensions = m.size;
          arena.resize();
        }
        const more = !adopted.isWhole();
        send({ op: 'ready', everyStep: kept.everyStep, more });
        if (more) {
          const whole = await adopted.arena;
          if (!isActive) return;
          if (!whole) throw Error('The stage was not completed');
          send({ op: 'complete' });
        }
        stage.finish('combat');
        settled();
        return;
      }
      adopted = null;
    }
    watch(stage.surface('combat'));
    canvas.dimensions = m.size;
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
    send({ op: 'ready', everyStep: built.everyStep, more: true });
    await built.finish();
    if (!isActive) return;
    send({ op: 'complete' });
    stage.finish('combat');
    settled();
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
          stage.meleeBusy(moveDoes(action?.id).melee);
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
