import { pages } from '/docs/ako/render-events.dbd3e34837dfdbf5.js';
import {
  frameState,
  storyboardState,
  modesFor,
  segmentsFor,
  blinkAttackPreview,
  blinkShotFrame,
} from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { createBlinkChain } from '/docs/ako/blink-chain.0ed8c2b6a7bcbbc8.js';
import { cyclePage, cycleAt, cycleModeFrame, cycleStoryboard } from '/docs/ako/cycles.f343af391150a056.js';
import { bodyFrameFor } from '/docs/ako/body-motion-map.bf8874d164716399.js';
import { impactEvents, impactStyle, heldImpacts } from '/docs/ako/impact-model.3071b1dbfb02cb3b.js';

export function repeatsPitchCuts(p, mode) {
  return p.page === 27 && mode.n === 2;
}

function pageCutAt(state) {
  const { p, mode, f, cut } = state;
  if (p.move === 'blinkSuccess' && mode.follow && cut >= 4) return 2;
  return repeatsPitchCuts(p, mode) && f >= p.attacks[0].cancel ? cut + 2 : cut;
}

function cutListFor(p, mode) {
  const cuts = p.sections;
  if (p.move === 'blinkSuccess') {
    return mode.follow
      ? [...cuts.slice(0, 2), cuts[mode.follow === 'melee' ? 4 : 5]]
      : cuts.slice(0, 4);
  }
  return repeatsPitchCuts(p, mode) ? [...cuts.slice(0, 2), ...cuts] : cuts;
}

function framesForCuts(p, mode) {
  const starts = new Map();
  for (let f = 0; f <= mode.end; f++) {
    const cut = pageCutAt({ p, mode, f, cut: storyboardState(p, mode, f).cut });
    if (!starts.has(cut)) starts.set(cut, f);
  }
  return starts;
}

export function eventsFor(p, mode) {
  return (
    mode?.events ??
    p.events.filter(
      (e) => mode?.n !== 1 || p.attacks.length !== 2 || e.frame <= p.attacks[0].cancel
    )
  );
}
function blinkContactPreview(p, mode) {
  if (mode.follow !== 'ranged') return null;
  for (let f = blinkShotFrame; f <= mode.end; f++) {
    if (frameState(p, mode, f).counter?.hit) return f;
  }
  return null;
}
function blinkSpecKind({ p, mode, f, counter }, eventKind) {
  if (counter.part === 'rupture') return 'hit';
  if (!mode.follow) return f >= mode.cuts[2] ? 'blink-follow' : 'frame';
  if (f >= mode.end || (eventKind === 'cancel' && f > p.attacks[0].cancel)) return 'frame';
  return counter.part === mode.follow ? 'blink-follow' : 'frame';
}

export function blinkChainPhase(state) {
  if (state.p.move === 'blinkSuccess') return 'success';
  if (state.p.move === 'blinkExpiry') return 'expiry';
  if (state.blink?.success) return 'success';
  if (state.f >= state.p.end) return 'expiry';
  if (state.f < 10) return 'activation';
  if (state.f < 30) return 'mist';
  return 'waiting';
}

// Map document identifiers once, outside the session and the presentation layer.
const ids = new Map([
  [8, 'rotation'],
  [14, 'wait'],
  [15, 'counter'],
  [16, 'expiry'],
  [18, 'intro'],
  [19, 'resonance'],
  [20, 'stance'],
  [21, 'melee.1'],
  [22, 'melee.2'],
  [23, 'melee.3'],
  [24, 'melee.4'],
  [25, 'melee.5'],
  [26, 'ranged.12'],
  [27, 'ranged.34'],
  [28, 'ranged.5'],
  [29, 'liberation'],
  [30, 'enhanced.12'],
  [31, 'enhanced.34'],
  [32, 'enhanced.5'],
  [33, 'outro'],
]);
const frozen = Object.freeze;
const checked = (value, message) => {
  if (!value) throw new RangeError(message);
};
function lock(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const part of Object.values(value)) lock(part);
  return frozen(value);
}
export class ActionCatalog {
  #entries = new Map();
  #actions = new Map();
  #ids = new Set();
  constructor(definitions = pages, version = 'ako-oop-1') {
    this.version = version;
    for (const data of Object.values(definitions)) this.register(data, ids.get(data.page));
  }
  register(data, id) {
    checked(
      id && !this.#ids.has(id) && !this.#entries.has(data.page),
      'Duplicate or absent action ID ' + data.page
    );
    checked(data.sections?.length && data.cuts?.length, 'Missing storyboard ' + id);
    this.#entries.set(data.page, lock({ ...data, actionId: id }));
    this.#ids.add(id);
  }
  scene(page, { stance = 'melee', path = 'toward' } = {}) {
    const base = this.#entries.get(page);
    checked(page === 8 || base, 'Unknown scene ' + page);
    const sceneId = base?.actionId ?? ids.get(page);
    const key = [this.version, sceneId, page === 8 ? stance : '', page === 14 ? path : ''].join(
      '/'
    );
    if (!this.#actions.has(key)) {
      const p =
        page === 8
          ? cyclePage(stance)
          : page === 14
            ? { ...base, blinkPreview: blinkAttackPreview(path) }
            : base;
      const modes = modesFor(p),
        seen = new Set();
      for (const mode of modes) {
        checked(
          mode.id && !seen.has(mode.id) && Number.isInteger(mode.end) && mode.end > 0,
          'Invalid mode ' + key
        );
        seen.add(mode.id);
        checked(
          !mode.follow || ['melee', 'ranged'].includes(mode.follow),
          'Unknown followup ' + mode.id
        );
        checked(
          eventsFor(p, mode).every(
            (e) => Number.isFinite(e.frame) && e.frame >= 0 && e.frame <= mode.end
          ),
          'Out of range marker ' + key + '/' + mode.id
        );
        for (const segment of mode.list ?? [])
          checked(
            this.#entries.has(segment.page) && segment.duration <= segment.mode.end,
            'Invalid sequence ' + segment.page
          );
      }
      this.#actions.set(
        key,
        lock({ p, modes, sceneId, key, stance, path, contentVersion: this.version })
      );
    }
    return this.#actions.get(key);
  }
  actionId(p) {
    return p.actionId ?? ids.get(p.page);
  }
}
export const catalog = new ActionCatalog();

function indexStoryboard(p, mode, modes) {
  if (p.move === 'cycle') {
    const cycleClips = cycleStoryboard(mode);
    return { cycleClips, cutTargets: cycleClips.map(({ frame }) => ({ mode: mode.id, frame })) };
  }
  const pageCuts = cutListFor(p, mode);
  const starts = framesForCuts(p, mode),
    fallback = new Map();
  if (mode.branch !== undefined) {
    for (const branch of modes.filter(
      (m) => m !== mode && (m.swap !== undefined) === (mode.swap !== undefined)
    )) {
      for (const [i, frame] of framesForCuts(p, branch))
        if (!fallback.has(i)) fallback.set(i, { mode: branch.id, frame });
    }
  }
  const cutTargets = pageCuts.map((_, i) =>
    starts.has(i) ? { mode: mode.id, frame: starts.get(i) } : fallback.get(i)
  );
  return { pageCuts, cutTargets };
}

// The reader and the sampler have no DOM or graphics dependency. A route
// captures pre-roll, direction and branch at the time it is selected.
export class FrameSource {
  #index = new WeakMap();
  constructor(actions = catalog, motion = bodyFrameFor) {
    this.actions = actions;
    this.motion = motion;
  }
  route(scene, id, lead = 0) {
    const { p, modes } = scene,
      mode = modes.find((m) => m.id === id);
    checked(mode, 'Unknown mode ' + id);
    const branch = mode.branch ?? (p.page === 15 ? lead : 0);
    const blinkChain = createBlinkChain(p, mode, branch);
    const first = blinkChain ? -blinkChain.prefix : 0;
    const read = blinkChain
      ? blinkChain.read
      : p.move === 'cycle'
        ? (f) => cycleAt(mode, f)
        : (f) => frameState(p, mode, f);
    if (!this.#index.has(mode)) {
      this.#index.set(
        mode,
        lock({
          ...indexStoryboard(p, mode, modes),
          events: eventsFor(p, mode),
          segments: segmentsFor(p, mode),
          blinkContact: blinkContactPreview(p, mode),
        })
      );
    }
    const key = scene.key + '/' + mode.id + '/' + branch;
    const route = frozen({
      ...scene,
      ...this.#index.get(mode),
      key,
      modeId: id,
      mode,
      branch,
      blinkChain,
      first,
      last: mode.end,
      read,
    });
    checked(this.motion(read(0)) && this.motion(read(mode.end)), 'Missing motion ' + key);
    return route;
  }
  range({ first, last }) {
    return { first, last };
  }
  compareMode(from, to, f) {
    return cycleModeFrame(from.mode, to.mode, f);
  }
  sample(route, cursor, selected = null) {
    const f = Math.floor(cursor + 1e-6);
    const state = route.read(f),
      { p, mode } = route;
    const key = this.motion(state);
    const step = mode.list?.findLastIndex((s) => s.start <= f) ?? 0;
    const actionId = this.actions.actionId(state.p);
    const instanceId = [route.key, actionId, step].join('/');
    const time = frozen({
      cursorF: f,
      cycleF: state.cycleFrame,
      actionF: state.f,
      phaseF: state.phaseFrame,
      clip: key?.clip,
      sourceF: key?.frame,
      alpha: Math.max(0, cursor - f),
    });
    const cut = state.prelude
      ? -1
      : route.cycleClips
        ? route.cycleClips.findLastIndex((clip) => clip.frame <= f)
        : pageCutAt(state);
    const attackIndex = mode.n > 1 && f >= p.attacks[0].cancel ? 1 : 0;
    const markers = route.events.filter((e) => e.frame === f);
    const eventKind =
      selected ?? ['cancel', 'hit', 'swap'].find((kind) => markers.some((e) => e.kind === kind));
    const hitActive = state.counter ? state.counter.hit : state.form?.active;
    const active = state.prelude
      ? ''
      : p.move === 'blinkSuccess'
        ? blinkSpecKind(state, eventKind)
        : (eventKind ??
          (hitActive
            ? 'hit'
            : f >= p.attacks[attackIndex]?.cancel
              ? 'cancel'
              : state.swapped
                ? 'swap'
                : 'frame'));
    const pilotId = state.pilot ?? (state.swapped ? 'sanhua' : 'ako');
    const gained =
      (actionId === 'intro' && state.f >= 25 && state.hits.size > 0) ||
      (actionId === 'resonance' &&
        (state.contact.current.size > 0 || state.contact.past.size > 0)) ||
      (actionId === 'enhanced.5' && state.f >= 56 && state.hits.size > 0);
    const resources = frozen({
      akoForte: state.akoForte,
      display: state.swapped ? 0 : (state.akoForte ?? Number(gained)),
    });
    return frozen({
      actionId,
      instanceId,
      time,
      pilotId,
      cut,
      attackIndex,
      active,
      resources,
      actors: frozen([state.actor, ...state.enemies]),
      activeShapes: frozen(hitActive ? [state.counter ?? state.form] : []),
      contacts: frozen([...(state.contact?.current ?? state.hits)]),
      outcomes: frozen([...markers]),
      state: frozen(state),
      route,
    });
  }
}

// Impact history is bounded by effect lifetimes, never by how many times the
// browser has redrawn the frame. Route identity also invalidates held effects.
const history = Math.max(...Object.values(impactStyle).map((s) => s.duration ?? 0)) - 1;
export class ImpactHistory {
  #route;
  #cache = new Map();
  collect({ route, state, time: { cursorF: f } }) {
    if (this.#route !== route) {
      this.#route = route;
      this.#cache.clear();
    }
    const start = Math.max(route.first, f - history);
    for (const k of this.#cache.keys()) if (k < start || k > f) this.#cache.delete(k);
    const visible = heldImpacts(state);
    for (let tick = start; tick <= f; tick++) {
      if (!this.#cache.has(tick)) {
        const sample = tick === f ? state : route.read(tick);
        this.#cache.set(
          tick,
          impactEvents(sample).map((e) => ({ ...e, sourcePage: sample.p.page }))
        );
      }
      for (const event of this.#cache.get(tick)) {
        const age = (f - tick) / impactStyle[event.kind].duration;
        if (age < 1) visible.push({ ...event, tick, age });
      }
    }
    return visible;
  }
}
