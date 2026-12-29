// 몸과 검이 피로 풀려 사라졌다가 다른 자리에 맺힌다(55차, 3타 시작). n = 3타 시작부터 센 프레임. 어느 프레임으로 바로 가도 같은 그림이 나온다.
// 검 0→3 사라짐, 3~5 없음, 5→8 맺힘. 몸 1→4 사라짐(위에서 아래로 녹음), 4~7 없음, 7→11 맺힘(바닥에서 위로). 검이 먼저 사라지고 먼저 나타난다.
// 블러드 블링크와 다른 점: 안개가 아니라 핏줄기가 바닥을 훑고 지나간 길이 보인다. 아주 짧고, 무적이 아니다.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { bit } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { path, from } from '/docs/ako/performance/fx-path.952289b00a97d1c0.js';
import { feet } from '/docs/ako/performance/baked.6a5cc8ccbde97b9e.js';
import { DIR } from '/docs/ako/performance/baked.6a5cc8ccbde97b9e.js';
import { Ghosts, LAST } from '/docs/ako/fx/ghosts.86568adc87c4cce3.js';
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
import { line, BODY, WEAPON as SWORD, borrowBody } from '/docs/ako/fx/dissolve.b466d2d35430c36a.js';
export { BODY, SWORD };
// 사라지기 시작하는 프레임들. 첫째는 2타→3타, 나머지는 수습이 끝난 뒤 제자리로 돌아올 때(검 없음)
export const EVENTS = [3000, 2114, 3120, 4120, 5168, 1108],
  prime = EVENTS.flatMap((e) => [e + 2, e + 8]);
export const event = (F) => EVENTS.findIndex((e) => F >= e && F < e + (e === 3000 ? 40 : 18));
// 떠난 자리의 잔상은 사라짐보다 조금 더 오래 남는다(65차, 원거리와 같은 것)
const trace = (F) => EVENTS.findIndex((e) => F >= e && F <= e + LAST);
const at = (n, i) => {
  const r = path[from[2] + Math.round(n)];
  return V(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]);
}; // 0 칼끝, 1 손잡이
export function makeVanish(view) {
  const model = view.akoRig.model,
    skin = borrowBody(model),
    { meshes, sample } = skin,
    clouds = EVENTS.map(() => ({}));
  const group = new T.Group();
  group.name = 'Afterimages';
  view.scene.add(group);
  const ghosts = new Ghosts(group, model, meshes);
  const api = {
    capture(e, n, anchor) {
      if (n === 2) ghosts.keep(e);
      clouds[e].destination = anchor.matrixWorld.clone();
      clouds[e][n] = sample(260);
    },
    clearStored() {
      for (const s of Object.values(ghosts.sets)) s?.skeletons.forEach((k) => k.dispose());
      ghosts.sets = [];
      for (let i = 0; i < clouds.length; i++) clouds[i] = {};
    },
    reset() {
      skin.reset();
      ghosts.hide();
      ghosts.fog.end();
    },
    dispose() {
      api.clearStored();
      skin.dispose();
      group.removeFromParent();
      ghosts.fog.dispose();
      ghosts.depth.dispose();
      ghosts.mat.dispose();
      group.traverse((o) => {
        if (o.isMesh && !o.isSkinnedMesh) {
          o.geometry?.dispose();
          o.material?.dispose();
        }
      });
    },
    on: true,
    trail: true,
    clouds,
    group,
    ghosts,
    after(F) {
      const e = trace(F);
      if (api.on && api.trail && e >= 0) ghosts.draw(e, F - EVENTS[e]);
      else {
        ghosts.hide();
        ghosts.fog.end();
      }
    },
    // 그리기 직전: 몸과 검을 얼마나 보일지 정한다. 되돌리는 함수를 돌려준다
    body(F) {
      const e = event(F),
        n = e < 0 ? -1 : F - EVENTS[e];
      skin.frame(api.on && n >= 0 ? n : null);
      const sword = view.sword(),
        s =
          api.on && e === 0 && n < 9
            ? line(n, SWORD)
            : api.on && EVENTS[e] === 1108 && n < 9
              ? line(n, [
                  [0, 1],
                  [1, 0.74],
                  [2, 0.36],
                  [3, 0],
                ])
              : null; // 1타는 검을 든 채 함께 사라진다
      if (s != null && sword) {
        view.fill(sword, s);
        if (s <= 0 && sword.container.visible) {
          sword.container.visible = false;
          return () => {
            sword.container.visible = true;
          };
        }
      }
      return () => {};
    },
    // 핏줄기와 방울
    paint(F, group, forms, strands, inverse) {
      const e = event(F),
        n = e < 0 ? -1 : F - EVENTS[e],
        cloud = clouds[e];
      if (!api.on || n < 1 || n > 34 || !cloud?.[2] || !cloud[8]) return;
      const armed = e === 0;
      const relative = (points) => points.map((p) => p.clone().applyMatrix4(inverse));
      const hitFrame = inverse.clone().multiply(cloud.destination);
      const A = relative(cloud[2]),
        B = relative(cloud[8]),
        mid = (l) => l.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / l.length),
        ca = mid(A).setY(0),
        cb = mid(B).setY(0),
        go = cb.clone().sub(ca).normalize(),
        side = V(0, 1, 0).cross(go);
      // 돌던 방향으로 휘어 나가 바닥을 훑고 새 자리로 흘러든다. 먼저 간 것은 검이 되고, 나중에 간 것은 몸이 된다
      // 모든 줄기가 한 강으로 모인다: 돌던 방향(위에서 보아 시계 반대)으로 크게 휘어 새 자리로 들어간다
      const river = new T.CatmullRomCurve3(
        [
          ca.clone(),
          ca.clone().addScaledVector(side, -0.5).addScaledVector(go, -0.02),
          ca.clone().lerp(cb, 0.5).addScaledVector(side, -0.62),
          ca.clone().lerp(cb, 0.92).addScaledVector(side, -0.3),
          cb.clone(),
        ],
        false,
        'centripetal'
      );
      if (view.akoRig.top && n <= 15) {
        const matrix = inverse.clone().invert();
        const points = river.getPoints(16);
        if (matrix) for (const p of points) p.applyMatrix4(matrix);
        view.akoRig.top.flow = { age: n, points };
      }
      const curve = (i, blade) => {
        const a = A[i % 260].clone(),
          b =
            blade != null
              ? at(7, 1).lerp(at(7, 0), blade).applyMatrix4(hitFrame)
              : B[(i * 7 + 3) % 260].clone();
        if (blade == null) b.y = Math.max(0.05, b.y * 0.55);
        // 위에 있던 피일수록 무너져 내린다. 시간이 지나면 출발한 곳에는 아무것도 서 있지 않는다
        a.y = Math.max(0.03, a.y * (1 - ease((n - 1.6) / 2.6)));
        const R = (u, w, h) => {
          const q = river.getPoint(u),
            t = river.getTangent(u);
          return q
            .add(V(t.z, 0, -t.x).multiplyScalar((rnd(i + Math.round(u * 50)) - 0.5) * w))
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
        if (blade != null)
          p.push(
            R(0.9, 0.2, 0.05)
              .lerp(b, 0.45)
              .setY(Math.max(0.04, b.y * 0.35)),
            b
          );
        else
          p.push(
            b
              .clone()
              .lerp(cb, 0.3)
              .setY(b.y * 0.3 + 0.02),
            b
          );
        return new T.CatmullRomCurve3(p, false, 'centripetal');
      };
      if (n < 12)
        for (let i = 0; i < 26; i++) {
          const sw = armed && i < 9,
            late = sw ? 0 : 0.8 + 2.8 * rnd(i + 70),
            hi = ease((n - 0.6 - late * 0.6) / (sw ? 4.6 : 5.2)),
            lo = ease((n - 2.4 - late) / (sw ? 4.0 : 4.8));
          if (hi <= 0.02 || lo >= 0.985) continue;
          const c = curve(i * 9 + 1, sw ? 0.1 + 0.1 * i : null),
            w =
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
              w *
              Math.pow(Math.sin(Math.PI * clamp(0.03 + u ** 0.8 * 0.95)), 0.75) *
              (0.7 + 0.3 * Math.sin(u * 11 + i) + 0.18 * Math.sin(u * 29 + i * 2)),
            i
          );
        }
      // 같은 길을 가는 방울
      if (n < 12)
        for (let i = 0; i < 200; i++) {
          const t0 = 0.8 + 2.6 * rnd(i + 200) + (1 - A[i].y / 1.4) * 0.8,
            k = (n - t0) / (4.2 + 1.4 * rnd(i + 300));
          if (k <= 0 || k >= 1) continue;
          const c = curve(i, armed && i % 3 === 0 ? 0.1 + 0.85 * rnd(i + 400) : null),
            e = ease(k),
            p = c.getPoint(e),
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
              new T.Quaternion().setFromUnitVectors(X, c.getTangent(e)),
              (0.05 + 0.1 * Math.sin(Math.PI * k)) * z,
              0.012 * z,
              0.01 * z
            );
          else forms.spray.emit(p, 0, 0, 0, (0.007 + 0.014 * rnd(i + 4) ** 2) * z, 0.95, 0.85);
        }
      // 훑고 지나간 바닥의 자국과, 나타나며 밀린 두 발의 자국
      const dry = armed ? 1 - ease((n - 20) / 13) : 1 - ease((n - 9) / 8);
      if (dry > 0.01) {
        for (let i = 0; i < 46; i++) {
          const u = 0.3 + 0.5 * rnd(i + 500),
            born = 2.6 + 4 * u;
          if (n < born) continue;
          const c = curve(i * 5 + 2, null),
            p = c.getPoint(u),
            d = c.getTangent(u).setY(0),
            r = (0.01 + 0.02 * rnd(i + 510) ** 2) * dry * ease((n - born) / 1.5);
          p.y = 0.006;
          bit(
            group,
            'drop',
            p,
            new T.Quaternion().setFromUnitVectors(X, d.normalize()),
            r * (2.2 + 3.5 * rnd(i + 520)),
            0.004,
            r
          );
        }
        const s = 0.3 * ease((n - 7) / 5);
        if (armed && n >= 8)
          for (const [x, z] of feet)
            for (let j = 0; j < 5; j++) {
              const L = s * (0.35 + 0.65 * rnd(j + x * 9)),
                p = V(
                  x + DIR[0] * (0.3 - L / 2) + (rnd(j + z * 7) - 0.5) * 0.1 * DIR[1],
                  0.005,
                  z + DIR[1] * (0.3 - L / 2) - (rnd(j + z * 7) - 0.5) * 0.1 * DIR[0]
                );
              bit(
                group,
                'drop',
                p.applyMatrix4(hitFrame),
                new T.Quaternion().setFromUnitVectors(X, V(DIR[0], 0, DIR[1])),
                L * 0.55 * dry,
                0.003,
                0.006 * dry
              );
            }
      }
    },
  };
  return api;
}
