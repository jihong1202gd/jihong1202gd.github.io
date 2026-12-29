import { WebGLRenderer } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { renderPool } from '/docs/ako/runtime/render-passes.bee3381eed89ef56.js';

function createRenderer({ canvas }) {
  return new WebGLRenderer(canvas ? { canvas, antialias: true } : { antialias: true });
}

// Some inline WebGL surfaces stop presenting after a resize. Keep the
// resizable drawing buffer separate from the visible canvas on that path.
export function createDisplayBridge(screen) {
  if (typeof OffscreenCanvas === 'function' || !screen?.ownerDocument) return null;
  const display = screen.getContext('2d');
  if (!display) return null;
  const surface = screen.ownerDocument.createElement('canvas');
  surface.width = screen.width;
  surface.height = screen.height;

  function notifyLoss(event) {
    const forwarded = new Event('webglcontextlost', { cancelable: true });
    if (!screen.dispatchEvent(forwarded)) event.preventDefault();
  }
  function notifyRestore() {
    screen.dispatchEvent(new Event('webglcontextrestored'));
  }
  surface.addEventListener('webglcontextlost', notifyLoss);
  surface.addEventListener('webglcontextrestored', notifyRestore);

  return {
    surface,
    screen,
    present() {
      if (!surface.width || !surface.height) return;
      if (screen.width !== surface.width) screen.width = surface.width;
      if (screen.height !== surface.height) screen.height = surface.height;
      display.globalCompositeOperation = 'copy';
      display.drawImage(surface, 0, 0);
    },
    dispose() {
      surface.removeEventListener('webglcontextlost', notifyLoss);
      surface.removeEventListener('webglcontextrestored', notifyRestore);
    },
  };
}

export class RendererProvider {
  #displays = new WeakMap();

  outputFor(renderer) {
    return this.#displays.get(renderer)?.screen ?? renderer.domElement;
  }

  constructor({ create = createRenderer, pool = renderPool } = {}) {
    this.create = create;
    this.pool = pool;
  }
  retire(renderer, owner = true) {
    this.#displays.get(renderer)?.dispose();
    this.#displays.delete(renderer);
    try {
      renderer.dispatchEvent?.({ type: 'ako-retire' });
      renderer.userData?.onAkoRetire?.();
    } finally {
      try {
        renderer.dispose();
      } finally {
        // Never invalidate a newer renderer bound to the same canvas.
        if (owner && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
      }
    }
  }
  acquire({ canvas, profile, recycled, park }) {
    const display = recycled
      ? this.#displays.get(recycled)
      : this.create === createRenderer
        ? createDisplayBridge(canvas)
        : null;
    const surface = display?.surface ?? canvas;
    const renderer = recycled ?? this.create({ canvas: surface, profile });
    if (!renderer?.domElement || (surface && renderer.domElement !== surface)) {
      display?.dispose();
      renderer?.dispose?.();
      throw TypeError('Renderer must use the requested canvas');
    }
    if (display) this.#displays.set(renderer, display);
    const output = this.outputFor(renderer);
    const ticket = this.pool.acquire(output);
    let isReleased = false;
    return {
      renderer,
      output,
      present: display?.present,
      generation: ticket.generation,
      current: () => !isReleased && ticket.current(),
      release: (reusable = true) => {
        if (isReleased) return;
        isReleased = true;
        const owner = ticket.current();
        ticket.release();
        let isParked = false;
        try {
          isParked = owner && reusable && park?.(renderer);
        } finally {
          if (!isParked) this.retire(renderer, owner);
        }
      },
    };
  }
}

export const renderers = new RendererProvider();
