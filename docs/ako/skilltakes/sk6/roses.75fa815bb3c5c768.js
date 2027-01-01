import { T, V, X, UP, R, clamp, ease, rnd, along } from '/docs/ako/skilltakes/sk-fx.b1e77752499afbf6.js';
import { ROSE } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { PI, tw, RED, HOT, hump, lerp, bez } from '/docs/ako/skilltakes/sk6/tools.0695cd337377ef54.js';

export const rosesNeeds = {
  reads: [
    'aim', 'arms', 'burst', 'clearOf', 'drop', 'eye', 'eyeP', 'fog', 'group', 'k', 'leaf',
    'path', 'pierce', 'ribbons', 'ring', 'room', 'rose', 'scene', 'sparks', 'spray',
    'strands', 'vines',
  ],
};

// Hit 5: the briar, the small blooms and the great rose.
export function createRoses(brush) {
  // ── 5타의 큰 장미 ── 발밑에 장미 문양이 옅게 그려지고 → 아코를 가운데 두고 진짜 꽃잎으로 된 큰 장미가 피며 → 가시가 솟아 적까지 꿰뚫고 → 꽃잎 회오리가 감아 오른다
  const LAY = [
    [9, 0.7, 0.36, 76, 0.62],
    [12, 1.4, 0.6, 83, 0.68],
    [16, 2.25, 0.84, 88, 0.74],
  ];
  // 겹마다 [장수, 길이, 반너비, 활짝 폈을 때 눕는 각도, 뿌리 반지름]
  // 꽃잎 한 장: 가운데가 오목하고 끝이 바깥으로 말린다. 뿌리는 어둡고 가장자리는 밝다
  const bigG = new T.PlaneGeometry(2, 1, 14, 18);
  {
    const P = bigG.attributes.position,
      C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        l = P.getY(i) + 0.5,
        w =
          Math.min(1, 0.16 + 1.18 * l ** 0.75) *
          Math.sqrt(Math.max(0, 1 - Math.max(0, (l - 0.62) / 0.38) ** 2.6)) *
          (1 + 0.035 * Math.sin(l * 17 + x * 3)),
        tip = l * (1 - 0.07 * Math.exp(-((x / 0.22) ** 2)) * l ** 6);
      P.setXYZ(
        i,
        x * w,
        tip * (1 - 0.1 * x * x * l),
        -0.2 * x * x * w -
        0.15 * l * l +
        0.13 * l ** 7 +
        0.035 * Math.sin(x * 8 + l * 5) * l * Math.abs(x)
      );
      const c =
        0.3 +
        0.55 * l ** 1.3 +
        0.45 * Math.max(0, Math.abs(x) - 0.72) * 2.2 * l -
        0.1 * Math.abs(Math.sin(x * 13)) * l * (1 - l);
      C[i * 3] = c;
      C[i * 3 + 1] = c * c * 0.55;
      C[i * 3 + 2] = c * c * 0.6;
    }
    bigG.setAttribute('color', new T.BufferAttribute(C, 3));
    bigG.computeVertexNormals();
  }
  const bigs = (brush.rose ? LAY : []).flatMap(([n], k) =>
    Array.from({ length: n }, (_, j) => {
      const m = new T.Mesh(
        bigG,
        new T.MeshPhongMaterial({
          color: [0xc01524, 0xa80f1d, 0x920b18][k],
          emissive: 0x210103,
          specular: 0x6a2226,
          shininess: 24,
          side: T.DoubleSide,
          vertexColors: true,
          transparent: true,
        })
      );
      m.visible = false;
      m.frustumCulled = false;
      m.rotation.order = 'YXZ';
      m.userData = { k, j, n };
      brush.group.add(m);
      return m;
    })
  );
  const hideRose = () => {
    for (const m of bigs) m.visible = false;
  };
  function bigRose(f, cam) {
    const t = f - ROSE;
    if (f < 184 || f > 258) return;
    // 바닥 문양: 다섯 장짜리 꽃 두 겹과 원이 한 획씩 옅게 그려진다
    const g = tw(f, 186, 202),
      on = 0.42 * g * (1 - tw(f, ROSE, ROSE + 4)),
      R1 = 2.15;
    if (on > 0.01) {
      for (let k = 0; k < 2; k++)
        brush.ribbons.add(
          (u) => {
            const a = u * g * 2 * PI + (k * PI) / 5,
              r = R1 * (k ? 0.62 : 1) * (0.3 + 0.7 * Math.abs(Math.cos(2.5 * a)) ** 0.7);
            return V(Math.sin(a) * r, 0.035, Math.cos(a) * r);
          },
          () => 0.034,
          RED,
          () => on
        );
      brush.ribbons.add(
        (u) => {
          const a = -u * g * 2 * PI;
          return V(Math.sin(a) * R1 * 1.12, 0.03, Math.cos(a) * R1 * 1.12);
        },
        () => 0.026,
        RED,
        () => on
      );
    }
    // 꽃잎이 바닥에서 말려 들며 모인다
    const suck = tw(f, 190, 197) * (1 - tw(f, ROSE - 1, ROSE + 1));
    if (suck > 0.01)
      for (let j = 0; j < 130; j++) {
        const s = j * 31 + 40400,
          x = (f * (0.045 + 0.03 * rnd(s + 1)) + rnd(s)) % 1,
          r = (3.6 + 0.8 * rnd(s + 2)) * (1 - x) ** 1.1 + 0.45,
          a = j * 2.39996 + x * 4.0,
          p = V(Math.sin(a) * r, 0.06 + (0.3 + 1.3 * rnd(s + 3)) * x * x, Math.cos(a) * r);
        brush.leaf(brush.group, p, s, (0.06 + 0.055 * rnd(s + 4)) * hump(x) ** 0.5 * suck, f * 0.16 + j);
      }
    if (t < 0) return;
    if (t < 5) {
      const w = (1 - t / 5) ** 1.6;
      brush.sparks.add(V(0, 0.8, -0.25), [2.6, 0.4, 0.34], 2.0 * (0.5 + 0.5 * w), 0.16 * w);
    }
    // 꽃: 오므린 봉오리에서 겹겹이 벌어지고, 끝에는 낱장으로 풀려 흩어진다
    for (const m of bigs) {
      const { k, j, n } = m.userData,
        [, L, W, deg, r0] = LAY[k],
        late = ((j * 0.618) % 1) * 3,
        q = clamp((t - k * 0.45 + 0.6) / (4.6 + k * 1.3)),
        e = 1 - (1 - q) ** 3,
        out = tw(t, 13 + k * 1.5 + late, 20 + k * 1.6 + late),
        al = clamp((t - k * 0.5 + 1) / 1.2) * (1 - out);
      if (t > 32 || al < 0.02) continue;
      const a = (j * 2 * PI) / n + k * 0.37 + 0.05 * Math.sin(j * 5) + t * 0.01 * (k % 2 ? -1 : 1),
        th = (46 + (deg - 46) * e + 3 * Math.sin(j * 3.1) * e + 4 * out) * R,
        len = L * (0.5 + 0.5 * e) * (1 + 0.05 * Math.sin(j * 7)),
        wd = W * (0.55 + 0.45 * e);
      m.position.set(Math.sin(a) * r0, 0.03 + 0.045 * (2 - k) - 0.05 * out, Math.cos(a) * r0);
      m.rotation.set(th, a, 0.05 * Math.sin(j * 4 + t * 0.2));
      m.scale.set(wd, len, len);
      const top = m.position.y + Math.cos(th) * len,
        toCam = V(brush.eyeP.x, 0, brush.eyeP.z).normalize(),
        front = ease((Math.sin(a) * toCam.x + Math.cos(a) * toCam.z + 0.25) / 0.7),
        near = ease((Math.sin(a) * toCam.x + Math.cos(a) * toCam.z - 0.72) / 0.2),
        o = al * (1 - 0.95 * front * ease((top - 0.3) / 0.25)) * (1 - 0.78 * near * e);
      if (o < 0.03) continue;
      m.visible = true;
      m.material.opacity = o;
      m.material.depthWrite = o > 0.6;
      m.renderOrder = o > 0.6 ? 0 : 4;
    }
    // 꽃잎 폭발: 사방으로 확 터졌다가 천천히 내려앉는다
    if (t < 46) {
      const ex = 1 - Math.exp(-0.24 * (t + 0.4));
      for (let j = 0; j < 520; j++) {
        const s = j * 23 + 44000,
          an = j * 2.39996,
          el = (2 + 66 * rnd(s) ** 1.15) * R,
          far = 5.4 * (0.18 + 0.85 * rnd(s + 1) ** 0.8),
          r = 1.0 + far * ex,
          p = V(
            Math.sin(an + 0.035 * t) * Math.cos(el) * r,
            0.7 +
            Math.sin(el) * r * 0.8 +
            0.1 * Math.sin(t * 0.25 + s) -
            0.0018 * t * t * (0.6 + 0.8 * rnd(s + 2)),
            Math.cos(an + 0.035 * t) * Math.cos(el) * r
          );
        p.y = Math.max(0.03, p.y);
        const life = 30 + 15 * rnd(s + 3),
          w =
            (0.085 + 0.105 * rnd(s + 4) ** 1.4) *
            Math.min(1, 0.35 + t * 0.25) *
            (1 - ease((t - life * 0.62) / (life * 0.38)));
        if (w < 0.004 || p.distanceTo(brush.eyeP) < 1.8) continue;
        brush.leaf(brush.group, p, s, w, (p.y > 0.04 ? t : 20) * (0.15 + 0.18 * rnd(s + 5)));
      }
    }
    // 바닥에서 바깥으로 솟는 가시: 물결처럼 번져 적에게 닿는다
    for (let j = 0; j < 44; j++) {
      const s = j * 23 + 41000,
        foe = j >= 32,
        i = j - 32,
        a = foe ? (i * 2 * PI) / 12 : j * 2.39996,
        r = foe ? 0.62 : 1.7 + 2.1 * rnd(s),
        o = foe
          ? V(Math.sin(a) * r, 0, 5 + Math.cos(a) * r)
          : V(Math.sin(a) * r, 0, Math.cos(a) * r),
        b = foe ? 1.4 + 0.12 * i : 0.4 + (r - 1.2) * 0.75,
        up = ease((t - b) / 1.8),
        down = tw(t, b + 8, b + 15);
      if (up <= 0 || down >= 1) continue;
      if (!foe && Math.hypot(o.x, o.z - 5) < 0.7) continue;
      const H = foe ? 1.55 + 0.5 * rnd(s + 1) : 0.9 + 1.1 * rnd(s + 1),
        d = foe
          ? V(-Math.sin(a) * 0.42, 1, -Math.cos(a) * 0.42)
          : V(Math.sin(a) * 0.55, 1, Math.cos(a) * 0.55);
      d.normalize();
      const open = foe
        ? 1
        : Math.min(
          brush.room(o.clone().addScaledVector(d, H * 0.5)),
          brush.room(o.clone().addScaledVector(d, H))
        );
      if (open < 0.12) continue;
      brush.strands.add(
        (u) =>
          o
            .clone()
            .addScaledVector(d, H * up * u)
            .add(V(0.05 * Math.sin(u * 6 + j), 0, 0.05 * Math.cos(u * 5 + j))),
        (u) =>
          (foe ? 0.06 : 0.05) *
          open *
          (1 - down) *
          (1 - u) ** 0.8 *
          (1 + 0.35 * Math.sin(u * 26 + j) ** 4) +
          0.001,
        j
      );
      if (t - b < 7 && j % 2 === 0) {
        const x = (t - b) / 7;
        for (let m = 0; m < 3; m++)
          brush.spray(
            o
              .clone()
              .add(
                V(
                  (rnd(s + m) - 0.5) * 0.6 * x,
                  0.15 + 0.9 * hump(x) * rnd(s + m + 4),
                  (rnd(s + m + 8) - 0.5) * 0.6 * x
                )
              ),
            0.018 * (1 - x)
          );
      }
    }
    // 적을 꿰뚫고 뒤로 터지는 꽃잎
    const h = t - 1.6;
    if (h >= 0 && h < 30) {
      const ex = 1 - Math.exp(-0.3 * (h + 0.3));
      for (let j = 0; j < 170; j++) {
        const s = j * 19 + 45000,
          a = j * 2.39996 + h * 0.05,
          q = 0.15 + 0.95 * rnd(s),
          far = 0.4 + 2.9 * rnd(s + 1),
          p = V(
            Math.cos(a) * q * far * 0.62 * ex,
            1.15 + Math.sin(a) * q * far * 0.62 * ex - 0.0022 * h * h,
            5.1 + far * ex * (1 - 0.25 * q)
          );
        if (p.y < 0.03) continue;
        const w = (0.075 + 0.085 * rnd(s + 2)) * (1 - ease((h - 14 - 8 * rnd(s + 3)) / 8));
        if (w > 0.004) brush.leaf(brush.group, p, s, w, h * (0.2 + 0.2 * rnd(s + 4)));
      }
    }
    // 여운: 꽃잎이 회오리로 감아 오른다
    const sw = tw(t, 3, 8) * (1 - tw(t, 26, 40));
    if (sw > 0.01) {
      for (let j = 0; j < 460; j++) {
        const s = j * 17 + 42000,
          L = 22 + 12 * rnd(s),
          x = ((t + rnd(s + 1) * L) % L) / L,
          y = 0.05 + 3.9 * x ** 1.15,
          band = Math.floor(j % 4),
          r = 1.45 + 0.5 * y * (0.65 + 0.45 * rnd(s + 2)) + 0.18 * Math.sin(t * 0.2 + j),
          a = (band * PI) / 2 + (rnd(s + 5) - 0.5) * 1.15 + t * 0.17 + x * 4.2,
          p = V(Math.sin(a) * r, y, Math.cos(a) * r);
        if (p.distanceTo(brush.eyeP) < 1.6) continue;
        brush.leaf(
          brush.group,
          p,
          s,
          (0.07 + 0.08 * rnd(s + 4) ** 1.4) * hump(x) ** 0.5 * sw,
          t * (0.15 + 0.15 * rnd(s + 5)) + j
        );
      }
      for (let j = 0; j < 5; j++) {
        const s = j * 29 + 43000,
          y0 = 0.1 + 2.4 * rnd(s),
          a0 = j * 2.39996 + t * 0.2,
          LL = 1.7 + 1.3 * rnd(s + 1),
          at = (u) => {
            const y = y0 + 1.0 * u,
              r = 1.55 + 0.55 * y,
              a = a0 + u * LL;
            return V(Math.sin(a) * r, y, Math.cos(a) * r);
          };
        brush.arms.add(
          at,
          (u) => 0.2,
          (u) => 0.55 * sw * hump(u * 0.92 + 0.04),
          0,
          1,
          3.2,
          j * 5 + 900
        );
      }
    }
    brush.burst.show(V(0, 0, 0), 3.6, 0.4, 1 - Math.exp(-0.45 * (t + 0.2)), 0.75 * (1 - tw(f, 216, 234)));
  }
  // ── 5타: 장미 ──
  const bush = [
    [0.75, 0.95, 0.7, 2.3],
    [-0.55, 1.0, 0.95, 2.2],
    [2.25, 1.05, 1.05, 2.4],
    [-2.2, 1.0, 0.95, 2.3],
    [3.05, 1.15, 1.25, 2.5],
    [0.15, 1.75, 0.72, 2.7],
    [1.4, 1.55, 1.1, 2.6],
    [-1.35, 1.6, 1.15, 2.6],
    [-0.4, 2.5, 0.8, 2.8],
    [0.55, 2.7, 0.95, 2.7],
    [2.05, 2.05, 1.35, 2.6],
    [-2.0, 2.1, 1.4, 2.6],
    [1.05, 2.6, 1.05, 2.6],
  ];
  const bushAt = (i, u) => {
    const [a, r, h, L] = bush[i],
      b = a + PI * 0.5 * (i % 2 ? 1 : -1) + 0.5 * Math.sin(i * 2.1),
      x0 = Math.sin(a) * r,
      z0 = Math.cos(a) * r,
      x = (u - 0.35) * L;
    return V(
      x0 + Math.sin(b) * x + 0.18 * Math.sin(u * 9 + i * 1.7),
      Math.max(
        0.02,
        h * Math.sin(PI * clamp(u * 1.12)) ** 0.8 * (0.75 + 0.35 * Math.sin(u * 11 + i)) +
        0.1 * Math.sin(u * 17 + i * 2) * hump(u)
      ),
      z0 + Math.cos(b) * x + 0.18 * Math.cos(u * 8 + i * 2.3)
    );
  };
  const blooms = [
    [0, 0.55, 1.7],
    [1, 0.45, 2.0],
    [2, 0.42, 2.0],
    [3, 0.5, 2.0],
    [12, 0.45, 2.4],
    [5, 0.45, 2.3],
    [6, 0.45, 2.2],
    [7, 0.45, 2.2],
    [8, 0.5, 2.5],
    [9, 0.45, 2.5],
  ];
  function roses(f, cam) {
    const t = f - ROSE,
      on = tw(f, 174, 190) * (f < ROSE ? 1 : 1 - ease(t / 3));
    if (f < 173 || f > 262) return;
    if (f < ROSE + 1)
      bush.forEach((_, i) => {
        const b = 174 + i * 0.75,
          g = tw(f, b, b + 13);
        if (g < 0.02) return;
        const tremble = 0.012 * tw(f, 197, 205) * Math.sin(f * 4 + i);
        const m = brush.vines.list[brush.vines.n];
        if (!m) return;
        if (g >= 1 && m.userData.key === i) {
          m.visible = true;
          brush.vines.n++;
        } else {
          brush.vines.add(
            (u) => bushAt(i, u),
            (u) => (0.046 - 0.018 * u) * clamp((g * 1.06 - u) / 0.08) ** 0.8,
            96
          );
          if (g >= 1) m.userData.key = i;
        }
        m.position.set(tremble, tremble, 0);
        brush.scene.topCurve?.('vine', (u) => bushAt(i, u * g).add(V(tremble, tremble, 0)), g);
        const root = bushAt(i, 0);
        if (f < b + 12)
          for (let j = 0; j < 8; j++) {
            const x = (f * 0.09 + rnd(j * 7 + i * 30)) % 1,
              a = j * 0.8;
            brush.spray(
              root.clone().add(V(Math.sin(a) * 0.18 * x, 0.12 * hump(x), Math.cos(a) * 0.18 * x)),
              0.012 * (1 - x)
            );
          }
      });
    if (f < ROSE + 9)
      blooms.forEach(([i, u, size], j) => {
        const open = ease((f - 184 - j * 0.8) / 7);
        if (open <= 0.01) return;
        let p = bushAt(i, u).add(V(0, 0.03, 0)),
          q = new T.Quaternion()
            .setFromAxisAngle(UP, j * 1.9)
            .multiply(new T.Quaternion().setFromAxisAngle(X, 0.35 * Math.sin(j * 2))),
          s = size * open * brush.clearOf(p);
        if (s < 0.05) return;
        if (t > 0) {
          const d = p
            .clone()
            .add(V(0, 0.1, 0))
            .normalize();
          p.addScaledVector(d, 2.2 * (1 - Math.exp(-0.35 * t)));
          p.y += 0.5 * (1 - Math.exp(-0.3 * t));
          s *= (1 - ease(t / 8)) * brush.clearOf(p);
          if (s < 0.05) return;
          q.multiply(new T.Quaternion().setFromAxisAngle(X, t * 0.3));
        }
        brush.k.model('BloodRose', p, q, s, 0, f);
      });
    if (f < ROSE + 4) {
      const a = tw(f, 176, 190) * (1 - tw(f, ROSE, ROSE + 4));
      for (let j = 0; j < 120; j++) {
        const s = j * 19 + 20000,
          an = j * 2.39996 + f * 0.008,
          r = 1.0 + 3.8 * Math.sqrt(rnd(s)),
          y = 0.15 + 2.3 * rnd(s + 1) ** 1.4;
        brush.fog.add(
          V(Math.sin(an) * r, y, Math.cos(an) * r),
          0.55 + 0.6 * rnd(s + 2),
          0.24 * a,
          rnd(s + 3),
          f * 0.025
        );
      }
      for (let i = 0; i < 30; i++) {
        const s = i * 13 + 20900,
          an = i * 2.4,
          x = (f * 0.02 + rnd(s)) % 1,
          r = 0.9 + 2.4 * rnd(s + 1);
        brush.leaf(
          brush.group,
          V(Math.sin(an + x) * r, 1.9 * (1 - x) + 0.05, Math.cos(an + x) * r),
          s,
          0.045 * a * hump(x) ** 0.5,
          f * 0.12
        );
      }
    }
    // 터지기 직전 안으로 빨려 드는 빛
    if (f > 198 && f < ROSE)
      for (let j = 0; j < 22; j++) {
        const s = j * 31 + 21200,
          x = clamp((f - 198 - 2 * rnd(s)) / 6),
          an = j * 2.39996,
          r0 = 2.6 + 1.5 * rnd(s + 1),
          hi = 1 - ease(x),
          lo = Math.min(1, hi + 0.25);
        brush.ribbons.add(
          (u) => {
            const v = hi + (lo - hi) * u,
              r = 0.55 + (r0 - 0.55) * v;
            return V(Math.sin(an + v) * r, 0.5 + 0.9 * rnd(s + 2) * v, Math.cos(an + v) * r);
          },
          (u) => 0.014 * hump(u),
          HOT,
          (u) => 0.8 * hump(x) * hump(u)
        );
      }
    if (t >= 0 && t < 34) {
      const ex = 1 - Math.exp(-0.2 * (t + 0.5)),
        B = V(0, 0.85, 0),
        fade = 1 - ease((t - 12) / 18);
      brush.k.star(brush.eye(cam, brush.aim(0, 1.1, 5), 0.6), t - 1.2, 0.66, cam, 0.1, 12, 3);
      brush.pierce(f, ROSE + 1, brush.aim(0, 1.2, 5.1), V(0, 0.1, 1), 2.3, 21500, 32);
      // 파편: 뾰족한 핏조각과 꽃잎, 덩굴 토막
      for (let j = 0; j < 150; j++) {
        const s = j * 29 + 22000,
          an = j * 2.39996,
          el = (-8 + 62 * rnd(s) ** 1.2) * R,
          far = 6 * (0.3 + 0.75 * rnd(s + 1)),
          d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
          r = 0.6 + far * ex,
          p = B.clone().addScaledVector(d, r);
        p.y -= 0.0022 * t * t;
        if (p.y < 0.03) continue;
        const w = (0.018 + 0.066 * rnd(s + 2) ** 2) * (1 - ease((t - 7 - 9 * rnd(s + 3)) / 9)),
          near = p.distanceTo(brush.eyeP);
        if (w < 0.002 || near < 2.4) continue;
        brush.drop(
          brush.group,
          j % 3 ? 'thrown' : 'drop',
          p,
          along(d),
          w * (j % 3 ? 5.2 : 3.0),
          w * 1.9,
          w * 1.0
        );
      }
      for (let j = 0; j < 330; j++) {
        const s = j * 17 + 23000,
          an = j * 2.39996,
          el = (-6 + 68 * rnd(s)) * R,
          far = 6 * (0.22 + 0.85 * rnd(s + 1)),
          r = 0.6 + far * ex,
          p = B.clone().add(
            V(
              Math.sin(an + 0.02 * t) * Math.cos(el) * r,
              Math.sin(el) * r * 0.85 + 0.1 * Math.sin(t * 0.3 + s) - 0.0016 * t * t,
              Math.cos(an + 0.02 * t) * Math.cos(el) * r
            )
          ),
          life = 20 + 13 * rnd(s + 2),
          w = (0.055 + 0.105 * rnd(s + 3) ** 1.5) * (1 - ease((t - life * 0.6) / (life * 0.4)));
        if (p.y < 0.02 || w < 0.003 || p.distanceTo(brush.eyeP) < 1.4) continue;
        brush.leaf(brush.group, p, s, w, t * (0.2 + 0.2 * rnd(s + 4)));
      }
      if (t < 18)
        for (let j = 0; j < 11; j++) {
          const s = j * 31 + 24000,
            i = j % 10,
            an = Math.atan2(...((c) => [c.x, c.z])(bushAt(i, 0.5))) + 0.4 * (rnd(s) - 0.5),
            el = (8 + 34 * rnd(s + 1)) * R,
            r = 1.0 + 4.2 * ex * (0.5 + 0.6 * rnd(s + 2)),
            p = V(
              Math.sin(an) * Math.cos(el) * r,
              0.4 + Math.sin(el) * r - 0.003 * t * t,
              Math.cos(an) * Math.cos(el) * r
            ),
            L = 0.65 + 0.5 * rnd(s + 3),
            cl = brush.clearOf(p) * brush.room(p),
            ax = V(
              Math.sin(s + t * 0.22),
              Math.cos(s * 2 + t * 0.2),
              Math.sin(s * 3 + t * 0.16)
            ).normalize(),
            bx = ax.clone().cross(UP).normalize(),
            w = 0.075 * (1 - ease((t - 9) / 10)) * cl,
            s0 = 0.1 + 0.07 * j,
            s1 = s0 + 0.1,
            at = (u) => clamp((u - s0) / (s1 - s0));
          if (w > 0.004)
            brush.vines.add(
              (u) => {
                const v = at(u) - 0.5;
                return p
                  .clone()
                  .addScaledVector(ax, v * L)
                  .addScaledVector(bx, 0.22 * L * Math.cos(v * 3));
              },
              (u) => (u <= s0 || u >= s1 ? 0 : w * hump(at(u)) ** 0.55),
              220
            );
        }
      if (t < 11)
        for (let j = 0; j < 46; j++) {
          const s = j * 37 + 25000,
            an = j * 2.39996,
            el = (-4 + 58 * rnd(s)) * R,
            d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
            far = 5.8 * (0.5 + 0.5 * rnd(s + 1)),
            hi = 0.7 + far * (1 - Math.exp(-0.42 * (t + 0.4))),
            lo = 0.7 + far * clamp((t - 0.3) / 10) ** 0.8;
          if (hi - lo < 0.08) continue;
          brush.ribbons.add(
            (u) => B.clone().addScaledVector(d, lo + (hi - lo) * u),
            (u) => (j % 4 ? 0.01 : 0.018) * u ** 0.7 * clamp((1 - u) / 0.3),
            RED,
            () => 0.45 * (1 - t / 11)
          );
          if (j % 2)
            brush.strands.add(
              (u) => B.clone().addScaledVector(d, lo * 0.9 + (hi * 0.92 - lo * 0.9) * u),
              (u) =>
                (0.012 + 0.024 * rnd(s + 2) ** 1.6) *
                (1 - t / 11) *
                Math.min(1, u * 2.5) *
                clamp((1 - u) / 0.05) ** 0.5,
              j
            );
        }
      const rr = 6 * (1 - Math.exp(-0.3 * (t + 0.4))),
        rk = 1 - ease(t / 13);
      if (rk > 0.02) {
        brush.ring(V(0, 0.05, 0), UP, rr, 0.055 * rk, 0.6 * rk, RED);
        for (let j = 0; j < 10; j++)
          brush.arms.add(
            (u) => {
              const an = j * 0.63 + u * 0.95;
              return V(
                Math.sin(an) * rr * 0.96,
                0.2 + 0.14 * Math.sin(an * 5),
                Math.cos(an) * rr * 0.96
              );
            },
            () => 0.3,
            (u) => 1.1 * rk * hump(u),
            0,
            1,
            rr * 0.95,
            j * 2 + 400
          );
      }
      for (let j = 0; j < 230; j++) {
        const s = j * 19 + 26000,
          x = (t - 3 * rnd(s)) / (15 + 12 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996,
          el = 0.85 * rnd(s + 2),
          r = 0.9 + 5.0 * Math.sqrt(rnd(s + 3)) * (1 - (1 - x) ** 2.6),
          face = Math.max(0, Math.cos(an)) * clamp((1.8 - r) / 0.9);
        brush.fog.add(
          V(
            Math.sin(an) * r * Math.cos(el),
            0.25 + Math.sin(el) * r * 0.62 + 0.2 * x,
            Math.cos(an) * r * Math.cos(el)
          ),
          (0.5 + 0.5 * rnd(s + 4)) * (0.7 + 1.0 * x),
          0.4 * ease(x * 7) * (1 - ease(x)) * (1 - face),
          rnd(s + 5),
          x * 1.5
        );
      }
    }
    // 마무리: 손 위의 장미 한 송이, 떠다니는 꽃잎, 돌아오는 핏방울
    const rk = tw(f, 220.5, 225) * (1 - tw(f, 230, 234)),
      hand = brush.path
        .at(f, 'LeftHand')
        .clone()
        .add(V(0.115, 0.03, 0.045));
    if (rk > 0.01) {
      brush.k.model(
        'BloodRose',
        hand,
        new T.Quaternion().setFromEuler(new T.Euler(0.18, f * 0.02, -0.12)),
        0.92 * rk,
        0,
        f
      );
      brush.sparks.add(hand.clone().add(V(0, 0.17, 0)), [2.2, 0.3, 0.3], 0.55, 0.3 * rk);
      for (let i = 0; i < 10; i++) {
        const s = i * 13 + 27500,
          x = (f * 0.05 + rnd(s)) % 1,
          a = i * 0.63 + x * 3;
        brush.sparks.add(
          hand
            .clone()
            .add(
              V(Math.sin(a) * (0.05 + 0.16 * x), 0.06 + 0.42 * x, Math.cos(a) * (0.05 + 0.16 * x))
            ),
          [2.6, 0.6, 0.5],
          0.022,
          0.9 * rk * hump(x)
        );
      }
    }
    if (f > 218 && f < 233)
      for (let j = 0; j < 9; j++) {
        const s = j * 17 + 27700,
          x = (f - 218.5 - j * 0.35) / 6;
        if (x <= 0 || x >= 1) continue;
        const a = j * 2.4,
          at = (v) =>
            hand
              .clone()
              .add(
                V(
                  Math.sin(a + 3 * v) * 0.55 * (1 - v),
                  0.45 * (1 - v) * (0.5 + rnd(s)),
                  Math.cos(a + 3 * v) * 0.55 * (1 - v)
                )
              ),
          hi = ease(x * 1.2),
          lo = ease((x - 0.3) / 0.7);
        if (hi - lo > 0.05)
          brush.strands.add(
            (u) => at(lo + (hi - lo) * u),
            (u) => 0.006 * hump(u * 0.94 + 0.03),
            j
          );
      }
    if (f > 223 && f < 236) {
      const x = (f - 223.5) / 4.5,
        ch = brush.path.at(f, 'mid').add(V(0, -0.16, 0.13));
      if (x > 0 && x < 1) {
        const p = bez(
          hand.clone().add(V(0, 0.15, 0)),
          lerp(hand, ch, 0.5).add(V(0.0, 0.42, 0.22)),
          ch,
          ease(x)
        );
        brush.k.forms.spray.emit(p, 0, 0, 0, 0.026, 1, 0.9);
        brush.sparks.add(p, [2.8, 0.5, 0.45], 0.16, 0.8);
      }
      const b = f - 228;
      if (b >= 0) brush.sparks.add(ch, [2.8, 0.45, 0.4], 0.55 + 0.05 * b, 0.75 * Math.exp(-b / 2.5));
    }
    const dr = tw(f, 214, 222) * (1 - tw(f, 246, 260));
    if (dr > 0.01) {
      for (let i = 0; i < 46; i++) {
        const s = i * 13 + 28000,
          L = 46 + 20 * rnd(s),
          x = ((f + rnd(s + 1) * L) % L) / L,
          an = i * 2.39996 + x * 1.2,
          r = 0.8 + 2.6 * rnd(s + 2);
        brush.leaf(
          brush.group,
          V(Math.sin(an) * r, 2.3 * (1 - x) * (0.35 + 0.65 * rnd(s + 3)) + 0.06, Math.cos(an) * r),
          s,
          (0.036 + 0.04 * rnd(s + 4)) * hump(x) ** 0.5 * dr,
          f * 0.11
        );
      }
      for (let j = 0; j < 50; j++) {
        const s = j * 19 + 28600,
          an = j * 2.39996 + f * 0.01,
          r = 1.0 + 2.4 * Math.sqrt(rnd(s));
        brush.fog.add(
          V(Math.sin(an) * r, 0.15 + 0.9 * rnd(s + 1) ** 2, Math.cos(an) * r),
          0.5 + 0.5 * rnd(s + 2),
          0.12 * dr,
          rnd(s + 3),
          f * 0.02
        );
      }
    }
  }
  return { hideRose, bigRose, roses };
}
