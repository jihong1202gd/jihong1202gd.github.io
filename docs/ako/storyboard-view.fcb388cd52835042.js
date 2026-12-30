import { bodyFill } from '/docs/ako/fx/dissolve.b466d2d35430c36a.js';
import { withAttack } from '/docs/ako/skilltakes/attack-clock.7eec6786e83da39e.js';
import { poseState } from '/docs/ako/performance/melee-clock.3388ecb3357d1a86.js';
import { makeLabels, placeLabels } from '/docs/ako/runtime/enemy-labels.2870fac3c5690009.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { renderers } from '/docs/ako/runtime/renderer-provider.cdd2a0c343b81058.js';
import { blinkStaging } from '/docs/ako/blink-staging.108b560f7f2e805e.js';
import { AkoBackView } from '/docs/ako/view3d.bc41739b34d3ce6a.js';
import { createOptics } from '/docs/ako/conti-optics.34fefb6ea434b909.js';
import { contactBeat, impactLens } from '/docs/ako/impact-response.02955ef6e910019f.js';
import { wetFloor } from '/docs/ako/conti-reflection.f270a90b7300e4ed.js';
import {
  boulderFlightFrames,
  clamp,
  ease,
  mix,
  ringPoints,
  drillEnvelope,
  visibleHitEnemies,
  rangedWrist,
  blinkShotFrame,
} from '/docs/ako/geometry.055ec6dfa0640f65.js';

import { AttackEffects, slamContact, whipPhase } from '/docs/ako/attack-effects.821d0d549d998d60.js';

function makeBlinkFog() {
  const canvas =
    typeof document === 'undefined'
      ? new OffscreenCanvas(160, 160)
      : document.createElement('canvas');
  canvas.width = canvas.height = 160;
  const ctx = canvas.getContext('2d');
  for (const [x, y, r, opacity] of [
    [84, 82, 57, 0.93],
    [57, 69, 39, 0.6],
    [104, 62, 42, 0.65],
    [54, 99, 34, 0.56],
    [103, 105, 43, 0.58],
    [79, 42, 30, 0.48],
  ]) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, 'rgba(150,26,59,' + opacity + ')');
    gradient.addColorStop(0.47, 'rgba(194,56,82,' + opacity * 0.64 + ')');
    gradient.addColorStop(1, 'rgba(223,116,135,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const vertical = new THREE.Vector3(0, 1, 0);
const hipPivot = new THREE.Vector3(0, 0.95, 0);
const plantedSword = new THREE.Vector3(slamContact.side, 0.68, slamContact.forward);
const plantedRotation = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 0, 1),
  -Math.PI
);
const poses = {
  // [left hand, right hand, torso pitch, knee lift]
  dragSword: [[-0.33, 0.71, 0.12], [0.0, 0.64, 0.19], 0.29, 0.05],
  risingBlade: [[0.24, 1.77, 0.5], [0.47, 1.95, 0.51], -0.24, 0.15],
  shoulder: [[-0.25, 0.99, 0.22], [0.35, 1.49, 0.08], 0.17, 0],
  heavyReady: [[-0.28, 1.15, 0.19], [0.43, 1.86, -0.31], -0.18, 0.03],
  heavyDrop: [[-0.19, 1.07, 0.39], [0.36, 0.66, 0.73], 0.43, 0.14],
  whipReady: [[-0.35, 1.26, 0.07], [0.42, 1.4, -0.27], -0.04, 0.03],
  whipRight: [[-0.33, 1.12, 0.31], [0.58, 1.26, 0.38], 0.15, 0.02],
  whipLeft: [[-0.19, 1.06, 0.05], [-0.36, 1.36, 0.62], 0.12, 0.04],
  contempt: [[-0.25, 1.04, 0.13], [0.2, 1.02, 0.32], -0.12, 0],
  afraid: [[-0.09, 1.42, 0.15], [0.08, 1.42, 0.17], 0.34, 0.06],
  frustrated: [[-0.33, 1.27, 0.29], [0.34, 1.74, 0.09], 0.11, 0.02],
  relieved: [[-0.13, 1.35, 0.34], [0.12, 1.48, 0.3], 0.03, 0],
  takeProp: [[-0.37, 1.35, 0.55], [0.19, 1.1, 0.16], 0.13, 0],
  roar: [[-0.48, 1.61, 0.3], [0.57, 1.64, 0.17], -0.31, 0.04],
  idle: [[-0.2, 1.03, 0.18], [0.2, 1.03, 0.18], 0, 0],
  overhead: [[-0.25, 1.9, 0.24], [0.25, 1.9, 0.24], -0.18, 0.04],
  slam: [[-0.2, 0.88, 0.68], [0.21, 0.78, 0.72], 0.42, 0.14],
  recover: [[-0.29, 0.93, 0.28], [0.16, 0.88, 0.45], 0.3, 0],
  service: [[-0.15, 1.07, 0.35], [0.24, 1.62, 0.27], -0.04, 0],
  spinReady: [[-0.37, 1.1, 0.06], [0.41, 1.28, -0.42], -0.05, 0.02],
  spin: [[-0.42, 1.19, 0.16], [0.58, 1.28, 0.18], 0.06, 0.1],
  turn: [[-0.48, 1.15, 0.04], [0.45, 1.24, 0.05], -0.03, 0.03],
  heart: [[-0.08, 1.48, 0.42], [0.08, 1.48, 0.42], -0.03, 0],
  charge: [[-0.09, 1.4, 0.52], [0.09, 1.4, 0.52], 0.06, 0],
  stompReady: [[-0.57, 1.28, 0.09], [0.57, 1.28, 0.09], 0, 0.35],
  stomp: [[-0.43, 1.05, 0.02], [0.42, 1.05, 0.02], 0.14, 0.05],
  flipTuck: [[-0.24, 1.19, 0.39], [0.24, 1.19, 0.39], 0.13, 0.28],
  stompLand: [[-0.31, 1.09, 0.27], [0.31, 1.09, 0.27], 0.24, 0.01],
  shotReady: [[-0.25, 1.06, 0.16], [0.29, 1.55, 0.3], -0.09, 0.08],
  shotRight: [[-0.18, 1.1, 0.19], rangedWrist.shot, -0.09, 0],
  blow: [[-0.17, 1.08, 0.1], [0.07, 1.65, 0.31], 0, 0],
  pitchReady: [[-0.27, 1.31, 0.19], [0.4, 1.67, -0.4], -0.16, 0.04],
  pitch: [[-0.37, 1.21, 0.16], rangedWrist.pitch, 0.28, 0.1],
  pitchLeft: [[-0.14, 1.28, 0.75], [0.38, 1.03, 0.13], 0.16, 0.09],
  curtsy: [[-0.32, 0.88, 0.08], [0.31, 0.88, 0.08], 0.11, 0.01],
  adjust: [[-0.24, 1.76, 0.21], [0.24, 1.76, 0.21], 0.05, 0],
  arch: [[-0.41, 1.68, -0.47], [0.41, 1.68, -0.47], -0.36, 0.07],
  lookHand: [[-0.21, 1.63, 0.41], [0.31, 1.07, 0.12], 0.05, 0],
  claw: [[-0.43, 0.85, 0.7], [0.43, 0.85, 0.7], 0.36, 0.13],
  boulderBind: [[-0.51, 1.29, 0.3], [0.26, 1.08, 0.11], 0.09, 0.045],
  boulderDraw: [[-0.58, 1.55, -0.33], [0.31, 1.24, 0.17], -0.16, 0.075],
  boulderFollow: [[0.04, 1.16, 0.51], [0.36, 1.1, -0.13], 0.25, 0.11],
  drillReady: [[-0.22, 1.35, 0.41], [0.33, 1.74, -0.39], -0.13, 0.04],
  drill: [[-0.32, 1.24, 0.07], [0.26, 1.47, 0.72], 0.11, 0.08],
  menace: [[-0.31, 1.08, 0.17], [0.32, 1.04, 0.11], -0.08, 0],
  brace: [[-0.13, 0.92, 0.34], [0.13, 0.92, 0.34], 0.16, 0],
  bow: [[-0.07, 0.98, 0.17], [0.07, 0.98, 0.17], 0.31, 0],
  deepBow: [[-0.06, 0.86, 0.32], [0.06, 0.86, 0.32], 0.58, 0],
};
function setBone(mesh, a, b) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  mesh.position.copy(start).addScaledVector(direction, 0.5);
  mesh.scale.y = direction.length();
  mesh.quaternion.setFromUnitVectors(vertical, direction.normalize());
}
function interpolate(a, b, t) {
  return a.map((value, i) =>
    Array.isArray(value) ? value.map((v, j) => mix(v, b[i][j], t)) : mix(value, b[i], t)
  );
}
function boulderThrowPose(frame, claw, attack) {
  const bind = claw.cancel + 10;
  const start = attack.frame - boulderFlightFrames - 3;
  if (frame < bind) {
    return interpolate(
      poses.claw,
      poses.boulderBind,
      ease((frame - claw.cancel) / (bind - claw.cancel))
    );
  }
  if (frame < start) {
    return interpolate(poses.boulderBind, poses.boulderDraw, ease((frame - bind) / (start - bind)));
  }
  if (frame <= attack.frame) {
    const t = ease((frame - start) / (attack.frame - start));
    const u = 1 - t;
    const pose = interpolate(poses.boulderDraw, poses.boulderFollow, t);
    const from = poses.boulderDraw[0],
      to = poses.boulderFollow[0];
    const sweepOut = [-0.73, 1.8, -0.27],
      sweepForward = [-0.45, 1.76, 0.72];
    pose[0] = from.map(
      (c, j) =>
        u ** 3 * c + 3 * u * u * t * sweepOut[j] + 3 * u * t * t * sweepForward[j] + t ** 3 * to[j]
    );
    return pose;
  }
  return interpolate(
    poses.boulderFollow,
    poses.idle,
    ease((frame - attack.frame) / (attack.cancel - attack.frame))
  );
}

// Solve the elbow in the outward, downward plane while keeping both bones fixed.
function boulderArm(shoulder, elbow, wrist, side, weight) {
  const root = new THREE.Vector3(...shoulder);
  const aim = new THREE.Vector3(...wrist).sub(root);
  const upper = 0.3,
    forearm = 0.32;
  const reach = clamp(aim.length(), 0.1, upper + forearm - 0.006);
  aim.normalize();
  const pole = new THREE.Vector3(side * 0.88, -0.82, -0.27);
  pole.addScaledVector(aim, -pole.dot(aim)).normalize();
  const along = (upper ** 2 - forearm ** 2 + reach ** 2) / (2 * reach);
  const bend = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  const joint = root.clone().addScaledVector(aim, along).addScaledVector(pole, bend);
  const hand = root.addScaledVector(aim, reach);
  return [
    new THREE.Vector3(...elbow).lerp(joint, weight).toArray(),
    new THREE.Vector3(...wrist).lerp(hand, weight).toArray(),
  ];
}

function mirrorPose([left, right, pitch, knee]) {
  return [[-right[0], right[1], right[2]], [-left[0], left[1], left[2]], pitch, -knee];
}
function rangedPose(state, fallback) {
  const { p, ranged, f, mode } = state;
  const gun = p.move === 'shot';
  const ready = gun ? poses.shotReady : poses.pitchReady;
  const release = gun ? poses.shotRight : poses.pitch;
  if (!ranged) {
    const last = p.attacks[mode.n - 1];
    const end = gun && mode.soloEnd ? mode.soloEnd : last.cancel;
    const previous = mode.n === 2 ? mirrorPose(release) : release;
    return interpolate(previous, fallback, ease((f - end) / 6));
  }
  const { attack, start, end, hand } = ranged;
  const from = hand === 'left' ? mirrorPose(ready) : ready;
  const to = hand === 'left' ? mirrorPose(release) : release;
  if (gun && hand === 'left') to[3] = -0.33;
  if (f < start + 7) {
    return interpolate(start ? release : poses.idle, from, ease((f - start) / 7));
  }
  const swing = gun ? 7 : 12;
  if (f <= attack.frame) return interpolate(from, to, ease((f - attack.frame + swing) / swing));
  const settle = gun ? 0.55 : 0.82;
  return interpolate(
    to,
    poses.recover,
    settle * ease((f - attack.frame - 2) / (end - attack.frame - 2))
  );
}
function material(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: opacity === 1,
  });
}
const swordOutline = [
  [-0.036, -0.51],
  [0.036, -0.51],
  [0.038, -0.24],
  [0.115, -0.24],
  [0.086, 0.44],
  [0.012, 0.68],
  [-0.079, 0.47],
  [-0.105, -0.24],
  [-0.036, -0.24],
];
const swordRidge = [
  [0, -0.22],
  [0.015, 0.46],
  [0.012, 0.68],
];
// Display proportions estimated from the storyboard cuts, in metres.
const diagramSwordSizes = {
  15: [1.6, 0.37],
  16: [1.66, 0.33],
  21: [1.82, 0.35],
  22: [1.82, 0.35],
  23: [1.7, 0.43],
  25: [1.91, 0.52],
};
function bloodSword() {
  const shape = new THREE.Shape();
  swordOutline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const sword = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.011,
      bevelThickness: 0.009,
      bevelSegments: 1,
      steps: 1,
    }),
    material(0x86253e)
  );
  blade.position.z = -0.023;
  sword.add(blade);
  const ridge = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(
      swordRidge.map(([x, y]) => new THREE.Vector3(x, y, 0.028))
    ),
    new THREE.LineBasicMaterial({ color: 0xec859b })
  );
  sword.add(ridge);
  return sword;
}
export class StoryboardView extends AkoBackView {
  constructor(canvas, hooks = {}, provider = renderers) {
    super(canvas, provider);
    try {
      this.#buildStoryboard(canvas, hooks);
    } catch (error) {
      this.passes.dispose();
      throw error;
    }
  }
  #buildStoryboard(canvas, hooks) {
    this.resize(500, 180);
    this.optics = this.passes.optics = createOptics(this.renderer);
    this.hooks = hooks;
    this.passes.reflection = wetFloor(this.renderer, this.scene, () => [
      this.akoRig?.root,
      this.integratedEffects?.group,
      this.incoming?.root,
    ]);
    this.beam.visible = this.halo.visible = this.aimLine.visible = false;
    this.halo.geometry.dispose();
    this.halo.geometry = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
    this.beamCaps = [1, -1].map((sign) => {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1, 24, 12, 0, 2 * Math.PI, 0, Math.PI / 2),
        this.halo.material
      );
      cap.visible = false;
      this.scene.add(cap);
      return { cap, sign };
    });
    this.drillAura = new THREE.Mesh(
      new THREE.ConeGeometry(1, 1, 24),
      new THREE.MeshBasicMaterial({
        color: 0xcd426e,
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
      })
    );
    this.drillAura.visible = false;
    this.scene.add(this.drillAura);
    this.attackEffects = new AttackEffects(this.scene);
    this.motionTraces = new WeakMap();
    this.weapon = bloodSword();
    this.ako.root.add(this.weapon);
    this.prop = new THREE.Group();
    this.prop.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.48, 12), material(0x716660))
    );
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.2, 0.06, 20),
      material(0x716660)
    );
    plate.position.y = 0.25;
    this.prop.add(plate);
    for (let i = 0; i < 3; i++) {
      const wick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.028, 0.12, 8),
        material(0xe09ca7)
      );
      wick.position.set((i - 1) * 0.106, 0.33, 0);
      this.prop.add(wick);
    }
    this.ako.root.add(this.prop);
    this.aura = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), material(0x9f274e, 0.22));
    this.scene.add(this.aura);
    this.bombFragments = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      this.bombFragments.add(
        new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), material(0xbd385d, 0.72))
      );
    }
    this.scene.add(this.bombFragments);
    this.boulder = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), material(0x6c3d4e, 0.62));
    this.scene.add(this.boulder);
    this.whip = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb63059 })
    );
    this.scene.add(this.whip);
    this.blinkClouds = [];
    this.blinkFogTexture = null;
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material(0xba3151, 0.65));
    this.scene.add(this.orb);
    this.drill = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 24), material(0xa93358, 0.78));
    this.scene.add(this.drill);
    this.bombSurface = new THREE.Group();
    for (const [i, tilt] of [0.52, 1.63, 2.7].entries()) {
      const radial = new THREE.TorusGeometry(1, 0.009, 6, 48, Math.PI * (1.45 + i * 0.13));
      const arc = new THREE.Mesh(radial, material(i === 1 ? 0xba4767 : 0x963344, 0.5));
      arc.rotation.set(tilt, i * 0.65, i * 0.96);
      this.bombSurface.add(arc);
    }
    this.scene.add(this.bombSurface);
    this.shock = new THREE.LineLoop(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb9315b, transparent: true })
    );
    this.scene.add(this.shock);
    this.groundArea = new THREE.Mesh(new THREE.BufferGeometry(), material(0xb9315b, 0.17));
    this.scene.add(this.groundArea);
    this.heightEdges = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb9315b, transparent: true })
    );
    this.scene.add(this.heightEdges);
    this.actorMaterials = new Map();
    this.ako.root.traverse((node) => {
      if (node.material)
        this.actorMaterials.set(node.material, {
          opacity: node.material.opacity,
          transparent: node.material.transparent,
        });
    });
    if (typeof document !== 'undefined') this.enemyLabels = makeLabels(canvas);
  }
  releaseDummy(d) {
    this.scene.remove(d.root);
    const surfaces = new Set();
    d.root.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.material) surfaces.add(obj.material);
    });
    for (const material of surfaces) {
      material.map?.dispose();
      material.dispose();
    }
  }
  resetActors() {
    for (const d of this.dummies.values()) this.releaseDummy(d);
    this.dummies.clear();
    this.enemyLabels?.replaceChildren();
  }
  diagramBladePoint(page, [x, y]) {
    const { weapon } = this;
    const [length, width] = diagramSwordSizes[page] ?? [1.19, 0.22];
    const growth = page === 16 ? weapon.scale.y : (this.diagramGrowth ?? 1);
    return weapon.localToWorld(
      new THREE.Vector3(
        (x * width * growth) / (0.22 * weapon.scale.x),
        -0.4 + ((y + 0.4) * length * growth) / (1.19 * weapon.scale.y),
        0
      )
    );
  }
  motionTrace(state, frameAt, from, to, anchor) {
    if (!frameAt) return [];
    let cached = this.motionTraces.get(state.mode);
    if (!cached) {
      cached = new Map();
      this.motionTraces.set(state.mode, cached);
    }
    const origin = (state.cycleFrame ?? state.f) - state.f;
    const key = origin + ':' + from + ':' + to + ':' + anchor;
    if (cached.has(key)) return cached.get(key);
    const points = [];
    for (let frame = from; frame <= to; frame += 0.5) {
      const sample = frameAt(origin + frame);
      if (sample.p !== state.p || sample.f !== frame) break;
      this.pose(sample, false);
      if (anchor === 'sword') {
        if (!this.weapon.visible) break;
        points.push({
          frame,
          point: this.weapon.localToWorld(new THREE.Vector3(0.012, 0.68, 0)),
          diagram: this.diagramBladePoint(state.p.page, [0.012, 0.68]),
        });
      } else {
        points.push({
          frame,
          point: this.ako.arms[anchor].hand.getWorldPosition(new THREE.Vector3()),
        });
      }
    }
    this.pose(state, false);
    cached.set(key, points);
    return points;
  }
  // The diagram describes the last completed 3D sample. Read its world
  // transforms without advancing the mixer or altering an interpolated frame.
  diagramPose(sample, page = sample?.p.page) {
    const rig = this.akoRig;
    const fx = this.integratedEffects;
    if (!rig?.mapPose || !this.topState) return this.proxyDiagramPose(sample, page);
    const state = this.topState,
      actor = state.actor;
    const pose = rig.mapPose();
    pose.frame = state.f;
    pose.opacity = pose.visible ? bodyFill(rig.model) : 0;
    pose.visible = pose.visible && pose.opacity > 0 && !state.akoHidden;
    pose.facing = actor.torsoYaw ?? actor.yaw;
    const world = (o) => o.getWorldPosition(new THREE.Vector3());
    const inc = this.incoming.root;
    pose.incoming = { ...world(inc), yaw: inc.rotation.y };
    const pools = fx?.modelPools;
    const active = (id) => (pools?.get(id) ?? []).filter((o) => o.container.visible);
    pose.sword = pose.blade = pose.tray = null;
    const edge = active('BloodSword')[0];
    const socket = edge?.sockets.get('bloodswordtip');
    if (socket) {
      const base = world(edge.container),
        tip = world(socket),
        axis = tip.clone().sub(base);
      if (axis.lengthSq() > 0.00001) {
        const side = new THREE.Vector3(1, 0, 0).transformDirection(edge.container.matrixWorld);
        // Keep the compact silhouette; the grip and point are the exact
        // rendered sockets. Local +X follows the roll of the blade.
        const edgeAt = ([x, y]) => {
          const t = (y + 0.4) / 1.08;
          return base
            .clone()
            .addScaledVector(axis, t)
            .addScaledVector(side, ((x - 0.012 * t) * axis.length()) / 1.08);
        };
        pose.sword = [base, tip];
        pose.blade = { perimeter: swordOutline.map(edgeAt), ridge: swordRidge.map(edgeAt) };
      }
    }
    const visible = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };
    pose.orbs = [];
    if (pools) {
      for (const key of ['BloodOrbIdle', 'BloodOrbPressure', 'BloodOrbThrown']) {
        for (const item of active(key)) {
          if (!visible(item.container)) continue;
          const p = world(item.container);
          if (pose.orbs.length < 6 && !pose.orbs.some((o) => o.at.distanceToSquared(p) < 0.0001))
            pose.orbs.push({ at: p, idle: key === 'BloodOrbIdle' });
        }
      }
    }
    const drawn = rig.top ?? {};
    for (const prop of drawn.props ?? []) {
      if (!visible(prop.container)) continue;
      if (prop.kind === 'BloodOrbIdle' && pose.orbs.length < 6)
        pose.orbs.push({ at: world(prop.container), idle: true });
      if (prop.kind === 'AkoParasol') {
        const find = (name) => [...prop.sockets].find(([key]) => key.includes(name))?.[1];
        const start = find('grip'),
          end = find('axis');
        if (start && end) pose.parasol = [world(start), world(end)];
      }
    }
    if (state.p.page === 29 && drawn.lamp) {
      const { center, wicks, span } = drawn.lamp;
      pose.tray = {
        rim: Array.from({ length: 20 }, (_, i) => {
          const t = (i * Math.PI) / 10;
          return { x: center.x + span * Math.cos(t), z: center.z + span * Math.sin(t) };
        }),
        candles: wicks,
      };
    }
    const whip = drawn.whip?.();
    if (whip?.orb) pose.orbs.push({ at: whip.orb, idle: false });
    if (whip?.line) pose.lash = whip.line;
    pose.flow = drawn.flow;
    pose.strokes = drawn.strokes;
    return pose;
  }
  diagramTrails() {
    const s = this.topState,
      fx = this.integratedEffects;
    if (!s || !fx) return this.proxyDiagramTrails();
    const trails = [];
    for (const stroke of fx.melee?.pool ?? []) {
      if (!stroke.visible || !stroke.topArc?.length || !(stroke.userData.life > 0.03)) continue;
      // Stroke arrays are replaced by the 3D emitter each draw. Keep the
      // endpoint even if the final segment is shorter than one screen pixel.
      const arc = stroke.topArc;
      const points = arc.filter((p, i) => !i || i === arc.length - 1 || i % 2 === 0);
      trails.push({ points, opacity: Math.min(1, stroke.userData.life), live: true });
    }
    if (trails.length || s.meleeTake || (s.imported && s.imported.kind !== 'ranged')) return trails;
    return this.proxyDiagramTrails();
  }

  proxyDiagramPose(sample, page = sample?.p.page) {
    if (sample) this.pose(sample, false);
    const { root, head, arms, legs } = this.ako;
    const local = (object, x, y, z) => object.localToWorld(new THREE.Vector3(x, y, z));
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(root.quaternion);
    const weapon = this.weapon;
    let blade = null,
      tray = null;
    if (weapon.visible && this.diagramGrowth !== 0) {
      const outlinePoint = (point) => this.diagramBladePoint(page, point);
      blade = { perimeter: swordOutline.map(outlinePoint), ridge: swordRidge.map(outlinePoint) };
    } else if (page === 24 && this.transferScale > 0) {
      const hand = arms[1].hand;
      const point = ([x, y]) =>
        local(
          hand,
          x * 0.42 * this.transferScale,
          (y + 0.4) * this.transferScale,
          (y + 0.4) * this.transferScale
        );
      blade = { perimeter: swordOutline.map(point), ridge: swordRidge.map(point) };
    }
    if (this.prop.visible) {
      const radius = 0.37;
      tray = {
        rim: Array.from({ length: 20 }, (_, i) => {
          const angle = (i * Math.PI) / 10;
          return local(this.prop, radius * Math.cos(angle), 0.25, radius * Math.sin(angle));
        }),
        candles: [-0.14, 0, 0.14].map((x) => local(this.prop, x, 0.38, 0)),
      };
    }
    return {
      facing: Math.hypot(forward.x, forward.z) > 0.2 ? Math.atan2(forward.x, forward.z) : null,
      head: head.getWorldPosition(new THREE.Vector3()),
      hips: local(root, 0, 0.96, 0),
      arms: arms.map(({ upper, hand }) => [
        local(upper, 0, -0.5, 0),
        local(upper, 0, 0.5, 0),
        hand.getWorldPosition(new THREE.Vector3()),
      ]),
      feet: legs.map(({ shoe }) => shoe.getWorldPosition(new THREE.Vector3())),
      sword: weapon.visible ? [local(weapon, 0, -0.4, 0), local(weapon, 0.012, 0.68, 0)] : null,
      blade,
      tray,
    };
  }
  proxyDiagramTrails() {
    // The final path belongs to the incoming character.
    return this.attackEffects.paths.slice(0, -1).flatMap((path) => {
      if (!path.visible || path.material.opacity <= 0.04) return [];
      if (path.userData.diagramPoints)
        return [{ points: path.userData.diagramPoints, opacity: path.material.opacity }];
      const vertices = path.geometry.getAttribute('position'),
        points = [];
      for (let i = 0; i < vertices.count; i++)
        points.push({
          x: vertices.getX(i),
          y: vertices.getY(i),
          z: vertices.getZ(i),
        });
      return [{ points, opacity: path.material.opacity }];
    });
  }
  pose(state, report = true) {
    if (!state.poseFrom) {
      this.applyPose(state, report);
      return;
    }
    const { root, torso, skirt, head, arms, legs } = this.ako;
    const bones = [
      torso,
      skirt,
      head,
      ...arms.flatMap(({ upper, fore, hand, cuff }) => [upper, fore, hand, cuff]),
      ...legs.flatMap(({ upper, lower, shoe }) => [upper, lower, shoe]),
    ];
    this.applyPose(state.poseFrom, false);
    const rotation = root.quaternion.clone();
    const from = bones.map((bone) => [
      bone.position.clone(),
      bone.quaternion.clone(),
      bone.scale.clone(),
    ]);
    this.applyPose(state, report);
    const carry = 1 - state.poseBlend;
    root.quaternion.slerp(rotation, carry);
    bones.forEach((bone, i) => {
      const [position, quaternion, scale] = from[i];
      bone.position.lerp(position, carry);
      bone.quaternion.slerp(quaternion, carry);
      bone.scale.lerp(scale, carry);
    });
  }
  applyPose(state, report) {
    const { p, actor, cut, phaseFrame, done, mode } = state;
    const fade = state.outroAlpha * (blinkStaging(state)?.bodyOpacity ?? 1);
    for (const [m, base] of this.actorMaterials) {
      const transparent = base.transparent || fade < 1;
      if (transparent !== m.transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = base.opacity * fade;
    }
    if (p.move === 'beam') {
      const body = this.ako;
      body.root.position.set(actor.x, actor.y, actor.z);
      body.root.rotation.set(0, actor.yaw, 0);
      body.head.rotation.x = 0;
      body.root.visible = true;
      this.updateAko(state.f, -actor.yaw);
      this.akoRing.visible = true;
      this.akoRing.position.set(actor.x, 0.012, actor.z);
      this.akoRing.material.opacity = state.swapped ? 0.48 : 0.9;
      this.prop.visible = false;
      this.weapon.visible = false;
      return;
    }
    const index =
      state.mode.soloEnd && state.f >= state.mode.soloEnd && !state.mode.performance
        ? p.poses.length - 1
        : cut;
    const fromSolo =
      mode.soloEnd && mode.performance && state.f >= mode.soloEnd && p.cuts[index] === mode.from;
    const priorIndex = fromSolo ? p.solo[2] : Math.max(0, index - 1);
    const a = poses[p.poses[index]],
      previous = poses[p.poses[priorIndex]];
    let pose = interpolate(previous, a, ease((phaseFrame - p.cuts[index] + 4) / 7));
    if (mode.branch !== undefined) {
      const base = poses[p.poses[mode.branch]];
      if (p.move === 'blinkWait') pose = interpolate(poses.idle, base, ease((state.f - 28) / 7));
      else
        pose = interpolate(
          state.f < 35 ? poses.charge : base,
          state.f < 35 ? base : poses.idle,
          state.f < 35 ? 0 : ease((state.f - 70) / 20)
        );
    }
    if (p.page === 21 && state.f >= p.attacks[0].frame - 3 && state.f < p.cuts[2]) {
      const hit = p.attacks[0].frame;
      pose = interpolate(poses.overhead, poses.slam, ease((state.f - hit + 3) / 3));
    }
    if (p.move === 'whip' && state.f >= p.attacks[0].frame - 7 && state.f < p.cuts[3]) {
      const { reverse, progress } = whipPhase(state.f, p.attacks[0].ticks);
      pose = interpolate(
        reverse ? poses.whipRight : poses.whipReady,
        reverse ? poses.whipLeft : poses.whipRight,
        progress
      );
    }
    let throwArmBlend = 0;
    if (p.move === 'boulder') {
      const [claw, throwAttack] = p.attacks;
      const frame = state.f;
      if (frame < claw.cancel) {
        pose = interpolate(poses.overhead, poses.claw, ease((frame - claw.frame + 7) / 7));
      } else if (mode.n > 1) {
        pose = boulderThrowPose(frame, claw, throwAttack);
        throwArmBlend =
          ease((frame - claw.cancel) / 8) *
          (1 - ease((frame - throwAttack.cancel) / (mode.end - throwAttack.cancel)));
      }
    }
    if (p.move === 'rising' && state.f < 42) {
      const swing = ease((state.f - 19) / 8);
      pose = interpolate(poses.dragSword, poses.risingBlade, swing);
    }
    if (p.move === 'triple' && state.f < 60) {
      const f = state.f;
      // Two short cycles and a longer third wind-up follow the timed impacts.
      const hit = f <= 29 ? 27 : f <= 42 ? 33 : 51;
      const lead = hit === 51 ? 8 : 3;
      const slash =
        f <= hit ? ease((f - hit + lead) / lead) : 1 - ease((f - hit) / (hit === 51 ? 9 : 3));
      pose = interpolate(poses.heavyReady, poses.heavyDrop, slash);
    }
    if (Object.hasOwn(rangedWrist, p.move)) pose = rangedPose(state, pose);
    if (p.move === 'bomb' && state.f < 75) {
      const f = state.f;
      pose =
        f < 15
          ? interpolate(poses.idle, poses.overhead, ease((f + 3) / 18))
          : f < 56
            ? interpolate(poses.overhead, poses.arch, ease((f - 15) / 31))
            : f < 66
              ? interpolate(poses.arch, poses.slam, ease((f - 56) / 10))
              : interpolate(poses.slam, poses.recover, ease((f - 66) / 9));
    }
    const intro = p.move === 'stomp';
    const flipStart = intro ? p.cuts[3] : 0;
    const landAt = intro ? p.cuts[4] : 0;
    const flipProgress = intro ? clamp((state.f - flipStart) / (landAt - flipStart)) : 0;
    if (intro && state.f >= flipStart && state.f < landAt) {
      pose = interpolate(poses.turn, poses.flipTuck, Math.sin(Math.PI * flipProgress) ** 2);
    } else if (intro && state.f >= landAt && state.f < landAt + 6) {
      pose = interpolate(poses.stompLand, pose, ease((state.f - landAt) / 6));
    }
    if (p.move === 'blinkWait' && state.f >= 30 && mode.branch === 1) {
      const tremor = Math.sin(state.f * 1.72) * 0.022;
      pose = pose.map((value, i) => (i < 2 ? [value[0] + tremor, value[1], value[2]] : value));
    }
    if (p.move === 'blinkSuccess') {
      const f = state.f;
      if (mode.follow === 'melee' && f >= 24)
        pose = interpolate(poses.dragSword, poses.risingBlade, ease((f - 44) / 7));
      else if (mode.follow === 'ranged' && f >= 24)
        pose = interpolate(poses.pitchReady, poses.pitch, ease((f - 51) / 12));
      else if (f >= 39) pose = f < 64 ? poses.blow : f < 99 ? poses.adjust : poses.service;
      else pose = interpolate(poses.charge, poses.lookHand, ease((f - 12) / 6));
    }
    if (done) pose = p.page === 20 ? poses.contempt : poses.idle;
    const [poseLeft, poseRight, pitch, knee] = pose;
    const left = [-poseLeft[0], poseLeft[1], poseLeft[2]];
    const right = [-poseRight[0], poseRight[1], poseRight[2]];
    const body = this.ako,
      f = state.f;
    body.torso.rotation.x = pitch;
    body.skirt.rotation.x = pitch * 0.32;
    body.head.rotation.x = pitch * 0.56;
    body.head.rotation.y = 0;
    body.head.position.z = 0.26 * pitch;
    for (const [i, poseWrist] of [left, right].entries()) {
      const side = i ? -1 : 1,
        shoulder = [side * 0.165, 1.49, pitch * 0.09],
        arm = body.arms[i];
      let wrist = poseWrist;
      let elbow = [
        mix(shoulder[0], wrist[0], 0.55) + side * 0.059,
        mix(shoulder[1], wrist[1], 0.56) - 0.048,
        mix(shoulder[2], wrist[2], 0.55) - 0.043,
      ];
      if (throwArmBlend > 0)
        [elbow, wrist] = boulderArm(shoulder, elbow, wrist, side, throwArmBlend);
      setBone(arm.upper, shoulder, elbow);
      setBone(arm.fore, elbow, wrist);
      arm.hand.position.fromArray(wrist);
      arm.cuff.position.fromArray(wrist);
      const swing = Math.abs(knee);
      const lift = (knee < 0 ? i === 0 : i === 1) ? swing : swing * 0.28,
        foot = [side * 0.13, 0.08 + lift, side * 0.07 + lift * 0.5],
        leg = body.legs[i];
      const hip = [side * 0.13, 0.95, 0],
        mid = [side * 0.13, 0.48 + lift * 0.62, lift * 0.64];
      setBone(leg.upper, hip, mid);
      setBone(leg.lower, mid, foot);
      leg.shoe.position.fromArray(foot);
    }
    const attack = p.attacks[mode.n > 1 && f >= p.attacks[0].cancel ? 1 : 0];
    const turning = p.page === 22 || p.page === 33;
    const spin = turning ? 2 * Math.PI * ease((f - (attack?.frame ?? 0) + 5) / 20) : 0;
    let rotation = actor.yaw + spin;
    if (p.move === 'shot' && state.ranged?.hand === 'left') {
      const progress = clamp(
        (f - state.ranged.start) / (state.ranged.attack.frame - state.ranged.start)
      );
      rotation += Math.PI * Math.sin(Math.PI * progress) ** 2;
    }
    if (p.move === 'liberation') rotation = 2 * Math.PI * ease((f - 70) / 40);
    body.root.rotation.set(0, rotation, 0);
    const flipAngle = -2 * Math.PI * ease(flipProgress);
    if (flipProgress > 0 && flipProgress < 1) body.root.rotateX(flipAngle);
    this.prop.visible = p.move === 'liberation' && f >= 40 && !state.done;
    this.prop.position.set(left[0], left[1] + 0.14, left[2] + 0.12);
    this.prop.rotation.z = f >= 70 ? 0.13 : -0.23;
    const wink =
      (p.move === 'liberation' && f >= 15 && f < 27) ||
      (p.move === 'blinkSuccess' && f >= 102 && f < 111) ||
      ([18, 21, 26, 27, 28, 32].includes(p.page) &&
        !done &&
        cut === p.sections.length - 1 &&
        f % 36 < 9);
    body.eyes[0].scale.y = wink ? 0.1 : p.move === 'blinkWait' && mode.branch === 0 ? 0.42 : 0.75;
    body.root.position.set(actor.x, actor.y, actor.z);
    if (flipProgress > 0 && flipProgress < 1) {
      // Keep the pelvis over the shared actor position while the rig turns around it.
      body.root.position.add(hipPivot).sub(hipPivot.clone().applyQuaternion(body.root.quaternion));
    }
    if (report && intro) {
      const head = body.head.getWorldPosition(new THREE.Vector3());
      const feet = body.legs.map((leg) => leg.shoe.getWorldPosition(new THREE.Vector3()).y);
      Object.assign(this.canvas.dataset, {
        introFlipDegrees: ((flipAngle * 180) / Math.PI).toFixed(3),
        introHeadY: head.y.toFixed(3),
        introHeadForward: (
          (head.x - actor.x) * Math.sin(rotation) +
          (head.z - actor.z) * Math.cos(rotation)
        ).toFixed(3),
        introLowFootY: Math.min(...feet).toFixed(3),
        introHighFootY: Math.max(...feet).toFixed(3),
      });
    } else if (report) {
      for (const key of [
        'introFlipDegrees',
        'introHeadY',
        'introHeadForward',
        'introLowFootY',
        'introHighFootY',
      ])
        delete this.canvas.dataset[key];
    }
    body.root.visible = fade > 0;
    this.akoRing.visible = body.root.visible;
    this.akoRing.position.set(actor.x, 0.012, actor.z);
    this.akoRing.material.opacity = state.swapped ? 0.48 : 0.9;
    this.heart.visible =
      (p.page === 20 && f < 34) || (p.move === 'liberation' && f >= 12 && f < 40);
    this.heart.position.set(
      p.move === 'liberation' ? 0.2 : 0,
      p.move === 'liberation' ? 1.88 : 1.44,
      0.53
    );
    this.heart.scale.setScalar(mix(0.38, 1.05, ease(f / 19)));
    this.charge.visible = p.page === 20 && f >= 20;
    const rising = p.move === 'rising',
      triple = p.move === 'triple';
    const reform = p.move === 'blinkExpiry' && f >= 15 && f < 90;
    this.transferScale = p.page === 24 ? Math.sqrt(1 - ease(f / 10)) : 0;
    this.diagramGrowth =
      p.page === 25
        ? 0.25 + 0.75 * ease(f / 9)
        : p.page === 21
          ? f < 9
            ? 0
            : 0.28 + 0.72 * ease((f - 9) / 6)
          : 1;
    this.weapon.visible =
      (p.page === 21 && f < 77) ||
      (p.page === 22 && f <= p.segments.find((s) => s.performance).start) ||
      (rising && f < 42) ||
      (triple && f < 60) ||
      reform ||
      (p.move === 'blinkSuccess' && mode.follow === 'melee' && f >= 24);
    this.weapon.traverse((o) => {
      if (o.material) {
        const opacity = reform ? ease((f - 15) / 20) : 1;
        if (o.material.transparent !== opacity < 1) {
          o.material.transparent = opacity < 1;
          o.material.needsUpdate = true;
        }
        o.material.opacity = opacity;
      }
    });
    if (rising || triple) {
      const grip = new THREE.Vector3(...right);
      const blade = new THREE.Vector3(
        rising ? -mix(-0.48, 0.53, ease((f - 19) / 8)) : -0.28,
        triple
          ? mix(0.72, -0.9, ease((1.86 - right[1]) / 1.2))
          : mix(-0.85, 0.72, ease((f - 19) / 8)),
        0.54
      ).normalize();
      this.weapon.position.copy(grip).addScaledVector(blade, 0.4 * (triple ? 1.46 : 1.2));
      this.weapon.quaternion.setFromUnitVectors(vertical, blade);
      this.weapon.scale.set(1.35, triple ? 1.46 : 1.2, 1.15);
    } else {
      this.weapon.scale.set(1, 1, 1);
      this.weapon.rotation.set(pitch * 1.8 + 0.72, 0, p.page === 22 ? 1.12 : 0.19);
      const grip = new THREE.Vector3(...right);
      const handOffset = new THREE.Vector3(0, -0.43, 0).applyQuaternion(this.weapon.quaternion);
      this.weapon.position.copy(grip).sub(handOffset);
      if (p.page === 21 && f >= p.attacks[0].frame - 3 && f < 36) {
        const drop = ease((f - p.attacks[0].frame + 3) / 3);
        this.weapon.position.lerp(plantedSword, drop);
        this.weapon.quaternion.slerp(plantedRotation, drop);
      }
      if (reform) this.weapon.scale.setScalar(mix(0.14, 1, ease((f - 15) / 20)));
    }
  }
  beamEffects({ form, actor, target, f }) {
    const direction = new THREE.Vector3(Math.sin(actor.yaw), 0, Math.cos(actor.yaw));
    if (form?.active) {
      const { center, altitude, depth, radius } = form;
      const origin = new THREE.Vector3(center.x, altitude, center.z);
      const length = depth - 2 * radius;
      this.halo.visible = length > 0.001;
      this.halo.position.copy(origin).addScaledVector(direction, depth / 2);
      this.halo.scale.set(radius, Math.max(0.001, length), radius);
      this.halo.quaternion.setFromUnitVectors(vertical, direction);
      this.halo.material.opacity = (0.32 * form.alpha) / 0.84;
      for (const { cap, sign } of this.beamCaps) {
        cap.visible = true;
        cap.position.copy(this.halo.position).addScaledVector(direction, (sign * length) / 2);
        cap.scale.setScalar(radius);
        cap.quaternion.setFromUnitVectors(vertical, direction.clone().multiplyScalar(sign));
      }
      this.beam.visible = true;
      this.beam.position.copy(this.halo.position);
      this.beam.scale.set(1, depth, 1);
      this.beam.quaternion.copy(this.halo.quaternion);
      this.beam.material.opacity = (0.92 * form.alpha) / 0.84;
    }
    this.aimLine.visible = f < 26;
    if (this.aimLine.visible) {
      const start = new THREE.Vector3(actor.x, 0.025, actor.z);
      const distance = Math.hypot(target.x - actor.x, target.z - actor.z);
      this.aimLine.geometry.setFromPoints([
        start,
        start.clone().addScaledVector(direction, distance),
      ]);
      this.aimLine.computeLineDistances();
    }
  }
  paintBlinkFog(stage) {
    const fog = stage?.fog;
    for (const sprite of this.blinkClouds) sprite.visible = false;
    if (!fog?.length) return;
    this.blinkFogTexture ??= makeBlinkFog();
    fog.forEach(({ point, kind, opacity, size, phase }, index) => {
      if (!this.blinkClouds[index]) {
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.blinkFogTexture,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          })
        );
        this.blinkClouds[index] = sprite;
        this.scene.add(sprite);
      }
      const sprite = this.blinkClouds[index];
      sprite.position.set(point.x, (point.y ?? 0) + 1 + phase * 0.16, point.z);
      sprite.scale.set(size, size * (kind === 'arrival' ? 1.2 : 1.05), 1);
      sprite.material.opacity = opacity;
      sprite.material.rotation = (index === 0 ? 1 : -1) * phase * 0.28;
      sprite.visible = opacity > 0.012;
    });
  }
  effects(state, display) {
    const { p, form, actor, target, attack, f } = state;
    this.beam.visible = this.halo.visible = this.aimLine.visible = false;
    for (const { cap } of this.beamCaps) cap.visible = false;
    this.drillAura.visible = false;
    if (p.move === 'beam') this.beamEffects(state);
    this.orb.visible = false;
    this.boulder.visible = false;
    this.whip.visible = false;
    const enemyShot = state.blink?.projectile;
    this.orb.material.color.setHex(enemyShot ? 0xb56a30 : 0xba3151);
    if (enemyShot) {
      this.orb.visible = true;
      this.orb.scale.setScalar(enemyShot.radius);
      this.orb.position.set(enemyShot.center.x, enemyShot.altitude, enemyShot.center.z);
      this.orb.material.opacity = 0.78;
    }
    this.drill.visible = false;
    this.bombSurface.visible = false;
    this.aura.visible = p.move === 'liberation' && f >= 110 && f < 150;
    if (this.aura.visible) {
      this.aura.position.set(actor.x, 1, actor.z);
      const growth = ease((f - 110) / 22);
      this.aura.scale.set(mix(0.25, 1.45, growth), mix(0.8, 2.1, growth), mix(0.25, 1.45, growth));
      this.aura.material.opacity = 0.3 * (1 - ease((f - 137) / 13));
    }
    const stage = blinkStaging(state);
    const wisps = stage?.authoredMist && this.integratedEffects ? { ...stage, fog: [] } : stage;
    this.paintBlinkFog(this.hooks.fog ? this.hooks.fog(this, wisps, state) : wisps);
    const bomb = state.bomb;
    if (bomb) {
      this.orb.visible = true;
      this.orb.scale.setScalar(bomb.radius);
      this.orb.position.set(bomb.x, bomb.y, bomb.z);
      this.orb.material.opacity = bomb.formed ? 0.25 : 0.16;
      this.bombSurface.visible = true;
      this.bombSurface.position.copy(this.orb.position);
      this.bombSurface.scale.setScalar(bomb.radius + 0.007);
      this.bombSurface.rotation.set(f * 0.038, f * 0.052, f * 0.026);
    }
    const impact = p.move === 'bomb' && form?.active && f < form.frame + 8;
    this.bombFragments.visible = Boolean(bomb || impact);
    if (this.bombFragments.visible) {
      const t = impact ? clamp((f - form.frame) / 8) : 0;
      const center = bomb ?? form.center;
      this.bombFragments.children.forEach((part, i) => {
        const a = (i * Math.PI) / 6 + f * 0.16;
        const r = bomb ? bomb.radius * (1.06 + Math.sin(f * 0.16 + i) * 0.17) : mix(1.3, 3.8, t);
        const y = bomb
          ? bomb.y + 0.74 * r * Math.sin(a + i)
          : 0.18 + 2.1 * Math.sin(Math.PI * t + 0.32) * (1 - (i % 3) * 0.2);
        part.position.set(
          center.x + r * Math.cos(a),
          Math.max(0.08, y),
          center.z + r * Math.sin(a)
        );
        part.scale.setScalar(bomb ? 0.52 : 1.6 * (1 - t) + 0.25);
        part.rotation.set(f * 0.07, a, 0);
        part.material.opacity = bomb ? 0.58 : 0.72 * (1 - t);
      });
    }
    if (!display?.volumeOnly && form?.type === 'cube' && form.active) {
      this.boulder.visible = true;
      this.boulder.position.set(form.center.x, form.center.y, form.center.z);
      this.boulder.rotation.y = actor.yaw + form.age;
      this.boulder.material.opacity = (1 - form.age) * 0.14;
    }
    if (!display?.volumeOnly && form?.type === 'drill' && form.active) {
      this.drill.visible = true;
      this.drill.position.set(form.center.x, form.center.y, form.center.z);
      const forward = new THREE.Vector3(form.axis.x, form.axis.y, form.axis.z);
      this.drill.quaternion.setFromUnitVectors(vertical, forward);
      this.drill.rotateY(f * 0.28);
      this.drill.material.opacity = form.alpha;
      const envelope = drillEnvelope(form);
      this.drillAura.visible = true;
      this.drillAura.position.set(envelope.center.x, envelope.center.y, envelope.center.z);
      this.drillAura.quaternion.copy(this.drill.quaternion);
      this.drillAura.scale.set(envelope.radius, envelope.depth, envelope.radius);
      this.drillAura.material.opacity = (0.24 * form.alpha) / 0.85;
    }
    if (form?.type === 'shot' && form.active) {
      this.orb.visible = true;
      const size = form.hand
        ? mix(0.16, form.radius * 0.48, ease(form.age / 0.55))
        : form.radius * 0.68;
      this.orb.scale.setScalar(size);
      this.orb.position.set(form.center.x, form.altitude ?? 1.34, form.center.z);
      this.orb.material.opacity = form.alpha;
    }
    const windup = state.ranged;
    const charging = windup && f >= windup.start + 7 && f < windup.attack.frame;
    if (charging || (!attack && p.move === 'boulder' && f > 5)) {
      const wrist = this.ako.arms[windup?.hand === 'left' ? 0 : 1].hand.getWorldPosition(
        new THREE.Vector3()
      );
      const local = f - (windup?.start ?? 0);
      this.orb.visible = true;
      this.orb.scale.setScalar((p.move === 'shot' ? 0.13 : 0.33) * ease(local / 20));
      this.orb.position.copy(wrist);
      this.orb.material.opacity = 0.48;
    }
    this.shock.visible =
      Boolean(form?.active) &&
      p.move !== 'beam' &&
      !['shot', 'drill', 'target'].includes(form?.type);
    this.groundArea.visible = this.shock.visible;
    this.heightEdges.visible = this.shock.visible && Boolean(form?.height) && form.type === 'box';
    if (!this.shock.visible) return;
    const points = ringPoints(form);
    const ground = points.map((v) => new THREE.Vector3(v.x, 0.035, v.z));
    updateGeometry(this.shock, { points: ground });
    this.shock.material.opacity = form.alpha;
    const faces = THREE.ShapeUtils.triangulateShape(
      points.map((v) => new THREE.Vector2(v.x, v.z)),
      []
    );
    updateGeometry(this.groundArea, { points: ground, indices: faces.flat() });
    this.groundArea.material.opacity = 0.135 * form.alpha;
    if (this.heightEdges.visible) {
      const top = points.map((v) => new THREE.Vector3(v.x, form.height, v.z));
      const edges = top.flatMap((v, i) => [ground[i], v, v, top[(i + 1) % top.length]]);
      updateGeometry(this.heightEdges, { points: edges });
      this.heightEdges.material.opacity = 0.48 * form.alpha;
    }
  }
  cutsceneCamera(f, actor = { x: 0, z: 0 }) {
    const camera = this.camera;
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
    Object.assign(this.canvas.dataset, {
      cameraOwner: 'cutscene',
      cameraShot: String(f < 40 ? 1 : f < 70 ? 2 : f < 110 ? 3 : 4),
    });
  }
  setBlinkFieldCamera({ from, to }) {
    // Frame the start, attacker and destination together through the counter.
    const center = new THREE.Vector3((from.x + to.x) / 2, 1.1, (from.z + to.z) / 2);
    const span = Math.hypot(to.x - from.x, to.z - from.z);
    const distance = Math.max(
      11,
      (span * 0.66) / this.camera.aspect / Math.tan((this.camera.fov * Math.PI) / 360)
    );
    this.camera.clearViewOffset();
    this.camera.position.copy(center).add(new THREE.Vector3(-distance, distance * 0.38, 0));
    this.camera.lookAt(center);
    this.camera.updateMatrixWorld();
    this.reportBlinkCamera('blink-field');
  }
  reportBlinkCamera(shot) {
    const { x, y, z } = this.camera.position;
    Object.assign(this.canvas.dataset, {
      cameraOwner: 'ako',
      cameraShot: shot,
      cameraX: x.toFixed(3),
      cameraY: y.toFixed(3),
      cameraZ: z.toFixed(3),
    });
  }
  blendBlinkCamera(encounter, frame) {
    const target = this.camera.position.clone();
    const orientation = this.camera.quaternion.clone();
    const view = this.camera.view?.enabled ? { ...this.camera.view } : null;
    this.setBlinkFieldCamera(encounter);
    if (frame === 0) return;
    const progress = ease(frame / 16);
    this.camera.position.lerp(target, progress);
    this.camera.quaternion.slerp(orientation, progress);
    if (view)
      this.camera.setViewOffset(
        view.fullWidth,
        view.fullHeight,
        view.offsetX * progress,
        view.offsetY * progress,
        view.width,
        view.height
      );
    this.camera.updateMatrixWorld();
    this.reportBlinkCamera('blink-transition');
  }

  paint(state, frameAt, impacts = [], phase = 'present') {
    resetPartner(this);
    this.integratedEffects?.layers?.resetCamera();
    state = withAttack(poseState(state));
    this.topState = state.live ? null : state;
    if (this.akoRig) this.akoRig.top = this.topState ? { strokes: [] } : null;
    if (state.imported?.kind === 'sk2') {
      // A seek to 8F must resolve exactly the same start as a normal replay.
      const combat = state.live?.combat,
        first = combat ? null : state.f === 0 ? state : frameAt?.(0);
      const from =
        (combat?.motion ?? combat?.outgoing)?.entryFrom ??
        (state.cycleFrame != null ? first?.incoming : first?.actor);
      state = { ...state, entryFrom: from && { x: from.x, z: from.z } };
    }
    if ((state.imported || state.meleeTake) && frameAt) {
      const get = frameAt;
      frameAt = (f) => withAttack(poseState(get(f)));
    }
    if (!this.lease.current()) return;
    const { p, actor, f, incoming, swapped, swapAge, enemies, hits, contact } = state;
    if (this.contactBeat?.zoom > 1) this.camera.updateProjectionMatrix();
    this.contactBeat = contactBeat(state, frameAt);
    const highlighted = visibleHitEnemies(state);
    const cutsceneActive = p.move === 'liberation' && !state.done;
    const ids = enemies.map((e) => e.id);
    if ([...this.dummies.keys()].some((id) => !ids.includes(id))) this.resetActors();
    this.pose(state);
    const action = state.incomingAction ?? 0;
    const stride = Math.sin(action * Math.PI);
    this.incoming.root.position.set(
      incoming.x,
      0,
      incoming.z + (state.cycleFrame === undefined ? 0.7 * action : 0)
    );
    this.incoming.root.rotation.y = incoming.yaw + 0.8 * stride;
    this.incoming.root.scale.set(1 - 0.06 * stride, 1 - 0.12 * stride, 1 + 0.12 * stride);
    this.incoming.material.color.setHex(state.pilot === 'verina' ? 0x718849 : 0x3c89b9);
    this.incoming.footprint.material.color.copy(this.incoming.material.color);
    if (state.akoHidden) {
      this.ako.root.visible = false;
      this.akoRing.visible = false;
    }
    const entryMotion = p.page === 18;
    if (entryMotion) this.akoRig?.update(state);
    const parasol =
      entryMotion && !state.imported ? this.integratedEffects?.parasolPlacement(state) : null;
    this.swapEntry.position.copy(this.incoming.root.position);
    this.updateSwapEntry(swapAge + 18, swapped);
    if (state.entrySupport) {
      this.incoming.root.visible = true;
      this.swapEntry.visible = false;
    }
    if (p.move === 'outro') {
      this.incoming.root.visible = true;
      this.swapEntry.visible = false;
    }
    for (const e of enemies) {
      let dummy = this.dummies.get(e.id);
      // An ID can be reused by a different opponent when the same view is leased.
      if (!dummy || dummy.radius !== e.r || dummy.height !== e.h) {
        if (dummy) this.releaseDummy(dummy);
        dummy = this.makeDummy(e.r, e.h, '');
        dummy.radius = e.r;
        this.dummies.set(e.id, dummy);
        this.scene.add(dummy.root);
      }
      dummy.root.visible = !cutsceneActive;
      dummy.root.position.set(
        e.x,
        (e.y ?? 0) + (highlighted.has(e.id) && state.form?.active ? 0.035 * Math.sin(f * 0.73) : 0),
        e.z
      );
      dummy.root.rotation.y =
        e.yaw ??
        (state.blink?.attacker.id === e.id
          ? state.blink.attacker.yaw
          : state.pursuit
            ? Math.PI
            : Math.PI + actor.yaw);
      if (e.id === 'A') {
        const stride = p.move === 'beam' ? Math.sin((f * Math.PI) / 20) * 0.1 : 0;
        dummy.limbs[0].rotation.x = stride;
        dummy.limbs[1].rotation.x = -stride;
      }
      const hit = highlighted.has(e.id),
        past = contact?.past.has(e.id);
      dummy.material.color.setHex(hit ? 0xb85a70 : past ? 0x92799d : 0x98a0a9);
      const cue = this.contactBeat.hits.find((h) => h.id === e.id);
      dummy.material.emissive.setHex(hit ? 0x38101b : 0);
      if (hit && cue) {
        const peak = [0.97, 0.76, 0.28, 0.11, 0.04, 0][Math.floor(cue.age)];
        dummy.material.emissive.lerp(
          (this.impactTint ??= new THREE.Color(0xcc454b)),
          peak * (0.38 + 0.6 * cue.strength)
        );
      }
      dummy.footprint.material.color.copy(dummy.material.color);
    }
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
    if (this.e31BaseLens != null) {
      this.camera.clearViewOffset();
      this.camera.fov = this.e31BaseLens;
      this.e31BaseLens = null;
      this.camera.updateProjectionMatrix();
      this.canvas.dataset.cameraShot = '';
    }
    if (!this.hooks.camera && !state.live && !swapped && replayShot31(this, state)) {
    } else if (cutsceneActive) this.cutsceneCamera(f, actor);
    else if (!this.hooks.camera && state.counter && (state.target.y ?? 0) > 3) {
      const target = state.target;
      const top = target.y + target.h + 0.4;
      const center = new THREE.Vector3(
        (actor.x + target.x) / 2,
        (actor.y + top) / 2,
        (actor.z + target.z) / 2
      );
      const distance = ((top - actor.y) / (2 * Math.tan((this.camera.fov * Math.PI) / 360))) * 1.25;
      this.camera.clearViewOffset();
      this.camera.position
        .copy(center)
        .add(new THREE.Vector3(-distance, distance * 0.12, -distance * 0.28));
      this.camera.lookAt(center);
      this.camera.updateMatrixWorld();
      this.canvas.dataset.cameraOwner = 'ako';
      this.canvas.dataset.cameraShot = 'counter-height';
    } else if (
      !this.hooks.camera &&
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
        this.updateCamera(
          false,
          bounds.filter((_, i) => ids.has(enemies[i]?.id)),
          0,
          { side: -3.9, back: 2.8, height: 1.99 }
        );
        if (u > 0) this.blendBlinkCamera(state.blink, (1 - u) * 16);
        else this.canvas.dataset.cameraShot = '';
      } else this.setBlinkFieldCamera(state.blink);
      if (swapped) this.canvas.dataset.cameraOwner = 'incoming';
      const controlled = (swapped ? this.incoming : this.ako).root.position.clone();
      controlled.y += swapped ? 0.875 : 0.95;
      this.canvas.dataset.controlledScreenX = ((controlled.project(this.camera).x + 1) / 2).toFixed(
        4
      );
    } else if (
      !this.hooks.camera &&
      !state.live &&
      !state.practice &&
      p.move === 'blinkSuccess' &&
      state.chainEncounter
    ) {
      // Frame the actual landing on the same side of the field. Avoid aiming
      // through the boss or following a one-frame change of attack heading.
      // All inputs belong to this frame so scrubbing is deterministic.
      const c = this.camera,
        encounter = state.chainEncounter,
        { from, to, attacker } = encounter;
      this.setBlinkFieldCamera(encounter);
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
        this.reportBlinkCamera(u < 1 ? 'blink-transition' : 'counter-rear');
      }
      const controlled = this.ako.root.position.clone();
      controlled.y += 0.95;
      this.canvas.dataset.controlledScreenX = ((controlled.project(c).x + 1) / 2).toFixed(4);
    } else if (
      p.move === 'blinkWait' &&
      state.blink &&
      f >= state.blink.start &&
      !swapped &&
      !this.hooks.camera
    ) {
      this.setBlinkFieldCamera(state.blink);
    } else if (state.pursuit) {
      const h = state.pursuit.height,
        d = state.pursuit.distance;
      const center = new THREE.Vector3(actor.x / 2, h * 0.48 + 0.52, d / 2);
      const spread = Math.max(10, d * 0.74, h * 1.65);
      this.camera.clearViewOffset();
      this.camera.position
        .copy(center)
        .add(new THREE.Vector3(-spread, spread * 0.27, -spread * 0.34));
      this.camera.lookAt(center);
      this.camera.updateMatrixWorld();
      this.canvas.dataset.cameraOwner = 'ako';
      this.canvas.dataset.cameraShot = 'pursuit';
    } else {
      const bomb = state.bomb;
      const rise = bomb ? ease(bomb.radius / 1.75) * (1 - bomb.flight) : 0;
      const portrait = p.move === 'blinkWait' || p.move === 'blinkExpiry';
      const counterView = state.blink?.success || p.move === 'blinkSuccess';
      const profile = counterView
        ? { side: -2.15, back: -3.35, height: 2.35, yaw: actor.yaw }
        : state.cycleFrame !== undefined
          ? { side: -3.85, back: -2.8, height: 2.4 }
          : p.page === 18 || p.guide
            ? { side: -4.05, back: -1.65, height: 2.75 }
            : portrait
              ? { side: -3.9, back: 2.8, height: 1.99 }
              : p.page === 19
                ? { side: -4.55, back: -2.4, height: 2.5 }
                : p.page === 28 && state.form?.active
                  ? { side: -4.3, back: -4.4, height: 3.2 }
                  : [22, 23, 24, 25, 26, 27, 29, 30, 31].includes(p.page)
                    ? { side: -3.85, back: -2.65, height: 2.24 }
                    : {};
      if (p.move === 'boulder' && state.mode.n > 1 && f >= 36 && f < 74) {
        const reveal = ease((f - 36) / 12) * (1 - ease((f - 62) / 12));
        profile.side = mix(profile.side ?? -3.85, -1.95, reveal);
        profile.back = mix(profile.back ?? -2.65, -4.18, reveal);
      }
      const shape = state.form;
      if (shape?.active && (p.page === 28 || p.page === 32)) {
        const r = shape.radius,
          { x, z } = shape.center,
          h = p.page === 32 ? r : r * 2;
        bounds.push(
          new THREE.Box3(new THREE.Vector3(x - r, 0, z - r), new THREE.Vector3(x + r, h, z + r))
        );
      }
      const melee = [18, 21, 22, 23, 24, 25, 33].includes(p.page) || p.guide;
      const showsEntryLine = p.page === 18 || (p.page === 19 && state.cycleFrame !== undefined);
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
      if ((bomb || (shape?.active && [28, 32].includes(p.page))) && state.cycleFrame !== undefined)
        cameraBounds.push(bounds.at(-1));
      if (
        !swapped &&
        !state.blink &&
        !state.chainEncounter &&
        !state.practice &&
        !counterView &&
        !portrait &&
        !this.hooks.camera &&
        p.page >= 19 &&
        p.page !== 29
      ) {
        profile.nearScale = melee ? 0.853 : 0.92;
        profile.framing = 0.923;
        // Frame the tracked opponent and the action volume. Off-axis
        // spectators no longer control the distance of the lens.
        const close = [21, 22, 23, 24, 25].includes(p.page);
        if (close || [19, 20, 26, 27, 30, 31].includes(p.page)) {
          const cycling = state.cycleFrame !== undefined;
          const height = close ? 2.35 : 2.64;
          profile.side = close ? -3.84 : (profile.side ?? -4.0);
          profile.back = close ? -2.81 : (profile.back ?? -2.87);
          profile.height = height;
          // Reserve the rightmost lane for the two swap portraits.
          profile.anchorX = close ? 0.287 : p.page === 19 ? 0.274 : 0.324;
          profile.sightline = enemies;
          const highArc = p.page === 22 || p.page === 23;
          profile.nearScale = highArc
            ? 1.44
            : close
              ? 1.29
              : p.page === 31
                ? 1.42
                : p.page === 30
                  ? 1.65
                  : [26, 27].includes(p.page)
                    ? 1.54
                    : 1.35;
          profile.anchorY = highArc
            ? 0.59
            : close
              ? 0.618
              : [26, 27].includes(p.page)
                ? 0.624
                : p.page === 30
                  ? 0.65
                  : 0.55;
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
      let lift = rise * (swapped ? 0.42 : 0.97) + (p.page === 28 && shape?.active ? 1.1 : 0);
      const automatic =
        (!swapped || [25, 28, 32].includes(p.page)) &&
        !state.blink &&
        !state.chainEncounter &&
        !state.practice &&
        !counterView &&
        !portrait &&
        !this.hooks.camera;
      if (automatic && p.page >= 19 && p.page <= 33 && p.page !== 29) {
        const body = new THREE.Vector3(actor.x, actor.y + 0.91, actor.z);
        profile.bodyBounds = new THREE.Box3().setFromCenterAndSize(
          body,
          new THREE.Vector3(1.08, 2.06, 1.08)
        );
        if (p.page === 25 && !swapped) {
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
        if (p.page === 28 || p.page === 32) {
          // Use the same optical axis through release, flight and recovery. The
          // silhouette of a sphere is tighter than its enclosing box.
          const bombShot = p.page === 28,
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
        if (p.page === 31) {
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
      if (this.hooks.camera) this.hooks.camera(this, state);
      else this.updateCamera(swapped, cameraBounds, lift, profile);
      this.canvas.dataset.cameraShot = counterView && !swapped ? 'counter-rear' : '';
      if (state.chainEncounter && !state.prelude && f < 16 && !this.hooks.camera) {
        this.blendBlinkCamera(state.chainEncounter, f);
      }
    }
    if (!this.hooks.camera && !state.live && !state.practice) introPage32(this, state, frameAt);
    if (state.partner && !this.hooks.camera) {
      const c = this.camera,
        prior = state.partnerBefore;
      const baseline = { camera: c.clone(), canvas: { dataset: {} } };
      replayShot31(baseline, prior);
      const old = baseline.camera;
      const start = { position: old.position, rotation: old.quaternion, fov: old.fov };
      this.e31BaseLens = c.fov;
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
      this.incoming.root.rotation.y = incoming.yaw;
      this.incoming.root.scale.setScalar(1);
      entryCue(this, state.partner, swapAge, state.pilot);
      const mid = this.incoming.root.position.clone();
      mid.y += 0.875;
      Object.assign(this.canvas.dataset, {
        cameraOwner: swapAge < state.partner.ready ? 'shared' : 'incoming',
        cameraShot: 'outro',
        cameraX: c.position.x.toFixed(3),
        cameraY: c.position.y.toFixed(3),
        cameraZ: c.position.z.toFixed(3),
        controlledScreenX: ((mid.project(c).x + 1) * 0.5).toFixed(4),
      });
    } else this.canvas.dataset.partnerPhase = '';
    impactLens(this, this.contactBeat);
    const display = this.integratedEffects?.presentation?.(state);
    if (display?.volumeOnly) impacts = [];
    this.effects(state, display);
    if (state.meleeTake) this.weapon.visible = state.meleeTake.blade;
    else if (state.live && state.practiceClip?.label === 'idle') this.weapon.visible = false;
    this.attackEffects.strike(state, this, frameAt, display);
    if (state.imported && state.imported.kind !== 'ranged') {
      this.prop.visible = this.heart.visible = this.weapon.visible = this.orb.visible = false;
      if (state.imported.kind === 'lib') this.aura.visible = false;
      if (display?.volumeOnly) {
        this.boulder.visible =
          this.drill.visible =
          this.drillAura.visible =
          this.aura.visible =
            false;
        if (this.attackEffects.drillRibbon) this.attackEffects.drillRibbon.visible = false;
        if (this.attackEffects.stone) this.attackEffects.stone.visible = false;
      }
      if (state.imported.kind === 'sk1' && this.beam.visible) {
        // Keep the range trace throughout active contact, including the tail of the jet.
        this.beam.material.opacity *= 0.24;
      }
      for (const line of this.attackEffects.paths) line.visible = false;
      for (const mesh of [this.attackEffects.glimmer, this.attackEffects.flash])
        if (mesh) mesh.visible = false;
    }
    if (state.imported?.kind === 'sk2') {
      // The imported heel contact already paints the crown, star and spray.
      // Top view reads the original attack form, history and contact sets.
      this.attackEffects.cylinder.visible = false;
      this.shock.visible = this.groundArea.visible = this.heightEdges.visible = false;
      this.canvas.dataset.volume = '';
      impacts = impacts.filter((e) => e.kind !== 'splash');
    }
    this.attackEffects.paintImpacts(state.meleeTake ? [] : impacts);
    if (!entryMotion) this.akoRig?.update(state, frameAt);
    this.integratedEffects?.paint(state, impacts, frameAt, parasol);
    if (phase === 'stage') return;
    this.passes.draw(state, phase === 'warm');
    if (phase === 'warm') return;
    this.labelFrame = { hidden: cutsceneActive, points: [] };
    const labels = [];
    this.canvas.dataset.enemyFootprints = JSON.stringify(
      enemies.map((e) => {
        const dummy = this.dummies.get(e.id);
        const { x, z } = dummy.root.getWorldPosition(new THREE.Vector3());
        const ring = dummy.footprint.geometry.parameters;
        const altitude = e.y ?? 0;
        const screen = new THREE.Vector3(x, altitude + dummy.height / 2, z).project(this.camera);
        const atHeel = state.imported?.kind === 'sk2' && state.target?.id === e.id && state.f < 55;
        const tag = new THREE.Vector3(x, altitude + dummy.height + 0.1, z);
        if (atHeel) {
          const shift = 1 - ease((state.f - 42) / 13);
          // Keep the tag at the near shoulder. The next enemy is aligned
          // immediately to the right of the heel in the recorded shot.
          tag.add(
            new THREE.Vector3(-(e.r + 0.025) * shift, -0.49 * shift, 0).applyQuaternion(
              this.camera.quaternion
            )
          );
        }
        tag.project(this.camera);
        const onScreen =
          !cutsceneActive && Math.abs(screen.x) < 1 && Math.abs(screen.y) < 1 && screen.z < 1;
        const hit = highlighted.has(e.id),
          past = Boolean(contact?.past.has(e.id));
        labels.push({
          tag: { x: tag.x, y: tag.y },
          onScreen,
          id: e.id,
          hit,
          past,
          contact: !!contact,
        });
        return {
          id: e.id,
          x,
          z,
          r: (ring.innerRadius + ring.outerRadius) / 2,
          hit,
          past,
          onScreen,
        };
      })
    );
    this.labelFrame.points = labels;
    if (this.enemyLabels)
      placeLabels(
        this.enemyLabels,
        this.labelFrame,
        this.labelViewport?.w ?? this.viewportWidth,
        this.labelViewport?.h ?? this.viewportHeight
      );
    this.canvas.dataset.contactNow = contact ? [...contact.current].join(',') : '';
    this.canvas.dataset.contactPast = contact ? [...contact.past].join(',') : '';
    this.canvas.dataset.boulderFormation = state.boulder?.formation ?? (state.boulder ? 1 : '');
    this.canvas.dataset.hitPolygon = JSON.stringify(
      this.shock.visible ? Array.from(this.shock.geometry.attributes.position.array) : []
    );
    this.canvas.dataset.beamLength = p.move === 'beam' ? (state.form?.depth ?? 0) : '';
    this.canvas.dataset.beamVisible = String(this.beam.visible);
    this.canvas.dataset.beamRadius =
      p.move === 'beam' && state.form?.active ? state.form.radius : '';
    this.canvas.dataset.drillAura = String(this.drillAura.visible);
    if (this.drillAura.visible) {
      const { x, y, z } = this.drillAura.position;
      this.canvas.dataset.drillEnvelope = JSON.stringify({
        center: { x, y, z },
        radius: this.drillAura.scale.x,
        depth: this.drillAura.scale.y,
      });
    } else this.canvas.dataset.drillEnvelope = '';
    this.canvas.dataset.drillTip = this.drill.visible
      ? JSON.stringify(
          new THREE.Vector3(0, this.drill.geometry.parameters.height / 2, 0)
            .applyQuaternion(this.drill.quaternion)
            .add(this.drill.position)
            .toArray()
        )
      : '';
    this.canvas.dataset.actorX = actor.x.toFixed(4);
    this.canvas.dataset.actorZ = actor.z.toFixed(4);
    const staging = blinkStaging(state);
    this.canvas.dataset.blinkBodyOpacity = staging?.bodyOpacity.toFixed(3) ?? '';
    this.canvas.dataset.blinkVisibleFog = staging?.fog.map((item) => item.kind).join(',') ?? '';
    this.canvas.dataset.incomingX = this.incoming.root.position.x.toFixed(4);
    this.canvas.dataset.incomingZ = this.incoming.root.position.z.toFixed(4);
    this.canvas.dataset.aimDegrees = ((actor.yaw * 180) / Math.PI).toFixed(3);
    const counterPitch = state.counter?.part === 'ranged';
    const launch = state.form?.hand && state.form.active ? state.form : null;
    const wrist =
      launch &&
      this.ako.arms[launch.hand === 'left' ? 0 : 1].hand.getWorldPosition(new THREE.Vector3());
    Object.assign(this.canvas.dataset, {
      bombPose: state.bomb ? JSON.stringify(state.bomb) : '',
      outroAlpha: state.outroAlpha.toFixed(3),
      activeHand: counterPitch ? 'right' : (state.ranged?.hand ?? ''),
      launchHand: counterPitch && f === blinkShotFrame ? 'right' : (launch?.hand ?? ''),
      launchErrorM:
        wrist && f === launch.frame ? wrist.distanceTo(this.orb.position).toFixed(4) : '',
    });
    Object.assign(this.canvas.dataset, {
      frame: Math.floor(state.cycleFrame ?? f),
      localFrame: f,
      page: p.page,
      swapAge,
      liftM: actor.y.toFixed(2),
      actorVisible: String(this.ako.root.visible),
      hitEnemies: [...hits].join(','),
    });
  }
}

export const e31Shots = {"melee":{"solo1":[{"fov":38,"from":[-2.9625679,4.6,-9.3816837],"to":[-0.0244509,0.65,-0.1037546]},{"fov":38,"from":[-2.9519814,4.6,-9.3687591],"to":[-0.0208751,0.65,-0.0886128]},{"fov":38,"from":[-2.9417652,4.6,-9.3509232],"to":[-0.0176219,0.65,-0.0685805]},{"fov":38,"from":[-2.9310081,4.6,-9.3286687],"to":[-0.0139286,0.65,-0.0441037]},{"fov":38,"from":[-2.9205282,4.6,-9.3014655],"to":[-0.0105407,0.65,-0.0146753]},{"fov":38,"from":[-2.9097434,4.6,-9.2711656],"to":[-0.0068091,0.65,0.0178318]},{"fov":38,"from":[-2.8991365,4.6,-9.2359678],"to":[-0.0033629,0.65,0.0552644]},{"fov":38,"from":[-2.8884733,4.6,-9.1989172],"to":[0.0003226,0.65,0.0944868]},{"fov":38,"from":[-2.877976,4.6,-9.1571016],"to":[0.0037355,0.65,0.1385015]},{"fov":38,"from":[-2.8677792,4.6,-9.1145739],"to":[0.0072739,0.65,0.1830908]},{"fov":38,"from":[-2.8577929,4.6,-9.0674834],"to":[0.0105552,0.65,0.232252]},{"fov":38,"from":[-2.8485986,4.6,-9.0206946],"to":[0.0138455,0.65,0.2808597]},{"fov":38,"from":[-2.8398265,4.6,-8.9695811],"to":[0.0168969,0.65,0.3337318]},{"fov":38,"from":[-2.8324171,4.6,-8.9196742],"to":[0.019838,0.65,0.3850096]},{"fov":38,"from":[-2.825951,4.6,-8.8656735],"to":[0.0225612,0.65,0.4401569]},{"fov":38,"from":[-2.8210689,4.6,-8.8138348],"to":[0.025055,0.65,0.4927263]},{"fov":38,"from":[-2.8170079,4.6,-8.7584413],"to":[0.0273573,0.65,0.5486574]},{"fov":38,"from":[-2.814701,4.6,-8.7060648],"to":[0.0293055,0.65,0.6011435]},{"fov":38,"from":[-2.8131034,4.6,-8.6504605],"to":[0.0310684,0.65,0.6566973]},{"fov":38,"from":[-2.8134839,4.6,-8.598291],"to":[0.0323207,0.65,0.7083677]},{"fov":38,"from":[-2.8145171,4.6,-8.5432752],"to":[0.0333848,0.65,0.762742]},{"fov":38,"from":[-2.8176183,4.6,-8.4920051],"to":[0.0339334,0.65,0.8128943]},{"fov":38,"from":[-2.8211459,4.6,-8.4382347],"to":[0.0344615,0.65,0.8654208]},{"fov":38,"from":[-2.8268378,4.6,-8.3883653],"to":[0.034435,0.65,0.9135494]},{"fov":38,"from":[-2.8329494,4.6,-8.3361694],"to":[0.0342937,0.65,0.9639068]},{"fov":38,"from":[-2.8411183,4.6,-8.2885422],"to":[0.0337034,0.65,1.0091942]},{"fov":38,"from":[-2.8494692,4.6,-8.2396856],"to":[0.0330995,0.65,1.0556518]},{"fov":38,"from":[-2.8597136,4.6,-8.1960432],"to":[0.0321877,0.65,1.0963949]},{"fov":38,"from":[-2.8699574,4.6,-8.1524202],"to":[0.0313144,0.65,1.1370965]},{"fov":38,"from":[-2.8820684,4.6,-8.1145781],"to":[0.0301559,0.65,1.171511]},{"fov":38,"from":[-2.8941039,4.6,-8.0774402],"to":[0.0290239,0.65,1.2052224]},{"fov":38,"from":[-2.9077312,4.6,-8.0456224],"to":[0.0276487,0.65,1.233173]},{"fov":38,"from":[-2.9209327,4.6,-8.0146144],"to":[0.0262881,0.65,1.2604269]},{"fov":38,"from":[-2.9354837,4.6,-7.9888369],"to":[0.0247323,0.65,1.2820649]},{"fov":38,"from":[-2.9495736,4.6,-7.9642786],"to":[0.0231809,0.65,1.3026103]},{"fov":38,"from":[-2.9647439,4.6,-7.944191],"to":[0.0214336,0.65,1.3183812]},{"fov":38,"from":[-2.9794538,4.6,-7.9247904],"to":[0.0195398,0.65,1.3336402]},{"fov":38,"from":[-2.9949043,4.6,-7.9083028],"to":[0.0174851,0.65,1.3457779]},{"fov":38,"from":[-3.0097677,4.6,-7.8914944],"to":[0.0153412,0.65,1.3584362]},{"fov":38,"from":[-3.0250122,4.6,-7.8750998],"to":[0.0132481,0.65,1.3705194]},{"fov":38,"from":[-3.0396523,4.6,-7.8585461],"to":[0.0111003,0.65,1.3829586]},{"fov":38,"from":[-3.0544683,4.6,-7.8426293],"to":[0.0090331,0.65,1.394657]},{"fov":38,"from":[-3.0686783,4.6,-7.8268071],"to":[0.0069459,0.65,1.4064499]},{"fov":38,"from":[-3.0828623,4.6,-7.811876],"to":[0.004963,0.65,1.4173078]},{"fov":38,"from":[-3.0964627,4.6,-7.7973017],"to":[0.002988,0.65,1.4279845]},{"fov":38,"from":[-3.1099542,4.6,-7.7838147],"to":[0.0011342,0.65,1.4375534]},{"fov":38,"from":[-3.1231898,4.6,-7.77086],"to":[-0.0006825,0.65,1.4466477]},{"fov":38,"from":[-3.1354744,4.6,-7.7594339],"to":[-0.0023625,0.65,1.4544746]},{"fov":38,"from":[-3.1458835,4.6,-7.7493849],"to":[-0.0039746,0.65,1.4615276]},{"fov":38,"from":[-3.1540987,4.6,-7.7414317],"to":[-0.0054354,0.65,1.467174]},{"fov":38,"from":[-3.1602913,4.6,-7.7352209],"to":[-0.0067963,0.65,1.4717313]},{"fov":38,"from":[-3.1642321,4.6,-7.7312799],"to":[-0.0079892,0.65,1.4747307]},{"fov":38,"from":[-3.1659644,4.6,-7.7294677],"to":[-0.0090447,0.65,1.4763108]},{"fov":38,"from":[-3.1651597,4.6,-7.7301056],"to":[-0.0099184,0.65,1.4762483]},{"fov":38,"from":[-3.1619165,4.6,-7.7329657],"to":[-0.0106409,0.65,1.4747464]},{"fov":38,"from":[-3.1560268,4.6,-7.7379594],"to":[-0.0112,0.65,1.4719572]},{"fov":38,"from":[-3.1475954,4.6,-7.7450244],"to":[-0.011606,0.65,1.4679051]},{"fov":38,"from":[-3.1365396,4.6,-7.7537463],"to":[-0.0119113,0.65,1.4630426]},{"fov":38,"from":[-3.1231309,4.6,-7.7641652],"to":[-0.0121108,0.65,1.4572259]},{"fov":38,"from":[-3.1074185,4.6,-7.7754302],"to":[-0.0123026,0.65,1.4513113]},{"fov":38,"from":[-3.0898652,4.6,-7.7874034],"to":[-0.0124967,0.65,1.4452725]},{"fov":38,"from":[-3.0704829,4.6,-7.7998708],"to":[-0.0126958,0.65,1.4393087]},{"fov":38,"from":[-3.0499485,4.6,-7.8127101],"to":[-0.0128773,0.65,1.4332998]},{"fov":38,"from":[-3.0279517,4.6,-7.8257443],"to":[-0.0129712,0.65,1.4274926]},{"fov":38,"from":[-3.0053783,4.6,-7.8388184],"to":[-0.0129695,0.65,1.4217426]},{"fov":38,"from":[-2.9818231,4.6,-7.8516895],"to":[-0.0127992,0.65,1.4163953]},{"fov":38,"from":[-2.9582575,4.6,-7.8641078],"to":[-0.0124632,0.65,1.4113866]},{"fov":38,"from":[-2.9342522,4.6,-7.8758213],"to":[-0.0118771,0.65,1.4070782]},{"fov":38,"from":[-2.9108464,4.6,-7.8867133],"to":[-0.0111034,0.65,1.4032808]},{"fov":38,"from":[-2.8875849,4.6,-7.8965453],"to":[-0.010045,0.65,1.4003501]},{"fov":38,"from":[-2.8655315,4.6,-7.9053206],"to":[-0.008819,0.65,1.3979957]},{"fov":38,"from":[-2.8439222,4.6,-7.9129641],"to":[-0.0073083,0.65,1.3965]},{"fov":38,"from":[-2.8238051,4.6,-7.919592],"to":[-0.0057297,0.65,1.3955007]},{"fov":38,"from":[-2.8043383,4.6,-7.9250017],"to":[-0.003843,0.65,1.3953914]},{"fov":38,"from":[-2.7865271,4.6,-7.9293799],"to":[-0.0019485,0.65,1.3957808]},{"fov":38,"from":[-2.7695414,4.6,-7.9324769],"to":[0.0002668,0.65,1.3970816]},{"fov":38,"from":[-2.7543127,4.6,-7.9345499],"to":[0.0024261,0.65,1.3988788]},{"fov":38,"from":[-2.7400309,4.6,-7.9353778],"to":[0.0049027,0.65,1.4015295]},{"fov":38,"from":[-2.7275188,4.6,-7.9353101],"to":[0.0072571,0.65,1.4045775]},{"fov":38,"from":[-2.7160217,4.6,-7.9341318],"to":[0.0098924,0.65,1.408346]},{"fov":38,"from":[-2.7062276,4.6,-7.9322021],"to":[0.0123464,0.65,1.4124143]},{"fov":38,"from":[-2.6974278,4.6,-7.9292998],"to":[0.0150668,0.65,1.4170831]},{"fov":38,"from":[-2.6902049,4.6,-7.9258057],"to":[0.0175626,0.65,1.4219478]},{"fov":38,"from":[-2.683905,4.6,-7.9215135],"to":[0.0203054,0.65,1.4272696]},{"fov":38,"from":[-2.6790255,4.6,-7.9168113],"to":[0.0227836,0.65,1.4326661]},{"fov":38,"from":[-2.6749589,4.6,-7.9115318],"to":[0.0254744,0.65,1.4383431]},{"fov":38,"from":[-2.6721461,4.6,-7.9060534],"to":[0.0278539,0.65,1.4439466]},{"fov":38,"from":[-2.6695995,4.6,-7.9003676],"to":[0.0304005,0.65,1.4496324]},{"fov":38,"from":[-2.6673989,4.6,-7.8948985],"to":[0.0326011,0.65,1.4551015]},{"fov":38,"from":[-2.6650707,4.6,-7.8895449],"to":[0.0349293,0.65,1.4604551]},{"fov":38,"from":[-2.6631122,4.6,-7.8845817],"to":[0.0368878,0.65,1.4654183]},{"fov":38,"from":[-2.6610706,4.6,-7.8799073],"to":[0.0389294,0.65,1.4700927]},{"fov":38,"from":[-2.6594145,4.6,-7.8756872],"to":[0.0405855,0.65,1.4743128]},{"fov":38,"from":[-2.6577261,4.6,-7.8718551],"to":[0.0422739,0.65,1.4781449]},{"fov":38,"from":[-2.6564344,4.6,-7.8685295],"to":[0.0435656,0.65,1.4814705]},{"fov":38,"from":[-2.6551798,4.6,-7.8656365],"to":[0.0448202,0.65,1.4843635]},{"fov":38,"from":[-2.6543315,4.6,-7.8632538],"to":[0.0456685,0.65,1.4867462]},{"fov":38,"from":[-2.65538,4.6,-7.8900817],"to":[0.04462,0.65,1.4599183]},{"fov":38,"from":[-2.6550209,4.6,-7.888649],"to":[0.0449791,0.65,1.461351]},{"fov":38,"from":[-2.6581064,4.6,-7.9417788],"to":[0.0418936,0.65,1.4082212]},{"fov":38,"from":[-2.6581057,4.6,-7.9412048],"to":[0.0418943,0.65,1.4087952]},{"fov":38,"from":[-2.6628798,4.6,-8.0171017],"to":[0.0371202,0.65,1.3328983]},{"fov":38,"from":[-2.6630717,4.6,-8.0170563],"to":[0.0369283,0.65,1.3329437]},{"fov":38,"from":[-2.6691329,4.6,-8.1118648],"to":[0.0308671,0.65,1.2381352]},{"fov":38,"from":[-2.6693495,4.6,-8.1119417],"to":[0.0306505,0.65,1.2380583]},{"fov":38,"from":[-2.676356,4.6,-8.2219607],"to":[0.023644,0.65,1.1280393]},{"fov":38,"from":[-2.6765047,4.6,-8.2219322],"to":[0.0234953,0.65,1.1280678]},{"fov":38,"from":[-2.6841973,4.6,-8.3437194],"to":[0.0158027,0.65,1.0062806]},{"fov":38,"from":[-2.6843229,4.6,-8.3436874],"to":[0.0156771,0.65,1.0063126]},{"fov":38,"from":[-2.6925151,4.6,-8.4739269],"to":[0.0074849,0.65,0.8760731]},{"fov":38,"from":[-2.6926127,4.6,-8.4738918],"to":[0.0073873,0.65,0.8761082]},{"fov":38,"from":[-2.7010896,4.6,-8.6091999],"to":[-0.0010896,0.65,0.7408001]},{"fov":38,"from":[-2.7011543,4.6,-8.609162],"to":[-0.0011543,0.65,0.740838]},{"fov":38,"from":[-2.7097011,4.6,-8.7461549],"to":[-0.0097011,0.65,0.6038451]},{"fov":38,"from":[-2.7097337,4.6,-8.7461182],"to":[-0.0097337,0.65,0.6038818]},{"fov":38,"from":[-2.7181685,4.6,-8.8814344],"to":[-0.0181685,0.65,0.4685656]},{"fov":38,"from":[-2.7181978,4.6,-8.8814217],"to":[-0.0181978,0.65,0.4685783]},{"fov":38,"from":[-2.7263135,4.6,-9.0116815],"to":[-0.0263135,0.65,0.3383185]},{"fov":38,"from":[-2.7263321,4.6,-9.0116815],"to":[-0.0263321,0.65,0.3383185]},{"fov":38,"from":[-2.7339081,4.6,-9.1334847],"to":[-0.0339081,0.65,0.2165153]},{"fov":38,"from":[-2.7339073,4.6,-9.1334847],"to":[-0.0339073,0.65,0.2165153]}],"solo2":[{"fov":38,"from":[-3.6838973,4.6,-7.650137],"to":[0.0217864,0.65,1.3487745]},{"fov":38,"from":[-3.8191319,4.6,-7.5576114],"to":[0.01261,0.65,1.3883516]},{"fov":38,"from":[-3.9484029,4.6,-7.4672366],"to":[0.0021028,0.65,1.426919]},{"fov":38,"from":[-4.1004341,4.6,-7.3736429],"to":[-0.0121421,0.65,1.4580256]},{"fov":38,"from":[-4.243834,4.6,-7.2835546],"to":[-0.0274275,0.65,1.487672]},{"fov":38,"from":[-4.4097731,4.6,-7.1890206],"to":[-0.0468903,0.65,1.5102756]},{"fov":38,"from":[-4.5630702,4.6,-7.0985307],"to":[-0.0664459,0.65,1.5323946]},{"fov":38,"from":[-4.7379333,4.6,-7.0018386],"to":[-0.0904713,0.65,1.5488103]},{"fov":38,"from":[-4.896358,4.6,-6.9094964],"to":[-0.1135244,0.65,1.5661748]},{"fov":38,"from":[-5.0751681,4.6,-6.8079037],"to":[-0.1408597,0.65,1.5804872]},{"fov":38,"from":[-5.2345422,4.6,-6.7119094],"to":[-0.1661363,0.65,1.5961446]},{"fov":38,"from":[-5.4130501,4.6,-6.6066904],"to":[-0.1956238,0.65,1.6085979]},{"fov":38,"from":[-5.5695924,4.6,-6.5087798],"to":[-0.2221596,0.65,1.6224847]},{"fov":38,"from":[-5.7437987,4.6,-6.4020111],"to":[-0.2527671,0.65,1.6329794]},{"fov":38,"from":[-5.8940577,4.6,-6.3045983],"to":[-0.2796958,0.65,1.6447061]},{"fov":38,"from":[-6.06054,4.6,-6.199236],"to":[-0.3105248,0.65,1.6525042]},{"fov":38,"from":[-6.2019354,4.6,-6.105449],"to":[-0.3370907,0.65,1.6608949]},{"fov":38,"from":[-6.3581097,4.6,-6.0048826],"to":[-0.3673045,0.65,1.6647167]},{"fov":38,"from":[-6.4882156,4.6,-5.9182453],"to":[-0.3927747,0.65,1.6684602]},{"fov":38,"from":[-6.6311025,4.6,-5.8262959],"to":[-0.4215226,0.65,1.6672758]},{"fov":38,"from":[-6.7472603,4.6,-5.7502721],"to":[-0.445114,0.65,1.6656198]},{"fov":38,"from":[-6.8743288,4.6,-5.6695059],"to":[-0.4713399,0.65,1.6594936]},{"fov":38,"from":[-6.9743487,4.6,-5.6052944],"to":[-0.4918698,0.65,1.6534912]},{"fov":38,"from":[-7.0834159,4.6,-5.536088],"to":[-0.5141472,0.65,1.644247]},{"fov":38,"from":[-7.1657358,4.6,-5.4832087],"to":[-0.5302397,0.65,1.6359689]},{"fov":38,"from":[-7.2559292,4.6,-5.4244845],"to":[-0.5471332,0.65,1.6256614]},{"fov":38,"from":[-7.3209255,4.6,-5.3812684],"to":[-0.5575949,0.65,1.6165784]},{"fov":38,"from":[-7.3933965,4.6,-5.3319079],"to":[-0.5684407,0.65,1.6058496]},{"fov":38,"from":[-7.4431484,4.6,-5.2969814],"to":[-0.5735532,0.65,1.596578]},{"fov":38,"from":[-7.4995547,4.6,-5.2561368],"to":[-0.5787814,0.65,1.586041]},{"fov":38,"from":[-7.5352002,4.6,-5.229406],"to":[-0.5791122,0.65,1.5768661]},{"fov":38,"from":[-7.5755059,4.6,-5.198343],"to":[-0.5793831,0.65,1.566771]},{"fov":38,"from":[-7.596177,4.6,-5.1820691],"to":[-0.5757682,0.65,1.557839]},{"fov":38,"from":[-7.6182354,4.6,-5.1639735],"to":[-0.5714725,0.65,1.5483758]},{"fov":38,"from":[-7.6211616,4.6,-5.1616214],"to":[-0.5640772,0.65,1.5398754]},{"fov":38,"from":[-7.6220686,4.6,-5.1600489],"to":[-0.5554005,0.65,1.5313412]},{"fov":38,"from":[-7.6054684,4.6,-5.1742085],"to":[-0.5448422,0.65,1.5235566]},{"fov":38,"from":[-7.587418,4.6,-5.189713],"to":[-0.5339701,0.65,1.5156112]},{"fov":38,"from":[-7.5572701,4.6,-5.2177027],"to":[-0.5230921,0.65,1.5078337]},{"fov":38,"from":[-7.5278814,4.6,-5.2462681],"to":[-0.5131422,0.65,1.4995405]},{"fov":38,"from":[-7.4911566,4.6,-5.2834754],"to":[-0.5041944,0.65,1.4910991]},{"fov":38,"from":[-7.4563218,4.6,-5.319963],"to":[-0.4961856,0.65,1.4821693]},{"fov":38,"from":[-7.4173483,4.6,-5.3614189],"to":[-0.4890787,0.65,1.4731682]},{"fov":38,"from":[-7.3790521,4.6,-5.4031617],"to":[-0.4827911,0.65,1.4637215]},{"fov":38,"from":[-7.3382374,4.6,-5.4477889],"to":[-0.4772718,0.65,1.4543593]},{"fov":38,"from":[-7.2960274,4.6,-5.4939693],"to":[-0.4723512,0.65,1.4450467]},{"fov":38,"from":[-7.2530249,4.6,-5.5406058],"to":[-0.4681097,0.65,1.4363152]},{"fov":38,"from":[-7.2037004,4.6,-5.59295],"to":[-0.4644071,0.65,1.428049]},{"fov":38,"from":[-7.1437432,4.6,-5.6545004],"to":[-0.4613469,0.65,1.420673]},{"fov":38,"from":[-7.0737001,4.6,-5.7241574],"to":[-0.4587682,0.65,1.4141319]},{"fov":38,"from":[-6.9955599,4.6,-5.799552],"to":[-0.4568222,0.65,1.4085967]},{"fov":38,"from":[-6.9090839,4.6,-5.8804887],"to":[-0.4553432,0.65,1.4038597]},{"fov":38,"from":[-6.8162102,4.6,-5.9650477],"to":[-0.4545084,0.65,1.3998182]},{"fov":38,"from":[-6.7166567,4.6,-6.0530861],"to":[-0.4541335,0.65,1.3962966]},{"fov":38,"from":[-6.6123038,4.6,-6.1429989],"to":[-0.4543993,0.65,1.3930951]},{"fov":38,"from":[-6.5030487,4.6,-6.2343331],"to":[-0.455087,0.65,1.3902757]},{"fov":38,"from":[-6.3905226,4.6,-6.3258278],"to":[-0.4563556,0.65,1.3876774]},{"fov":38,"from":[-6.2744226,4.6,-6.4172481],"to":[-0.4579401,0.65,1.3853816]},{"fov":38,"from":[-6.1560834,4.6,-6.5077165],"to":[-0.459983,0.65,1.3832239]},{"fov":38,"from":[-6.0351741,4.6,-6.5970789],"to":[-0.4622131,0.65,1.3813047]},{"fov":38,"from":[-5.9125771,4.6,-6.6849053],"to":[-0.4647797,0.65,1.3794611]},{"fov":38,"from":[-5.7876813,4.6,-6.7712464],"to":[-0.4674045,0.65,1.3778121]},{"fov":38,"from":[-5.6610147,4.6,-6.8559508],"to":[-0.4702377,0.65,1.3762017]},{"fov":38,"from":[-5.5321222,4.6,-6.9389408],"to":[-0.4729962,0.65,1.3747674]},{"fov":38,"from":[-5.4014847,4.6,-7.0200987],"to":[-0.4757926,0.65,1.3733545]},{"fov":38,"from":[-5.2690137,4.6,-7.0991497],"to":[-0.4783357,0.65,1.3720901]},{"fov":38,"from":[-5.1352518,4.6,-7.1759714],"to":[-0.4807183,0.65,1.3708302]},{"fov":38,"from":[-5.000225,4.6,-7.2502951],"to":[-0.4826675,0.65,1.3696918]},{"fov":38,"from":[-4.8645565,4.6,-7.321998],"to":[-0.4842797,0.65,1.3685529]},{"fov":38,"from":[-4.7284634,4.6,-7.3908063],"to":[-0.4853345,0.65,1.3675245]},{"fov":38,"from":[-4.5927113,4.6,-7.4565824],"to":[-0.4859594,0.65,1.3665173]},{"fov":38,"from":[-4.4579591,4.6,-7.5190892],"to":[-0.4862292,0.65,1.365609]},{"fov":38,"from":[-4.3252118,4.6,-7.5782124],"to":[-0.4863859,0.65,1.3647131]},{"fov":38,"from":[-4.1954237,4.6,-7.633754],"to":[-0.4866506,0.65,1.3638847]},{"fov":38,"from":[-4.0696174,4.6,-7.6856379],"to":[-0.487205,0.65,1.3630537]},{"fov":38,"from":[-3.948834,4.6,-7.7337201],"to":[-0.4882421,0.65,1.3622573]},{"fov":38,"from":[-3.8339424,4.6,-7.7779362],"to":[-0.4896893,0.65,1.361455]},{"fov":38,"from":[-3.725913,4.6,-7.818205],"to":[-0.4915584,0.65,1.3606538]},{"fov":38,"from":[-3.6255828,4.6,-7.8545326],"to":[-0.4936668,0.65,1.3597825]},{"fov":38,"from":[-3.5339279,4.6,-7.8868706],"to":[-0.4959719,0.65,1.3588486]},{"fov":38,"from":[-3.4518028,4.6,-7.915246],"to":[-0.4982939,0.65,1.3577947]},{"fov":38,"from":[-3.3802533,4.6,-7.9396116],"to":[-0.5006522,0.65,1.3566456]},{"fov":38,"from":[-3.3201802,4.6,-7.9599625],"to":[-0.5029956,0.65,1.3553995]},{"fov":38,"from":[-3.2725155,4.6,-7.9762654],"to":[-0.5053455,0.65,1.354076]},{"fov":38,"from":[-3.2380586,4.6,-7.9884865],"to":[-0.5076492,0.65,1.3526786]},{"fov":38,"from":[-3.2176714,4.6,-7.9965391],"to":[-0.5099292,0.65,1.3512217]},{"fov":38,"from":[-3.2121322,4.6,-8.0002864],"to":[-0.5121322,0.65,1.3497136]},{"fov":38,"from":[-3.2142797,4.6,-8.0018327],"to":[-0.5142797,0.65,1.3481673]},{"fov":38,"from":[-3.2163136,4.6,-8.0033886],"to":[-0.5163136,0.65,1.3466114]},{"fov":38,"from":[-3.2182541,4.6,-8.0049445],"to":[-0.5182541,0.65,1.3450555]},{"fov":38,"from":[-3.2200415,4.6,-8.0064583],"to":[-0.5200415,0.65,1.3435417]},{"fov":38,"from":[-3.2216954,4.6,-8.0079287],"to":[-0.5216954,0.65,1.3420713]},{"fov":38,"from":[-3.2231576,4.6,-8.0093068],"to":[-0.5231576,0.65,1.3406932]},{"fov":38,"from":[-3.2244475,4.6,-8.0106036],"to":[-0.5244475,0.65,1.3393964]},{"fov":38,"from":[-3.2255117,4.6,-8.0117694],"to":[-0.5255117,0.65,1.3382306]},{"fov":38,"from":[-3.2264093,4.6,-8.0128705],"to":[-0.5264093,0.65,1.3371295]},{"fov":38,"from":[-3.2270911,4.6,-8.0138053],"to":[-0.5270911,0.65,1.3361947]},{"fov":38,"from":[-3.2276388,4.6,-8.0146886],"to":[-0.5276388,0.65,1.3353114]},{"fov":38,"from":[-3.2279949,4.6,-8.0153736],"to":[-0.5279949,0.65,1.3346264]},{"fov":38,"from":[-3.2282442,4.6,-8.0160171],"to":[-0.5282442,0.65,1.3339829]},{"fov":38,"from":[-3.2283335,4.6,-8.0164351],"to":[-0.5283335,0.65,1.3335649]},{"fov":38,"from":[-3.2283613,4.6,-8.0168213],"to":[-0.5283613,0.65,1.3331787]},{"fov":38,"from":[-3.2282732,4.6,-8.0169613],"to":[-0.5282732,0.65,1.3330387]},{"fov":38,"from":[-3.2199634,4.6,-8.0432314],"to":[-0.5199634,0.65,1.3067686]},{"fov":38,"from":[-3.2197799,4.6,-8.0430898],"to":[-0.5197799,0.65,1.3069102]},{"fov":38,"from":[-3.2041624,4.6,-8.0921619],"to":[-0.5041624,0.65,1.2578381]},{"fov":38,"from":[-3.2039241,4.6,-8.0917373],"to":[-0.5039241,0.65,1.2582627]},{"fov":38,"from":[-3.1819913,4.6,-8.1605455],"to":[-0.4819913,0.65,1.1894545]},{"fov":38,"from":[-3.1817211,4.6,-8.1598897],"to":[-0.4817211,0.65,1.1901103]},{"fov":38,"from":[-3.1544592,4.6,-8.2454309],"to":[-0.4544592,0.65,1.1045691]},{"fov":38,"from":[-3.154178,4.6,-8.2446392],"to":[-0.454178,0.65,1.1053608]},{"fov":38,"from":[-3.1225706,4.6,-8.3439389],"to":[-0.4225706,0.65,1.0060611]},{"fov":38,"from":[-3.122296,4.6,-8.3431186],"to":[-0.422296,0.65,1.0068814]},{"fov":38,"from":[-3.0873225,4.6,-8.4531968],"to":[-0.3873225,0.65,0.8968032]},{"fov":38,"from":[-3.0870676,4.6,-8.452432],"to":[-0.3870676,0.65,0.897568]},{"fov":38,"from":[-3.0497026,4.6,-8.570266],"to":[-0.3497026,0.65,0.779734]},{"fov":38,"from":[-3.0494751,4.6,-8.5695834],"to":[-0.3494751,0.65,0.7804166]},{"fov":38,"from":[-3.01069,4.6,-8.6921156],"to":[-0.31069,0.65,0.6578844]},{"fov":38,"from":[-3.0104972,4.6,-8.6915371],"to":[-0.3104972,0.65,0.6584629]},{"fov":38,"from":[-2.9712636,4.6,-8.8157097],"to":[-0.2712636,0.65,0.5342903]},{"fov":38,"from":[-2.9711128,4.6,-8.8152573],"to":[-0.2711128,0.65,0.5347427]},{"fov":38,"from":[-2.9324022,4.6,-8.9380128],"to":[-0.2324022,0.65,0.4119872]},{"fov":38,"from":[-2.9323008,4.6,-8.9377085],"to":[-0.2323008,0.65,0.4122915]},{"fov":38,"from":[-2.8950836,4.6,-9.0559858],"to":[-0.1950836,0.65,0.2940142]},{"fov":38,"from":[-2.8950306,4.6,-9.055827],"to":[-0.1950306,0.65,0.294173]},{"fov":38,"from":[-2.8602635,4.6,-9.1665241],"to":[-0.1602635,0.65,0.1834759]},{"fov":38,"from":[-2.8602463,4.6,-9.1664724],"to":[-0.1602463,0.65,0.1835276]}],"solo3":[{"fov":38,"from":[-6.2803692,4.6,-6.6602199],"to":[-0.4550352,0.65,1.1358037]},{"fov":38,"from":[-6.0907415,4.6,-6.9020302],"to":[-0.4209435,0.65,1.0078301]},{"fov":38,"from":[-6.1455593,4.6,-6.8739391],"to":[-0.4228135,0.65,0.9976986]},{"fov":38,"from":[-5.9278121,4.6,-7.129498],"to":[-0.3835428,0.65,0.8688504]},{"fov":38,"from":[-5.9612798,4.6,-7.111829],"to":[-0.3823556,0.65,0.862386]},{"fov":38,"from":[-5.7134459,4.6,-7.374273],"to":[-0.338408,0.65,0.7387701]},{"fov":38,"from":[-5.7208946,4.6,-7.3648334],"to":[-0.3336191,0.65,0.7400887]},{"fov":38,"from":[-5.4453974,4.6,-7.6228646],"to":[-0.2867821,0.65,0.6294799]},{"fov":38,"from":[-5.4320496,4.6,-7.6143385],"to":[-0.2801286,0.65,0.6421868]},{"fov":38,"from":[-5.1398765,4.6,-7.855984],"to":[-0.2334788,0.65,0.5487623]},{"fov":38,"from":[-5.1129365,4.6,-7.8442163],"to":[-0.2263133,0.65,0.5720425]},{"fov":38,"from":[-4.815312,4.6,-8.0605524],"to":[-0.1820035,0.65,0.497774]},{"fov":38,"from":[-4.7805854,4.6,-8.0423765],"to":[-0.1747113,0.65,0.5307456]},{"fov":38,"from":[-4.4848703,4.6,-8.2281489],"to":[-0.1340952,0.65,0.477209]},{"fov":38,"from":[-4.443403,4.6,-8.2039499],"to":[-0.1269297,0.65,0.5184671]},{"fov":38,"from":[-4.1539587,4.6,-8.3559936],"to":[-0.0910422,0.65,0.4873774]},{"fov":38,"from":[-4.1055372,4.6,-8.3261079],"to":[-0.0838051,0.65,0.5360685]},{"fov":38,"from":[-3.8303551,4.6,-8.4400437],"to":[-0.0534983,0.65,0.529229]},{"fov":38,"from":[-3.7788226,4.6,-8.4034353],"to":[-0.0461405,0.65,0.5843111]},{"fov":38,"from":[-3.5253964,4.6,-8.476314],"to":[-0.022397,0.65,0.6034159]},{"fov":38,"from":[-3.4725875,4.6,-8.4334335],"to":[-0.0149185,0.65,0.6636554]},{"fov":38,"from":[-3.2455443,4.6,-8.4646362],"to":[0.001202,0.65,0.7098468]},{"fov":38,"from":[-3.1911214,4.6,-8.4177202],"to":[0.0087346,0.65,0.7732222]},{"fov":38,"from":[-2.9937776,4.6,-8.4078814],"to":[0.0161377,0.65,0.8470043]},{"fov":38,"from":[-2.9378167,4.6,-8.3592986],"to":[0.0236607,0.65,0.9112003]},{"fov":38,"from":[-2.7648411,4.6,-8.3373107],"to":[0.0309177,0.65,0.9845042]},{"fov":38,"from":[-2.7091666,4.6,-8.2881485],"to":[0.0382518,0.65,1.048028]},{"fov":38,"from":[-2.5646304,4.6,-8.2565173],"to":[0.0452178,0.65,1.1190463]},{"fov":38,"from":[-2.510867,4.6,-8.209087],"to":[0.0522426,0.65,1.1793617]},{"fov":38,"from":[-2.3981131,4.6,-8.1713901],"to":[0.0588305,0.65,1.2453996]},{"fov":38,"from":[-2.346992,4.6,-8.1281471],"to":[0.0654678,0.65,1.3001368]},{"fov":38,"from":[-2.2681065,4.6,-8.0879108],"to":[0.0716273,0.65,1.3586836]},{"fov":38,"from":[-2.2189004,4.6,-8.0515715],"to":[0.0779352,0.65,1.4055447]},{"fov":38,"from":[-2.1751018,4.6,-8.0121437],"to":[0.0838375,0.65,1.454096]},{"fov":38,"from":[-2.1271427,4.6,-7.9851933],"to":[0.0900016,0.65,1.4909226]},{"fov":38,"from":[-2.0851995,4.6,-7.9571756],"to":[0.0956939,0.65,1.5273489]},{"fov":38,"from":[-2.0399689,4.6,-7.9410079],"to":[0.1015259,0.65,1.5524899]},{"fov":38,"from":[-2.0010554,4.6,-7.9259577],"to":[0.106647,0.65,1.5750996]},{"fov":38,"from":[-1.9594942,4.6,-7.9199215],"to":[0.1118436,0.65,1.58913]},{"fov":38,"from":[-1.9242427,4.6,-7.9158654],"to":[0.1162595,0.65,1.5998506]},{"fov":38,"from":[-1.886755,4.6,-7.9189288],"to":[0.120733,0.65,1.6038067]},{"fov":38,"from":[-1.8554292,4.6,-7.9235628],"to":[0.1244693,0.65,1.6049472]},{"fov":38,"from":[-1.8222465,4.6,-7.9319997],"to":[0.128349,0.65,1.602552]},{"fov":38,"from":[-1.7948154,4.6,-7.9398984],"to":[0.131652,0.65,1.5995577]},{"fov":38,"from":[-1.7661779,4.6,-7.9487333],"to":[0.1348196,0.65,1.595831]},{"fov":38,"from":[-1.742605,4.6,-7.9565719],"to":[0.1377534,0.65,1.5920799]},{"fov":38,"from":[-1.7183756,4.6,-7.9645423],"to":[0.1404704,0.65,1.5883207]},{"fov":38,"from":[-1.7006267,4.6,-7.9709327],"to":[0.1428914,0.65,1.5849001]},{"fov":38,"from":[-1.6861015,4.6,-7.9764418],"to":[0.1449745,0.65,1.581783]},{"fov":38,"from":[-1.679075,4.6,-7.9801829],"to":[0.1467627,0.65,1.5790439]},{"fov":38,"from":[-1.6754309,4.6,-7.9830403],"to":[0.1482056,0.65,1.5766066]},{"fov":38,"from":[-1.6783497,4.6,-7.9843682],"to":[0.1493863,0.65,1.5744958]},{"fov":38,"from":[-1.6846921,4.6,-7.9848786],"to":[0.1502683,0.65,1.5726012]},{"fov":38,"from":[-1.6963565,4.6,-7.9841092],"to":[0.1509062,0.65,1.5710005]},{"fov":38,"from":[-1.7118754,4.6,-7.9824204],"to":[0.1512393,0.65,1.569611]},{"fov":38,"from":[-1.7304644,4.6,-7.9798721],"to":[0.1513371,0.65,1.5684955]},{"fov":38,"from":[-1.7522968,4.6,-7.9764797],"to":[0.1511215,0.65,1.5676022]},{"fov":38,"from":[-1.7768995,4.6,-7.9722511],"to":[0.1506806,0.65,1.5669803]},{"fov":38,"from":[-1.8044965,4.6,-7.9671611],"to":[0.1499176,0.65,1.5666087]},{"fov":38,"from":[-1.8343576,4.6,-7.9612806],"to":[0.1489812,0.65,1.5665139]},{"fov":38,"from":[-1.8666754,4.6,-7.9545638],"to":[0.1477699,0.65,1.5667024]},{"fov":38,"from":[-1.9005899,4.6,-7.9471478],"to":[0.1464381,0.65,1.5671665]},{"fov":38,"from":[-1.93629,4.6,-7.9389809],"to":[0.1448271,0.65,1.5679351]},{"fov":38,"from":[-1.9730092,4.6,-7.9302408],"to":[0.1431336,0.65,1.5689402]},{"fov":38,"from":[-2.010969,4.6,-7.9208581],"to":[0.1412099,0.65,1.5702233]},{"fov":38,"from":[-2.0493694,4.6,-7.9110758],"to":[0.1392823,0.65,1.5716613]},{"fov":38,"from":[-2.0884305,4.6,-7.9008063],"to":[0.137202,0.65,1.5733195]},{"fov":38,"from":[-2.1273144,4.6,-7.8903844],"to":[0.135237,0.65,1.5749926]},{"fov":38,"from":[-2.1661355,4.6,-7.8798375],"to":[0.1333382,0.65,1.5766376]},{"fov":38,"from":[-2.2041198,4.6,-7.8694832],"to":[0.1317329,0.65,1.5780716]},{"fov":38,"from":[-2.2413728,4.6,-7.8593386],"to":[0.130366,0.65,1.5792712]},{"fov":38,"from":[-2.2773107,4.6,-7.8495124],"to":[0.1293095,0.65,1.5802638]},{"fov":38,"from":[-2.3120499,4.6,-7.8400637],"to":[0.1284761,0.65,1.5809943]},{"fov":38,"from":[-2.3450914,4.6,-7.8310152],"to":[0.1278767,0.65,1.581579]},{"fov":38,"from":[-2.3764832,4.6,-7.8224884],"to":[0.1274711,0.65,1.5819102]},{"fov":38,"from":[-2.4058043,4.6,-7.8144031],"to":[0.1272702,0.65,1.5821938]},{"fov":38,"from":[-2.4330776,4.6,-7.8068434],"to":[0.1272637,0.65,1.5823606]},{"fov":38,"from":[-2.4579936,4.6,-7.7996935],"to":[0.1274365,0.65,1.582633]},{"fov":38,"from":[-2.4805328,4.6,-7.7930976],"to":[0.1277912,0.65,1.5828901]},{"fov":38,"from":[-2.5005628,4.6,-7.7869962],"to":[0.128275,0.65,1.5832606]},{"fov":38,"from":[-2.5181079,4.6,-7.7815611],"to":[0.1288544,0.65,1.5835919]},{"fov":38,"from":[-2.533138,4.6,-7.7767131],"to":[0.1294538,0.65,1.5840082]},{"fov":38,"from":[-2.5455994,4.6,-7.7726384],"to":[0.1300721,0.65,1.5843527]},{"fov":38,"from":[-2.5554008,4.6,-7.7692162],"to":[0.1306811,0.65,1.5847917]},{"fov":38,"from":[-2.5624536,4.6,-7.7666445],"to":[0.1312527,0.65,1.5851707]},{"fov":38,"from":[-2.5665926,4.6,-7.7647965],"to":[0.1318052,0.65,1.585666]},{"fov":38,"from":[-2.5676838,4.6,-7.7639122],"to":[0.1323162,0.65,1.5860878]},{"fov":38,"from":[-2.5672027,4.6,-7.7633799],"to":[0.1327973,0.65,1.5866201]},{"fov":38,"from":[-2.5667714,4.6,-7.762927],"to":[0.1332286,0.65,1.587073]},{"fov":38,"from":[-2.5663822,4.6,-7.7623708],"to":[0.1336178,0.65,1.5876292]},{"fov":38,"from":[-2.5660508,4.6,-7.7618972],"to":[0.1339492,0.65,1.5881028]},{"fov":38,"from":[-2.5657734,4.6,-7.7613306],"to":[0.1342266,0.65,1.5886694]},{"fov":38,"from":[-2.5655605,4.6,-7.7608482],"to":[0.1344395,0.65,1.5891518]},{"fov":38,"from":[-2.5654139,4.6,-7.7602854],"to":[0.1345861,0.65,1.5897146]},{"fov":38,"from":[-2.5653378,4.6,-7.7598061],"to":[0.1346622,0.65,1.5901939]},{"fov":38,"from":[-2.5652911,4.6,-7.7592594],"to":[0.1347089,0.65,1.5907406]},{"fov":38,"from":[-2.5652599,4.6,-7.7587908],"to":[0.1347401,0.65,1.5912092]},{"fov":38,"from":[-2.5652269,4.6,-7.7582792],"to":[0.1347731,0.65,1.5917208]},{"fov":38,"from":[-2.5652287,4.6,-7.757856],"to":[0.1347713,0.65,1.592144]},{"fov":38,"from":[-2.5652639,4.6,-7.7574244],"to":[0.1347361,0.65,1.5925756]},{"fov":38,"from":[-2.5653509,4.6,-7.757103],"to":[0.1346491,0.65,1.592897]},{"fov":38,"from":[-2.5655079,4.6,-7.7568122],"to":[0.1344921,0.65,1.5931878]},{"fov":38,"from":[-2.5657307,4.6,-7.7566477],"to":[0.1342693,0.65,1.5933523]},{"fov":38,"from":[-2.5660513,4.6,-7.7565487],"to":[0.1339487,0.65,1.5934513]},{"fov":38,"from":[-2.5664389,4.6,-7.7565775],"to":[0.1335611,0.65,1.5934225]},{"fov":38,"from":[-2.5669337,4.6,-7.7566942],"to":[0.1330663,0.65,1.5933058]},{"fov":38,"from":[-2.5674773,4.6,-7.7569292],"to":[0.1325227,0.65,1.5930708]},{"fov":38,"from":[-2.568119,4.6,-7.7572405],"to":[0.131881,0.65,1.5927595]},{"fov":38,"from":[-2.5687934,4.6,-7.7576617],"to":[0.1312066,0.65,1.5923383]},{"fov":38,"from":[-2.5724999,4.6,-7.7883826],"to":[0.1275001,0.65,1.5616174]},{"fov":38,"from":[-2.5732804,4.6,-7.7889585],"to":[0.1267196,0.65,1.5610415]},{"fov":38,"from":[-2.5796822,4.6,-7.8464949],"to":[0.1203178,0.65,1.5035051]},{"fov":38,"from":[-2.5805453,4.6,-7.8471856],"to":[0.1194547,0.65,1.5028144]},{"fov":38,"from":[-2.5892719,4.6,-7.9279382],"to":[0.1107281,0.65,1.4220618]},{"fov":38,"from":[-2.5901941,4.6,-7.9287007],"to":[0.1098059,0.65,1.4212993]},{"fov":38,"from":[-2.6008719,4.6,-8.0290721],"to":[0.0991281,0.65,1.3209279]},{"fov":38,"from":[-2.6018264,4.6,-8.0298688],"to":[0.0981736,0.65,1.3201312]},{"fov":38,"from":[-2.6140812,4.6,-8.1462683],"to":[0.0859188,0.65,1.2037317]},{"fov":38,"from":[-2.6150416,4.6,-8.1470706],"to":[0.0849584,0.65,1.2029294]},{"fov":38,"from":[-2.6285005,4.6,-8.2759188],"to":[0.0714995,0.65,1.0740812]},{"fov":38,"from":[-2.6294421,4.6,-8.2767071],"to":[0.0705579,0.65,1.0732929]},{"fov":38,"from":[-2.6437337,4.6,-8.4144269],"to":[0.0562663,0.65,0.9355731]},{"fov":38,"from":[-2.6446326,4.6,-8.4151809],"to":[0.0553674,0.65,0.9348191]},{"fov":38,"from":[-2.6593857,4.6,-8.5581949],"to":[0.0406143,0.65,0.7918051]},{"fov":38,"from":[-2.6602178,4.6,-8.5588944],"to":[0.0397822,0.65,0.7911056]},{"fov":38,"from":[-2.675061,4.6,-8.7036255],"to":[0.024939,0.65,0.6463745]},{"fov":38,"from":[-2.6758025,4.6,-8.7042503],"to":[0.0241975,0.65,0.6457497]},{"fov":38,"from":[-2.6903647,4.6,-8.8471211],"to":[0.0096353,0.65,0.5028789]},{"fov":38,"from":[-2.6909915,4.6,-8.8476508],"to":[0.0090085,0.65,0.5023492]},{"fov":38,"from":[-2.7049014,4.6,-8.985084],"to":[-0.0049014,0.65,0.364916]},{"fov":38,"from":[-2.7053896,4.6,-8.9854985],"to":[-0.0053896,0.65,0.3645015]},{"fov":38,"from":[-2.7182757,4.6,-9.1139169],"to":[-0.0182757,0.65,0.2360831]},{"fov":38,"from":[-2.7186012,4.6,-9.114196],"to":[-0.0186012,0.65,0.235804]}],"solo4":[{"fov":38,"from":[-2.6317864,4.6,-8.0873157],"to":[0.0657047,0.65,1.2634085]},{"fov":38.254213,"from":[-2.643467,4.6,-8.101047],"to":[0.0637607,0.6586574,1.2468629]},{"fov":38.957037,"from":[-2.6498763,4.6,-8.124746],"to":[0.0617787,0.6825926,1.2218805]},{"fov":40.01875,"from":[-2.6653022,4.6,-8.1531825],"to":[0.058021,0.71875,1.190051]},{"fov":41.3496296,"from":[-2.6776376,4.6,-8.1879445],"to":[0.0536163,0.7640741,1.1529737]},{"fov":42.8599537,"from":[-2.6964473,4.6,-8.2265619],"to":[0.0483653,0.8155093,1.1103811]},{"fov":44.46,"from":[-2.714066,4.6,-8.2656536],"to":[0.0421589,0.87,1.0679268]},{"fov":46.0600463,"from":[-2.7351769,4.6,-8.3050552],"to":[0.0363608,0.9244907,1.0239897]},{"fov":47.5703704,"from":[-2.756808,4.6,-8.33778],"to":[0.029363,0.9759259,0.986905]},{"fov":48.90125,"from":[-2.7789174,4.6,-8.3721475],"to":[0.0240025,1.02125,0.9475167]},{"fov":49.962963,"from":[-2.803549,4.6,-8.3966193],"to":[0.0169703,1.0574074,0.9177337]},{"fov":50.665787,"from":[-2.8264434,4.6,-8.4243156],"to":[0.0121371,1.0813426,0.884549]},{"fov":50.92,"from":[-2.8539229,4.6,-8.4396194],"to":[0.0051349,1.09,0.8629764]},{"fov":50.92,"from":[-2.8773792,4.6,-8.4598074],"to":[0.0008825,1.09,0.8368645]},{"fov":50.92,"from":[-2.90724,4.6,-8.4657063],"to":[-0.0059287,1.09,0.8237981]},{"fov":50.92,"from":[-2.9305832,4.6,-8.4780091],"to":[-0.0094588,1.09,0.8052841]},{"fov":50.92,"from":[-2.9617075,4.6,-8.4745999],"to":[-0.0158272,1.09,0.8008672]},{"fov":50.92,"from":[-2.983435,4.6,-8.4789745],"to":[-0.0184477,1.09,0.7904026]},{"fov":50.92,"from":[-3.0147748,4.6,-8.4662752],"to":[-0.0241875,1.09,0.7948742]},{"fov":50.92,"from":[-3.0329065,4.6,-8.4627895],"to":[-0.0257733,1.09,0.7930006]},{"fov":50.92,"from":[-3.0612827,4.6,-8.4415177],"to":[-0.0307109,1.09,0.8066246]},{"fov":50.92,"from":[-3.075405,4.6,-8.4300699],"to":[-0.0318232,1.09,0.8137989]},{"fov":50.92,"from":[-3.1005199,4.6,-8.401195],"to":[-0.036179,1.09,0.8358129]},{"fov":50.92,"from":[-3.1102745,4.6,-8.3834744],"to":[-0.0369752,1.09,0.8505568]},{"fov":50.92,"from":[-3.1315039,4.6,-8.3499415],"to":[-0.0407701,1.09,0.8782687]},{"fov":50.92,"from":[-3.1362612,4.6,-8.3294454],"to":[-0.0412356,1.09,0.8973263]},{"fov":50.92,"from":[-3.1525287,4.6,-8.2954406],"to":[-0.0441912,1.09,0.9268551]},{"fov":50.92,"from":[-3.1508968,4.6,-8.2758903],"to":[-0.0435917,1.09,0.9467533]},{"fov":50.92,"from":[-3.1611393,4.6,-8.2442034],"to":[-0.0450668,1.09,0.9754816]},{"fov":50.92,"from":[-3.152828,4.6,-8.2272944],"to":[-0.0434399,1.09,0.9946472]},{"fov":50.92,"from":[-3.1564615,4.6,-8.1992395],"to":[-0.0431787,1.09,1.0213879]},{"fov":50.92,"from":[-3.1440747,4.6,-8.184958],"to":[-0.0403207,1.09,1.0388813]},{"fov":50.92,"from":[-3.1431231,4.6,-8.1610177],"to":[-0.0380348,1.09,1.0623724]},{"fov":50.92,"from":[-3.1292523,4.6,-8.1494216],"to":[-0.0337958,1.09,1.0772055]},{"fov":50.92,"from":[-3.1250848,4.6,-8.1300744],"to":[-0.0292795,1.09,1.0964358]},{"fov":50.92,"from":[-3.1106971,4.6,-8.1217955],"to":[-0.0246947,1.09,1.107998]},{"fov":50.92,"from":[-3.1047562,4.6,-8.1092194],"to":[-0.0200298,1.09,1.1210007]},{"fov":50.92,"from":[-3.0886511,4.6,-8.1070261],"to":[-0.0153925,1.09,1.1270186]},{"fov":50.92,"from":[-3.0801423,4.6,-8.1022317],"to":[-0.010781,1.09,1.1331091]},{"fov":50.92,"from":[-3.0628995,4.6,-8.1063869],"to":[-0.0062332,1.09,1.1331634]},{"fov":50.92,"from":[-3.0518874,4.6,-8.1097449],"to":[-0.001852,1.09,1.1319965]},{"fov":50.92,"from":[-3.0336976,4.6,-8.1192782],"to":[0.0024125,1.09,1.1270473]},{"fov":50.92,"from":[-3.0204304,4.6,-8.1293474],"to":[0.0061721,1.09,1.1200946]},{"fov":50.7316618,"from":[-3.0019461,4.6,-8.1419283],"to":[0.0095604,1.083586,1.1124398]},{"fov":50.2043149,"from":[-2.9862733,4.6,-8.1541647],"to":[0.012745,1.0656268,1.1042579]},{"fov":49.3944606,"from":[-2.9690987,4.6,-8.1671088],"to":[0.0157656,1.0380466,1.0958867]},{"fov":48.3586006,"from":[-2.9546313,4.6,-8.1796611],"to":[0.0185361,1.0027697,1.0870954]},{"fov":47.1532362,"from":[-2.9384467,4.6,-8.1927352],"to":[0.0212334,0.9617201,1.0783378]},{"fov":45.8348688,"from":[-2.9240794,4.6,-8.2056594],"to":[0.0236024,0.9168222,1.0692353]},{"fov":44.46,"from":[-2.9080538,4.6,-8.2188971],"to":[0.0259307,0.87,1.0603397]},{"fov":43.0851312,"from":[-2.8941069,4.6,-8.2318418],"to":[0.027859,0.8231778,1.0511866]},{"fov":41.7667638,"from":[-2.8792606,4.6,-8.2446845],"to":[0.0297704,0.7782799,1.0424054]},{"fov":40.5613994,"from":[-2.8665076,4.6,-8.2571582],"to":[0.0312178,0.7372303,1.0334655]},{"fov":39.5255394,"from":[-2.8532257,4.6,-8.2692541],"to":[0.0326638,0.7019534,1.0250529]},{"fov":38.7156851,"from":[-2.8414919,4.6,-8.2810659],"to":[0.0335899,0.6743732,1.0165899]},{"fov":38.1883382,"from":[-2.8291328,4.6,-8.2923829],"to":[0.0345224,0.656414,1.0087987]},{"fov":38,"from":[-2.8184716,4.6,-8.3032717],"to":[0.0348876,0.65,1.0010736]},{"fov":38,"from":[-2.8073166,4.6,-8.3134938],"to":[0.0352594,0.65,0.9941516]},{"fov":38,"from":[-2.7979519,4.6,-8.3231529],"to":[0.035026,0.65,0.9874183]},{"fov":38,"from":[-2.7882213,4.6,-8.3320197],"to":[0.0347966,0.65,0.9815763]},{"fov":38,"from":[-2.7803149,4.6,-8.3402495],"to":[0.0339413,0.65,0.9759978]},{"fov":38,"from":[-2.7721176,4.6,-8.3476225],"to":[0.0331313,0.65,0.9713409]},{"fov":38,"from":[-2.7657024,4.6,-8.3543116],"to":[0.0317464,0.65,0.9669962]},{"fov":38,"from":[-2.7590084,4.6,-8.3601379],"to":[0.0304861,0.65,0.9635535]},{"fov":38,"from":[-2.7539871,4.6,-8.3652794],"to":[0.0287368,0.65,0.960435]},{"fov":38,"from":[-2.7486865,4.6,-8.3696189],"to":[0.0271909,0.65,0.9581356]},{"fov":38,"from":[-2.7448454,4.6,-8.3734796],"to":[0.0252852,0.65,0.9559832]},{"fov":38,"from":[-2.7406503,4.6,-8.3768032],"to":[0.0236907,0.65,0.9543767]},{"fov":38,"from":[-2.7376084,4.6,-8.3799438],"to":[0.0218901,0.65,0.9526693]},{"fov":38,"from":[-2.7340927,4.6,-8.3828044],"to":[0.0204949,0.65,0.9512594]},{"fov":38,"from":[-2.7313783,4.6,-8.385641],"to":[0.0190279,0.65,0.9496558]},{"fov":38,"from":[-2.7280574,4.6,-8.3882336],"to":[0.0180051,0.65,0.9483418]},{"fov":38,"from":[-2.7252027,4.6,-8.3907934],"to":[0.016995,0.65,0.9469179]},{"fov":38,"from":[-2.7216579,4.6,-8.3931087],"to":[0.016449,0.65,0.9458029]},{"fov":38,"from":[-2.7183292,4.6,-8.3953481],"to":[0.0159812,0.65,0.9446758]},{"fov":38,"from":[-2.7143374,4.6,-8.3973399],"to":[0.0159662,0.65,0.9438561]},{"fov":38,"from":[-2.7103858,4.6,-8.3991999],"to":[0.016097,0.65,0.943112]},{"fov":38,"from":[-2.7058721,4.6,-8.4008037],"to":[0.0166626,0.65,0.9426595]},{"fov":38,"from":[-2.7016806,4.6,-8.4024952],"to":[0.0170892,0.65,0.9420642]},{"fov":38,"from":[-2.6976291,4.6,-8.4043425],"to":[0.0174114,0.65,0.9413012]},{"fov":38,"from":[-2.6940208,4.6,-8.4062536],"to":[0.0175646,0.65,0.9403931]},{"fov":38,"from":[-2.6907117,4.6,-8.4082077],"to":[0.0176644,0.65,0.9393695]},{"fov":38,"from":[-2.6879547,4.6,-8.410125],"to":[0.0176295,0.65,0.9382607]},{"fov":38,"from":[-2.6856549,4.6,-8.4119679],"to":[0.0175951,0.65,0.937093]},{"fov":38,"from":[-2.6840668,4.6,-8.4137094],"to":[0.017427,0.65,0.9358591]},{"fov":38,"from":[-2.6831161,4.6,-8.4153049],"to":[0.0172677,0.65,0.9345842]},{"fov":38,"from":[-2.6830237,4.6,-8.4167378],"to":[0.0169763,0.65,0.9332622]},{"fov":38,"from":[-2.6833,4.6,-8.4180832],"to":[0.0167,0.65,0.9319168]},{"fov":38,"from":[-2.6837051,4.6,-8.4194567],"to":[0.0162949,0.65,0.9305433]},{"fov":38,"from":[-2.6840908,4.6,-8.4208361],"to":[0.0159092,0.65,0.9291639]},{"fov":38,"from":[-2.6846003,4.6,-8.4222243],"to":[0.0153997,0.65,0.9277757]},{"fov":38,"from":[-2.6850879,4.6,-8.4236013],"to":[0.0149121,0.65,0.9263987]},{"fov":38,"from":[-2.6856928,4.6,-8.4249677],"to":[0.0143072,0.65,0.9250323]},{"fov":38,"from":[-2.6862751,4.6,-8.4263058],"to":[0.0137249,0.65,0.9236942]},{"fov":38,"from":[-2.6869663,4.6,-8.4276138],"to":[0.0130337,0.65,0.9223862]},{"fov":38,"from":[-2.687636,4.6,-8.4288765],"to":[0.012364,0.65,0.9211235]},{"fov":38,"from":[-2.6884046,4.6,-8.4300896],"to":[0.0115954,0.65,0.9199104]},{"fov":38,"from":[-2.6891461,4.6,-8.4312493],"to":[0.0108539,0.65,0.9187507]},{"fov":38,"from":[-2.6899586,4.6,-8.4323549],"to":[0.0100414,0.65,0.9176451]},{"fov":38,"from":[-2.6907233,4.6,-8.433411],"to":[0.0092767,0.65,0.916589]},{"fov":38,"from":[-2.6915178,4.6,-8.4344205],"to":[0.0084822,0.65,0.9155795]},{"fov":38,"from":[-2.6922392,4.6,-8.4353896],"to":[0.0077608,0.65,0.9146104]},{"fov":38,"from":[-2.6929441,4.6,-8.4363199],"to":[0.0070559,0.65,0.9136801]},{"fov":38,"from":[-2.693554,4.6,-8.4372146],"to":[0.006446,0.65,0.9127854]},{"fov":38,"from":[-2.6941038,4.6,-8.4380716],"to":[0.0058962,0.65,0.9119284]},{"fov":38,"from":[-2.6945463,4.6,-8.4388895],"to":[0.0054537,0.65,0.9111105]},{"fov":38,"from":[-2.6948932,4.6,-8.4396634],"to":[0.0051068,0.65,0.9103366]},{"fov":38,"from":[-2.6951324,4.6,-8.4403968],"to":[0.0048676,0.65,0.9096032]},{"fov":38,"from":[-2.6952704,4.6,-8.4410771],"to":[0.0047296,0.65,0.9089229]},{"fov":38,"from":[-2.6964543,4.6,-8.4600291],"to":[0.0035457,0.65,0.8899709]},{"fov":38,"from":[-2.6964091,4.6,-8.4606237],"to":[0.0035909,0.65,0.8893763]},{"fov":38,"from":[-2.698452,4.6,-8.4956707],"to":[0.001548,0.65,0.8543293]},{"fov":38,"from":[-2.698287,4.6,-8.4962214],"to":[0.001713,0.65,0.8537786]},{"fov":38,"from":[-2.7011243,4.6,-8.5452536],"to":[-0.0011243,0.65,0.8047464]},{"fov":38,"from":[-2.7009095,4.6,-8.5458031],"to":[-0.0009095,0.65,0.8041969]},{"fov":38,"from":[-2.7044657,4.6,-8.6066999],"to":[-0.0044657,0.65,0.7433001]},{"fov":38,"from":[-2.7042426,4.6,-8.6072674],"to":[-0.0042426,0.65,0.7427326]},{"fov":38,"from":[-2.7084012,4.6,-8.6778717],"to":[-0.0084012,0.65,0.6721283]},{"fov":38,"from":[-2.7081752,4.6,-8.6784428],"to":[-0.0081752,0.65,0.6715572]},{"fov":38,"from":[-2.712807,4.6,-8.7565854],"to":[-0.012807,0.65,0.5934146]},{"fov":38,"from":[-2.7125836,4.6,-8.7571458],"to":[-0.0125836,0.65,0.5928542]},{"fov":38,"from":[-2.7175595,4.6,-8.8406575],"to":[-0.0175595,0.65,0.5093425]},{"fov":38,"from":[-2.7173446,4.6,-8.8411929],"to":[-0.0173446,0.65,0.5088071]},{"fov":38,"from":[-2.7225354,4.6,-8.9279045],"to":[-0.0225354,0.65,0.4220955]},{"fov":38,"from":[-2.7223348,4.6,-8.9284005],"to":[-0.0223348,0.65,0.4215995]},{"fov":38,"from":[-2.7276114,4.6,-9.0161429],"to":[-0.0276114,0.65,0.3338571]},{"fov":38,"from":[-2.7274311,4.6,-9.0165852],"to":[-0.0274311,0.65,0.3334148]},{"fov":38,"from":[-2.7326645,4.6,-9.1031891],"to":[-0.0326645,0.65,0.2468109]},{"fov":38,"from":[-2.7325103,4.6,-9.1035634],"to":[-0.0325103,0.65,0.2464366]},{"fov":38,"from":[-2.7375715,4.6,-9.1868597],"to":[-0.0375715,0.65,0.1631403]},{"fov":38,"from":[-2.7374493,4.6,-9.1871516],"to":[-0.0374493,0.65,0.1628484]},{"fov":38,"from":[-2.7422095,4.6,-9.264971],"to":[-0.0422095,0.65,0.085029]},{"fov":38,"from":[-2.7421258,4.6,-9.2651664],"to":[-0.0421258,0.65,0.0848336]}],"solo5":[{"fov":50.92,"from":[-2.9281137,4.6,-8.3192517],"to":[-0.0090013,1.09,0.9646743]},{"fov":50.92,"from":[-2.9106884,4.6,-8.3103167],"to":[-0.0031392,1.09,0.9772372]},{"fov":50.92,"from":[-2.9056111,4.6,-8.2911475],"to":[0.0017522,1.09,0.9964646]},{"fov":50.92,"from":[-2.8890966,4.6,-8.2830837],"to":[0.0084908,1.09,1.007583]},{"fov":50.92,"from":[-2.8813597,4.6,-8.2671491],"to":[0.0150278,1.09,1.0238917]},{"fov":50.92,"from":[-2.866857,4.6,-8.260497],"to":[0.0214694,1.09,1.0330529]},{"fov":50.92,"from":[-2.8587333,4.6,-8.2498117],"to":[0.027477,1.09,1.0443957]},{"fov":50.92,"from":[-2.8460056,4.6,-8.247138],"to":[0.0332468,1.09,1.0492272]},{"fov":50.92,"from":[-2.836908,4.6,-8.2427644],"to":[0.0384604,1.09,1.0548028]},{"fov":50.92,"from":[-2.8265541,4.6,-8.243992],"to":[0.0432613,1.09,1.0552908]},{"fov":50.92,"from":[-2.8170946,4.6,-8.2438289],"to":[0.0469658,1.09,1.057228]},{"fov":50.92,"from":[-2.8095366,4.6,-8.2447523],"to":[0.0498924,1.09,1.0577293]},{"fov":50.92,"from":[-2.7984788,4.6,-8.2475714],"to":[0.0520537,1.09,1.0576402]},{"fov":50.92,"from":[-2.7921421,4.6,-8.2461505],"to":[0.0534832,1.09,1.060563]},{"fov":50.92,"from":[-2.7778451,4.6,-8.2476895],"to":[0.0549301,1.09,1.0629434]},{"fov":50.92,"from":[-2.7736172,4.6,-8.2419197],"to":[0.0553556,1.09,1.0698692]},{"fov":50.92,"from":[-2.759539,4.6,-8.2400024],"to":[0.0560375,1.09,1.0758458]},{"fov":50.92,"from":[-2.7573892,4.6,-8.2288975],"to":[0.0553119,1.09,1.0878193]},{"fov":50.92,"from":[-2.7438106,4.6,-8.2235964],"to":[0.0551744,1.09,1.0972502]},{"fov":50.92,"from":[-2.7438946,4.6,-8.2075774],"to":[0.0532868,1.09,1.1138107]},{"fov":50.92,"from":[-2.7312596,4.6,-8.1990332],"to":[0.0522742,1.09,1.1264394]},{"fov":50.92,"from":[-2.733827,4.6,-8.1791278],"to":[0.0494761,1.09,1.1464136]},{"fov":50.92,"from":[-2.722644,4.6,-8.169641],"to":[0.048199,1.09,1.1596103]},{"fov":50.92,"from":[-2.7278085,4.6,-8.1489913],"to":[0.0452194,1.09,1.1796108]},{"fov":50.92,"from":[-2.7184273,4.6,-8.1410126],"to":[0.0441632,1.09,1.1906857]},{"fov":50.92,"from":[-2.7266982,4.6,-8.1224847],"to":[0.0415237,1.09,1.2075447]},{"fov":50.92,"from":[-2.718869,4.6,-8.1185382],"to":[0.0410643,1.09,1.2139463]},{"fov":50.92,"from":[-2.7302135,4.6,-8.1033781],"to":[0.0390129,1.09,1.2263532]},{"fov":50.92,"from":[-2.7241336,4.6,-8.103599],"to":[0.0392109,1.09,1.2278761]},{"fov":50.92,"from":[-2.7384433,4.6,-8.0918012],"to":[0.0377819,1.09,1.2358498]},{"fov":50.92,"from":[-2.7343062,4.6,-8.0955184],"to":[0.0385954,1.09,1.2331212]},{"fov":50.92,"from":[-2.7508931,4.6,-8.0865941],"to":[0.037777,1.09,1.2373438]},{"fov":50.92,"from":[-2.7478399,4.6,-8.0923345],"to":[0.0388897,1.09,1.2321836]},{"fov":50.92,"from":[-2.7656297,4.6,-8.0844093],"to":[0.0383681,1.09,1.2349307]},{"fov":50.92,"from":[-2.7633693,4.6,-8.0897987],"to":[0.0393782,1.09,1.2299173]},{"fov":50.92,"from":[-2.7820059,4.6,-8.0801512],"to":[0.0386844,1.09,1.23415]},{"fov":50.92,"from":[-2.7801462,4.6,-8.0852072],"to":[0.039577,1.09,1.2293868]},{"fov":50.92,"from":[-2.7992448,4.6,-8.0741845],"to":[0.0387523,1.09,1.234858]},{"fov":50.92,"from":[-2.7977417,4.6,-8.0790063],"to":[0.0395403,1.09,1.2302542]},{"fov":50.92,"from":[-2.8169305,4.6,-8.0673575],"to":[0.0386862,1.09,1.2362952]},{"fov":50.92,"from":[-2.8156962,4.6,-8.0722041],"to":[0.0394042,1.09,1.231607]},{"fov":50.92,"from":[-2.8345786,4.6,-8.0606885],"to":[0.0386223,1.09,1.2375487]},{"fov":50.92,"from":[-2.8335081,4.6,-8.0658307],"to":[0.039305,1.09,1.2325264]},{"fov":50.92,"from":[-2.8516881,4.6,-8.0552489],"to":[0.0386968,1.09,1.237661]},{"fov":50.92,"from":[-2.8506949,4.6,-8.0610015],"to":[0.0393789,1.09,1.2320053]},{"fov":50.92,"from":[-2.8679177,4.6,-8.0515798],"to":[0.0389352,1.09,1.236192]},{"fov":50.92,"from":[-2.8674836,4.6,-8.0553482],"to":[0.0390986,1.09,1.2325083]},{"fov":50.92,"from":[-2.8837466,4.6,-8.0439355],"to":[0.0381493,1.09,1.2391149]},{"fov":50.92,"from":[-2.8826634,4.6,-8.045739],"to":[0.0377705,1.09,1.2377714]},{"fov":50.92,"from":[-2.8962231,4.6,-8.0330427],"to":[0.0364421,1.09,1.2466111]},{"fov":50.92,"from":[-2.8938163,4.6,-8.0330749],"to":[0.0357354,1.09,1.2475623]},{"fov":50.92,"from":[-2.9042253,4.6,-8.0192641],"to":[0.0340637,1.09,1.2586106]},{"fov":50.92,"from":[-2.9005747,4.6,-8.0164146],"to":[0.0329301,1.09,1.2629739]},{"fov":50.92,"from":[-2.90769,4.6,-8.000294],"to":[0.0308005,1.09,1.2775168]},{"fov":50.92,"from":[-2.9028378,4.6,-7.9942765],"to":[0.029231,1.09,1.2855657]},{"fov":50.92,"from":[-2.9067603,4.6,-7.9758203],"to":[0.0266526,1.09,1.3035971]},{"fov":50.92,"from":[-2.9021688,4.6,-7.9659797],"to":[0.0246381,1.09,1.3155235]},{"fov":50.8423441,"from":[-2.9051176,4.6,-7.9450161],"to":[0.0216807,1.0873554,1.3364898]},{"fov":50.6190834,"from":[-2.9004774,4.6,-7.9332457],"to":[0.0194512,1.0797521,1.3504237]},{"fov":50.2647784,"from":[-2.9016024,4.6,-7.9126271],"to":[0.016439,1.067686,1.3716357]},{"fov":49.7939895,"from":[-2.8958582,4.6,-7.9014735],"to":[0.0142862,1.0516529,1.3852675]},{"fov":49.2212772,"from":[-2.8947239,4.6,-7.884171],"to":[0.0115654,1.0321488,1.4037773]},{"fov":48.5612021,"from":[-2.8879088,4.6,-7.8762383],"to":[0.009807,1.0096694,1.4143883]},{"fov":47.8283246,"from":[-2.8848654,4.6,-7.8640861],"to":[0.007673,0.9847107,1.4281538]},{"fov":47.0372051,"from":[-2.8768741,4.6,-7.8605278],"to":[0.0064961,0.9577686,1.434561]},{"fov":46.2024042,"from":[-2.8717996,4.6,-7.8544892],"to":[0.005092,0.9293388,1.4426068]},{"fov":45.3384823,"from":[-2.8624488,4.6,-7.8554636],"to":[0.0045677,0.8999174,1.4446824]},{"fov":44.46,"from":[-2.8552029,4.6,-7.8556117],"to":[0.00399,0.87,1.4469425]},{"fov":43.5815177,"from":[-2.844716,4.6,-7.8598839],"to":[0.0039284,0.8400826,1.445906]},{"fov":42.7175958,"from":[-2.8355686,4.6,-7.8643121],"to":[0.0039646,0.8106612,1.444262]},{"fov":41.8827949,"from":[-2.8243612,4.6,-7.8693886],"to":[0.0040329,0.7822314,1.4425761]},{"fov":41.0916754,"from":[-2.8139326,4.6,-7.874823],"to":[0.0042271,0.7552893,1.4402441]},{"fov":40.3587979,"from":[-2.8020036,4.6,-7.8803862],"to":[0.0044208,0.7303306,1.4382233]},{"fov":39.6987228,"from":[-2.7905885,4.6,-7.8862946],"to":[0.0047055,0.7078512,1.4356597]},{"fov":39.1260105,"from":[-2.7784672,4.6,-7.8919901],"to":[0.0049913,0.6883471,1.433505]},{"fov":38.6552216,"from":[-2.7668243,4.6,-7.8981048],"to":[0.0053728,0.672314,1.4307441]},{"fov":38.3009166,"from":[-2.7550947,4.6,-7.903944],"to":[0.0058285,0.6602479,1.4282477]},{"fov":38.0776559,"from":[-2.7440151,4.6,-7.9103282],"to":[0.0062813,0.6526446,1.4250009]},{"fov":38,"from":[-2.7337247,4.6,-7.9165855],"to":[0.0065947,0.65,1.4216772]},{"fov":38,"from":[-2.7243443,4.6,-7.9233128],"to":[0.0068497,0.65,1.4176228]},{"fov":38,"from":[-2.7163371,4.6,-7.9298616],"to":[0.0068583,0.65,1.4134091]},{"fov":38,"from":[-2.7093848,4.6,-7.9368281],"to":[0.0068482,0.65,1.408469]},{"fov":38,"from":[-2.7037817,4.6,-7.9440963],"to":[0.006714,0.65,1.4028664]},{"fov":38,"from":[-2.699255,4.6,-7.9517974],"to":[0.0066836,0.65,1.3964856]},{"fov":38,"from":[-2.69615,4.6,-7.9596294],"to":[0.0065126,0.65,1.3896013]},{"fov":38,"from":[-2.6941615,4.6,-7.9677486],"to":[0.0065069,0.65,1.3820584]},{"fov":38,"from":[-2.6936137,4.6,-7.975871],"to":[0.0063863,0.65,1.374129]},{"fov":38,"from":[-2.693439,4.6,-7.984389],"to":[0.006561,0.65,1.365611]},{"fov":38,"from":[-2.6933666,4.6,-7.9932034],"to":[0.0066334,0.65,1.3567966]},{"fov":38,"from":[-2.6930071,4.6,-8.0025023],"to":[0.0069929,0.65,1.3474977]},{"fov":38,"from":[-2.6928935,4.6,-8.0119788],"to":[0.0071065,0.65,1.3380212]},{"fov":38,"from":[-2.6924714,4.6,-8.0217765],"to":[0.0075286,0.65,1.3282235]},{"fov":38,"from":[-2.6923257,4.6,-8.0316355],"to":[0.0076743,0.65,1.3183645]},{"fov":38,"from":[-2.6918591,4.6,-8.0416482],"to":[0.0081409,0.65,1.3083518]},{"fov":38,"from":[-2.6916907,4.6,-8.0516142],"to":[0.0083093,0.65,1.2983858]},{"fov":38,"from":[-2.6911976,4.6,-8.0615475],"to":[0.0088024,0.65,1.2884525]},{"fov":38,"from":[-2.6910155,4.6,-8.0713729],"to":[0.0089845,0.65,1.2786271]},{"fov":38,"from":[-2.690514,4.6,-8.0810405],"to":[0.009486,0.65,1.2689595]},{"fov":38,"from":[-2.6903275,4.6,-8.0905988],"to":[0.0096725,0.65,1.2594012]},{"fov":38,"from":[-2.6898355,4.6,-8.0998921],"to":[0.0101645,0.65,1.2501079]},{"fov":38,"from":[-2.6896487,4.6,-8.1091263],"to":[0.0103513,0.65,1.2408737]},{"fov":38,"from":[-2.6891743,4.6,-8.1179995],"to":[0.0108257,0.65,1.2320005]},{"fov":38,"from":[-2.6890464,4.6,-8.1266263],"to":[0.0109536,0.65,1.2233737]},{"fov":38,"from":[-2.6886798,4.6,-8.1348659],"to":[0.0113202,0.65,1.2151341]},{"fov":38,"from":[-2.6886905,4.6,-8.1426555],"to":[0.0113095,0.65,1.2073445]},{"fov":38,"from":[-2.6884891,4.6,-8.1500366],"to":[0.0115109,0.65,1.1999634]},{"fov":38,"from":[-2.6886364,4.6,-8.1567619],"to":[0.0113636,0.65,1.1932381]},{"fov":38,"from":[-2.6885416,4.6,-8.1630744],"to":[0.0114584,0.65,1.1869256]},{"fov":38,"from":[-2.6887525,4.6,-8.1685245],"to":[0.0112475,0.65,1.1814755]},{"fov":38,"from":[-2.6887457,4.6,-8.1735361],"to":[0.0112543,0.65,1.1764639]},{"fov":38,"from":[-2.6889913,4.6,-8.1774734],"to":[0.0110087,0.65,1.1725266]},{"fov":38,"from":[-2.6890315,4.6,-8.1810013],"to":[0.0109685,0.65,1.1689987]},{"fov":38,"from":[-2.6891804,4.6,-8.1834922],"to":[0.0108196,0.65,1.1665078]},{"fov":38,"from":[-2.6892655,4.6,-8.1857262],"to":[0.0107345,0.65,1.1642738]},{"fov":38,"from":[-2.6896467,4.6,-8.1872079],"to":[0.0103533,0.65,1.1627921]},{"fov":38,"from":[-2.6900895,4.6,-8.1884182],"to":[0.0099105,0.65,1.1615818]},{"fov":38,"from":[-2.6908754,4.6,-8.1889435],"to":[0.0091246,0.65,1.1610565]},{"fov":38,"from":[-2.691591,4.6,-8.1892905],"to":[0.008409,0.65,1.1607095]},{"fov":38,"from":[-2.6923753,4.6,-8.1895851],"to":[0.0076247,0.65,1.1604149]},{"fov":38,"from":[-2.6930989,4.6,-8.1898279],"to":[0.0069011,0.65,1.1601721]},{"fov":38,"from":[-2.6938047,4.6,-8.1900544],"to":[0.0061953,0.65,1.1599456]},{"fov":38,"from":[-2.6944995,4.6,-8.1902354],"to":[0.0055005,0.65,1.1597646]},{"fov":38,"from":[-2.6950477,4.6,-8.1904461],"to":[0.0049523,0.65,1.1595539]},{"fov":38,"from":[-2.6955417,4.6,-8.1906343],"to":[0.0044583,0.65,1.1593657]},{"fov":38,"from":[-2.6957707,4.6,-8.1908883],"to":[0.0042293,0.65,1.1591117]},{"fov":38,"from":[-2.6960204,4.6,-8.1911197],"to":[0.0039796,0.65,1.1588803]},{"fov":38,"from":[-2.6960601,4.6,-8.1914396],"to":[0.0039399,0.65,1.1585604]},{"fov":38,"from":[-2.6961616,4.6,-8.1917112],"to":[0.0038384,0.65,1.1582888]},{"fov":38,"from":[-2.6961361,4.6,-8.1918232],"to":[0.0038639,0.65,1.1581768]},{"fov":38,"from":[-2.696191,4.6,-8.1917303],"to":[0.003809,0.65,1.1582697]},{"fov":38,"from":[-2.6961018,4.6,-8.1911344],"to":[0.0038982,0.65,1.1588656]},{"fov":38,"from":[-2.6961025,4.6,-8.190158],"to":[0.0038975,0.65,1.159842]},{"fov":38,"from":[-2.6959383,4.6,-8.1887451],"to":[0.0040617,0.65,1.1612549]},{"fov":38,"from":[-2.6958685,4.6,-8.1870376],"to":[0.0041315,0.65,1.1629624]},{"fov":38,"from":[-2.6956156,4.6,-8.1849698],"to":[0.0043844,0.65,1.1650302]},{"fov":38,"from":[-2.695459,4.6,-8.1826421],"to":[0.004541,0.65,1.1673579]},{"fov":38,"from":[-2.6951037,4.6,-8.1800176],"to":[0.0048963,0.65,1.1699824]},{"fov":38,"from":[-2.694844,4.6,-8.1771689],"to":[0.005156,0.65,1.1728311]},{"fov":38,"from":[-2.6944122,4.6,-8.1740804],"to":[0.0055878,0.65,1.1759196]},{"fov":38,"from":[-2.6941296,4.6,-8.1707963],"to":[0.0058704,0.65,1.1792037]},{"fov":38,"from":[-2.693733,4.6,-8.1673241],"to":[0.006267,0.65,1.1826759]},{"fov":38,"from":[-2.6935344,4.6,-8.1636861],"to":[0.0064656,0.65,1.1863139]},{"fov":38,"from":[-2.6932483,4.6,-8.1599159],"to":[0.0067517,0.65,1.1900841]},{"fov":38,"from":[-2.69315,4.6,-8.1560186],"to":[0.00685,0.65,1.1939814]},{"fov":38,"from":[-2.6929853,4.6,-8.152045],"to":[0.0070147,0.65,1.197955]},{"fov":38,"from":[-2.6929942,4.6,-8.1479844],"to":[0.0070058,0.65,1.2020156]},{"fov":38,"from":[-2.6929617,4.6,-8.1439023],"to":[0.0070383,0.65,1.2060977]},{"fov":38,"from":[-2.6930846,4.6,-8.1397743],"to":[0.0069154,0.65,1.2102257]},{"fov":38,"from":[-2.6931952,4.6,-8.1356785],"to":[0.0068048,0.65,1.2143215]},{"fov":38,"from":[-2.693448,4.6,-8.131579],"to":[0.006552,0.65,1.218421]},{"fov":38,"from":[-2.6937651,4.6,-8.1275642],"to":[0.0062349,0.65,1.2224358]},{"fov":38,"from":[-2.6942108,4.6,-8.1235892],"to":[0.0057892,0.65,1.2264108]},{"fov":38,"from":[-2.6947415,4.6,-8.11976],"to":[0.0052585,0.65,1.23024]},{"fov":38,"from":[-2.6951922,4.6,-8.1160949],"to":[0.0048078,0.65,1.2339051]},{"fov":38,"from":[-2.6956524,4.6,-8.1126802],"to":[0.0043476,0.65,1.2373198]},{"fov":38,"from":[-2.6960411,4.6,-8.1094496],"to":[0.0039589,0.65,1.2405504]},{"fov":38,"from":[-2.6964147,4.6,-8.1065436],"to":[0.0035853,0.65,1.2434564]},{"fov":38,"from":[-2.697762,4.6,-8.1284424],"to":[0.002238,0.65,1.2215576]},{"fov":38,"from":[-2.6980329,4.6,-8.1261534],"to":[0.0019671,0.65,1.2238466]},{"fov":38,"from":[-2.7002033,4.6,-8.1703957],"to":[-0.0002033,0.65,1.1796043]},{"fov":38,"from":[-2.7003553,4.6,-8.1688318],"to":[-0.0003553,0.65,1.1811682]},{"fov":38,"from":[-2.7032132,4.6,-8.2326315],"to":[-0.0032132,0.65,1.1173685]},{"fov":38,"from":[-2.7032303,4.6,-8.2319009],"to":[-0.0032303,0.65,1.1180991]},{"fov":38,"from":[-2.7066459,4.6,-8.3124614],"to":[-0.0066459,0.65,1.0375386]},{"fov":38,"from":[-2.7066479,4.6,-8.3123773],"to":[-0.0066479,0.65,1.0376227]},{"fov":38,"from":[-2.7106034,4.6,-8.4064666],"to":[-0.0106034,0.65,0.9435334]},{"fov":38,"from":[-2.7106034,4.6,-8.4065236],"to":[-0.0106034,0.65,0.9434764]},{"fov":38,"from":[-2.7149848,4.6,-8.5106828],"to":[-0.0149848,0.65,0.8393172]},{"fov":38,"from":[-2.7149848,4.6,-8.5106828],"to":[-0.0149848,0.65,0.8393172]},{"fov":38,"from":[-2.7196705,4.6,-8.6220641],"to":[-0.0196705,0.65,0.7279359]},{"fov":38,"from":[-2.7196705,4.6,-8.6220641],"to":[-0.0196705,0.65,0.7279359]},{"fov":38,"from":[-2.7245387,4.6,-8.7377849],"to":[-0.0245387,0.65,0.6122151]},{"fov":38,"from":[-2.7245387,4.6,-8.7377849],"to":[-0.0245387,0.65,0.6122151]},{"fov":38,"from":[-2.7294678,4.6,-8.8549522],"to":[-0.0294678,0.65,0.4950478]},{"fov":38,"from":[-2.7294678,4.6,-8.8549522],"to":[-0.0294678,0.65,0.4950478]},{"fov":38,"from":[-2.734336,4.6,-8.970673],"to":[-0.034336,0.65,0.379327]},{"fov":38,"from":[-2.734336,4.6,-8.970673],"to":[-0.034336,0.65,0.379327]},{"fov":38,"from":[-2.7390217,4.6,-9.0820542],"to":[-0.0390217,0.65,0.2679458]},{"fov":38,"from":[-2.7390217,4.6,-9.0820542],"to":[-0.0390217,0.65,0.2679458]},{"fov":38,"from":[-2.7434031,4.6,-9.1862029],"to":[-0.0434031,0.65,0.1637971]},{"fov":38,"from":[-2.7434031,4.6,-9.1862029],"to":[-0.0434031,0.65,0.1637971]}],"combo":[{"fov":38,"from":[-2.9625679,4.6,-9.3816837],"to":[-0.0244509,0.65,-0.1037546]},{"fov":38,"from":[-2.9519814,4.6,-9.3687591],"to":[-0.0208751,0.65,-0.0886128]},{"fov":38,"from":[-2.9417652,4.6,-9.3509232],"to":[-0.0176219,0.65,-0.0685805]},{"fov":38,"from":[-2.9310081,4.6,-9.3286687],"to":[-0.0139286,0.65,-0.0441037]},{"fov":38,"from":[-2.9205282,4.6,-9.3014655],"to":[-0.0105407,0.65,-0.0146753]},{"fov":38,"from":[-2.9094181,4.6,-9.2712672],"to":[-0.0068091,0.65,0.0178318]},{"fov":38,"from":[-2.8978723,4.6,-9.2363616],"to":[-0.0033629,0.65,0.0552644]},{"fov":38,"from":[-2.8850162,4.6,-9.1999911],"to":[0.0003226,0.65,0.0944868]},{"fov":38,"from":[-2.8704565,4.6,-9.1594294],"to":[0.0037355,0.65,0.1385015]},{"fov":38,"from":[-2.8535759,4.6,-9.118954],"to":[0.0072739,0.65,0.1830908]},{"fov":38,"from":[-2.8341319,4.6,-9.0747483],"to":[0.0105552,0.65,0.232252]},{"fov":38,"from":[-2.8149996,4.6,-9.030968],"to":[0.0138455,0.65,0.2808597]},{"fov":38,"from":[-2.7972312,4.6,-8.9825541],"to":[0.0168969,0.65,0.3337318]},{"fov":38,"from":[-2.7839805,4.6,-8.9343843],"to":[0.019838,0.65,0.3850096]},{"fov":38,"from":[-2.7752475,4.6,-8.881043],"to":[0.0225612,0.65,0.4401569]},{"fov":38,"from":[-2.7745299,4.6,-8.8272989],"to":[0.0251656,0.65,0.4933344]},{"fov":38,"from":[-2.7797621,4.6,-8.7674777],"to":[0.0277533,0.65,0.5508031]},{"fov":38,"from":[-2.7933749,4.6,-8.7069254],"to":[0.0303009,0.65,0.6064712]},{"fov":38,"from":[-2.8121514,4.6,-8.6400394],"to":[0.0330439,0.65,0.6668056]},{"fov":38,"from":[-2.8389762,4.6,-8.572531],"to":[0.0357515,0.65,0.7252343]},{"fov":38,"from":[-2.870222,4.6,-8.4992324],"to":[0.0387251,0.65,0.7878838]},{"fov":38,"from":[-2.9131607,4.6,-8.4251002],"to":[0.0412917,0.65,0.84764]},{"fov":38,"from":[-2.960454,4.6,-8.3457112],"to":[0.0436298,0.65,0.9110691]},{"fov":38,"from":[-3.0225702,4.6,-8.2652973],"to":[0.0449985,0.65,0.9706391]},{"fov":38,"from":[-3.0876744,4.6,-8.1810325],"to":[0.0455501,0.65,1.0328378]},{"fov":38,"from":[-3.1694945,4.6,-8.0957236],"to":[0.0446246,0.65,1.0902406]},{"fov":38,"from":[-3.2521179,4.6,-8.0083122],"to":[0.0425162,0.65,1.149083]},{"fov":38,"from":[-3.3526882,4.6,-7.9196218],"to":[0.0389959,0.65,1.2022737]},{"fov":38,"from":[-3.4515986,4.6,-7.8306682],"to":[0.0344068,0.65,1.2555998]},{"fov":38,"from":[-3.5696754,4.6,-7.7399065],"to":[0.0285729,0.65,1.3024997]},{"fov":38,"from":[-3.6838973,4.6,-7.650137],"to":[0.0217864,0.65,1.3487745]},{"fov":38,"from":[-3.8191319,4.6,-7.5576114],"to":[0.01261,0.65,1.3883516]},{"fov":38,"from":[-3.9484029,4.6,-7.4672366],"to":[0.0021028,0.65,1.426919]},{"fov":38,"from":[-4.1004341,4.6,-7.3736429],"to":[-0.0121421,0.65,1.4580256]},{"fov":38,"from":[-4.243834,4.6,-7.2835546],"to":[-0.0274275,0.65,1.487672]},{"fov":38,"from":[-4.4097731,4.6,-7.1890206],"to":[-0.0468903,0.65,1.5102756]},{"fov":38,"from":[-4.5630702,4.6,-7.0985307],"to":[-0.0664459,0.65,1.5323946]},{"fov":38,"from":[-4.7379333,4.6,-7.0018386],"to":[-0.0904713,0.65,1.5488103]},{"fov":38,"from":[-4.896358,4.6,-6.9094964],"to":[-0.1135244,0.65,1.5661748]},{"fov":38,"from":[-5.0419296,4.6,-6.8273671],"to":[-0.1408597,0.65,1.5804872]},{"fov":38,"from":[-5.2025822,4.6,-6.7313228],"to":[-0.1661363,0.65,1.5961446]},{"fov":38,"from":[-5.3190809,4.6,-6.6656203],"to":[-0.1956238,0.65,1.6085979]},{"fov":38,"from":[-5.4794705,4.6,-6.5673372],"to":[-0.2221596,0.65,1.6224847]},{"fov":38,"from":[-5.5673932,4.6,-6.5197654],"to":[-0.2527671,0.65,1.6329794]},{"fov":38,"from":[-5.7253329,4.6,-6.4211191],"to":[-0.2796958,0.65,1.6447061]},{"fov":38,"from":[-5.7855118,4.6,-6.3934275],"to":[-0.3105248,0.65,1.6525042]},{"fov":38,"from":[-5.939448,4.6,-6.2968744],"to":[-0.3370907,0.65,1.6608949]},{"fov":38,"from":[-5.9729549,4.6,-6.2907332],"to":[-0.3673045,0.65,1.6647167]},{"fov":38,"from":[-6.1209999,4.6,-6.1991911],"to":[-0.3927747,0.65,1.6684602]},{"fov":38,"from":[-6.1194107,4.6,-6.2417857],"to":[-0.412918,0.65,1.6416426]},{"fov":38,"from":[-6.25952,4.6,-6.1575423],"to":[-0.4366997,0.65,1.640359]},{"fov":38,"from":[-6.2243324,4.6,-6.2453639],"to":[-0.446973,0.65,1.5862782]},{"fov":38,"from":[-6.3546969,4.6,-6.1695436],"to":[-0.4681619,0.65,1.5803729]},{"fov":38,"from":[-6.2869056,4.6,-6.2978213],"to":[-0.4684508,0.65,1.5033378]},{"fov":38,"from":[-6.4054509,4.6,-6.2302452],"to":[-0.4859552,0.65,1.4945248]},{"fov":38,"from":[-6.3057035,4.6,-6.3934793],"to":[-0.4761104,0.65,1.3993601]},{"fov":38,"from":[-6.4102601,4.6,-6.3343593],"to":[-0.488965,0.65,1.3890314]},{"fov":38,"from":[-6.2792028,4.6,-6.5282959],"to":[-0.4694581,0.65,1.279352]},{"fov":38,"from":[-6.3689378,4.6,-6.4784226],"to":[-0.4779615,0.65,1.2681184]},{"fov":38,"from":[-6.2076776,4.6,-6.6987525],"to":[-0.4502628,0.65,1.1475635]},{"fov":38,"from":[-6.2803692,4.6,-6.6602199],"to":[-0.4550352,0.65,1.1358037]},{"fov":38,"from":[-6.0907415,4.6,-6.9020302],"to":[-0.4209435,0.65,1.0078301]},{"fov":38,"from":[-6.1455593,4.6,-6.8739391],"to":[-0.4228135,0.65,0.9976986]},{"fov":38,"from":[-5.9278121,4.6,-7.129498],"to":[-0.3835428,0.65,0.8688504]},{"fov":38,"from":[-5.9612798,4.6,-7.111829],"to":[-0.3823556,0.65,0.862386]},{"fov":38,"from":[-5.7134459,4.6,-7.374273],"to":[-0.338408,0.65,0.7387701]},{"fov":38,"from":[-5.7208946,4.6,-7.3648334],"to":[-0.3336191,0.65,0.7400887]},{"fov":38,"from":[-5.4453974,4.6,-7.6228646],"to":[-0.2867821,0.65,0.6294799]},{"fov":38,"from":[-5.4320496,4.6,-7.6143385],"to":[-0.2801286,0.65,0.6421868]},{"fov":38,"from":[-5.1398765,4.6,-7.855984],"to":[-0.2334788,0.65,0.5487623]},{"fov":38,"from":[-5.1129365,4.6,-7.8442163],"to":[-0.2263133,0.65,0.5720425]},{"fov":38,"from":[-4.8180688,4.6,-8.0590594],"to":[-0.1820035,0.65,0.497774]},{"fov":38,"from":[-4.7849365,4.6,-8.0400375],"to":[-0.1747113,0.65,0.5307456]},{"fov":38,"from":[-4.4954228,4.6,-8.222867],"to":[-0.1340952,0.65,0.477209]},{"fov":38,"from":[-4.4574933,4.6,-8.1969628],"to":[-0.1269297,0.65,0.5184671]},{"fov":38,"from":[-4.177612,4.6,-8.3450882],"to":[-0.0910422,0.65,0.4873774]},{"fov":38,"from":[-4.1343709,4.6,-8.3129662],"to":[-0.0838051,0.65,0.5360685]},{"fov":38,"from":[-3.8708587,4.6,-8.4228803],"to":[-0.0534983,0.65,0.529229]},{"fov":38,"from":[-3.8257478,4.6,-8.383803],"to":[-0.0461405,0.65,0.5843111]},{"fov":38,"from":[-3.5868463,4.6,-8.4523669],"to":[-0.022397,0.65,0.6034159]},{"fov":38,"from":[-3.5422577,4.6,-8.4066466],"to":[-0.0149185,0.65,0.6636554]},{"fov":38,"from":[-3.3335953,4.6,-8.4333226],"to":[0.0005887,0.65,0.7097467]},{"fov":38,"from":[-3.2905041,4.6,-8.3839056],"to":[0.0077662,0.65,0.7721805]},{"fov":38,"from":[-3.1163738,4.6,-8.3709356],"to":[0.0138247,0.65,0.8439631]},{"fov":38,"from":[-3.0756842,4.6,-8.3224903],"to":[0.0205302,0.65,0.9038826]},{"fov":38,"from":[-2.9326313,4.6,-8.3011086],"to":[0.0257409,0.65,0.9703817]},{"fov":38,"from":[-2.8992265,4.6,-8.2566846],"to":[0.0318991,0.65,1.0234556]},{"fov":38,"from":[-2.7896574,4.6,-8.2320478],"to":[0.0367021,0.65,1.0805346]},{"fov":38,"from":[-2.7638392,4.6,-8.1952824],"to":[0.0425051,0.65,1.1233511]},{"fov":38,"from":[-2.6905507,4.6,-8.1707578],"to":[0.0465216,0.65,1.1684571]},{"fov":38,"from":[-2.6726296,4.6,-8.1432824],"to":[0.0517341,0.65,1.1996477]},{"fov":38,"from":[-2.637549,4.6,-8.1207056],"to":[0.0548178,0.65,1.2314953]},{"fov":38,"from":[-2.6265825,4.6,-8.1040387],"to":[0.0592304,0.65,1.2500465]},{"fov":38,"from":[-2.6302667,4.6,-8.0849889],"to":[0.0612897,0.65,1.2674453]},{"fov":38,"from":[-2.623996,4.6,-8.0808054],"to":[0.0648586,0.65,1.2724059]},{"fov":38,"from":[-2.6316276,4.6,-8.0768319],"to":[0.0649735,0.65,1.2741489]},{"fov":38,"from":[-2.6317864,4.6,-8.0873157],"to":[0.0657047,0.65,1.2634085]},{"fov":38.254213,"from":[-2.643467,4.6,-8.101047],"to":[0.0637607,0.6586574,1.2468629]},{"fov":38.957037,"from":[-2.6498763,4.6,-8.124746],"to":[0.0617787,0.6825926,1.2218805]},{"fov":40.01875,"from":[-2.6653022,4.6,-8.1531825],"to":[0.058021,0.71875,1.190051]},{"fov":41.3496296,"from":[-2.6776376,4.6,-8.1879445],"to":[0.0536163,0.7640741,1.1529737]},{"fov":42.8599537,"from":[-2.6958618,4.6,-8.226734],"to":[0.0483653,0.8155093,1.1103811]},{"fov":44.46,"from":[-2.7122436,4.6,-8.2661916],"to":[0.0421589,0.87,1.0679268]},{"fov":46.0600463,"from":[-2.7310482,4.6,-8.3062807],"to":[0.0363608,0.9244907,1.0239897]},{"fov":47.5703704,"from":[-2.7496073,4.6,-8.3399285],"to":[0.029363,0.9759259,0.986905]},{"fov":48.90125,"from":[-2.7672532,4.6,-8.3756475],"to":[0.0240025,1.02125,0.9475167]},{"fov":49.962963,"from":[-2.786743,4.6,-8.4016919],"to":[0.0169703,1.0574074,0.9177337]},{"fov":50.665787,"from":[-2.803101,4.6,-8.4314016],"to":[0.0121371,1.0813426,0.884549]},{"fov":50.92,"from":[-2.8235315,4.6,-8.4489056],"to":[0.0051349,1.09,0.8629764]},{"fov":50.92,"from":[-2.8385612,4.6,-8.4717368],"to":[0.0008825,1.09,0.8368645]},{"fov":50.92,"from":[-2.8596709,4.6,-8.4804297],"to":[-0.0059287,1.09,0.8237981]},{"fov":50.92,"from":[-2.8728466,4.6,-8.4961335],"to":[-0.009272,1.09,0.8050729]},{"fov":50.92,"from":[-2.8935771,4.6,-8.4964668],"to":[-0.0152348,1.09,0.8001802]},{"fov":50.92,"from":[-2.9035653,4.6,-8.5053558],"to":[-0.0171013,1.09,0.7887728]},{"fov":50.92,"from":[-2.9232457,4.6,-8.4976372],"to":[-0.0218335,1.09,0.7918357]},{"fov":50.92,"from":[-2.9284778,4.6,-8.5001258],"to":[-0.0219563,1.09,0.7877498]},{"fov":50.92,"from":[-2.9444589,4.6,-8.4852239],"to":[-0.0252125,1.09,0.79866]},{"fov":50.92,"from":[-2.9452381,4.6,-8.4809132],"to":[-0.0242097,1.09,0.8024102]},{"fov":50.92,"from":[-2.957943,4.6,-8.4593987],"to":[-0.0262983,1.09,0.8205775]},{"fov":50.92,"from":[-2.9545693,4.6,-8.4495607],"to":[-0.0244216,1.09,0.8308884]},{"fov":50.92,"from":[-2.963915,4.6,-8.4239476],"to":[-0.0254599,1.09,0.8538744]},{"fov":50.92,"from":[-2.9562163,4.6,-8.4116475],"to":[-0.0228358,1.09,0.8677803]},{"fov":50.92,"from":[-2.961527,4.6,-8.385703],"to":[-0.0227292,1.09,0.8920105]},{"fov":50.92,"from":[-2.948517,4.6,-8.3742329],"to":[-0.0188384,1.09,0.9063642]},{"fov":50.92,"from":[-2.9491055,4.6,-8.3503173],"to":[-0.0171662,1.09,0.9295659]},{"fov":50.92,"from":[-2.9310944,4.6,-8.3408505],"to":[-0.0122638,1.09,0.9431642]},{"fov":50.92,"from":[-2.9281137,4.6,-8.3192517],"to":[-0.0090013,1.09,0.9646743]},{"fov":50.92,"from":[-2.9106884,4.6,-8.3103167],"to":[-0.0031392,1.09,0.9772372]},{"fov":50.92,"from":[-2.9056111,4.6,-8.2911475],"to":[0.0017522,1.09,0.9964646]},{"fov":50.92,"from":[-2.8890966,4.6,-8.2830837],"to":[0.0084908,1.09,1.007583]},{"fov":50.92,"from":[-2.8813597,4.6,-8.2671491],"to":[0.0150278,1.09,1.0238917]},{"fov":50.92,"from":[-2.866857,4.6,-8.260497],"to":[0.0214694,1.09,1.0330529]},{"fov":50.92,"from":[-2.8587333,4.6,-8.2498117],"to":[0.027477,1.09,1.0443957]},{"fov":50.92,"from":[-2.8460056,4.6,-8.247138],"to":[0.0332468,1.09,1.0492272]},{"fov":50.92,"from":[-2.836908,4.6,-8.2427644],"to":[0.0384604,1.09,1.0548028]},{"fov":50.92,"from":[-2.8265541,4.6,-8.243992],"to":[0.0432613,1.09,1.0552908]},{"fov":50.92,"from":[-2.8170946,4.6,-8.2438289],"to":[0.0469658,1.09,1.057228]},{"fov":50.92,"from":[-2.8095366,4.6,-8.2447523],"to":[0.0498924,1.09,1.0577293]},{"fov":50.92,"from":[-2.7984788,4.6,-8.2475714],"to":[0.0520537,1.09,1.0576402]},{"fov":50.92,"from":[-2.7921421,4.6,-8.2461505],"to":[0.0534832,1.09,1.060563]},{"fov":50.92,"from":[-2.7778451,4.6,-8.2476895],"to":[0.0549301,1.09,1.0629434]},{"fov":50.92,"from":[-2.7736172,4.6,-8.2419197],"to":[0.0553556,1.09,1.0698692]},{"fov":50.92,"from":[-2.759539,4.6,-8.2400024],"to":[0.0560375,1.09,1.0758458]},{"fov":50.92,"from":[-2.7573892,4.6,-8.2288975],"to":[0.0553119,1.09,1.0878193]},{"fov":50.92,"from":[-2.7438106,4.6,-8.2235964],"to":[0.0551744,1.09,1.0972502]},{"fov":50.92,"from":[-2.7438946,4.6,-8.2075774],"to":[0.0532868,1.09,1.1138107]},{"fov":50.92,"from":[-2.7312596,4.6,-8.1990332],"to":[0.0522742,1.09,1.1264394]},{"fov":50.92,"from":[-2.733827,4.6,-8.1791278],"to":[0.0494761,1.09,1.1464136]},{"fov":50.92,"from":[-2.722644,4.6,-8.169641],"to":[0.048199,1.09,1.1596103]},{"fov":50.92,"from":[-2.7278085,4.6,-8.1489913],"to":[0.0452194,1.09,1.1796108]},{"fov":50.92,"from":[-2.7184273,4.6,-8.1410126],"to":[0.0441632,1.09,1.1906857]},{"fov":50.92,"from":[-2.7266982,4.6,-8.1224847],"to":[0.0415237,1.09,1.2075447]},{"fov":50.92,"from":[-2.718869,4.6,-8.1185382],"to":[0.0410643,1.09,1.2139463]},{"fov":50.92,"from":[-2.7302135,4.6,-8.1033781],"to":[0.0390129,1.09,1.2263532]},{"fov":50.92,"from":[-2.7241336,4.6,-8.103599],"to":[0.0392109,1.09,1.2278761]},{"fov":50.92,"from":[-2.7384433,4.6,-8.0918012],"to":[0.0377819,1.09,1.2358498]},{"fov":50.92,"from":[-2.7343062,4.6,-8.0955184],"to":[0.0385954,1.09,1.2331212]},{"fov":50.92,"from":[-2.7508931,4.6,-8.0865941],"to":[0.037777,1.09,1.2373438]},{"fov":50.92,"from":[-2.7478399,4.6,-8.0923345],"to":[0.0388897,1.09,1.2321836]},{"fov":50.92,"from":[-2.7656297,4.6,-8.0844093],"to":[0.0383681,1.09,1.2349307]},{"fov":50.92,"from":[-2.7633693,4.6,-8.0897987],"to":[0.0393782,1.09,1.2299173]},{"fov":50.92,"from":[-2.7820059,4.6,-8.0801512],"to":[0.0386844,1.09,1.23415]},{"fov":50.92,"from":[-2.7801462,4.6,-8.0852072],"to":[0.039577,1.09,1.2293868]},{"fov":50.92,"from":[-2.7992448,4.6,-8.0741845],"to":[0.0387523,1.09,1.234858]},{"fov":50.92,"from":[-2.7977417,4.6,-8.0790063],"to":[0.0395403,1.09,1.2302542]},{"fov":50.92,"from":[-2.8169305,4.6,-8.0673575],"to":[0.0386862,1.09,1.2362952]},{"fov":50.92,"from":[-2.8156962,4.6,-8.0722041],"to":[0.0394042,1.09,1.231607]},{"fov":50.92,"from":[-2.8345786,4.6,-8.0606885],"to":[0.0386223,1.09,1.2375487]},{"fov":50.92,"from":[-2.8335081,4.6,-8.0658307],"to":[0.039305,1.09,1.2325264]},{"fov":50.92,"from":[-2.8516881,4.6,-8.0552489],"to":[0.0386968,1.09,1.237661]},{"fov":50.92,"from":[-2.8506949,4.6,-8.0610015],"to":[0.0393789,1.09,1.2320053]},{"fov":50.92,"from":[-2.8679177,4.6,-8.0515798],"to":[0.0389352,1.09,1.236192]},{"fov":50.92,"from":[-2.8674836,4.6,-8.0553482],"to":[0.0390986,1.09,1.2325083]},{"fov":50.92,"from":[-2.8837466,4.6,-8.0439355],"to":[0.0381493,1.09,1.2391149]},{"fov":50.92,"from":[-2.8826634,4.6,-8.045739],"to":[0.0377705,1.09,1.2377714]},{"fov":50.92,"from":[-2.8962231,4.6,-8.0330427],"to":[0.0364421,1.09,1.2466111]},{"fov":50.92,"from":[-2.8938163,4.6,-8.0330749],"to":[0.0357354,1.09,1.2475623]},{"fov":50.92,"from":[-2.9042253,4.6,-8.0192641],"to":[0.0340637,1.09,1.2586106]},{"fov":50.92,"from":[-2.9005747,4.6,-8.0164146],"to":[0.0329301,1.09,1.2629739]},{"fov":50.92,"from":[-2.90769,4.6,-8.000294],"to":[0.0308005,1.09,1.2775168]},{"fov":50.92,"from":[-2.9028378,4.6,-7.9942765],"to":[0.029231,1.09,1.2855657]},{"fov":50.92,"from":[-2.9067603,4.6,-7.9758203],"to":[0.0266526,1.09,1.3035971]},{"fov":50.92,"from":[-2.9021688,4.6,-7.9659797],"to":[0.0246381,1.09,1.3155235]},{"fov":50.8423441,"from":[-2.9051176,4.6,-7.9450161],"to":[0.0216807,1.0873554,1.3364898]},{"fov":50.6190834,"from":[-2.9004774,4.6,-7.9332457],"to":[0.0194512,1.0797521,1.3504237]},{"fov":50.2647784,"from":[-2.9016024,4.6,-7.9126271],"to":[0.016439,1.067686,1.3716357]},{"fov":49.7939895,"from":[-2.8958582,4.6,-7.9014735],"to":[0.0142862,1.0516529,1.3852675]},{"fov":49.2212772,"from":[-2.8947239,4.6,-7.884171],"to":[0.0115654,1.0321488,1.4037773]},{"fov":48.5612021,"from":[-2.8879088,4.6,-7.8762383],"to":[0.009807,1.0096694,1.4143883]},{"fov":47.8283246,"from":[-2.8848654,4.6,-7.8640861],"to":[0.007673,0.9847107,1.4281538]},{"fov":47.0372051,"from":[-2.8768741,4.6,-7.8605278],"to":[0.0064961,0.9577686,1.434561]},{"fov":46.2024042,"from":[-2.8717996,4.6,-7.8544892],"to":[0.005092,0.9293388,1.4426068]},{"fov":45.3384823,"from":[-2.8624488,4.6,-7.8554636],"to":[0.0045677,0.8999174,1.4446824]},{"fov":44.46,"from":[-2.8552029,4.6,-7.8556117],"to":[0.00399,0.87,1.4469425]},{"fov":43.5815177,"from":[-2.844716,4.6,-7.8598839],"to":[0.0039284,0.8400826,1.445906]},{"fov":42.7175958,"from":[-2.8355686,4.6,-7.8643121],"to":[0.0039646,0.8106612,1.444262]},{"fov":41.8827949,"from":[-2.8243612,4.6,-7.8693886],"to":[0.0040329,0.7822314,1.4425761]},{"fov":41.0916754,"from":[-2.8139326,4.6,-7.874823],"to":[0.0042271,0.7552893,1.4402441]},{"fov":40.3587979,"from":[-2.8020036,4.6,-7.8803862],"to":[0.0044208,0.7303306,1.4382233]},{"fov":39.6987228,"from":[-2.7905885,4.6,-7.8862946],"to":[0.0047055,0.7078512,1.4356597]},{"fov":39.1260105,"from":[-2.7784672,4.6,-7.8919901],"to":[0.0049913,0.6883471,1.433505]},{"fov":38.6552216,"from":[-2.7668243,4.6,-7.8981048],"to":[0.0053728,0.672314,1.4307441]},{"fov":38.3009166,"from":[-2.7550947,4.6,-7.903944],"to":[0.0058285,0.6602479,1.4282477]},{"fov":38.0776559,"from":[-2.7440151,4.6,-7.9103282],"to":[0.0062813,0.6526446,1.4250009]},{"fov":38,"from":[-2.7337247,4.6,-7.9165855],"to":[0.0065947,0.65,1.4216772]},{"fov":38,"from":[-2.7243443,4.6,-7.9233128],"to":[0.0068497,0.65,1.4176228]},{"fov":38,"from":[-2.7163371,4.6,-7.9298616],"to":[0.0068583,0.65,1.4134091]},{"fov":38,"from":[-2.7093848,4.6,-7.9368281],"to":[0.0068482,0.65,1.408469]},{"fov":38,"from":[-2.7037817,4.6,-7.9440963],"to":[0.006714,0.65,1.4028664]},{"fov":38,"from":[-2.699255,4.6,-7.9517974],"to":[0.0066836,0.65,1.3964856]},{"fov":38,"from":[-2.69615,4.6,-7.9596294],"to":[0.0065126,0.65,1.3896013]},{"fov":38,"from":[-2.6941615,4.6,-7.9677486],"to":[0.0065069,0.65,1.3820584]},{"fov":38,"from":[-2.6936137,4.6,-7.975871],"to":[0.0063863,0.65,1.374129]},{"fov":38,"from":[-2.693439,4.6,-7.984389],"to":[0.006561,0.65,1.365611]},{"fov":38,"from":[-2.6933666,4.6,-7.9932034],"to":[0.0066334,0.65,1.3567966]},{"fov":38,"from":[-2.6930071,4.6,-8.0025023],"to":[0.0069929,0.65,1.3474977]},{"fov":38,"from":[-2.6928935,4.6,-8.0119788],"to":[0.0071065,0.65,1.3380212]},{"fov":38,"from":[-2.6924714,4.6,-8.0217765],"to":[0.0075286,0.65,1.3282235]},{"fov":38,"from":[-2.6923257,4.6,-8.0316355],"to":[0.0076743,0.65,1.3183645]},{"fov":38,"from":[-2.6918591,4.6,-8.0416482],"to":[0.0081409,0.65,1.3083518]},{"fov":38,"from":[-2.6916907,4.6,-8.0516142],"to":[0.0083093,0.65,1.2983858]},{"fov":38,"from":[-2.6911976,4.6,-8.0615475],"to":[0.0088024,0.65,1.2884525]},{"fov":38,"from":[-2.6910155,4.6,-8.0713729],"to":[0.0089845,0.65,1.2786271]},{"fov":38,"from":[-2.690514,4.6,-8.0810405],"to":[0.009486,0.65,1.2689595]},{"fov":38,"from":[-2.6903275,4.6,-8.0905988],"to":[0.0096725,0.65,1.2594012]},{"fov":38,"from":[-2.6898355,4.6,-8.0998921],"to":[0.0101645,0.65,1.2501079]},{"fov":38,"from":[-2.6896487,4.6,-8.1091263],"to":[0.0103513,0.65,1.2408737]},{"fov":38,"from":[-2.6891743,4.6,-8.1179995],"to":[0.0108257,0.65,1.2320005]},{"fov":38,"from":[-2.6890464,4.6,-8.1266263],"to":[0.0109536,0.65,1.2233737]},{"fov":38,"from":[-2.6886798,4.6,-8.1348659],"to":[0.0113202,0.65,1.2151341]},{"fov":38,"from":[-2.6886905,4.6,-8.1426555],"to":[0.0113095,0.65,1.2073445]},{"fov":38,"from":[-2.6884891,4.6,-8.1500366],"to":[0.0115109,0.65,1.1999634]},{"fov":38,"from":[-2.6886364,4.6,-8.1567619],"to":[0.0113636,0.65,1.1932381]},{"fov":38,"from":[-2.6885416,4.6,-8.1630744],"to":[0.0114584,0.65,1.1869256]},{"fov":38,"from":[-2.6887525,4.6,-8.1685245],"to":[0.0112475,0.65,1.1814755]},{"fov":38,"from":[-2.6887457,4.6,-8.1735361],"to":[0.0112543,0.65,1.1764639]},{"fov":38,"from":[-2.6889913,4.6,-8.1774734],"to":[0.0110087,0.65,1.1725266]},{"fov":38,"from":[-2.6890315,4.6,-8.1810013],"to":[0.0109685,0.65,1.1689987]},{"fov":38,"from":[-2.6891804,4.6,-8.1834922],"to":[0.0108196,0.65,1.1665078]},{"fov":38,"from":[-2.6892655,4.6,-8.1857262],"to":[0.0107345,0.65,1.1642738]},{"fov":38,"from":[-2.6896467,4.6,-8.1872079],"to":[0.0103533,0.65,1.1627921]},{"fov":38,"from":[-2.6900895,4.6,-8.1884182],"to":[0.0099105,0.65,1.1615818]},{"fov":38,"from":[-2.6908754,4.6,-8.1889435],"to":[0.0091246,0.65,1.1610565]},{"fov":38,"from":[-2.691591,4.6,-8.1892905],"to":[0.008409,0.65,1.1607095]},{"fov":38,"from":[-2.6923753,4.6,-8.1895851],"to":[0.0076247,0.65,1.1604149]},{"fov":38,"from":[-2.6930989,4.6,-8.1898279],"to":[0.0069011,0.65,1.1601721]},{"fov":38,"from":[-2.6938047,4.6,-8.1900544],"to":[0.0061953,0.65,1.1599456]},{"fov":38,"from":[-2.6944995,4.6,-8.1902354],"to":[0.0055005,0.65,1.1597646]},{"fov":38,"from":[-2.6950477,4.6,-8.1904461],"to":[0.0049523,0.65,1.1595539]},{"fov":38,"from":[-2.6955417,4.6,-8.1906343],"to":[0.0044583,0.65,1.1593657]},{"fov":38,"from":[-2.6957707,4.6,-8.1908883],"to":[0.0042293,0.65,1.1591117]},{"fov":38,"from":[-2.6960204,4.6,-8.1911197],"to":[0.0039796,0.65,1.1588803]},{"fov":38,"from":[-2.6960601,4.6,-8.1914396],"to":[0.0039399,0.65,1.1585604]},{"fov":38,"from":[-2.6961616,4.6,-8.1917112],"to":[0.0038384,0.65,1.1582888]},{"fov":38,"from":[-2.6961361,4.6,-8.1918232],"to":[0.0038639,0.65,1.1581768]},{"fov":38,"from":[-2.696191,4.6,-8.1917303],"to":[0.003809,0.65,1.1582697]},{"fov":38,"from":[-2.6961018,4.6,-8.1911344],"to":[0.0038982,0.65,1.1588656]},{"fov":38,"from":[-2.6961025,4.6,-8.190158],"to":[0.0038975,0.65,1.159842]},{"fov":38,"from":[-2.6959383,4.6,-8.1887451],"to":[0.0040617,0.65,1.1612549]},{"fov":38,"from":[-2.6958685,4.6,-8.1870376],"to":[0.0041315,0.65,1.1629624]},{"fov":38,"from":[-2.6956156,4.6,-8.1849698],"to":[0.0043844,0.65,1.1650302]},{"fov":38,"from":[-2.695459,4.6,-8.1826421],"to":[0.004541,0.65,1.1673579]},{"fov":38,"from":[-2.6951037,4.6,-8.1800176],"to":[0.0048963,0.65,1.1699824]},{"fov":38,"from":[-2.694844,4.6,-8.1771689],"to":[0.005156,0.65,1.1728311]},{"fov":38,"from":[-2.6944122,4.6,-8.1740804],"to":[0.0055878,0.65,1.1759196]},{"fov":38,"from":[-2.6941296,4.6,-8.1707963],"to":[0.0058704,0.65,1.1792037]},{"fov":38,"from":[-2.693733,4.6,-8.1673241],"to":[0.006267,0.65,1.1826759]},{"fov":38,"from":[-2.6935344,4.6,-8.1636861],"to":[0.0064656,0.65,1.1863139]},{"fov":38,"from":[-2.6932483,4.6,-8.1599159],"to":[0.0067517,0.65,1.1900841]},{"fov":38,"from":[-2.69315,4.6,-8.1560186],"to":[0.00685,0.65,1.1939814]},{"fov":38,"from":[-2.6929853,4.6,-8.152045],"to":[0.0070147,0.65,1.197955]},{"fov":38,"from":[-2.6929942,4.6,-8.1479844],"to":[0.0070058,0.65,1.2020156]},{"fov":38,"from":[-2.6929617,4.6,-8.1439023],"to":[0.0070383,0.65,1.2060977]},{"fov":38,"from":[-2.6930846,4.6,-8.1397743],"to":[0.0069154,0.65,1.2102257]},{"fov":38,"from":[-2.6931952,4.6,-8.1356785],"to":[0.0068048,0.65,1.2143215]},{"fov":38,"from":[-2.693448,4.6,-8.131579],"to":[0.006552,0.65,1.218421]},{"fov":38,"from":[-2.6937651,4.6,-8.1275642],"to":[0.0062349,0.65,1.2224358]},{"fov":38,"from":[-2.6942108,4.6,-8.1235892],"to":[0.0057892,0.65,1.2264108]},{"fov":38,"from":[-2.6947415,4.6,-8.11976],"to":[0.0052585,0.65,1.23024]},{"fov":38,"from":[-2.6951922,4.6,-8.1160949],"to":[0.0048078,0.65,1.2339051]},{"fov":38,"from":[-2.6956524,4.6,-8.1126802],"to":[0.0043476,0.65,1.2373198]},{"fov":38,"from":[-2.6960411,4.6,-8.1094496],"to":[0.0039589,0.65,1.2405504]},{"fov":38,"from":[-2.6964147,4.6,-8.1065436],"to":[0.0035853,0.65,1.2434564]},{"fov":38,"from":[-2.697762,4.6,-8.1284424],"to":[0.002238,0.65,1.2215576]},{"fov":38,"from":[-2.6980329,4.6,-8.1261534],"to":[0.0019671,0.65,1.2238466]},{"fov":38,"from":[-2.7002033,4.6,-8.1703957],"to":[-0.0002033,0.65,1.1796043]},{"fov":38,"from":[-2.7003553,4.6,-8.1688318],"to":[-0.0003553,0.65,1.1811682]},{"fov":38,"from":[-2.7032132,4.6,-8.2326315],"to":[-0.0032132,0.65,1.1173685]},{"fov":38,"from":[-2.7032303,4.6,-8.2319009],"to":[-0.0032303,0.65,1.1180991]},{"fov":38,"from":[-2.7066459,4.6,-8.3124614],"to":[-0.0066459,0.65,1.0375386]},{"fov":38,"from":[-2.7066479,4.6,-8.3123773],"to":[-0.0066479,0.65,1.0376227]},{"fov":38,"from":[-2.7106034,4.6,-8.4064666],"to":[-0.0106034,0.65,0.9435334]},{"fov":38,"from":[-2.7106034,4.6,-8.4065236],"to":[-0.0106034,0.65,0.9434764]},{"fov":38,"from":[-2.7149848,4.6,-8.5106828],"to":[-0.0149848,0.65,0.8393172]},{"fov":38,"from":[-2.7149848,4.6,-8.5106828],"to":[-0.0149848,0.65,0.8393172]},{"fov":38,"from":[-2.7196705,4.6,-8.6220641],"to":[-0.0196705,0.65,0.7279359]},{"fov":38,"from":[-2.7196705,4.6,-8.6220641],"to":[-0.0196705,0.65,0.7279359]},{"fov":38,"from":[-2.7245387,4.6,-8.7377849],"to":[-0.0245387,0.65,0.6122151]},{"fov":38,"from":[-2.7245387,4.6,-8.7377849],"to":[-0.0245387,0.65,0.6122151]},{"fov":38,"from":[-2.7294678,4.6,-8.8549522],"to":[-0.0294678,0.65,0.4950478]},{"fov":38,"from":[-2.7294678,4.6,-8.8549522],"to":[-0.0294678,0.65,0.4950478]},{"fov":38,"from":[-2.734336,4.6,-8.970673],"to":[-0.034336,0.65,0.379327]},{"fov":38,"from":[-2.734336,4.6,-8.970673],"to":[-0.034336,0.65,0.379327]},{"fov":38,"from":[-2.7390217,4.6,-9.0820542],"to":[-0.0390217,0.65,0.2679458]},{"fov":38,"from":[-2.7390217,4.6,-9.0820542],"to":[-0.0390217,0.65,0.2679458]},{"fov":38,"from":[-2.7434031,4.6,-9.1862029],"to":[-0.0434031,0.65,0.1637971]},{"fov":38,"from":[-2.7434031,4.6,-9.1862029],"to":[-0.0434031,0.65,0.1637971]}],"starts":[0,30,60,96,126],"origin":-0.0426131},"ranged":{"solo1":[{"fov":44,"from":[-1.7009889,2.7,-5.4082738],"to":[-0.0009889,1.35,1.8917262]},{"fov":44,"from":[-1.7008461,2.7,-5.4083607],"to":[-0.0008461,1.35,1.8916393]},{"fov":44,"from":[-1.7005666,2.7,-5.4084171],"to":[-0.0005666,1.35,1.8915829]},{"fov":44,"from":[-1.7003354,2.7,-5.4084735],"to":[-0.0003354,1.35,1.8915265]},{"fov":44,"from":[-1.6999654,2.7,-5.4084842],"to":[3.46e-05,1.35,1.8915158]},{"fov":44,"from":[-1.6996539,2.7,-5.4084014],"to":[0.0003461,1.35,1.8915986]},{"fov":44,"from":[-1.6992037,2.7,-5.4082489],"to":[0.0007963,1.35,1.8917511]},{"fov":44,"from":[-1.6988093,2.7,-5.4079389],"to":[0.0011907,1.35,1.8920611]},{"fov":44,"from":[-1.6982889,2.7,-5.4075918],"to":[0.0017111,1.35,1.8924082]},{"fov":44,"from":[-1.6978209,2.7,-5.4070719],"to":[0.0021791,1.35,1.8929281]},{"fov":44,"from":[-1.6972405,2.7,-5.4065348],"to":[0.0027595,1.35,1.8934652]},{"fov":44,"from":[-1.696708,2.7,-5.4058223],"to":[0.003292,1.35,1.8941777]},{"fov":44,"from":[-1.6960778,2.7,-5.4051007],"to":[0.0039222,1.35,1.8948993]},{"fov":44,"from":[-1.6954898,2.7,-5.4042129],"to":[0.0045102,1.35,1.8957871]},{"fov":44,"from":[-1.69482,2.7,-5.4033241],"to":[0.00518,1.35,1.8966759]},{"fov":44,"from":[-1.6941858,2.7,-5.4022782],"to":[0.0058142,1.35,1.8977218]},{"fov":44,"from":[-1.6934972,2.7,-5.4012395],"to":[0.0065028,1.35,1.8987605]},{"fov":44,"from":[-1.6928366,2.7,-5.4000742],"to":[0.0071634,1.35,1.8999258]},{"fov":44,"from":[-1.6921704,2.7,-5.3989242],"to":[0.0078296,1.35,1.9010758]},{"fov":44,"from":[-1.6915341,2.7,-5.3976867],"to":[0.0084659,1.35,1.9023133]},{"fov":44,"from":[-1.690939,2.7,-5.3964727],"to":[0.009061,1.35,1.9035273]},{"fov":44,"from":[-1.6903739,2.7,-5.395218],"to":[0.0096261,1.35,1.904782]},{"fov":44,"from":[-1.6899054,2.7,-5.3939947],"to":[0.0100946,1.35,1.9060053]},{"fov":44,"from":[-1.6894221,2.7,-5.3927416],"to":[0.0105779,1.35,1.9072584]},{"fov":44,"from":[-1.6891197,2.7,-5.39156],"to":[0.0108803,1.35,1.90844]},{"fov":44,"from":[-1.6887609,2.7,-5.3903485],"to":[0.0112391,1.35,1.9096515]},{"fov":44,"from":[-1.6886506,2.7,-5.3892681],"to":[0.0113494,1.35,1.9107319]},{"fov":44,"from":[-1.6884687,2.7,-5.3881724],"to":[0.0115313,1.35,1.9118276]},{"fov":44,"from":[-1.6886395,2.7,-5.3872963],"to":[0.0113605,1.35,1.9127037]},{"fov":44,"from":[-1.6886644,2.7,-5.3863948],"to":[0.0113356,1.35,1.9136052]},{"fov":44,"from":[-1.6891243,2.7,-5.3857835],"to":[0.0108757,1.35,1.9142165]},{"fov":44,"from":[-1.6893647,2.7,-5.385137],"to":[0.0106353,1.35,1.914863]},{"fov":44,"from":[-1.6901239,2.7,-5.3848443],"to":[0.0098761,1.35,1.9151557]},{"fov":44,"from":[-1.6905894,2.7,-5.3845064],"to":[0.0094106,1.35,1.9154936]},{"fov":44,"from":[-1.6916484,2.7,-5.3845902],"to":[0.0083516,1.35,1.9154098]},{"fov":44,"from":[-1.6923497,2.7,-5.3846055],"to":[0.0076503,1.35,1.9153945]},{"fov":44,"from":[-1.6936985,2.7,-5.3850928],"to":[0.0063015,1.35,1.9149072]},{"fov":44,"from":[-1.6945888,2.7,-5.3853911],"to":[0.0054112,1.35,1.9146089]},{"fov":44,"from":[-1.6961002,2.7,-5.3860879],"to":[0.0038998,1.35,1.9139121]},{"fov":44,"from":[-1.6970469,2.7,-5.3864507],"to":[0.0029531,1.35,1.9135493]},{"fov":44,"from":[-1.6986187,2.7,-5.3871911],"to":[0.0013813,1.35,1.9128089]},{"fov":44,"from":[-1.699595,2.7,-5.3875901],"to":[0.000405,1.35,1.9124099]},{"fov":44,"from":[-1.7011998,2.7,-5.3883579],"to":[-0.0011998,1.35,1.9116421]},{"fov":44,"from":[-1.7021893,2.7,-5.3887858],"to":[-0.0021893,1.35,1.9112142]},{"fov":44,"from":[-1.7037997,2.7,-5.3895649],"to":[-0.0037997,1.35,1.9104351]},{"fov":44,"from":[-1.7047861,2.7,-5.3900964],"to":[-0.0047861,1.35,1.9099036]},{"fov":44,"from":[-1.7063747,2.7,-5.3910808],"to":[-0.0063747,1.35,1.9089192]},{"fov":44,"from":[-1.7073418,2.7,-5.3917745],"to":[-0.0073418,1.35,1.9082255]},{"fov":44,"from":[-1.7088811,2.7,-5.392896],"to":[-0.0088811,1.35,1.907104]},{"fov":44,"from":[-1.7097486,2.7,-5.3935973],"to":[-0.0097486,1.35,1.9064027]},{"fov":44,"from":[-1.711051,2.7,-5.3946061],"to":[-0.011051,1.35,1.9053939]},{"fov":44,"from":[-1.7116156,2.7,-5.3950701],"to":[-0.0116156,1.35,1.9049299]},{"fov":44,"from":[-1.7126051,2.7,-5.3958618],"to":[-0.0126051,1.35,1.9041382]},{"fov":44,"from":[-1.7128942,2.7,-5.3960915],"to":[-0.0128942,1.35,1.9039085]},{"fov":44,"from":[-1.7136072,2.7,-5.3966729],"to":[-0.0136072,1.35,1.9033271]},{"fov":44,"from":[-1.7136997,2.7,-5.396682],"to":[-0.0136997,1.35,1.903318]},{"fov":44,"from":[-1.7142008,2.7,-5.3970566],"to":[-0.0142008,1.35,1.9029434]},{"fov":44,"from":[-1.7141683,2.7,-5.3968685],"to":[-0.0141683,1.35,1.9031315]},{"fov":44,"from":[-1.7145149,2.7,-5.3970378],"to":[-0.0145149,1.35,1.9029622]},{"fov":44,"from":[-1.7143898,2.7,-5.3966739],"to":[-0.0143898,1.35,1.9033261]},{"fov":44,"from":[-1.7145906,2.7,-5.3966277],"to":[-0.0145906,1.35,1.9033723]},{"fov":44,"from":[-1.7143705,2.7,-5.3961093],"to":[-0.0143705,1.35,1.9038907]},{"fov":44,"from":[-1.7144351,2.7,-5.3958608],"to":[-0.0144351,1.35,1.9041392]},{"fov":44,"from":[-1.7141535,2.7,-5.395223],"to":[-0.0141535,1.35,1.904777]},{"fov":44,"from":[-1.7141063,2.7,-5.3947992],"to":[-0.0141063,1.35,1.9052008]},{"fov":44,"from":[-1.7138008,2.7,-5.3940918],"to":[-0.0138008,1.35,1.9059082]},{"fov":44,"from":[-1.7136819,2.7,-5.3935343],"to":[-0.0136819,1.35,1.9064657]},{"fov":44,"from":[-1.7133592,2.7,-5.3927761],"to":[-0.0133592,1.35,1.9072239]},{"fov":44,"from":[-1.7132022,2.7,-5.3921307],"to":[-0.0132022,1.35,1.9078693]},{"fov":44,"from":[-1.7128932,2.7,-5.3913532],"to":[-0.0128932,1.35,1.9086468]},{"fov":44,"from":[-1.7127123,2.7,-5.390658],"to":[-0.0127123,1.35,1.909342]},{"fov":44,"from":[-1.7124511,2.7,-5.3898947],"to":[-0.0124511,1.35,1.9101053]},{"fov":44,"from":[-1.7123327,2.7,-5.3892142],"to":[-0.0123327,1.35,1.9107858]},{"fov":44,"from":[-1.712133,2.7,-5.3884774],"to":[-0.012133,1.35,1.9115226]},{"fov":44,"from":[-1.7120781,2.7,-5.3878228],"to":[-0.0120781,1.35,1.9121772]},{"fov":44,"from":[-1.7119429,2.7,-5.3871246],"to":[-0.0119429,1.35,1.9128754]},{"fov":44,"from":[-1.7119526,2.7,-5.3865071],"to":[-0.0119526,1.35,1.9134929]},{"fov":44,"from":[-1.711885,2.7,-5.3858597],"to":[-0.011885,1.35,1.9141403]},{"fov":44,"from":[-1.7119602,2.7,-5.3853012],"to":[-0.0119602,1.35,1.9146988]},{"fov":44,"from":[-1.7119526,2.7,-5.3847168],"to":[-0.0119526,1.35,1.9152832]},{"fov":44,"from":[-1.7120837,2.7,-5.3842381],"to":[-0.0120837,1.35,1.9157619]},{"fov":44,"from":[-1.7121294,2.7,-5.3837395],"to":[-0.0121294,1.35,1.9162605]},{"fov":44,"from":[-1.7122971,2.7,-5.3833711],"to":[-0.0122971,1.35,1.9166289]},{"fov":44,"from":[-1.71238,2.7,-5.382991],"to":[-0.01238,1.35,1.917009]},{"fov":44,"from":[-1.7125776,2.7,-5.3827506],"to":[-0.0125776,1.35,1.9172494]},{"fov":44,"from":[-1.7126833,2.7,-5.3825194],"to":[-0.0126833,1.35,1.9174806]},{"fov":44,"from":[-1.7128947,2.7,-5.3824345],"to":[-0.0128947,1.35,1.9175655]},{"fov":44,"from":[-1.7130111,2.7,-5.3823806],"to":[-0.0130111,1.35,1.9176194]},{"fov":44,"from":[-1.7132327,2.7,-5.382466],"to":[-0.0132327,1.35,1.917534]},{"fov":44,"from":[-1.7133496,2.7,-5.3826159],"to":[-0.0133496,1.35,1.9173841]},{"fov":44,"from":[-1.7135788,2.7,-5.3828853],"to":[-0.0135788,1.35,1.9171147]},{"fov":44,"from":[-1.713688,2.7,-5.383274],"to":[-0.013688,1.35,1.916726]},{"fov":44,"from":[-1.7139233,2.7,-5.38374],"to":[-0.0139233,1.35,1.91626]},{"fov":44,"from":[-1.7139701,2.7,-5.3843209],"to":[-0.0139701,1.35,1.9156791]},{"fov":44,"from":[-1.7140463,2.7,-5.384856],"to":[-0.0140463,1.35,1.915144]},{"fov":44,"from":[-1.713841,2.7,-5.385473],"to":[-0.013841,1.35,1.914527]},{"fov":44,"from":[-1.7136829,2.7,-5.3860086],"to":[-0.0136829,1.35,1.9139914]},{"fov":44,"from":[-1.7132408,2.7,-5.3866443],"to":[-0.0132408,1.35,1.9133557]},{"fov":44,"from":[-1.7128841,2.7,-5.3871886],"to":[-0.0128841,1.35,1.9128114]},{"fov":44,"from":[-1.7122809,2.7,-5.3878375],"to":[-0.0122809,1.35,1.9121625]},{"fov":44,"from":[-1.7118001,2.7,-5.3884006],"to":[-0.0118001,1.35,1.9115994]},{"fov":44,"from":[-1.7111186,2.7,-5.3890699],"to":[-0.0111186,1.35,1.9109301]},{"fov":44,"from":[-1.7105957,2.7,-5.3896523],"to":[-0.0105957,1.35,1.9103477]},{"fov":44,"from":[-1.7098909,2.7,-5.390351],"to":[-0.0098909,1.35,1.909649]},{"fov":44,"from":[-1.7093562,2.7,-5.3909426],"to":[-0.0093562,1.35,1.9090574]},{"fov":44,"from":[-1.7086402,2.7,-5.3916586],"to":[-0.0086402,1.35,1.9083414]},{"fov":44,"from":[-1.708103,2.7,-5.3922491],"to":[-0.008103,1.35,1.9077509]},{"fov":44,"from":[-1.707388,2.7,-5.3929702],"to":[-0.007388,1.35,1.9070298]},{"fov":44,"from":[-1.7068575,2.7,-5.3935496],"to":[-0.0068575,1.35,1.9064504]},{"fov":44,"from":[-1.7061557,2.7,-5.3942636],"to":[-0.0061557,1.35,1.9057364]},{"fov":44,"from":[-1.7056409,2.7,-5.3948216],"to":[-0.0056409,1.35,1.9051784]},{"fov":44,"from":[-1.7049645,2.7,-5.3955163],"to":[-0.0049645,1.35,1.9044837]},{"fov":44,"from":[-1.7044746,2.7,-5.3960427],"to":[-0.0044746,1.35,1.9039573]},{"fov":44,"from":[-1.7038358,2.7,-5.3967059],"to":[-0.0038358,1.35,1.9032941]},{"fov":44,"from":[-1.70338,2.7,-5.3971907],"to":[-0.00338,1.35,1.9028093]},{"fov":44,"from":[-1.702791,2.7,-5.3978102],"to":[-0.002791,1.35,1.9021898]}],"solo2":[{"fov":44,"from":[-1.6888062,2.7013984,-5.3935851],"to":[0.0111938,1.3518646,1.9064149]},{"fov":44,"from":[-1.6887726,2.7021839,-5.3932071],"to":[0.0112274,1.3529119,1.9067929]},{"fov":44,"from":[-1.6890501,2.7033588,-5.3930592],"to":[0.0109499,1.3544784,1.9069408]},{"fov":44,"from":[-1.689171,2.704217,-5.3929291],"to":[0.010829,1.3556227,1.9070709]},{"fov":44,"from":[-1.689635,2.7054716,-5.3930429],"to":[0.010365,1.3572954,1.9069571]},{"fov":44,"from":[-1.6899303,2.7063573,-5.3932045],"to":[0.0100697,1.3584763,1.9067955]},{"fov":44,"from":[-1.6905858,2.7076393,-5.3936111],"to":[0.0094142,1.3601858,1.9063889]},{"fov":44,"from":[-1.6910178,2.7085116,-5.3939932],"to":[0.0089822,1.3613488,1.9060068]},{"fov":44,"from":[-1.6917531,2.709782,-5.3945024],"to":[0.0082469,1.3630427,1.9054976]},{"fov":44,"from":[-1.6921983,2.7106086,-5.3948856],"to":[0.0078017,1.3641448,1.9051144]},{"fov":44,"from":[-1.6929265,2.7118106,-5.3953359],"to":[0.0070735,1.3657475,1.9046641]},{"fov":44,"from":[-1.6933671,2.7125078,-5.3956906],"to":[0.0066329,1.3666771,1.9043094]},{"fov":44,"from":[-1.6940761,2.7135288,-5.3960697],"to":[0.0059239,1.3680384,1.9039303]},{"fov":44,"from":[-1.694505,2.7140008,-5.3963878],"to":[0.005495,1.3686678,1.9036122]},{"fov":44,"from":[-1.6951824,2.7147767,-5.3966836],"to":[0.0048176,1.3697023,1.9033164]},{"fov":44,"from":[-1.6955925,2.7150313,-5.3970388],"to":[0.0044075,1.3700417,1.9029612]},{"fov":44,"from":[-1.6962475,2.7156002,-5.3974494],"to":[0.0037525,1.3708002,1.9025506]},{"fov":44,"from":[-1.6966637,2.7156988,-5.3978992],"to":[0.0033363,1.3709317,1.9021008]},{"fov":44,"from":[-1.6973142,2.7160989,-5.3983713],"to":[0.0026858,1.3714652,1.9016287]},{"fov":44,"from":[-1.697737,2.7160468,-5.3988347],"to":[0.002263,1.3713957,1.9011653]},{"fov":44,"from":[-1.698387,2.7162733,-5.3992281],"to":[0.001613,1.3716977,1.9007719]},{"fov":44,"from":[-1.6988042,2.7160775,-5.3995909],"to":[0.0011958,1.3714367,1.9004091]},{"fov":44,"from":[-1.6994557,2.7161254,-5.3998475],"to":[0.0005443,1.3715005,1.9001525]},{"fov":44,"from":[-1.6998755,2.7158124,-5.4000595],"to":[0.0001245,1.3710832,1.8999405]},{"fov":44,"from":[-1.7005178,2.7156784,-5.4001525],"to":[-0.0005178,1.3709046,1.8998475]},{"fov":44,"from":[-1.7009036,2.7152105,-5.4002226],"to":[-0.0009036,1.3702806,1.8997774]},{"fov":44,"from":[-1.7015251,2.7148447,-5.4002292],"to":[-0.0015251,1.3697929,1.8997708]},{"fov":44,"from":[-1.7018635,2.7141667,-5.4002516],"to":[-0.0018635,1.3688889,1.8997484]},{"fov":44,"from":[-1.7025262,2.7135042,-5.4002998],"to":[-0.0025262,1.3680055,1.8997002]},{"fov":44,"from":[-1.7028042,2.7125949,-5.4003075],"to":[-0.0028042,1.3667932,1.8996925]},{"fov":44,"from":[-1.7035116,2.7116679,-5.4003933],"to":[-0.0035116,1.3655572,1.8996067]},{"fov":44,"from":[-1.7037977,2.7106254,-5.4003872],"to":[-0.0037977,1.3641671,1.8996128]},{"fov":44,"from":[-1.7046032,2.7095418,-5.4005067],"to":[-0.0046032,1.3627224,1.8994933]},{"fov":44,"from":[-1.704903,2.7084181,-5.4004879],"to":[-0.004903,1.3612242,1.8995121]},{"fov":44,"from":[-1.7058086,2.7072824,-5.4006368],"to":[-0.0058086,1.3597099,1.8993632]},{"fov":44,"from":[-1.7061171,2.7061377,-5.4006063],"to":[-0.0061171,1.3581836,1.8993937]},{"fov":44,"from":[-1.7071034,2.7050065,-5.4007806],"to":[-0.0071034,1.3566753,1.8992194]},{"fov":44,"from":[-1.7074155,2.7038936,-5.4007394],"to":[-0.0074155,1.3551915,1.8992606]},{"fov":44,"from":[-1.7084634,2.7028177,-5.4009351],"to":[-0.0084634,1.353757,1.8990649]},{"fov":44,"from":[-1.7087739,2.7017832,-5.4008842],"to":[-0.0087739,1.3523776,1.8991158]},{"fov":44,"from":[-1.7098639,2.7008048,-5.4010972],"to":[-0.0098639,1.3510731,1.8989028]},{"fov":44,"from":[-1.7101678,2.7,-5.4010377],"to":[-0.0101678,1.35,1.8989623]},{"fov":44,"from":[-1.7112807,2.7,-5.4012639],"to":[-0.0112807,1.35,1.8987361]},{"fov":44,"from":[-1.711573,2.7,-5.4011968],"to":[-0.011573,1.35,1.8988032]},{"fov":44,"from":[-1.7126894,2.7,-5.4014321],"to":[-0.0126894,1.35,1.8985679]},{"fov":44,"from":[-1.7129649,2.7,-5.4013584],"to":[-0.0129649,1.35,1.8986416]},{"fov":44,"from":[-1.7140656,2.7,-5.4015988],"to":[-0.0140656,1.35,1.8984012]},{"fov":44,"from":[-1.7143192,2.7,-5.4015195],"to":[-0.0143192,1.35,1.8984805]},{"fov":44,"from":[-1.7153849,2.7,-5.4017609],"to":[-0.0153849,1.35,1.8982391]},{"fov":44,"from":[-1.7155475,2.7,-5.4016343],"to":[-0.0155475,1.35,1.8983657]},{"fov":44,"from":[-1.7163987,2.7,-5.4017553],"to":[-0.0163987,1.35,1.8982447]},{"fov":44,"from":[-1.7162899,2.7,-5.4014478],"to":[-0.0162899,1.35,1.8985522]},{"fov":44,"from":[-1.7168586,2.7,-5.4014021],"to":[-0.0168586,1.35,1.8985979]},{"fov":44,"from":[-1.7165181,2.7,-5.400932],"to":[-0.0165181,1.35,1.899068]},{"fov":44,"from":[-1.716849,2.7,-5.4007531],"to":[-0.016849,1.35,1.8992469]},{"fov":44,"from":[-1.7163677,2.7,-5.4001494],"to":[-0.0163677,1.35,1.8998506]},{"fov":44,"from":[-1.7165334,2.7,-5.3998689],"to":[-0.0165334,1.35,1.9001311]},{"fov":44,"from":[-1.7159952,2.7,-5.3991701],"to":[-0.0159952,1.35,1.9008299]},{"fov":44,"from":[-1.7160613,2.7,-5.3988068],"to":[-0.0160613,1.35,1.9011932]},{"fov":44,"from":[-1.7155109,2.7,-5.3980496],"to":[-0.0155109,1.35,1.9019504]},{"fov":44,"from":[-1.7155058,2.7,-5.3976105],"to":[-0.0155058,1.35,1.9023895]},{"fov":44,"from":[-1.7149763,2.7,-5.3968081],"to":[-0.0149763,1.35,1.9031919]},{"fov":44,"from":[-1.7149189,2.7,-5.3963121],"to":[-0.0149189,1.35,1.9036879]},{"fov":44,"from":[-1.7144229,2.7,-5.3955127],"to":[-0.0144229,1.35,1.9044873]},{"fov":44,"from":[-1.7143233,2.7,-5.3949562],"to":[-0.0143233,1.35,1.9050438]},{"fov":44,"from":[-1.7138745,2.7,-5.3941762],"to":[-0.0138745,1.35,1.9058238]},{"fov":44,"from":[-1.7137449,2.7,-5.3935663],"to":[-0.0137449,1.35,1.9064337]},{"fov":44,"from":[-1.7133699,2.7,-5.3927868],"to":[-0.0133699,1.35,1.9072132]},{"fov":44,"from":[-1.7132129,2.7,-5.3921307],"to":[-0.0132129,1.35,1.9078693]},{"fov":44,"from":[-1.7128932,2.7,-5.3913532],"to":[-0.0128932,1.35,1.9086468]},{"fov":44,"from":[-1.7127123,2.7,-5.390658],"to":[-0.0127123,1.35,1.909342]},{"fov":44,"from":[-1.7124511,2.7,-5.3898947],"to":[-0.0124511,1.35,1.9101053]},{"fov":44,"from":[-1.7123327,2.7,-5.3892142],"to":[-0.0123327,1.35,1.9107858]},{"fov":44,"from":[-1.712133,2.7,-5.3884774],"to":[-0.012133,1.35,1.9115226]},{"fov":44,"from":[-1.7120781,2.7,-5.3878228],"to":[-0.0120781,1.35,1.9121772]},{"fov":44,"from":[-1.7119429,2.7,-5.3871246],"to":[-0.0119429,1.35,1.9128754]},{"fov":44,"from":[-1.7119526,2.7,-5.3865071],"to":[-0.0119526,1.35,1.9134929]},{"fov":44,"from":[-1.711885,2.7,-5.3858597],"to":[-0.011885,1.35,1.9141403]},{"fov":44,"from":[-1.7119602,2.7,-5.3853012],"to":[-0.0119602,1.35,1.9146988]},{"fov":44,"from":[-1.7119526,2.7,-5.3847168],"to":[-0.0119526,1.35,1.9152832]},{"fov":44,"from":[-1.7120837,2.7,-5.3842381],"to":[-0.0120837,1.35,1.9157619]},{"fov":44,"from":[-1.7121294,2.7,-5.3837395],"to":[-0.0121294,1.35,1.9162605]},{"fov":44,"from":[-1.7122971,2.7,-5.3833711],"to":[-0.0122971,1.35,1.9166289]},{"fov":44,"from":[-1.71238,2.7,-5.382991],"to":[-0.01238,1.35,1.917009]},{"fov":44,"from":[-1.7125776,2.7,-5.3827506],"to":[-0.0125776,1.35,1.9172494]},{"fov":44,"from":[-1.7126833,2.7,-5.3825194],"to":[-0.0126833,1.35,1.9174806]},{"fov":44,"from":[-1.7128947,2.7,-5.3824345],"to":[-0.0128947,1.35,1.9175655]},{"fov":44,"from":[-1.7130111,2.7,-5.3823806],"to":[-0.0130111,1.35,1.9176194]},{"fov":44,"from":[-1.7132327,2.7,-5.382466],"to":[-0.0132327,1.35,1.917534]},{"fov":44,"from":[-1.7133496,2.7,-5.3826159],"to":[-0.0133496,1.35,1.9173841]},{"fov":44,"from":[-1.7135788,2.7,-5.3828853],"to":[-0.0135788,1.35,1.9171147]},{"fov":44,"from":[-1.713688,2.7,-5.383274],"to":[-0.013688,1.35,1.916726]},{"fov":44,"from":[-1.7139233,2.7,-5.38374],"to":[-0.0139233,1.35,1.91626]},{"fov":44,"from":[-1.7139701,2.7,-5.3843209],"to":[-0.0139701,1.35,1.9156791]},{"fov":44,"from":[-1.7140463,2.7,-5.384856],"to":[-0.0140463,1.35,1.915144]},{"fov":44,"from":[-1.713841,2.7,-5.385473],"to":[-0.013841,1.35,1.914527]},{"fov":44,"from":[-1.7136829,2.7,-5.3860086],"to":[-0.0136829,1.35,1.9139914]},{"fov":44,"from":[-1.7132408,2.7,-5.3866443],"to":[-0.0132408,1.35,1.9133557]},{"fov":44,"from":[-1.7128841,2.7,-5.3871886],"to":[-0.0128841,1.35,1.9128114]},{"fov":44,"from":[-1.7122809,2.7,-5.3878375],"to":[-0.0122809,1.35,1.9121625]},{"fov":44,"from":[-1.7118001,2.7,-5.3884006],"to":[-0.0118001,1.35,1.9115994]},{"fov":44,"from":[-1.7111186,2.7,-5.3890699],"to":[-0.0111186,1.35,1.9109301]},{"fov":44,"from":[-1.7105957,2.7,-5.3896523],"to":[-0.0105957,1.35,1.9103477]},{"fov":44,"from":[-1.7098909,2.7,-5.390351],"to":[-0.0098909,1.35,1.909649]},{"fov":44,"from":[-1.7093562,2.7,-5.3909426],"to":[-0.0093562,1.35,1.9090574]},{"fov":44,"from":[-1.7086402,2.7,-5.3916586],"to":[-0.0086402,1.35,1.9083414]},{"fov":44,"from":[-1.708103,2.7,-5.3922491],"to":[-0.008103,1.35,1.9077509]},{"fov":44,"from":[-1.707388,2.7,-5.3929702],"to":[-0.007388,1.35,1.9070298]},{"fov":44,"from":[-1.7068575,2.7,-5.3935496],"to":[-0.0068575,1.35,1.9064504]},{"fov":44,"from":[-1.7061557,2.7,-5.3942636],"to":[-0.0061557,1.35,1.9057364]},{"fov":44,"from":[-1.7056409,2.7,-5.3948216],"to":[-0.0056409,1.35,1.9051784]},{"fov":44,"from":[-1.7049645,2.7,-5.3955163],"to":[-0.0049645,1.35,1.9044837]},{"fov":44,"from":[-1.7044746,2.7,-5.3960427],"to":[-0.0044746,1.35,1.9039573]},{"fov":44,"from":[-1.7038358,2.7,-5.3967059],"to":[-0.0038358,1.35,1.9032941]},{"fov":44,"from":[-1.70338,2.7,-5.3971907],"to":[-0.00338,1.35,1.9028093]},{"fov":44,"from":[-1.702791,2.7,-5.3978102],"to":[-0.002791,1.35,1.9021898]}],"solo3":[{"fov":44,"from":[-1.3941037,2.7043212,-5.6234302],"to":[0.3058963,1.3557616,1.6765698]},{"fov":44,"from":[-1.3328483,2.7018916,-5.6672853],"to":[0.3671517,1.3525221,1.6327147]},{"fov":44,"from":[-1.3332508,2.7007025,-5.6690075],"to":[0.3667492,1.3509366,1.6309925]},{"fov":44,"from":[-1.2704195,2.7,-5.7141661],"to":[0.4295805,1.35,1.5858339]},{"fov":44,"from":[-1.2708123,2.7,-5.7161185],"to":[0.4291877,1.35,1.5838815]},{"fov":44,"from":[-1.2074423,2.7,-5.7618386],"to":[0.4925577,1.35,1.5381614]},{"fov":44,"from":[-1.2078204,2.7,-5.7639883],"to":[0.4921796,1.35,1.5360117]},{"fov":44,"from":[-1.1449607,2.7,-5.8095259],"to":[0.5550393,1.35,1.4904741]},{"fov":44,"from":[-1.145319,2.7,-5.8118387],"to":[0.554681,1.35,1.4881613]},{"fov":44,"from":[-1.0840077,2.7,-5.8564265],"to":[0.6159923,1.35,1.4435735]},{"fov":44,"from":[-1.0843411,2.7,-5.8588567],"to":[0.6156589,1.35,1.4411433]},{"fov":44,"from":[-1.0256495,2.7,-5.901642],"to":[0.6743505,1.35,1.398358]},{"fov":44,"from":[-1.0259955,2.7,-5.9038984],"to":[0.6740045,1.35,1.3961016]},{"fov":44,"from":[-0.9710462,2.7,-5.943695],"to":[0.7289538,1.35,1.356305]},{"fov":44,"from":[-0.971652,2.7,-5.9444426],"to":[0.728348,1.35,1.3555574]},{"fov":44,"from":[-0.9218806,2.7,-5.978547],"to":[0.7781194,1.35,1.321453]},{"fov":44,"from":[-0.9231608,2.7,-5.9756793],"to":[0.7768392,1.35,1.3243207]},{"fov":44,"from":[-0.8800614,2.7,-6.0011289],"to":[0.8199386,1.35,1.2988711]},{"fov":44,"from":[-0.8825586,2.7,-5.9919708],"to":[0.8174414,1.35,1.3080292]},{"fov":44,"from":[-0.8473224,2.7,-6.0074324],"to":[0.8526776,1.35,1.2925676]},{"fov":44,"from":[-0.8509549,2.7,-5.9922401],"to":[0.8490451,1.35,1.3077599]},{"fov":44,"from":[-0.8245373,2.7,-5.9972585],"to":[0.8754627,1.35,1.3027415]},{"fov":44,"from":[-0.8291862,2.7,-5.9765554],"to":[0.8708138,1.35,1.3234446]},{"fov":44,"from":[-0.8125192,2.7,-5.9709237],"to":[0.8874808,1.35,1.3290763]},{"fov":44,"from":[-0.8180529,2.7,-5.9453182],"to":[0.8819471,1.35,1.3546818]},{"fov":44,"from":[-0.8120684,2.7,-5.9288433],"to":[0.8879316,1.35,1.3711567]},{"fov":44,"from":[-0.8183435,2.7,-5.8989679],"to":[0.8816565,1.35,1.4010321]},{"fov":44,"from":[-0.8239844,2.7,-5.8714587],"to":[0.8760156,1.35,1.4285413]},{"fov":44,"from":[-0.8308577,2.7,-5.837926],"to":[0.8691423,1.35,1.462074]},{"fov":44,"from":[-0.8369681,2.7,-5.8075399],"to":[0.8630319,1.35,1.4924601]},{"fov":44,"from":[-0.8443759,2.7,-5.7710704],"to":[0.8556241,1.35,1.5289296]},{"fov":44,"from":[-0.8509331,2.7,-5.738464],"to":[0.8490669,1.35,1.561536]},{"fov":44,"from":[-0.858844,2.7,-5.6994886],"to":[0.841156,1.35,1.6005114]},{"fov":44,"from":[-0.865853,2.7,-5.6649085],"to":[0.834147,1.35,1.6350915]},{"fov":44,"from":[-0.8742497,2.7,-5.6239003],"to":[0.8257503,1.35,1.6760997]},{"fov":44,"from":[-0.8816957,2.7,-5.5877275],"to":[0.8183043,1.35,1.7122725]},{"fov":44,"from":[-0.8905295,2.7,-5.5452064],"to":[0.8094705,1.35,1.7547936]},{"fov":44,"from":[-0.8983566,2.7,-5.5079222],"to":[0.8016434,1.35,1.7920778]},{"fov":44,"from":[-0.9074938,2.7,-5.4646043],"to":[0.7925062,1.35,1.8353957]},{"fov":44,"from":[-0.915542,2.7,-5.4269141],"to":[0.784458,1.35,1.8730859]},{"fov":44,"from":[-0.9247798,2.7,-5.3836247],"to":[0.7752202,1.35,1.9163753]},{"fov":44,"from":[-0.9328453,2.7,-5.3462709],"to":[0.7671547,1.35,1.9537291]},{"fov":44,"from":[-0.9419723,2.7,-5.3038606],"to":[0.7580277,1.35,1.9961394]},{"fov":44,"from":[-0.9498436,2.7,-5.2675867],"to":[0.7501564,1.35,2.0324133]},{"fov":44,"from":[-0.9586409,2.7,-5.2268849],"to":[0.7413591,1.35,2.0731151]},{"fov":44,"from":[-0.9661438,2.7,-5.1924247],"to":[0.7338562,1.35,2.1075753]},{"fov":44,"from":[-0.9744272,2.7,-5.1542395],"to":[0.7255728,1.35,2.1457605]},{"fov":44,"from":[-0.9814224,2.7,-5.1222842],"to":[0.7185776,1.35,2.1777158]},{"fov":44,"from":[-0.9890305,2.7,-5.0874149],"to":[0.7109695,1.35,2.2125851]},{"fov":44,"from":[-0.9953671,2.7,-5.0586576],"to":[0.7046329,1.35,2.2413424]},{"fov":44,"from":[-1.0021382,2.7,-5.0278833],"to":[0.6978618,1.35,2.2721167]},{"fov":44,"from":[-1.0076759,2.7,-5.0030192],"to":[0.6923241,1.35,2.2969808]},{"fov":44,"from":[-1.0134484,2.7,-4.9771199],"to":[0.6865516,1.35,2.3228801]},{"fov":44,"from":[-1.0180353,2.7,-4.9568229],"to":[0.6819647,1.35,2.3431771]},{"fov":44,"from":[-1.0226476,2.7,-4.9365681],"to":[0.6773524,1.35,2.3634319]},{"fov":44,"from":[-1.0261658,2.7,-4.9214185],"to":[0.6738342,1.35,2.3785815]},{"fov":44,"from":[-1.029503,2.7,-4.9073087],"to":[0.670497,1.35,2.3926913]},{"fov":44,"from":[-1.0318951,2.7,-4.8975047],"to":[0.6681049,1.35,2.4024953]},{"fov":44,"from":[-1.0340803,2.7,-4.8888483],"to":[0.6659197,1.35,2.4111517]},{"fov":44,"from":[-1.0356465,2.7,-4.882841],"to":[0.6643535,1.35,2.417159]},{"fov":44,"from":[-1.0370374,2.7,-4.8778394],"to":[0.6629626,1.35,2.4221606]},{"fov":44,"from":[-1.038221,2.7,-4.8733999],"to":[0.661779,1.35,2.4266001]},{"fov":44,"from":[-1.0394051,2.7,-4.8691911],"to":[0.6605949,1.35,2.4308089]},{"fov":44,"from":[-1.0404154,2.7,-4.8653898],"to":[0.6595846,1.35,2.4346102]},{"fov":44,"from":[-1.0414195,2.7,-4.8617258],"to":[0.6585805,1.35,2.4382742]},{"fov":44,"from":[-1.0422545,2.7,-4.858388],"to":[0.6577455,1.35,2.441612]},{"fov":44,"from":[-1.0430757,2.7,-4.8552454],"to":[0.6569243,1.35,2.4447546]},{"fov":44,"from":[-1.0437226,2.7,-4.852332],"to":[0.6562774,1.35,2.447668]},{"fov":44,"from":[-1.0443909,2.7,-4.8495349],"to":[0.6556091,1.35,2.4504651]},{"fov":44,"from":[-1.0448681,2.7,-4.8468313],"to":[0.6551319,1.35,2.4531687]},{"fov":44,"from":[-1.0453986,2.7,-4.8441923],"to":[0.6546014,1.35,2.4558077]},{"fov":44,"from":[-1.0457213,2.7,-4.841594],"to":[0.6542787,1.35,2.458406]},{"fov":44,"from":[-1.0461147,2.7,-4.8390769],"to":[0.6538853,1.35,2.4609231]},{"fov":44,"from":[-1.0462854,2.7,-4.8365477],"to":[0.6537146,1.35,2.4634523]},{"fov":44,"from":[-1.0465517,2.7,-4.8341256],"to":[0.6534483,1.35,2.4658744]},{"fov":44,"from":[-1.0466198,2.7,-4.8316726],"to":[0.6533802,1.35,2.4683274]},{"fov":44,"from":[-1.0468394,2.7,-4.8290676],"to":[0.6531606,1.35,2.4709324]},{"fov":44,"from":[-1.0469059,2.7,-4.8263417],"to":[0.6530941,1.35,2.4736583]},{"fov":44,"from":[-1.0471895,2.7,-4.8233566],"to":[0.6528105,1.35,2.4766434]},{"fov":44,"from":[-1.0473542,2.7,-4.8201728],"to":[0.6526458,1.35,2.4798272]},{"fov":44,"from":[-1.0477887,2.7,-4.8166796],"to":[0.6522113,1.35,2.4833204]},{"fov":44,"from":[-1.0481261,2.7,-4.8129454],"to":[0.6518739,1.35,2.4870546]},{"fov":44,"from":[-1.0487491,2.7,-4.8089358],"to":[0.6512509,1.35,2.4910642]},{"fov":44,"from":[-1.0492593,2.7,-4.8047178],"to":[0.6507407,1.35,2.4952822]},{"fov":44,"from":[-1.0500425,2.7,-4.8002809],"to":[0.6499575,1.35,2.4997191]},{"fov":44,"from":[-1.0506787,2.7,-4.7956914],"to":[0.6493213,1.35,2.5043086]},{"fov":44,"from":[-1.051568,2.7,-4.7909404],"to":[0.648432,1.35,2.5090596]},{"fov":44,"from":[-1.0522678,2.7,-4.7860948],"to":[0.6477322,1.35,2.5139052]},{"fov":44,"from":[-1.0532054,2.7,-4.7811461],"to":[0.6467946,1.35,2.5188539]},{"fov":44,"from":[-1.0539245,2.7,-4.7761511],"to":[0.6460755,1.35,2.5238489]},{"fov":44,"from":[-1.0548835,2.7,-4.7711007],"to":[0.6451165,1.35,2.5288993]},{"fov":44,"from":[-1.0556097,2.7,-4.7660417],"to":[0.6443903,1.35,2.5339583]},{"fov":44,"from":[-1.0565737,2.7,-4.7609751],"to":[0.6434263,1.35,2.5390249]},{"fov":44,"from":[-1.0572948,2.7,-4.7559374],"to":[0.6427052,1.35,2.5440626]},{"fov":44,"from":[-1.0582477,2.7,-4.7509399],"to":[0.6417523,1.35,2.5490601]},{"fov":44,"from":[-1.0589515,2.7,-4.746009],"to":[0.6410485,1.35,2.553991]},{"fov":44,"from":[-1.0598769,2.7,-4.741166],"to":[0.6401231,1.35,2.558834]},{"fov":44,"from":[-1.0605513,2.7,-4.7364271],"to":[0.6394487,1.35,2.5635729]},{"fov":44,"from":[-1.061433,2.7,-4.7318239],"to":[0.638567,1.35,2.5681761]},{"fov":44,"from":[-1.0620657,2.7,-4.7273626],"to":[0.6379343,1.35,2.5726374]},{"fov":44,"from":[-1.0628874,2.7,-4.7230846],"to":[0.6371126,1.35,2.5769154]},{"fov":44,"from":[-1.0634662,2.7,-4.7189968],"to":[0.6365338,1.35,2.5810032]},{"fov":44,"from":[-1.0642117,2.7,-4.7151295],"to":[0.6357883,1.35,2.5848705]},{"fov":44,"from":[-1.0647245,2.7,-4.7114995],"to":[0.6352755,1.35,2.5885005]},{"fov":44,"from":[-1.0653775,2.7,-4.7081282],"to":[0.6346225,1.35,2.5918718]},{"fov":44,"from":[-1.065812,2.7,-4.7050404],"to":[0.634188,1.35,2.5949596]},{"fov":44,"from":[-1.0663563,2.7,-4.7022505],"to":[0.6336437,1.35,2.5977495]},{"fov":44,"from":[-1.0667003,2.7,-4.6997893],"to":[0.6332997,1.35,2.6002107]},{"fov":44,"from":[-1.0671196,2.7,-4.6976661],"to":[0.6328804,1.35,2.6023339]},{"fov":44,"from":[-1.067361,2.7,-4.6959159],"to":[0.632639,1.35,2.6040841]},{"fov":44,"from":[-1.067639,2.7,-4.6945448],"to":[0.632361,1.35,2.6054552]},{"fov":44,"from":[-1.0677772,2.7,-4.6934964],"to":[0.6322228,1.35,2.6065036]},{"fov":44,"from":[-1.0679444,2.7,-4.6927174],"to":[0.6320556,1.35,2.6072826]},{"fov":44,"from":[-1.068015,2.7,-4.6921431],"to":[0.631985,1.35,2.6078569]},{"fov":44,"from":[-1.068106,2.7,-4.6917163],"to":[0.631894,1.35,2.6082837]},{"fov":44,"from":[-1.068137,2.7,-4.6914556],"to":[0.631863,1.35,2.6085444]},{"fov":44,"from":[-1.0681787,2.7,-4.6912782],"to":[0.6318213,1.35,2.6087218]},{"fov":44,"from":[-1.0681893,2.7,-4.6912223],"to":[0.6318107,1.35,2.6087777]},{"fov":44,"from":[-1.0682,2.7,-4.6911796],"to":[0.6318,1.35,2.6088204]},{"fov":44,"from":[-1.0682,2.7,-4.6912193],"to":[0.6318,1.35,2.6087807]},{"fov":44,"from":[-1.0682,2.7,-4.6912193],"to":[0.6318,1.35,2.6087807]},{"fov":44,"from":[-1.0682,2.7,-4.6912807],"to":[0.6318,1.35,2.6087193]},{"fov":44,"from":[-1.0682,2.7,-4.6912807],"to":[0.6318,1.35,2.6087193]},{"fov":44,"from":[-1.0682,2.7,-4.6913417],"to":[0.6318,1.35,2.6086583]},{"fov":44,"from":[-1.0682,2.7,-4.6913417],"to":[0.6318,1.35,2.6086583]},{"fov":44,"from":[-1.0682,2.7,-4.6914012],"to":[0.6318,1.35,2.6085988]},{"fov":44,"from":[-1.0682,2.7,-4.6914012],"to":[0.6318,1.35,2.6085988]},{"fov":44,"from":[-1.0682,2.7,-4.6914581],"to":[0.6318,1.35,2.6085419]},{"fov":44,"from":[-1.0682,2.7,-4.6914581],"to":[0.6318,1.35,2.6085419]},{"fov":44,"from":[-1.0682,2.7,-4.6915115],"to":[0.6318,1.35,2.6084885]},{"fov":44,"from":[-1.0682,2.7,-4.6915115],"to":[0.6318,1.35,2.6084885]},{"fov":44,"from":[-1.0682,2.7,-4.6915602],"to":[0.6318,1.35,2.6084398]},{"fov":44,"from":[-1.0682,2.7,-4.6915602],"to":[0.6318,1.35,2.6084398]},{"fov":44,"from":[-1.0682,2.7,-4.6916034],"to":[0.6318,1.35,2.6083966]},{"fov":44,"from":[-1.0682,2.7,-4.6915928],"to":[0.6318,1.35,2.6084072]},{"fov":44,"from":[-1.0682,2.7,-4.6916294],"to":[0.6318,1.35,2.6083706]},{"fov":44,"from":[-1.0682,2.7,-4.691609],"to":[0.6318,1.35,2.608391]},{"fov":44,"from":[-1.0682,2.7,-4.691638],"to":[0.6318,1.35,2.608362]},{"fov":44,"from":[-1.0682,2.7,-4.691609],"to":[0.6318,1.35,2.608391]},{"fov":44,"from":[-1.0682,2.7,-4.6916294],"to":[0.6318,1.35,2.6083706]},{"fov":44,"from":[-1.0682,2.7,-4.6915928],"to":[0.6318,1.35,2.6084072]},{"fov":44,"from":[-1.0682,2.7,-4.6916034],"to":[0.6318,1.35,2.6083966]},{"fov":44,"from":[-1.0681893,2.7,-4.6915816],"to":[0.6318107,1.35,2.6084184]},{"fov":44,"from":[-1.0681893,2.7,-4.6915816],"to":[0.6318107,1.35,2.6084184]},{"fov":44,"from":[-1.068169,2.7,-4.6915735],"to":[0.631831,1.35,2.6084265]},{"fov":44,"from":[-1.068169,2.7,-4.6915735],"to":[0.631831,1.35,2.6084265]},{"fov":44,"from":[-1.06814,2.7,-4.691578],"to":[0.63186,1.35,2.608422]},{"fov":44,"from":[-1.06814,2.7,-4.691578],"to":[0.63186,1.35,2.608422]},{"fov":44,"from":[-1.0681034,2.7,-4.6915943],"to":[0.6318966,1.35,2.6084057]},{"fov":44,"from":[-1.0681034,2.7,-4.6915943],"to":[0.6318966,1.35,2.6084057]},{"fov":44,"from":[-1.0680602,2.7,-4.6916212],"to":[0.6319398,1.35,2.6083788]},{"fov":44,"from":[-1.0680602,2.7,-4.6916212],"to":[0.6319398,1.35,2.6083788]},{"fov":44,"from":[-1.0680115,2.7,-4.6916578],"to":[0.6319885,1.35,2.6083422]},{"fov":44,"from":[-1.0680115,2.7,-4.6916578],"to":[0.6319885,1.35,2.6083422]},{"fov":44,"from":[-1.0679581,2.7,-4.691703],"to":[0.6320419,1.35,2.608297]},{"fov":44,"from":[-1.0679581,2.7,-4.691703],"to":[0.6320419,1.35,2.608297]},{"fov":44,"from":[-1.0679012,2.7,-4.6917559],"to":[0.6320988,1.35,2.6082441]},{"fov":44,"from":[-1.0679012,2.7,-4.6917559],"to":[0.6320988,1.35,2.6082441]},{"fov":44,"from":[-1.0678417,2.7,-4.6918154],"to":[0.6321583,1.35,2.6081846]},{"fov":44,"from":[-1.0678417,2.7,-4.6918154],"to":[0.6321583,1.35,2.6081846]},{"fov":44,"from":[-1.0677807,2.7,-4.6918804],"to":[0.6322193,1.35,2.6081196]},{"fov":44,"from":[-1.0677807,2.7,-4.6918804],"to":[0.6322193,1.35,2.6081196]},{"fov":44,"from":[-1.0677193,2.7,-4.69195],"to":[0.6322807,1.35,2.60805]},{"fov":44,"from":[-1.0677193,2.7,-4.69195],"to":[0.6322807,1.35,2.60805]},{"fov":44,"from":[-1.0676583,2.7,-4.6920232],"to":[0.6323417,1.35,2.6079768]},{"fov":44,"from":[-1.0676583,2.7,-4.6920232],"to":[0.6323417,1.35,2.6079768]}],"solo4":[{"fov":44,"from":[-1.5136609,2.7,-5.3454877],"to":[0.1863391,1.35,1.9545123]},{"fov":44,"from":[-1.6257762,2.7,-5.3648243],"to":[0.0742238,1.35,1.9351757]},{"fov":44,"from":[-1.6314374,2.7,-5.33914],"to":[0.0685626,1.35,1.96086]},{"fov":44,"from":[-1.7455382,2.7,-5.3638526],"to":[-0.0455382,1.35,1.9361474]},{"fov":44,"from":[-1.7502389,2.7,-5.3434042],"to":[-0.0502389,1.35,1.9565958]},{"fov":44,"from":[-1.864359,2.7,-5.3733593],"to":[-0.164359,1.35,1.9266407]},{"fov":44,"from":[-1.8679615,2.7,-5.3588338],"to":[-0.1679615,1.35,1.9411662]},{"fov":44,"from":[-1.9801688,2.7,-5.3937905],"to":[-0.2801688,1.35,1.9062095]},{"fov":44,"from":[-1.9825705,2.7,-5.3855934],"to":[-0.2825705,1.35,1.9144066]},{"fov":44,"from":[-2.0909933,2.7,-5.4249159],"to":[-0.3909933,1.35,1.8750841]},{"fov":44,"from":[-2.0923294,2.7,-5.422249],"to":[-0.3923294,1.35,1.877751]},{"fov":44,"from":[-2.1954431,2.7,-5.4634467],"to":[-0.4954431,1.35,1.8365533]},{"fov":44,"from":[-2.1960408,2.7,-5.4641698],"to":[-0.4960408,1.35,1.8358302]},{"fov":44,"from":[-2.2923901,2.7,-5.5037399],"to":[-0.5923901,1.35,1.7962601]},{"fov":44,"from":[-2.2925649,2.7,-5.5035513],"to":[-0.5925649,1.35,1.7964487]},{"fov":44,"from":[-2.3801058,2.7,-5.5377203],"to":[-0.6801058,1.35,1.7622797]},{"fov":44,"from":[-2.3794268,2.7,-5.5341437],"to":[-0.6794268,1.35,1.7658563]},{"fov":44,"from":[-2.4558613,2.7,-5.5597254],"to":[-0.7558613,1.35,1.7402746]},{"fov":44,"from":[-2.453766,2.7,-5.5500957],"to":[-0.753766,1.35,1.7499043]},{"fov":44,"from":[-2.5170709,2.7,-5.5656244],"to":[-0.8170709,1.35,1.7343756]},{"fov":44,"from":[-2.5136041,2.7,-5.5499941],"to":[-0.8136041,1.35,1.7500059]},{"fov":44,"from":[-2.5620079,2.7,-5.5548686],"to":[-0.8620079,1.35,1.7451314]},{"fov":44,"from":[-2.5572874,2.7,-5.5337453],"to":[-0.8572874,1.35,1.7662547]},{"fov":44,"from":[-2.589078,2.7,-5.5277522],"to":[-0.889078,1.35,1.7722478]},{"fov":44,"from":[-2.5832567,2.7,-5.5017508],"to":[-0.8832567,1.35,1.7982492]},{"fov":44,"from":[-2.5967456,2.7,-5.4846884],"to":[-0.8967456,1.35,1.8153116]},{"fov":44,"from":[-2.5899785,2.7,-5.4544345],"to":[-0.8899785,1.35,1.8455655]},{"fov":44,"from":[-2.5835363,2.7,-5.4261234],"to":[-0.8835363,1.35,1.8738766]},{"fov":44,"from":[-2.5760623,2.7,-5.39196],"to":[-0.8760623,1.35,1.90804]},{"fov":44,"from":[-2.5690356,2.7,-5.3605672],"to":[-0.8690356,1.35,1.9394328]},{"fov":44,"from":[-2.5609636,2.7,-5.3233455],"to":[-0.8609636,1.35,1.9766545]},{"fov":44,"from":[-2.5534139,2.7,-5.2896247],"to":[-0.8534139,1.35,2.0103753]},{"fov":44,"from":[-2.5447768,2.7,-5.2498392],"to":[-0.8447768,1.35,2.0501608]},{"fov":44,"from":[-2.5367154,2.7,-5.2139561],"to":[-0.8367154,1.35,2.0860439]},{"fov":44,"from":[-2.5275416,2.7,-5.1721374],"to":[-0.8275416,1.35,2.1278626]},{"fov":44,"from":[-2.5189985,2.7,-5.1345554],"to":[-0.8189985,1.35,2.1654446]},{"fov":44,"from":[-2.509381,2.7,-5.091331],"to":[-0.809381,1.35,2.208669]},{"fov":44,"from":[-2.5004603,2.7,-5.0526747],"to":[-0.8004603,1.35,2.2473253]},{"fov":44,"from":[-2.4905547,2.7,-5.0087887],"to":[-0.7905547,1.35,2.2912113]},{"fov":44,"from":[-2.4814211,2.7,-4.9697959],"to":[-0.7814211,1.35,2.3302041]},{"fov":44,"from":[-2.4714403,2.7,-4.9260898],"to":[-0.7714403,1.35,2.3739102]},{"fov":44,"from":[-2.4623254,2.7,-4.8875153],"to":[-0.7623254,1.35,2.4124847]},{"fov":44,"from":[-2.4525016,2.7,-4.8448337],"to":[-0.7525016,1.35,2.4551663]},{"fov":44,"from":[-2.4436236,2.7,-4.8074565],"to":[-0.7436236,1.35,2.4925435]},{"fov":44,"from":[-2.434185,2.7,-4.7666353],"to":[-0.734185,1.35,2.5333647]},{"fov":44,"from":[-2.4257481,2.7,-4.7312024],"to":[-0.7257481,1.35,2.5687976]},{"fov":44,"from":[-2.4168879,2.7,-4.6930584],"to":[-0.7168879,1.35,2.6069416]},{"fov":44,"from":[-2.4090506,2.7,-4.6602859],"to":[-0.7090506,1.35,2.6397141]},{"fov":44,"from":[-2.4009511,2.7,-4.6256163],"to":[-0.7009511,1.35,2.6743837]},{"fov":44,"from":[-2.393872,2.7,-4.5962233],"to":[-0.693872,1.35,2.7037767]},{"fov":44,"from":[-2.3867168,2.7,-4.5658169],"to":[-0.6867168,1.35,2.7341831]},{"fov":44,"from":[-2.3805545,2.7,-4.5405137],"to":[-0.6805545,1.35,2.7594863]},{"fov":44,"from":[-2.3745162,2.7,-4.5151496],"to":[-0.6745162,1.35,2.7848504]},{"fov":44,"from":[-2.3694292,2.7,-4.4946371],"to":[-0.6694292,1.35,2.8053629]},{"fov":44,"from":[-2.3646807,2.7,-4.4750836],"to":[-0.6646807,1.35,2.8249164]},{"fov":44,"from":[-2.360816,2.7,-4.4599467],"to":[-0.660816,1.35,2.8400533]},{"fov":44,"from":[-2.3574833,2.7,-4.446715],"to":[-0.6574833,1.35,2.853285]},{"fov":44,"from":[-2.3549047,2.7,-4.4371555],"to":[-0.6549047,1.35,2.8628445]},{"fov":44,"from":[-2.352841,2.7,-4.4295073],"to":[-0.652841,1.35,2.8704927]},{"fov":44,"from":[-2.3512072,2.7,-4.4239203],"to":[-0.6512072,1.35,2.8760797]},{"fov":44,"from":[-2.3500043,2.7,-4.4199828],"to":[-0.6500043,1.35,2.8800172]},{"fov":44,"from":[-2.3488375,2.7,-4.4161709],"to":[-0.6488375,1.35,2.8838291]},{"fov":44,"from":[-2.347876,2.7,-4.4131655],"to":[-0.647876,1.35,2.8868345]},{"fov":44,"from":[-2.3469165,2.7,-4.4100925],"to":[-0.6469165,1.35,2.8899075]},{"fov":44,"from":[-2.3461228,2.7,-4.4075587],"to":[-0.6461228,1.35,2.8924413]},{"fov":44,"from":[-2.345329,2.7,-4.4048978],"to":[-0.645329,1.35,2.8951022]},{"fov":44,"from":[-2.3447019,2.7,-4.4027451],"to":[-0.6447019,1.35,2.8972549]},{"fov":44,"from":[-2.3440737,2.7,-4.4004324],"to":[-0.6440737,1.35,2.8995676]},{"fov":44,"from":[-2.343591,2.7,-4.3984606],"to":[-0.643591,1.35,2.9015394]},{"fov":44,"from":[-2.3430975,2.7,-4.3962673],"to":[-0.6430975,1.35,2.9037327]},{"fov":44,"from":[-2.3427291,2.7,-4.3942635],"to":[-0.6427291,1.35,2.9057365]},{"fov":44,"from":[-2.3423551,2.7,-4.3920706],"to":[-0.6423551,1.35,2.9079294]},{"fov":44,"from":[-2.3421071,2.7,-4.389985],"to":[-0.6421071,1.35,2.910015]},{"fov":44,"from":[-2.3418509,2.7,-4.3877541],"to":[-0.6418509,1.35,2.9122459]},{"fov":44,"from":[-2.3416975,2.7,-4.3855938],"to":[-0.6416975,1.35,2.9144062]},{"fov":44,"from":[-2.3415226,2.7,-4.3833654],"to":[-0.6415226,1.35,2.9166346]},{"fov":44,"from":[-2.3413793,2.7,-4.3808788],"to":[-0.6413793,1.35,2.9191212]},{"fov":44,"from":[-2.3411867,2.7,-4.3782246],"to":[-0.6411867,1.35,2.9217754]},{"fov":44,"from":[-2.3409504,2.7,-4.3752801],"to":[-0.6409504,1.35,2.9247199]},{"fov":44,"from":[-2.3406435,2.7,-4.372105],"to":[-0.6406435,1.35,2.927895]},{"fov":44,"from":[-2.3402359,2.7,-4.3686356],"to":[-0.6402359,1.35,2.9313644]},{"fov":44,"from":[-2.3397557,2.7,-4.3649111],"to":[-0.6397557,1.35,2.9350889]},{"fov":44,"from":[-2.3391489,2.7,-4.3609289],"to":[-0.6391489,1.35,2.9390711]},{"fov":44,"from":[-2.3384888,2.7,-4.3567216],"to":[-0.6384888,1.35,2.9432784]},{"fov":44,"from":[-2.3377102,2.7,-4.3523263],"to":[-0.6377102,1.35,2.9476737]},{"fov":44,"from":[-2.336921,2.7,-4.3477369],"to":[-0.636921,1.35,2.9522631]},{"fov":44,"from":[-2.3360352,2.7,-4.3430417],"to":[-0.6360352,1.35,2.9569583]},{"fov":44,"from":[-2.3351718,2.7,-4.3381962],"to":[-0.6351718,1.35,2.9618038]},{"fov":44,"from":[-2.3342368,2.7,-4.3333059],"to":[-0.6342368,1.35,2.9666941]},{"fov":44,"from":[-2.3333464,2.7,-4.3283109],"to":[-0.6333464,1.35,2.9716891]},{"fov":44,"from":[-2.332389,2.7,-4.3233205],"to":[-0.632389,1.35,2.9766795]},{"fov":44,"from":[-2.331487,2.7,-4.3182615],"to":[-0.631487,1.35,2.9817385]},{"fov":44,"from":[-2.3305234,2.7,-4.3132553],"to":[-0.6305234,1.35,2.9867447]},{"fov":44,"from":[-2.329625,2.7,-4.3082177],"to":[-0.629625,1.35,2.9917823]},{"fov":44,"from":[-2.3286716,2.7,-4.3032801],"to":[-0.6286716,1.35,2.9967199]},{"fov":44,"from":[-2.3277919,2.7,-4.2983492],"to":[-0.6277919,1.35,3.0016508]},{"fov":44,"from":[-2.326865,2.7,-4.2935646],"to":[-0.626865,1.35,3.0064354]},{"fov":44,"from":[-2.3260194,2.7,-4.2888257],"to":[-0.6260194,1.35,3.0111743]},{"fov":44,"from":[-2.3251351,2.7,-4.2842785],"to":[-0.6251351,1.35,3.0157215]},{"fov":44,"from":[-2.3243388,2.7,-4.2798278],"to":[-0.6243388,1.35,3.0201722]},{"fov":44,"from":[-2.3235135,2.7,-4.2756022],"to":[-0.6235135,1.35,3.0243978]},{"fov":44,"from":[-2.3227817,2.7,-4.271524],"to":[-0.6227817,1.35,3.028476]},{"fov":44,"from":[-2.3220316,2.7,-4.2677151],"to":[-0.6220316,1.35,3.0322849]},{"fov":44,"from":[-2.3213796,2.7,-4.2640938],"to":[-0.6213796,1.35,3.0359062]},{"fov":44,"from":[-2.320721,2.7,-4.260785],"to":[-0.620721,1.35,3.039215]},{"fov":44,"from":[-2.320164,2.7,-4.2577049],"to":[-0.620164,1.35,3.0422951]},{"fov":44,"from":[-2.3196132,2.7,-4.2549794],"to":[-0.6196132,1.35,3.0450206]},{"fov":44,"from":[-2.3191665,2.7,-4.2525249],"to":[-0.6191665,1.35,3.0474751]},{"fov":44,"from":[-2.3187396,2.7,-4.2504662],"to":[-0.6187396,1.35,3.0495338]},{"fov":44,"from":[-2.3184184,2.7,-4.2487216],"to":[-0.6184184,1.35,3.0512784]},{"fov":44,"from":[-2.3181318,2.7,-4.247413],"to":[-0.6181318,1.35,3.052587]},{"fov":44,"from":[-2.3179397,2.7,-4.2463692],"to":[-0.6179397,1.35,3.0536308]},{"fov":44,"from":[-2.3177628,2.7,-4.2456486],"to":[-0.6177628,1.35,3.0543514]},{"fov":44,"from":[-2.3176556,2.7,-4.2450779],"to":[-0.6176556,1.35,3.0549221]},{"fov":44,"from":[-2.317554,2.7,-4.2447151],"to":[-0.617554,1.35,3.0552849]},{"fov":44,"from":[-2.317494,2.7,-4.2444569],"to":[-0.617494,1.35,3.0555431]},{"fov":44,"from":[-2.3174523,2.7,-4.2443365],"to":[-0.6174523,1.35,3.0556635]},{"fov":44,"from":[-2.3174213,2.7,-4.2442821],"to":[-0.6174213,1.35,3.0557179]},{"fov":44,"from":[-2.3174107,2.7,-4.2442989],"to":[-0.6174107,1.35,3.0557011]},{"fov":44,"from":[-2.3174,2.7,-4.244339],"to":[-0.6174,1.35,3.055661]},{"fov":44,"from":[-2.3174,2.7,-4.2444],"to":[-0.6174,1.35,3.0556]},{"fov":44,"from":[-2.3174,2.7,-4.244461],"to":[-0.6174,1.35,3.055539]},{"fov":44,"from":[-2.3174,2.7,-4.2445225],"to":[-0.6174,1.35,3.0554775]},{"fov":44,"from":[-2.3174,2.7,-4.2445819],"to":[-0.6174,1.35,3.0554181]},{"fov":44,"from":[-2.3174,2.7,-4.2446429],"to":[-0.6174,1.35,3.0553571]},{"fov":44,"from":[-2.3174,2.7,-4.2446998],"to":[-0.6174,1.35,3.0553002]},{"fov":44,"from":[-2.3174,2.7,-4.2447593],"to":[-0.6174,1.35,3.0552407]},{"fov":44,"from":[-2.3174,2.7,-4.2448126],"to":[-0.6174,1.35,3.0551874]},{"fov":44,"from":[-2.3174,2.7,-4.2448696],"to":[-0.6174,1.35,3.0551304]},{"fov":44,"from":[-2.3174,2.7,-4.2449184],"to":[-0.6174,1.35,3.0550816]},{"fov":44,"from":[-2.3174,2.7,-4.2449717],"to":[-0.6174,1.35,3.0550283]},{"fov":44,"from":[-2.3174,2.7,-4.2450149],"to":[-0.6174,1.35,3.0549851]},{"fov":44,"from":[-2.3174,2.7,-4.2450637],"to":[-0.6174,1.35,3.0549363]},{"fov":44,"from":[-2.3174,2.7,-4.2451003],"to":[-0.6174,1.35,3.0548997]},{"fov":44,"from":[-2.3174,2.7,-4.2451435],"to":[-0.6174,1.35,3.0548565]},{"fov":44,"from":[-2.3174,2.7,-4.2451724],"to":[-0.6174,1.35,3.0548276]},{"fov":44,"from":[-2.3174,2.7,-4.245209],"to":[-0.6174,1.35,3.054791]},{"fov":44,"from":[-2.3174,2.7,-4.2452294],"to":[-0.6174,1.35,3.0547706]},{"fov":44,"from":[-2.3174,2.7,-4.2452477],"to":[-0.6174,1.35,3.0547523]},{"fov":44,"from":[-2.3174,2.7,-4.2452477],"to":[-0.6174,1.35,3.0547523]},{"fov":44,"from":[-2.3174,2.7,-4.2452477],"to":[-0.6174,1.35,3.0547523]},{"fov":44,"from":[-2.3174,2.7,-4.2452273],"to":[-0.6174,1.35,3.0547727]},{"fov":44,"from":[-2.3174,2.7,-4.2452304],"to":[-0.6174,1.35,3.0547696]},{"fov":44,"from":[-2.3174,2.7,-4.2452014],"to":[-0.6174,1.35,3.0547986]},{"fov":44,"from":[-2.3174,2.7,-4.2452055],"to":[-0.6174,1.35,3.0547945]},{"fov":44,"from":[-2.3174,2.7,-4.2451689],"to":[-0.6174,1.35,3.0548311]},{"fov":44,"from":[-2.3174,2.7,-4.2451836],"to":[-0.6174,1.35,3.0548164]},{"fov":44,"from":[-2.3174,2.7,-4.2451404],"to":[-0.6174,1.35,3.0548596]},{"fov":44,"from":[-2.3174,2.7,-4.2451648],"to":[-0.6174,1.35,3.0548352]},{"fov":44,"from":[-2.3174,2.7,-4.245116],"to":[-0.6174,1.35,3.054884]},{"fov":44,"from":[-2.3174,2.7,-4.2451491],"to":[-0.6174,1.35,3.0548509]},{"fov":44,"from":[-2.3174,2.7,-4.2450957],"to":[-0.6174,1.35,3.0549043]},{"fov":44,"from":[-2.3174,2.7,-4.2451364],"to":[-0.6174,1.35,3.0548636]},{"fov":44,"from":[-2.3174,2.7,-4.2450794],"to":[-0.6174,1.35,3.0549206]},{"fov":44,"from":[-2.3174,2.7,-4.2451267],"to":[-0.6174,1.35,3.0548733]},{"fov":44,"from":[-2.3174,2.7,-4.2450673],"to":[-0.6174,1.35,3.0549327]},{"fov":44,"from":[-2.3174,2.7,-4.2451201],"to":[-0.6174,1.35,3.0548799]},{"fov":44,"from":[-2.3174,2.7,-4.2450591],"to":[-0.6174,1.35,3.0549409]},{"fov":44,"from":[-2.3174,2.7,-4.2451165],"to":[-0.6174,1.35,3.0548835]},{"fov":44,"from":[-2.3174,2.7,-4.2450551],"to":[-0.6174,1.35,3.0549449]},{"fov":44,"from":[-2.3174,2.7,-4.245116],"to":[-0.6174,1.35,3.054884]},{"fov":44,"from":[-2.3174,2.7,-4.2450551],"to":[-0.6174,1.35,3.0549449]},{"fov":44,"from":[-2.3174,2.7,-4.2451186],"to":[-0.6174,1.35,3.0548814]},{"fov":44,"from":[-2.3174,2.7,-4.2450591],"to":[-0.6174,1.35,3.0549409]},{"fov":44,"from":[-2.3174,2.7,-4.2451242],"to":[-0.6174,1.35,3.0548758]},{"fov":44,"from":[-2.3174,2.7,-4.2450673],"to":[-0.6174,1.35,3.0549327]}],"solo5":[{"fov":47.4688204,"from":[-2.1897027,2.7781209,-5.286912],"to":[-0.4897027,1.874071,2.013088]},{"fov":48.5465815,"from":[-2.139635,2.7999977,-5.3870534],"to":[-0.439635,2.0337059,1.9129466]},{"fov":49.7099925,"from":[-2.1332008,2.8005687,-5.3591732],"to":[-0.4332008,2.1753012,1.9408268]},{"fov":50.9376409,"from":[-2.0829126,2.8230947,-5.4667636],"to":[-0.3829126,2.3539459,1.8332364]},{"fov":52.2081142,"from":[-2.0775706,2.8237287,-5.4440289],"to":[-0.3775706,2.5085854,1.8559711]},{"fov":53.5,"from":[-2.0279583,2.8465311,-5.5575534],"to":[-0.3279583,2.6953748,1.7424466]},{"fov":54.7918858,"from":[-2.0238719,2.8472199,-5.5406973],"to":[-0.3238719,2.8526793,1.7593027]},{"fov":56.0623591,"from":[-1.9758203,2.8699224,-5.6585251],"to":[-0.2758203,3.0367435,1.6414749]},{"fov":57.2900075,"from":[-1.9731065,2.8706503,-5.6480229],"to":[-0.2731065,3.1863241,1.6519771]},{"fov":58.4534185,"from":[-1.9274174,2.8928861,-5.7681401],"to":[-0.2274174,3.3568058,1.5318599]},{"fov":59.5311796,"from":[-1.9259203,2.8936934,-5.7632056],"to":[-0.2259203,3.488348,1.5367944]},{"fov":60.5018783,"from":[-1.8829902,2.9151529,-5.8818024],"to":[-0.1829902,3.6344663,1.4181976]},{"fov":61.3441022,"from":[-1.8822924,2.9160819,-5.8805151],"to":[-0.1822924,3.7376584,1.4194849]},{"fov":62.0364388,"from":[-1.8423814,2.9364058,-5.9931772],"to":[-0.1423814,3.8485662,1.3068228]},{"fov":62.5574756,"from":[-1.8418544,2.9374445,-5.9927107],"to":[-0.1418544,3.9130239,1.3072893]},{"fov":62.8858002,"from":[-1.8054408,2.9562069,-6.0961746],"to":[-0.1054408,3.977785,1.2038254]},{"fov":63,"from":[-1.8050017,2.9573265,-6.0959993],"to":[-0.1050017,3.993102,1.2040007]},{"fov":63,"from":[-1.7727816,2.9741476,-6.1877012],"to":[-0.0727816,4.0155301,1.1122988]},{"fov":63,"from":[-1.7724203,2.975356,-6.1876382],"to":[-0.0724203,4.0171414,1.1123618]},{"fov":63,"from":[-1.7451423,2.9898818,-6.2653431],"to":[-0.0451423,4.0365091,1.0346569]},{"fov":63,"from":[-1.7448699,2.9911926,-6.265332],"to":[-0.0448699,4.0382568,1.034668]},{"fov":63,"from":[-1.7232933,3.0030656,-6.3268282],"to":[-0.0232933,4.0540874,0.9731718]},{"fov":63,"from":[-1.7231093,3.0044869,-6.3268211],"to":[-0.0231093,4.0559825,0.9731789]},{"fov":63,"from":[-1.7079933,3.0133409,-6.3699205],"to":[-0.0079933,4.0677878,0.9300795]},{"fov":63,"from":[-1.7079079,3.0148691,-6.3699047],"to":[-0.0079079,4.0698254,0.9300953]},{"fov":63,"from":[-1.7,3.0203209,-6.3924296],"to":[0,4.0770945,0.9075704]},{"fov":63,"from":[-1.7,3.0219305,-6.3924703],"to":[0,4.0792407,0.9075297]},{"fov":63,"from":[-1.7,3.0235813,-6.3923743],"to":[0,4.0814418,0.9076257]},{"fov":63,"from":[-1.7,3.0252896,-6.3923499],"to":[0,4.0837195,0.9076501]},{"fov":63,"from":[-1.7,3.0270496,-6.3922726],"to":[0,4.0860662,0.9077274]},{"fov":63,"from":[-1.7,3.0288791,-6.3923854],"to":[0,4.0885055,0.9076146]},{"fov":63,"from":[-1.7,3.0307852,-6.3925465],"to":[0,4.091047,0.9074535]},{"fov":63,"from":[-1.7,3.0327861,-6.393072],"to":[0,4.0937147,0.906928]},{"fov":63,"from":[-1.7,3.0348788,-6.3938358],"to":[0,4.096505,0.9061642]},{"fov":63,"from":[-1.7,3.0370719,-6.3953985],"to":[0,4.0994291,0.9046015]},{"fov":63,"from":[-1.7,3.0393695,-6.3978855],"to":[0,4.1024927,0.9021145]},{"fov":63,"from":[-1.7,3.0417421,-6.401667],"to":[0,4.1056561,0.898333]},{"fov":63,"from":[-1.7,3.0441919,-6.4068124],"to":[0,4.1089225,0.8931876]},{"fov":63,"from":[-1.7,3.0466859,-6.4136587],"to":[0,4.1122479,0.8863413]},{"fov":63,"from":[-1.7,3.0492237,-6.4222618],"to":[0,4.1156316,0.8777382]},{"fov":63,"from":[-1.7,3.0517763,-6.4328854],"to":[0,4.119035,0.8671146]},{"fov":63,"from":[-1.7000107,3.0543268,-6.4455596],"to":[-1.07e-05,4.1224357,0.8544404]},{"fov":63,"from":[-1.7000107,3.056855,-6.4604475],"to":[-1.07e-05,4.1258067,0.8395525]},{"fov":63,"from":[-1.7000417,3.0593278,-6.4775419],"to":[-4.17e-05,4.1291037,0.8224581]},{"fov":63,"from":[-1.7000523,3.0617345,-6.4969567],"to":[-5.23e-05,4.1323127,0.8030433]},{"fov":63,"from":[-1.7001123,3.0640274,-6.5186365],"to":[-0.0001123,4.1353698,0.7813635]},{"fov":63,"from":[-1.7001326,3.0662047,-6.5426407],"to":[-0.0001326,4.138273,0.7573593]},{"fov":63,"from":[-1.7002292,3.0682055,-6.5688866],"to":[-0.0002292,4.1409407,0.7311134]},{"fov":63,"from":[-1.7002688,3.0700363,-6.5973974],"to":[-0.0002688,4.1433817,0.7026026]},{"fov":63,"from":[-1.7003979,3.0716246,-6.628037],"to":[-0.0003979,4.1454995,0.671963]},{"fov":63,"from":[-1.7004655,3.0729861,-6.6608238],"to":[-0.0004655,4.1473149,0.6391762]},{"fov":63,"from":[-1.7006337,3.0740369,-6.6955625],"to":[-0.0006337,4.1487159,0.6044375]},{"fov":63,"from":[-1.7007369,3.074801,-6.7322876],"to":[-0.0007369,4.1497346,0.5677124]},{"fov":63,"from":[-1.7009391,3.0751843,-6.7707259],"to":[-0.0009391,4.1502457,0.5292741]},{"fov":63,"from":[-1.7010845,3.0752227,-6.8109398],"to":[-0.0010845,4.1502969,0.4890602]},{"fov":63,"from":[-1.7013264,3.0748096,-6.852602],"to":[-0.0013264,4.1497461,0.447398]},{"fov":63,"from":[-1.7015088,3.0739922,-6.89577],"to":[-0.0015088,4.1486562,0.40423]},{"fov":63,"from":[-1.7017949,3.0726566,-6.940087],"to":[-0.0017949,4.1468754,0.359913]},{"fov":63,"from":[-1.70202,3.070857,-6.9856054],"to":[-0.00202,4.144476,0.3143946]},{"fov":63,"from":[-1.7023539,3.0684816,-7.0319399],"to":[-0.0023539,4.1413088,0.2680601]},{"fov":63,"from":[-1.7026156,3.0655909,-7.0791271],"to":[-0.0026156,4.1374545,0.2208729]},{"fov":63,"from":[-1.7029998,3.0620773,-7.1267651],"to":[-0.0029998,4.1327697,0.1732349]},{"fov":63,"from":[-1.7033027,3.0580052,-7.174863],"to":[-0.0033027,4.1273403,0.125137]},{"fov":63,"from":[-1.7037281,3.0532713,-7.2230265],"to":[-0.0037281,4.1210283,0.0769735]},{"fov":63,"from":[-1.7040757,3.047941,-7.2712245],"to":[-0.0040757,4.1139213,0.0287755]},{"fov":63,"from":[-1.7045437,3.0419135,-7.3190947],"to":[-0.0045437,4.1058847,-0.0190947]},{"fov":63,"from":[-1.7049386,3.0352544,-7.3665437],"to":[-0.0049386,4.0970059,-0.0665437]},{"fov":63,"from":[-1.7054391,3.0278651,-7.4132868],"to":[-0.0054391,4.0871535,-0.1132868]},{"fov":63,"from":[-1.7058828,3.0198081,-7.4591243],"to":[-0.0058828,4.0764108,-0.1591243]},{"fov":63,"from":[-1.7064164,3.0109868,-7.5038834],"to":[-0.0064164,4.0646491,-0.2038834]},{"fov":63,"from":[-1.706888,3.001495,-7.5474437],"to":[-0.006888,4.0519933,-0.2474437]},{"fov":63,"from":[-1.7074434,2.9912929,-7.5895628],"to":[-0.0074434,4.0383905,-0.2895628]},{"fov":63,"from":[-1.7079338,2.9804904,-7.630233],"to":[-0.0079338,4.0239872,-0.330233]},{"fov":63,"from":[-1.7084999,2.9691108,-7.6690596],"to":[-0.0084999,4.0088145,-0.3690596]},{"fov":63,"from":[-1.709,2.9572638,-7.7061364],"to":[-0.009,3.9930184,-0.4061364]},{"fov":63,"from":[-1.7095336,2.9450582,-7.7409783],"to":[-0.0095336,3.9767442,-0.4409783]},{"fov":63,"from":[-1.7100021,2.9325763,-7.7738387],"to":[-0.0100021,3.9601018,-0.4738387]},{"fov":63,"from":[-1.7104631,2.9199522,-7.8041815],"to":[-0.0104631,3.9432696,-0.5041815]},{"fov":63,"from":[-1.7108833,2.9072047,-7.8326126],"to":[-0.0108833,3.926273,-0.5326126]},{"fov":63,"from":[-1.7112665,2.8945095,-7.8588183],"to":[-0.0112665,3.909346,-0.5588183]},{"fov":63,"from":[-1.7116334,2.8818126,-7.8833363],"to":[-0.0116334,3.8924168,-0.5833363]},{"fov":63,"from":[-1.7119338,2.8693108,-7.9057967],"to":[-0.0119338,3.8757477,-0.6057967]},{"fov":63,"from":[-1.7122422,2.8568971,-7.9268178],"to":[-0.0122422,3.8591962,-0.6268178]},{"fov":63,"from":[-1.7123906,2.8447946,-7.9459836],"to":[-0.0123906,3.8430595,-0.6459836]},{"fov":63,"from":[-1.7124968,2.832867,-7.9639481],"to":[-0.0124968,3.827156,-0.6639481]},{"fov":63,"from":[-1.7123246,2.8213488,-7.9802685],"to":[-0.0123246,3.8117984,-0.6802685]},{"fov":63,"from":[-1.7120979,2.8100829,-7.9955776],"to":[-0.0120979,3.7967772,-0.6955776]},{"fov":63,"from":[-1.7115719,2.7993133,-8.0094329],"to":[-0.0115719,3.7824177,-0.7094329]},{"fov":63,"from":[-1.7111415,2.7888668,-8.0224897],"to":[-0.0111415,3.7684891,-0.7224897]},{"fov":63,"from":[-1.7105241,2.7789892,-8.0342853],"to":[-0.0105241,3.7553189,-0.7342853]},{"fov":63,"from":[-1.7102232,2.7694961,-8.0454867],"to":[-0.0102232,3.7426614,-0.7454867]},{"fov":63,"from":[-1.7098522,2.7606309,-8.0556042],"to":[-0.0098522,3.7308412,-0.7556042]},{"fov":62.8105027,"from":[-1.7099635,2.7521976,-8.0652949],"to":[-0.0099635,3.6966577,-0.7652949]},{"fov":62.2729493,"from":[-1.7099544,2.7444032,-8.0740479],"to":[-0.0099544,3.6211929,-0.7740479]},{"fov":61.4337472,"from":[-1.7104671,2.7371018,-8.0824264],"to":[-0.0104671,3.50987,-0.7824264]},{"fov":60.3393039,"from":[-1.7107736,2.7304379,-8.0899689],"to":[-0.0107736,3.3684996,-0.7899689]},{"fov":59.0360269,"from":[-1.7116121,2.7243099,-8.0971542],"to":[-0.0116121,3.2025638,-0.7971542]},{"fov":57.5703236,"from":[-1.7121365,2.7188033,-8.103571],"to":[-0.0121365,3.0177944,-0.803571]},{"fov":55.9886017,"from":[-1.7132088,2.7138584,-8.1096332],"to":[-0.0132088,2.8197297,-0.8096332]},{"fov":54.3372685,"from":[-1.7138715,2.7095029,-8.1149819],"to":[-0.0138715,2.614024,-0.8149819]},{"fov":52.6627315,"from":[-1.715081,2.7057171,-8.1199713],"to":[-0.015081,2.4062693,-0.8199713]},{"fov":51.0113983,"from":[-1.7158199,2.7024718,-8.1243097],"to":[-0.0158199,2.202044,-0.8243097]},{"fov":49.4296764,"from":[-1.7171198,2.7,-8.1282954],"to":[-0.0171198,2.0072766,-0.8282954]},{"fov":47.9639731,"from":[-1.7179217,2.7,-8.1317195],"to":[-0.0179217,1.8298494,-0.8317195]},{"fov":46.6606961,"from":[-1.7192898,2.7,-8.1348047],"to":[-0.0192898,1.6720843,-0.8348047]},{"fov":45.5662528,"from":[-1.7201542,2.7,-8.1374087],"to":[-0.0201542,1.539599,-0.8374087]},{"fov":44.7270507,"from":[-1.7215797,2.7,-8.1396808],"to":[-0.0215797,1.4380114,-0.8396808]},{"fov":44.1894973,"from":[-1.7224954,2.7,-8.1415525],"to":[-0.0224954,1.3729391,-0.8415525]},{"fov":44,"from":[-1.7239687,2.7,-8.1430801],"to":[-0.0239687,1.35,-0.8430801]},{"fov":44,"from":[-1.7249363,2.7,-8.1442992],"to":[-0.0249363,1.35,-0.8442992]},{"fov":44,"from":[-1.7264486,2.7,-8.1451408],"to":[-0.0264486,1.35,-0.8451408]},{"fov":44,"from":[-1.7274579,2.7,-8.145777],"to":[-0.0274579,1.35,-0.845777]},{"fov":44,"from":[-1.7290018,2.7,-8.1459788],"to":[-0.0290018,1.35,-0.8459788]},{"fov":44,"from":[-1.7300542,2.7,-8.1460896],"to":[-0.0300542,1.35,-0.8460896]},{"fov":44,"from":[-1.7315996,2.7,-8.1458705],"to":[-0.0315996,1.35,-0.8458705]},{"fov":44,"from":[-1.7326968,2.7,-8.1456617],"to":[-0.0326968,1.35,-0.8456617]},{"fov":44,"from":[-1.7342457,2.7,-8.1452292],"to":[-0.0342457,1.35,-0.8452292]},{"fov":44,"from":[-1.7353988,2.7,-8.1448567],"to":[-0.0353988,1.35,-0.8448567]},{"fov":44,"from":[-1.7369513,2.7,-8.1443099],"to":[-0.0369513,1.35,-0.8443099]},{"fov":44,"from":[-1.7381237,2.7,-8.1438398],"to":[-0.0381237,1.35,-0.8438398]},{"fov":44,"from":[-1.739632,2.7,-8.1432401],"to":[-0.039632,1.35,-0.8432401]},{"fov":44,"from":[-1.7407724,2.7,-8.1427213],"to":[-0.0407724,1.35,-0.8427213]},{"fov":44,"from":[-1.7421973,2.7,-8.1420886],"to":[-0.0421973,1.35,-0.8420886]},{"fov":44,"from":[-1.7432864,2.7,-8.141527],"to":[-0.0432864,1.35,-0.841527]},{"fov":44,"from":[-1.7445995,2.7,-8.1408705],"to":[-0.0445995,1.35,-0.8408705]},{"fov":44,"from":[-1.745618,2.7,-8.1402723],"to":[-0.045618,1.35,-0.8402723]},{"fov":44,"from":[-1.7467909,2.7,-8.139601],"to":[-0.0467909,1.35,-0.839601]},{"fov":44,"from":[-1.7476492,2.7,-8.1389607],"to":[-0.0476492,1.35,-0.8389607]},{"fov":44,"from":[-1.7485014,2.7,-8.1382487],"to":[-0.0485014,1.35,-0.8382487]},{"fov":44,"from":[-1.7489756,2.7,-8.1375479],"to":[-0.0489756,1.35,-0.8375479]},{"fov":44,"from":[-1.7493135,2.7,-8.1367663],"to":[-0.0493135,1.35,-0.8367663]},{"fov":44,"from":[-1.7492906,2.7,-8.1359964],"to":[-0.0492906,1.35,-0.8359964]},{"fov":44,"from":[-1.7491646,2.7,-8.1351833],"to":[-0.0491646,1.35,-0.8351833]},{"fov":44,"from":[-1.7488414,2.7,-8.1344165],"to":[-0.0488414,1.35,-0.8344165]},{"fov":44,"from":[-1.7485563,2.7,-8.1336832],"to":[-0.0485563,1.35,-0.8336832]},{"fov":44,"from":[-1.748256,2.7,-8.1330327],"to":[-0.048256,1.35,-0.8330327]},{"fov":44,"from":[-1.7480908,2.7,-8.1324559],"to":[-0.0480908,1.35,-0.8324559]},{"fov":44,"from":[-1.7478936,2.7,-8.1319365],"to":[-0.0478936,1.35,-0.8319365]},{"fov":44,"from":[-1.7477899,2.7,-8.1314146],"to":[-0.0477899,1.35,-0.8314146]},{"fov":44,"from":[-1.7475892,2.7,-8.1308444],"to":[-0.0475892,1.35,-0.8308444]},{"fov":44,"from":[-1.747419,2.7,-8.1301548],"to":[-0.047419,1.35,-0.8301548]},{"fov":44,"from":[-1.7470693,2.7,-8.1293727],"to":[-0.0470693,1.35,-0.8293727]},{"fov":44,"from":[-1.7467299,2.7,-8.1283797],"to":[-0.0467299,1.35,-0.8283797]},{"fov":44,"from":[-1.7461541,2.7,-8.1273354],"to":[-0.0461541,1.35,-0.8273354]},{"fov":44,"from":[-1.7456068,2.7,-8.1260131],"to":[-0.0456068,1.35,-0.8260131]},{"fov":44,"from":[-1.74478,2.7,-8.1246832],"to":[-0.04478,1.35,-0.8246832]},{"fov":44,"from":[-1.7440151,2.7,-8.1230336],"to":[-0.0440151,1.35,-0.8230336]},{"fov":44,"from":[-1.742954,2.7,-8.1214353],"to":[-0.042954,1.35,-0.8214353]},{"fov":44,"from":[-1.7419941,2.7,-8.1195032],"to":[-0.0419941,1.35,-0.8195032]},{"fov":44,"from":[-1.7407261,2.7,-8.1176753],"to":[-0.0407261,1.35,-0.8176753]},{"fov":44,"from":[-1.7395934,2.7,-8.1155053],"to":[-0.0395934,1.35,-0.8155053]},{"fov":44,"from":[-1.7381461,2.7,-8.1134863],"to":[-0.0381461,1.35,-0.8134863]},{"fov":44,"from":[-1.7368629,2.7,-8.1111232],"to":[-0.0368629,1.35,-0.8111232]},{"fov":44,"from":[-1.7352636,2.7,-8.1089517],"to":[-0.0352636,1.35,-0.8089517]},{"fov":44,"from":[-1.7338524,2.7,-8.1064403],"to":[-0.0338524,1.35,-0.8064403]},{"fov":44,"from":[-1.7321286,2.7,-8.1041549],"to":[-0.0321286,1.35,-0.8041549]},{"fov":44,"from":[-1.7306117,2.7,-8.1015398],"to":[-0.0306117,1.35,-0.8015398]},{"fov":44,"from":[-1.7287909,2.7,-8.0991793],"to":[-0.0287909,1.35,-0.7991793]},{"fov":44,"from":[-1.7271906,2.7,-8.0965052],"to":[-0.0271906,1.35,-0.7965052]},{"fov":44,"from":[-1.7253118,2.7,-8.0941198],"to":[-0.0253118,1.35,-0.7941198]},{"fov":44,"from":[-1.7236739,2.7,-8.0914315],"to":[-0.0236739,1.35,-0.7914315]},{"fov":44,"from":[-1.721789,2.7,-8.0890608],"to":[-0.021789,1.35,-0.7890608]},{"fov":44,"from":[-1.7201613,2.7,-8.0864029],"to":[-0.0201613,1.35,-0.7864029]},{"fov":44,"from":[-1.7183125,2.7,-8.0840866],"to":[-0.0183125,1.35,-0.7840866]},{"fov":44,"from":[-1.7167331,2.7,-8.081504],"to":[-0.0167331,1.35,-0.781504]},{"fov":44,"from":[-1.7149519,2.7,-8.0792817],"to":[-0.0149519,1.35,-0.7792817]}],"combo":[{"fov":44,"from":[-1.7009889,2.7,-5.4082738],"to":[-0.0009889,1.35,1.8917262]},{"fov":44,"from":[-1.7008461,2.7,-5.4083607],"to":[-0.0008461,1.35,1.8916393]},{"fov":44,"from":[-1.7005666,2.7,-5.4084171],"to":[-0.0005666,1.35,1.8915829]},{"fov":44,"from":[-1.7003354,2.7,-5.4084735],"to":[-0.0003354,1.35,1.8915265]},{"fov":44,"from":[-1.6999654,2.7,-5.4084842],"to":[3.46e-05,1.35,1.8915158]},{"fov":44,"from":[-1.6996539,2.7,-5.4084014],"to":[0.0003461,1.35,1.8915986]},{"fov":44,"from":[-1.6992037,2.7,-5.4082489],"to":[0.0007963,1.35,1.8917511]},{"fov":44,"from":[-1.6988093,2.7,-5.4079389],"to":[0.0011907,1.35,1.8920611]},{"fov":44,"from":[-1.6982889,2.7,-5.4075918],"to":[0.0017111,1.35,1.8924082]},{"fov":44,"from":[-1.6978209,2.7,-5.4070719],"to":[0.0021791,1.35,1.8929281]},{"fov":44,"from":[-1.6972405,2.7,-5.4065348],"to":[0.0027595,1.35,1.8934652]},{"fov":44,"from":[-1.696708,2.7,-5.4058543],"to":[0.003292,1.35,1.8941457]},{"fov":44,"from":[-1.6960778,2.7,-5.4052287],"to":[0.0039222,1.35,1.8947713]},{"fov":44,"from":[-1.6954898,2.7,-5.404498],"to":[0.0045102,1.35,1.895502]},{"fov":44,"from":[-1.69482,2.7,-5.4038775],"to":[0.00518,1.35,1.8961225]},{"fov":44,"from":[-1.6941858,2.7,-5.4031335],"to":[0.0058142,1.35,1.8968665]},{"fov":44,"from":[-1.6935186,2.7,-5.4025181],"to":[0.0064814,1.35,1.8974819]},{"fov":44,"from":[-1.692922,2.7,-5.4017629],"to":[0.007078,1.35,1.8982371]},{"fov":44,"from":[-1.6923391,2.7,-5.4011526],"to":[0.0076609,1.35,1.8988474]},{"fov":44,"from":[-1.6917928,2.7,-5.4003883],"to":[0.0082072,1.35,1.8996117]},{"fov":44,"from":[-1.6913156,2.7,-5.399783],"to":[0.0086844,1.35,1.900217]},{"fov":44,"from":[-1.6908206,2.7,-5.3990116],"to":[0.0091794,1.35,1.9009884]},{"fov":44,"from":[-1.6904471,2.7,-5.3984114],"to":[0.0095529,1.35,1.9015886]},{"fov":44,"from":[-1.6900045,2.7,-5.3976349],"to":[0.0099955,1.35,1.9023651]},{"fov":44,"from":[-1.6897326,2.7,-5.3970398],"to":[0.0102674,1.35,1.9029602]},{"fov":44,"from":[-1.689355,2.7,-5.3962719],"to":[0.010645,1.35,1.9037281]},{"fov":44,"from":[-1.6891944,2.7,-5.3957053],"to":[0.0108056,1.35,1.9042947]},{"fov":44,"from":[-1.6889073,2.7,-5.3949959],"to":[0.0110927,1.35,1.9050041]},{"fov":44,"from":[-1.6888687,2.7,-5.3945065],"to":[0.0111313,1.35,1.9054935]},{"fov":44,"from":[-1.6886994,2.7003517,-5.3939327],"to":[0.0113006,1.3504689,1.9060673]},{"fov":44,"from":[-1.6888062,2.7013984,-5.3935851],"to":[0.0111938,1.3518646,1.9064149]},{"fov":44,"from":[-1.6887726,2.7021839,-5.3932071],"to":[0.0112274,1.3529119,1.9067929]},{"fov":44,"from":[-1.6890501,2.7033588,-5.3930592],"to":[0.0109499,1.3544784,1.9069408]},{"fov":44,"from":[-1.689171,2.704217,-5.3929291],"to":[0.010829,1.3556227,1.9070709]},{"fov":44,"from":[-1.689635,2.7054716,-5.3930429],"to":[0.010365,1.3572954,1.9069571]},{"fov":44,"from":[-1.6899303,2.7063573,-5.3932045],"to":[0.0100697,1.3584763,1.9067955]},{"fov":44,"from":[-1.6905858,2.7076393,-5.3936111],"to":[0.0094142,1.3601858,1.9063889]},{"fov":44,"from":[-1.6910178,2.7085116,-5.3939932],"to":[0.0089822,1.3613488,1.9060068]},{"fov":44,"from":[-1.6917531,2.709782,-5.3945024],"to":[0.0082469,1.3630427,1.9054976]},{"fov":44,"from":[-1.6921983,2.7106086,-5.3948856],"to":[0.0078017,1.3641448,1.9051144]},{"fov":44,"from":[-1.6929265,2.7118106,-5.3953359],"to":[0.0070735,1.3657475,1.9046641]},{"fov":44,"from":[-1.6933671,2.7125061,-5.3956906],"to":[0.0066329,1.3666748,1.9043094]},{"fov":44,"from":[-1.6940761,2.7135288,-5.3960697],"to":[0.0059239,1.3680384,1.9039303]},{"fov":44,"from":[-1.694505,2.7139974,-5.3963878],"to":[0.005495,1.3686632,1.9036122]},{"fov":44,"from":[-1.6951824,2.7147767,-5.3966836],"to":[0.0048176,1.3697023,1.9033164]},{"fov":44,"from":[-1.684547,2.7147988,-5.4046692],"to":[0.015453,1.3697317,1.8953308]},{"fov":44,"from":[-1.6852341,2.7153689,-5.4051759],"to":[0.0147659,1.3704919,1.8948241]},{"fov":44,"from":[-1.6646113,2.7150011,-5.4202558],"to":[0.0353887,1.3700015,1.8797442]},{"fov":44,"from":[-1.6653121,2.7153774,-5.4209643],"to":[0.0346879,1.3705032,1.8790357]},{"fov":44,"from":[-1.6357651,2.71466,-5.4423432],"to":[0.0642349,1.3695467,1.8576568]},{"fov":44,"from":[-1.636471,2.7148471,-5.4431416],"to":[0.063529,1.3697962,1.8568584]},{"fov":44,"from":[-1.5990384,2.7138124,-5.4699886],"to":[0.1009616,1.3684165,1.8300114]},{"fov":44,"from":[-1.5997397,2.7138105,-5.4708113],"to":[0.1002603,1.368414,1.8291887]},{"fov":44,"from":[-1.55547,2.7124902,-5.5023789],"to":[0.14453,1.3666536,1.7976211]},{"fov":44,"from":[-1.5561347,2.7122922,-5.5032332],"to":[0.1438653,1.3663896,1.7967668]},{"fov":44,"from":[-1.5060538,2.7106913,-5.5388505],"to":[0.1939462,1.3642551,1.7611495]},{"fov":44,"from":[-1.5066509,2.7102455,-5.5398425],"to":[0.1933491,1.3636606,1.7601575]},{"fov":44,"from":[-1.451786,2.7083286,-5.5788962],"to":[0.248214,1.3611048,1.7211038]},{"fov":44,"from":[-1.4522962,2.7075776,-5.5801352],"to":[0.2477038,1.3601034,1.7198648]},{"fov":44,"from":[-1.3936753,2.7053453,-5.6219468],"to":[0.3063247,1.357127,1.6780532]},{"fov":44,"from":[-1.3941037,2.7043212,-5.6234302],"to":[0.3058963,1.3557616,1.6765698]},{"fov":44,"from":[-1.3328483,2.7018916,-5.6672853],"to":[0.3671517,1.3525221,1.6327147]},{"fov":44,"from":[-1.3332508,2.7007025,-5.6690075],"to":[0.3667492,1.3509366,1.6309925]},{"fov":44,"from":[-1.2704195,2.7,-5.7141661],"to":[0.4295805,1.35,1.5858339]},{"fov":44,"from":[-1.2708123,2.7,-5.7161185],"to":[0.4291877,1.35,1.5838815]},{"fov":44,"from":[-1.2074423,2.7,-5.7618386],"to":[0.4925577,1.35,1.5381614]},{"fov":44,"from":[-1.2078204,2.7,-5.7639883],"to":[0.4921796,1.35,1.5360117]},{"fov":44,"from":[-1.1449607,2.7,-5.8095259],"to":[0.5550393,1.35,1.4904741]},{"fov":44,"from":[-1.145319,2.7,-5.8118387],"to":[0.554681,1.35,1.4881613]},{"fov":44,"from":[-1.0840077,2.7,-5.8564265],"to":[0.6159923,1.35,1.4435735]},{"fov":44,"from":[-1.0843411,2.7,-5.8588567],"to":[0.6156589,1.35,1.4411433]},{"fov":44,"from":[-1.0256495,2.7,-5.901642],"to":[0.6743505,1.35,1.398358]},{"fov":44,"from":[-1.0259955,2.7,-5.9038984],"to":[0.6740045,1.35,1.3961016]},{"fov":44,"from":[-0.9710462,2.7,-5.943695],"to":[0.7289538,1.35,1.356305]},{"fov":44,"from":[-0.971652,2.7,-5.9444426],"to":[0.728348,1.35,1.3555574]},{"fov":44,"from":[-0.9218806,2.7,-5.978547],"to":[0.7781194,1.35,1.321453]},{"fov":44,"from":[-0.9231608,2.7,-5.9756793],"to":[0.7768392,1.35,1.3243207]},{"fov":44,"from":[-0.8800614,2.7,-6.0011289],"to":[0.8199386,1.35,1.2988711]},{"fov":44,"from":[-0.8825586,2.7,-5.9919708],"to":[0.8174414,1.35,1.3080292]},{"fov":44,"from":[-0.8473224,2.7,-6.0074324],"to":[0.8526776,1.35,1.2925676]},{"fov":44,"from":[-0.8509549,2.7,-5.9922401],"to":[0.8490451,1.35,1.3077599]},{"fov":44,"from":[-0.8245373,2.7,-5.9972585],"to":[0.8754627,1.35,1.3027415]},{"fov":44,"from":[-0.8291862,2.7,-5.9765554],"to":[0.8708138,1.35,1.3234446]},{"fov":44,"from":[-0.8125192,2.7,-5.9709237],"to":[0.8874808,1.35,1.3290763]},{"fov":44,"from":[-0.8180529,2.7,-5.9453182],"to":[0.8819471,1.35,1.3546818]},{"fov":44,"from":[-0.8120684,2.7,-5.9288433],"to":[0.8879316,1.35,1.3711567]},{"fov":44,"from":[-0.8183435,2.7,-5.8989679],"to":[0.8816565,1.35,1.4010321]},{"fov":44,"from":[-0.8239737,2.7,-5.8714587],"to":[0.8760263,1.35,1.4285413]},{"fov":44,"from":[-0.8308577,2.7,-5.837926],"to":[0.8691423,1.35,1.462074]},{"fov":44,"from":[-0.8369478,2.7,-5.8075399],"to":[0.8630522,1.35,1.4924601]},{"fov":44,"from":[-0.8443759,2.7,-5.7710704],"to":[0.8556241,1.35,1.5289296]},{"fov":44,"from":[-0.8509041,2.7,-5.738464],"to":[0.8490959,1.35,1.561536]},{"fov":44,"from":[-0.858844,2.7,-5.6994886],"to":[0.841156,1.35,1.6005114]},{"fov":44,"from":[-0.8849298,2.7,-5.6729018],"to":[0.8150702,1.35,1.6270982]},{"fov":44,"from":[-0.8932244,2.7,-5.6323204],"to":[0.8067756,1.35,1.6676796]},{"fov":44,"from":[-0.9369057,2.7,-5.6117571],"to":[0.7630943,1.35,1.6882429]},{"fov":44,"from":[-0.9453904,2.7,-5.5703373],"to":[0.7546096,1.35,1.7296627]},{"fov":44,"from":[-1.0047081,2.7,-5.5556731],"to":[0.6952919,1.35,1.7443269]},{"fov":44,"from":[-1.0132095,2.7,-5.5141587],"to":[0.6867905,1.35,1.7858413]},{"fov":44,"from":[-1.0861842,2.7,-5.5052827],"to":[0.6138158,1.35,1.7947173]},{"fov":44,"from":[-1.0945622,2.7,-5.4644646],"to":[0.6054378,1.35,1.8355354]},{"fov":44,"from":[-1.1792476,2.7,-5.4613458],"to":[0.5207524,1.35,1.8386542]},{"fov":44,"from":[-1.1873715,2.7,-5.4220254],"to":[0.5126285,1.35,1.8779746]},{"fov":44,"from":[-1.2818191,2.7,-5.4246298],"to":[0.4181809,1.35,1.8753702]},{"fov":44,"from":[-1.2895456,2.7,-5.387584],"to":[0.4104544,1.35,1.912416]},{"fov":44,"from":[-1.3918275,2.7,-5.3958532],"to":[0.3081725,1.35,1.9041468]},{"fov":44,"from":[-1.3990006,2.7,-5.3618453],"to":[0.3009994,1.35,1.9381547]},{"fov":44,"from":[-1.5071759,2.7,-5.3756964],"to":[0.1928241,1.35,1.9243036]},{"fov":44,"from":[-1.5136609,2.7,-5.3454877],"to":[0.1863391,1.35,1.9545123]},{"fov":44,"from":[-1.6257762,2.7,-5.3648243],"to":[0.0742238,1.35,1.9351757]},{"fov":44,"from":[-1.6314374,2.7,-5.33914],"to":[0.0685626,1.35,1.96086]},{"fov":44,"from":[-1.7455382,2.7,-5.3638526],"to":[-0.0455382,1.35,1.9361474]},{"fov":44,"from":[-1.7502389,2.7,-5.3434042],"to":[-0.0502389,1.35,1.9565958]},{"fov":44,"from":[-1.864359,2.7,-5.3733593],"to":[-0.164359,1.35,1.9266407]},{"fov":44,"from":[-1.8679615,2.7,-5.3588338],"to":[-0.1679615,1.35,1.9411662]},{"fov":44,"from":[-1.9801688,2.7,-5.3937905],"to":[-0.2801688,1.35,1.9062095]},{"fov":44,"from":[-1.9825705,2.7,-5.3855934],"to":[-0.2825705,1.35,1.9144066]},{"fov":44,"from":[-2.0909933,2.7,-5.4249159],"to":[-0.3909933,1.35,1.8750841]},{"fov":44,"from":[-2.0923294,2.7,-5.422249],"to":[-0.3923294,1.35,1.877751]},{"fov":44,"from":[-2.1954431,2.7,-5.4634467],"to":[-0.4954431,1.35,1.8365533]},{"fov":44,"from":[-2.1960408,2.7,-5.4641698],"to":[-0.4960408,1.35,1.8358302]},{"fov":44,"from":[-2.2923901,2.7,-5.5037399],"to":[-0.5923901,1.35,1.7962601]},{"fov":44,"from":[-2.2925649,2.7,-5.5035513],"to":[-0.5925649,1.35,1.7964487]},{"fov":44,"from":[-2.3801058,2.7,-5.5377203],"to":[-0.6801058,1.35,1.7622797]},{"fov":44,"from":[-2.3794268,2.7,-5.5341437],"to":[-0.6794268,1.35,1.7658563]},{"fov":44,"from":[-2.4558613,2.7,-5.5597254],"to":[-0.7558613,1.35,1.7402746]},{"fov":44,"from":[-2.453766,2.7,-5.5500957],"to":[-0.753766,1.35,1.7499043]},{"fov":44,"from":[-2.5170709,2.7,-5.5656244],"to":[-0.8170709,1.35,1.7343756]},{"fov":44,"from":[-2.5136041,2.7,-5.5499941],"to":[-0.8136041,1.35,1.7500059]},{"fov":44,"from":[-2.5620079,2.7,-5.5548686],"to":[-0.8620079,1.35,1.7451314]},{"fov":44,"from":[-2.5572874,2.7,-5.5337453],"to":[-0.8572874,1.35,1.7662547]},{"fov":44,"from":[-2.589078,2.7,-5.5277522],"to":[-0.889078,1.35,1.7722478]},{"fov":44,"from":[-2.5832567,2.7,-5.5017508],"to":[-0.8832567,1.35,1.7982492]},{"fov":44,"from":[-2.5967456,2.7,-5.4846884],"to":[-0.8967456,1.35,1.8153116]},{"fov":44,"from":[-2.5899785,2.7,-5.4544345],"to":[-0.8899785,1.35,1.8455655]},{"fov":44,"from":[-2.5835363,2.7,-5.4261234],"to":[-0.8835363,1.35,1.8738766]},{"fov":44,"from":[-2.5760623,2.7,-5.39196],"to":[-0.8760623,1.35,1.90804]},{"fov":44,"from":[-2.5690356,2.7,-5.3605672],"to":[-0.8690356,1.35,1.9394328]},{"fov":44,"from":[-2.5609636,2.7,-5.3233455],"to":[-0.8609636,1.35,1.9766545]},{"fov":44,"from":[-2.5534139,2.7,-5.2896141],"to":[-0.8534139,1.35,2.0103859]},{"fov":44,"from":[-2.5447768,2.7,-5.2498392],"to":[-0.8447768,1.35,2.0501608]},{"fov":44,"from":[-2.5289142,2.7,-5.2368911],"to":[-0.8289142,1.35,2.0631089]},{"fov":44,"from":[-2.5198471,2.7,-5.1953275],"to":[-0.8198471,1.35,2.1046725]},{"fov":44,"from":[-2.4965407,2.7,-5.2016438],"to":[-0.7965407,1.35,2.0983562]},{"fov":44,"from":[-2.4872119,2.7,-5.159077],"to":[-0.7872119,1.35,2.140923]},{"fov":44,"from":[-2.4573635,2.7,-5.1832164],"to":[-0.7573635,1.35,2.1167836]},{"fov":44,"from":[-2.4479422,2.7,-5.1404244],"to":[-0.7479422,1.35,2.1595756]},{"fov":44,"from":[-2.4124549,2.7027714,-5.1809285],"to":[-0.7124549,1.3536952,2.1190715]},{"fov":44,"from":[-2.4031114,2.7029519,-5.1386946],"to":[-0.7031114,1.3539359,2.1613054]},{"fov":44,"from":[-2.3629011,2.7185528,-5.1940875],"to":[-0.6629011,1.3747371,2.1059125]},{"fov":44,"from":[-2.3537949,2.7188124,-5.1531774],"to":[-0.6537949,1.3750832,2.1468226]},{"fov":44.1141998,"from":[-2.3097675,2.7365303,-5.2219875],"to":[-0.6097675,1.4125313,2.0780125]},{"fov":44.4425244,"from":[-2.3010699,2.7368701,-5.1831828],"to":[-0.6010699,1.4527289,2.1168172]},{"fov":44.9635612,"from":[-2.2541327,2.7563415,-5.2639308],"to":[-0.5541327,1.5417636,2.0360692]},{"fov":45.6558978,"from":[-2.2460159,2.756763,-5.2280055],"to":[-0.5460159,1.6261348,2.0719945]},{"fov":46.4981217,"from":[-2.1970653,2.7776211,-5.3191926],"to":[-0.4970653,1.7558991,1.9808074]},{"fov":47.4688204,"from":[-2.1897027,2.7781209,-5.286912],"to":[-0.4897027,1.874071,2.013088]},{"fov":48.5465815,"from":[-2.139635,2.7999977,-5.3870534],"to":[-0.439635,2.0337059,1.9129466]},{"fov":49.7099925,"from":[-2.1332008,2.8005687,-5.3591732],"to":[-0.4332008,2.1753012,1.9408268]},{"fov":50.9376409,"from":[-2.0829126,2.8230947,-5.4667636],"to":[-0.3829126,2.3539459,1.8332364]},{"fov":52.2081142,"from":[-2.0775706,2.8237287,-5.4440289],"to":[-0.3775706,2.5085854,1.8559711]},{"fov":53.5,"from":[-2.0279583,2.8465311,-5.5575534],"to":[-0.3279583,2.6953748,1.7424466]},{"fov":54.7918858,"from":[-2.0238719,2.8472199,-5.5406973],"to":[-0.3238719,2.8526793,1.7593027]},{"fov":56.0623591,"from":[-1.9758203,2.8699224,-5.6585251],"to":[-0.2758203,3.0367435,1.6414749]},{"fov":57.2900075,"from":[-1.9731065,2.8706503,-5.6480229],"to":[-0.2731065,3.1863241,1.6519771]},{"fov":58.4534185,"from":[-1.9274174,2.8928861,-5.7681401],"to":[-0.2274174,3.3568058,1.5318599]},{"fov":59.5311796,"from":[-1.9259203,2.8936934,-5.7632056],"to":[-0.2259203,3.488348,1.5367944]},{"fov":60.5018783,"from":[-1.8829902,2.9151529,-5.8818024],"to":[-0.1829902,3.6344663,1.4181976]},{"fov":61.3441022,"from":[-1.8822924,2.9160819,-5.8805151],"to":[-0.1822924,3.7376584,1.4194849]},{"fov":62.0364388,"from":[-1.8423814,2.9364058,-5.9931772],"to":[-0.1423814,3.8485662,1.3068228]},{"fov":62.5574756,"from":[-1.8418544,2.9374445,-5.9927107],"to":[-0.1418544,3.9130239,1.3072893]},{"fov":62.8858002,"from":[-1.8054408,2.9562069,-6.0961746],"to":[-0.1054408,3.977785,1.2038254]},{"fov":63,"from":[-1.8050017,2.9573265,-6.0959993],"to":[-0.1050017,3.993102,1.2040007]},{"fov":63,"from":[-1.7727816,2.9741476,-6.1877012],"to":[-0.0727816,4.0155301,1.1122988]},{"fov":63,"from":[-1.7724203,2.975356,-6.1876382],"to":[-0.0724203,4.0171414,1.1123618]},{"fov":63,"from":[-1.7451423,2.9898818,-6.2653431],"to":[-0.0451423,4.0365091,1.0346569]},{"fov":63,"from":[-1.7448699,2.9911926,-6.265332],"to":[-0.0448699,4.0382568,1.034668]},{"fov":63,"from":[-1.7232933,3.0030656,-6.3268282],"to":[-0.0232933,4.0540874,0.9731718]},{"fov":63,"from":[-1.7231093,3.0044869,-6.3268211],"to":[-0.0231093,4.0559825,0.9731789]},{"fov":63,"from":[-1.7079933,3.0133409,-6.3699205],"to":[-0.0079933,4.0677878,0.9300795]},{"fov":63,"from":[-1.7079079,3.0148691,-6.3699047],"to":[-0.0079079,4.0698254,0.9300953]},{"fov":63,"from":[-1.7,3.0203209,-6.3924296],"to":[0,4.0770945,0.9075704]},{"fov":63,"from":[-1.7,3.0219305,-6.3924703],"to":[0,4.0792407,0.9075297]},{"fov":63,"from":[-1.7,3.0235813,-6.3923743],"to":[0,4.0814418,0.9076257]},{"fov":63,"from":[-1.7,3.0252896,-6.3923499],"to":[0,4.0837195,0.9076501]},{"fov":63,"from":[-1.7,3.0270496,-6.3922726],"to":[0,4.0860662,0.9077274]},{"fov":63,"from":[-1.7,3.0288791,-6.3923854],"to":[0,4.0885055,0.9076146]},{"fov":63,"from":[-1.7,3.0307852,-6.3925465],"to":[0,4.091047,0.9074535]},{"fov":63,"from":[-1.7,3.0327861,-6.393072],"to":[0,4.0937147,0.906928]},{"fov":63,"from":[-1.7,3.0348788,-6.3938358],"to":[0,4.096505,0.9061642]},{"fov":63,"from":[-1.7,3.0370719,-6.3953985],"to":[0,4.0994291,0.9046015]},{"fov":63,"from":[-1.7,3.0393695,-6.3978855],"to":[0,4.1024927,0.9021145]},{"fov":63,"from":[-1.7,3.0417421,-6.401667],"to":[0,4.1056561,0.898333]},{"fov":63,"from":[-1.7,3.0441919,-6.4068124],"to":[0,4.1089225,0.8931876]},{"fov":63,"from":[-1.7,3.0466859,-6.4136587],"to":[0,4.1122479,0.8863413]},{"fov":63,"from":[-1.7,3.0492237,-6.4222618],"to":[0,4.1156316,0.8777382]},{"fov":63,"from":[-1.7,3.0517763,-6.4328854],"to":[0,4.119035,0.8671146]},{"fov":63,"from":[-1.7000107,3.0543268,-6.4455596],"to":[-1.07e-05,4.1224357,0.8544404]},{"fov":63,"from":[-1.7000107,3.056855,-6.4604475],"to":[-1.07e-05,4.1258067,0.8395525]},{"fov":63,"from":[-1.7000417,3.0593278,-6.4775419],"to":[-4.17e-05,4.1291037,0.8224581]},{"fov":63,"from":[-1.7000523,3.0617345,-6.4969567],"to":[-5.23e-05,4.1323127,0.8030433]},{"fov":63,"from":[-1.7001123,3.0640274,-6.5186365],"to":[-0.0001123,4.1353698,0.7813635]},{"fov":63,"from":[-1.7001326,3.0662047,-6.5426407],"to":[-0.0001326,4.138273,0.7573593]},{"fov":63,"from":[-1.7002292,3.0682055,-6.5688866],"to":[-0.0002292,4.1409407,0.7311134]},{"fov":63,"from":[-1.7002688,3.0700363,-6.5973974],"to":[-0.0002688,4.1433817,0.7026026]},{"fov":63,"from":[-1.7003979,3.0716246,-6.628037],"to":[-0.0003979,4.1454995,0.671963]},{"fov":63,"from":[-1.7004655,3.0729861,-6.6608238],"to":[-0.0004655,4.1473149,0.6391762]},{"fov":63,"from":[-1.7006337,3.0740369,-6.6955625],"to":[-0.0006337,4.1487159,0.6044375]},{"fov":63,"from":[-1.7007369,3.074801,-6.7322876],"to":[-0.0007369,4.1497346,0.5677124]},{"fov":63,"from":[-1.7009391,3.0751843,-6.7707259],"to":[-0.0009391,4.1502457,0.5292741]},{"fov":63,"from":[-1.7010845,3.0752227,-6.8109398],"to":[-0.0010845,4.1502969,0.4890602]},{"fov":63,"from":[-1.7013264,3.0748096,-6.852602],"to":[-0.0013264,4.1497461,0.447398]},{"fov":63,"from":[-1.7015088,3.0739922,-6.89577],"to":[-0.0015088,4.1486562,0.40423]},{"fov":63,"from":[-1.7017949,3.0726566,-6.940087],"to":[-0.0017949,4.1468754,0.359913]},{"fov":63,"from":[-1.70202,3.070857,-6.9856054],"to":[-0.00202,4.144476,0.3143946]},{"fov":63,"from":[-1.7023539,3.0684816,-7.0319399],"to":[-0.0023539,4.1413088,0.2680601]},{"fov":63,"from":[-1.7026156,3.0655909,-7.0791271],"to":[-0.0026156,4.1374545,0.2208729]},{"fov":63,"from":[-1.7029998,3.0620773,-7.1267651],"to":[-0.0029998,4.1327697,0.1732349]},{"fov":63,"from":[-1.7033027,3.0580052,-7.174863],"to":[-0.0033027,4.1273403,0.125137]},{"fov":63,"from":[-1.7037281,3.0532713,-7.2230265],"to":[-0.0037281,4.1210283,0.0769735]},{"fov":63,"from":[-1.7040757,3.047941,-7.2712245],"to":[-0.0040757,4.1139213,0.0287755]},{"fov":63,"from":[-1.7045437,3.0419135,-7.3190947],"to":[-0.0045437,4.1058847,-0.0190947]},{"fov":63,"from":[-1.7049386,3.0352544,-7.3665437],"to":[-0.0049386,4.0970059,-0.0665437]},{"fov":63,"from":[-1.7054391,3.0278651,-7.4132868],"to":[-0.0054391,4.0871535,-0.1132868]},{"fov":63,"from":[-1.7058828,3.0198081,-7.4591243],"to":[-0.0058828,4.0764108,-0.1591243]},{"fov":63,"from":[-1.7064164,3.0109868,-7.5038834],"to":[-0.0064164,4.0646491,-0.2038834]},{"fov":63,"from":[-1.706888,3.001495,-7.5474437],"to":[-0.006888,4.0519933,-0.2474437]},{"fov":63,"from":[-1.7074434,2.9912929,-7.5895628],"to":[-0.0074434,4.0383905,-0.2895628]},{"fov":63,"from":[-1.7079338,2.9804904,-7.630233],"to":[-0.0079338,4.0239872,-0.330233]},{"fov":63,"from":[-1.7084999,2.9691108,-7.6690596],"to":[-0.0084999,4.0088145,-0.3690596]},{"fov":63,"from":[-1.709,2.9572638,-7.7061364],"to":[-0.009,3.9930184,-0.4061364]},{"fov":63,"from":[-1.7095336,2.9450582,-7.7409783],"to":[-0.0095336,3.9767442,-0.4409783]},{"fov":63,"from":[-1.7100021,2.9325763,-7.7738387],"to":[-0.0100021,3.9601018,-0.4738387]},{"fov":63,"from":[-1.7104631,2.9199522,-7.8041815],"to":[-0.0104631,3.9432696,-0.5041815]},{"fov":63,"from":[-1.7108833,2.9072047,-7.8326126],"to":[-0.0108833,3.926273,-0.5326126]},{"fov":63,"from":[-1.7112665,2.8945095,-7.8588183],"to":[-0.0112665,3.909346,-0.5588183]},{"fov":63,"from":[-1.7116334,2.8818126,-7.8833363],"to":[-0.0116334,3.8924168,-0.5833363]},{"fov":63,"from":[-1.7119338,2.8693108,-7.9057967],"to":[-0.0119338,3.8757477,-0.6057967]},{"fov":63,"from":[-1.7122422,2.8568971,-7.9268178],"to":[-0.0122422,3.8591962,-0.6268178]},{"fov":63,"from":[-1.7123906,2.8447946,-7.9459836],"to":[-0.0123906,3.8430595,-0.6459836]},{"fov":63,"from":[-1.7124968,2.832867,-7.9639481],"to":[-0.0124968,3.827156,-0.6639481]},{"fov":63,"from":[-1.7123246,2.8213488,-7.9802685],"to":[-0.0123246,3.8117984,-0.6802685]},{"fov":63,"from":[-1.7120979,2.8100829,-7.9955776],"to":[-0.0120979,3.7967772,-0.6955776]},{"fov":63,"from":[-1.7115719,2.7993133,-8.0094329],"to":[-0.0115719,3.7824177,-0.7094329]},{"fov":63,"from":[-1.7111415,2.7888668,-8.0224897],"to":[-0.0111415,3.7684891,-0.7224897]},{"fov":63,"from":[-1.7105241,2.7789892,-8.0342853],"to":[-0.0105241,3.7553189,-0.7342853]},{"fov":63,"from":[-1.7102232,2.7694961,-8.0454867],"to":[-0.0102232,3.7426614,-0.7454867]},{"fov":63,"from":[-1.7098522,2.7606309,-8.0556042],"to":[-0.0098522,3.7308412,-0.7556042]},{"fov":62.8105027,"from":[-1.7099635,2.7521976,-8.0652949],"to":[-0.0099635,3.6966577,-0.7652949]},{"fov":62.2729493,"from":[-1.7099544,2.7444032,-8.0740479],"to":[-0.0099544,3.6211929,-0.7740479]},{"fov":61.4337472,"from":[-1.7104671,2.7371018,-8.0824264],"to":[-0.0104671,3.50987,-0.7824264]},{"fov":60.3393039,"from":[-1.7107736,2.7304379,-8.0899689],"to":[-0.0107736,3.3684996,-0.7899689]},{"fov":59.0360269,"from":[-1.7116121,2.7243099,-8.0971542],"to":[-0.0116121,3.2025638,-0.7971542]},{"fov":57.5703236,"from":[-1.7121365,2.7188033,-8.103571],"to":[-0.0121365,3.0177944,-0.803571]},{"fov":55.9886017,"from":[-1.7132088,2.7138584,-8.1096332],"to":[-0.0132088,2.8197297,-0.8096332]},{"fov":54.3372685,"from":[-1.7138715,2.7095029,-8.1149819],"to":[-0.0138715,2.614024,-0.8149819]},{"fov":52.6627315,"from":[-1.715081,2.7057171,-8.1199713],"to":[-0.015081,2.4062693,-0.8199713]},{"fov":51.0113983,"from":[-1.7158199,2.7024718,-8.1243097],"to":[-0.0158199,2.202044,-0.8243097]},{"fov":49.4296764,"from":[-1.7171198,2.7,-8.1282954],"to":[-0.0171198,2.0072766,-0.8282954]},{"fov":47.9639731,"from":[-1.7179217,2.7,-8.1317195],"to":[-0.0179217,1.8298494,-0.8317195]},{"fov":46.6606961,"from":[-1.7192898,2.7,-8.1348047],"to":[-0.0192898,1.6720843,-0.8348047]},{"fov":45.5662528,"from":[-1.7201542,2.7,-8.1374087],"to":[-0.0201542,1.539599,-0.8374087]},{"fov":44.7270507,"from":[-1.7215797,2.7,-8.1396808],"to":[-0.0215797,1.4380114,-0.8396808]},{"fov":44.1894973,"from":[-1.7224954,2.7,-8.1415525],"to":[-0.0224954,1.3729391,-0.8415525]},{"fov":44,"from":[-1.7239687,2.7,-8.1430801],"to":[-0.0239687,1.35,-0.8430801]},{"fov":44,"from":[-1.7249363,2.7,-8.1442992],"to":[-0.0249363,1.35,-0.8442992]},{"fov":44,"from":[-1.7264486,2.7,-8.1451408],"to":[-0.0264486,1.35,-0.8451408]},{"fov":44,"from":[-1.7274579,2.7,-8.145777],"to":[-0.0274579,1.35,-0.845777]},{"fov":44,"from":[-1.7290018,2.7,-8.1459788],"to":[-0.0290018,1.35,-0.8459788]},{"fov":44,"from":[-1.7300542,2.7,-8.1460896],"to":[-0.0300542,1.35,-0.8460896]},{"fov":44,"from":[-1.7315996,2.7,-8.1458705],"to":[-0.0315996,1.35,-0.8458705]},{"fov":44,"from":[-1.7326968,2.7,-8.1456617],"to":[-0.0326968,1.35,-0.8456617]},{"fov":44,"from":[-1.7342457,2.7,-8.1452292],"to":[-0.0342457,1.35,-0.8452292]},{"fov":44,"from":[-1.7353988,2.7,-8.1448567],"to":[-0.0353988,1.35,-0.8448567]},{"fov":44,"from":[-1.7369513,2.7,-8.1443099],"to":[-0.0369513,1.35,-0.8443099]},{"fov":44,"from":[-1.7381237,2.7,-8.1438398],"to":[-0.0381237,1.35,-0.8438398]},{"fov":44,"from":[-1.739632,2.7,-8.1432401],"to":[-0.039632,1.35,-0.8432401]},{"fov":44,"from":[-1.7407724,2.7,-8.1427213],"to":[-0.0407724,1.35,-0.8427213]},{"fov":44,"from":[-1.7421973,2.7,-8.1420886],"to":[-0.0421973,1.35,-0.8420886]},{"fov":44,"from":[-1.7432864,2.7,-8.141527],"to":[-0.0432864,1.35,-0.841527]},{"fov":44,"from":[-1.7445995,2.7,-8.1408705],"to":[-0.0445995,1.35,-0.8408705]},{"fov":44,"from":[-1.745618,2.7,-8.1402723],"to":[-0.045618,1.35,-0.8402723]},{"fov":44,"from":[-1.7467909,2.7,-8.139601],"to":[-0.0467909,1.35,-0.839601]},{"fov":44,"from":[-1.7476492,2.7,-8.1389607],"to":[-0.0476492,1.35,-0.8389607]},{"fov":44,"from":[-1.7485014,2.7,-8.1382487],"to":[-0.0485014,1.35,-0.8382487]},{"fov":44,"from":[-1.7489756,2.7,-8.1375479],"to":[-0.0489756,1.35,-0.8375479]},{"fov":44,"from":[-1.7493135,2.7,-8.1367663],"to":[-0.0493135,1.35,-0.8367663]},{"fov":44,"from":[-1.7492906,2.7,-8.1359964],"to":[-0.0492906,1.35,-0.8359964]},{"fov":44,"from":[-1.7491646,2.7,-8.1351833],"to":[-0.0491646,1.35,-0.8351833]},{"fov":44,"from":[-1.7488414,2.7,-8.1344165],"to":[-0.0488414,1.35,-0.8344165]},{"fov":44,"from":[-1.7485563,2.7,-8.1336832],"to":[-0.0485563,1.35,-0.8336832]},{"fov":44,"from":[-1.748256,2.7,-8.1330327],"to":[-0.048256,1.35,-0.8330327]},{"fov":44,"from":[-1.7480908,2.7,-8.1324559],"to":[-0.0480908,1.35,-0.8324559]},{"fov":44,"from":[-1.7478936,2.7,-8.1319365],"to":[-0.0478936,1.35,-0.8319365]},{"fov":44,"from":[-1.7477899,2.7,-8.1314146],"to":[-0.0477899,1.35,-0.8314146]},{"fov":44,"from":[-1.7475892,2.7,-8.1308444],"to":[-0.0475892,1.35,-0.8308444]},{"fov":44,"from":[-1.747419,2.7,-8.1301548],"to":[-0.047419,1.35,-0.8301548]},{"fov":44,"from":[-1.7470693,2.7,-8.1293727],"to":[-0.0470693,1.35,-0.8293727]},{"fov":44,"from":[-1.7467299,2.7,-8.1283797],"to":[-0.0467299,1.35,-0.8283797]},{"fov":44,"from":[-1.7461541,2.7,-8.1273354],"to":[-0.0461541,1.35,-0.8273354]},{"fov":44,"from":[-1.7456068,2.7,-8.1260131],"to":[-0.0456068,1.35,-0.8260131]},{"fov":44,"from":[-1.74478,2.7,-8.1246832],"to":[-0.04478,1.35,-0.8246832]},{"fov":44,"from":[-1.7440151,2.7,-8.1230336],"to":[-0.0440151,1.35,-0.8230336]},{"fov":44,"from":[-1.742954,2.7,-8.1214353],"to":[-0.042954,1.35,-0.8214353]},{"fov":44,"from":[-1.7419941,2.7,-8.1195032],"to":[-0.0419941,1.35,-0.8195032]},{"fov":44,"from":[-1.7407261,2.7,-8.1176753],"to":[-0.0407261,1.35,-0.8176753]},{"fov":44,"from":[-1.7395934,2.7,-8.1155053],"to":[-0.0395934,1.35,-0.8155053]},{"fov":44,"from":[-1.7381461,2.7,-8.1134863],"to":[-0.0381461,1.35,-0.8134863]},{"fov":44,"from":[-1.7368629,2.7,-8.1111232],"to":[-0.0368629,1.35,-0.8111232]},{"fov":44,"from":[-1.7352636,2.7,-8.1089517],"to":[-0.0352636,1.35,-0.8089517]},{"fov":44,"from":[-1.7338524,2.7,-8.1064403],"to":[-0.0338524,1.35,-0.8064403]},{"fov":44,"from":[-1.7321286,2.7,-8.1041549],"to":[-0.0321286,1.35,-0.8041549]},{"fov":44,"from":[-1.7306117,2.7,-8.1015398],"to":[-0.0306117,1.35,-0.8015398]},{"fov":44,"from":[-1.7287909,2.7,-8.0991793],"to":[-0.0287909,1.35,-0.7991793]},{"fov":44,"from":[-1.7271906,2.7,-8.0965052],"to":[-0.0271906,1.35,-0.7965052]},{"fov":44,"from":[-1.7253118,2.7,-8.0941198],"to":[-0.0253118,1.35,-0.7941198]},{"fov":44,"from":[-1.7236739,2.7,-8.0914315],"to":[-0.0236739,1.35,-0.7914315]},{"fov":44,"from":[-1.721789,2.7,-8.0890608],"to":[-0.021789,1.35,-0.7890608]},{"fov":44,"from":[-1.7201613,2.7,-8.0864029],"to":[-0.0201613,1.35,-0.7864029]},{"fov":44,"from":[-1.7183125,2.7,-8.0840866],"to":[-0.0183125,1.35,-0.7840866]},{"fov":44,"from":[-1.7167331,2.7,-8.081504],"to":[-0.0167331,1.35,-0.781504]},{"fov":44,"from":[-1.7149519,2.7,-8.0792817],"to":[-0.0149519,1.35,-0.7792817]}],"starts":[0,30,60,108,156],"origin":0.0001875},"enhanced":{"combo":[{"fov":50,"from":[-1.3487116,2.35,-4.3978619],"to":[0.1507874,1.2,2.5072888]},{"fov":50,"from":[-1.348018,2.35,-4.3655684],"to":[0.1512112,1.2,2.5378826]},{"fov":50,"from":[-1.3473238,2.35,-4.3253303],"to":[0.1516355,1.2,2.5760029]},{"fov":50,"from":[-1.346653,2.35,-4.3495367],"to":[0.1520454,1.2193359,2.6222728]},{"fov":50,"from":[-1.3460326,2.35,-4.484335],"to":[0.1524245,1.2703125,2.6770115]},{"fov":50,"from":[-1.3454915,2.35,-4.6900006],"to":[0.1527552,1.3423828,2.7401063]},{"fov":50,"from":[-1.3450663,2.35,-4.9273657],"to":[0.153015,1.425,2.8109167]},{"fov":50,"from":[-1.3448448,2.35,-5.1576226],"to":[0.1531504,1.5076172,2.8884612]},{"fov":50,"from":[-1.3449228,2.35,-5.342069],"to":[0.1531027,1.5796875,2.9716584]},{"fov":50,"from":[-1.3453453,2.35,-5.441898],"to":[0.1528445,1.6306641,3.0595259]},{"fov":50,"from":[-1.3460803,2.35,-5.417834],"to":[0.1523954,1.65,3.1515257]},{"fov":50,"from":[-1.3470639,2.35,-5.3162972],"to":[0.1517943,1.65,3.2477184]},{"fov":50,"from":[-1.3482233,2.35,-5.2101358],"to":[0.1510858,1.65,3.3482924]},{"fov":50,"from":[-1.3494855,2.35,-5.0994178],"to":[0.1503144,1.65,3.4531831]},{"fov":50,"from":[-1.3508065,2.35,-4.9848729],"to":[0.1495072,1.65,3.5616994]},{"fov":50,"from":[-1.3521197,2.35,-4.8671449],"to":[0.1487046,1.65,3.6732311]},{"fov":50,"from":[-1.3533607,2.35,-4.7471757],"to":[0.1479462,1.65,3.7868862]},{"fov":50,"from":[-1.3544836,2.35,-4.6265769],"to":[0.14726,1.65,3.9011377]},{"fov":50,"from":[-1.3554637,2.35,-4.5073785],"to":[0.1466611,1.65,4.0140625]},{"fov":50,"from":[-1.3562915,2.35,-4.3914276],"to":[0.1461552,1.65,4.1239107]},{"fov":50,"from":[-1.3569593,2.35,-4.2800105],"to":[0.1457471,1.65,4.2294637]},{"fov":50,"from":[-1.3574591,2.35,-4.1739451],"to":[0.1454417,1.65,4.3299468]},{"fov":50,"from":[-1.3578019,2.35,-4.0736583],"to":[0.1452321,1.65,4.4249553]},{"fov":50,"from":[-1.3581438,2.35,-3.9788377],"to":[0.1450232,1.65,4.5147853]},{"fov":50,"from":[-1.3586839,2.35,-3.8890286],"to":[0.1446932,1.65,4.5998676]},{"fov":50,"from":[-1.3595253,2.35,-3.8039759],"to":[0.144179,1.65,4.6804439]},{"fov":50,"from":[-1.3606894,2.35,-3.723548],"to":[0.1434676,1.65,4.7566388]},{"fov":50,"from":[-1.3621201,2.35,-3.6477631],"to":[0.1425933,1.65,4.828435]},{"fov":50,"from":[-1.3634615,2.35,-3.5789078],"to":[0.1417736,1.65,4.8936663]},{"fov":50,"from":[-1.3645911,2.35,-3.5202099],"to":[0.1410832,1.65,4.9492748]},{"fov":50,"from":[-1.3655065,2.35,-3.4763082],"to":[0.1405238,1.65,4.9908659]},{"fov":50,"from":[-1.3662753,2.35,-3.4524787],"to":[0.140054,1.65,5.0134413]},{"fov":50,"from":[-1.3669737,2.35,-3.4534938],"to":[0.1396272,1.65,5.0124795]},{"fov":50,"from":[-1.3675681,2.35,-3.4259679],"to":[0.1392639,1.6345679,4.983326]},{"fov":50,"from":[-1.36789,2.35,-3.334168],"to":[0.1390672,1.5932099,4.9222762]},{"fov":50,"from":[-1.3677287,2.35,-3.2065041],"to":[0.1391658,1.5333333,4.8289259]},{"fov":50,"from":[-1.3668297,2.35,-3.0678947],"to":[0.1397152,1.4623457,4.706179]},{"fov":50,"from":[-1.3649279,2.35,-2.9425067],"to":[0.1408774,1.3876543,4.5576512]},{"fov":50,"from":[-1.362056,2.35,-3.1356265],"to":[0.1426325,1.3166667,4.3873013]},{"fov":50,"from":[-1.3585145,2.35,-3.8112721],"to":[0.1447967,1.2567901,4.1995876]},{"fov":50,"from":[-1.3545091,2.35,-4.7818514],"to":[0.1472444,1.2154321,3.9987399]},{"fov":50,"from":[-1.3499205,2.35,-5.8606768],"to":[0.1500486,1.2,3.7881307]},{"fov":50,"from":[-1.344613,2.35,-6.7939236],"to":[0.153292,1.2,3.5706689]},{"fov":50,"from":[-1.338859,2.35,-7.308706],"to":[0.1568084,1.2,3.3496469]},{"fov":50,"from":[-1.3331458,2.35,-7.5421042],"to":[0.1602998,1.2,3.1285328]},{"fov":50,"from":[-1.327788,2.35,-7.7720907],"to":[0.163574,1.2,2.9106509]},{"fov":50,"from":[-1.3230576,2.35,-7.9951648],"to":[0.1664648,1.2,2.6993176]},{"fov":50,"from":[-1.319324,2.35,-8.2073458],"to":[0.1687464,1.2,2.498304]},{"fov":50,"from":[-1.3170128,2.35,-8.4044039],"to":[0.1701588,1.2,2.3116173]},{"fov":50,"from":[-1.3164087,2.35,-8.5824942],"to":[0.170528,1.2,2.1429002]},{"fov":50,"from":[-1.3176001,2.35,-8.607795],"to":[0.1697999,1.2,1.9954743]},{"fov":50,"from":[-1.5181505,2.3714844,-8.4570448],"to":[0.1680313,1.2300781,1.8725576]},{"fov":50,"from":[-2.0433084,2.428125,-8.2352768],"to":[0.1655476,1.309375,1.7753518]},{"fov":50,"from":[-2.7847061,2.5082031,-7.9667119],"to":[0.1626883,1.4214844,1.7046436]},{"fov":50,"from":[-3.6342029,2.6,-7.6770671],"to":[0.1596538,1.55,1.6598026]},{"fov":50,"from":[-4.4838716,2.6917969,-7.3927241],"to":[0.1565142,1.6785156,1.6395684]},{"fov":50,"from":[-5.2258176,2.771875,-7.1406991],"to":[0.1533198,1.790625,1.6420798]},{"fov":50,"from":[-5.7521242,2.8285156,-6.9512319],"to":[0.1501341,1.8699219,1.6624213]},{"fov":50,"from":[-5.9547947,2.85,-6.8556312],"to":[0.1470699,1.9,1.6946652]},{"fov":50,"from":[-5.9593865,2.85,-6.8137473],"to":[0.1442638,1.9,1.7343447]},{"fov":50,"from":[-5.9632677,2.85,-6.7663075],"to":[0.141892,1.9,1.7792876]},{"fov":50,"from":[-5.9661039,2.85,-6.715176],"to":[0.1401587,1.9,1.827728]},{"fov":50,"from":[-5.9677982,2.85,-6.6614974],"to":[0.1391233,1.9,1.8785814]},{"fov":50,"from":[-5.9685519,2.85,-6.6060431],"to":[0.1386627,1.9,1.9311171]},{"fov":50,"from":[-5.968503,2.85,-6.5495231],"to":[0.1386926,1.9,1.9846623]},{"fov":50,"from":[-5.7697949,2.8285156,-6.4241222],"to":[0.1393354,1.8699219,2.0383316]},{"fov":50,"from":[-5.2463883,2.771875,-6.1870731],"to":[0.1407488,1.790625,2.0911939]},{"fov":50,"from":[-4.5062455,2.6917969,-5.8764832],"to":[0.1428413,1.6785156,2.1426738]},{"fov":50,"from":[-3.6576131,2.6,-5.5302789],"to":[0.1453475,1.55,2.1923673]},{"fov":50,"from":[-2.8086914,2.5082031,-5.1865056],"to":[0.1480306,1.4214844,2.2397579]},{"fov":50,"from":[-2.0677059,2.428125,-4.883274],"to":[0.150638,1.309375,2.2842668]},{"fov":50,"from":[-1.5428708,2.3714844,-4.6588656],"to":[0.1529244,1.2300781,2.3251536]},{"fov":50,"from":[-1.3424008,2.35,-4.5515794],"to":[0.154644,1.2,2.3616616]},{"fov":50,"from":[-1.340837,2.35,-4.5184535],"to":[0.1555996,1.2,2.3930441]},{"fov":50,"from":[-1.3406736,2.35,-4.491503],"to":[0.1556995,1.2,2.4185761]},{"fov":50,"from":[-1.3418854,2.35,-4.4712847],"to":[0.1549589,1.2,2.4377303]},{"fov":50,"from":[-1.3442924,2.35,-4.4579254],"to":[0.153488,1.2,2.4503865]},{"fov":50,"from":[-1.3095382,2.35,-4.4797411],"to":[0.1457341,1.2,2.457339]},{"fov":50,"from":[-1.2069151,2.35,-4.5587425],"to":[0.1272691,1.2,2.4598318]},{"fov":50,"from":[-1.0475852,2.35,-4.6839616],"to":[0.0999694,1.2,2.4599695]},{"fov":50,"from":[-0.842763,2.35,-4.8443125],"to":[0.0656795,1.2,2.4599685]},{"fov":50,"from":[-0.6037429,2.35,-5.0304347],"to":[0.026195,1.2,2.4604106]},{"fov":50,"from":[-0.3418524,2.35,-5.2333743],"to":[-0.0167087,1.2,2.4614926]},{"fov":50,"from":[-0.0684269,2.35,-5.4443521],"to":[-0.0612609,1.2,2.4632454]},{"fov":50,"from":[0.2051952,2.35,-5.6547323],"to":[-0.105693,1.2,2.4655644]},{"fov":50,"from":[0.4676725,2.35,-5.8559589],"to":[-0.148238,1.2,2.4682691]},{"fov":50,"from":[0.7076622,2.35,-6.0395007],"to":[-0.18713,1.2,2.4711558]},{"fov":50,"from":[0.9138199,2.35,-6.1967912],"to":[-0.2206037,1.2,2.4740542]},{"fov":50,"from":[1.0747721,2.35,-6.3192632],"to":[-0.246912,1.2,2.4767944]},{"fov":50,"from":[1.1791072,2.35,-6.3984043],"to":[-0.2643309,1.2,2.4791548]},{"fov":50,"from":[1.2154058,2.35,-6.4257065],"to":[-0.2711409,1.2,2.4809096]},{"fov":50,"from":[1.2139601,2.35,-6.4246922],"to":[-0.2720244,1.2,2.4818706]},{"fov":50,"from":[1.212672,2.35,-6.4246287],"to":[-0.2728116,1.2,2.4819307]},{"fov":50,"from":[1.2115958,2.35,-6.4250234],"to":[-0.2734692,1.2,2.4815568]},{"fov":50,"from":[1.2109576,2.35,-6.4237389],"to":[-0.2738592,1.2,2.4827737]},{"fov":50,"from":[1.2108759,2.35,-6.4185701],"to":[-0.2739092,1.2,2.4876704]},{"fov":50,"from":[1.211302,2.35,-6.4074],"to":[-0.2736488,1.2,2.4982527]},{"fov":50,"from":[1.2121296,2.35,-6.3893229],"to":[-0.273143,1.2,2.5153783]},{"fov":50,"from":[1.2132363,2.35,-6.3651002],"to":[-0.2724667,1.2,2.5383261]},{"fov":50,"from":[1.2145666,2.35,-6.3354626],"to":[-0.2716537,1.2,2.5664039]},{"fov":50,"from":[1.2160981,2.35,-6.3009521],"to":[-0.2707178,1.2,2.599098]},{"fov":50,"from":[1.2178305,2.35,-6.2621659],"to":[-0.2696592,1.2,2.6358429]},{"fov":50,"from":[1.2197765,2.35,-6.2197792],"to":[-0.2684699,1.2,2.6759987]},{"fov":50,"from":[1.2219537,2.35,-6.1742029],"to":[-0.2671394,1.2,2.7191762]},{"fov":50,"from":[1.2243736,2.35,-6.1260087],"to":[-0.2656606,1.2,2.7648339]},{"fov":50,"from":[1.227032,2.35,-6.0759667],"to":[-0.264036,1.2,2.8122421]},{"fov":50,"from":[1.2299007,2.35,-6.0245642],"to":[-0.2622829,1.2,2.8609392]},{"fov":50,"from":[1.232944,2.35,-5.9724396],"to":[-0.2604231,1.2,2.9103204]},{"fov":50,"from":[1.2361215,2.35,-5.9203354],"to":[-0.2584813,1.2,2.9596823]},{"fov":50,"from":[1.2393887,2.35,-5.869011],"to":[-0.2564847,1.2,3.0083054]},{"fov":50,"from":[1.242697,2.35,-5.8192451],"to":[-0.2544629,1.2,3.055452]},{"fov":50,"from":[1.2459942,2.35,-5.7718376],"to":[-0.252448,1.2,3.1003644]},{"fov":50,"from":[1.249193,2.35,-5.7277086],"to":[-0.2504932,1.2,3.1421708]},{"fov":50,"from":[1.2521561,2.35,-5.6879478],"to":[-0.2486824,1.2,3.1798389]},{"fov":50,"from":[1.2547219,2.35,-5.6537395],"to":[-0.2471144,1.2,3.2122468]},{"fov":50,"from":[1.256732,2.35,-5.6262808],"to":[-0.245886,1.2,3.2382603]},{"fov":50,"from":[1.2580606,2.35,-5.6066919],"to":[-0.2450741,1.2,3.2568182]},{"fov":50,"from":[1.258626,2.35,-5.6029068],"to":[-0.2447285,1.2,3.260404]},{"fov":50,"from":[1.2586928,2.35,-5.613256],"to":[-0.2446878,1.2,3.2505996]},{"fov":50,"from":[1.2206087,2.35,-5.6057813],"to":[-0.2389688,1.2,3.2300608]},{"fov":50,"from":[1.1141781,2.35,-5.5540098],"to":[-0.2228306,1.2,3.2017712]},{"fov":50,"from":[0.950837,2.35,-5.4643997],"to":[-0.1979822,1.2,3.1678988]},{"fov":50,"from":[0.7419633,2.35,-5.3449536],"to":[-0.1661682,1.2,3.1291478]},{"fov":50,"from":[0.4989353,2.35,-5.2036643],"to":[-0.129133,1.2,3.0862324]},{"fov":50,"from":[0.2331309,2.35,-5.0483762],"to":[-0.0886212,1.2,3.0400069]},{"fov":50,"from":[-0.0440717,2.35,-4.8870201],"to":[-0.0463772,1.2,2.9912441]},{"fov":50,"from":[-0.3212945,2.35,-4.7276406],"to":[-0.0041455,1.2,2.9406087]},{"fov":50,"from":[-0.5871593,2.35,-4.5780239],"to":[0.0363294,1.2,2.8890103]},{"fov":50,"from":[-0.8302842,2.35,-4.4460908],"to":[0.0733054,1.2,2.8372312]},{"fov":50,"from":[-1.0392728,2.35,-4.339921],"to":[0.1050492,1.2,2.7859027]},{"fov":50,"from":[-1.2027271,2.35,-4.2672508],"to":[0.1298284,1.2,2.7359818]},{"fov":50,"from":[-1.3092584,2.35,-4.2359388],"to":[0.1459051,1.2,2.6883096]},{"fov":50,"from":[-1.3474831,2.35,-4.2539381],"to":[0.1515381,1.2,2.6436376]},{"fov":50,"from":[-1.3477204,2.35,-4.2971921],"to":[0.1513931,1.2,2.6026601]},{"fov":50,"from":[-1.3478915,2.35,-4.3358443],"to":[0.1512886,1.2,2.5660422]},{"fov":50,"from":[-1.3480129,2.35,-4.3692128],"to":[0.1512143,1.2,2.53443]},{"fov":50,"from":[-1.3480977,2.35,-4.3966406],"to":[0.1511625,1.2,2.5084457]},{"fov":50,"from":[-1.3481552,2.35,-4.4175012],"to":[0.1511274,1.2,2.4886831]},{"fov":50,"from":[-1.3481932,2.35,-4.431203],"to":[0.1511041,1.2,2.4757024]},{"fov":50,"from":[-1.3482133,2.35,-4.4371957],"to":[0.1510919,1.2,2.4700251]},{"fov":50,"from":[-1.3482105,2.35,-4.4349674],"to":[0.1510936,1.2,2.4721362]},{"fov":50,"from":[-1.3482682,2.35,-4.4321471],"to":[0.1510583,1.2,2.474808]},{"fov":50,"from":[-1.3483932,2.35,-4.4293692],"to":[0.150982,1.2,2.4774397]},{"fov":50,"from":[-1.3485865,2.35,-4.426677],"to":[0.1508638,1.2,2.4799902]},{"fov":50,"from":[-1.3488522,2.35,-4.4241597],"to":[0.1507014,1.2,2.482375]},{"fov":50,"from":[-1.3491948,2.35,-4.4219352],"to":[0.1504921,1.2,2.4844824]},{"fov":50,"from":[-1.3496168,2.35,-4.4201216],"to":[0.1502342,1.2,2.4862006]},{"fov":50,"from":[-1.3501164,2.35,-4.4187991],"to":[0.1499288,1.2,2.4874535]},{"fov":50,"from":[-1.3506864,2.35,-4.4179879],"to":[0.1495806,1.2,2.4882219]},{"fov":50,"from":[-1.3513188,2.35,-4.4176749],"to":[0.1491941,1.2,2.4885185]},{"fov":50,"from":[-1.3520164,2.35,-4.4176384],"to":[0.1487677,1.2,2.4885531]},{"fov":50,"from":[-1.3527778,2.35,-4.4177198],"to":[0.1483025,1.2,2.488476]},{"fov":50,"from":[-1.3535832,2.35,-4.4179189],"to":[0.1478102,1.2,2.4882874]},{"fov":50,"from":[-1.3543936,2.35,-4.418216],"to":[0.147315,1.2,2.4880059]},{"fov":50,"from":[-1.3551635,2.35,-4.4185595],"to":[0.1468445,1.2,2.4876805]},{"fov":50,"from":[-1.3558518,2.35,-4.4188983],"to":[0.1464239,1.2,2.4873595]},{"fov":50,"from":[-1.3564241,2.35,-4.4191757],"to":[0.1460741,1.2,2.4870967]},{"fov":50,"from":[-1.3568621,2.35,-4.4194026],"to":[0.1458065,1.2,2.4868817]},{"fov":50,"from":[-1.3571726,2.35,-4.4196225],"to":[0.1456167,1.2,2.4866735]},{"fov":50,"from":[-1.3573676,2.35,-4.4198538],"to":[0.1454975,1.2,2.4864543]},{"fov":50,"from":[-1.3574822,2.35,-4.420075],"to":[0.1454275,1.2,2.4862448]},{"fov":50,"from":[-1.3575751,2.35,-4.4202418],"to":[0.1453707,1.2,2.4860867]},{"fov":50,"from":[-1.3577043,2.35,-4.420295],"to":[0.1452918,1.2,2.4860364]},{"fov":50,"from":[-1.3579169,2.35,-4.4201628],"to":[0.1451619,1.2,2.4861616]},{"fov":50,"from":[-1.3583411,2.35,-4.4196433],"to":[0.1449027,1.2,2.4866537]},{"fov":50,"from":[-1.3589985,2.35,-4.4183337],"to":[0.1445009,1.2,2.4878944]},{"fov":50,"from":[-1.3596533,2.35,-4.4159379],"to":[0.1441008,1.2,2.4901641]},{"fov":50,"from":[-1.3600178,2.35,-4.4125686],"to":[0.143878,1.2,2.4933561]},{"fov":50,"from":[-1.3601307,2.35,-4.4085559],"to":[0.143809,1.2,2.4971576]},{"fov":50,"from":[-1.3602929,2.35,-4.4040822],"to":[0.1437099,1.2,2.5013958]},{"fov":50,"from":[-1.3605849,2.35,-4.3990511],"to":[0.1435314,1.2,2.5061621]},{"fov":50,"from":[-1.3609849,2.35,-4.3935522],"to":[0.143287,1.2,2.5113716]},{"fov":50,"from":[-1.3614458,2.35,-4.3877328],"to":[0.1430054,1.2,2.5168848]},{"fov":50,"from":[-1.3619986,2.35,-4.3817518],"to":[0.1426675,1.2,2.5225509]},{"fov":50,"from":[-1.3627181,2.35,-4.3755139],"to":[0.1422278,1.2,2.5284606]},{"fov":50,"from":[-1.3636375,2.35,-4.3689482],"to":[0.141666,1.2,2.5346806]},{"fov":50,"from":[-1.3647297,2.35,-4.3621685],"to":[0.1409985,1.2,2.5411035]},{"fov":50,"from":[-1.3659618,2.35,-4.3552964],"to":[0.1402456,1.2,2.5476139]},{"fov":50,"from":[-1.3672977,2.35,-4.3484322],"to":[0.1394292,1.2,2.5541169]},{"fov":50,"from":[-1.3686834,2.35,-4.3417003],"to":[0.1385824,1.2,2.5604944]},{"fov":50,"from":[-1.3700797,2.35,-4.3352077],"to":[0.1377291,1.2,2.5666454]},{"fov":50,"from":[-1.3714693,2.35,-4.3290804],"to":[0.1368799,1.2,2.5724502]},{"fov":50,"from":[-1.3728349,2.35,-4.3234681],"to":[0.1360453,1.2,2.577767]},{"fov":50,"from":[-1.3741467,2.35,-4.3184997],"to":[0.1352437,1.2,2.582474]},{"fov":50,"from":[-1.3753947,2.35,-4.3142637],"to":[0.134481,1.2,2.586487]},{"fov":50,"from":[-1.3765963,2.35,-4.3108219],"to":[0.1337467,1.2,2.5897477]},{"fov":50,"from":[-1.3777739,2.35,-4.308212],"to":[0.1330271,1.2,2.5922202]},{"fov":50,"from":[-1.3789495,2.35,-4.3064484],"to":[0.1323087,1.2,2.593891]},{"fov":50,"from":[-1.3802456,2.35,-4.3054005],"to":[0.1315165,1.2,2.5948837]},{"fov":50,"from":[-1.3816877,2.35,-4.3047006],"to":[0.1306353,1.2,2.5955468]},{"fov":50,"from":[-1.3829893,2.35,-4.3040607],"to":[0.1298399,1.2,2.596153]},{"fov":50,"from":[-1.3837307,2.35,-4.3036237],"to":[0.1293868,1.2,2.5965671]},{"fov":50,"from":[-1.383803,2.35,-4.3037304],"to":[0.1293426,1.2,2.5964659]},{"fov":50,"from":[-1.383429,2.35,-4.3045349],"to":[0.1295711,1.2,2.5957037]},{"fov":50,"from":[-1.382702,2.35,-4.3058517],"to":[0.1300155,1.2,2.5944563]},{"fov":50,"from":[-1.3816286,2.35,-4.3076556],"to":[0.1306714,1.2,2.5927474]},{"fov":50,"from":[-1.3801909,2.35,-4.3099156],"to":[0.13155,1.2,2.5906063]},{"fov":50,"from":[-1.37845,2.35,-4.3125951],"to":[0.1326139,1.2,2.5880678]},{"fov":50,"from":[-1.3765097,2.35,-4.3156079],"to":[0.1337996,1.2,2.5852135]},{"fov":50,"from":[-1.3744449,2.35,-4.3188422],"to":[0.1350614,1.2,2.5821495]},{"fov":50,"from":[-1.3722884,2.35,-4.3222094],"to":[0.1363793,1.2,2.5789595]},{"fov":50,"from":[-1.3700714,2.35,-4.3256269],"to":[0.1377341,1.2,2.5757219]},{"fov":50,"from":[-1.3678253,2.35,-4.3289865],"to":[0.1391068,1.2,2.5725391]},{"fov":50,"from":[-1.3655663,2.35,-4.3321839],"to":[0.1404873,1.2,2.56951]},{"fov":50,"from":[-1.3633222,2.35,-4.335116],"to":[0.1418587,1.2,2.5667322]},{"fov":50,"from":[-1.3611415,2.35,-4.3377263],"to":[0.1431913,1.2,2.5642593]},{"fov":50,"from":[-1.3590811,2.35,-4.3399956],"to":[0.1444504,1.2,2.5621094]},{"fov":50,"from":[-1.3571937,2.35,-4.3419029],"to":[0.1456038,1.2,2.5603025]},{"fov":50,"from":[-1.3555316,2.35,-4.3434265],"to":[0.1466196,1.2,2.5588591]},{"fov":50,"from":[-1.3541451,2.35,-4.3445441],"to":[0.1474669,1.2,2.5578003]},{"fov":50,"from":[-1.3530786,2.35,-4.3452331],"to":[0.1481186,1.2,2.5571476]},{"fov":50,"from":[-1.3523668,2.35,-4.3454701],"to":[0.1485536,1.2,2.556923]},{"fov":50,"from":[-1.352031,2.35,-4.3452314],"to":[0.1487588,1.2,2.5571492]},{"fov":50,"from":[-1.3520704,2.35,-4.3444991],"to":[0.1487348,1.2,2.557843]},{"fov":50,"from":[-1.3524365,2.35,-4.3432965],"to":[0.1485111,1.2,2.5589823]},{"fov":50,"from":[-1.3530297,2.35,-4.3417238],"to":[0.1481485,1.2,2.5604722]},{"fov":50,"from":[-1.3537455,2.35,-4.3399117],"to":[0.1477111,1.2,2.5621889]},{"fov":50,"from":[-1.3545117,2.35,-4.3379927],"to":[0.1472428,1.2,2.5640069]},{"fov":50,"from":[-1.3553102,2.35,-4.3360918],"to":[0.1467549,1.2,2.5658078]},{"fov":50,"from":[-1.3561271,2.35,-4.3343774],"to":[0.1462557,1.2,2.567432]},{"fov":50,"from":[-1.3569425,2.35,-4.3330295],"to":[0.1457574,1.2,2.5687089]},{"fov":50,"from":[-1.3577329,2.35,-4.3322523],"to":[0.1452743,1.2,2.5694452]},{"fov":50,"from":[-1.3584728,2.35,-4.3322652],"to":[0.1448222,1.2,2.5694329]},{"fov":50,"from":[-1.3591368,2.35,-4.333274],"to":[0.1444164,1.2,2.5684773]},{"fov":50,"from":[-1.3597007,2.35,-4.3354446],"to":[0.1440718,1.2,2.5664209]},{"fov":50,"from":[-1.3601439,2.35,-4.3388799],"to":[0.143801,1.2,2.5631664]},{"fov":50,"from":[-1.3604501,2.35,-4.3435687],"to":[0.1436138,1.2,2.5587244]},{"fov":50,"from":[-1.3606088,2.35,-4.3493612],"to":[0.1435168,1.2,2.5532367]},{"fov":50,"from":[-1.3606141,2.35,-4.3560507],"to":[0.1435136,1.2,2.5468993]},{"fov":50,"from":[-1.3604609,2.35,-4.3634726],"to":[0.1436072,1.2,2.5398681]},{"fov":50,"from":[-1.3601522,2.35,-4.3714972],"to":[0.1437958,1.2,2.5322658]},{"fov":50,"from":[-1.3597028,2.35,-4.3799943],"to":[0.1440705,1.2,2.5242159]},{"fov":50,"from":[-1.3591357,2.35,-4.3888333],"to":[0.1444171,1.2,2.5158421]},{"fov":50,"from":[-1.3584796,2.35,-4.3978835],"to":[0.144818,1.2,2.5072683]},{"fov":50,"from":[-1.3577645,2.35,-4.4070139],"to":[0.145255,1.2,2.4986184]},{"fov":50,"from":[-1.3570178,2.35,-4.4160936],"to":[0.1457113,1.2,2.4900166]},{"fov":50,"from":[-1.3562597,2.35,-4.4249914],"to":[0.1461746,1.2,2.4815871]},{"fov":50,"from":[-1.3555003,2.35,-4.4335756],"to":[0.1466387,1.2,2.4734547]},{"fov":50,"from":[-1.3547481,2.35,-4.441714],"to":[0.1470984,1.2,2.4657446]}],"starts":[0,36,78,118,172],"origin":0}};

import { frameAction as readAction31 } from '/docs/ako/runtime/attack-book.8c5f7b5e9a422608.js';
import { routeFor as take31 } from '/docs/ako/runtime/trajectory.778bffe7af5eaf0a.js';
const paths31 = new Map();
function sampleLens31(list, f) {
  const u = Math.min(list.length - 1, Math.max(0, f)),
    i = Math.floor(u),
    w = u - i;
  if (w === 0) return list[i];
  const a = list[i],
    b = list[i + 1],
    v = (x, y) => x.map((n, j) => n + (y[j] - n) * w);
  return { from: v(a.from, b.from), to: v(a.to, b.to), fov: a.fov + w * (b.fov - a.fov) };
}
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

// Intro and live combat use the same source camera, in the actual actor's
// world. Height is already eased by entryAt, including the landing at 69F.
const introTake32 = [{"fov":50,"from":[-1.7,2.6,-5.436842105263158],"to":[0.1,2.8058397530263948,-0.33684210526315805]},{"fov":50,"from":[-1.7,2.6,-5.209485960996241],"to":[0.1,2.8015108049535766,-0.10948596099624108]},{"fov":50,"from":[-1.7,2.6,-4.96322579887218],"to":[0.1,2.7963834591697156,0.13677420112781946]},{"fov":50,"from":[-1.7,2.6,-4.703516212406015],"to":[0.1,2.79042469497126,0.39648378759398495]},{"fov":50,"from":[-1.7,2.6,-4.43581367481203],"to":[0.1,2.7836232356074935,0.6641863251879696]},{"fov":50,"from":[-1.7,2.6,-4.16556913768797],"to":[0.1,2.7760029136666193,0.9344308623120301]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.767634601210521,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.7586467046582297,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.749234224418081,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.7396898505485554,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.730352221311974,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.7214956474852814,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.7127600322476164,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.7030234236559276,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.6909547084870886,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.6755180245945605,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.656428891779603,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.63396031437056,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.608517504579491,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.580716260319887,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.5513328202418384,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.5211919584127065,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.491066786699328,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.4616193269635773,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.433349877339176,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.40666094901183,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.38196550409418,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3597054878683057,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3403717906820285,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3245515814400575,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3128923016683895,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.305991689534909,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3037868281205167,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.305306933136568,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.309109242319492,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.313764076489152,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.318389072270926,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3224549818970335,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.32537347676681,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3267029389671,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3262203456986708,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.3239432361667824,1.2]},{"fov":50,"from":[-1.7,2.6,-3.9],"to":[0.1,2.320137949902122,1.2]},{"fov":50,"from":[-1.728076171875,2.6022460937500003,-3.867431640625],"to":[0.1,2.315581645807177,1.2]},{"fov":50,"from":[-1.807421875,2.6085937500000003,-3.775390625],"to":[0.1,2.311352864104573,1.2]},{"fov":50,"from":[-1.930712890625,2.61845703125,-3.6323730468749997],"to":[0.1,2.308255712448112,1.2]},{"fov":50,"from":[-2.090625,2.63125,-3.446875],"to":[0.1,2.306822629241405,1.2]},{"fov":50,"from":[-2.279833984375,2.64638671875,-3.227392578125],"to":[0.1,2.3074404663768364,1.2]},{"fov":50,"from":[-2.491015625,2.6632812500000003,-2.982421875],"to":[0.1,2.3101038314038007,1.2]},{"fov":50,"from":[-2.716845703125,2.6813476562500003,-2.720458984375],"to":[0.1,2.3144465700964973,1.2]},{"fov":50,"from":[-2.95,2.7,-2.45],"to":[0.1,2.319924183699161,1.2]},{"fov":50,"from":[-3.183154296875,2.71865234375,-2.179541015625],"to":[0.1,2.3257935189510706,1.2]},{"fov":50,"from":[-3.408984375,2.73671875,-1.917578125],"to":[0.1,2.3307534236538,1.2]},{"fov":50,"from":[-3.620166015625,2.7536132812500003,-1.672607421875],"to":[0.1,2.333288972139155,1.2]},{"fov":50,"from":[-3.809375,2.7687500000000003,-1.453125],"to":[0.1,2.3314426207862287,1.2]},{"fov":50,"from":[-3.969287109375,2.78154296875,-1.2676269531250002],"to":[0.1,2.3231283931737687,1.2]},{"fov":50,"from":[-4.092578125,2.79140625,-1.124609375],"to":[0.1,2.3070806405451005,1.2]},{"fov":50,"from":[-4.171923828125,2.79775390625,-1.032568359375],"to":[0.1,2.282429860575326,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,2.2484988472861263,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,2.2048374558017434,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,2.151161659311797,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,2.087915379559138,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,2.0161764976886873,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,1.9380274018650798,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,1.856264747276286,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,1.7737340959646548,1.2]},{"fov":50,"from":[-4.2,2.8000000000000003,-1],"to":[0.1,1.6931284004824945,1.2]},{"fov":50,"from":[-4.177709190672154,2.7982167352537726,-1.0258573388203018],"to":[0.1,1.617002441886902,1.2]},{"fov":50,"from":[-4.114266117969821,2.7931412894375858,-1.099451303155007],"to":[0.1,1.5474073079672954,1.2]},{"fov":50,"from":[-4.014814814814815,2.785185185185185,-1.2148148148148148],"to":[0.1,1.4858186379833196,1.2]},{"fov":50,"from":[-3.884499314128944,2.7747599451303158,-1.370460861788445],"to":[0.1,1.4334381763743262,1.19551993382198]},{"fov":50,"from":[-3.728463648834019,2.7622770919067214,-1.5601778218090558],"to":[0.1,1.3910783937968085,1.186804345543482]},{"fov":50,"from":[-3.5518518518518514,2.7481481481481485,-1.7681102680536613],"to":[0.1,1.3588885733875946,1.1837415837981906]},{"fov":50,"from":[-3.359807956104252,2.7327846364883404,-1.9905224776687842],"to":[0.1,1.336504907755629,1.184100293250283]},{"fov":50,"from":[-3.1574759945130317,2.7165980795610425,-2.2231610417382233],"to":[0.1,1.3227213922851844,1.1861668046266598]},{"fov":50,"from":[-2.95,2.7,-2.4613935698910323],"to":[0.1,1.3157021891953455,1.1886064301089678]},{"fov":50,"from":[-2.7425240054869686,2.6834019204389574,-2.699728262212723],"to":[0.1,1.3139508017668182,1.190943891422393]},{"fov":50,"from":[-2.5401920438957477,2.66721536351166,-2.9324710150478106],"to":[0.1,1.3161011354905527,1.1929062140331224]},{"fov":50,"from":[-2.348148148148148,2.651851851851852,-3.1537468259894825],"to":[0.1,1.3208423519269168,1.1944013221586653]},{"fov":50,"from":[-2.171536351165981,2.6377229080932785,-3.3574993715671164],"to":[0.1,1.3269202387824193,1.1955184610803455]},{"fov":50,"from":[-2.0155006858710562,2.6252400548696846,-3.5890252733549164],"to":[0.1,1.3330186815558351,1.1449939310346577]},{"fov":50,"from":[-1.8851851851851849,2.6148148148148147,-3.836902228246582],"to":[0.1,1.3382917091450457,1.0482829569386034]},{"fov":50,"from":[-1.7857338820301782,2.606858710562414,-4.0897766545019065],"to":[0.1,1.342266024926538,0.9107720423430861]},{"fov":50,"from":[-1.7222908093278462,2.601783264746228,-4.336274847246272],"to":[0.1,1.3448861151981522,0.7378678139334268]},{"fov":50,"from":[-1.7,2.6,-4.564990137994387],"to":[0.1,1.3463094935916529,0.5350098620056128]}];
const smooth32 = (f, lo, hi) => THREE.MathUtils.smoothstep(f, lo, hi);
function mixCamera32(c, eye, q, fov, w) {
  c.position.lerp(eye, w);
  c.quaternion.slerp(q, w);
  c.fov += (fov - c.fov) * w;
}
export function introCamera32(c, f, actor, raw, yaw, pitch, lift, w) {
  if (w <= 0) return;
  const lens = sampleLens31(introTake32, f),
    sn = Math.sin(yaw),
    cs = Math.cos(yaw);
  const point = ([x, y, z], tilt) => [
    actor.x + (x - raw.x) * cs + (z - raw.z) * sn,
    y + lift + tilt * pitch,
    actor.z + (z - raw.z) * cs - (x - raw.x) * sn,
  ];
  const eye = c.position.clone(),
    q = c.quaternion.clone(),
    fov = c.fov;
  c.position.set(...point(lens.from, 1.65));
  c.lookAt(...point(lens.to, -0.72));
  c.fov =
    c.aspect >= 1.15
      ? lens.fov
      : (360 / Math.PI) * Math.atan((Math.tan((lens.fov * Math.PI) / 360) * 1.15) / c.aspect);
  if (w < 1) mixCamera32(c, eye, q, fov, 1 - w);
}

// Every preview frame is seekable. Reconstruct the incoming pilot's pose
// from the beginning of the take instead of relying on last frame's camera.
function introPage32(view, state, read) {
  const { actor: a, p, f, cycleFrame, swapped, swapAge } = state;
  const entry = p.page === 18,
    rotation = cycleFrame != null;
  const exit = entry && !rotation && swapped;
  const skill = p.page === 19 && rotation && f < 12 && read && cycleFrame - f === 69;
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

// The marker and collider stay on the committed contact. Move the partner's
// head, shoulders, wrists and trailing foot into that stance in local space.
const partnerHome = new WeakMap();
const entryEase = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);
function resetPartner(v) {
  const d = v.incoming,
    home = partnerHome.get(d);
  if (!home || !home.dirty) return;
  home.nodes.forEach(([m, x, q, s]) => {
    m.position.copy(x);
    m.quaternion.copy(q);
    m.scale.copy(s);
  });
  d.material.emissive.copy(home.color);
  d.material.opacity = home.opacity;
  d.material.transparent = home.transparent;
  d.material.depthWrite = home.depth;
  home.dirty = false;
}
function entryCue(v, plan, t, pilot) {
  const d = v.incoming,
    { root, material } = d,
    el = v.canvas.dataset;
  if (!plan || t < 0) {
    el.partnerPhase = '';
    return;
  }
  const { landing, ready, side, strength: k, intro } = plan;
  const reveal = intro ? 3 : 2;
  el.partnerPhase =
    t < reveal
      ? 'mark'
      : t < landing - 1
        ? 'appear'
        : t < landing + 2
          ? 'plant'
          : t < ready
            ? 'windup'
            : 'ready';
  el.partnerLanding = String(landing);
  el.partnerReady = String(ready);
  if (t >= ready + (intro ? 63 : 8)) return;
  if (!partnerHome.has(d))
    partnerHome.set(d, {
      nodes: root.children
        .slice(0, 9)
        .map((m) => [m, m.position.clone(), m.quaternion.clone(), m.scale.clone()]),
      color: material.emissive.clone(),
      opacity: material.opacity,
      depth: material.depthWrite,
      transparent: material.transparent,
    });
  const home = partnerHome.get(d);
  home.dirty = true;
  const u = entryEase(t, reveal, landing),
    vivid = entryEase(t, reveal, landing + 1);
  const step = 1 - u,
    brace = entryEase(t, landing - 3, landing + 1) * (1 - entryEase(t, landing + 1, ready));
  const guard = intro ? 0.37 * (1 - entryEase(t, ready + 40, ready + 63)) : 0;
  const hold =
    entryEase(t, landing - 2, ready - 2) * (1 - (1 - guard) * entryEase(t, ready + 1, ready + 8));
  const stance = k * (0.39 * step + brace + 0.79 * hold),
    lean = k * (0.48 * step + 0.13 * brace);
  const h = d.height || 1.75;
  root.visible = t >= reveal;
  root.scale.setScalar(1);
  // A flash at the edge precedes the weight transfer. The old footprint
  // remains on the floor even when the trailing leg is still in the air.
  if (t < landing + 2) {
    material.transparent = true;
    material.depthWrite = vivid > 0.58;
    material.opacity = 0.28 + 0.72 * vivid;
    material.emissive
      .setHex(pilot === 'verina' ? 0x9effca : 0x93e7ff)
      .multiplyScalar((1 - vivid) * 1.75);
  }
  v.swapEntry.position.copy(root.position);
  v.swapEntry.visible = t >= 0 && t < ready;
  const pulse = entryEase(t, 0, landing),
    tail = 1 - entryEase(t, landing - 1, ready);
  v.swapRipple.visible = true;
  v.swapRipple.scale.setScalar(0.54 + pulse * 0.94 + (1 - tail) * 0.65);
  v.swapRipple.material.color.setHex(pilot === 'verina' ? 0x89ecba : 0x79d2ff);
  v.swapRipple.material.opacity = (0.21 + 0.64 * pulse) * tail;
  v.swapStreaks.forEach((s, i) => {
    s.position.y = 0.12 + (1 - pulse) * (1.53 + 0.12 * (i % 2)) + 0.18 * Math.sin(Math.PI * pulse);
    s.scale.y = 0.12 + Math.sin(Math.PI * pulse) * 0.78;
    s.material.opacity = tail * (1 - pulse) * 0.78;
  });
  const [head, body, neck, armL, legL, footL, armR, legR, footR] = root.children;
  const drop = k * (0.18 * brace + 0.06 * hold - 0.07 * step),
    sway = -side * lean * 0.37;
  const down = new THREE.Vector3(0, 1, 0);
  const bone = (m, a, b) => {
    const p = new THREE.Vector3(...a),
      q = new THREE.Vector3(...b);
    m.position.copy(p).lerp(q, 0.5);
    m.scale.y = p.distanceTo(q);
    m.quaternion.setFromUnitVectors(down, q.sub(p).normalize());
  };
  const tilt = k * (0.29 * step + 0.33 * brace + 0.12 * hold);
  body.position.set(sway, h * 0.68 - drop, -lean * 0.45);
  body.rotation.set(tilt, side * k * (step * 0.48 - 0.32 * hold), side * 0.16 * stance);
  neck.position.set(sway * 1.25, h * 0.84 - drop, -lean * 0.45 + 0.26 * tilt);
  head.position.set(sway * 1.38, h * 0.92 - drop, -lean * 0.45 + 0.38 * tilt);
  for (const sign of [-1, 1]) {
    const front = sign === side,
      arm = sign === -1 ? armL : armR,
      leg = sign === -1 ? legL : legR,
      foot = sign === -1 ? footL : footR;
    const reach = front ? 1 : -1;
    foot.position.set(
      sign * (0.098 + 0.125 * stance),
      h * 0.0225 + (front ? 0.06 : 0.31) * step * k,
      0.0315 + reach * stance * 0.2 - (front ? 0.09 : 0.46) * step * k
    );
    bone(
      leg,
      [sway * 0.7 + sign * 0.084, h * 0.52 - drop, -lean * 0.55],
      [foot.position.x, foot.position.y + 0.031, -0.0315 + foot.position.z]
    );
    bone(
      arm,
      [sway + sign * 0.1575, h * 0.8 - drop, -lean * 0.45 + 0.19 * tilt],
      [
        sway + sign * (0.217 + 0.19 * stance),
        h * 0.47 - drop + k * (0.25 * step + (front ? 0.5 : 0.15) * hold + 0.16 * brace),
        reach * k * (0.28 * step + 0.36 * hold + 0.19 * brace) - lean * 0.45,
      ]
    );
  }
  root.updateMatrixWorld(true);
  el.incomingVisible = String(root.visible);
  el.swapEffectVisible = String(v.swapEntry.visible);
}

// The controls belong to the new pilot from tick zero. This clock is for
// the shot only: shared centre first, then full follow on the ready pose.
// Keep the thorn circle in the frustum by adjusting boom and bearing, not
// by taking control back from the new actor when the damage fires.
function partnerLens(c, start, a, b, e, plan, t, outroF, yaw, pitch, cycle = false) {
  const { mid, ready, side, intro, outro } = plan;
  const arrive = entryEase(t, 0, mid),
    take = entryEase(t, mid + 1, ready);
  const pivotWeight = 0.5 + 0.5 * take;
  const release = outro ? entryEase(outroF, 67, 100) : entryEase(t, ready, ready + 9);
  const extra = cycle ? 0 : release;
  if (extra === 1) return;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    gap = Math.hypot(dx, dz);
  const scale = THREE.MathUtils.clamp(gap / 8, 0, 1);
  const ratio = Math.abs(
    (plan.dx * Math.cos(plan.yaw) - plan.dz * Math.sin(plan.yaw)) /
      Math.max(Math.hypot(plan.dx, plan.dz), 0.1)
  );
  const swing =
    (0.09 + 0.56 * (1 - ratio) + 0.23 * scale) *
    side *
    (plan.dx * Math.sin(plan.yaw) + plan.dz * Math.cos(plan.yaw) < 0 ? -1 : 1);
  const angle =
    yaw - swing * (0.4 + 0.6 * entryEase(t, 0, ready + 6)) * (cycle ? 1 - 0.56 * release : 1);
  const sn = Math.sin(angle),
    cs = Math.cos(angle);
  const elev = 0.305 + 0.117 * scale + 0.063 * entryEase(t, 8, 37) + 0.25 * pitch;
  const cp = Math.cos(elev),
    sp = Math.sin(elev);
  // At the end of the preparation, all panning follows the incoming body.
  // After the foot plants, frame space on the action side of the pilot.
  // This offset is from the committed vector, not a second tracking target.
  const weight =
    (0.24 + 0.17 * Math.min(1, Math.hypot(plan.dx, plan.dz) / 9)) *
    take *
    (1 - 0.68 * release) *
    (0.47 + 0.53 * entryEase(t, ready - 3, ready + 19));
  const lead = take * 0.25;
  const px =
    (plan.relay ? plan.x : a.x) * (1 - pivotWeight) +
    b.x * pivotWeight +
    sn * lead -
    plan.dx * weight;
  const pz =
    (plan.relay ? plan.z : a.z) * (1 - pivotWeight) +
    b.z * pivotWeight +
    cs * lead -
    plan.dz * weight;
  const py = 1.06 + (b.y || 0) * pivotWeight + 0.12 * scale;
  const fov = cycle ? 42 : Math.max(38, c.fov);
  const slope = Math.tan((fov * Math.PI) / 360);
  let radius = 5.35;
  function fit(x, y, z, pad = 0) {
    const u = (x - px) * sn + (z - pz) * cs,
      h = y - py;
    const zc = u * cp - h * sp;
    const xclip = (Math.abs((x - px) * cs - (z - pz) * sn) + pad) / (0.79 * c.aspect * slope);
    const yclip = (Math.abs(u * sp + h * cp) + pad) / (0.79 * slope);
    radius = Math.max(radius, Math.max(xclip, yclip) - zc);
  }
  function body(o, h, pad) {
    const y = o.y || 0;
    fit(o.x, y, o.z, 0.1);
    fit(o.x, y + h, o.z, pad);
  }
  body(b, 1.78, 0.12);
  if (outro || intro) body(a, 2, 0.12);
  if (e && intro) body(e, Math.min(e.h || 1.95, 4), 0.1);
  if (outro) {
    const extent = 2 * (cycle ? 1 - 0.55 * release : 1);
    for (let i = 0; i < 16; i++) {
      const theta = (i * Math.PI) / 8;
      fit(a.x + extent * Math.sin(theta), 0.02, a.z + extent * Math.cos(theta), 0.08);
    }
    fit(a.x, 2.9, a.z, 0.16);
  }
  const end = c.position
    .clone()
    .set(px - sn * cp * radius, py + sp * radius, pz - cs * cp * radius);
  const target = c.position.clone().set(px, py, pz);
  const normal = c.position.clone(),
    q = c.quaternion.clone(),
    zoom = c.fov;
  c.clearViewOffset();
  c.position.copy(end);
  c.lookAt(target);
  if (arrive < 1) {
    c.position.lerp(start.position, 1 - arrive);
    c.quaternion.slerp(start.rotation, 1 - arrive);
  }
  c.fov = THREE.MathUtils.lerp(start.fov, fov, arrive);
  if (extra > 0) {
    c.position.lerp(normal, extra);
    c.quaternion.slerp(q, extra);
    c.fov = THREE.MathUtils.lerp(c.fov, zoom, extra);
  }
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
}
