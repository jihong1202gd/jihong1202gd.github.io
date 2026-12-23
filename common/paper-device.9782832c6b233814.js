// Use the device screen in CSS pixels. Browser chrome, zoom, split windows and
// the desktop reader's iframe must not independently switch the document mode.
(() => {
  const pointer = matchMedia('(pointer: coarse)');
  const device = new EventTarget();
  function isPhone() {
    const shortEdge = Math.min(screen.width, screen.height);
    return pointer.matches && shortEdge > 0 && shortEdge <= 600;
  }
  let previous = isPhone();
  Object.defineProperty(device, 'matches', {get: isPhone});
  function sync() {
    const next = isPhone();
    if (next === previous) return;
    previous = next;
    device.dispatchEvent(new Event('change'));
  }
  pointer.addEventListener('change', sync);
  window.addEventListener('resize', sync);
  window.addEventListener('pageshow', sync);
  window.paperDevice = device;

  // Safari scales innerWidth and innerHeight with the pinch. Layout and page
  // selection use these unscaled sizes instead. A page wider than the screen can
  // also make the browser zoom out by itself, so only magnifying counts as zoomed.
  const scale = () => window.visualViewport?.scale || 1;
  const scaled = () => Math.abs(scale() - 1) > 0.01;
  window.paperView = {
    get zoomed() { return scale() > 1.01; },
    get width() { return scaled() ? visualViewport.width * scale() : innerWidth; },
    get height() { return scaled() ? visualViewport.height * scale() : innerHeight; },
    // Middle of what the reader sees, in client coordinates.
    get center() {
      if (!scaled()) return {x: innerWidth / 2, y: innerHeight / 2};
      const {offsetLeft, offsetTop, width, height} = visualViewport;
      return {x: offsetLeft + width / 2, y: offsetTop + height / 2};
    },
  };
})();
