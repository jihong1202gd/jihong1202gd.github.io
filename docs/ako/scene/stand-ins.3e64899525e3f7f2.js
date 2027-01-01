// The storyboard always has a plain shape for a prop, a line or a burst. An
// effect that paints the real thing asks here for the plain one to step back.
// Effects know these names and nothing else about the scene.
const ofView = ['weapon', 'heart', 'orb', 'prop', 'boulder', 'drill', 'drillAura', 'beam', 'halo', 'aura', 'bombFragments', 'whip'];
const ofAttack = ['stone', 'sphere', 'flash', 'glimmer', 'drillRibbon'];

export class StandIns {
  #view;
  #mute;
  // mute keeps an object in the scene for the top view and hides its picture.
  constructor(view, mute) {
    this.#view = view;
    this.#mute = mute;
  }
  #find(name) {
    if (ofView.includes(name)) return this.#view[name];
    if (ofAttack.includes(name)) return this.#view.attackEffects[name];
    throw Error('Unknown stand-in ' + name);
  }
  shows(name) {
    return this.#find(name).visible;
  }
  replace(...names) {
    for (const name of names) this.#mute(this.#find(name));
  }
  // Gone for the top view as well.
  hide(name) {
    this.#find(name).visible = false;
  }
  positionOf(name, target) {
    return this.#find(name).getWorldPosition(target);
  }
  rotationOf(name, target) {
    return this.#find(name).getWorldQuaternion(target);
  }
  heightOf(name) {
    return this.#find(name).scale.y;
  }
  place(name, point) {
    this.#find(name).position.copy(point);
  }

  replaceLines(from = 0, to = Infinity, { hidden = true } = {}) {
    for (const line of this.#view.attackEffects.paths.slice(from, to))
      if (hidden || line.visible) this.#mute(line);
  }
  hideLine(i) {
    this.#view.attackEffects.paths[i].visible = false;
  }
  drawLine(i, points, opacity, color) {
    this.#view.attackEffects.path(i, points, opacity, color, points);
  }
  // A line that only the top view shows.
  traceLine(i, points, opacity, color) {
    this.drawLine(i, points, opacity, color);
    this.#mute(this.#view.attackEffects.paths[i]);
  }

  get bursts() {
    return Object.keys(this.#view.attackEffects.impactNodes);
  }
  replaceBurst(kind) {
    const burst = this.#view.attackEffects.impactNodes[kind];
    if (!burst) return;
    this.#mute(burst.strokes);
    this.#mute(burst.ribbons);
    for (const flare of burst.flares) this.#mute(flare);
  }
}
