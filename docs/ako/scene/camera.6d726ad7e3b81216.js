import { definitionOf, traitsOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { entryCue, partnerLens } from '/docs/ako/partner.039cc9e18632a0aa.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease, mix } from '/docs/ako/geometry.4f7b3270e328f928.js';
import { frameAction as readAction31 } from '/docs/ako/runtime/attack-book.8c5f7b5e9a422608.js';
import { routeFor as take31 } from '/docs/ako/runtime/trajectory.778bffe7af5eaf0a.js';
import { e31Shots, sampleLens31, mixCamera32, introCamera32 } from '/docs/ako/scene/lenses.d91cdd1cbe276c82.js';

const paths31 = new Map();
function replayShot31(view, state) {
  const a = readAction31(state);
  if (!a || !a.row.hit || state.counter || state.practice) return false;
  const { row, frame, chain } = a,
    table = e31Shots[row.family];
  if (!table) return false;
  // The terminal strike of a short combo uses its own recovery. Solo
  // and continuous takes share the exact first frame of each strike.
  const paired = chain && row.family !== 'melee' && (row.hit === 1 || row.hit === 3);
  const ends = state.motionEnd;
  const intoNext =
    paired ||
    (state.cycleFrame != null &&
      ends != null &&
      ends <= row.cancel + (a.sourceFrame - frame) + 1e-5);
  const solo = !intoNext && table['solo' + row.hit];
  const t = Math.min(row.sequence?.active ?? row.end, frame);
  const lens = sampleLens31(solo || table.combo, solo ? t : table.starts[row.hit - 1] + t);
  const key = row.id + ':' + chain;
  if (!paths31.has(key)) paths31.set(key, take31(row.id, { linked: chain }));
  const raw = paths31.get(key).read(frame),
    actor = state.actor;
  // Rotate the original set exactly once, then translate by the *difference*
  // between the constrained actor and the source. Never track the whole stride.
  const yaw = actor.stageYaw ?? 0,
    c = Math.cos(yaw),
    sn = Math.sin(yaw);
  const local = ([x, y, z]) => [
    actor.x + (x - raw.x) * c + (z - raw.z) * sn,
    y,
    actor.z + (z - raw.z) * c - (x - raw.x) * sn,
  ];
  const cam = view.camera;
  view.e31BaseLens = cam.fov;
  cam.clearViewOffset();
  cam.position.set(...local(lens.from));
  cam.lookAt(...local(lens.to));
  cam.fov =
    cam.aspect < 1.15
      ? (360 / Math.PI) * Math.atan((Math.tan((lens.fov * Math.PI) / 360) * 1.15) / cam.aspect)
      : lens.fov;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  const projected = (h) => new THREE.Vector3(actor.x, (actor.y ?? 0) + h, actor.z).project(cam);
  if (row.id === 'ranged.5') {
    // Preserve the take's lens and angle. Move only the lower edge of the
    // picture into view as the landing goes past the frame.
    const over = -0.9 - projected(0).y;
    if (over > 0 && over < 0.8) {
      const h = view.viewportHeight || 1000,
        w = h * cam.aspect;
      cam.setViewOffset(w, h, 0, (over * h) / 2, w, h);
    }
  }
  const middle = projected(0.95),
    top = projected(1.85),
    foot = projected(0);
  const extent = Math.max(Math.abs(top.y), Math.abs(foot.y), Math.abs(middle.x));
  Object.assign(view.canvas.dataset, {
    cameraOwner: 'ako',
    cameraShot: 'take-' + row.id + (solo ? '-solo' : '-combo'),
    cameraX: cam.position.x.toFixed(3),
    cameraY: cam.position.y.toFixed(3),
    cameraZ: cam.position.z.toFixed(3),
    actorFrameLimit: extent.toFixed(3),
    actorSpan: (top.distanceTo(foot) / 2).toFixed(3),
    controlledScreenX: ((middle.x + 1) * 0.5).toFixed(4),
  });
  return true;
}
const smooth32 = (f, lo, hi) => THREE.MathUtils.smoothstep(f, lo, hi);
// Every preview frame is seekable. Reconstruct the incoming pilot's pose
// from the beginning of the take instead of relying on last frame's camera.
function introPage32(view, state, read) {
  const { actor: a, p, f, cycleFrame, swapped, swapAge } = state;
  const entry = p.actionId === 'intro',
    rotation = cycleFrame != null;
  const exit = entry && !rotation && swapped;
  const skill = p.actionId === 'resonance' && rotation && f < 12 && read && cycleFrame - f === 69;
  if ((!entry && !skill) || (exit && swapAge >= 7)) return;
  const c = view.camera;
  if (!paths31.has('intro')) paths31.set('intro', take31('intro'));
  const path = paths31.get('intro');
  const landing = skill ? read(cycleFrame - f).actor : a;
  const frame = skill ? 69 : f,
    raw = path.read(frame),
    yaw = landing.stageYaw ?? landing.yaw ?? 0;
  const lift = landing.groundOffset ?? 0;
  const start = frame < 10 ? (read?.(0) ?? state) : null;
  const from = start && (state.entryFrom ?? (rotation ? start.incoming : start.actor));
  const amount = skill ? 1 - smooth32(f, 0, 12) : exit ? 1 - smooth32(swapAge, 0, 7) : 1;
  const viewport = c.view?.enabled ? { ...c.view } : null;
  view.e31BaseLens = c.fov;
  c.clearViewOffset();
  if (frame < 17) {
    // Reproduce the live 10F handoff even at 8-page cycle frames 0..3,
    // when the previous pilot is visible and the arriving actor is hidden.
    const x = Math.sin(yaw),
      z = Math.cos(yaw);
    const at = frame < 5 ? path.read(5) : raw;
    const ax = a.x + (at.x - raw.x) * z + (at.z - raw.z) * x;
    const az = a.z + (at.z - raw.z) * z - (at.x - raw.x) * x;
    const top = Math.max(0, (state.target?.y ?? 0) + (state.target?.h ?? 1.9) - 1.9);
    c.position.set(ax - x * 8.5 - z * 1.24, 4.58 + top, az - z * 8.5 + x * 1.24);
    c.lookAt(ax + x * 2.2 - z * 1.24, 2.34 + top, az + z * 2.2 + x * 1.24);
    c.fov = 36;
    if (from) {
      const end = c.position.clone(),
        q = c.quaternion.clone();
      c.position.set(from.x - x * 5.45 - z * 0.84, 2.86, from.z - z * 5.45 + x * 0.84);
      c.lookAt(from.x + x * 2.2 - z * 0.84, 1.03, from.z + z * 2.2 + x * 0.84);
      mixCamera32(c, end, q, 36, smooth32(frame, 0, 10));
    }
  }
  introCamera32(c, frame, landing, raw, yaw, 0, lift, amount * smooth32(frame, 10, 17));
  if (viewport && amount < 1)
    c.setViewOffset(
      viewport.fullWidth,
      viewport.fullHeight,
      viewport.offsetX * (1 - amount),
      viewport.offsetY * (1 - amount),
      viewport.width,
      viewport.height
    );
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  const screen = (h) => new THREE.Vector3(a.x, (a.y ?? 0) + h, a.z).project(c);
  const middle = screen(0.95),
    foot = screen(0),
    head = screen(1.85);
  const tag = skill
    ? 'intro-to-skill'
    : exit
      ? 'intro-to-partner'
      : f < 10
        ? 'intro-swap'
        : f < 17
          ? 'intro-join'
          : 'take-intro';
  Object.assign(view.canvas.dataset, {
    cameraOwner: swapped ? (state.pilot ?? 'partner') : 'ako',
    cameraShot: tag,
    cameraX: c.position.x.toFixed(3),
    cameraY: c.position.y.toFixed(3),
    cameraZ: c.position.z.toFixed(3),
    actorFrameLimit: Math.max(Math.abs(foot.y), Math.abs(head.y), Math.abs(middle.x)).toFixed(3),
    actorSpan: (head.distanceTo(foot) / 2).toFixed(3),
    controlledScreenX: ((middle.x + 1) * 0.5).toFixed(4),
  });
}

// Every camera of the storyboard: the cutscene, the blink field, the pursuit and the action pair.
export class SceneCamera {
  constructor(view) {
    this.view = view;
  }
  cutscene(f, actor = { x: 0, z: 0 }) {
    const camera = this.view.camera;
    camera.clearViewOffset();
    let p, look;
    if (f < 40) {
      p = [0.05, 1.81, 1.1];
      look = [0, 1.65, 0];
    } else if (f < 70) {
      const t = ease((f - 40) / 16);
      p = [mix(0.05, 0.23, t), mix(1.81, 1.72, t), mix(1.1, 3.1, t)];
      look = [0, mix(1.65, 1.28, t), 0];
    } else if (f < 110) {
      const t = ease((f - 70) / 40);
      p = [mix(1.05, 3.1, t), mix(1.92, 2.24, t), mix(4.75, 5.2, t)];
      look = [0, 0.98, 0];
    } else {
      const t = ease((f - 133) / 17);
      p = [mix(-4.55, -3.4, t), mix(2.45, 2.6, t), mix(-3.75, -6.8, t)];
      look = [0.08, 1.05, mix(0.24, 1.1, t)];
    }
    camera.position.set(p[0] + actor.x, p[1], p[2] + actor.z);
    camera.lookAt(look[0] + actor.x, look[1], look[2] + actor.z);
    Object.assign(this.view.canvas.dataset, {
      cameraOwner: 'cutscene',
      cameraShot: String(f < 40 ? 1 : f < 70 ? 2 : f < 110 ? 3 : 4),
    });
  }
  blinkField({ from, to }) {
    // Frame the start, attacker and destination together through the counter.
    const center = new THREE.Vector3((from.x + to.x) / 2, 1.1, (from.z + to.z) / 2);
    const span = Math.hypot(to.x - from.x, to.z - from.z);
    const distance = Math.max(
      11,
      (span * 0.66) / this.view.camera.aspect / Math.tan((this.view.camera.fov * Math.PI) / 360)
    );
    this.view.camera.clearViewOffset();
    this.view.camera.position.copy(center).add(new THREE.Vector3(-distance, distance * 0.38, 0));
    this.view.camera.lookAt(center);
    this.view.camera.updateMatrixWorld();
    this.reportBlink('blink-field');
  }
  reportBlink(shot) {
    const { x, y, z } = this.view.camera.position;
    Object.assign(this.view.canvas.dataset, {
      cameraOwner: 'ako',
      cameraShot: shot,
      cameraX: x.toFixed(3),
      cameraY: y.toFixed(3),
      cameraZ: z.toFixed(3),
    });
  }
  blendBlink(encounter, frame) {
    const target = this.view.camera.position.clone();
    const orientation = this.view.camera.quaternion.clone();
    const view = this.view.camera.view?.enabled ? { ...this.view.camera.view } : null;
    this.blinkField(encounter);
    if (frame === 0) return;
    const progress = ease(frame / 16);
    this.view.camera.position.lerp(target, progress);
    this.view.camera.quaternion.slerp(orientation, progress);
    if (view)
      this.view.camera.setViewOffset(
        view.fullWidth,
        view.fullHeight,
        view.offsetX * progress,
        view.offsetY * progress,
        view.width,
        view.height
      );
    this.view.camera.updateMatrixWorld();
    this.reportBlink('blink-transition');
  }
  // Chooses who owns the camera in this frame.
  frame(state, frameAt, parasol, cutsceneActive) {
    const { p, actor, f, incoming, swapped, swapAge, enemies } = state;
    const bounds = enemies.map(
      (e) =>
        new THREE.Box3(
          new THREE.Vector3(e.x - e.r, e.y ?? 0, e.z - e.r),
          new THREE.Vector3(e.x + e.r, (e.y ?? 0) + e.h + 0.4, e.z + e.r)
        )
    );
    if (state.bomb) {
      const b = state.bomb,
        r = b.radius;
      bounds.push(
        new THREE.Box3(
          new THREE.Vector3(b.x - r, b.y - r, b.z - r),
          new THREE.Vector3(b.x + r, b.y + r, b.z + r)
        )
      );
    }
    // A seek out of an attack must start with the page's own lens.
    if (this.view.e31BaseLens != null) {
      this.view.camera.clearViewOffset();
      this.view.camera.fov = this.view.e31BaseLens;
      this.view.e31BaseLens = null;
      this.view.camera.updateProjectionMatrix();
      this.view.canvas.dataset.cameraShot = '';
    }
    if (!this.view.hooks.camera && !state.live && !swapped && replayShot31(this.view, state)) {
    } else if (cutsceneActive) this.cutscene(f, actor);
    else if (!this.view.hooks.camera && state.counter && (state.target.y ?? 0) > 3) {
      const target = state.target;
      const top = target.y + target.h + 0.4;
      const center = new THREE.Vector3(
        (actor.x + target.x) / 2,
        (actor.y + top) / 2,
        (actor.z + target.z) / 2
      );
      const distance = ((top - actor.y) / (2 * Math.tan((this.view.camera.fov * Math.PI) / 360))) * 1.25;
      this.view.camera.clearViewOffset();
      this.view.camera.position
        .copy(center)
        .add(new THREE.Vector3(-distance, distance * 0.12, -distance * 0.28));
      this.view.camera.lookAt(center);
      this.view.camera.updateMatrixWorld();
      this.view.canvas.dataset.cameraOwner = 'ako';
      this.view.canvas.dataset.cameraShot = 'counter-height';
    } else if (
      !this.view.hooks.camera &&
      !state.live &&
      !state.practice &&
      p.move === 'blinkWait' &&
      state.blink
    ) {
      // The attacker starts the shot on 32F. Ease out of the portrait in
      // advance, including the partner variant. Arrival must not recalculate
      // a two-body bounding box after Ako has crossed the entire field.
      const u = clamp((f - state.blink.start + 22) / 22);
      if (u < 1) {
        const ids = new Set([enemies[0]?.id, state.blink.attacker.id]);
        this.view.updateCamera(
          false,
          bounds.filter((_, i) => ids.has(enemies[i]?.id)),
          0,
          { side: -3.9, back: 2.8, height: 1.99 }
        );
        if (u > 0) this.blendBlink(state.blink, (1 - u) * 16);
        else this.view.canvas.dataset.cameraShot = '';
      } else this.blinkField(state.blink);
      if (swapped) this.view.canvas.dataset.cameraOwner = 'incoming';
      const controlled = (swapped ? this.view.incoming : this.view.ako).root.position.clone();
      controlled.y += swapped ? 0.875 : 0.95;
      this.view.canvas.dataset.controlledScreenX = ((controlled.project(this.view.camera).x + 1) / 2).toFixed(
        4
      );
    } else if (
      !this.view.hooks.camera &&
      !state.live &&
      !state.practice &&
      p.move === 'blinkSuccess' &&
      state.chainEncounter
    ) {
      // Frame the actual landing on the same side of the field. Avoid aiming
      // through the boss or following a one-frame change of attack heading.
      // All inputs belong to this frame so scrubbing is deterministic.
      const c = this.view.camera,
        encounter = state.chainEncounter,
        { from, to, attacker } = encounter;
      this.blinkField(encounter);
      if (f > 0) {
        const dx = to.x - attacker.x,
          dz = to.z - attacker.z,
          span = Math.hypot(dx, dz) || 1;
        const u = ease(f / 17),
          middle = new THREE.Vector3((to.x + attacker.x) / 2, 1.56, (to.z + attacker.z) / 2);
        // Both counter takes step back abruptly at 29F. Leave room for
        // that pose ahead of time, then ease in during the return.
        const melee = state.mode.follow === 'melee';
        const space =
          (melee ? 1 : state.mode.follow === 'ranged' ? 0.35 : 0) *
          ease((f - 17) / 12) *
          (1 - ease((f - (melee ? 40 : 54)) / 15));
        middle.x -= 1.1 * space;
        middle.y -= 0.1 * space;
        middle.z += 1.2 * space;
        const radius =
          Math.max(9.8, (span * 0.54 + 1.7) / (c.aspect * Math.tan((c.fov * Math.PI) / 360))) +
          space;
        const angle = Math.atan2(dx, dz) - 0.97 - 0.45 * space;
        const eye = middle
          .clone()
          .add(
            new THREE.Vector3(
              radius * Math.sin(angle),
              radius * (0.3 - 0.12 * space),
              radius * Math.cos(angle)
            )
          );
        const focus = new THREE.Vector3((from.x + to.x) / 2, 1.1, (from.z + to.z) / 2);
        c.position.lerp(eye, u);
        c.lookAt(focus.lerp(middle, u));
        c.updateMatrixWorld();
        this.reportBlink(u < 1 ? 'blink-transition' : 'counter-rear');
      }
      const controlled = this.view.ako.root.position.clone();
      controlled.y += 0.95;
      this.view.canvas.dataset.controlledScreenX = ((controlled.project(c).x + 1) / 2).toFixed(4);
    } else if (
      p.move === 'blinkWait' &&
      state.blink &&
      f >= state.blink.start &&
      !swapped &&
      !this.view.hooks.camera
    ) {
      this.blinkField(state.blink);
    } else if (state.pursuit) {
      const h = state.pursuit.height,
        d = state.pursuit.distance;
      const center = new THREE.Vector3(actor.x / 2, h * 0.48 + 0.52, d / 2);
      const spread = Math.max(10, d * 0.74, h * 1.65);
      this.view.camera.clearViewOffset();
      this.view.camera.position
        .copy(center)
        .add(new THREE.Vector3(-spread, spread * 0.27, -spread * 0.34));
      this.view.camera.lookAt(center);
      this.view.camera.updateMatrixWorld();
      this.view.canvas.dataset.cameraOwner = 'ako';
      this.view.canvas.dataset.cameraShot = 'pursuit';
    } else {
      this.pair(state, bounds, parasol);
    }
    if (!this.view.hooks.camera && !state.live && !state.practice) introPage32(this.view, state, frameAt);
    if (state.partner && !this.view.hooks.camera) {
      const c = this.view.camera,
        prior = state.partnerBefore;
      const baseline = { camera: c.clone(), canvas: { dataset: {} } };
      replayShot31(baseline, prior);
      const old = baseline.camera;
      const start = { position: old.position, rotation: old.quaternion, fov: old.fov };
      this.view.e31BaseLens = c.fov;
      partnerLens(
        c,
        start,
        actor,
        incoming,
        state.target,
        state.partner,
        swapAge,
        f,
        state.partner.yaw,
        0,
        true
      );
      this.view.incoming.root.rotation.y = incoming.yaw;
      this.view.incoming.root.scale.setScalar(1);
      entryCue(this.view, state.partner, swapAge, state.pilot);
      const mid = this.view.incoming.root.position.clone();
      mid.y += 0.875;
      Object.assign(this.view.canvas.dataset, {
        cameraOwner: swapAge < state.partner.ready ? 'shared' : 'incoming',
        cameraShot: 'outro',
        cameraX: c.position.x.toFixed(3),
        cameraY: c.position.y.toFixed(3),
        cameraZ: c.position.z.toFixed(3),
        controlledScreenX: ((mid.project(c).x + 1) * 0.5).toFixed(4),
      });
    } else this.view.canvas.dataset.partnerPhase = '';
  }
  // The action camera: the pair, the volume of the attack and room for its props.
  pair(state, bounds, parasol) {
    const { p, actor, f, swapped, enemies, hits } = state;
    const bomb = state.bomb;
    const rise = bomb ? ease(bomb.radius / 1.75) * (1 - bomb.flight) : 0;
    const portrait = p.move === 'blinkWait' || p.move === 'blinkExpiry';
    const counterView = state.blink?.success || p.move === 'blinkSuccess';
    const profile = counterView
      ? { side: -2.15, back: -3.35, height: 2.35, yaw: actor.yaw }
      : state.cycleFrame !== undefined
        ? { side: -3.85, back: -2.8, height: 2.4 }
        : p.actionId === 'intro' || p.guide
          ? { side: -4.05, back: -1.65, height: 2.75 }
          : portrait
            ? { side: -3.9, back: 2.8, height: 1.99 }
            : p.actionId === 'resonance'
              ? { side: -4.55, back: -2.4, height: 2.5 }
              : p.actionId === 'ranged.5' && state.form?.active
                ? { side: -4.3, back: -4.4, height: 3.2 }
                : traitsOf(p.actionId).sideLens
                  ? { side: -3.85, back: -2.65, height: 2.24 }
                  : {};
    if (p.move === 'boulder' && state.mode.n > 1 && f >= 36 && f < 74) {
      const reveal = ease((f - 36) / 12) * (1 - ease((f - 62) / 12));
      profile.side = mix(profile.side ?? -3.85, -1.95, reveal);
      profile.back = mix(profile.back ?? -2.65, -4.18, reveal);
    }
    const shape = state.form;
    if (shape?.active && (traitsOf(p.actionId).blast)) {
      const r = shape.radius,
        { x, z } = shape.center,
        h = p.actionId === 'enhanced.5' ? r : r * 2;
      bounds.push(
        new THREE.Box3(new THREE.Vector3(x - r, 0, z - r), new THREE.Vector3(x + r, h, z + r))
      );
    }
    const melee = traitsOf(p.actionId).closeRange || p.guide;
    const showsEntryLine = p.actionId === 'intro' || (p.actionId === 'resonance' && state.cycleFrame !== undefined);
    let cameraBounds = showsEntryLine
      ? bounds
      : state.cycleFrame !== undefined
        ? bounds.slice(0, 1)
        : state.blink
          ? bounds.filter(
            (box, i) => (!counterView && i === 0) || enemies[i].id === state.blink.attacker.id
          )
          : portrait && !swapped
            ? bounds.slice(0, 1)
            : melee
              ? bounds.filter((box, i) => i === 0 || i === 5 || hits.has(enemies[i]?.id))
              : bounds;
    if (parasol) cameraBounds.push(parasol.bounds);
    // In the rotation only the tracked enemy survives the framing filter.
    // Keep the active props in shot without changing the player's facing.
    if ((bomb || (shape?.active && traitsOf(p.actionId).blast)) && state.cycleFrame !== undefined)
      cameraBounds.push(bounds.at(-1));
    if (
      !swapped &&
      !state.blink &&
      !state.chainEncounter &&
      !state.practice &&
      !counterView &&
      !portrait &&
      !this.view.hooks.camera &&
      traitsOf(p.actionId).framesAction
    ) {
      profile.nearScale = melee ? 0.853 : 0.92;
      profile.framing = 0.923;
      // Frame the tracked opponent and the action volume. Off-axis
      // spectators no longer control the distance of the lens.
      const close = traitsOf(p.actionId).melee;
      if (close || traitsOf(p.actionId).midRange) {
        const cycling = state.cycleFrame !== undefined;
        const height = close ? 2.35 : 2.64;
        profile.side = close ? -3.84 : (profile.side ?? -4.0);
        profile.back = close ? -2.81 : (profile.back ?? -2.87);
        profile.height = height;
        // Reserve the rightmost lane for the two swap portraits.
        profile.sightline = enemies;
        Object.assign(profile, definitionOf(p.actionId).camera);
        profile.framing = 0.935;
        // Use a stable set across pre-contact, contact and recovery.
        // Include the close cluster, without instantaneous hit-based pulls.
        cameraBounds = bounds.filter(
          (box, i) => !enemies[i] || i === 0 || (!cycling && enemies[i].h < 3 && i === 1)
        );
      }
    }
    if (state.boulder) {
      const b = state.boulder;
      cameraBounds.push(
        new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(b.x, b.y, b.z),
          new THREE.Vector3(2.22, 2.22, 2.22)
        )
      );
    }
    let lift = rise * (swapped ? 0.42 : 0.97) + (p.actionId === 'ranged.5' && shape?.active ? 1.1 : 0);
    const automatic =
      (!swapped || traitsOf(p.actionId).finisher) &&
      !state.blink &&
      !state.chainEncounter &&
      !state.practice &&
      !counterView &&
      !portrait &&
      !this.view.hooks.camera;
    if (automatic && traitsOf(p.actionId).framesAction) {
      const body = new THREE.Vector3(actor.x, actor.y + 0.91, actor.z);
      profile.bodyBounds = new THREE.Box3().setFromCenterAndSize(
        body,
        new THREE.Vector3(1.08, 2.06, 1.08)
      );
      if (p.actionId === 'melee.5' && !swapped) {
        // Reserve the full rise before the overhead swing, independent of hit count.
        profile.anchorY = 0.659;
        profile.nearScale = 1.43;
        cameraBounds.push(
          new THREE.Box3().setFromCenterAndSize(
            new THREE.Vector3(actor.x, actor.y + 2.98, actor.z + 0.52),
            new THREE.Vector3(0.9, 0.32, 0.64)
          )
        );
      }
      if (traitsOf(p.actionId).blast) {
        // Use the same optical axis through release, flight and recovery. The
        // silhouette of a sphere is tighter than its enclosing box.
        const bombShot = p.actionId === 'ranged.5',
          attack = p.attacks[0];
        const start = attack.frame,
          radius = attack.radius;
        const spread = bombShot
          ? ease((f - start + 23) / 21) * (1 - ease((f - start - 14) / 24))
          : ease((f - start + 26) / 23) * (1 - ease((f - start - 16) / 24));
        const origin = bombShot ? enemies[0] : actor;
        Object.assign(profile, {
          side: -4.48,
          back: -3.24,
          height: bombShot ? 2.49 : 3.3,
          anchorX: bombShot ? 0.31 : 0.43,
          anchorY: bombShot ? mix(0.621, 0.701, spread) : 0.57,
          nearScale: bombShot ? mix(1.89, 2.42, spread) : mix(1.4, 2.62, spread),
          framing: 0.94,
          sightline: enemies,
        });
        if (bombShot && state.cycleFrame !== undefined) {
          // The preceding advance leaves a much shorter gap on the rotation.
          // Keep both silhouettes readable from the back quarter.
          profile.side = -5.72;
          profile.back = -0.31;
          profile.height = 4.58;
          profile.anchorX = 0.292;
          profile.anchorY = mix(0.6, 0.646, spread);
          profile.nearScale = mix(1.94, 2.52, spread);
        }
        if (swapped) {
          profile.anchorX = 0.41;
          profile.anchorY = bombShot ? 0.693 : 0.584;
          profile.nearScale = bombShot ? mix(2.12, 2.46, spread) : mix(1.81, 2.68, spread);
        }
        lift = swapped ? 0 : bombShot ? 0.85 : 0;
        cameraBounds = bounds.slice(0, 1);
        const limitPoint = (x, y, z) => {
          const point = new THREE.Vector3(x, y, z);
          cameraBounds.push(new THREE.Box3(point, point));
        };
        if (bombShot) {
          // Reserve the overhead radius even before the orb is fully charged.
          if (state.imported?.hit === 5) {
            // The new take jumps before the cast. Include the whole gathered sphere.
            const charge = ease(f / 10) * (1 - ease((f - 55) / 14)),
              ceiling = 5.27 + 4.15 * charge;
            profile.anchorY = mix(profile.anchorY, swapped ? 0.83 : 0.745, charge);
            limitPoint(actor.x, ceiling, actor.z - 0.6);
            limitPoint(actor.x, ceiling - 0.56, actor.z - 1.9);
          } else limitPoint(actor.x, actor.y + 5.27, actor.z - 0.4);
          limitPoint(actor.x, actor.y + 4.78, actor.z + 1.45);
        }
        if (spread > 0) {
          const rad = radius * spread,
            cy = bombShot ? rad : 0;
          for (let k = 0; k < 12; k++) {
            const t = (k * Math.PI) / 6,
              dx = rad * Math.cos(t),
              dy = rad * Math.sin(t);
            if (bombShot || dy >= 0)
              limitPoint(origin.x + 0.72 * dx, cy + dy, origin.z + 0.7 * dx);
            limitPoint(origin.x + dx, cy, origin.z + dy);
          }
        }
      }
      if (p.actionId === 'enhanced.34') {
        // Include the flared rim during the wind-up as well as after launch.
        const start = p.attacks[0].frame;
        const held = ease((f - 3) / 14) * (1 - ease((f - start - 12) / 14));
        profile.anchorY = mix(0.59, 0.691, held);
        profile.nearScale = mix(1.48, 1.83, held);
        if (held > 0) {
          const crown = new THREE.Vector3(
            actor.x,
            actor.y + 1.45 + 3.18 * held,
            actor.z - 1.8 * held
          );
          cameraBounds.push(
            new THREE.Box3().setFromCenterAndSize(
              crown,
              new THREE.Vector3(1.72 * held, 0.26, 0.5)
            )
          );
        }
      }
    }
    if (this.view.hooks.camera) this.view.hooks.camera(this.view, state);
    else this.view.updateCamera(swapped, cameraBounds, lift, profile);
    this.view.canvas.dataset.cameraShot = counterView && !swapped ? 'counter-rear' : '';
    if (state.chainEncounter && !state.prelude && f < 16 && !this.view.hooks.camera) {
      this.blendBlink(state.chainEncounter, f);
    }
  }
}
