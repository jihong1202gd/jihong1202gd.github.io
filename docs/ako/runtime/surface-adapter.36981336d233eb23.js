// Rendering advances the sheet through this receipt. The current backend
// controls its own canvas and may accept either synchronous or worker frames.
export class SurfaceAdapter {
  constructor(backend) {
    this.use(backend);
  }
  use(backend) {
    this.backend = backend;
    backend.onState = (state) => this.onState?.(state);
    backend.preview = this.preview;
    return backend;
  }
  set preview(value) {
    this._preview = value;
    this.backend.preview = value;
  }
  get preview() {
    return this._preview;
  }
  get available() {
    return this.backend.available;
  }
  get preparing() {
    return this.backend.preparing;
  }
  get state() {
    return this.backend.state;
  }
  get scope() {
    return this.backend.scope;
  }
  get view() {
    return this.backend.view;
  }
  get asynchronous() {
    return typeof this.backend.submit === 'function';
  }
  get receipt() {
    return this.backend.receipt ?? null;
  }
  select(scope) {
    return this.backend.select(scope);
  }
  release() {
    return this.backend.release();
  }
  resize(w, h) {
    return this.backend.resize(w, h);
  }
  invalidate(error) {
    return this.backend.invalidate(error);
  }
  resetActors() {
    return this.backend.resetActors();
  }
  motionTrace(...args) {
    return this.backend.motionTrace(...args);
  }
  diagramPose(...args) {
    return this.backend.diagramPose?.(...args);
  }
  diagramTrails() {
    return this.backend.diagramTrails?.();
  }
  paint(...args) {
    return this.backend.paint?.(...args);
  }
  submit(...args) {
    return this.backend.submit?.(...args);
  }
}
