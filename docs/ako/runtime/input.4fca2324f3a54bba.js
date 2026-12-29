// One capture owner per document. Native dialog and focused controls receive
// their own key events unless an expanded exercise explicitly consumes them.
const overlaySelector = 'dialog[open],[aria-modal="true"]:not([hidden]),.marker-popup-overlay.show';
const field =
  'input,select,button,textarea,a[href],[contenteditable="true"],[role=slider],[role=tab]';

export class OverlayStack {
  constructor(doc) {
    this.doc = doc;
    this.items = [];
    this.origins = new WeakMap();
    this.controller = new AbortController();
    const options = { capture: true, signal: this.controller.signal };
    doc.addEventListener(
      'beforetoggle',
      (e) => {
        if (e.newState === 'open' && e.target.localName === 'dialog')
          this.enter(e.target, doc.activeElement);
      },
      options
    );
    doc.addEventListener('close', (e) => this.leave(e.target), options);
    doc.addEventListener(
      'focusin',
      (e) => {
        const target = e.target.closest?.(overlaySelector);
        if (target && !this.items.includes(target)) this.enter(target, e.relatedTarget);
      },
      options
    );
  }
  enter(el, from) {
    this.items = this.items.filter((item) => item !== el);
    this.items.push(el);
    if (from && !el.contains(from)) this.origins.set(el, from);
  }
  leave(el) {
    const last = this.items.at(-1) === el;
    this.items = this.items.filter((item) => item !== el);
    const origin = this.origins.get(el);
    this.origins.delete(el);
    if (last && origin?.isConnected && [this.doc.body, null].includes(this.doc.activeElement))
      origin.focus({ preventScroll: true });
  }
  top() {
    return (
      this.items.findLast((item) => item.isConnected && item.matches(overlaySelector)) ||
      [...this.doc.querySelectorAll(overlaySelector)].at(-1)
    );
  }
  dispose() {
    this.controller.abort();
    this.items.length = 0;
  }
}

export class InputRouter {
  constructor() {
    this.handlers = new Map();
  }
  mount(doc, overlays) {
    if (this.controller) return;
    this.controller = new AbortController();
    doc.addEventListener('keydown', (e) => this.route(e, overlays.top()), {
      capture: true,
      signal: this.controller.signal,
    });
  }
  bind(role, handle) {
    if (this.handlers.has(role)) throw new Error('Duplicate input role ' + role);
    this.handlers.set(role, handle);
    return () => {
      if (this.handlers.get(role) === handle) this.handlers.delete(role);
    };
  }
  route(e, modal) {
    if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const consume = (role) => this.handlers.get(role)?.(e) === true || e.defaultPrevented;
    if (modal && !modal.matches('.blink-pc-dialog,.blink-touch-dialog')) {
      if (e.key === 'Escape' && modal.matches('.marker-popup-overlay.show')) consume('marker');
      return;
    }
    if (e.key === 'Escape' && (consume('camera') || consume('pin'))) return;
    if (e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    if (consume('practice') || modal || e.target.closest?.(field)) return;
    if (e.code === 'Space' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') consume('playback');
  }
  dispose() {
    this.controller?.abort();
    this.controller = null;
    this.handlers.clear();
  }
}

export const input = new InputRouter();
