// CSS sizes, camera coordinates and the simulation clock stay independent
// of the number of pixels used to draw a frame.
const mobile = Object.freeze({ width: 1280, height: 720 });
const desktopCombat = Object.freeze({ width: 1280, height: 780 });
const desktopSolo = Object.freeze({ width: 1920, height: 1200 });
const desktopIdle = Object.freeze({ width: 1440, height: 900 });

function detectMobile(device) {
  return Boolean(
    device?.userAgentData?.mobile ||
    /\b(?:Android|iPhone|iPod|iPad)\b/i.test(device?.userAgent ?? '') ||
    (device?.maxTouchPoints > 1 && /Macintosh/i.test(device?.userAgent ?? ''))
  );
}

function scaleFor(width, height, ratio, bounds) {
  return bounds ? Math.min(ratio, bounds.width / width, bounds.height / height) : ratio;
}

export class RenderSizing {
  #mobile;

  constructor(handheld = detectMobile(globalThis.navigator)) {
    this.#mobile = handheld;
  }

  get mobile() {
    return this.#mobile;
  }

  // iPad desktop-mode workers do not always expose touch capabilities.
  useClient(handheld) {
    if (typeof handheld === 'boolean') this.#mobile = handheld;
  }

  scale(width, height, ratio = 1, desktop = null) {
    return scaleFor(width, height, ratio, this.#mobile ? mobile : desktop);
  }

  fit(width, height, ratio = 1, desktop = null) {
    const factor = this.scale(width, height, ratio, desktop);
    return {
      w: Math.max(1, Math.round(width * factor)),
      h: Math.max(1, Math.round(height * factor)),
    };
  }

  combat(width, height) {
    return this.fit(width, height, devicePixelRatio, desktopCombat);
  }

  // Keep the UI coordinate system at its previous density on inline views.
  combatLabels(width, height) {
    const scale = scaleFor(width, height, devicePixelRatio, desktopCombat);
    return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
  }

  solo(width, height) {
    return this.fit(width, height, devicePixelRatio, desktopSolo);
  }

  soloLabels(width, height) {
    const scale = scaleFor(width, height, devicePixelRatio, desktopSolo);
    return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
  }

  idle(width, height) {
    return this.fit(width, height, Math.min(2, Math.max(1.25, devicePixelRatio || 1)), desktopIdle);
  }

  diagram() {
    return this.fit(840, 360, 2);
  }
}

export const renderSizing = new RenderSizing();
