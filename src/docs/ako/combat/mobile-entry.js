// The iPhone needs a native page scroll before play. Keep the stage fixed
// while the finger moves, then yield the same fingers to the game.
export function createCombatEntry({
  id,
  button,
  zone = button,
  clickTarget = button,
  page,
  canStart,
  onStart,
}) {
  const root = document.documentElement;
  const agent = navigator.userAgent;
  const isPhone = /\biPhone\b|\biPod\b/i.test(agent);
  const isAndroid = /\bAndroid\b/i.test(agent) || navigator.userAgentData?.platform === 'Android';
  const coarse = matchMedia('(pointer: coarse)');
  const portrait = matchMedia('(orientation: portrait)');
  const lifetime = new AbortController();
  const listen = (node, type, fn, options = {}) => {
    node.addEventListener(type, fn, { ...options, signal: lifetime.signal });
  };
  const nativeElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  let gesture;
  let pending;
  let active;
  let lastTouch = -Infinity;
  let hintTimeout;
  let observer;
  const allow = () =>
    !active && !document.hidden && !button.hidden && !button.disabled && canStart();
  const scrollingReader = () => page && !root.classList.contains('mobile-paper');
  function current() {
    if (!scrollingReader()) return !page || page.classList.contains('paper-current');
    const rect = page.getBoundingClientRect();
    const center = window.paperView?.center?.y ?? window.innerHeight / 2;
    return rect.top <= center && rect.bottom > center;
  }
  const readyForSwipe = () => allow() && current() && !document.querySelector('dialog[open]');

  function refresh() {
    if (!isPhone || active) return;
    if (!scrollingReader() && readyForSwipe() && button.getClientRects().length) {
      if (root.dataset.akoScroll !== id) root.dataset.akoScroll = id;
    } else {
      cancel();
      if (root.dataset.akoScroll === id) delete root.dataset.akoScroll;
    }
  }

  function restoreOffset() {
    // Do not move a reader who has switched pages.
    if (root.dataset.akoScroll === id && window.scrollY) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }

  function cancel() {
    gesture = null;
    clearTimeout(pending);
    pending = null;
    button.removeAttribute('data-swiping');
  }

  function showDirection() {
    clearTimeout(hintTimeout);
    button.dataset.swiping = 'hint';
    hintTimeout = setTimeout(() => button.removeAttribute('data-swiping'), 460);
  }

  function exitOwned(session) {
    if (!session.ownsFullscreen || nativeElement() !== root) return;
    session.ownsFullscreen = false;
    try {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      exit?.call(document)?.catch?.(() => {});
    } catch {
      // The browser may already have left fullscreen.
    }
  }

  function requestScreen(session, event) {
    if (!isAndroid || !event?.isTrusted || nativeElement()) return;
    const standard = root.requestFullscreen;
    const request = standard || root.webkitRequestFullscreen;
    if (
      !request ||
      (standard ? document.fullscreenEnabled : document.webkitFullscreenEnabled) === false
    )
      return;
    try {
      const response = standard ? request.call(root, { navigationUI: 'hide' }) : request.call(root);
      const acquired = () => {
        if (nativeElement() !== root) return;
        session.ownsFullscreen = true;
        if (active !== session && !active) exitOwned(session);
      };
      if (response?.then) return response.then(acquired, () => {});
      else {
        const changed = () => {
          acquired();
          document.removeEventListener('webkitfullscreenchange', changed);
        };
        if (nativeElement() === root) acquired();
        else {
          document.addEventListener('webkitfullscreenchange', changed);
          setTimeout(() => document.removeEventListener('webkitfullscreenchange', changed), 1200);
        }
      }
    } catch {
      // A denied or unsupported request never blocks combat.
    }
  }

  function enter(event) {
    if (active || !(isPhone || isAndroid || coarse.matches || event?.pointerType === 'touch'))
      return;
    cancel();
    active = { ownsFullscreen: false, guard: new AbortController() };
    for (const type of [
      'touchstart',
      'touchmove',
      'gesturestart',
      'gesturechange',
      'gestureend',
      'dblclick',
      'contextmenu',
      'wheel',
    ]) {
      window.addEventListener(type, blockNative, {
        capture: true,
        passive: false,
        signal: active.guard.signal,
      });
    }
    root.dataset.akoCombat = id;
    return requestScreen(active, event);
  }

  function leave() {
    if (!active) return;
    const session = active;
    session.guard.abort();
    active = null;
    if (root.dataset.akoCombat === id) delete root.dataset.akoCombat;
    restoreOffset();
    exitOwned(session);
    refresh();
  }

  function launch(event) {
    if (!allow()) return;
    const transition = enter(event);
    const session = active;
    const show = () => {
      if (session !== active) return;
      if (document.hidden || button.disabled || !canStart()) {
        leave();
        return;
      }
      try {
        onStart(event);
      } catch (error) {
        leave();
        throw error;
      }
    };
    // A modal already in the top layer can be covered by the reader when
    // the document becomes fullscreen. Open it after the transition.
    if (page && transition) {
      event.stopPropagation();
      transition.then(show);
    } else {
      show();
    }
  }

  function click(event) {
    if (!allow()) return;
    if (isPhone && (event.detail > 0 || performance.now() - lastTouch < 650)) {
      event.preventDefault();
      event.stopPropagation();
      showDirection();
      return;
    }
    // Keyboard activation and accessible clicks do not require a swipe.
    launch(event);
  }
  listen(clickTarget, 'click', click);

  if (isAndroid || isPhone) button.dataset.combatEntry = id;
  if (isPhone) {
    const title = '위로 밀어 전투 시작';
    button.dataset.combatLabel = title;
    button.setAttribute('aria-label', title);
    zone.setAttribute('data-ako-swipe-area', '');
    const label = [...button.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (label && (id !== 'arena' || !button.disabled)) label.nodeValue = title;
    function begin(event) {
      if (!readyForSwipe() || event.touches.length !== 1) return;
      const other = event.target.closest('button, input, select, a, summary, [contenteditable]');
      if (other && other !== button) return;
      const t = event.touches[0];
      cancel();
      clearTimeout(hintTimeout);
      lastTouch = performance.now();
      gesture = {
        id: t.identifier,
        x: t.clientX,
        y: t.clientY,
        turned: !!page && root.classList.contains('paper-sideways'),
        vertical: portrait.matches,
      };
      button.dataset.swiping = 'tracking';
      document.dispatchEvent(new Event('reader:cancel-gesture'));
    }
    function reached(t, at) {
      const up = at.y - t.clientY;
      const right = t.clientX - at.x;
      // The paper turns clockwise on a portrait-locked phone. Native
      // scrolling still follows screen Y, so accept either upward motion.
      return (
        (up >= 36 && up > 1.25 * Math.abs(right)) ||
        (at.turned && right >= 36 && right > 1.25 * Math.abs(up))
      );
    }
    function move(event) {
      if (!gesture) return;
      const t = event.touches[0];
      if (event.touches.length !== 1 || t.identifier !== gesture.id) {
        cancel();
        return;
      }
      button.dataset.swiping = reached(t, gesture) ? 'ready' : 'tracking';
    }
    function finish(event) {
      if (!gesture) return;
      const at = gesture;
      const t = [...event.changedTouches].find((p) => p.identifier === at.id);
      lastTouch = performance.now();
      cancel();
      if (event.cancelable) event.preventDefault();
      if (
        !t ||
        event.touches.length ||
        at.vertical !== portrait.matches ||
        !readyForSwipe() ||
        !reached(t, at)
      ) {
        restoreOffset();
        showDirection();
        return;
      }
      // Let the browser apply its toolbar change. A collapsed toolbar and
      // a browser that never collapses must both lead to a playable game.
      button.dataset.swiping = 'ready';
      pending = setTimeout(() => {
        cancel();
        if (readyForSwipe() && at.vertical === portrait.matches) launch(event);
      }, 140);
    }
    listen(zone, 'touchstart', begin, { passive: true });
    listen(zone, 'touchmove', move, { passive: true });
    listen(zone, 'touchend', finish, { passive: false });
    listen(zone, 'touchcancel', cancel, { passive: true });
    listen(
      window,
      'touchstart',
      (event) => {
        if (pending || event.touches.length > 1) cancel();
      },
      { capture: true, passive: true }
    );
    listen(window, 'blur', cancel);
    listen(window, 'pageshow', refresh);
    listen(document, 'visibilitychange', refresh);
    listen(window, 'resize', refresh);
    listen(portrait, 'change', () => {
      cancel();
      refresh();
    });
    observer = new MutationObserver(refresh);
    observer.observe(button, { attributes: true, attributeFilter: ['disabled', 'hidden'] });
    if (page) observer.observe(page, { attributes: true, attributeFilter: ['class', 'inert'] });
    else observer.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
    refresh();
  }

  // Never cancel pointer events. Movement, aim, attack and dodge can be
  // held together. Suppress only the browser's own recognition of a gesture.
  function blockNative(event) {
    if (!active || !event.cancelable) return;
    if (event.type === 'touchstart' && event.touches.length < 2) return;
    if (
      event.type === 'touchmove' &&
      event.touches.length === 1 &&
      event.target.closest?.('.blink-touch-options, select, textarea')
    )
      return;
    if (event.type === 'wheel' && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
  }
  listen(document, 'fullscreenchange', () => {
    if (active && nativeElement() !== root) active.ownsFullscreen = false;
  });
  listen(window, 'pagehide', () => {
    cancel();
    leave();
  });

  function dispose() {
    lifetime.abort();
    observer?.disconnect();
    clearTimeout(hintTimeout);
    cancel();
    leave();
    if (root.dataset.akoScroll === id) delete root.dataset.akoScroll;
    zone.removeAttribute('data-ako-swipe-area');
    button.removeAttribute('data-combat-entry');
    button.removeAttribute('data-combat-label');
  }
  return { enter, leave, dispose };
}
