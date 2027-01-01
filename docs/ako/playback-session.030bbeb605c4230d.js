import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
// A single owner of the route, cursor and clock. Neither a seek nor a mode
// switch advances the old route. Time is supplied by the document adapter.
export class PlaybackSession {
  #source;
  #scene;
  #route;
  #frame = 0;
  #hold = 0;
  #running = false;
  #event = null;
  #last;
  #speed = 1;
  #loop = true;
  #pendingTime = 0;
  constructor(source) {
    this.#source = source;
  }
  get route() {
    return this.#route;
  }
  get frame() {
    return this.#frame;
  }
  get running() {
    return this.#running;
  }
  get speed() {
    return this.#speed;
  }
  get loop() {
    return this.#loop;
  }
  get event() {
    return this.#event;
  }
  get p() {
    return this.route.p;
  }
  get modes() {
    return this.route.modes;
  }
  get mode() {
    return this.route.mode;
  }
  get blinkChain() {
    return this.route.blinkChain;
  }
  get first() {
    return this.route.first;
  }
  get tick() {
    return Math.floor(this.frame + 1e-6);
  }
  selectMode(scene, id, { lead = 0, frame, preview = false, match } = {}) {
    const route = this.#source.route(scene, id, lead);
    const { mode, p } = route;
    const showSwap = preview && mode.swap !== undefined && !traitsOf(p.actionId).waitsForBlow;
    const start = match
      ? this.#source.compareMode(match.route, route, match.frame)
      : (frame ?? (showSwap ? Math.max(0, mode.swap - 6) : route.first));
    this.#scene = scene;
    this.#route = route;
    this.seek(start);
    if (match?.running && this.frame < route.last) this.play();
  }
  selectCut(index) {
    const target = this.route.cutTargets[index];
    if (!target) return false;
    if (target.mode !== this.mode.id)
      this.selectMode(this.#scene, target.mode, { lead: this.route.branch, frame: target.frame });
    else this.seek(target.frame);
    return true;
  }
  preferences({ speed, loop }) {
    this.#speed = speed ?? 1;
    this.#loop = loop;
  }
  seek(value, event = null) {
    const n = Number(value);
    if (!Number.isFinite(n)) return;
    this.pause();
    this.#event = event;
    this.#hold = 0;
    this.#frame = Math.max(this.first, Math.min(this.route.last, n));
  }
  play(startTime) {
    if (this.frame >= this.route.last) this.seek(this.first);
    this.#event = null;
    // Use the caller's clock origin for explicit play. Resuming a route
    // without a timestamp keeps its first animation tick as the origin.
    this.#last = startTime;
    this.#running = true;
  }
  pause() {
    this.#running = false;
    this.#last = undefined;
    this.#pendingTime = 0;
  }
  advance(now, displayedFrame = this.tick) {
    if (!this.running) return;
    const dt = this.#last === undefined ? 0 : Math.max(0, Math.min(0.1, (now - this.#last) / 1000));
    this.#last = Math.max(this.#last ?? now, now);
    if (this.frame < this.route.last) {
      const remaining = this.route.last - this.frame;
      this.#pendingTime = Math.min(remaining, this.#pendingTime + dt * 60 * this.speed);
      // A seek supersedes pending draws. Playback waits for the previous
      // integer frame to be displayed before it requests its successor.
      if (displayedFrame !== this.tick) return;
      const limit = Math.min(remaining, this.tick + 1 - this.frame);
      const elapsedFrames = Math.min(limit, this.#pendingTime);
      this.#frame += elapsedFrames;
      this.#pendingTime -= elapsedFrames;
      return;
    }
    if (displayedFrame !== this.tick) return;
    if (!this.loop) this.pause();
    else if ((this.#hold += dt) >= 0.65) {
      this.#frame = this.first;
      this.#pendingTime = 0;
      this.#hold = 0;
    }
  }
  get pendingFrames() {
    return this.#pendingTime;
  }
  sample() {
    return this.#source.sample(this.route, this.frame, this.event);
  }
}
