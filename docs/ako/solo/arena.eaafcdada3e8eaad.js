import { actionById } from '/docs/ako/runtime/attack-book.1bb9b67636a31f1b.js';
import { moveDoes, moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
import { look } from '/docs/ako/solo/stage-look.1ccb344fefbad230.js';
import { filmOf, waitingPose } from '/docs/ako/solo/cues.61e7b1658f7f390d.js';
import { createCombat } from '/docs/ako/combat/index.885094d77bbf5ba2.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { loadArena } from '/docs/ako/combat/arena-view.9af57b450e0ec190.js';
import { finished } from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import { linked, submit, submitModel } from '/docs/ako/runtime/program-queue.50c11c0646dad1b9.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { makeSkill } from '/docs/ako/solo/act/sk-core.3bedd85ee78d75b9.js';
import * as S from '/docs/ako/solo/act/sk6.41816361ba830d78.js';
import { makeFx } from '/docs/ako/skilltakes/sk6-fx.a1480f7e35f9d0ab.js';
import * as near from '/docs/ako/solo/act/sk7.b9664c54dbd0745d.js';
import * as far from '/docs/ako/solo/act/sk8.a4fe9f34aa0c178b.js';
import { makeFx as nearFx } from '/docs/ako/fx/idle-near.8610d8587b533b34.js';
import { makeFx as farFx } from '/docs/ako/fx/idle-far.37ba138ff3627aba.js';
import { makeView } from '/docs/ako/solo/act/lib-core.bd0e0121cfbfe659.js';

// Frames that between them use every material of the movie, of the claws and
// of the enhanced string.
const filmTakes = [2, 17, 48, 55, 82, 102, 122, 137];
const clawTakes = [11, 26, 51, 65, 73, 93, 112, 128, 147, 157, 162, 195, 207, 219, 226];
const enhancedTakes = [
  [1, [15, 28]],
  [2, [10, 26, 35]],
  [3, [26, 37]],
  [4, [6, 14, 24, 31, 35, 43]],
  [5, [9, 29, 36, 49]],
];
const atRest = {
  menu: false,
  menuTick: 0,
  resting: 0,
  stride: { phase: 0, weight: 0, jump: 0, dash: 0 },
  zoom: 1,
  pinned: null,
};

// The free practice stage: the shared arena in its violet look, plus the
// enhanced string, the waits and the liberation movie. It runs in the 3D
// worker, or on the page where a worker cannot draw. The page sends combat
// states with a cue and never touches a scene object.
export async function loadSolo(
  canvas,
  data,
  current,
  progress = () => { },
  beforeScene,
  provider,
  filmCanvas = provider?.surface('film')
) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const turn = async () => canvas.turn?.();
  const waits = {};
  let movie,
    layer,
    activeLayer,
    modePose = null,
    staged = null,
    film = null,
    shown = null,
    before = null,
    aim = null,
    cue = atRest,
    isFighting = false;
  function size() {
    if (canvas.dimensions) return { w: canvas.dimensions[0], h: canvas.dimensions[1] };
    return renderSizing.solo(canvas.clientWidth, canvas.clientHeight);
  }
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);

  // Integrate follow on the same fixed clock as root motion. A short, bounded
  // lead makes a thrust or a retreat visible without a post-hit camera snap.
  const follow = { x: 0, z: 0 };
  let lastShot = null;
  function trail(s, a, distance) {
    // Movement hidden by the liberation movie must not drift into enhanced 1.
    // End directional dodge on the displayed pose, without reapplying the
    // manual walk lag between dodge and counter or on return to free view.
    const handBack =
      !s.combat.motion &&
      (lastShot?.reply || lastShot?.key === 'intro' || lastShot?.key === 'blink-camera');
    if (
      s.drift ||
      s.travel?.at != null ||
      s.dash ||
      before?.dash ||
      handBack ||
      !s.tick ||
      reduced ||
      moveDoes(s.combat.motion?.id).isFilm ||
      distance > 1 ||
      s.owner !== before?.owner ||
      s.events.some((e) => e.type === 'blink-success')
    ) {
      follow.x = a.x;
      follow.z = a.z;
      return;
    }
    const k = moveOf(s.action?.id).pull ?? (s.dash ? 0.22 : 0.18);
    const dx = follow.x - a.x,
      dz = follow.z - a.z;
    const weight = Math.min(1 - k, 0.84 / Math.max(0.0001, Math.hypot(dx, dz)));
    follow.x = a.x + dx * weight;
    follow.z = a.z + dz * weight;
    // During manual retreat the trailing camera can pass the heel.
    // Remove its inward component only. Keep side and forward follow.
    if (s.travel?.gait && s.travel.at == null && !s.action && !s.combat.motion) {
      const x = Math.sin(s.view.yaw),
        z = Math.cos(s.view.yaw);
      const inward = Math.max(0, weight * (x * dx + z * dz));
      follow.x -= x * inward;
      follow.z -= z * inward;
    }
  }
  const frame = (cam, s, takeCamera) => {
    const ratio = cam.aspect;
    if (cue.menu) {
      lastShot = takeCamera(cam, s, false);
      const centerX = 0.386;
      const t = reduced ? 0 : cue.menuTick / 60;
      const dist = 2.97 + 0.045 * Math.sin(0.43 * t);
      const angle = -0.28 + Math.sin(t * 0.28) * 0.135;
      cam.position.set(
        dist * Math.sin(angle),
        1.37 + Math.cos(0.43 * t) * 0.038,
        dist * Math.cos(angle)
      );
      cam.fov = 31;
      cam.lookAt(0, 1.16, 0);
      cam.clearViewOffset();
      cam.setViewOffset(ratio * 1000, 1000, (0.5 - centerX) * ratio * 1000, 12, ratio * 1000, 1000);
      return;
    }
    cam.clearViewOffset();
    const p = s.live.combat.motion ?? s.live.combat.outgoing,
      a = s.live.actor;
    const liveId = (s.live.cameraMotion ?? staged?.pose ?? p)?.id ?? '';
    const battleLens =
      !reduced &&
      (moveDoes(liveId).ownsLens || !!s.live.dash);
    const x = Math.sin(s.live.view.yaw),
      z = Math.cos(s.live.view.yaw);
    if (staged && !s.swapped && !battleLens) {
      const f = staged.f,
        t = s.live.view.pitch;
      const enter = smooth(f, 0, 12) * (1 - smooth(f, 222, 238));
      const raise = smooth(f, 3, 14) * (1 - smooth(f, 74, 87));
      const far = 1.8 * enter + 1.66 * raise;
      const side = 0.84 + 1.55 * enter;
      cam.position.set(
        a.x - x * (5.45 + far) - z * side,
        2.86 + t * 1.65 + enter * 0.95 + raise * 0.7,
        a.z - z * (5.45 + far) + x * side
      );
      cam.lookAt(a.x + x * 2.2 - z * 0.78, 1.06 - t * 0.72 + 0.62 * raise, a.z + z * 2.2 + x * 0.78);
      cam.fov = 36 + enter * 6.5;
    } else if (s.live.airStrike) {
      const { at, jumpAt, landAt } = s.live.airStrike;
      const end = landAt ?? jumpAt + 36;
      cam.fov =
        36 +
        3 *
        smooth(at - jumpAt, 0, 6) *
        (1 - smooth(at, end - 6, end)) *
        (1 - smooth(s.live.tick - at, 0, 11));
    } else if (s.live.jumpAt != null) {
      const j = s.live.tick - s.live.jumpAt;
      const end = s.live.travel?.landAt == null ? 36 : s.live.travel.landAt - s.live.jumpAt;
      cam.fov = 36 + 3 * smooth(j, 0, 6) * (1 - smooth(j, end - 6, end));
    } else if (!battleLens && !s.swapped && !s.imported && (p ? !moveDoes(p.id).isFilm : reduced)) {
      // Grounded free combat starts from the shared 36 degree arena lens.
      // Preserve framing for non-authored special actions and reduced motion.
      cam.fov = 39;
    }
    // A second layer of follow would undo the attacker-centred orbit.
    if (!s.swapped && !battleLens) {
      cam.position.x += follow.x - s.live.actor.x;
      cam.position.z += follow.z - s.live.actor.z;
    }
    const { tick, cameraMotion } = s.live;
    lastShot = takeCamera(cam, s, reduced || !tick ? false : (cameraMotion ?? staged?.pose));
    if (Math.abs(cue.zoom - 1) > 0.001) cam.translateZ((cue.zoom - 1) * 5.45);
  };
  const pointer = new T.Vector3();
  // Where the pinned opponent sits on screen, in percent.
  function aimAt(camera, s) {
    const e = s.enemies.find((q) => q.id === cue.pinned);
    if (!e) return null;
    pointer.set(e.x, e.y + e.h * 0.66, e.z).project(camera);
    const visible = Math.abs(pointer.z) < 1 && Math.abs(pointer.x) < 1 && Math.abs(pointer.y) < 1;
    return visible ? { x: 50 + pointer.x * 50, y: 50 - pointer.y * 50 } : null;
  }
  const dress = (v, s, c) => {
    if (v.guestModel) {
      v.guestModel.visible = true;
      v.guestModel = null;
    }
    aim = cue.pinned ? aimAt(c, s.live) : null;
    if (cue.menu) {
      for (const d of v.dummies.values()) d.root.visible = false;
      v.akoRing.visible = false;
    }
    const current = staged ? layer : waits[modePose?.stance];
    if (activeLayer !== current) activeLayer?.hide();
    activeLayer = current;
    if (modePose && current && !staged && !s.akoHidden) {
      v.akoRig.root.visible = false;
      v.ako.root.visible = false;
      current.show(
        modePose.frame,
        c,
        s.actor,
        s.target,
        canvas.height,
        cue.menu ? null : cue.stride,
        modePose.clock
      );
    }
    if (staged && layer && !s.akoHidden) {
      v.akoRig.root.visible = false;
      v.ako.root.visible = false;
      if (s.live.airStrike) v.guestModel = layer.model;
      layer.show(
        staged.f,
        c,
        {
          ...s.actor,
          at: staged.at,
          yaw: staged.yaw,
          y: v.guestModel ? (s.live.actor.groundOffset ?? 0) : 0,
        },
        staged.target || s.target,
        canvas.height
      );
    }
  };
  function scene(s) {
    shown = s;
    let p = s.combat.motion ?? s.combat.outgoing;
    if (p?.take && moveDoes(p.id).counters) {
      // Render the third-hit clip, but let the live camera see the counter.
      s = { ...s, cameraMotion: p };
      const take = moveOf(p.id).borrows;
      const clip = data.actions[take].motion.primary;
      p = { ...p, id: take, clip: clip.id, clipFrame: clip.offset + p.frame };
      s = { ...s, combat: { ...s.combat, [s.combat.motion ? 'motion' : 'outgoing']: p } };
    }
    // Until the movie is ready the arena shows its own liberation.
    film = movie ? filmOf(s) : null;
    if (film) {
      const { w, h } = size();
      movie.draw(film.frame, w, h);
      return;
    }
    staged = null;
    modePose = waitingPose(s, { menu: cue.menu, ticks: cue.menu ? cue.menuTick : cue.resting });
    if (layer && moveDoes(p?.id).enhanced) {
      const { at, active } = actionById(p.id).sequence;
      staged = {
        pose: p,
        at: p.source,
        yaw: p.stageYaw,
        f: at + Math.min(p.frame, active),
        target: s.enemies.find((e) => e.id === p.target),
      };
      // Keep the real flight list and the exact execution, owner and shot id.
      // Feedback skips only the extra marker drawn for the authored boulder.
      s = { ...s, flightPose: p };
      const projectiles = s.combat.projectiles;
      s = {
        ...s,
        lensCombat: s.owner === 'ako' ? s.combat : null,
        combat: { ...s.combat, motion: null, outgoing: null, projectiles },
      };
    }
    arena.lease.sample(s);
    arena.render(s);
  }
  const arena = await loadArena(canvas, data, current, progress, beforeScene, provider, {
    look,
    frame,
    dress,
    size: { view: 'solo', labels: 'soloLabels' },
    keep: ['BloodBlinkVeil'],
  });
  if (!arena) return;
  // A fight can already start while the rest is being prepared. Nothing below
  // changes the size of the drawing buffer: that waits for the whole GPU queue.
  async function finish() {
    const { view } = arena,
      { renderer } = view;
    const { w, h } = size();
    progress('cut');
    const cut = await makeView(filmCanvas, provider);
    // The movie takes its full set of pictures only once it plays.
    const rehearse = (f) => cut.draw(f, w, h, undefined, 1, Math.min(1, 320 / w));
    const claws = await makeSkill(null, S, makeFx, ['Boulder', 'BloodDrill', 'BloodRose']);
    if (!current()) return;
    view.scene.add(claws.holder);
    claws.hide();
    // First only hand over the programs, then draw once all of them are linked.
    for (const f of filmTakes) {
      submit(cut.renderer, () => rehearse(f));
      await turn();
      if (!current()) return;
    }
    progress('claw');
    for (const f of clawTakes) {
      pose(claws, f, () => submitModel(renderer, claws.holder, view));
      await turn();
      if (!current()) return;
    }
    for (const [id, stage, fx] of [
      ['melee', near, nearFx],
      ['ranged', far, farFx],
    ]) {
      const wait = await makeSkill(null, stage, fx, ['BloodOrbIdle']);
      if (!current()) return;
      view.scene.add(wait.holder);
      pose(wait, 0, () => submitModel(renderer, wait.holder, view));
      waits[id] = wait;
    }
    layer = claws;
    await linked(renderer, current);
    await linked(cut.renderer, current);
    for (const f of filmTakes) {
      if (!current()) return;
      rehearse(f);
      await turn();
    }
    movie = cut;
    // Linking alone does not exercise every material and pass in the first full
    // fight. Draw them once to the same WebGL context.
    await samples();
    if (!current()) return;
    await finished(renderer.getContext(), { limit: 60000 });
  }
  // Shows a skill for as long as `use` needs it. A menu may be on screen.
  function pose(skill, f, use = () => { }) {
    skill.show(f, arena.view.camera, { x: 0, y: 0, z: 0, yaw: 0 }, { x: 0, z: 3 }, 320);
    use();
    skill.hide();
  }
  // Private pictures of the waits and the enhanced string. They borrow the live
  // arena for a moment, so none is taken once a fight is running. Take them only
  // once: each one moves the pools of the effects on, and with them the order in
  // which overlapping pieces are drawn.
  async function samples() {
    const rest = createCombat(data, {
      auto: false,
      enemies: [{ id: 'A', x: 0, z: 4, h: 1.9 }],
    }).session.step();
    const states = [
      ...['melee', 'ranged'].map((stance) => ({ stance })),
      ...enhancedTakes.flatMap(([n, frames]) =>
        frames.map((frame) => ({ motion: { id: 'enhanced.' + n, frame, target: 'A' } }))
      ),
    ];
    for (const state of states) {
      if (!current()) return;
      if (isFighting) return;
      const was = [shown, cue];
      cue = atRest;
      try {
        scene({ ...rest, combat: { ...rest.combat, ...state } });
      } finally {
        [shown, cue] = was;
        staged = modePose = null;
        arena.clear();
      }
      await turn();
    }
  }
  return {
    // Follow and gait need every step, not only the ones that hit.
    everyStep: true,
    view: arena.view,
    finish,
    observe(s) {
      const from = before?.actor;
      trail(s, s.actor, from ? Math.hypot(s.actor.x - from.x, s.actor.z - from.z) : 0);
      before = s;
      arena.observe(s);
    },
    render(s, next = atRest) {
      cue = next;
      isFighting = !next.menu;
      scene(s);
    },
    resize() {
      arena.resize();
      if (shown) scene(shown);
    },
    clear() {
      before = shown = film = aim = null;
      staged = null;
      arena.clear();
    },
    receipt() {
      const { labels, props } = arena.receipt();
      return { labels: film ? null : labels, props, drawn: !!shown, note: { film: !!film, aim: film ? null : aim } };
    },
    lease: { sample() { }, dispose() { } },
    dispose() {
      movie?.dispose();
      arena.dispose();
    },
  };
}
