// Only the explicit PC play gesture may acquire the mouse. Never request
// from a preload, a timer, an unlock callback or a tab focus event.
export function combatLook(surface, allowed, lost, listen, notify) {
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
