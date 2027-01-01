import { $ } from '/docs/ako/solo/ui.429b6f0605e62cbe.js';
import { clamp } from '/docs/ako/geometry.56b6da59b7253094.js';

export const targetingNeeds = {
  reads: ['game', 'inputTime', 'latest', 'mode', 'toast'],
  writes: ['holdTarget', 'pinned', 'wantZoom', 'zoom'],
};

// Pinning an opponent, turning the camera to it and the zoom of the wheel.
export function createTargeting(desk) {
  // Target selection stays on the input side. The current attack keeps its own target.
  desk.pinned = undefined;
  desk.holdTarget = null;
  desk.zoom = 1;
  desk.wantZoom = 1;
  const aimButton = $('center'),
    reticle = $('reticle');
  const targetSpeed = 0.23;
  function retarget(id) {
    desk.pinned = id;
    const ended = id === undefined;
    if (desk.game) desk.game.session.options = Object.freeze({ ...desk.game.session.options, targetId: id });
    aimButton.setAttribute('aria-pressed', !ended);
    aimButton.dataset.target = id || '';
    aimButton.querySelector('span').textContent = ended ? '표적 고정' : id + ' 고정';
    if (ended) reticle.hidden = true;
  }
  function nextTarget() {
    const { actor: a, enemies, view } = desk.latest;
    let idx = enemies.findIndex((e) => e.id === desk.pinned);
    let e;
    if (idx >= 0) e = enemies[(idx + 1) % enemies.length];
    else {
      const score = (q) => {
        const d = Math.hypot(q.x - a.x, q.z - a.z);
        const dot =
          ((q.x - a.x) * Math.sin(view.yaw) + (q.z - a.z) * Math.cos(view.yaw)) / Math.max(0.01, d);
        return (1 - dot) * 13 + d;
      };
      e = [...enemies].sort((l, r) => score(l) - score(r))[0];
    }
    if (e) {
      retarget(e.id);
      desk.toast(e.id + ' 고정　·　길게 눌러 해제', true, 55);
    }
  }
  function holdRelease() {
    if (!desk.holdTarget || desk.holdTarget.done || desk.mode !== 'play') return;
    desk.holdTarget.done = true;
    retarget();
    desk.toast('표적 고정 해제', true, 31);
  }
  function beginFocus() {
    if (desk.mode !== 'play' || desk.holdTarget) return;
    desk.holdTarget = { at: desk.inputTime(), timer: setTimeout(holdRelease, 350) };
  }
  function cancelFocus() {
    clearTimeout(desk.holdTarget?.timer);
    desk.holdTarget = null;
  }
  function endFocus() {
    if (!desk.holdTarget || desk.mode !== 'play') return;
    if (desk.inputTime() - desk.holdTarget.at >= 350) holdRelease();
    if (!desk.holdTarget.done) nextTarget();
    cancelFocus();
  }
  function wireCamera(driver) {
    const port = driver.input,
      drain = port.drain.bind(port);
    port.drain = (now, ...windows) => {
      if (desk.pinned) {
        const { field, view } = driver.session;
        const e = field.enemies.find((q) => q.id === desk.pinned);
        if (!e) retarget();
        else {
          const a = field.actor;
          const angle = Math.atan2(e.x - a.x, e.z - a.z) - view.yaw;
          const diff = Math.atan2(Math.sin(angle), Math.cos(angle));
          const gain = Math.abs(diff) < 0.14 ? 0.7 : 0.38;
          port.look(
            clamp(diff * gain, -targetSpeed, targetSpeed),
            -view.pitch * 0.23,
            now
          );
        }
      }
      desk.zoom += (desk.wantZoom - desk.zoom) * 0.19;
      return drain(now, ...windows);
    };
  }
  aimButton.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    if (e.pointerType !== 'mouse') aimButton.setPointerCapture(e.pointerId);
    beginFocus();
    if (desk.holdTarget) desk.holdTarget.button = true;
  });
  aimButton.addEventListener('pointercancel', cancelFocus);
  aimButton.addEventListener('click', (e) => {
    if (e.detail === 0 && desk.mode === 'play') nextTarget();
  });
  return { reticle, retarget, beginFocus, cancelFocus, endFocus, wireCamera };
}
