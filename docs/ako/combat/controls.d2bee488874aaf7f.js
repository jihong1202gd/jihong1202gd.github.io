import { createCombatEntry } from '/docs/ako/combat/mobile-entry.3c4476ea8a42b3f4.js';
import { input } from '/docs/ako/runtime/input.4fca2324f3a54bba.js';

// Only the explicit PC play gesture may acquire the mouse. Never request
// from a preload, a timer, an unlock callback or a tab focus event.
function combatLook(surface, allowed, lost, listen, notify) {
  let pending = 0,
    epoch = 0,
    isEngaged = false,
    canRetry = false,
    shouldSkipUp = false;
  const owns = () => document.pointerLockElement === surface;
  function status(s) {
    surface.dataset.mouseLook = s;
    notify?.(s);
  }
  function exit() {
    if (owns()) document.exitPointerLock?.();
  }
  function release() {
    ++epoch;
    pending = 0;
    isEngaged = canRetry = shouldSkipUp = false;
    exit();
    status('off');
  }
  function rejected(n) {
    if (!n || n !== pending || owns()) return;
    pending = 0;
    if (allowed() && !document.hidden) status(canRetry ? 'retry' : 'free');
  }
  function changed() {
    if (owns()) {
      if (!allowed() || document.hidden || (!pending && !isEngaged)) {
        release();
        return;
      }
      isEngaged = true;
      pending = 0;
      canRetry = false;
      status('locked');
    } else if (isEngaged) {
      isEngaged = false;
      pending = 0;
      canRetry = false;
      status('off');
      if (allowed()) lost();
    }
  }
  function acquire(again = false) {
    if (!allowed() || document.hidden || pending || owns()) return;
    if (typeof surface.requestPointerLock !== 'function' || document.pointerLockElement) {
      canRetry = false;
      status('free');
      return;
    }
    canRetry = !again;
    const n = (pending = ++epoch);
    status('pending');
    try {
      // Chrome supports a Promise, older engines signal with events only.
      const result = surface.requestPointerLock();
      if (result?.then)
        result.then(
          () => {
            if (owns() && !allowed()) exit();
            else if (pending === n && owns()) changed();
          },
          () => rejected(n)
        );
    } catch {
      rejected(n);
    }
  }
  function consumeDown(e) {
    if (e.button !== 0 || !canRetry || pending || owns() || !allowed()) return false;
    shouldSkipUp = true;
    e.preventDefault();
    acquire(true);
    return true;
  }
  function consumeUp(e) {
    if (e.button !== 0 || !shouldSkipUp) return false;
    shouldSkipUp = false;
    return true;
  }
  listen(document, 'pointerlockchange', changed);
  listen(document, 'pointerlockerror', () => rejected(pending));
  listen(window, 'pagehide', () => {
    if (allowed()) lost();
    else release();
  });
  return { acquire, release, consumeDown, consumeUp, owns };
}

export function connect(life, game, dialog, { send, start, stop, reset }) {
  const slot = game.parentElement,
    launch = game.querySelector('.lab-launch'),
    stick = game.querySelector('.lab-stick');
  const contacts = new Map();
  let isRunning = false;
  const touch = () => game.classList.contains('touch');
  const rotate = (x, y) =>
    touch() && matchMedia('(orientation:portrait)').matches ? [y, -x] : [x, y];
  const look = combatLook(
    game,
    () => isRunning && dialog.open && !touch(),
    close,
    (el, event, fn) => life.on(el, event, fn),
    (state) => {
      if (isRunning && !touch()) {
        game.querySelector('[data-close]').textContent =
          state === 'retry' ? '잠금 재시도 · 전투 화면 클릭　나가기 · Esc' : '나가기 · Esc';
      }
    }
  );
  life.add(look.release);
  life.on(document, 'visibilitychange', () => {
    if (document.hidden) close();
  });
  function clear() {
    contacts.clear();
    stick.style.removeProperty('--dx');
    stick.style.removeProperty('--dy');
  }
  function close() {
    if (!isRunning) return;
    isRunning = false;
    look.release();
    clear();
    stop();
    game.classList.remove('playing');
    dialog.close();
    slot.append(game);
    launch.hidden = false;
    combatEntry.leave();
    launch.focus({ preventScroll: true });
  }
  const combatEntry = createCombatEntry({
    id: 'arena',
    button: launch,
    zone: game,
    clickTarget: game,
    page: slot.closest('.slide'),
    canStart: () => !isRunning && !dialog.open && !life.disposed,
    onStart(event) {
      isRunning = true;
      const isMobile =
        event.type === 'touchend' ||
        event.pointerType === 'touch' ||
        matchMedia('(pointer:coarse)').matches;
      game.classList.toggle('touch', isMobile);
      game.classList.add('playing');
      launch.hidden = true;
      game.querySelector('[data-reset]').textContent = isMobile ? '초기화' : '초기화 · T';
      game.querySelector('[data-close]').textContent = isMobile ? '나가기' : '나가기 · Esc';
      dialog.append(game);
      dialog.showModal();
      game.focus({ preventScroll: true });
      if (!isMobile) look.acquire();
      start();
    },
  });
  life.add(combatEntry.dispose);
  life.on(dialog, 'cancel', (e) => {
    e.preventDefault();
    close();
  });
  life.on(dialog, 'close', () => {
    if (!dialog.open) close();
  });
  life.on(window, 'blur', close);
  function key(e) {
    if (!isRunning || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (!/^(Key[WASDERT]|Digit[123]|Space|ShiftLeft|ShiftRight|Escape)$/.test(e.code)) return false;
    e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'Escape') close();
      else if (e.code === 'KeyT') {
        clear();
        reset();
      } else send('key', e.code, true, e.timeStamp);
    }
    return true;
  }
  life.add(input.bind('combat', key));
  life.on(game, 'keydown', (e) => {
    if (!e.defaultPrevented) key(e);
  });
  life.on(
    document,
    'keyup',
    (e) => {
      if (isRunning) send('key', e.code, false, e.timeStamp);
    },
    true
  );
  life.on(game, 'contextmenu', (e) => e.preventDefault());
  function pointer(e, phase) {
    if (!isRunning) return;
    const id = e.pointerId,
      at = e.timeStamp;
    let p = contacts.get(id);
    if (phase === 'down') {
      const b = e.target.closest('button');
      if (b?.hasAttribute('data-close')) {
        close();
        return;
      }
      if (b?.hasAttribute('data-reset')) {
        clear();
        reset();
        return;
      }
      const name = b?.dataset.key;
      if (e.pointerType === 'mouse' && !name) return;
      p = { key: name ?? 'look', x: e.clientX, y: e.clientY };
      contacts.set(id, p);
      game.setPointerCapture(id);
    }
    if (!p) return;
    let x = 0,
      z = 0;
    if (p.key === 'look') {
      const [dx, dy] = rotate(e.clientX - p.x, e.clientY - p.y);
      x = (-dx * 3.4) / game.clientWidth;
      z = (dy * 3) / game.clientHeight;
      p.x = e.clientX;
      p.y = e.clientY;
    } else if (p.key === 'stick') {
      const r = stick.getBoundingClientRect();
      const [dx, dy] = rotate(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      const scale =
        phase === 'up' || phase === 'cancel'
          ? 0
          : 1 / Math.max(1, r.width * 0.42, Math.hypot(dx, dy));
      x = -dx * scale;
      z = -dy * scale;
      stick.style.setProperty('--dx', -x * 74 + '%');
      stick.style.setProperty('--dy', -z * 74 + '%');
    } else if (phase === 'move') return;
    send('touch', id, p.key, phase, at, x, z);
    if (phase === 'up' || phase === 'cancel') contacts.delete(id);
  }
  for (const phase of ['down', 'move', 'up', 'cancel'])
    life.on(game, 'pointer' + phase, (e) => pointer(e, phase));
  life.on(game, 'lostpointercapture', (e) => pointer(e, 'cancel'));
  life.on(game, 'mousedown', (e) => {
    if (isRunning && !touch() && !e.target.closest('button') && !look.consumeDown(e))
      send('mouse', e.button, true, e.timeStamp);
  });
  life.on(window, 'mouseup', (e) => {
    if (isRunning && !touch() && !look.consumeUp(e)) send('mouse', e.button, false, e.timeStamp);
  });
  life.on(game, 'mousemove', (e) => {
    if (!isRunning || touch() || e.target.closest('button')) return;
    // Ignore the discontinuity when the system cursor comes back from another surface.
    if (!look.owns() && Math.abs(e.movementX) + Math.abs(e.movementY) > 280) return;
    send('look', -e.movementX * 0.003, e.movementY * 0.004, e.timeStamp);
  });
  return close;
}
