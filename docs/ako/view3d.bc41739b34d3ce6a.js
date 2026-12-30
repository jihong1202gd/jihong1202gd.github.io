import { renderSizing } from '/docs/ako/runtime/render-sizing.a2e254839f588cef.js';
import { setupBodyPasses } from '/docs/ako/runtime/body-passes.399e3d2062eae32a.js';
import { addContiStage } from '/docs/ako/conti-stage.3cdd374b5cc10572.js';
import { renderers } from '/docs/ako/runtime/renderer-provider.cdd2a0c343b81058.js';
import { RenderPasses } from '/docs/ako/runtime/render-passes.bee3381eed89ef56.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const up = new THREE.Vector3(0, 1, 0);
const colors = {
  red: 0xa12f4a,
  black: 0x302d39,
  white: 0xf0e9e5,
  skin: 0xf0d5cc,
  hair: 0xe7dcd5,
  hit: 0xb85a70,
  gray: 0x98a0a9,
  blue: 0x3d83b3,
};
const poseKeys = [
  {f:0,le:[-.28,1.10,.03],lw:[-.23,.91,.09],re:[.28,1.10,.03],rw:[.23,.91,.09],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0},
  {f:11,le:[-.39,1.18,.14],lw:[-.08,1.43,.50],re:[.39,1.18,.14],rw:[.08,1.43,.50],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0},
  {f:18,le:[-.37,1.21,.20],lw:[-.07,1.47,.57],re:[.37,1.21,.20],rw:[.07,1.47,.57],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0},
  {f:25,le:[-.30,1.23,.30],lw:[-.055,1.47,.68],re:[.30,1.23,.30],rw:[.055,1.47,.68],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0},
  {f:27,le:[-.28,1.23,.28],lw:[-.055,1.42,.68],re:[.28,1.23,.28],rw:[.055,1.42,.68],knee:[.18,.72,.28],foot:[.19,.47,.12],recoil:1},
  {f:35,le:[-.30,1.20,.29],lw:[-.055,1.42,.66],re:[.30,1.20,.29],rw:[.055,1.42,.66],knee:[.17,.61,.22],foot:[.17,.29,.10],recoil:.5},
  {f:41,le:[-.35,1.17,.17],lw:[-.08,1.40,.46],re:[.35,1.17,.17],rw:[.08,1.40,.46],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0},
  {f:44,le:[-.35,1.17,.16],lw:[-.08,1.42,.44],re:[.35,1.17,.16],rw:[.08,1.42,.44],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0},
  {f:48,le:[-.28,1.10,.03],lw:[-.23,.91,.09],re:[.28,1.10,.03],rw:[.23,.91,.09],knee:[.13,.47,.02],foot:[.13,.08,.03],recoil:0}
];
function poseAt(f) {
  let a = poseKeys[0],
    b = poseKeys.at(-1);
  for (let i = 1; i < poseKeys.length; i++)
    if (f <= poseKeys[i].f) {
      a = poseKeys[i - 1];
      b = poseKeys[i];
      break;
    }
  const t = smooth((f - a.f) / (b.f - a.f)),
    p = {};
  for (const key of Object.keys(a))
    p[key] = Array.isArray(a[key])
      ? a[key].map((v, i) => mix(v, b[key][i], t))
      : mix(a[key], b[key], t);
  return p;
}
function mat(color, other = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...other });
}
function mesh(parent, geometry, material, pos = [0, 0, 0], scale = null) {
  const m = new THREE.Mesh(geometry, material);
  m.position.fromArray(pos);
  if (scale) m.scale.fromArray(scale);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function sphere(parent, r, material, pos, scale) {
  return mesh(parent, new THREE.SphereGeometry(r, 16, 12), material, pos, scale);
}
function bone(parent, r, material) {
  return mesh(parent, new THREE.CylinderGeometry(r, r, 1, 10), material);
}
function setBone(m, a, b) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b),
    d = end.clone().sub(start);
  m.position.copy(start.add(end).multiplyScalar(0.5));
  m.scale.y = d.length();
  m.quaternion.setFromUnitVectors(up, d.normalize());
}
function ring(parent, r, color) {
  const material = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  const m = mesh(parent, new THREE.RingGeometry(r - 0.012, r + 0.012, 48), material, [0, 0.012, 0]);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  return m;
}
function label(parent, value, y) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const x = c.getContext('2d');
  x.font = 'bold 42px sans-serif';
  x.textAlign = 'center';
  x.fillStyle = '#555d68';
  x.fillText(value, 64, 49);
  const texture = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  s.position.y = y;
  s.scale.set(0.65, 0.325, 1);
  parent.add(s);
  return s;
}

export class AkoBackView {
  constructor(canvas, provider = renderers) {
    this.canvas = canvas;
    this.lease = provider.acquire({ canvas, profile: 'storyboard' });
    this.renderer = this.lease.renderer;
    this.passes = new RenderPasses(this);
    try {
      this.#buildScene(canvas);
    } catch (error) {
      this.passes.dispose();
      throw error;
    }
  }
  #buildScene(canvas) {
    this.setPixelRatio(Math.min(devicePixelRatio, 2));
    setupBodyPasses(this.renderer);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene();
    addContiStage(this.scene);
    this.camera = new THREE.PerspectiveCamera(34, 500 / 180, 0.1, 80);
    this.camera.position.set(-1.7, 2.7, -4.6);
    this.camera.lookAt(0, 0.85, 3.4);
    this.resize(500, 180);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xaeb8c4, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.8);
    sun.position.set(-4, 9, -4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -10,
      right: 10,
      top: 16,
      bottom: -8,
      near: 0.1,
      far: 40,
    });
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.ako = this.makeAko();
    this.scene.add(this.ako.root);
    this.akoRing = ring(this.scene, 0.35, 0xb25066);
    this.dummies = new Map();
    this.incoming = this.makeDummy(0.35, 1.75, '', colors.blue);
    this.incoming.root.position.set(-2, 0, 60 / 45);
    this.incoming.root.rotation.y = 0.6;
    this.scene.add(this.incoming.root);
    this.swapEntry = new THREE.Group();
    this.swapEntry.position.copy(this.incoming.root.position);
    this.scene.add(this.swapEntry);
    this.swapRipple = ring(this.swapEntry, 0.37, 0x428db1);
    this.swapRipple.material.depthWrite = false;
    this.swapRipple.receiveShadow = false;
    const streakMaterial = new THREE.MeshBasicMaterial({
      color: 0x5badd0,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const streakGeometry = new THREE.BoxGeometry(0.043, 0.72, 0.043);
    this.swapStreaks = [0, 1, 2, 3].map((i) => {
      const streak = new THREE.Mesh(streakGeometry, streakMaterial);
      const angle = (i * Math.PI) / 2 + 0.35;
      streak.position.set(0.32 * Math.cos(angle), 0.45, 0.32 * Math.sin(angle));
      this.swapEntry.add(streak);
      return streak;
    });
    this.heart = new THREE.Group();
    const points = [];
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      points.push(
        new THREE.Vector3(
          0.013 * 16 * Math.sin(t) ** 3,
          0.013 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
          0
        )
      );
    }
    this.heart.add(
      new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: 0xc72d52 })
      )
    );
    this.charge = sphere(
      this.heart,
      0.095,
      new THREE.MeshBasicMaterial({ color: 0xab143b }),
      [0, 0.01, 0]
    );
    this.ako.root.add(this.heart);
    this.beam = mesh(
      this.scene,
      new THREE.CylinderGeometry(0.11, 0.16, 1, 16),
      new THREE.MeshBasicMaterial({ color: 0xc32d50, transparent: true, opacity: 0.9 })
    );
    this.beam.castShadow = false;
    this.halo = mesh(
      this.scene,
      new THREE.CylinderGeometry(0.22, 0.28, 1, 16),
      new THREE.MeshBasicMaterial({
        color: 0xe07089,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    this.halo.castShadow = false;
    this.aimLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: 0xb7a27e, dashSize: 0.17, gapSize: 0.1 })
    );
    this.scene.add(this.aimLine);
    canvas.dataset.renderer = 'WebGL 3D';
    canvas.dataset.threeVersion = THREE.REVISION;
    canvas.dataset.camera = 'back-view';
  }
  dispose() {
    this.passes.dispose();
  }
  setPixelRatio(ratio) {
    this.pixelRatio = ratio;
    if (this.viewportWidth) this.resizeSurface();
  }
  resizeSurface() {
    const { viewportWidth: w, viewportHeight: h } = this;
    this.bufferRatio = renderSizing.scale(w, h, this.pixelRatio);
    if (this.lease.focus) this.focus();
    else this.renderer.setDrawingBufferSize(w, h, this.bufferRatio);
  }
  // A shared renderer may have drawn another page since this view's last frame.
  focus() {
    if (this.viewportWidth)
      this.lease.focus?.(this.viewportWidth, this.viewportHeight, this.bufferRatio);
  }
  resize(w, h) {
    if (!this.lease.current()) return;
    if (this.viewportWidth === w && this.viewportHeight === h) return;
    this.viewportWidth = w;
    this.viewportHeight = h;
    this.resizeSurface();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  updateCamera(swapped, sceneBounds = [], extraLift = 0, profile = {}) {
    const actor = this.ako.root.position;
    const anchor = swapped
      ? this.incoming.root.position.clone()
      : new THREE.Vector3(actor.x, 0, actor.z);
    const lift = swapped ? 0 : Math.min(Math.max(actor.y, 0), 2) * 0.28;
    anchor.y = lift + extraLift;
    const yaw = swapped ? this.incoming.root.rotation.y : (profile.yaw ?? 0);
    const offset = (
      swapped
        ? new THREE.Vector3(-2.7, 2.65, -3.45)
        : new THREE.Vector3(profile.side ?? -2.45, profile.height ?? 2.35, profile.back ?? -2.9)
    ).applyAxisAngle(up, yaw);
    const lookOffset = (
      swapped ? new THREE.Vector3(0, 0.9, 1.3) : new THREE.Vector3(0.15, 1, 1.1)
    ).applyAxisAngle(up, yaw);
    if (swapped) {
      const between = this.ako.root.position.clone().sub(anchor).multiplyScalar(0.24);
      between.y = 0;
      anchor.add(between);
    }
    const look = anchor.clone().add(lookOffset);
    const base = anchor.clone().add(offset),
      pull = base.clone().sub(look);
    // Hidden proxy props still animate under the rig. Frame the body separately
    // from the visible action volume so seeking never changes the fitted lens.
    const actorBox = profile.bodyBounds ?? new THREE.Box3().setFromObject(this.ako.root);
    const boxes = [actorBox, ...sceneBounds];
    if (swapped) boxes.push(new THREE.Box3().setFromObject(this.incoming.root));
    const controlled = (swapped ? this.incoming : this.ako).root,
      focus = controlled.position.clone().add(new THREE.Vector3(0, swapped ? 0.875 : 0.95, 0));
    const fit = (scale) => {
      this.camera.position.copy(look).addScaledVector(pull, scale);
      this.camera.lookAt(look);
      this.camera.updateMatrixWorld();
      // Shift the view, keeping world positions and the attack direction intact.
      this.camera.clearViewOffset();
      const unshifted = focus.clone().project(this.camera);
      const aimX = profile.anchorX ?? 0.42;
      const yOffset =
        profile.anchorY == null
          ? 0
          : ((1 - unshifted.y) * 0.5 - profile.anchorY) * this.viewportHeight;
      this.camera.setViewOffset(
        this.viewportWidth,
        this.viewportHeight,
        ((unshifted.x + 1) * 0.5 - aimX) * this.viewportWidth,
        yOffset,
        this.viewportWidth,
        this.viewportHeight
      );
      let limit = 0;
      for (const box of boxes)
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
              const point = new THREE.Vector3(x, y, z).project(this.camera);
              limit = Math.max(limit, Math.abs(point.x), Math.abs(point.y));
            }
      // Only the horizontal extent of secondary targets needs to clear the HUD.
      if (profile.sightline)
        for (const e of profile.sightline) {
          const head = new THREE.Vector3(e.x, (e.y ?? 0) + e.h, e.z).project(this.camera);
          limit = Math.max(limit, head.x * (0.935 / 0.723), -head.x);
        }
      return limit;
    };
    const limit = profile.framing ?? 0.9;
    let scale = profile.nearScale ?? 1;
    if (fit(scale) > limit) {
      let low = scale,
        high = 4;
      for (let i = 0; i < 14; i++) {
        const mid = (low + high) / 2;
        if (fit(mid) > limit) low = mid;
        else high = mid;
      }
      scale = high;
    }
    this.canvas.dataset.actorFrameLimit = fit(scale).toFixed(3);
    const head = this.ako.head.getWorldPosition(new THREE.Vector3()).project(this.camera);
    const feet = this.ako.legs.map((leg) =>
      leg.shoe.getWorldPosition(new THREE.Vector3()).project(this.camera)
    );
    this.canvas.dataset.actorSpan = (
      Math.max(...feet.map((foot) => foot.distanceTo(head))) / 2
    ).toFixed(3);
    const framed = focus.clone().project(this.camera);
    this.canvas.dataset.controlledScreenX = ((framed.x + 1) / 2).toFixed(4);
    Object.assign(this.canvas.dataset, {
      cameraOwner: swapped ? 'incoming' : 'ako',
      cameraX: this.camera.position.x.toFixed(3),
      cameraY: this.camera.position.y.toFixed(3),
      cameraZ: this.camera.position.z.toFixed(3),
    });
  }
  makeAko() {
    const root = new THREE.Group(),
      red = mat(colors.red),
      black = mat(colors.black),
      white = mat(colors.white),
      skin = mat(colors.skin),
      hair = mat(colors.hair),
      sock = mat(0x47414d);
    // Conti reference: smaller head, narrower shoulders, higher waist and longer legs.
    const torso = mesh(root, new THREE.CylinderGeometry(0.17, 0.105, 0.4, 16), red, [0, 1.345, 0]);
    mesh(root, new THREE.CylinderGeometry(0.108, 0.125, 0.18, 12), black, [0, 1.13, 0]);
    mesh(root, new THREE.CylinderGeometry(0.045, 0.05, 0.11, 12), skin, [0, 1.58, 0]);
    const skirt = mesh(root, new THREE.CylinderGeometry(0.125, 0.285, 0.34, 24), red, [0, 0.99, 0]);
    for (const [y, r, c] of [
      [0.85, 0.29, black],
      [0.88, 0.277, white],
      [0.92, 0.257, black],
    ])
      mesh(root, new THREE.CylinderGeometry(r - 0.022, r, 0.04, 24), c, [0, y, 0]);
    const apron = mesh(root, new THREE.PlaneGeometry(0.29, 0.245), white, [0, 1.01, 0.225]);
    apron.rotation.x = -0.35;
    for (const side of [-1, 1]) {
      sphere(root, 0.095, black, [side * 0.11, 1.16, -0.16], [1, 0.7, 0.45]);
      const ribbon = mesh(root, new THREE.BoxGeometry(0.06, 0.28, 0.025), black, [
        side * 0.12,
        0.99,
        -0.2,
      ]);
      ribbon.rotation.z = side * 0.2;
    }
    const head = new THREE.Group();
    head.position.set(0, 1.73, 0);
    head.scale.setScalar(0.65);
    root.add(head);
    sphere(head, 0.18, skin, [0, 0, 0.025], [0.92, 1.12, 0.94]);
    sphere(head, 0.21, hair, [0, 0.01, -0.07], [1, 1.06, 0.8]);
    for (const side of [-1, 1])
      sphere(head, 0.075, hair, [side * 0.17, -0.05, 0.015], [0.6, 1.8, 0.9]);
    for (let i = 0; i < 5; i++) {
      const bang = mesh(head, new THREE.ConeGeometry(0.055, 0.16, 8), hair, [
        (i - 2) * 0.055,
        0.08,
        0.15,
      ]);
      bang.rotation.z = (i - 2) * 0.1;
    }
    mesh(head, new THREE.TorusGeometry(0.205, 0.025, 6, 24, Math.PI), black, [0, 0.02, -0.015]);
    const eyes = [];
    for (const side of [-1, 1])
      eyes.push(sphere(head, 0.022, mat(0xc39650), [side * 0.064, 0.005, 0.183], [1, 0.75, 0.35]));
    const arms = [];
    for (const side of [-1, 1]) {
      sphere(root, 0.085, red, [side * 0.165, 1.49, 0], [1, 1.05, 1]);
      arms.push({
        upper: bone(root, 0.05, red),
        fore: bone(root, 0.038, skin),
        hand: sphere(root, 0.04, skin, [0, 0, 0]),
        cuff: sphere(root, 0.049, black, [0, 0, 0], [1, 0.7, 1]),
      });
    }
    const legs = [];
    for (const side of [-1, 1])
      legs.push({
        upper: bone(root, 0.06, sock),
        lower: bone(root, 0.042, sock),
        shoe: mesh(root, new THREE.BoxGeometry(0.11, 0.095, 0.21), red, [side * 0.11, 0.06, 0.075]),
      });
    return { root, torso, skirt, head, eyes, arms, legs };
  }
  makeDummy(radius, height, id, color = colors.gray) {
    const root = new THREE.Group(),
      material = mat(color),
      h = height;
    sphere(root, h * 0.072, material, [0, h * 0.92, 0]);
    mesh(root, new THREE.CylinderGeometry(radius * 0.5, radius * 0.34, h * 0.29, 12), material, [
      0,
      h * 0.68,
      0,
    ]);
    mesh(root, new THREE.CylinderGeometry(h * 0.022, h * 0.025, h * 0.055, 10), material, [
      0,
      h * 0.84,
      0,
    ]);
    const limbs = [];
    for (const side of [-1, 1]) {
      const arm = bone(root, radius * 0.09, material);
      setBone(arm, [side * radius * 0.45, h * 0.8, 0], [side * radius * 0.62, h * 0.47, 0]);
      const leg = bone(root, radius * 0.12, material);
      setBone(leg, [side * radius * 0.24, h * 0.52, 0], [side * radius * 0.28, 0.07, 0]);
      limbs.push(leg);
      mesh(root, new THREE.BoxGeometry(radius * 0.24, h * 0.045, radius * 0.42), material, [
        side * radius * 0.28,
        h * 0.0225,
        radius * 0.09,
      ]);
    }
    const footprint = ring(root, radius, color);
    if (id) label(root, id, h + 0.22);
    return { root, material, footprint, limbs, height };
  }
  updateAko(f, aim) {
    const a = this.ako,
      p = poseAt(f);
    a.root.rotation.y = -aim;
    a.torso.rotation.x = -p.recoil * 0.14;
    a.head.position.z = -p.recoil * 0.065;
    a.head.rotation.y = 0;
    a.eyes[0].scale.y = f >= 42 && f < 46 ? 0.1 : 0.75;
    a.skirt.rotation.x = -p.recoil * 0.05;
    [
      [-0.165, 1.49, -p.recoil * 0.04],
      [0.165, 1.49, -p.recoil * 0.04],
    ].forEach((shoulder, i) => {
      const arm = a.arms[i],
        e = i ? p.re : p.le,
        w = i ? p.rw : p.lw,
        elbow = [e[0] * 0.85, e[1], e[2] * 0.85],
        wrist = [w[0] * 0.85, w[1], w[2] * 0.85];
      setBone(arm.upper, shoulder, elbow);
      setBone(arm.fore, elbow, wrist);
      arm.hand.position.fromArray(wrist);
      arm.cuff.position.set(...elbow.map((v, j) => mix(v, wrist[j], 0.82)));
    });
    const legs = [
      { hip: [-0.13, 0.95, 0], knee: [-0.13, 0.47, 0], foot: [-0.13, 0.08, 0.03] },
      { hip: [0.13, 0.95, 0], knee: p.knee, foot: p.foot },
    ];
    legs.forEach((p, i) => {
      setBone(a.legs[i].upper, p.hip, p.knee);
      setBone(a.legs[i].lower, p.knee, p.foot);
      a.legs[i].shoe.position.set(p.foot[0], p.foot[1] - 0.025, p.foot[2] + 0.045);
    });
    this.heart.visible = f >= 5 && f < 26;
    this.heart.position.set(0, f < 18 ? 1.47 : 1.5, f < 18 ? 0.45 : 0.57);
    this.heart.scale.setScalar(smooth((f - 5) / 7));
    this.charge.visible = f >= 18;
    this.charge.scale.setScalar(mix(0.4, 1.15, clamp((f - 18) / 8)));
  }
  updateSwapEntry(frame, swapped) {
    // The visual entrance follows the camera cut. Control still changes at 18f.
    const effectStart = 19;
    const revealFrame = 21;
    const effectEnd = 26;
    this.incoming.root.visible = swapped && frame >= revealFrame;
    this.swapEntry.visible = swapped && frame >= effectStart && frame < effectEnd;

    this.swapRipple.visible = this.swapEntry.visible && frame >= revealFrame;

    if (this.swapEntry.visible) {
      const descent = clamp((frame - effectStart) / (revealFrame - effectStart));
      const impact = clamp((frame - revealFrame) / (effectEnd - revealFrame));
      const height = mix(2.22, 0.36, descent ** 1.6);
      this.swapRipple.scale.setScalar(mix(0.72, 1.8, impact));
      this.swapRipple.material.opacity = 0.84 * (1 - impact);

      this.swapStreaks.forEach((streak, index) => {
        streak.position.y = height + (index % 2) * 0.12;
        streak.scale.y = mix(mix(0.72, 1, descent), 0.12, impact);
      });
      this.swapStreaks[0].material.opacity = 0.88 * (1 - impact) ** 2;
    }

    this.canvas.dataset.incomingVisible = String(this.incoming.root.visible);
    this.canvas.dataset.swapEffectVisible = String(this.swapEntry.visible);
    this.canvas.dataset.swapStreakY = this.swapEntry.visible
      ? this.swapStreaks[0].position.y.toFixed(3)
      : '';
    this.canvas.dataset.swapRippleVisible = String(this.swapRipple.visible);
  }

  render({ f, aim, enemies, hits, beamLength, swapped, movement }) {
    if (!this.lease.current()) return;
    this.updateAko(f, aim);
    const direction = new THREE.Vector3(-Math.sin(aim), 0, Math.cos(aim));
    this.ako.root.position.copy(direction).multiplyScalar(-movement.back);
    this.ako.root.position.y = movement.lift;
    this.akoRing.position.set(this.ako.root.position.x, 0.012, this.ako.root.position.z);
    this.akoRing.material.opacity = swapped ? 0.35 : 0.8;
    for (const e of enemies) {
      let d = this.dummies.get(e.id);
      if (!d) {
        d = this.makeDummy(e.r / 45, e.big ? 3.7 : 1.8, e.id);
        this.dummies.set(e.id, d);
        this.scene.add(d.root);
      }
      d.root.position.set(-(e.y - 145) / 45, 0, (e.x - 95) / 45);
      d.root.rotation.y = Math.PI;
      const hit = hits.includes(e.id);
      d.material.color.setHex(hit ? colors.hit : colors.gray);
      d.material.emissive.setHex(hit ? 0x38101b : 0x000000);
      d.footprint.material.color.setHex(hit ? colors.hit : colors.gray);
      if (e.tracked) {
        const walk = Math.sin((f / 60) * Math.PI * 3);
        d.limbs[0].rotation.x = walk * 0.1;
        d.limbs[1].rotation.x = -walk * 0.1;
      }
    }
    this.updateCamera(swapped);
    this.updateSwapEntry(f, swapped);
    const muzzle = direction.clone().multiplyScalar(0.62).add(this.ako.root.position);
    muzzle.y += 1.42;
    const visibleLength = Math.max(0, beamLength - 0.62),
      beamOn = f >= 26 && f < 41 && visibleLength > 0.001;
    for (const m of [this.beam, this.halo]) {
      m.visible = beamOn;
      m.position.copy(muzzle).addScaledVector(direction, visibleLength / 2);
      m.scale.y = visibleLength;
      m.quaternion.setFromUnitVectors(up, direction);
    }
    this.beam.material.opacity = f < 37 ? 0.9 : 0.9 * clamp((41 - f) / 4);
    const target = enemies.find((e) => e.tracked),
      end =
        f < 18
          ? new THREE.Vector3(-(target.y - 145) / 45, 0.025, (target.x - 95) / 45)
          : direction.clone().multiplyScalar(4).setY(0.025);
    this.aimLine.geometry.setFromPoints([
      new THREE.Vector3(this.ako.root.position.x, 0.025, this.ako.root.position.z),
      end,
    ]);
    this.aimLine.computeLineDistances();
    this.aimLine.visible = f < 26;
    if (!this.proportionMeasured) {
      const bodySize = new THREE.Box3().setFromObject(this.ako.root).getSize(new THREE.Vector3());
      const headSize = new THREE.Box3().setFromObject(this.ako.head).getSize(new THREE.Vector3());
      Object.assign(this.canvas.dataset, {
        proxyHeightM: bodySize.y.toFixed(3),
        proxyHeadHeightM: headSize.y.toFixed(3),
        proxyHeadCount: (bodySize.y / headSize.y).toFixed(2),
      });
      this.proportionMeasured = true;
    }
    this.renderer.render(this.scene, this.camera);
    this.lease.present?.();
    Object.assign(this.canvas.dataset, {
      frame: String(Math.floor(f)),
      actorX: this.ako.root.position.x.toFixed(3),
      actorZ: this.ako.root.position.z.toFixed(3),
      liftM: movement.lift.toFixed(3),
      recoilM: movement.back.toFixed(3),
      muzzleY: muzzle.y.toFixed(3),
      headYaw: String(this.ako.head.rotation.y),
      aimDegrees: ((aim * 180) / Math.PI).toFixed(3),
      beamLengthM: beamLength.toFixed(3),
      hitEnemies: f >= 26 ? hits.join(',') : '',
      targetId: 'A',
      targetX: (-(target.y - 145) / 45).toFixed(3),
      targetZ: ((target.x - 95) / 45).toFixed(3),
      phase: f < 18 ? 'heart' : f < 26 ? 'charge' : f < 41 ? 'beam' : f < 48 ? 'return' : 'idle',
    });
  }
}
