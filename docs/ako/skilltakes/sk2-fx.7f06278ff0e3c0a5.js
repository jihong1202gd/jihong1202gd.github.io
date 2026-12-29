// 변주 스킬 이펙트(67차): 양산과 붉은 조각과 함께 나타남 → 25 밟는 순간 핏물이 왕관처럼 튐 → 양산이 핏방울로 풀림 → 도는 몸을 따라 핏방울 → 착지
import {
  T,
  A,
  V,
  X,
  UP,
  R,
  clamp,
  ease,
  rnd,
  along,
  kit,
  bit,
  petal,
} from '/docs/ako/skilltakes/sk-fx.ac99423d65723f81.js';
import { HIT, JUMP, LAND, TOP, foe, caneOn } from '/docs/ako/skilltakes/sk2.f4523953cf94c365.js';
export async function makeFx(scene, path, S, a) {
  const k = kit(scene, { strands: 140, ribbons: 30, sparks: 260, fog: 300, rings: 34 }),
    { group, strands, ribbons, sparks, fog, spray } = k;
  await k.load('AkoParasol', 1);
  const cane = k.pool.AkoParasol[0];
  cane.container.updateMatrixWorld(true);
  let thin = 1;
  const sock = [...cane.sockets.entries()],
    find = (n) => sock.find(([q]) => q.includes(n))[1].getWorldPosition(V()),
    grip = find('grip'),
    axis = find('axis').sub(grip).normalize(),
    SIZE = 1.04;
  cane.container.traverse((o) => {
    if (o.isMesh)
      for (const m of [].concat(o.material)) {
        m.envMapIntensity = 0.5;
        if (m.color) m.color.multiplyScalar(0.62);
      }
  });
  const wp = (n) => a.bones[n].getWorldPosition(V());
  // 양산은 오른손에 쥔 채로 손을 따라 움직인다: 엄지 쪽(검지에서 새끼 쪽의 반대)이 자루 방향
  const seat = () => {
    const h = wp('RightHand'),
      m = wp('RightHandMiddle1'),
      d = wp('RightHandIndex1').sub(wp('RightHandPinky1')).normalize(),
      q = new T.Quaternion().setFromUnitVectors(axis, d),
      p = h.clone().lerp(m, 0.82),
      n = wp('RightHandMiddle2').sub(m);
    p.addScaledVector(n, 0.55);
    return { p: p.sub(grip.clone().multiplyScalar(SIZE).applyQuaternion(q)), q, d };
  };
  const O = V(0, TOP + 0.02, foe[1] + 0.03),
    GONE = [41, 47];
  let left = null;
  function light(f) {
    const t = f - HIT,
      b = t < 0 ? 0 : Math.exp(-t / 2.4),
      c = t < 0 ? 0 : Math.exp(-t / 9);
    return {
      glow: [1.1 * b, 0.07 * b, 0.08 * b],
      at: O.clone().add(V(0, 0.15, 0)),
      dim: 0.2 * b,
      bloom: 0.2 + 0.1 * b,
      flash: [0.004 * b, 0, 0],
      split: 0.003 * b,
      zoom: 0.012 * b,
      center: O,
      shake: t < 0 ? [0, 0] : [0.028 * b * Math.sin(f * 2.7), 0.04 * b * Math.sin(f * 3.3 + 1)],
    };
  }
  function paint(f, cam, h) {
    k.begin(f, h);
    thin = 1;
    const t = f - HIT,
      hips = path.at(f, 'Hips');
    // 양산
    if (f < GONE[1]) {
      const s = seat(),
        on = f < GONE[0] ? caneOn(f) : 1 - ease((f - GONE[0]) / (GONE[1] - GONE[0]));
      thin = on;
      if (on > 0.004) {
        cane.container.visible = true;
        cane.container.position.copy(s.p);
        cane.container.quaternion.copy(s.q);
        cane.container.scale.setScalar(SIZE);
      }
      if (f >= GONE[0] - 0.01) {
      }
    }
    // 양산이 풀린 핏방울: 천이 있던 자리에서 흩어져 떨어진다
    if (f > GONE[0] && f < GONE[1] + 16) {
      const c = path.at(GONE[0], 'RightHand').add(V(0.33, 0.5, -0.46)),
        d = V(0.5, 0.62, -0.6).normalize(),
        s1 = d.clone().cross(UP).normalize(),
        s2 = d.clone().cross(s1);
      for (let i = 0; i < 110; i++) {
        const s = i * 13 + 40,
          b = GONE[0] + 6 * rnd(s),
          x = f - b,
          L = 11 + 7 * rnd(s + 1);
        if (x <= 0 || x >= L) continue;
        const an = i * 2.39996,
          r = 0.42 * Math.sqrt(rnd(s + 2)),
          p = c
            .clone()
            .addScaledVector(d, 0.16 * (1 - (r / 0.42) ** 2))
            .addScaledVector(s1, Math.cos(an) * (r + 0.006 * x))
            .addScaledVector(s2, Math.sin(an) * (r + 0.006 * x));
        p.y -= 0.0014 * x * x;
        p.z -= 0.004 * x;
        const w =
          (0.006 + 0.012 * rnd(s + 3) ** 2) * (1 - ease((x - L * 0.4) / (L * 0.6))) * ease(x / 1.5);
        if (i % 4 === 0)
          bit(
            group,
            'drop',
            p,
            along(V(rnd(s) - 0.5, -1, rnd(s + 5) - 0.5)),
            w * 2.8,
            w * 1.7,
            w * 1.7
          );
        else spray(p, w);
      }
    }
    // 나타남과 내려옴: 몸 둘레를 도는 붉은 조각과 가는 빛줄(콘티 1·2컷)
    if (f < 30) {
      const g = 1 - ease((f - 23) / 6);
      for (let i = 0; i < 46; i++) {
        const s = i * 17 + 5,
          b = 5 + 9 * rnd(s),
          x = f - b,
          L = 12 + 10 * rnd(s + 1);
        if (x < 0 || x > L) continue;
        const an = i * 2.39996 + x * 0.05,
          r = 0.42 + 0.45 * rnd(s + 2),
          p = hips
            .clone()
            .add(V(Math.sin(an) * r, -0.95 + 1.9 * rnd(s + 3) + 0.012 * x, Math.cos(an) * r)),
          w = (0.01 + 0.016 * rnd(s + 4)) * Math.sin(Math.PI * clamp(x / L)) * g;
        if (w < 0.001) continue;
        petal(group, p, s, w * 2.4, x * 0.1);
        if (i % 3 === 0)
          sparks.add(p, [2.2, 0.16, 0.14], 0.05, 0.5 * g * Math.sin(Math.PI * clamp(x / L)));
      }

      if (f > 12)
        for (let j = 0; j < 4; j++) {
          const on = ease((f - 13 - j) / 5) * g,
            a0 = j * 1.7 + f * 0.16,
            y = [-0.42, 0.02, -0.7, 0.3][j],
            r = [0.62, 0.74, 0.46, 0.56][j];
          ribbons.add(
            (u) => {
              const an = a0 + u * 4.4;
              return hips
                .clone()
                .add(
                  V(
                    Math.sin(an) * r * (1 - 0.12 * u),
                    y + 0.34 * (u - 0.5) + 0.05 * Math.sin(an * 2 + j),
                    Math.cos(an) * r
                  )
                );
            },
            (u) => 0.006 * Math.sin(Math.PI * u) + 0.001,
            [1.5, 0.07, 0.08],
            (u) => 0.62 * on * Math.sin(Math.PI * u)
          );
        }
    }
    // 밟는 순간: 구두 밑에서 핏물이 양옆으로 크게 솟는다
    if (t >= 0 && t < 30) {
      k.throwBlood(
        O,
        t + 1.6,
        100,
        15,
        (j, s) => {
          const side = j % 2 ? 1 : -1,
            an = (side * (66 + 40 * (rnd(s + 7) - 0.5)) + (rnd(s + 8) - 0.5) * 50) * R,
            h = 0.055 + 0.1 * rnd(s + 9),
            v = 0.105 + 0.075 * rnd(s + 6);
          return V(Math.sin(an) * v, h, Math.cos(an) * v);
        },
        { life: 24, wide: 0.03, tail: 7, g: 0.0082, bead: 2.2 }
      );
      k.throwBlood(
        O,
        t + 0.6,
        900,
        40,
        (j, s) => {
          const an = j * 2.39996,
            h = -0.01 + 0.115 * rnd(s + 9);
          return V(
            Math.sin(an) * (0.08 + 0.13 * rnd(s + 6)),
            h,
            Math.cos(an) * (0.08 + 0.13 * rnd(s + 6))
          );
        },
        { life: 17, wide: 0.011, tail: 3.4, g: 0.0062 }
      );
      const q = t / 7;
      if (q < 1)
        for (let h = 0; h < 3; h++)
          for (const [r0, w0] of [
            [1.0, 0.016],
            [0.62, 0.01],
          ])
            strands.add(
              (u) => {
                const an = ((h + u * 1.02) / 3) * 6.283,
                  r = r0 * (0.16 + 0.84 * (1 - Math.exp(-2.6 * q)));
                return O.clone().add(
                  V(Math.sin(an) * r, 0.02 + 0.05 * Math.sin(an * 5 + h), Math.cos(an) * r)
                );
              },
              (u) => w0 * (1 - q) ** 1.4 * (0.7 + 0.5 * Math.sin((h + u) * 9)),
              h
            );
      k.star(
        O.clone().add(cam.getWorldPosition(V()).sub(O).normalize().multiplyScalar(0.45)),
        t,
        0.3,
        cam,
        0.12,
        9,
        2
      );
      sparks.add(O, [2.6, 0.4, 0.3], 0.55, 0.35 * Math.exp(-t / 2));
      for (let j = 0; j < 110; j++) {
        const s = j * 19 + 3000,
          b = (t - 1.5 * rnd(s)) / (15 + 9 * rnd(s + 1));
        if (b <= 0 || b >= 1) continue;
        const o = 1 - (1 - b) ** 2,
          an = rnd(s + 2) * 6.283,
          r = (0.1 + 0.95 * rnd(s + 3)) * o;
        fog.add(
          O.clone().add(V(Math.sin(an) * r, 0.03 + (0.3 * rnd(s + 4) - 0.1) * o, Math.cos(an) * r)),
          (0.13 + 0.18 * rnd(s + 5)) * (0.7 + 1.6 * o),
          0.24 * ease(b * 6) * (1 - ease(b)),
          rnd(s + 6),
          b * 1.5
        );
      }
    }
    // 도는 몸을 따라 흩어지는 핏방울, 착지의 옅은 안개
    if (f > JUMP && f < LAND + 16)
      for (let i = 0; i < 64; i++) {
        const s = i * 11 + 5000,
          b = JUMP + 0.5 + (14 * i) / 64,
          x = f - b,
          L = 9 + 6 * rnd(s);
        if (x <= 0 || x >= L) continue;
        const from = path.at(b, i % 2 ? 'LeftToeBase' : 'RightToeBase'),
          v = from
            .clone()
            .sub(path.at(b - 1, i % 2 ? 'LeftToeBase' : 'RightToeBase'))
            .multiplyScalar(0.3),
          e = (1 - Math.exp(-0.12 * x)) / 0.12,
          p = from
            .addScaledVector(v, e)
            .add(V((rnd(s + 1) - 0.5) * 0.12, -0.002 * x * x, (rnd(s + 2) - 0.5) * 0.12)),
          w = (0.005 + 0.01 * rnd(s + 3) ** 2) * (1 - ease((x - L * 0.4) / (L * 0.6)));
        if (p.y < 0.01) continue;
        if (i % 4 === 0) bit(group, 'drop', p, along(v), w * 3, w * 1.6, w * 1.6);
        else spray(p, w);
      }
    if (f > JUMP + 1 && f < LAND + 4)
      for (const [n, j] of [
        ['LeftToeBase', 0],
        ['RightToeBase', 1],
      ]) {
        const hi = Math.min(f, LAND),
          lo = Math.max(JUMP + 1, f - 4.5);
        if (hi - lo > 0.4)
          ribbons.add(
            (u) => path.at(lo + (hi - lo) * u, n),
            (u) => 0.011 * u + 0.001,
            [1.2, 0.03, 0.04],
            (u) => 0.5 * u * u * (1 - ease((f - LAND + 1) / 4))
          );
      }
    if (f >= LAND && f < LAND + 18)
      for (let j = 0; j < 46; j++) {
        const s = j * 19 + 7000,
          b = (f - LAND) / (11 + 6 * rnd(s)),
          an = j * 2.39996,
          o = 1 - (1 - b) ** 2;
        if (b <= 0 || b >= 1) continue;
        fog.add(
          V(
            Math.sin(an) * (0.12 + 0.5 * o),
            0.05 + 0.07 * rnd(s + 1) * o,
            Math.cos(an) * (0.12 + 0.5 * o)
          ),
          0.13 + 0.2 * o,
          0.2 * ease(b * 6) * (1 - ease(b)),
          rnd(s + 2),
          b
        );
      }
    k.end();
  }
  return {
    group,
    paint,
    clear: k.clear,
    light,
    ghosts: () => (cane.container.visible ? [[cane.container, thin]] : []),
  };
}
