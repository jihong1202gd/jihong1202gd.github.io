import { actionOf, traitsOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import {finished} from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import {mirrorTarget} from '/docs/ako/runtime/mirror-target.bd983d51f52a84c4.js';
// src/ako/gpu/surface.mjs
import { BattleLight } from "/docs/ako/scene-light.93b96fec0a226d6c.js";
import * as T3 from "/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js";

// src/ako/gpu/samples.mjs
import { FrameSource, ImpactHistory } from "/docs/ako/frame-source.c5e8ac0fea39b53e.js";
import { toSceneImpacts } from "/docs/ako/attack-effects.87ac5b2bc14a6972.js";
var cues = {
  wait: [0, 5, 18, 40, 65],
  counter: [0, 13, 18, 30, 52, 54, 65],
  expiry: [12, 16, 40],
  intro: [4, 5, 6, 7, 8, 26, 30, 36],
  resonance: [0, 3, 25, 26, 27, 30, 42],
  stance: [10, 19, 30],
  'melee.1': [9, 16, 20, 26, 48],
  'melee.2': [9, 21, 27],
  'melee.3': [15, 16, 17, 26, 27, 28],
  'melee.4': [5, 21, 27],
  'melee.5': [16, 29, 52, 56],
  'ranged.12': [0, 6, 20, 28, 30, 38],
  'ranged.34': [0, 6, 40, 43, 46, 52, 53, 101],
  'ranged.5': [0, 30, 66, 71],
  liberation: [8, 12, 18, 47, 88, 110],
  'enhanced.12': [5, 17, 29, 38, 69, 74],
  'enhanced.34': [8, 15, 24, 30, 72],
  'enhanced.5': [10, 18, 19, 24, 33, 57],
  outro: [18, 45, 54, 75]
};
function* samples(scope) {
  const route = scope?.route;
  if (!route) throw new Error("A selected playback route is required for warm-up");
  const source = new FrameSource(), history = new ImpactHistory();
  const times = /* @__PURE__ */ new Set([route.first, 0, route.last]);
  const list = actionOf(scope.page) === 'rotation' ? route.mode.list : [{ page: scope.page, start: 0, duration: route.last }];
  for (const step of list) {
    const action = route.read(step.start).p;
    const include = (offset) => {
      if (Number.isInteger(offset) && offset >= 0 && offset < step.duration && step.start + offset <= route.last)
        times.add(step.start + offset);
    };
    if (traitsOf(actionOf(action.page)).warmsThirdCut) include(action.cuts[2]);
    if (actionOf(step.page) === 'ranged.12' && step.start + step.duration === route.last) {
      for (const left of [41, 40, 39, 26, 25, 24]) include(step.duration - left);
    }
    if (actionOf(step.page) === 'ranged.34' && step.start + step.duration === route.last) {
      for (const left of [24, 23, 22, 20]) include(step.duration - left);
    }
    if (traitsOf(actionOf(action.page)).warmsAfterCancel) include(action.attacks[0].cancel + 1);
    for (const offset of cues[actionOf(step.page)] ?? []) {
      if (offset <= step.duration && step.start + offset <= route.last) times.add(step.start + offset);
    }
  }
  if (route.first < 0) for (const local of [6, 28, 29, 30, 31]) times.add(Math.min(-1, route.first + local));
  if (route.mode.follow) times.add(Math.min(route.last, route.p.attacks[0].cancel + 1));
  if (Number.isInteger(route.mode.swap)) times.add(Math.min(route.last, route.mode.swap + 1));
  for (const tick of [...times].sort((a, b) => a - b)) {
    const packet = source.sample(route, tick);
    const contacts = history.collect(packet);
    const state = packet.state;
    const read = state.prelude ? (local) => route.read(tick - state.f + local) : route.read;
    yield { packet, contacts, state, read, impacts: toSceneImpacts(contacts) };
  }
}

// src/ako/gpu/materials.mjs
import * as T from "/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js";
var residents = /* @__PURE__ */ new WeakMap();
function reserveBody(view, compile) {
  const { renderer, akoRig } = view;
  if (residents.has(renderer)) return;
  const pins = [];
  const shell = new T.Group();
  akoRig.model.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const original = mesh.material;
    const copy = original.clone();
    copy.onBeforeCompile = original.onBeforeCompile;
    const key = original.customProgramCacheKey();
    copy.customProgramCacheKey = () => key;
    pins.push(copy);
    shell.add(new T.SkinnedMesh(mesh.geometry, copy));
  });
  try {
    compile(shell);
    for (const m of pins) {
      m.transparent = true;
      m.needsUpdate = true;
    }
    compile(shell);
  } catch (error) {
    for (const material of pins) material.dispose();
    throw error;
  }
  residents.set(renderer, pins);
  renderer.userData ??= {};
  renderer.userData.onAkoRetire = () => {
    residents.delete(renderer);
    for (const m of pins) m.dispose();
    pins.length = 0;
  };
}

// src/ako/gpu/yield.mjs
// A worker takes turns on the shared stage. The document thread, used when
// workers cannot draw, has no stage and gives up sooner so it can retry.
var inWorker = typeof document === "undefined";
var patience = inWorker ? { fence: 6e4, link: 6e4 } : { fence: 8e3, link: 2e4 };
var pause = () => new Promise((resolve) => setTimeout(resolve, 1));

// src/ako/gpu/fence.mjs
async function settle(renderer, current, confirm = false) {
  const gl = renderer.getContext();
  if (!current()) return;
  if (typeof document === "undefined" && !confirm) {
    gl.flush();
    return;
  }
  if (!gl.fenceSync) return;
  await finished(gl, { live: current, rest: pause, limit: patience.fence });
}

// src/ako/gpu/links.mjs
async function waitForLinks(renderer, current, staged) {
  const gl = renderer.getContext();
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (!parallel) return;
  gl.flush();
  const end = performance.now() + patience.link;
  while (current() && performance.now() < end) {
    const busy = renderer.info.programs.some((p) => p.program && (staged ? !p.isReady() : gl.isProgram(p.program) && !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)));
    if (!busy) return;
    await pause();
  }
  if (current()) throw Error("Shader preparation timed out");
}

// src/ako/gpu/upload.mjs
async function uploadTextures({ renderer, textures, valid, view, threaded, firstCycle, pause: pause2 }) {
  view.canvas.observe?.("upload-start", { textures: textures.size });
  for (const t of textures) if (t.image) {
    if (!valid()) return;
    renderer.initTexture(t);
    if (firstCycle && !threaded) await pause2();
    if (threaded) {
      renderer.getContext().flush();
      if (t.image.width * t.image.height >= 262144) await view.canvas.turn();
    }
  }
  view.canvas.observe?.("upload-issued");
  return valid();
}

// src/ako/gpu/reflection.mjs
function reflectionPass({ view, T: T4, threaded, firstCycle }) {
  const { scene, camera, renderer } = view;
  const offscreen = mirrorTarget();
  const reflected = /* @__PURE__ */ new Set();
  for (const root of [view.akoRig.root, view.integratedEffects?.group, view.incoming?.root]) {
    let top = root;
    while (top?.parent && top.parent !== scene) top = top.parent;
    if (top?.parent === scene) reflected.add(top);
  }
  function inReflection(node) {
    while (node?.parent && node.parent !== scene) node = node.parent;
    return reflected.has(node);
  }
  const mirror = new T4.Group();
  function compile(group) {
    renderer.compile(group, camera, scene);
    try {
      mirror.children = firstCycle && threaded ? group.children.filter(inReflection) : group.children;
      if (!mirror.children.length) return;
      renderer.setRenderTarget(offscreen);
      renderer.compile(mirror, camera, scene);
    } finally {
      renderer.setRenderTarget(null);
    }
  }
  return { compile, reflected, dispose: () => offscreen.dispose() };
}

// src/ako/gpu/private-diagram.mjs
import { createDiagramPresenter } from "/docs/ako/diagram-presenter.4605de354f67a550.js";
function privateDiagram({ view, threaded, page }) {
  const diagramSize = renderSizing.diagram();
  const scratch = threaded ? new OffscreenCanvas(diagramSize.w, diagramSize.h) : document.createElement("canvas");
  if (threaded) {
    scratch.dataset = {};
    scratch.getContext("2d", { willReadFrequently: true });
  }
  if (!threaded) {
    scratch.width = diagramSize.w;
    scratch.height = diagramSize.h;
  }
  const diagram = createDiagramPresenter({
    canvas: scratch,
    font: threaded ? view.canvas.fontFamily : getComputedStyle(view.canvas).fontFamily,
    trace: (...a) => view.proxy.motionTrace(...a)
  });
  diagram.setPage(page);
  return { diagram, scratch, dispose() {
    scratch.width = scratch.height = 0;
  } };
}

// src/ako/gpu/character.mjs
import { NativeWarmup } from "/docs/ako/runtime/native-warmup.b876af9d6969883b.js";
import * as T2 from "/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js";
async function warmCharacter({ view, batch, compile, valid, seen, renderer, progress }) {
  let passes = 0;
  const bodyWarmup = new NativeWarmup(view, valid, () => {
    if (++passes % 4) return Promise.resolve();
    renderer.getContext().flush();
    return view.canvas.turn();
  });
  const pending = [];
  const asyncLink = !!renderer.getContext().getExtension("KHR_parallel_shader_compile");
  async function warm(step, mats, replay) {
    if (!valid()) return;
    if (replay) view.paint(step.state, step.read, step.impacts, "stage");
    await bodyWarmup.prepareCharacter(mats);
    renderer.getContext().flush();
    if (valid()) progress();
  }
  for (const [action, f] of [['intro', 4], ['outro', 75]]) {
    const step = batch.find(({ state }) => state.p.actionId === action && state.f === f);
    if (!valid()) return;
    if (!step) continue;
    view.paint(step.state, step.read, step.impacts, "stage");
    const body = new T2.Group();
    const mats = /* @__PURE__ */ new Set();
    view.akoRig.model.traverseVisible((node) => {
      if (!node.isMesh) return;
      const materials = [].concat(node.material || []);
      if (action === 'outro' && !materials.some((m) => m.side === T2.DoubleSide)) return;
      body.children.push(node);
      for (const material of materials) {
        if (material.visible) mats.add(material);
        seen.add(material);
      }
    });
    await view.canvas.turn(asyncLink ? "link" : "draw");
    if (!valid()) return;
    compile(body);
    body.children.length = 0;
    await waitForLinks(renderer, valid, true);
    if (!valid()) return;
    view.canvas.observe?.("character-linked", { action });
    if (asyncLink) pending.push({ step, mats });
    else await warm(step, mats, false);
  }
  for (const { step, mats } of pending) await warm(step, mats, true);
}

// src/ako/gpu/collect.mjs
async function collectVariants({ batch, valid, view, diagram, threaded, scratch, firstCycle, scene, seen, textures, warm }) {
  let lastYield = performance.now();
  for (const { state, read, impacts, packet, contacts } of batch) {
    if (performance.now() - lastYield > 6) {
      await (view.canvas.turn?.() ?? pause());
      lastYield = performance.now();
      if (!valid()) return;
    }
    if (!valid()) return;
    view.paint(state, read, impacts, "stage");
    diagram.present(packet, {
      state,
      pose: view.proxy.diagramPose(null, state.p.page),
      trails: view.proxy.diagramTrails(),
      impacts: contacts,
      interpolating: true
    });
    if (!threaded && typeof createImageBitmap === "function")
      await createImageBitmap(scratch, 0, 0, 2, 2).then((bitmap) => bitmap.close(), () => {
      });
    if (!valid()) return;
    const visible = firstCycle || threaded ? scene : view.integratedEffects?.group;
    visible?.traverseVisible((node) => {
      if (!node.isMesh && !node.isSprite && !node.isLine && !node.isPoints) return;
      const mat = node.material;
      if (!mat || seen.has(mat)) return;
      seen.add(mat);
      if (mat.map) textures.add(mat.map);
      warm.children.push(node);
    });
  }
}

// src/ako/gpu/submit.mjs
async function submitVariants({ firstCycle, threaded, view, batch, warm, valid, progress, compile, renderer }) {
  if (firstCycle || threaded) {
    view.canvas.observe?.("samples-ready", { count: batch.length });
    const pending = warm.children.splice(0);
    const span = threaded ? firstCycle ? 4 : 3 : 18;
    for (let i = 0; i < pending.length; i += span) {
      if (!valid()) return;
      if (i % 64 === 0) progress();
      warm.children = pending.slice(i, i + span);
      compile(warm);
      renderer.getContext().flush();
      if (!threaded) await pause();
      else if (firstCycle) {
        if (i % 64 === 60) {
          await view.canvas.turn();
        }
        await view.canvas.turn();
      } else if (view.canvas.startInReader && i % 9 === 0) {
        const gl = renderer.getContext();
        const program = renderer.info.programs.at(-1);
        if (program?.program && !gl.getProgramParameter(program.program, gl.LINK_STATUS))
          throw Error("Invalid shader");
        await view.canvas.turn();
      } else if (!view.canvas.startInReader && i % 12 === 0) await view.canvas.turn();
    }
  } else if (warm.children.length) compile(warm);
  warm.children.length = 0;
}

// src/ako/gpu/draw.mjs
import { NativeWarmup as NativeWarmup2 } from "/docs/ako/runtime/native-warmup.b876af9d6969883b.js";
async function warmDraws({ threaded, firstCycle, view, valid, renderer, batch }) {
  if (threaded && firstCycle) {
    await new NativeWarmup2(view, valid, () => settle(renderer, valid, true)).prepare(batch);
    return;
  }
  const { viewportWidth: w, viewportHeight: h } = view;
  if (firstCycle) view.resize(96, Math.max(2, Math.round(96 * h / w)));
  try {
    for (const [i, { state, read, impacts }] of batch.entries()) {
      if (!valid()) return;
      if (firstCycle) {
        view.paint(state, read, impacts, "warm");
        await settle(renderer, valid);
        await pause();
      } else {
        view.paint(state, read, impacts, "warm");
        if (i % 5 === 0 || i === batch.length - 1) await settle(renderer, valid, i === batch.length - 1);
      }
    }
  } finally {
    if (firstCycle && valid()) view.resize(w, h);
  }
}

// src/ako/gpu/uniforms.mjs
async function reflectUniforms({ renderer, valid, threaded, view }) {
  let batchStart = performance.now();
  for (const shader of [...renderer.info.programs]) {
    if (!valid()) return;
    if (!shader.program) continue;
    if (threaded && performance.now() - batchStart > 8) {
      await view.canvas.turn();
      if (!valid()) return;
      batchStart = performance.now();
    }
    shader.getUniforms();
    if (!threaded) await pause();
  }
}

// src/ako/gpu/skinned.mjs
function collectSkinned(view, textures) {
  view.akoRig.model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (!o.boundingSphere) o.computeBoundingSphere();
    for (const k of ["map", "normalMap", "metalnessMap", "roughnessMap", "emissiveMap", "aoMap", "alphaMap"])
      if (o.material[k]) textures.add(o.material[k]);
  });
}

// src/ako/gpu/surface.mjs
async function prepareSurface(view, scope, current, progress = () => {
}, attached = null) {
  const page = scope.page;
  const { scene, renderer } = view;
  if (!current()) return;
  if (!renderer?.compile || !view.akoRig || !view.integratedEffects && !attached) throw Error("Incomplete render layers");
  const valid = () => current() && view.lease.current() && !renderer.getContext().isContextLost();
  let temporary;
  const releaseLight = () => {
    temporary?.dispose();
    temporary = null;
  };
  const firstCycle = actionOf(page) === 'rotation' && scope.route.mode.full;
  const batch = [...samples(scope)];
  const threaded = typeof document === "undefined";
  const diagnostic = privateDiagram({ view, threaded, page });
  const reflection = reflectionPass({ view, T: T3, threaded, firstCycle });
  const { diagram, scratch } = diagnostic;
  const { compile, reflected } = reflection;
  view.canvas.observe?.("compile-start");
  const seen = /* @__PURE__ */ new Set(), warm = new T3.Group(), textures = /* @__PURE__ */ new Set();
  try {
    if (!threaded) reserveBody(view, compile);
    if (firstCycle && threaded) {
      if (attached && !view.integratedEffects) {
        temporary = new BattleLight(scene);
        attached.then(releaseLight, releaseLight);
      }
      await warmCharacter({ view, batch, compile, valid, seen, renderer, progress });
      if (!valid()) return;
    }
    if (attached) {
      view.canvas.observe?.("actor-pass-ready");
      await attached;
      releaseLight();
      if (!valid()) return;
      if (!view.integratedEffects) throw Error("Incomplete effects layer");
      reflected.add(view.integratedEffects.group);
    }
    await collectVariants({ batch, valid, view, diagram, threaded, scratch, firstCycle, scene, seen, textures, warm });
    if (!valid()) return;
    await submitVariants({ firstCycle, threaded, view, batch, warm, valid, progress, compile, renderer });
  } finally {
    releaseLight();
    reflection.dispose();
    diagnostic.dispose();
  }
  if (!valid()) return;
  if (firstCycle || threaded) await settle(renderer, valid);
  view.canvas.observe?.("effects-submitted");
  await waitForLinks(renderer, valid, firstCycle || threaded);
  if (valid()) view.canvas.observe?.("programs-ready");
  if (valid()) progress();
  if (firstCycle) await reflectUniforms({ renderer, valid, threaded, view });
  if (!valid()) return;
  collectSkinned(view, textures);
  if (!await uploadTextures({ renderer, textures, valid, view, threaded, firstCycle, pause })) return;
  if (renderer.info.programs?.some((p) => p.diagnostics?.runnable === false)) throw Error("Shader linking failed");
  if (!valid()) return;
  await warmDraws({ threaded, firstCycle, view, valid, renderer, batch });
}
export {
  prepareSurface
};
