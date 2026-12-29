import { W, un, grow, FULL, foe, off, ropeAt } from '/docs/ako/performance/baked.6a5cc8ccbde97b9e.js';
// 4타의 무기 형태 변화와 이펙트. n = 4타 시작부터 센 프레임. 어느 프레임으로 바로 가도 같은 그림이 나온다.
// 검 → 핏줄기(0~11) → 왼손 위 혈액구(5~16) → 채찍(16~47) → 다시 검(47~) → 피 털기(57~) → 참는 기운(88~)
// 채찍은 줄을 계산한다. 손이 먼저 가고 꼬리가 펴지며 끌려와 17·26프레임에 적을 훑는다.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { fitTendril, disposeTendril } from '/docs/ako/tendril-forms.0249b5ca83cc4327.js';
import { BloodPresenter, ShapeProvider } from '/docs/ako/blood-formation.26fc7f01521e2b7d.js';
import { bit, smoke, vein, aura, wind } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';

import { path4 } from '/docs/ako/performance/fx-path.952289b00a97d1c0.js';

import { MeleeTrails } from '/docs/ako/melee-trails.4c865cea9ff6d588.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const rnd = (i) => {
    const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return q - Math.floor(q);
  },
  env = (g, a, b, c, d) => ease((g - a) / (b - a)) * (1 - ease((g - c) / (d - c)));
const quat = (d, r = 0) => {
  const q = new T.Quaternion().setFromUnitVectors(X, d.clone().normalize());
  return r ? q.multiply(new T.Quaternion().setFromAxisAngle(X, r)) : q;
};
const NAMES = ['tip', 'grip', 'head', 'hips', 'left', 'right', 'foot'];
export function at(name, n) {
  const x = clamp(n, 0, path4.length - 1),
    i = Math.floor(x),
    a = path4[i],
    b = path4[Math.min(path4.length - 1, i + 1)],
    k = NAMES.indexOf(name) * 3,
    w = x - i;
  return V(
    a[k] + (b[k] - a[k]) * w,
    a[k + 1] + (b[k + 1] - a[k + 1]) * w,
    a[k + 2] + (b[k + 2] - a[k + 2]) * w
  );
}
const vec = (p) => V(...p),
  near = (n, l) => {
    const h = at('hips', n);
    return l.map((p) => V(h.x + p[0], p[1], h.z + p[2]));
  }; // 골반에서 잰 [왼쪽, 바닥에서 높이, 앞]
const spline = (p) => new T.CatmullRomCurve3(p, false, 'centripetal');
// ── 채찍: 모양을 정해 두지 않는다. 손이 끌고 꼬리가 제 무게로 따라오는 줄을 계산한다(whip-sim.js, whip-move.js)
export const FOE = foe; // 적이 서는 자리 [왼쪽, 앞]
const memo = new Map();
export function whip(n) {
  const key = Math.round(n * 16);
  let o = memo.get(key);
  if (o) return o;
  n = key / 16;
  const q = ropeAt(n),
    h = at('grip', n),
    off = V(h.x - q[0][0], h.y - q[0][1], h.z - q[0][2]);
  o = spline(
    q.map((p, i) => {
      const u = i / (q.length - 1),
        v = V(...p).addScaledVector(off, Math.max(0, 1 - u * 2.5));
      v.y = Math.max(0.03, v.y);
      return v;
    })
  );
  o.arcLengthDivisions = 120;
  if (memo.size > 500) memo.clear();
  memo.set(key, o);
  return o;
}
// 올려친 채찍은 거두지 않는다. 위로 넘어가는 꼬리부터 피로 흩어져 손까지 사라진다(28~30.3). 남은 길이의 비율
// 28에 꼬리가 꼭대기에 있고 그 뒤로는 머리 뒤로 넘어간다
export const GONE = [28, 30.3],
  left = (n) => 1 - ease((n - GONE[0]) / (GONE[1] - GONE[0])) ** 0.8;
// 줄이 적의 몸(가슴 높이)에 가장 가까이 닿는 곳
// 맞은 자리에서 사방으로 터지되 채찍이 지나가는 쪽(첫 번째 왼쪽 아래, 두 번째 오른쪽 위)으로 더 쏠린다
const burst = (way) => (f, u) => {
  const a = u * 977,
    h = Math.sin(u * 613),
    q = Math.sqrt(1 - h * h),
    k = 0.07 + 0.2 * rnd(u * 331);
  return V(
    q * Math.cos(a) * k - way * rnd(u * 71),
    h * k * 0.8 + way * rnd(u * 97),
    q * Math.sin(a) * k + 0.05 * rnd(u * 53)
  );
};
// Local points only. The curve belongs to this authored take; a replacement
// or an eviction creates a new key. World transforms and targets stay live.
const CHEST = V(FOE[0], 1.1, FOE[1]),
  contacts = new WeakMap();
function touch(f) {
  const curve = whip(f),
    fixed = f === 17 || f === 26;
  const saved = fixed && contacts.get(curve);
  if (saved && saved.x === CHEST.x && saved.y === CHEST.y && saved.z === CHEST.z)
    return saved.point.clone();
  let best = curve.getPoint(1);
  for (let i = 40; i > 4; i--) {
    const point = curve.getPoint(i / 40);
    if (point.distanceTo(CHEST) < best.distanceTo(CHEST)) best = point;
  }
  if (fixed) contacts.set(curve, { x: CHEST.x, y: CHEST.y, z: CHEST.z, point: best.clone() });
  return best;
}
// ── 검에서 풀려 왼손으로 모이는 핏줄기의 길: 검끝 → 손잡이 → 등 뒤 → 머리 위 → 왼손 위
const OFF = V(...off);
export const orbAt = (n) => at('left', n).add(OFF);
function stream(n) {
  const o = un(n),
    s = clamp(n, 0, 3),
    g = at('grip', s),
    t = at('tip', s),
    mid = at('right', Math.min(n, 6)),
    tail = near(Math.max(n, 4.6), W.tail).reverse();
  const drop = ease((o - 3) / 5),
    a = [
      t.clone().lerp(mid, drop * 0.7),
      t
        .clone()
        .lerp(g, 0.5)
        .lerp(mid, drop * 0.7),
      g.clone().lerp(mid, drop),
    ];
  return spline([...a, ...tail.slice(0, -1), orbAt(n)]);
}

// 채찍이 휩쓴 자국(60차): 검 궤적과 같은 재질을 채찍의 바깥쪽이 지나간 길에 그린다
// [시작, 끝, 사라지는 데 걸리는 프레임, 폭, 남는 길이(프레임), 채찍에서의 자리, 진하기]
const WAKE = [
    [15.0, 18.5, 4.5, 0.37, 2.7, 0.98, 1],
    [15.4, 18.3, 3.2, 0.17, 1.7, 0.64, 0.5],
    [24.3, 27.9, 4.5, 0.37, 2.7, 0.98, 1],
    [24.7, 27.7, 3.2, 0.17, 1.7, 0.64, 0.5],
  ],
  wakes = new Map();
function wakeLine(i) {
  if (!wakes.has(i)) {
    const [a, b, , , , u] = WAKE[i];
    wakes.set(
      i,
      Array.from({ length: Math.round((b - a) * 4) + 1 }, (_, k) => {
        const f = a + k / 4,
          c = whip(f);
        return { f, point: c.getPointAt(u), handle: c.getPointAt(u * 0.35) };
      })
    );
  }
  return wakes.get(i);
}
export async function makeFour(group, fx) {
  const trails = new MeleeTrails(group);
  trails.root.name = 'Extra whip wake';
  function wake(n, forms) {
    const near = {
      view: fx.view,
      assets: fx.assets,
      cameraRight: fx.cameraRight,
      used: new Set(),
      particles: forms,
    };
    WAKE.forEach(([a, b, decay, width, hold, , power], i) => {
      if (n <= a + 0.3 || n >= b + decay) return;
      const full = wakeLine(i),
        fade = clamp((n - b) / decay),
        front = Math.min(n, b),
        tail = Math.max(a, front - hold),
        from = tail + (front - tail) * ease(fade) * 0.93,
        on = (f) => {
          const x = clamp((f - a) * 4, 0, full.length - 1),
            k = Math.min(full.length - 2, Math.floor(x)),
            p = full[k],
            q = full[k + 1];
          return {
            f,
            point: p.point.clone().lerp(q.point, x - k),
            handle: p.handle.clone().lerp(q.handle, x - k),
          };
        };
      const pts = [
        on(from),
        ...full.filter((p) => p.f > from + 0.05 && p.f < front - 0.05),
        on(front),
      ];
      if (pts.length < 2) return;
      pts.full = full;
      let gone = 0;
      for (let k = 1; k < full.length && full[k].f <= from; k++)
        gone += full[k].point.distanceTo(full[k - 1].point);
      trails.ribbon(near, pts, width, (1 - ease(fade)) * power, gone, 22, i + 4);
    });
  }
  const model = {};
  for (const n of ['BloodOrbBomb', 'BloodWhip']) model[n] = fx.instance(n);
  const tail = fx.instance('BloodWhip');
  for (const m of [model.BloodOrbBomb, model.BloodWhip, tail]) {
    m.container.visible = false;
    group.add(m.container);
  }
  // 구가 생기고 사라질 때는 혈검과 같은 효과를 쓴다: 표면이 빛나는 테두리를 남기며 채워지고 삭으며(ShapeProvider), 피 안개와 방울이 모이고 흩어진다(emitter)
  const presenter = new BloodPresenter(group),
    ball = model.BloodOrbBomb,
    skin = new ShapeProvider(ball),
    mistFx = presenter.emitter,
    shell0 = skin.sample(132),
    COME = [0.6, 6],
    GO = [12.5, 17],
    LIFE = 11;
  // 구는 검보다 작아 안개가 한곳에 겹친다. 안개(번호가 3의 배수)는 3분의 1만 쓴다
  const thin = (i) => i % 3 === 0 && i % 9 !== 0;
  function orbMist(n, center, size) {
    const fill = skin.fill.value;
    if (n > COME[0] && n < COME[1] && fill < 1) {
      const u = 1 - fill,
        w = Math.sin(Math.PI * u) ** 0.58;
      for (let i = 0; i < 84; i++)
        if (!thin(i)) mistFx.add(shell0[i].clone().multiplyScalar(size).add(center), i, u, 0.52, w);
    }
    for (let k = 0; k < 4; k++) {
      const birth = GO[0] + ((GO[1] - GO[0]) * k) / 4,
        u = (n - birth) / LIFE;
      if (u <= 0 || u >= 1) continue;
      const c = orbAt(Math.min(14, birth));
      for (let i = k; i < shell0.length; i += 4)
        if (!thin(i))
          mistFx.add(
            shell0[i].clone().multiplyScalar(0.37).add(c),
            i,
            Math.sqrt(u),
            0.62,
            Math.min(1, 1.48 * (1 - u), u * 9)
          );
    }
  }
  const tube = (m, curve, a, b, width, n) => {
    m.container.visible = true;
    m.container.updateMatrixWorld(true);
    const line = Array.from({ length: 41 }, (_, i) =>
      curve.getPointAt(clamp(a + ((b - a) * i) / 40))
    );
    line.width = width;
    fitTendril(m, 'BloodWhip', 0.4, n, line);
  };
  // 채찍·검에서 떨어져 나가 날다가 바닥에 얼룩으로 남는 피. from(born,u): 태어나는 자리
  // Eight authored emitters read the same local paths at every redraw.
  // Keep initial conditions local to this take, never age, hits or targets.
  const birthTables = new Map();
  function throwOff(
    forms,
    n,
    from,
    a,
    b,
    count,
    seed,
    {
      speed = 1,
      up = 0,
      out = null,
      along = null,
      gone = 60,
      drag = 0.085,
      fall = 0.0028,
      size = 1,
      u0 = 0.15,
      u1 = 0.98,
      life = 20,
    } = {}
  ) {
    if (n <= a || n > gone) return;
    let table = birthTables.get(seed);
    if (!table) {
      table = new Float64Array(count * 8);
      for (let i = 0; i < count; i++) table[i * 8] = a + (b - a) * rnd(seed + i * 13);
      birthTables.set(seed, table);
    }
    const left = 1 - ease((n - gone + 14) / 14);
    for (let i = 0; i < count; i++) {
      const s = seed + i * 13,
        j = i * 8,
        born = table[j],
        age = n - born,
        big = i % 3 === 0;
      if (age <= 0) continue;
      if (!table[j + 7]) {
        const u = u0 + (u1 - u0) * Math.pow(rnd(s + 1), 0.8),
          p = from(born, u),
          v = p
            .clone()
            .sub(from(born - 0.5, u))
            .multiplyScalar(2),
          L = v.length();
        v.multiplyScalar(
          Math.min(1, 0.16 / Math.max(L, 0.001)) * (0.2 + 0.45 * rnd(s + 2)) * speed
        );
        v.add(
          V(rnd(s + 3) - 0.5, rnd(s + 4) - 0.5 + up, rnd(s + 5) - 0.5).multiplyScalar(0.03 * speed)
        );
        if (along) v.add(along(born, u).multiplyScalar(0.5 + 0.8 * rnd(s + 8)));
        if (out) v.addScaledVector(p.clone().sub(out(born)).setY(0).normalize(), 0.022 * speed);
        table[j + 1] = p.x;
        table[j + 2] = p.y;
        table[j + 3] = p.z;
        table[j + 4] = v.x;
        table[j + 5] = v.y;
        table[j + 6] = v.z;
        table[j + 7] = (big ? 0.017 : 0.012) * (0.5 + 1.1 * rnd(s + 6) ** 2) * size;
      }
      const vx = table[j + 4],
        vy = table[j + 5],
        vz = table[j + 6],
        r = table[j + 7];
      const k = (1 - Math.exp(-age * drag)) / drag;
      const q = V(
        table[j + 1] + vx * k,
        table[j + 2] + vy * k - fall * age * age,
        table[j + 3] + vz * k
      );
      if (q.y > 0.012) {
        const now = Math.min(1, age / 1.2) * (1 - ease((age - life * 0.6) / (life * 0.7)));
        if (now < 0.03) continue;
        if (big) {
          const d = V(
            vx * Math.exp(-age * drag),
            vy * Math.exp(-age * drag) - 2 * fall * age,
            vz * Math.exp(-age * drag)
          );
          bit(
            group,
            'thrown',
            q,
            quat(d, i),
            Math.min(0.17, 0.028 + d.length() * 1.9) * now,
            r * now,
            r * 0.8 * now
          );
        } else forms.spray.emit(q, 0, 0, 0, r * now, 0.95, 0.85);
      } else if (left > 0.02 && i % 2 === 0) {
        q.y = 0.007;
        bit(
          group,
          'drop',
          q,
          quat(V(vx, 0, vz)),
          r * (1.4 + 1.6 * rnd(s + 7)) * left,
          0.004,
          r * 0.9 * left
        );
      }
    }
  }
  const mist = (p, a, c, seed, w, h, color, t) => {
    if (a > 0.01)
      for (let i = 0; i < c; i++)
        smoke(
          group,
          V(
            p.x + (rnd(seed + i) - 0.5) * w,
            Math.max(0.2, p.y + (rnd(seed + i * 3) - 0.5) * h * 0.6),
            p.z + (rnd(seed + i * 5) - 0.5) * w
          ),
          w * (0.5 + 0.5 * rnd(seed + i * 7)),
          h * (0.6 + 0.5 * rnd(seed + i * 9)),
          color,
          a,
          seed + i * 1.7,
          t
        );
  };
  return {
    dispose() {
      trails.dispose();
      presenter.dispose();
      for (const m of [...Object.values(model), tail]) {
        disposeTendril(m);
        m.dispose();
      }
    },
    hide() {
      mistFx.begin();
      trails.begin();
      for (const m of [model.BloodOrbBomb, model.BloodWhip, tail]) m.container.visible = false;
    },
    paint(n, forms, strands, ended = false) {
      this.hide();
      if (n < 0 || n >= 132) return;
      const hip = at('hips', n),
        o = un(n); // o: 처음 박자의 프레임. 피가 모이는 구간의 박자는 이것으로 적는다
      // 1. 검이 풀려 피가 됨
      if (o < 13) {
        const c = stream(n),
          hi = 0.1 + 0.9 * ease((o - 1) / 5.6),
          lo = Math.min(hi - 0.02, 0.97 * ease((o - 6.2) / 5.6)),
          r = ease(o / 2.6) * (1 - 0.4 * ease((o - 9) / 3));
        if (hi - lo > 0.03 && r > 0.02) {
          tube(
            tail,
            c,
            hi,
            lo,
            (u) =>
              r *
              (0.046 * Math.exp(-7 * u) * ease((o - 5) / 3) +
                0.017 +
                0.012 * Math.sin(Math.PI * u)) *
              (1 - 0.75 * ease((u - 0.7) / 0.3)),
            n
          );
          for (let k = 0; k < 4; k++) {
            const a = lo + (hi - lo) * (0.05 + 0.13 * k),
              b = lo + (hi - lo) * (0.55 + 0.13 * k),
              o = (k - 1.5) * 0.05;
            strands.add(
              (u) => {
                const p = c.getPointAt(clamp(a + (b - a) * u)),
                  w = Math.sin(Math.PI * u);
                return p.add(
                  V(
                    o * w + 0.03 * w * Math.sin(u * 9 + n * 0.5 + k),
                    0.05 * w * Math.sin(u * 7 + k * 2 + n * 0.4),
                    o * w
                  )
                );
              },
              (u) => 0.008 * r * Math.sin(Math.PI * clamp(0.04 + u * 0.93)) ** 0.7,
              k
            );
          }
          for (let i = 0; i < 70; i++) {
            const u = lo + (hi - lo) * rnd(i + 40),
              p = c.getPointAt(clamp(u)),
              k = 0.03 + 0.1 * rnd(i + 90) ** 2;
            p.add(
              V((rnd(i + 1) - 0.5) * k * 2, (rnd(i + 2) - 0.7) * k * 2, (rnd(i + 3) - 0.5) * k * 2)
            );
            forms.spray.emit(p, 0, 0, 0, (0.006 + 0.013 * rnd(i * 7) ** 2) * r, 0.95, 0.8);
          }
        }
      }
      // 2. 왼손 위로 모임(0~11) → 다 모여 임계(11~17) → 터지며 채찍
      if (n < 17.2) {
        const full = FULL,
          ball = orbAt(Math.min(n, 14)),
          R = (n) => 0.37 * (0.32 + 0.68 * grow(n)); // 커지는 곡선은 왼팔을 올리는 곡선과 같다(four.js)
        // 사방에 튄 물줄기가 휘어 들어온다. 멀리 있던 것일수록 늦게 닿는다
        for (let i = 0; i < 15; i++) {
          const s = i * 17 + 77,
            t0 = 0.2 + 4.2 * rnd(s),
            t1 = 5.2 + (9.2 * (i + rnd(s + 1))) / 15,
            k = (o - t0) / (t1 - t0),
            hi = ease(k * 1.35),
            lo = ease((k - 0.38) / 0.62);
          if (hi <= 0.02 || lo >= 0.985) continue;
          const an = i * 2.39996 + 0.6 * rnd(s + 2),
            el = -0.75 + 1.7 * rnd(s + 3),
            D = 1.15 + 0.75 * rnd(s + 4),
            d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
            A = orbAt(6).addScaledVector(d, D);
          if (A.y < 0.05) A.y = 0.05;
          const side = d
              .clone()
              .cross(V(0, 1, 0))
              .normalize()
              .multiplyScalar(D * (0.62 + 0.35 * rnd(s + 6)) * (i % 2 ? 1 : -1)),
            c = new T.CubicBezierCurve3(
              A,
              A.clone().lerp(ball, 0.35).add(side),
              ball
                .clone()
                .addScaledVector(d, 0.3)
                .addScaledVector(side, -0.42)
                .add(V(0, 0.3 * (rnd(s + 7) - 0.3), 0)),
              ball.clone().addScaledVector(d, R(o) * 0.3)
            ),
            w = (0.011 + 0.013 * rnd(s + 5)) * Math.min(1, (hi - lo) * 2.6);
          strands.add(
            (u) => {
              const x = lo + (hi - lo) * u,
                p = c.getPoint(x);
              p.y += 0.035 * Math.sin(x * 11 + s + n * 0.35) * (1 - x);
              return p;
            },
            (u) =>
              w *
              Math.sin(Math.PI * clamp(0.05 + u * 0.92)) ** 0.7 *
              (0.75 + 0.35 * Math.sin(u * 15 + s)),
            i + 20
          );
        }
        // 물방울: 떠 있던 자리에서 소용돌이치며 빨려든다
        for (let i = 0; i < 150; i++) {
          const s = i * 11 + 500,
            t1 = 4 + 10.8 * Math.sqrt((i + rnd(s)) / 150),
            t0 = t1 - 5.5,
            k = clamp((o - t0) / (t1 - t0));
          if (k <= 0 || k >= 1) continue;
          const an = i * 2.39996 + 2.2 * k * k,
            el = -0.9 + 2.1 * rnd(s + 1),
            D = (0.55 + 1.25 * rnd(s + 2)) * (1 - k * k * (1.6 - 0.6 * k)),
            p = ball
              .clone()
              .add(
                V(
                  Math.sin(an) * Math.cos(el),
                  Math.sin(el),
                  Math.cos(an) * Math.cos(el)
                ).multiplyScalar(Math.max(D, R(o) * 0.45))
              );
          if (p.y < 0.03) p.y = 0.03;
          const z = ease(k * 4);
          if (i % 4 === 0) {
            const v = ball.clone().sub(p);
            bit(group, 'thrown', p, quat(v), (0.035 + 0.1 * k * k) * z, 0.013 * z, 0.011 * z);
          } else forms.spray.emit(p, 0, 0, 0, (0.007 + 0.014 * rnd(s + 3) ** 2) * z, 0.95, 0.85);
        }
        // 임계: 크기는 그대로인 채 표면만 떨리고, 터지기 직전 한 번 움츠러든다
        const hot = ease((o - full + 2) / 2) * (1 - ease((n - 14) / 0.5)),
          shake = 1 + (0.012 + 0.022 * hot) * Math.sin(n * 2.6) * ease((o - 6) / 3),
          s = R(Math.min(o, full)) * shake,
          fill =
            ease((n - COME[0]) / (COME[1] - COME[0])) * (1 - ease((n - GO[0]) / (GO[1] - GO[0])));
        skin.fill.value = fill;
        if (fill > 0.001) {
          const m = model.BloodOrbBomb;
          m.container.visible = true;
          m.container.position.copy(ball);
          m.container.scale.setScalar(s);
          m.container.quaternion.setFromAxisAngle(V(0.2, 1, 0.1).normalize(), n * 0.13);
          m.setPhase(0.3, n, {});
          for (let i = 0; i < 30; i++) {
            const a = rnd(i) * 6.283 + n * 0.1,
              h = rnd(i * 3) * 2 - 1,
              q = Math.sqrt(1 - h * h),
              d = V(q * Math.cos(a), h, q * Math.sin(a)),
              u = (n * 0.11 + rnd(i * 7)) % 1,
              z = ball
                .clone()
                .addScaledVector(
                  d,
                  0.5 * s * (1.04 + 0.34 * Math.sin(Math.PI * u) * (0.4 + 0.6 * hot))
                );
            if (rnd(i * 11) > fill) continue;
            if (i % 5 === 0)
              bit(
                group,
                'drop',
                z,
                quat(d),
                (0.03 * s) / 0.37,
                (0.015 * s) / 0.37,
                (0.015 * s) / 0.37
              );
            else forms.spray.emit(z, 0, 0, 0, ((0.006 + 0.01 * rnd(i * 3)) * s) / 0.37, 0.95, 0.8);
          }
        }
        orbMist(n, ball, s);
        mist(ball, 0.3 * hot, 3, 41, 0.8, 0.7, '#7c1622', n * 0.06);
      } else orbMist(n, orbAt(14), 0.37);
      throwOff(
        forms,
        n,
        (f, u) =>
          orbAt(14).add(
            V(Math.sin(u * 40), Math.cos(u * 29), Math.cos(u * 53))
              .normalize()
              .multiplyScalar(0.1 + 0.28 * (f - 13.5))
          ),
        14,
        14.6,
        80,
        2000,
        { speed: 1, gone: 52, life: 16 }
      );
      // 3. 채찍
      if (n >= 14 && n < GONE[1]) {
        const c = whip(n),
          end = left(n),
          born = ease((n - 13.9) / 0.9);
        if (end > 0.14)
          tube(
            model.BloodWhip,
            c,
            0,
            end,
            (u) => {
              const x = u * end;
              return (
                (n < 19
                  ? x < 0.04
                    ? 0.015 + 0.22 * x
                    : 0.028 - 0.012 * x
                  : x < 0.04
                    ? 0.016 + 0.35 * x
                    : 0.03 - 0.01 * x) *
                (0.35 + 0.65 * born) *
                (end < 1 ? clamp((1 - u) / 0.3) ** 0.6 : 1)
              );
            },
            n
          );
        // 뒤처지는 가는 줄기: 조금 전 채찍이 있던 자리
        const f = Math.max(env(n, 14.8, 15.8, 17.6, 19.8) * 0.75, env(n, 24, 24.8, 25.2, 26) * 0.7);
        if (f > 0.02)
          for (let k = 0; k < 7; k++) {
            const back = 0.16 + 0.16 * k,
              m = n - back;
            if (m < 14.2) continue;
            const hold = n < 23 ? Math.min(m, 17.35 - 0.16 * k) : Math.min(m, 28 - 0.16 * k),
              old = whip(Math.max(14.2, hold)),
              a = 0.1 + 0.07 * (k % 4),
              b = 0.62 + 0.09 * ((k * 2) % 4),
              sink = 0.012 * Math.max(0, m - hold) * Math.max(0, m - hold);
            strands.add(
              (u) => {
                const p = old.getPointAt(a + (b - a) * u);
                p.y = Math.max(0.02, p.y - sink * (0.6 + 0.4 * Math.sin(u * 6 + k)));
                return p;
              },
              (u) =>
                0.0085 *
                f *
                (1 - 0.08 * k) *
                Math.sin(Math.PI * clamp(0.03 + u * 0.94)) ** 0.8 *
                (0.8 + 0.3 * Math.sin(u * 23 + k * 2)),
              k + 10
            );
          }
      }
      wake(n, forms);
      const line = (f, u) => whip(clamp(f, 14, 30.5)).getPointAt(u),
        body = (f) => at('hips', f);
      throwOff(forms, n, line, 15.8, 17.6, 230, 3000, { speed: 1, gone: 64, out: body, u0: 0.12 });
      throwOff(forms, n, (f) => touch(17), 16.6, 17.2, 130, 4000, {
        speed: 1.4,
        gone: 64,
        size: 1.3,
        along: burst(-0.09),
      }); // 첫 번째 맞음
      throwOff(forms, n, line, 25.9, 27.2, 90, 5000, {
        speed: 1,
        up: 0.15,
        gone: 70,
        out: body,
        u0: 0.1,
      });
      throwOff(forms, n, (f) => touch(26), 25.6, 26.2, 140, 6000, {
        speed: 1.4,
        gone: 70,
        size: 1.3,
        along: burst(0.1),
      }); // 두 번째 맞음
      // 사라지는 끝에서 채찍이 가던 방향으로 피가 흩어지고, 지나간 자리에 혈검이 사라질 때와 같은 피 안개가 남는다
      throwOff(
        forms,
        n,
        (f, u) => line(f, clamp(left(Math.max(f, GONE[0])) - 0.22 * u)),
        GONE[0],
        GONE[1],
        330,
        7000,
        { speed: 1.5, up: 0.1, gone: 62, u0: 0, u1: 1, size: 1.15, life: 15 }
      );
      if (n > GONE[0])
        for (let i = 0; i < 72; i++) {
          if (thin(i)) continue;
          const u = (i + 0.5) / 72,
            birth = GONE[0] + (GONE[1] - GONE[0]) * (1 - u) * 0.95,
            k = (n - birth) / LIFE;
          if (k <= 0 || k >= 1) continue;
          mistFx.add(line(birth, u), i, Math.sqrt(k), 0.55, Math.min(1, 1.4 * (1 - k), k * 9));
        }
      {
        const to = V(FOE[0] - hip.x, 0, FOE[1] - hip.z).normalize(),
          c = V(hip.x + to.x, 1.0, hip.z + to.z);
        mist(c, 0.42 * env(n, 16.2, 17.6, 19.5, 24), 5, 61, 1.5, 0.8, '#8e1a28', n * 0.05);
        mist(c, 0.42 * env(n, 25.2, 26.6, 30, 36), 5, 77, 1.6, 1.0, '#8e1a28', n * 0.05);
      }
      // 몸이 도는 바람결
      {
        const a = env(n, 5.8, 7.3, 11, 14),
          b = env(n, 15, 16.4, 18.5, 22),
          c = env(n, 23.4, 25, 28, 32),
          q = env(n, 57.8, 59, 60.5, 65),
          l = [];
        if (q > 0.02)
          l.push([1.02, 0.98, -55, 78, 0.035 * q, 0.22], [0.8, 0.72, -35, 95, 0.028 * q, 0.12]);
        if (a > 0.02)
          l.push(
            [0.66, 1.06, 15 - 20 * (1 - a), 115, 0.035 * a, 0.16],
            [0.74, 0.62, 20, 85, 0.028 * a, -0.1]
          );
        if (b > 0.02)
          l.push([0.72, 0.95, -60, 95, 0.045 * b, 0.1], [0.84, 0.55, -40, 110, 0.035 * b, -0.08]);
        if (c > 0.02)
          l.push([0.72, 1.0, 130, -30, 0.045 * c, -0.12], [0.86, 0.6, 120, -10, 0.03 * c, 0.08]);
        if (l.length) wind(group, hip, l);
      }
      if (ended) {
        mistFx.finish();
        return;
      } // 5타로 넘어간 뒤에는 남은 피만 사라진다
      // 4. 다시 검이 맺힘 → 피 털기
      const sword = (f, u) => at('grip', f).lerp(at('tip', f), u);
      // 흩어졌던 피가 내려오는 손으로 다시 모여 검이 된다
      if (n > 42.6 && n < 49.6) {
        const g = at('grip', n),
          t = at('tip', n),
          grow = ease((n - 43) / 4),
          thick = 1 + 0.45 * ease((n - 43.8) / 5),
          out = 1 - ease((n - 48.1) / 1.3);
        if (grow > 0.03)
          tube(
            model.BloodWhip,
            spline([g, g.clone().lerp(t, 0.5), t]),
            0,
            grow,
            (u) =>
              (u < 0.06 ? 0.012 + 0.3 * u : 0.03 - 0.012 * u) *
              thick *
              (1 + 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * ease((n - 44.6) / 3.4)) *
              (0.15 + 0.85 * out) *
              (grow < 1 ? clamp((1 - u) / 0.25) ** 0.6 : 1),
            n
          );
        for (let i = 0; i < 9; i++) {
          const s = i * 17 + 900,
            k = clamp((n - 42.6 - 2.4 * rnd(s)) / 3.2);
          if (k <= 0 || k >= 1) continue;
          const an = i * 2.39996,
            p = sword(n, 0.15 + 0.6 * rnd(s + 1)),
            d = V(Math.sin(an), -0.2 + 1.1 * rnd(s + 2), Math.cos(an)).multiplyScalar(
              0.75 + 0.45 * rnd(s + 3)
            ),
            A = p.clone().add(d),
            B = p
              .clone()
              .addScaledVector(d, 0.45)
              .add(V(-d.z, 0.15, d.x).multiplyScalar(0.45)),
            c = new T.QuadraticBezierCurve3(A, B, p),
            hi = ease(k * 1.3),
            lo = ease((k - 0.3) / 0.7);
          strands.add(
            (u) => c.getPoint(lo + (hi - lo) * u),
            (u) =>
              0.01 * Math.min(1, (hi - lo) * 3) * Math.sin(Math.PI * clamp(0.05 + u * 0.92)) ** 0.7,
            i + 40
          );
        }
        for (let i = 0; i < 60; i++) {
          const s = i * 7 + 950,
            k = clamp((n - 42.4 - 3 * rnd(s)) / 3.4);
          if (k <= 0 || k >= 1) continue;
          const p = sword(n, rnd(s + 1)),
            d = V(rnd(s + 2) - 0.5, rnd(s + 3) - 0.35, rnd(s + 4) - 0.5).normalize();
          p.addScaledVector(d, (0.5 + 0.6 * rnd(s + 5)) * (1 - ease(k)));
          if (i % 3) forms.spray.emit(p, 0, 0, 0, 0.013 * Math.sin(Math.PI * k), 0.95, 0.85);
          else
            bit(group, 'thrown', p, quat(d.negate()), 0.08 * Math.sin(Math.PI * k), 0.011, 0.011);
        }
      }
      if (n > 45.5 && n < 56) {
        const t = n;
        for (let i = 0; i < 34; i++) {
          const s = i * 9 + 300,
            u = rnd(s),
            k = clamp((t - 45.5 - 2.2 * rnd(s + 1)) / 3.6);
          if (k <= 0 || k >= 1) continue;
          const p = sword(Math.max(48.4, t), u),
            d = V(rnd(s + 2) - 0.5, rnd(s + 3) - 0.5, rnd(s + 4) - 0.5).normalize();
          p.addScaledVector(d, 0.42 * (1 - ease(k)));
          bit(group, 'thrown', p, quat(d.negate()), 0.075 * Math.sin(Math.PI * k), 0.01, 0.01);
        }
      }
      throwOff(forms, n, sword, 48.2, 49.6, 40, 8000, { speed: 0.6, gone: 76, u0: 0.05, life: 14 });
      throwOff(forms, n, sword, 57.4, 59.9, 190, 9000, {
        speed: 0.9,
        gone: 112,
        u0: 0.35,
        life: 26,
        drag: 0.075,
        fall: 0.0032,
        along: (f, u) =>
          sword(f, 1)
            .sub(sword(f, 0))
            .normalize()
            .multiplyScalar(0.055 + 0.05 * u),
      }); // 휘두른 끝에서 칼끝이 가리키는 쪽으로 날아가 바닥에 뿌려진다
      // 휘두른 칼끝을 따라 그어지는 핏줄기. 57~60에 그어지고 뒤쪽부터 끊겨 사라진다
      if (n > 57.6 && n < 66) {
        const o = [0.97, 0.86, 0.74],
          hi = clamp((n - 57) / 3);
        o.forEach((u, k) => {
          const c = spline([57, 58, 59, 60].map((f) => sword(f, u))),
            lo = clamp(0.12 * k + 0.95 * ease((n - 59.2 + 0.5 * k) / 6));
          if (hi - lo < 0.03) return;
          strands.add(
            (x) => c.getPoint(lo + (hi - lo) * x).add(V(0, -0.0016 * Math.max(0, n - 60) ** 2, 0)),
            (x) =>
              (0.013 - 0.003 * k) *
              Math.min(1, (hi - lo) * 3) *
              (1 - 0.8 * ease((n - 60) / 6)) *
              Math.sin(Math.PI * clamp(0.04 + x * 0.93)) ** 0.7 *
              (0.8 + 0.3 * Math.sin(x * 19 + k * 2)),
            k + 60
          );
        });
      }
      for (let i = 0; i < 8; i++) {
        const born = 62 + 3.1 * i + rnd(i),
          age = n - born;
        if (age <= 0 || age > 30 || born > 82) continue;
        const p = sword(Math.min(born, 80), 0.45 + 0.55 * rnd(i + 5)),
          y = p.y - 0.00136 * age * age;
        if (y > 0.01) {
          p.y = y;
          bit(group, 'thrown', p, quat(V(0, -1, 0)), 0.03 + 0.0022 * age, 0.008, 0.008);
        } else {
          p.y = 0.006;
          const r = 0.016 * (1 + rnd(i)) * (1 - ease((age - 18) / 12));
          if (r > 0.001) bit(group, 'drop', p, quat(V(1, 0, rnd(i))), r * 1.4, 0.004, r);
        }
      }
      // 5. 참는 기운
      {
        const a = env(n, 86, 97, 108, 122);
        if (a > 0.01) aura(group, hip, a, n * 0.02);
        if (n > 92 && n < 120) {
          const h = at('head', n);
          vein(
            group,
            h.add(V(0.075, 0.125, 0.13)),
            0.085 * env(n, 92, 95, 114, 119) * (1 + 0.1 * Math.sin(n * 0.55))
          );
        }
      }
      mistFx.finish();
    },
  };
}
