import { bindScene, requireFrame } from '/docs/ako/combat/reader-preparation.08158591ee4b1eff.js';
import { blinkAttackPreview, frameState, modesFor } from '/docs/ako/geometry.055ec6dfa0640f65.js';

export const preview = blinkAttackPreview('direct');

// Page data comes from the document. A worker has no reader import map.
export function activationScenes(entry) {
  const scenes = {
    activation: { page: entry, end: 43 },
    success: { page: { ...entry, blinkPreview: preview }, end: preview.contact + 14 },
  };
  for (const scene of Object.values(scenes)) scene.mode = modesFor(scene.page)[0];
  return scenes;
}

export async function openActivation(canvas, entry, current, provider) {
  const { StoryboardView } = await import('/docs/ako/storyboard-view.0b7d31ff1cf6aa1b.js');
  if (!current()) return;
  const scenes = activationScenes(entry);
  let shown = 'activation';
  function camera(view) {
    if (shown === 'success') {
      const center = (preview.from.z + preview.to.z) / 2;
      view.camera.position.set(-13.4, 5.0, center + 0.2);
      view.camera.lookAt(0.7, 1.02, center);
    } else {
      view.camera.position.set(-3.8, 1.65, -1.15);
      view.camera.lookAt(0, 0.92, -0.325);
    }
    view.camera.updateMatrixWorld();
  }
  const view = new StoryboardView(canvas, { camera }, provider);
  function paint(name, frame) {
    const { page, mode } = scenes[(shown = name)],
      success = name === 'success';
    requireFrame(view);
    const state = { ...frameState(page, mode, frame), enemies: success ? [preview.attacker] : [] };
    for (const dummy of view.dummies.values()) dummy.root.visible = success;
    view.paint(state, state.f);
    requireFrame(view);
  }
  const turn = canvas.turn ?? (() => new Promise((resolve) => setTimeout(resolve, 0)));
  try {
    if (view.enemyLabels) view.enemyLabels.hidden = true;
    view.setPixelRatio(1);
    await bindScene(view, current, 'activation', entry.page);
    if (current()) view.resize(160, 90);
    for (const [name, { end }] of Object.entries(scenes)) {
      for (const f of name === 'success'
        ? [preview.start, preview.contact, end]
        : [0, 10, 30, end]) {
        await turn();
        if (!current()) {
          view.dispose();
          return;
        }
        paint(name, f);
      }
    }
  } catch (error) {
    view.dispose();
    throw error;
  }
  return { view, paint, resize: (w, h) => view.resize(w, h), dispose: () => view.dispose() };
}
