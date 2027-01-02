import { anchors } from '/docs/ako/solo/anchors.be74a3ef44b6c8d9.js';
import { createDisplayBridge } from '/docs/ako/runtime/renderer-provider.cdd2a0c343b81058.js';
// 공명해방 컷신을 그리는 화면: 몸(lib.js) + 무대(lib-stage.js) + 이펙트(lib-fx.js) + 연출표(lib-dir.js)
import { T, makeActor } from '/docs/ako/solo/act/model.060313dc88786793.js';
import { makeRig } from '/docs/ako/solo/act/rig.b36399543bafc297.js';
import * as slam from '/docs/ako/solo/act/slam-pose.0d7e72e1c6a82e31.js';
import { timing as slamTiming, hit } from '/docs/ako/solo/act/slam-timing.ef40638ad5320160.js';
import { makeCombo } from '/docs/ako/solo/act/combo-rig.2ce6c606b0bf5a5e.js';
import * as A from '/docs/ako/integrated-assets.739851dddd01ad6c.js';
import { loadForms } from '/docs/ako/tripo-forms.a0c1ec9cca74aa3b.js';
import { plan, prop, camera as plain, follow, OFF, GRAB, END } from '/docs/ako/solo/act/lib.ba3e4d4e5e5231a5.js';
import { makeStage, lightUp, lamp, heat, heatGlow, silver, trayBlood } from '/docs/ako/solo/act/lib-stage.c3f05ed1deadd385.js';
import { makeFx } from '/docs/ako/skilltakes/lib-fx.6cace026f65a11f7.js';
import * as dir from '/docs/ako/solo/act/lib-dir.5dd5e149d5e21138.js';
const R = Math.PI / 180,
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
// The movie lights itself and paints its own tones. On a shared renderer the
// other scenes get their settings back after every picture.
function plainly(r, paint) {
  const { toneMapping, shadowMap } = r,
    shadows = shadowMap.enabled,
    alpha = r.getClearAlpha(),
    color = r.getClearColor(new T.Color());
  r.toneMapping = T.NoToneMapping;
  shadowMap.enabled = false;
  r.setClearColor(0, 1);
  try {
    paint();
  } finally {
    r.toneMapping = toneMapping;
    shadowMap.enabled = shadows;
    r.setClearColor(color, alpha);
  }
}
// The worker lends its one renderer, so Ako's textures are uploaded once.
// A page without the worker gives the movie a canvas and a context of its own.
function ownRenderer(canvas) {
  const display = createDisplayBridge(canvas);
  const renderer = new T.WebGLRenderer({
    canvas: display?.surface ?? canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.info.autoReset = false;
  return {
    renderer,
    present: () => display?.present(),
    release() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export async function makeView(canvas, provider) {
  const a = await makeActor(),
    base = makeRig(a, slam, slamTiming, hit),
    rig = base.chain(makeCombo(plan)),
    scene = new T.Scene();
  scene.add(a.root);
  const hemi = new T.HemisphereLight('#fff', '#99a', 2.2),
    sun = new T.DirectionalLight('#fff', 2);
  sun.position.set(3, 6, 4);
  scene.add(hemi, sun);
  await loadForms();
  const candle = A.instantiateModel(await A.loadModel('Candelabrum')).container;
  scene.add(candle);
  const bowl = trayBlood();
  candle.add(bowl);
  lightUp(a.root);
  lightUp(candle, silver + heatGlow);
  const lease = provider ? provider.acquire({ canvas }) : ownRenderer(canvas),
    r = lease.renderer,
    cam = new T.PerspectiveCamera(20, 1, 0.05, 90);
  const stage = makeStage(scene, r);
  // 이펙트가 읽을 길: 몸과 촛대를 반 프레임마다 재어 둔다
  const N = END * 2 + 1,
    keep = {},
    mats = [],
    yaws = [],
    Pn = ['Head', 'Hips', 'LeftHand'],
    place = rig.update(GRAB + 0.5 + OFF).joints.grip.slice(),
    wick = {};
  candle.traverse((o) => {
    const m = /^SocketWick([CLR])$/.exec(o.name);
    if (m) {
      candle.updateMatrixWorld(true);
      wick[m[1]] = candle.worldToLocal(o.getWorldPosition(new T.Vector3()));
    }
  });
  function pose(f) {
    const u = rig.update(f + OFF),
      p = prop(f);
    candle.visible = !!p && f > 43.5;
    bowl.material.uniforms.full.value = ease((f - 48) / 5);
    if (p) {
      const s = 0.86,
        g = new T.Vector3(...(p.held ? u.joints.grip : place)),
        d = p.held
          ? new T.Vector3(...u.joints.tip).sub(new T.Vector3(...u.joints.grip)).normalize()
          : new T.Vector3(0, 1, 0),
        x = new T.Vector3(Math.cos(p.az * R), 0, -Math.sin(p.az * R));
      x.addScaledVector(d, -x.dot(d)).normalize();
      const k = s * (0.25 + 0.75 * ease((f - 43.5) / 4.5));
      candle.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, d, x.clone().cross(d)));
      candle.scale.setScalar(k);
      candle.position
        .copy(g)
        .sub(new T.Vector3(0, 0.198, 0.022).multiplyScalar(k).applyQuaternion(candle.quaternion));
      candle.updateMatrixWorld(true);
    }
    heat.value = 1 - ease((f - 47.5) / 5.5);
    return u;
  }
  const curves = anchors.lib;
  for (const [key, pts] of Object.entries(curves.keep))
    keep[key] = pts.map((p) => new T.Vector3(...p));
  for (const matrix of curves.mats) mats.push(new T.Matrix4().fromArray(matrix));
  yaws.push(...curves.yaws);
  const idx = (f) => {
    const x = Math.max(0, Math.min(N - 1.001, f * 2)),
      i = Math.floor(x);
    return [i, x - i];
  };
  const path = {
    at(f, k) {
      const [i, t] = idx(f);
      return keep[k][i].clone().lerp(keep[k][i + 1], t);
    },
    matrix(f) {
      const [i, t] = idx(f),
        p = [new T.Vector3(), new T.Quaternion(), new T.Vector3()],
        q = [new T.Vector3(), new T.Quaternion(), new T.Vector3()];
      mats[i].decompose(...p);
      mats[i + 1].decompose(...q);
      return new T.Matrix4().compose(p[0].lerp(q[0], t), p[1].slerp(q[1], t), p[2].lerp(q[2], t));
    },
    yaw(f) {
      const [i, t] = idx(f);
      return yaws[i] + (yaws[i + 1] - yaws[i]) * t;
    },
    fire: dir.flame,
  };
  const fx = makeFx(scene, path),
    state = { fx: true };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  // 멈춘 카메라 비교용: 몸만 보는 시점
  function look(f, extra) {
    if (!extra) return dir.camera(f);
    const v = { ...plain(f), ...extra },
      [x, z] = follow(f),
      t = v.c * R,
      to = [x + Math.cos(t) * v.dx, v.dy, z - Math.sin(t) * v.dx];
    return { fov: v.fov, from: [to[0] + v.d * Math.sin(t), v.h, to[2] + v.d * Math.cos(t)], to };
  }
  // The release movie owns this renderer and backing store. Reapplying
  // the same size would clear the drawing buffer on every displayed frame.
  let sizeW = 0,
    sizeH = 0,
    sizeRatio = 0;
  function fitMovie(W, H, ratio) {
    if (lease.focus) {
      lease.focus(W, H, ratio);
      return;
    }
    if (
      sizeW === W &&
      sizeH === H &&
      sizeRatio === ratio &&
      r.getPixelRatio() === ratio &&
      canvas.width === Math.floor(W * ratio) &&
      canvas.height === Math.floor(H * ratio)
    )
      return;
    r.setPixelRatio(ratio);
    r.setSize(W, H, false);
    sizeW = W;
    sizeH = H;
    sizeRatio = ratio;
  }
  // detail: size of the pictures behind the last one, for a take nobody sees.
  function draw(f, W, H, view, ratio = 1, detail = 1) {
    f = Math.max(0, Math.min(END, f));
    const u = pose(f),
      v = view?.from ? view : look(f, view),
      L = dir.light(f),
      S = dir.screen(f);
    fitMovie(W, H, ratio);
    const w = Math.round(W * ratio),
      h = Math.round(H * ratio),
      asp = W / H;
    stage.size(Math.ceil(w * detail), Math.ceil(h * detail));
    cam.aspect = asp;
    cam.fov =
      asp < 16 / 9 ? (2 * Math.atan((Math.tan((v.fov * R) / 2) * (16 / 9)) / asp)) / R : v.fov;
    cam.up.set(0, 1, 0);
    cam.position.set(...v.from);
    cam.lookAt(...v.to);
    cam.rotateZ((v.roll ?? 0) * R);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const ahead = cam.getWorldDirection(V(0, 0, 0)),
      flat = ahead.clone().setY(0).normalize(),
      lit = f < 50.4 ? 0 : clamp((f - 50.4) / 3.6),
      fp = dir.flame(f),
      fire = path.at(f, 'wickC').add(V(0, 0.06, 0));
    lamp.sAmb.value.setRGB(...L.amb);
    lamp.sRimC.value.setRGB(...L.rim);
    lamp.sRimD.value.copy(flat).add(V(0, 0.55, 0));
    lamp.sFire.value.copy(fire);
    // 촛불이 몸에 가까우므로 비추는 자리는 조금 앞에 둔다
    {
      const k = lit * L.flick * Math.pow(fp, 0.8);
      lamp.sFireC.value.setRGB(1.3 * k, 0.56 * k, 0.38 * k);
    }
    if (f > 37 && f < 53) {
      const k = ease((f - 40) / 7) * (1 - ease((f - 51) / 3));
      lamp.sFire.value.lerp(V(...place).add(V(0, 0.1, 0)), 1 - lit);
      lamp.sFireC.value.r += 1.25 * k;
      lamp.sFireC.value.g += 0.05 * k;
      lamp.sFireC.value.b += 0.09 * k;
    }
    const hips = path.at(f, 'Hips');
    lamp.sUpC.value.setRGB(1.5 * L.aura, 0.07 * L.aura, 0.06 * L.aura);
    lamp.sUpP.value.set(hips.x, 0, hips.z).addScaledVector(flat, 0.9);
    const m = (L.amb[0] + L.amb[1] + L.amb[2]) / 3;
    hemi.intensity = 2.2 * Math.min(1, m * 1.1) + 0.12;
    sun.intensity = 2 * Math.min(1, m);
    const s = stage.sky;
    s.top.value.setRGB(...L.top);
    s.low.value.setRGB(...L.low);
    s.glow.value.setRGB(...L.glow);
    s.size.value = L.size;
    s.t.value = f;
    s.dir.value.copy(ahead).setY(f < 70 ? ahead.y + 0.05 : Math.max(-0.02, ahead.y) + 0.05);
    const q = stage.fu;
    q.base.value.setRGB(L.low[0] * 1.2 + 0.006, L.low[1] * 1.2 + 0.006, L.low[2] * 1.2 + 0.008);
    q.pool.value = dir.pool(f);
    q.poolC.value.set(f < 110 ? -0.1 : 0.05, 0, 0.05);
    q.wet.value = 0.55;
    ['C', 'L', 'R'].forEach((w, i) =>
      q.lamps.value[i].copy(path.at(f, 'wick' + w)).setY(path.at(f, 'wick' + w).y + 0.05)
    );
    q.lampK.value =
      lit * Math.min(1.4, fp) * (f < 70 ? 0 : f < 110 ? 1 : 0.55 * (1 - ease((f - 139) / 7)));
    {
      const n = f - dir.BURST,
        p = f - 109;
      q.ring.value.set(
        hips.x,
        hips.z,
        n > 0 ? 0.25 + n * 0.085 : 0.12 + Math.max(0, p) * 0.045,
        n > 0 ? 1.5 * Math.exp(-n / 16) : f > 109 ? 0.35 * Math.exp(-p / 8) : 0
      );
    }
    fx.group.visible = state.fx;
    fx.clear(fx.group);
    if (state.fx) {
      fx.sparks.mesh.material.uniforms.h.value = h * 0.5;
      fx.paint(f, cam);
    }
    const P = stage.post;
    P.bloom.value = S.bloom;
    P.vig.value = S.vig;
    P.zoom.value = S.zoom;
    P.split.value = S.split;
    P.flash.value.setRGB(...S.flash);
    P.gain.value.setRGB(...S.gain);
    P.t.value = (Math.floor(f) * 7.3) % 97;
    {
      const c = (
        f < 60 ? path.at(f < 46 ? f : 50.5, f < 44 ? 'Head' : 'candle') : path.at(f, 'Head')
      ).project(cam);
      P.at.value.set(clamp(c.x * 0.5 + 0.5), clamp(c.y * 0.5 + 0.5));
    }
    r.info.reset();
    plainly(r, () => stage.render(cam));
    lease.present?.();
    return u;
  }
  return { renderer: r, a, base, rig, scene, cam, pose, look, draw, T, state, path, dispose: () => lease.release() };
}
