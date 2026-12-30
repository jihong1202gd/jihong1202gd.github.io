import { renderSizing } from '/docs/ako/runtime/render-sizing.a2e254839f588cef.js';
import { finished } from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import { mirrorTarget } from '/docs/ako/runtime/mirror-target.bd983d51f52a84c4.js';
import { NativeWarmup } from '/docs/ako/runtime/native-warmup.525533a1a6fc355f.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { FrameSource, ImpactHistory } from '/docs/ako/frame-source.cbf4d70e6482cdf7.js';
import { toSceneImpacts } from '/docs/ako/attack-effects.821d0d549d998d60.js';
import { createDiagramPresenter } from '/docs/ako/diagram-presenter.3e4bfbf2c42006c7.js';

// Sample only the poses where an effect family first becomes visible.
// These are private samples, never playback cursor or event mutations.
const cues = {
  14: [0, 5, 18, 40, 65],
  15: [0, 18, 30, 52, 65],
  16: [12, 40],
  18: [4, 5, 6, 7, 8, 26, 30, 36],
  19: [0, 3, 25, 26, 27, 30],
  20: [10, 30],
  21: [16, 20, 26, 48],
  22: [9, 21, 27],
  23: [15, 16, 17, 26, 27, 28],
  24: [5, 21, 27],
  25: [16, 29, 52, 56],
  26: [0, 6, 20, 28],
  27: [0, 6, 40, 52],
  28: [0, 30, 66, 71],
  29: [8, 47, 88],
  30: [5, 17, 29, 38, 69],
  31: [8, 30, 72],
  32: [10, 33, 57],
  33: [18, 45, 75],
};
function* samples(scope) {
  const route = scope?.route;
  if (!route) throw new Error('A selected playback route is required for warm-up');
  const source = new FrameSource(),
    history = new ImpactHistory();
  const times = new Set([route.first, 0, route.last]);
  const list =
    scope.page === 8 ? route.mode.list : [{ page: scope.page, start: 0, duration: route.last }];
  for (const step of list) {
    // A hit, its visible burst and the first dissolving pose may belong
    // to three different frames. Use local authored cues even in a rotation.
    const action = route.read(step.start).p;
    const include = (offset) => {
      if (
        Number.isInteger(offset) &&
        offset >= 0 &&
        offset < step.duration &&
        step.start + offset <= route.last
      )
        times.add(step.start + offset);
    };
    if ([18, 19, 21, 23, 25, 28, 30].includes(action.page)) include(action.cuts[2]);
    if ([22, 23].includes(action.page)) include(action.attacks[0].cancel + 1);
    for (const offset of cues[step.page] ?? []) {
      if (offset <= step.duration && step.start + offset <= route.last)
        times.add(step.start + offset);
    }
  }
  if (route.first < 0) times.add(Math.min(-1, route.first + 6));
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

// Keep just the character material variants resident while the canvas is
// leased to different sheets. A program's last material releases it in Three.
const residents = new WeakMap();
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
const pause = () => new Promise((resolve) => setTimeout(resolve, 1));
async function waitForLinks(renderer, current, staged) {
  const gl = renderer.getContext();
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  if (!parallel) return;
  // Avoid synchronous isProgram calls while the shader compiler is active.
  gl.flush();
  const end = performance.now() + 20000;
  while (current() && performance.now() < end) {
    const busy = renderer.info.programs.some(
      (p) =>
        p.program &&
        (staged
          ? !p.isReady()
          : gl.isProgram(p.program) &&
            !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))
    );
    if (!busy) return;
    await pause();
  }
  if (current()) throw Error('Shader preparation timed out');
}

// A linked shader may still wait for a native pipeline on its first draw.
// Let the browser process input while the driver completes submitted work.
async function settle(renderer, current, confirm = false) {
  const gl = renderer.getContext();
  if (!current()) return;
  // A compile batch can be flushed. First-use draws need completion.
  // Never poll a fence from microtasks on a hidden tab.
  if (typeof document === 'undefined' && !confirm) {
    gl.flush();
    return;
  }
  if (!gl.fenceSync) return;
  await finished(gl, { live: current, rest: pause, limit: 8000 });
}
export async function prepareSurface(view, scope, current, progress = () => {}) {
  const page = scope.page;
  const { scene, camera, renderer } = view;
  if (!current()) return;
  if (!renderer?.compile || !view.akoRig || !view.integratedEffects)
    throw Error('Incomplete render layers');
  const valid = () => current() && view.lease.current() && !renderer.getContext().isContextLost();
  const offscreen = mirrorTarget();
  // Only layers used by the planar reflection need a second program.
  const reflected = new Set();
  for (const root of [view.akoRig.root, view.integratedEffects.group, view.incoming?.root]) {
    let top = root;
    while (top?.parent && top.parent !== scene) top = top.parent;
    if (top?.parent === scene) reflected.add(top);
  }
  function inReflection(node) {
    while (node?.parent && node.parent !== scene) node = node.parent;
    return reflected.has(node);
  }
  const mirror = new T.Group();
  function compile(group) {
    renderer.compile(group, camera, scene);
    try {
      mirror.children =
        firstCycle && threaded ? group.children.filter(inReflection) : group.children;
      if (!mirror.children.length) return;
      renderer.setRenderTarget(offscreen);
      renderer.compile(mirror, camera, scene);
    } finally {
      renderer.setRenderTarget(null);
    }
  }
  // The viewport reduction applies to private samples only. The actual
  // preview is presented at full resolution before controls are unlocked.
  const firstCycle = page === 8 && scope.route.mode.full;
  const batch = [...samples(scope)];
  const threaded = typeof document === 'undefined';
  const diagramSize = renderSizing.diagram();
  const scratch = threaded ? new OffscreenCanvas(diagramSize.w, diagramSize.h) : document.createElement('canvas');
  if (threaded) {
    scratch.dataset = {};
    scratch.getContext('2d', { willReadFrequently: true });
  }
  if (!threaded) {
    scratch.width = diagramSize.w;
    scratch.height = diagramSize.h;
  }
  const diagram = createDiagramPresenter({
    canvas: scratch,
    font: threaded ? view.canvas.fontFamily : getComputedStyle(view.canvas).fontFamily,
    trace: (...a) => view.motionTrace(...a),
  });
  diagram.setPage(page);
  const seen = new Set(),
    warm = new T.Group(),
    textures = new Set();
  try {
    // This worker keeps the live material and owns its renderer for the
    // entire route. Only a pooled window renderer needs pinned variants.
    if (!threaded) reserveBody(view, compile);
    if (firstCycle && threaded) {
      // The entry and fade use distinct character variants. Finish these
      // first, before hundreds of small effect submissions can queue ahead.
      const bodyWarmup = new NativeWarmup(view, valid, () => settle(renderer, valid, true));
      for (const [page, f] of [
        [18, 4],
        [33, 75],
      ]) {
        const step = batch.find(({ state }) => state.p.page === page && state.f === f);
        if (!valid()) return;
        if (!step) continue;
        view.paint(step.state, step.read, step.impacts, 'stage');
        const body = new T.Group();
        const mats = new Set();
        view.akoRig.model.traverseVisible((node) => {
          if (!node.isMesh) return;
          const materials = [].concat(node.material || []);
          if (page === 33 && !materials.some((m) => m.side === T.DoubleSide)) return;
          body.children.push(node);
          for (const material of materials) {
            if (material.visible) mats.add(material);
            seen.add(material);
          }
        });
        compile(body);
        body.children.length = 0;
        await waitForLinks(renderer, valid, true);
        if (!valid()) return;
        await bodyWarmup.prepareCharacter(mats);
        if (valid()) progress();
      }
    }
    for (const { state, read, impacts, packet, contacts } of batch) {
      if (!valid()) return;
      view.paint(state, read, impacts, 'stage');
      // Flush the same 2D paths without touching visible pixels or labels.
      diagram.present(packet, {
        state,
        pose: view.diagramPose(null, state.p.page),
        trails: view.diagramTrails(),
        impacts: contacts,
        interpolating: true,
      });
      if (!threaded && typeof createImageBitmap === 'function')
        await createImageBitmap(scratch, 0, 0, 2, 2).then(
          (bitmap) => bitmap.close(),
          () => {}
        );
      if (!valid()) return;
      const visible = firstCycle || threaded ? scene : view.integratedEffects?.group;
      visible?.traverseVisible((node) => {
        if (!node.isMesh && !node.isSprite && !node.isLine && !node.isPoints) return;
        const mat = node.material;
        if (!mat || seen.has(mat)) return;
        seen.add(mat);
        if (mat.map) textures.add(mat.map);
        // Compile-only references. Keep the scene graph and its parents intact.
        warm.children.push(node);
      });
    }
    if (firstCycle || threaded) {
      const pending = warm.children.splice(0);
      // Submit in small batches so other document input can be processed.
      const span = threaded ? (firstCycle ? 2 : 3) : 18;
      for (let i = 0; i < pending.length; i += span) {
        if (!valid()) return;
        if (i % 64 === 0) progress();
        warm.children = pending.slice(i, i + span);
        compile(warm);
        renderer.getContext().flush();
        if (!threaded) await pause();
        else if (firstCycle) {
          // Do not insert a GPU fence per batch. A driver can hold a fence
          // for a quarter second, even when this batch only links programs.
          // Pace submissions and check every program before the first draw.
          if (i % 16 === 14) await waitForLinks(renderer, valid, true);
          await pause();
        } else if (view.canvas.startInReader && i % 9 === 0) {
          const gl = renderer.getContext();
          const program = renderer.info.programs.at(-1);
          if (program?.program && !gl.getProgramParameter(program.program, gl.LINK_STATUS))
            throw Error('Invalid shader');
          await view.canvas.turn();
        } else if (!view.canvas.startInReader && i % 12 === 0) await view.canvas.turn();
      }
    } else if (warm.children.length) compile(warm);
    warm.children.length = 0;
  } finally {
    offscreen.dispose();
  }
  scratch.width = scratch.height = 0;
  // Let pending GPU commands drain before testing shader readiness.
  if (firstCycle || threaded) await settle(renderer, valid);
  await waitForLinks(renderer, valid, firstCycle || threaded);
  if (valid()) progress();
  if (firstCycle) {
    for (const shader of [...renderer.info.programs]) {
      if (!valid()) return;
      if (!shader.program) continue;
      shader.getUniforms();
      if (!threaded) await pause();
    }
  }
  if (!valid()) return;
  view.akoRig.model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (!o.boundingSphere) o.computeBoundingSphere();
    for (const k of [
      'map',
      'normalMap',
      'metalnessMap',
      'roughnessMap',
      'emissiveMap',
      'aoMap',
      'alphaMap',
    ])
      if (o.material[k]) textures.add(o.material[k]);
  });
  for (const t of textures)
    if (t.image) {
      if (!valid()) return;
      renderer.initTexture(t);
      if (firstCycle && !threaded) await pause();
      if (threaded) {
        renderer.getContext().flush();
        if (t.image.width * t.image.height >= 262144)
          await (firstCycle ? pause() : view.canvas.turn());
      }
    }
  if (renderer.info.programs?.some((p) => p.diagnostics?.runnable === false))
    throw Error('Shader linking failed');
  if (!valid()) return;
  if (threaded && firstCycle) {
    // Shader links do not cover native draw variants. Submit the entrance,
    // changing trail, tether and fading character once before playback.
    // These private draws never advance or publish the route.
    await new NativeWarmup(view, valid, () => settle(renderer, valid, true)).prepare(batch);
    return;
  }
  const { viewportWidth: w, viewportHeight: h } = view;
  if (firstCycle) view.resize(96, Math.max(2, Math.round((96 * h) / w)));
  try {
    for (const [i, { state, read, impacts }] of batch.entries()) {
      if (!valid()) return;
      if (firstCycle) {
        view.paint(state, read, impacts, 'warm');
        await settle(renderer, valid);
        await pause();
      } else {
        view.paint(state, read, impacts, 'warm');
        if (i % 5 === 0 || i === batch.length - 1)
          await settle(renderer, valid, i === batch.length - 1);
      }
    }
  } finally {
    if (firstCycle && valid()) view.resize(w, h);
  }
}
