import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
import { localMesh } from '/docs/ako/runtime/owned-visuals.311a35030215a51a.js';
// 변주·반주·강공격이 함께 쓰는 이펙트 도구(67차). 모양은 공개본의 덩굴·꽃잎·장미·방울을 쓴다. 단위는 미터
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import * as A from '/docs/ako/integrated-assets.00f5622950ae0f4f.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { formGeometry, formMaterial } from '/docs/ako/tripo-forms.9daf517588d5dcee.js';
import { bit, clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
import { Fog } from '/docs/ako/fx/ghosts.86568adc87c4cce3.js';
import { Ribbons, Arms, Sparks, soft } from '/docs/ako/skilltakes/lib-fx.d19672d0ae32497a.js';
export { T, A, bit, clear, formGeometry, formMaterial };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  UP = V(0, 1, 0),
  Z = V(0, 0, 1),
  R = Math.PI / 180,
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  rnd = (i) => {
    const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return q - Math.floor(q);
  };
export const along = (d) =>
  new T.Quaternion().setFromUnitVectors(X, d.lengthSq() > 1e-9 ? d.clone().normalize() : X);
export function kit(
  scene,
  { strands = 150, ribbons = 40, arms = 14, sparks = 400, fog = 300, rings = 26 } = {}
) {
  const group = new EffectGroup();
  group.name = 'Skill effects';
  scene.add(group);
  const dark = (s) => {
    const m = s.mesh.material;
    m.fragmentShader = m.fragmentShader
      .replace('vec3(.34,.0024,.007)', 'vec3(.20,.0010,.004)')
      .replace('vec3(.46,.006,.012)', 'vec3(.26,.003,.007)');
    return s;
  };
  const k = {
    group,
    forms: new ParticleForms(group),
    strands: dark(soft(new Strands(group, strands, rings, 8))),
    ribbons: new Ribbons(group, ribbons, 34),
    arms: new Arms(group, arms, 64),
    sparks: new Sparks(group, sparks),
    fog: new Fog(group, fog),
  };
  k.spray = (p, r, a = 0.95) => k.forms.spray.emit(p, 0, 0, 0, r, a, 0.85);
  k.begin = (f, h) => {
    k.forms.begin();
    k.strands.begin();
    k.ribbons.begin();
    k.arms.begin(f);
    k.sparks.begin();
    k.fog.n = 0;
    k.sparks.mesh.material.uniforms.h.value = h * 0.5;
    for (const o of k.models) o.container.visible = false;
    k.used = {};
  };
  k.end = () => {
    k.forms.end?.();
    k.strands.end();
    k.ribbons.end();
    k.arms.end();
    k.sparks.end();
    k.fog.end();
  };
  // 공개본 모델을 필요한 만큼 불러 둔다
  k.models = [];
  k.pool = {};
  k.load = async (name, n = 1) => {
    k.pool[name] = [];
    for (let i = 0; i < n; i++) {
      const m = scene.userData.instance(name);
      m.container.userData.assetId = name;
      m.container.visible = false;
      group.add(m.container);
      k.models.push(m);
      k.pool[name].push(m);
    }
  };
  k.model = (name, p, q, s, phase = 0, f = 0) => {
    const i = (k.used[name] = (k.used[name] ?? -1) + 1),
      m = k.pool[name][i];
    if (!m || s <= 0.001) return null;
    m.container.visible = true;
    m.container.position.copy(p);
    m.container.quaternion.copy(q);
    m.container.scale.setScalar(s);
    m.setPhase(phase, f, {});
    return m;
  };
  // 핏물이 튐: 던져진 피가 중력으로 휘며 앞은 덩이, 뒤는 가는 꼬리로 늘어진다. aim(j)→속도(m/프레임)
  k.throwBlood = (
    o,
    t,
    seed,
    n,
    aim,
    { life = 16, wide = 0.018, g = 0.0042, tail = 4.2, drag = 0.055, bead = 2.1 } = {}
  ) => {
    if (t <= 0 || t > life + 4) return;
    const at = (v, x) => {
      const e = (1 - Math.exp(-drag * x)) / drag;
      return o
        .clone()
        .addScaledVector(v, e)
        .add(V(0, -g * x * x * 0.5, 0));
    };
    for (let j = 0; j < n; j++) {
      const s = seed + j * 37,
        v = aim(j, s),
        L = life * (0.6 + 0.4 * rnd(s + 1));
      if (t >= L) continue;
      const lo = Math.max(0, t - tail * (0.7 + 0.6 * rnd(s + 2)) - t * 0.18),
        w =
          wide *
          (0.45 + 1.0 * rnd(s + 3) ** 1.4) *
          (0.3 + 0.7 * ease(t / 7)) *
          (1 - ease((t - L * 0.5) / (L * 0.5))),
        wob = 0.012 + 0.02 * rnd(s + 4);
      k.strands.add(
        (u) => {
          const x = lo + (t - lo) * u;
          return at(v, x).add(
            V(
              Math.sin(x * 1.1 + s) * wob,
              Math.cos(x * 1.3 + s) * wob,
              Math.sin(x * 0.9 + s * 2) * wob
            )
          );
        },
        (u) =>
          w *
          (0.12 +
            0.8 * u ** 1.3 +
            bead * (0.1 + 0.36 * rnd(s + 12) ** 1.5) * Math.exp(-(((u - 0.91) / 0.05) ** 2)) +
            0.35 * Math.max(0, Math.sin(u * 13 + s))) *
          clamp((1 - u) / 0.04) ** 0.5 *
          clamp(u / 0.05) ** 0.5,
        j
      );
      for (let i = 0; i < 7; i++) {
        const q = s * 3 + i * 11,
          x = t * (0.35 + 0.8 * rnd(q)),
          p = at(v, x).add(
            V(rnd(q + 1) - 0.5, rnd(q + 2) - 0.5, rnd(q + 3) - 0.5).multiplyScalar(0.05 + 0.018 * t)
          ),
          r =
            (0.004 + 0.018 * rnd(q + 4) ** 2.4) *
            (1 - ease((t - L * 0.55) / (L * 0.45))) *
            (wide / 0.018) ** 0.5;
        if (p.y < 0.01 || r < 0.001) continue;
        if (i < 3) bit(group, 'drop', p, along(v), r * 2.6, r * 2, r * 2);
        else k.spray(p, r);
      }
    }
  };
  // 십자 빛: 닿는 순간 번쩍 커졌다가 가늘어지며 사라진다
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, 0.28, 1, 0, 1, 0, 0, 0.28, -1, 0], 3)
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const star = new T.InstancedMesh(
      g,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        toneMapped: false,
        fog: false,
      }),
      90
    ),
    dummy = new T.Object3D(),
    tone = new T.Color();
  star.frustumCulled = false;
  star.renderOrder = 30;
  group.add(localMesh(scene, star));
  const b0 = k.begin;
  k.begin = (f, h) => {
    b0(f, h);
    star.count = 0;
  };
  k.star = (p, t, size, cam, tilt = 0.1, life = 13, hold = 4) => {
    if (t < 0 || t >= life) return;
    const out = ease((t - hold) / (life - hold)),
      L =
        (t < 1 ? 0.72 + 0.42 * t : 1 + 0.14 * (1 - ease((t - 1) / 2.5))) * (1 - 0.72 * out) * size,
      W = (1 - out) ** 1.2 * size,
      put = (a, l, w, hex, off = 0) => {
        if (l < 0.002 || w < 0.0005 || star.count >= 90) return;
        dummy.position.copy(p);
        dummy.quaternion.copy(cam.getWorldQuaternion(dummy.quaternion));
        dummy.rotateZ(a);
        if (off) dummy.translateX(off);
        dummy.scale.set(l, w, 1);
        dummy.updateMatrix();
        star.setMatrixAt(star.count, dummy.matrix);
        star.setColorAt(star.count++, tone.setHex(hex));
      };
    for (let j = 0; j < 4; j++) {
      const a = tilt + (j * Math.PI) / 2,
        l = (j % 2 ? 0.7 : 1) * L;
      put(a, l, 0.115 * W, 0xed153d);
      put(a, l * 0.89, 0.066 * W, 0xfff6e7);
      put(a, l * 0.4, 0.155 * W, 0xffffff);
    }
    star.instanceMatrix.needsUpdate = true;
    if (star.instanceColor) star.instanceColor.needsUpdate = true;
  };
  k.clear = () => {
    clear(group);
    const leaves = petals.get(group);
    if (leaves) leaves.count = 0;
  };
  return k;
}
// 꽃잎 한 장: 공개본의 꽃잎 모양이 뒤집히며 난다
const petals = new WeakMap();
export const petal = (group, p, s, size, spin) => {
  let leaves = petals.get(group);
  if (!leaves) {
    leaves = new T.InstancedMesh(
      formGeometry('petal'),
      new T.MeshPhongMaterial({
        color: 0x9c0a16,
        emissive: 0x1c0003,
        specular: 0x7a2a2a,
        shininess: 26,
        side: T.DoubleSide,
      }),
      700
    );
    leaves.name = 'Petals';
    leaves.frustumCulled = false;
    leaves.count = 0;
    group.add(leaves);
    petals.set(group, leaves);
  }
  if (leaves.count < 700) {
    leaves.setMatrixAt(
      leaves.count++,
      new T.Matrix4().compose(
        p,
        new T.Quaternion().setFromEuler(
          new T.Euler(spin * 1.3 + s, spin + s * 2.1, spin * 0.7 + s * 3.3)
        ),
        V(size * 0.68, size * 1.22, size * 0.42)
      )
    );
    dirtyInstances(leaves);
  }
};
// 가시 덩굴: 공개본 덩굴 모델을 정한 길을 따라 휜다. path(u)→자리, thick(u)→굵기(0이면 끊긴 자리)
export class Vines {
  constructor(group, n, color = 0x5a0509) {
    this.list = Array.from({ length: n }, () => {
      const src = formGeometry('vine'),
        g = src.clone();
      g.attributes.position = new T.BufferAttribute(
        new Float32Array(src.attributes.position.array),
        3
      ).setUsage(T.DynamicDrawUsage);
      g.attributes.normal = new T.BufferAttribute(
        new Float32Array(src.attributes.normal.array),
        3
      ).setUsage(T.DynamicDrawUsage);
      const mat = formMaterial(color, 1, 'vine');
      mat.depthWrite = true;
      {
        const before = mat.onBeforeCompile,
          key = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => key + '|ako-dark-vine';
        mat.onBeforeCompile = function (s, ...r) {
          before.call(this, s, ...r);
          s.fragmentShader = s.fragmentShader
            .replace('vec3(.80,.04,.03)*pow(1.-pen,4.)', 'vec3(.30,.006,.010)*pow(1.-pen,3.)')
            .replace('vec3(.86,.48,.46)*pow(peakFX,39.)', 'vec3(.80,.36,.34)*pow(peakFX,60.)');
        };
      }
      const m = new T.Mesh(g, mat);
      m.frustumCulled = false;
      m.visible = false;
      group.add(m);
      return m;
    });
    // 가운데 줄기에서 벗어난 만큼을 미리 잰다
    const p = formGeometry('vine').attributes.position,
      N = formGeometry('vine').attributes.normal,
      S = 48,
      ys = [],
      zs = [],
      med = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null);
    for (let s = 0; s <= S; s++) {
      const y = [],
        z = [];
      for (let j = 0; j < p.count; j++)
        if (Math.abs((p.getX(j) + 0.5) * S - s) < 1.6) {
          y.push(p.getY(j));
          z.push(p.getZ(j));
        }
      ys.push(med(y) ?? ys[s - 1] ?? 0);
      zs.push(med(z) ?? zs[s - 1] ?? 0);
    }
    this.off = new Float32Array(p.count * 6);
    const rr = [];
    for (let j = 0; j < p.count; j++) {
      const u = clamp(p.getX(j) + 0.5),
        t = u * S,
        a = Math.min(S - 1, t | 0),
        w = t - a,
        y = p.getY(j) - ys[a] - (ys[a + 1] - ys[a]) * w,
        z = p.getZ(j) - zs[a] - (zs[a + 1] - zs[a]) * w;
      this.off.set([u, y, z, N.getX(j), N.getY(j), N.getZ(j)], j * 6);
      rr.push(Math.hypot(y, z));
    }
    this.unit = 1 / Math.max(0.02, med(rr));
  }
  begin() {
    this.n = 0;
    for (const m of this.list) m.visible = false;
  }
  add(path, thick, M = 96) {
    const m = this.list[this.n++];
    if (!m) return;
    m.visible = true;
    const P = Array.from({ length: M + 1 }, (_, i) => path(i / M)),
      F = [];
    let n = V(0, 1, 0);
    for (let i = 0; i <= M; i++) {
      const t = P[Math.min(M, i + 1)]
        .clone()
        .sub(P[Math.max(0, i - 1)])
        .normalize();
      n = n.clone().addScaledVector(t, -n.dot(t));
      if (n.lengthSq() < 1e-4) n.set(1, 0, 0).addScaledVector(t, -t.x);
      n.normalize();
      F.push([P[i], n, t.clone().cross(n), t, thick(i / M)]);
    }
    const g = m.geometry,
      pos = g.attributes.position.array,
      nor = g.attributes.normal.array,
      o = this.off,
      c = pos.length / 3;
    for (let j = 0; j < c; j++) {
      const x = o[j * 6] * M,
        a = Math.min(M - 1, x | 0),
        w = x - a,
        A0 = F[a],
        B0 = F[a + 1],
        r = (A0[4] + (B0[4] - A0[4]) * w) * this.unit,
        y = o[j * 6 + 1] * r,
        z = o[j * 6 + 2] * r,
        nx = o[j * 6 + 3] * 0.3,
        ny = o[j * 6 + 4],
        nz = o[j * 6 + 5];
      for (const [i, k] of [
        [0, 'x'],
        [1, 'y'],
        [2, 'z'],
      ]) {
        const N1 = A0[1][k] + (B0[1][k] - A0[1][k]) * w,
          B1 = A0[2][k] + (B0[2][k] - A0[2][k]) * w,
          T1 = A0[3][k];
        pos[j * 3 + i] = A0[0][k] + (B0[0][k] - A0[0][k]) * w + N1 * y + B1 * z;
        nor[j * 3 + i] = T1 * nx + N1 * ny + B1 * nz;
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}

// Spawns are dense and reset to index zero every paint. Grow a single
// pending range instead of issuing an update for each particle.
function dirtyInstances(mesh) {
  const a = mesh.instanceMatrix,
    ranges = a.updateRanges;
  if (mesh.count === 1 || !ranges.length) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, mesh.count * 16);
    a.needsUpdate = true;
  } else ranges[0].count = mesh.count * 16;
}
