// 원거리 특수 대기의 이펙트(69차): 떠 있는 혈액구 넷과, 치마를 털 때 이는 바람. 털 때마다 혈액구가 밀려났다가 돌아오고 옅은 먼지가 날린다
import { T, V, UP, clamp, ease, rnd, along, kit, bit } from '/docs/ako/skilltakes/sk-fx.ac99423d65723f81.js';
const ORB = [
  [-0.62, 1.62, -0.1],
  [-0.66, 1.1, 0.05],
  [0.66, 1.52, -0.1],
  [0.6, 1.0, 0.05],
];
const END = 240,
  PAT = [82, 91, 100];
const PI = Math.PI,
  hump = (u) => Math.sin(PI * clamp(u)),
  tau = (PI * 2) / END;
export async function makeFx(scene, path) {
  const k = kit(scene, { strands: 60, ribbons: 4, arms: 6, sparks: 260, fog: 40 }),
    { group, strands, sparks } = k;
  await k.load('BloodOrbIdle', 4);
  const wide = k.pool.BloodOrbIdle[0].bounds.getSize(V()).x;
  const push = (f, i) => {
    let a = 0;
    PAT.forEach((h, n) => {
      const t = f - h - 0.6 - i * 0.4;
      if (t > 0) {
        const side = ORB[i][0] > 0 === (n === 2);
        a += (side ? 1 : 0.6) * (1 - Math.exp(-t / 1.6)) * Math.exp(-t / 9) * Math.cos(t * 0.19);
      }
    });
    return a;
  };
  const orbAt = (f, i) => {
    const h = path.at(f, 'Hips'),
      q = ORB[i],
      a = push(f, i),
      s = Math.sign(q[0]);
    return V(
      h.x * 0.5 + q[0] + s * 0.15 * a,
      q[1] + 0.022 * Math.sin(f * tau * 4 + i * 1.7) + 0.05 * a * (i % 2 ? -0.6 : 1),
      q[2] + 0.12 * a
    );
  };
  function paint(f, cam, h) {
    k.begin(f, h);
    ORB.forEach((q, i) => {
      const c = orbAt(f, i),
        a = push(f, i);
      k.model(
        'BloodOrbIdle',
        c,
        new T.Quaternion().setFromEuler(new T.Euler(f * tau, f * tau * 2 + i + a * 1.5, 0)),
        (0.15 * (1 + 0.1 * Math.max(0, a))) / wide,
        ((f + i * 8) % 30) / 30,
        80 - 60 * Math.cos(f * tau)
      );
      sparks.add(c, [1.7, 0.1, 0.1], 0.46, 0.2 + 0.1 * Math.max(0, a));
      // 표면 무늬는 천천히 갔다 돌아오게 해 240프레임 끝과 처음이 이어진다
      // 밀려난 자리에 가는 핏줄이 꼬리로 남는다
      const go = orbAt(f, i).distanceTo(orbAt(f - 3, i)),
        w = clamp((go - 0.012) / 0.05);
      if (w > 0.03)
        for (let j = 0; j < 3; j++)
          strands.add(
            (u) =>
              orbAt(f - 6 * u, i).add(
                V(
                  0.05 * Math.sin(u * 5 + j * 2.1),
                  -0.05 * u + 0.05 * Math.cos(u * 4 + j * 2.1),
                  0.03 * Math.sin(j * 3 + u * 4)
                ).multiplyScalar(0.4 + u)
              ),
            (u) => w * 0.01 * (1 - 0.25 * j) * hump(u * 0.94 + 0.03),
            i * 3 + j
          );
      if (w > 0.1)
        for (let j = 0; j < 4; j++) {
          const s = i * 40 + j * 7,
            x = (f * 0.09 + rnd(s)) % 1,
            p = c
              .clone()
              .add(V((rnd(s + 1) - 0.5) * 0.26, -0.06 - 0.14 * x, (rnd(s + 2) - 0.5) * 0.2));
          bit(
            group,
            'drop',
            p,
            along(UP),
            0.02 * w * (1 - x),
            0.01 * w * (1 - x),
            0.01 * w * (1 - x)
          );
        }
    });
    // 먼지: 손끝이 나가는 쪽으로 옅게 날렸다가 가라앉는다
    PAT.forEach((b, n) => {
      const t = f - b + 0.8;
      if (t < 0 || t > 30) return;
      const L = n === 2,
        o = path.at(b - 0.4, L ? 'LeftHand' : 'RightHand').add(V(0, -0.12, 0.05)),
        sd = L ? 1 : -1;
      for (let j = 0; j < 31; j++) {
        const s = n * 300 + j * 11,
          life = 15 + 13 * rnd(s),
          x = t / life;
        if (x >= 1) continue;
        const far = (0.05 + 0.55 * rnd(s + 1) * rnd(s + 8) ** 0.5) * (1 - Math.exp(-0.24 * t)),
          an = (rnd(s + 2) - 0.35) * 1.7,
          p = o
            .clone()
            .add(
              V(
                sd * Math.cos(an) * far + 0.02 * Math.sin(t * 0.3 + s),
                (rnd(s + 3) + rnd(s + 6) + rnd(s + 7) - 1.35) * 0.17 * (1 - Math.exp(-0.2 * t)) -
                  0.0007 * t * t,
                Math.sin(an) * far + (rnd(s + 4) - 0.3) * 0.16
              )
            );
        if (p.y > 0.02)
          sparks.add(
            p,
            [0.62, 0.6, 0.62],
            0.014 + 0.02 * rnd(s + 5),
            0.6 * hump(0.12 + 0.88 * x) * (1 - x * 0.4)
          );
      }
    });
    k.end();
  }
  return {
    group,
    paint,
    orbs: k.pool.BloodOrbIdle,
    release() {
      k.forms.dispose();
      k.fog.dispose();
    },
    clear: () => k.clear(),
    light: () => ({ bloom: 0.2 }),
  };
}
