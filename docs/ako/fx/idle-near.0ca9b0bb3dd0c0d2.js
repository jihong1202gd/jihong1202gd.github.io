// 근거리 특수 대기의 이펙트(69차): 손 곁에 떠서 맴도는 피. 공격하기 전에 힘이 맺혀 기다리는 느낌이다. 떨어지거나 튀지 않는다
// 기본 대기에는 천천히 돌고, 색적에는 안으로 조여들며 빨라지고, 안도에는 느슨하게 풀려 떠 있다
import { T, V, UP, clamp, ease, rnd, kit } from '/docs/ako/skilltakes/sk-fx.b1e77752499afbf6.js';
const S = 60,
  U = 180,
  END = 300;
const PI = Math.PI,
  tw = (f, a, b) => ease((f - a) / (b - a)),
  wrap = (f) => ((f % END) + END) % END;
const tight = (f) => tw(f, S + 6, S + 24) * (1 - tw(f, U + 2, U + 30)),
  loose = (f) => tw(f, U + 8, U + 34) * (1 - tw(f, U + 72, U + 98));
// 도는 빠르기가 바뀌어도 한 바퀴(300프레임) 뒤에는 제자리에 온다
const turned = [0];
for (let f = 0; f < END; f++)
  turned.push(turned[f] + 1 + 0.45 * tight(f + 0.5) - 0.2 * loose(f + 0.5));
const spin = (f) => {
  const x = wrap(f),
    i = Math.min(END - 1, Math.floor(x));
  return (
    (Math.floor(f / END) + (turned[i] + (turned[i + 1] - turned[i]) * (x - i)) / turned[END]) *
    2 *
    PI
  );
};
export async function makeFx(scene, path) {
  const k = kit(scene, { strands: 12, rings: 44, ribbons: 2, arms: 2, sparks: 120, fog: 60 }),
    { group, strands, fog, sparks, spray } = k;
  // 맴도는 가운데는 왼손이다. 손이 어디로 가든 함께 따라간다. 손목 뼈에서 아래팔이 뻗은 쪽으로 조금 나가면 손바닥 가운데다
  const C = (f) => {
    const x = wrap(f),
      h = path.at(x, 'LeftHand'),
      e = path.at(x, 'LeftForeArm');
    return h.clone().addScaledVector(h.clone().sub(e).normalize(), 0.055);
  };
  // 알갱이마다 제 높이와 반지름을 갖고 손 둘레를 한쪽으로 천천히 돈다. 한 바퀴에 5초쯤이고, 선처럼 줄지어 보이지 않게 자리를 고루 흩는다
  // 손 자리와 도는 각은 프레임마다 한 번만 재서(now) 모든 알갱이가 같이 쓰고, 알갱이의 난수는 처음에 한 번만 뽑는다
  const now = { f: 0, g: 0, l: 0, a: 0, c: V() },
    p0 = V();
  const grain = (s, r0, r1) => {
    const h = (rnd(s + 1) * 2 - 1) * 0.85;
    return {
      h,
      q: Math.sqrt(1 - h * h),
      t: 2 * PI * rnd(s + 2),
      R: r0 + (r1 - r0) * rnd(s + 3) ** 0.7,
      u: rnd(s + 4),
      v: rnd(s + 5),
      w: rnd(s + 7),
      r6: rnd(s + 6),
      r8: rnd(s + 8),
    };
  };
  const orbit = (o) => {
    const { f, g, l, a, c } = now,
      t = a + o.t,
      R = o.R * (1 - 0.22 * g + 0.12 * l) * (1 + 0.05 * Math.sin(2 * PI * (f / 100 + o.u))),
      flat = o.q * R,
      z = Math.sin(t) * flat;
    return p0.set(
      c.x + Math.cos(t) * flat,
      c.y + o.h * R * 0.8 + z * 0.28 + 0.012 * Math.sin(2 * PI * (f / 150 + o.v)),
      c.z + z
    );
  };
  const make = (n, s0, step, r0, r1) =>
      Array.from({ length: n }, (_, j) => grain(j * step + s0, r0, r1)),
    puffs = make(22, 400, 17, 0.03, 0.15),
    glints = make(56, 700, 29, 0.05, 0.2);
  const drops = Array.from({ length: 15 }, (_, j) => {
      const s = j * 23 + 90,
        h = (rnd(s + 1) * 2 - 1) * 0.9,
        t = j * 2.39996 + 0.7 * rnd(s + 2),
        q = Math.sqrt(1 - h * h);
      return {
        x: Math.cos(t) * q,
        y: h * 0.85,
        z: Math.sin(t) * q,
        R: 0.085 + 0.1 * rnd(s + 3),
        T: j % 3 ? 150 : 100,
        v: rnd(s + 5),
        r: 0.0085 + 0.0215 * rnd(s + 6) ** 1.8,
      };
    }),
    tint = [2.5, 0, 0.2];
  // [반지름, 앞으로 눕힌 정도, 옆 기울기, 시작, 머리 크기, 꼬리 길이(도는 각)]
  const tails = [
    [0.16, 0.45, 0.4, 0, 0.0215, 2.5],
    [0.135, -0.55, -0.3, 2.2, 0.017, 2.4],
    [0.172, -0.2, 0.55, 4.2, 0.019, 2.2],
    [0.118, 0.6, -0.35, 5.4, 0.014, 2.4],
  ];
  function paint(f, cam, h, orbitFrame = f) {
    const time = 2 - Math.cos((2 * PI * f) / END);
    k.begin(150 - 60 * Math.cos((2 * PI * f) / END), h);
    const g = tight(f),
      l = loose(f),
      beat = 0.5 + 0.5 * Math.sin((2 * PI * f) / 100),
      mid = C(f);
    Object.assign(now, {
      f: orbitFrame,
      g,
      l,
      a: spin(f) + (2 * PI * (orbitFrame - f)) / END,
      c: mid,
    });
    f = orbitFrame;
    // 안개: 손을 감싸는 옅은 덩이가 느리게 돌며 피어 있다
    for (const o of puffs)
      fog.add(
        orbit(o),
        0.18 + 0.13 * o.r6,
        (0.5 + 0.16 * g - 0.06 * l) * (0.75 + 0.25 * Math.sin(2 * PI * (f / 150 + o.w))),
        o.r8,
        time
      );
    // 떠 있는 방울: 손 둘레 제자리에서 돌지 않고 저마다 천천히 오르내린다
    for (const o of drops) {
      const R = o.R * (1 - 0.18 * g + 0.1 * l),
        w = 2 * PI * (f / o.T + o.v);
      spray(
        p0.set(
          mid.x + o.x * R + 0.006 * Math.cos(w),
          mid.y + o.y * R + 0.014 * Math.sin(w),
          mid.z + o.z * R
        ),
        o.r * (1 + 0.06 * Math.sin(w + 1))
      );
    }
    // 도는 물방울: 머리는 둥글고 꼬리가 길게 이어져 가늘어진다. 아래팔을 축으로 감싸 돌아 팔을 뚫지 않는다
    const wrist = path.at(wrap(f), 'LeftHand'),
      turn = new T.Quaternion().setFromUnitVectors(
        UP,
        path.at(wrap(f), 'LeftForeArm').sub(wrist).normalize()
      );
    for (const [j, [r, P, Z, p, size, len]] of tails.entries()) {
      const R = r * (1 - 0.2 * g - 0.24 * l),
        L = len * R,
        A = now.a + p,
        at = (d) => {
          const t = A - d / R,
            x = Math.cos(t) * R,
            q = Math.sin(t) * R,
            y = q * Math.sin(P);
          return V(
            x * Math.cos(Z) - y * Math.sin(Z),
            x * Math.sin(Z) + y * Math.cos(Z) + 0.01 * Math.sin((2 * PI * f) / 150 + j * 2 + d * 9),
            q * Math.cos(P)
          )
            .applyQuaternion(turn)
            .add(mid);
        };
      strands.add(
        (u) => at(L * (1 - u) ** 2.2),
        (u) => {
          const d = L * (1 - u) ** 2.2,
            e = size * 1.15;
          return d < e
            ? size * Math.sqrt(Math.max(0, 1 - (1 - d / e) ** 2))
            : size *
                (0.5 * (1 - (d - e) / (L - e)) ** 1.3 +
                  0.5 * Math.exp(-(((d - e) / (size * 2.0)) ** 2))) *
                (1 + 0.16 * Math.sin(d * 70 - (2 * PI * f) / 60 + j * 2) * clamp((d - e) / 0.05));
        },
        j
      );
    }
    // 빛나는 알갱이: 저마다 숨 쉬듯 밝아졌다 어두워진다
    glints.forEach((o, j) => {
      tint[1] = 0.13 + 0.17 * o.r8 ** 2;
      sparks.add(
        orbit(o),
        tint,
        0.014 + 0.022 * o.r6 ** 2,
        (0.65 + 0.35 * Math.sin(2 * PI * (f / (j % 2 ? 100 : 75) + o.w))) * (0.75 + 0.35 * g)
      );
    });
    sparks.add(mid, [1.7, 0.1, 0.09], 0.34 - 0.06 * g, 0.07 + 0.06 * g + 0.03 * beat);
    k.end();
  }
  return {
    group,
    paint,
    release() {
      k.forms.dispose();
      k.fog.dispose();
    },
    clear: () => k.clear(),
    light: (f) => ({
      bloom: 0.2,
      dim: 0.08 * tight(f),
      glow: [0.1 * tight(f), 0.005 * tight(f), 0.006 * tight(f)],
      at: C(f),
    }),
  };
}
