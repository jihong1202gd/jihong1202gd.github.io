// Canvas and WebGLRenderer are inseparable. Only ordinary sheets participate;
// idle and interactive panels keep their own canvases and event handlers.
function applyShell(shell, canvas) {
  // The drawing buffer belongs to the renderer. Assigning width/height here
  // would reset it before the new view chooses its own viewport.
  const mutable = (name) => name !== 'width' && name !== 'height';
  for (const name of canvas.getAttributeNames()) if (mutable(name)) canvas.removeAttribute(name);
  for (const name of shell.getAttributeNames())
    if (mutable(name)) canvas.setAttribute(name, shell.getAttribute(name));
}

export class CanvasPool {
  #idle = [];
  #closed = false;
  #created = 0;
  #reused = 0;
  #returned = 0;
  #discarded = 0;
  constructor(limit = 2) {
    if (!Number.isInteger(limit) || limit < 0) throw RangeError('Invalid canvas pool bound');
    this.limit = limit;
  }
  stats() {
    return {
      created: this.#created,
      reused: this.#reused,
      returned: this.#returned,
      discarded: this.#discarded,
      idle: this.#idle.length,
      closed: this.#closed,
    };
  }
  #discard(slot) {
    this.#discarded++;
    slot.provider.retire(slot.renderer);
  }
  #put(renderer, provider) {
    if (this.#closed || this.#idle.length >= this.limit || renderer.getContext().isContextLost()) {
      this.#discarded++;
      return false;
    }
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.renderLists.dispose();
    // Uniforms, light maps and render targets belong to the retiring view.
    // Reset draw state, while keeping the shared buffer and texture stores.
    renderer.resetState();
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = true;
    renderer.setClearColor(0, 0);
    renderer.clear();
    this.#idle.push({ renderer, provider });
    this.#returned++;
    return true;
  }
  checkout(shell, provider) {
    if (this.#closed) throw Error('Document renderer pool is closed');
    let renderer;
    while (this.#idle.length) {
      const slot = this.#idle.pop();
      if (slot.provider === provider && !slot.renderer.getContext().isContextLost()) {
        renderer = slot.renderer;
        break;
      }
      this.#discard(slot);
    }
    const canvas = renderer ? (provider.outputFor?.(renderer) ?? renderer.domElement) : shell;
    const lease = provider.acquire({
      canvas,
      profile: 'storyboard',
      recycled: renderer,
      park: (r) => this.#put(r, provider),
    });
    if (renderer) this.#reused++;
    else this.#created++;
    try {
      if (renderer) {
        applyShell(shell, canvas);
        shell.replaceWith(canvas);
      }
      return lease;
    } catch (error) {
      lease.release(false);
      throw error;
    }
  }
  close() {
    this.#closed = true;
    while (this.#idle.length) this.#discard(this.#idle.pop());
  }
}
export const canvasPool = new CanvasPool();
