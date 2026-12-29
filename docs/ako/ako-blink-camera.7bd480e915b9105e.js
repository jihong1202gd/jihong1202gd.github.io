import { input } from '/docs/ako/runtime/input.4fca2324f3a54bba.js';
// Input and view transforms stay local to the live practice field. The simulator
// still owns all world positions, hit decisions, timings and saved attempts.
const limit = (x, a, b) => Math.max(a, Math.min(x, b));
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

export function mountCamera({ life, root, field, active, invalidate, clearInput }) {
  const mobile = root.querySelector('.blink-touch-dialog');
  const toolbar = root.querySelector('.blink-practice-viewtools');
  const group = document.createElement('div');
  group.className = 'blink-camera-group';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', '3D 카메라');
  const hint = document.createElement('span');
  const enterHint = '화면 클릭 · 확대 조작';
  hint.textContent = enterHint;
  hint.setAttribute('role', 'status');
  group.append(hint);
  toolbar.insertBefore(group, toolbar.querySelector('.blink-practice-switch'));
  const buttons = [];
  let mode = 'auto',
    yaw = 0,
    pitch = 0,
    scale = 1,
    range = 0,
    start = null,
    transition = null;
  let live = null,
    previousAction = '',
    frameTick = 0,
    hasManualCounter = false;
  let shouldSuppress = false,
    axes = null,
    box = null;
  const fingers = new Map();
  const locked = () => document.pointerLockElement === field;
  let isRequesting = false,
    isEngaged = false;
  let panel,
    home,
    origin,
    isRestoring = false;
  const expanded = () => Boolean(panel?.open);
  function openPanel() {
    if (expanded()) return;
    origin = { x: window.scrollX, y: window.scrollY };
    // Use the original unscaled field dimensions to preserve the reader's
    // scroll anchor. Reuse the same canvases, GPU context and simulation.
    field.replaceWith(home);
    panel.querySelector('.blink-pc-stage').append(field);
    // The reader records its dialogs before this practice module mounts.
    // Apply its inverse document zoom to this late-created dialog too.
    const readerZoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
    panel.style.zoom = String(1 / readerZoom);
    panel.showModal();
    field.focus({ preventScroll: true });
    invalidate();
  }
  function restore() {
    if (!home?.isConnected || isRestoring) return;
    isRestoring = true;
    isRequesting = false;
    if (locked()) document.exitPointerLock();
    if (panel.open) panel.close();
    home.replaceWith(field);
    isEngaged = false;
    delete field.dataset.mouseLook;
    hint.textContent = enterHint;
    clearInput();
    if (document.hasFocus()) field.focus({ preventScroll: true });
    window.scrollTo({ left: origin.x, top: origin.y, behavior: 'instant' });
    isRestoring = false;
    invalidate();
  }
  function paintHud(phase, clock, stacks, result) {
    if (!expanded()) return;
    for (const [key, value] of Object.entries({ phase, clock, stacks, result })) {
      const node = panel.querySelector('[data-pc-' + key + ']');
      if (node.textContent !== value) node.textContent = value;
    }
  }

  function leave() {
    isRequesting = false;
    if (locked()) document.exitPointerLock();
  }
  if (!mobile) {
    home = document.createElement('div');
    home.className = 'blink-pc-slot';
    home.setAttribute('aria-hidden', 'true');
    panel = document.createElement('dialog');
    panel.className = 'blink-pc-dialog';
    panel.setAttribute('aria-label', '블러드 블링크 전투 화면');
    panel.innerHTML = [
      '<div class="blink-pc-head">',
      '<strong>블러드 블링크</strong>',
      '<span class="blink-pc-info"><b data-pc-phase></b><span data-pc-clock></span></span>',
      '<span class="blink-pc-stock">회피 <b data-pc-stacks></b></span>',
      '<button type="button" data-pc-close>Esc · 지면 복귀</button>',
      '</div>',
      '<div class="blink-pc-stage"></div>',
      '<div class="blink-pc-bar">',
      '<span data-pc-result></span>',
      '<span class="blink-pc-keys"><b>WASD</b> 이동　<b>Shift</b> 회피　<b>Space</b> 점프　<b>2</b> 교대</span>',
      '<span class="blink-pc-look"><b>T</b> 적 고정　<b>C</b> 시점 복귀</span>',
      '</div>',
    ].join('');
    root.append(panel);
    life.on(panel.querySelector('[data-pc-close]'), 'click', restore);
    life.on(panel, 'cancel', (e) => {
      e.preventDefault();
      restore();
    });
    life.on(panel, 'close', () => {
      if (!panel.open) restore();
    });
    life.on(window, 'blur', restore);
    life.on(document, 'visibilitychange', () => {
      if (document.hidden) restore();
    });
    field.setAttribute('aria-haspopup', 'dialog');
    // Mouse look is opt-in. The first click belongs to the browser's lock
    // request, even if a follow-up attack is already available.
    function denied() {
      if (!isRequesting || locked()) return;
      isRequesting = false;
      restore();
      hint.textContent = '마우스 잠금 불가 · 다시 클릭';
    }
    life.on(
      field,
      'click',
      (e) => {
        if (
          e.button !== 0 ||
          locked() ||
          e.target.closest('button') ||
          root.dataset.renderer === 'loading'
        )
          return;
        if (root.dataset.renderer === 'top' && expanded()) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (isRequesting) return;
        openPanel();
        if (root.dataset.renderer === 'top') return;
        if (!active()) {
          restore();
          return;
        }
        isRequesting = true;
        try {
          field.requestPointerLock()?.catch(denied);
        } catch {
          denied();
        }
      },
      true
    );
    life.on(document, 'pointerlockerror', denied);
    life.on(document, 'pointerlockchange', () => {
      if (locked()) {
        if (!isRequesting || !active() || !expanded() || document.hidden) {
          leave();
          restore();
          return;
        }
        isRequesting = false;
        isEngaged = true;
        field.dataset.mouseLook = 'true';
        hint.textContent = '마우스 회전 · 휠 거리 · Esc 해제';
      } else if (isEngaged) restore();
    });
    life.on(document, 'mousemove', (e) => {
      if (!isEngaged || !locked() || !active() || (!e.movementX && !e.movementY)) return;
      // Relative deltas continue across screen edges. Never use clientX/Y
      // in pointer lock, where the absolute cursor position stays fixed.
      rotate(e.movementX / 1200, e.movementY / 600);
    });
    life.add(
      input.bind('camera', (e) => {
        if (e.key === 'Escape' && expanded()) {
          e.preventDefault();
          e.stopPropagation();
          restore();
        }
      })
    );
    life.on(field, 'blur', leave);
  }

  function sync(enabled) {
    group.hidden = !enabled || Boolean(mobile);
    for (const b of buttons) {
      b.hidden = !enabled;
      if (b.hasAttribute('data-camera-lock'))
        b.setAttribute('aria-pressed', String(mode === 'lock'));
    }
    if (!enabled) {
      leave();
      release();
    }
    field.dataset.cameraMode = mode;
  }
  function setMode(next) {
    mode = next;
    sync(true);
    invalidate();
  }
  function reset() {
    release();
    start = null;
    transition = null;
    scale = 1;
    previousAction = '';
    hasManualCounter = false;
    setMode('auto');
  }
  function begin(next) {
    if (!live) return;
    const { pose, tick } = live;
    start = { ...pose };
    frameTick = tick;
    yaw = pose.yaw;
    pitch = limit(pose.pitch, 0.08, 1.32);
    range = pose.distance / scale;
    transition = next === 'free' ? 'orbit' : 'aim';
    hasManualCounter = live.action === 'success' || live.action === 'return';
    setMode(next);
  }
  function toggle() {
    begin(mode === 'lock' ? 'free' : 'lock');
  }
  function control(parent, type, title, shortcut, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-camera-' + type, '');
    button.setAttribute('aria-keyshortcuts', shortcut);
    button.title = title + ' (' + shortcut + ')';
    button.textContent = title;
    if (parent === group) {
      const key = document.createElement('kbd');
      key.textContent = shortcut;
      button.append(key);
    }
    life.on(button, 'click', () => {
      if (!active()) return;
      action();
      field.focus({ preventScroll: true });
    });
    parent.append(button);
    buttons.push(button);
  }
  for (const parent of [group, mobile?.querySelector('.blink-touch-header-actions')].filter(
    Boolean
  )) {
    control(parent, 'lock', '적 고정', 'T', toggle);
    control(parent, 'reset', '시점 복귀', 'C', reset);
  }
  if (mobile) {
    const bar = mobile.querySelector('.blink-touch-header-actions');
    bar.append(bar.querySelector('[data-touch-reset]'), bar.querySelector('[data-touch-close]'));
  }
  function rotate(dx, dy) {
    if (!live) return;
    if (mode !== 'free' || transition === 'counter') begin('free');
    yaw = angle(yaw - dx * 4.4);
    pitch = limit(pitch + dy * 2.1, 0.08, 1.32);
    hasManualCounter = live.action === 'success' || live.action === 'return';
    invalidate();
  }
  function zoom(factor) {
    if (!live) return;
    if (mode === 'auto') begin('free');
    scale = limit(scale * factor, 0.35, 1.65);
    invalidate();
  }
  function key(code) {
    if (!active()) return false;
    if (code === 'KeyT') toggle();
    else if (code === 'KeyC') reset();
    else return false;
    return true;
  }
  life.on(
    field,
    'wheel',
    (e) => {
      if (!active() || e.ctrlKey || e.metaKey || e.altKey || !e.deltaY) return;
      e.preventDefault();
      e.stopPropagation();
      const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? field.clientHeight : 1);
      zoom(Math.exp(limit(px * 0.0017, -0.36, 0.36)));
    },
    { passive: false }
  );
  function release() {
    const ids = [...fingers.keys()];
    fingers.clear();
    for (const id of ids) if (field.hasPointerCapture(id)) field.releasePointerCapture(id);
    delete field.dataset.orbiting;
  }
  function end(e) {
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) delete field.dataset.orbiting;
  }
  life.on(field, 'pointerdown', (e) => {
    if (!mobile && e.pointerType === 'mouse') return;
    if (e.button !== 0 || e.target.closest('button') || fingers.size >= 2) return;
    if (!fingers.size) shouldSuppress = false;
    if (!active()) return;
    if (!fingers.size) {
      box = field.getBoundingClientRect();
      axes = mobile ? new DOMMatrixReadOnly(getComputedStyle(mobile).transform).inverse() : null;
    }
    if (fingers.size) shouldSuppress = true;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    field.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch') e.preventDefault();
  });
  life.on(field, 'pointermove', (e) => {
    const p = fingers.get(e.pointerId);
    if (!p || !active()) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (fingers.size === 2) {
      const other = [...fingers.values()].find((q) => q !== p);
      const old = Math.hypot(p.x - other.x, p.y - other.y);
      const next = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (old > 12 && next > 12) zoom(old / next);
    } else {
      if (!shouldSuppress && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 4 : 7)) return;
      shouldSuppress = true;
      const x = axes ? dx * axes.a + dy * axes.c : dx;
      const y = axes ? dx * axes.b + dy * axes.d : dy;
      rotate(
        x / (axes ? field.clientWidth : box.width),
        y / (axes ? field.clientHeight : box.height)
      );
    }
    field.dataset.orbiting = 'true';
    p.x = e.clientX;
    p.y = e.clientY;
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) life.on(field, t, end);
  // Only consume the click belonging to this drag. A new pointer-down arms
  // the next attack even when the browser omitted the synthetic touch click.
  life.on(
    field,
    'click',
    (e) => {
      if (shouldSuppress && e.detail !== 0 && !e.target.closest('button')) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true
  );
  life.on(window, 'resize', release);
  function angleTo(a, b) {
    return Math.atan2(b.x - a.x, b.z - a.z);
  }
  function poseFromCamera(camera, actor) {
    const m = camera.matrixWorld.elements;
    const x = m[12],
      y = m[13],
      z = m[14];
    const d = Math.max(3, (x - actor.x) * m[8] + (y - actor.y - 1) * m[9] + (z - actor.z) * m[10]);
    return {
      x: x - d * m[8],
      y: y - d * m[9],
      z: z - d * m[10],
      distance: d,
      yaw: Math.atan2(-m[8], -m[10]),
      pitch: Math.asin(limit(m[9], -1, 1)),
    };
  }
  // Fit both silhouettes in camera space. The near character's feet need
  // more clearance than the far character at a steep viewing angle.
  function fitPair(camera, pose, actor, enemy) {
    const sy = Math.sin(pose.yaw),
      cy = Math.cos(pose.yaw);
    const sp = Math.sin(pose.pitch),
      cp = Math.cos(pose.pitch);
    const slope = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
    const clip = (point, height, radius) => {
      const x = point.x - pose.x,
        z = point.z - pose.z;
      const along = x * sy + z * cy;
      const width = Math.abs(x * cy - z * sy) + radius;
      for (const y of [point.y - pose.y, point.y - pose.y + height]) {
        const depth = along * cp - y * sp;
        const up = along * sp + y * cp;
        const edge = up >= 0 ? (mobile ? 0.61 : 0.86) : 0.85;
        const dy = Math.abs(up) / (slope * edge);
        const dx = width / (slope * camera.aspect * 0.82);
        pose.distance = Math.max(pose.distance, Math.max(dx, dy) - depth + radius * 0.3);
      }
    };
    clip(actor, 1.95, 0.42);
    clip(enemy, enemy.h, enemy.r);
  }
  function apply(camera, now) {
    let actor = now.allyActive ? now.ally : now.actor;
    const { tick, action } = now;
    const enemy = now.retainedEnemy || now.enemy;
    const counter = action === 'success' || action === 'return';
    if (!counter) hasManualCounter = false;
    let pose;
    if (mode === 'auto') {
      // Keep the original framing, including special high and distant shots.
      pose = poseFromCamera(camera, actor);
    } else {
      if (counter && live?.anchor && tick >= live.tick) {
        const w = Math.pow(0.84, tick - live.tick);
        actor = {
          ...actor,
          x: lerp(actor.x, live.anchor.x, w),
          y: lerp(actor.y, live.anchor.y, w),
          z: lerp(actor.z, live.anchor.z, w),
        };
      }
      const gap = Math.hypot(enemy.x - actor.x, enemy.z - actor.z);
      const high = Math.max(0, enemy.y - actor.y);
      if (
        counter &&
        previousAction !== 'success' &&
        previousAction !== 'return' &&
        !hasManualCounter
      ) {
        start = live?.pose;
        frameTick = tick;
        transition = 'counter';
      }
      if (!counter && previousAction === 'return') {
        start = live ? { ...live.pose, back: true } : null;
        frameTick = tick;
        transition = mode === 'lock' ? 'aim' : 'orbit';
      }
      const aim = mode === 'lock' || transition === 'counter';
      const landing = counter && now.encounter?.to;
      const heading = gap > 0.1 ? angleTo(landing || actor, enemy) : yaw;
      const off = Math.min(0.55, 2.4 / Math.max(gap, 1));
      const bearing = aim ? heading + off : yaw;
      const tilt = aim
        ? high > 3
          ? 0.16
          : limit(0.405 + Math.min(gap, 10) * 0.008 - Math.max(0, gap - 10) * 0.012, 0.18, 0.49)
        : pitch;
      let distance = aim ? Math.max(9, gap * 0.82 + 5, high * 1.95 + 3) : Math.min(76, range);
      distance = Math.min(115, Math.max(4.5, distance * scale));
      if (aim) distance = Math.max(distance, gap * 0.66 + 3.8, high * 1.7 + 2.8);
      const age = tick - frameTick;
      const t =
        transition && start
          ? smooth(limit(age / (transition === 'counter' ? 14 : start.back ? 24 : 12), 0, 1))
          : 1;
      const spin =
        transition === 'counter' && start
          ? 0.5 * smooth(limit(age / 17, 0, 1)) + 0.5 * smooth(limit((age - 20) / 18, 0, 1))
          : start?.back && transition
            ? smooth(limit(age / 30, 0, 1))
            : t;
      if (spin < 1) {
        const delta = angle(bearing - start.yaw);
        start.turn = start.turn == null ? delta : start.turn + angle(delta - start.turn);
      }
      const blend = (prop, target) => (t < 1 ? lerp(start[prop], target, t) : target);
      const pivot = aim ? 0.5 : 0;
      pose = {
        x: blend('x', lerp(actor.x, enemy.x, pivot)),
        y: blend('y', actor.y + (aim ? enemy.h * 0.4 + high * pivot : 1.1)),
        z: blend('z', lerp(actor.z, enemy.z, pivot)),
        yaw: spin < 1 ? start.yaw + start.turn * spin : bearing,
        pitch: blend('pitch', tilt),
        distance: blend('distance', distance),
      };
      if (spin === 1 && transition !== 'counter') transition = null;
      if (aim) {
        const composed = {
          x: lerp(actor.x, enemy.x, pivot),
          y: actor.y + enemy.h * 0.4 + high * pivot,
          z: lerp(actor.z, enemy.z, pivot),
          yaw: bearing,
          pitch: tilt,
          distance,
        };
        fitPair(camera, composed, actor, enemy);
        pose.distance = blend('distance', composed.distance);
        if (now.retainedEnemy) {
          // The last contact owns the counter. Widen the view without
          // transferring the camera to the opponent that escaped.
          const wide = { ...composed };
          fitPair(camera, wide, actor, now.enemy);
          const spread = smooth(limit((age - 2) / 14, 0, 1));
          if (counter) pose.distance += spread * (wide.distance - composed.distance);
        }
        if (transition === 'counter') pose.distance += Math.sin(Math.PI * spin) * 3.7;
      }
      const h = pose.distance * Math.cos(pose.pitch);
      camera.position.set(
        pose.x - h * Math.sin(pose.yaw),
        pose.y + pose.distance * Math.sin(pose.pitch),
        pose.z - h * Math.cos(pose.yaw)
      );
      camera.lookAt(pose.x, pose.y, pose.z);
      camera.updateMatrixWorld();
    }
    previousAction = action;
    live = { tick, action, pose, anchor: counter ? actor : null };
    for (const [k, v] of [
      ['cameraYaw', pose.yaw],
      ['cameraPitch', pose.pitch],
      ['cameraScale', scale],
    ]) {
      const text = v.toFixed(5);
      if (field.dataset[k] !== text) field.dataset[k] = text;
    }
  }
  sync(false);
  return {
    apply,
    reset,
    key,
    release,
    leave,
    sync,
    expanded,
    paintHud,
    settling: () => Boolean(transition && live && live.tick - frameTick < 12),
  };
}
