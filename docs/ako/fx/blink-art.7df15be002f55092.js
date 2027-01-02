// 블러드 블링크 대기의 이펙트(70차): 뒤로 뛰며 피 안개로 풀리고(5~10), 물러난 자리에 안개가 모여(10~30), 그 속에서 실루엣이 먼저 드러난다(30). 기다리는 동안은 콘티처럼 발밑에 안개가 깔리고 가는 연기가 피어오른다
import { V, clamp, ease, rnd, kit } from '/docs/ako/skilltakes/sk-fx.bb1c3914977bcadb.js';
import { Ghosts } from '/docs/ako/fx/ghosts.70d8324e36b03a25.js';
import { PRE, LEN, since, part } from '/docs/ako/runtime/idle-clock.d24b6aede44ac843.js';
const PI = Math.PI,
  hump = (u) => Math.sin(PI * clamp(u)),
  tw = (t, a, b) => ease((t - a) / (b - a)),
  LEAVE = 7;
export async function makeFx(scene, path, S, a) {
  const Z = S.destination;
  const k = kit(scene, { strands: 2, ribbons: 2, arms: 14, sparks: 160, fog: 420 }),
    { group, fog, sparks, arms } = k,
    meshes = [];
  a.model.traverse((o) => {
    if (o.isSkinnedMesh) meshes.push(o);
  });
  const g = new Ghosts(group, a.model, meshes);
  for (const m of [g.mat, g.depth]) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = 3;
    m.polygonOffsetUnits = 6;
  } // 몸과 겹칠 때 얼룩지지 않게 살짝 뒤에 그린다
  // 실루엣: 기억해 둔 자세(set)나 지금 몸(null)을 핏빛 그림자로 그린다
  function shade(set, melt, alpha, seed) {
    g.hide();
    if (alpha < 0.01 || melt >= 1) return;
    g.mat.depthWrite = alpha > 0.6;
    for (const m of [g.mat, g.depth]) {
      m.uniforms.melt.value = melt;
      m.uniforms.alpha.value = alpha;
      m.uniforms.seed.value = seed;
    }
    g.parts.forEach((o, c) => {
      const i = c >> 1,
        m = meshes[i],
        w = set ? set.world[i] : m.matrixWorld,
        face = set ? set.face[i] : m.morphTargetInfluences;
      o.visible = c % 2 === 1 || alpha > 0.6;
      o.skeleton = set ? set.skeletons[i] : m.skeleton;
      o.matrixWorld.copy(w);
      o.bindMatrixInverse.copy(w).invert();
      face?.forEach((v, z) => {
        o.morphTargetInfluences[z] = v;
      });
    });
  }
  function paint(f, cam, h) {
    k.begin(f, h);
    const t = since(f),
      b = part(f);
    g.hide();
    if (t < 0) {
      k.end();
      return;
    }
    const set = g.sets[b],
      mid = V(0, 0, Z);
    if (t >= LEAVE - 1 && t < 20)
      shade(
        t < LEAVE ? null : set,
        clamp((t - LEAVE - 0.5) / 6.5) * 0.98,
        ease((t - LEAVE + 2) / 2) * 0.95,
        b * 13.7
      );
    // 몸이 풀린 자리마다 피어난 안개가 뒤로 밀려가며 넓어진다
    if (set)
      for (let c = 0; c < 200; c++) {
        const x = (t - LEAVE - 3.2 * rnd(c + 40)) / (20 * (0.6 + 0.4 * rnd(c + 41)));
        if (x <= 0 || x >= 1) continue;
        const o = 1 - (1 - x) ** 2,
          p = set.dots[c].clone(),
          out = p.clone().sub(set.mid).setY(0).normalize(),
          an = rnd(c + 45) * 6.28 + x * 2.2;
        p.addScaledVector(out, (0.08 + 0.36 * rnd(c + 42)) * o).add(
          V(
            Math.cos(an) * 0.12 * o,
            0.34 * o * (rnd(c + 44) - 0.3),
            Math.sin(an) * 0.12 * o + (Z - set.mid.z) * 0.75 * o
          )
        );
        const s = (0.14 + 0.18 * rnd(c + 46)) * (0.6 + 1.6 * o);
        p.y = Math.max(s * 0.32, p.y);
        fog.add(p, s, 0.42 * ease(x * 5) * (1 - ease((x - 0.15) / 0.85)), rnd(c + 47), x * 1.6);
      }
    // 뛰어 물러난 길에 남는 안개
    for (let c = 0; c < 54; c++) {
      const q = c * 31 + b * 700 + 9,
        born = 1.6 + 6.5 * rnd(q),
        x = (t - born) / (15 + 9 * rnd(q + 1));
      if (x <= 0 || x >= 1) continue;
      const z = path.at(b * LEN + PRE + born, 'Hips').z,
        o = 1 - (1 - x) ** 2,
        s = (0.14 + 0.16 * rnd(q + 2)) * (0.6 + 1.3 * o);
      fog.add(
        V(
          (rnd(q + 3) - 0.5) * (0.34 + 0.5 * o),
          Math.max(s * 0.32, 0.1 + 1.05 * rnd(q + 4) ** 1.3 - 0.1 * o),
          z + 0.2 - 0.45 * o * rnd(q + 5)
        ),
        s,
        0.3 * ease(x * 5) * (1 - ease((x - 0.1) / 0.9)),
        rnd(q + 6),
        x * 1.4
      );
    }
    // 물러난 자리에 모이는 안개: 바닥에서 돌며 차올라 몸을 감추고, 실루엣이 드러나면 발밑으로 가라앉는다
    const fill = tw(t, 7, 24),
      open = tw(t, 29, 43);
    if (fill > 0)
      for (let c = 0; c < 130; c++) {
        const q = c * 17 + b * 500 + 300,
          low = c % 5 < 2,
          up = rnd(q + 1),
          on = fill * (low ? 1 : 1 - open * 0.96) * ease((fill * 1.5 - up * 0.5) * 1.4);
        if (on < 0.02) continue;
        const an = 2 * PI * rnd(q + 2) + t * (0.02 + 0.022 * rnd(q + 3)) + 0.8 * (1 - fill),
          r =
            (low ? 0.18 + 0.46 * Math.sqrt(rnd(q + 4)) : 0.05 + 0.3 * rnd(q + 4)) *
            (1.5 - 0.5 * fill) *
            (low ? 1 : 1 + 0.9 * open),
          y = low
            ? -0.02 + 0.1 * up
            : 0.08 + 1.62 * up + 0.1 * Math.sin(t * 0.06 + q) + 0.22 * open,
          s = low ? 0.46 + 0.3 * rnd(q + 5) : 0.26 + 0.22 * rnd(q + 5);
        fog.add(
          mid.clone().add(V(Math.cos(an) * r, Math.max(low ? 0.03 : s * 0.2, y), Math.sin(an) * r)),
          s,
          (low ? 0.22 - 0.08 * open : 0.44) * on,
          rnd(q + 6),
          t * 0.022 + rnd(q + 7)
        );
      }
    // 실루엣: 안개 속에서 짙어져 30프레임에 또렷하고, 몸의 색이 돌아오면 사라진다
    if (t >= 20 && t < 40)
      shade(null, 0.8 * (1 - tw(t, 20, 29.5)), tw(t, 20, 29) * (1 - tw(t, 34, 39)), 40 + b);
    // 콘티의 가는 연기: 발밑에서 돌아 올라 허리께에서 풀린다
    const smoke = tw(t, 24, 36);
    if (smoke > 0)
      for (let j = 0; j < 6; j++) {
        const q = j * 13 + b * 90,
          life = 70 + 20 * rnd(q),
          age = ((t + rnd(q + 1) * life) % life) / life,
          sd = j % 2 ? 1 : -1,
          a0 = j * 1.05 + rnd(q + 2),
          y0 = 0.04 + (0.75 * (j % 3)) / 3;
        arms.add(
          (u) => {
            const an = a0 + sd * (u * 1.45 + age * 1.1),
              r = 0.3 + 0.12 * Math.sin(u * 5 + j + age * 4) + 0.1 * u;
            return mid
              .clone()
              .add(
                V(
                  Math.cos(an) * r,
                  y0 + 0.18 * age + 0.62 * u + 0.05 * Math.sin(u * 9 + j),
                  Math.sin(an) * r
                )
              );
          },
          (u) => 0.075 + 0.055 * u,
          (u) => 0.15 * smoke * hump(age) * hump(u) ** 0.8,
          0,
          1,
          1.0,
          q + 3
        );
      }
    // 떠오르는 작은 빛
    const glow = tw(t, 10, 26);
    if (glow > 0)
      for (let j = 0; j < 26; j++) {
        const q = j * 19 + b * 60 + 800,
          life = 44 + 26 * rnd(q),
          x = ((t + rnd(q + 1) * life) % life) / life,
          an = 2 * PI * rnd(q + 2) + x * 1.4,
          r = 0.2 + 0.42 * rnd(q + 3);
        sparks.add(
          mid
            .clone()
            .add(V(Math.cos(an) * r, 0.03 + (0.25 + 0.75 * rnd(q + 4) ** 2) * x, Math.sin(an) * r)),
          [2.4, 0.16, 0.18],
          0.01 + 0.014 * rnd(q + 5) ** 2,
          0.8 * glow * hump(x)
        );
      }
    k.end();
  }
  return {
    group,
    paint,
    clear: () => {
      k.clear();
      g.hide();
    },
    stash: g,
    release() {
      for (const set of Object.values(g.sets)) for (const s of set.skeletons) s.dispose();
      for (const part of g.parts) part.removeFromParent();
      g.mat.dispose();
      g.depth.dispose();
      g.fog.dispose();
      k.forms.dispose();
      k.fog.dispose();
    },
    light: (f) => {
      const t = since(f),
        w = t < 0 ? 0 : tw(t, 2, 14);
      return {
        bloom: 0.2,
        dim: 0.1 * w,
        glow: [0.16 * w * (1 - 0.45 * tw(t, 30, 46)), 0.006 * w, 0.008 * w],
        at: V(0, 0.35, Z),
      };
    },
  };
}
