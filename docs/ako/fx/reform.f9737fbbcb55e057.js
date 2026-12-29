import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
// 원거리 3·4·5타가 시작될 때 몸과 혈액구가 피로 풀려 사라졌다가 다른 자리에 맺힌다(65차). 근거리 vanish.js와 같은 규칙이다.
// n = 그 타격이 시작된 뒤의 프레임. 혈액구 0→3 사라짐, 3~5 없음, 5→8 맺힘. 몸 1→4 사라짐(위에서 아래로), 4~7 없음, 7→11 맺힘(아래에서 위로).
// 5타는 바닥을 훑던 핏줄기가 솟구쳐 공중에서 몸이 된다.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { bit, release as releaseBlood, clearRanged as clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
import { Ghosts } from '/docs/ako/fx/ghosts.86568adc87c4cce3.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const rnd = (i) => {
  const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return q - Math.floor(q);
};
import { line, BODY, WEAPON as ORB, borrowBody } from '/docs/ako/fx/dissolve.b466d2d35430c36a.js';
export { BODY, ORB };
// at(F): 그 프레임의 사라짐 {n, i: 타격 번호(2~4), key}. 없으면 null
export async function makeVanish(view, at) {
  const group = new EffectGroup();
  group.name = 'Vanish';
  view.scene.add(group);
  const forms = new ParticleForms(group),
    strands = new Strands(group);
  const model = view.akoRig.model,
    skin = borrowBody(model),
    { meshes, sample } = skin,
    clouds = {};
  const ghosts = new Ghosts(group, model, meshes);
  const quat = (d) =>
    new T.Quaternion().setFromUnitVectors(X, d.lengthSq() > 1e-9 ? d.normalize() : X);
  let isDisposed = false;
  const api = {
    forms,
    capture(i, n) {
      if (n === 2) ghosts.keep(i);
      (clouds[i] ??= {})[n] ??= sample(260);
    },
    release(i) {
      for (const s of ghosts.sets[i]?.skeletons ?? []) s.dispose();
      delete ghosts.sets[i];
      delete clouds[i];
    },
    on: true,
    trail: true,
    clouds,
    group,
    ghosts,
    // 그리기 직전: 몸이 보이는 정도. 되돌릴 것은 없다
    body(F) {
      const e = at(F);
      if (api.on && e) skin.frame(e.n);
      else skin.reset();
    },
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      for (const i of Object.keys(clouds)) api.release(i);
      releaseBlood(group);
      forms.dispose();
      strands.mesh.geometry.dispose();
      strands.mesh.material.dispose();
      group.removeFromParent();
      skin.dispose();
      ghosts.fog.dispose();
      ghosts.depth.dispose();
      ghosts.mat.dispose();
    },
    orbs(F) {
      const e = at(F);
      return api.on && e ? line(e.n, ORB) : 1;
    },
    paint(F) {
      forms.begin();
      clear(group);
      strands.begin();
      draw(F);
      strands.end();
      const e = at(F);
      if (api.on && api.trail && e) ghosts.draw(e.i, e.n);
      else {
        ghosts.hide();
        ghosts.fog.end();
      }
    },
  };
  function draw(F) {
    const e = at(F),
      n = e?.n ?? -1,
      cloud = clouds[e?.i];
    if (!api.on || n < 1 || n > 20 || !cloud?.[2] || !cloud[8]) return;
    const A = cloud[2],
      B = cloud[8],
      mid = (l) => l.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / l.length),
      fly = e.i === 4,
      ca = mid(A).setY(0),
      cb = mid(B).setY(0),
      high = mid(B).y,
      go = cb.clone().sub(ca).normalize(),
      turn = e.i === 3 ? -1 : 1,
      side = V(0, turn, 0).cross(go),
      far = ca.distanceTo(cb),
      w = Math.min(0.62, 0.22 + 0.25 * far);
    // 줄기들은 한 강으로 모여 바닥을 훑고 새 자리로 들어간다. 5타는 끝에서 솟구쳐 공중의 몸이 된다
    const river = new T.CatmullRomCurve3(
      [
        ca.clone(),
        ca
          .clone()
          .addScaledVector(side, -w * 0.8)
          .addScaledVector(go, -0.02),
        ca.clone().lerp(cb, 0.5).addScaledVector(side, -w),
        ca
          .clone()
          .lerp(cb, 0.92)
          .addScaledVector(side, -w * 0.5),
        cb.clone(),
      ],
      false,
      'centripetal'
    );
    if (view.akoRig.top && n <= 15) {
      const matrix = null;
      const points = river.getPoints(16);
      if (matrix) for (const p of points) p.applyMatrix4(matrix);
      view.akoRig.top.flow = { age: n, points };
    }
    const curve = (i) => {
      const a = A[i % 260].clone(),
        b = B[(i * 7 + 3) % 260].clone();
      if (!fly) b.y = Math.max(0.05, b.y * 0.55);
      a.y = Math.max(0.03, a.y * (1 - ease((n - 1.6) / 2.6)));
      const R = (u, s, h) => {
        const q = river.getPoint(u),
          t = river.getTangent(u);
        return q
          .add(V(t.z, 0, -t.x).multiplyScalar((rnd(i + Math.round(u * 50)) - 0.5) * s))
          .setY(h);
      };
      const p = [
        a,
        a
          .clone()
          .lerp(R(0.18, 0.5, 0.05), 0.62)
          .setY(Math.max(0.03, a.y * 0.42)),
        R(0.3, 0.34, 0.03 + 0.07 * rnd(i + 6)),
        R(0.55, 0.26, 0.03 + 0.1 * rnd(i + 7)),
        R(0.8, 0.3, 0.03 + 0.06 * rnd(i + 8)),
      ];
      if (fly) {
        const an = i * 2.4,
          r = 0.04 + 0.17 * rnd(i + 9),
          spin = (h) => V(cb.x + Math.sin(an + h * 4.2) * r, h, cb.z + Math.cos(an + h * 4.2) * r);
        p.push(spin(0.1), spin(high * 0.34), spin(high * 0.68).lerp(b, 0.4), b);
      } else
        p.push(
          b
            .clone()
            .lerp(cb, 0.3)
            .setY(b.y * 0.3 + 0.02),
          b
        );
      return new T.CatmullRomCurve3(p, false, 'centripetal');
    };
    const N = fly ? 34 : 26,
      last = fly ? 14 : 12;
    if (n < last)
      for (let i = 0; i < N; i++) {
        const late = 0.6 + 2.8 * rnd(i + 70),
          hi = ease((n - 0.6 - late * 0.6) / (fly ? 5.8 : 5.2)),
          lo = ease((n - 2.4 - late) / (fly ? 6.2 : 4.8));
        if (hi <= 0.02 || lo >= 0.985) continue;
        const c = curve(i * 9 + 1),
          r =
            (i % 3 === 0 ? 0.03 + 0.024 * rnd(i + 30) : 0.009 + 0.013 * rnd(i + 30)) *
            Math.min(1, (hi - lo) * 2.6);
        strands.add(
          (u) => {
            const x = lo + (hi - lo) * u,
              p = c.getPoint(x);
            p.y = Math.max(
              0.018,
              p.y + 0.03 * Math.sin(x * 13 + i + n * 0.5) * Math.sin(Math.PI * x)
            );
            return p;
          },
          (u) =>
            r *
            Math.pow(Math.sin(Math.PI * clamp(0.03 + u ** 0.8 * 0.95)), 0.75) *
            (0.7 + 0.3 * Math.sin(u * 11 + i) + 0.18 * Math.sin(u * 29 + i * 2)),
          i
        );
      }
    if (n < last)
      for (let i = 0; i < 220; i++) {
        const t0 = 0.8 + 2.6 * rnd(i + 200) + (1 - Math.min(1.4, A[i].y) / 1.4) * 0.8,
          k = (n - t0) / ((fly ? 5.4 : 4.2) + 1.4 * rnd(i + 300));
        if (k <= 0 || k >= 1) continue;
        const c = curve(i),
          m = ease(k),
          p = c.getPoint(m),
          z = Math.min(1, k * 6, (1 - k) * 5),
          q = 0.05 + 0.09 * Math.sin(Math.PI * k);
        p.x += (rnd(i + 1) - 0.5) * q;
        p.z += (rnd(i + 2) - 0.5) * q;
        p.y = Math.max(0.012, p.y + (rnd(i + 3) - 0.4) * q);
        if (i % 4 === 0)
          bit(
            group,
            'thrown',
            p,
            quat(c.getTangent(m)),
            (0.05 + 0.1 * Math.sin(Math.PI * k)) * z,
            0.012 * z,
            0.01 * z
          );
        else forms.spray.emit(p, 0, 0, 0, (0.007 + 0.014 * rnd(i + 4) ** 2) * z, 0.95, 0.85);
      }
    // 훑고 지나간 바닥의 자국
    const dry = 1 - ease((n - 11) / 9);
    if (dry > 0.01)
      for (let i = 0; i < 46; i++) {
        const u = (fly ? 0.18 : 0.3) + 0.4 * rnd(i + 500),
          born = 2.6 + 4 * u;
        if (n < born) continue;
        const c = curve(i * 5 + 2),
          p = c.getPoint(u),
          d = c.getTangent(u).setY(0),
          r = (0.01 + 0.02 * rnd(i + 510) ** 2) * dry * ease((n - born) / 1.5);
        p.y = 0.006;
        bit(group, 'drop', p, quat(d), r * (2.2 + 3.5 * rnd(i + 520)), 0.004, r);
      }
  }
  return api;
}
