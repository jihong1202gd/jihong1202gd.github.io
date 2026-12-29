import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
import { Stain } from '/docs/ako/fx/stain.64153ae996261fb7.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
// 1~3타에 더한 이펙트(37차). 콘티 21~23쪽에 그려진 것을 프레임에 맞춰 그린다. 어느 프레임으로 바로 가도 같은 그림이 나온다.
// g = 1타 시작부터 센 프레임(1타 0~30, 2타 30부터, 3타 60부터). k = 지금 보는 타격(0·1·2)
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { bit, smoke, clear, vein, aura, release } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { path, from, path5 } from '/docs/ako/performance/fx-path.952289b00a97d1c0.js';
import { makeFour, orbAt } from '/docs/ako/performance/four-fx.1bf401c36fe052e2.js';
import { pattern } from '/docs/ako/fx/spout.e98f368a644a0fb9.js';
const { makeSpouts, wells, SPOUTS } = pattern([
  [55.0, 17, -1.1, 0.3, 1.15, 1.8, -1],
  [57.6, 17, 1.25, 0.35, 1.15, 2.05, 1],
  [59.6, 17, 0.05, 1.05, 1.25, 2.3, -1],
  [62.8, 18, -1.0, 1.6, 1.35, 2.55, 1],
  [65.2, 19, 0.9, 1.65, 1.6, 2.95, -1],
]);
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
const env = (g, a, b, c, d) => ease((g - a) / (b - a)) * (1 - ease((g - c) / (d - c))); // a~b 나타남, c~d 사라짐
let isSolo = false; // 1타를 연기까지 보는 갈래(1000+n)
const NAMES = ['tip', 'grip', 'head', 'foot', 'arm'];
// 그 프레임의 칼끝·손잡이·머리·왼발·오른어깨 자리
const NAMES5 = ['tip', 'grip', 'head', 'hips', 'left', 'right', 'foot'];
export function at(k, g, name) {
  if (k === 4) {
    const x = clamp(g / 180) * 180,
      i = Math.floor(x),
      a = path5[i],
      b = path5[Math.min(180, i + 1)],
      n = NAMES5.indexOf(name) * 3,
      w = x - i;
    return V(
      a[n] + (b[n] - a[n]) * w,
      a[n + 1] + (b[n + 1] - a[n + 1]) * w,
      a[n + 2] + (b[n + 2] - a[n + 2]) * w
    );
  }
  const base =
      k === 0 && isSolo
        ? from[3]
        : k === 2 && g >= 60
          ? from[2] - 60
          : k >= 1 && g >= 30
            ? from[1] - 30
            : from[0],
    end = path.length - 1,
    x = Math.max(0, Math.min(end, base + g)),
    i = Math.floor(x),
    j = Math.min(end, i + 1),
    n = NAMES.indexOf(name) * 3,
    w = x - i,
    a = path[i],
    b = path[j];
  return V(
    a[n] + (b[n] - a[n]) * w,
    a[n + 1] + (b[n + 1] - a[n + 1]) * w,
    a[n + 2] + (b[n + 2] - a[n + 2]) * w
  );
}
const blade = (k, g, u) => at(k, g, 'grip').lerp(at(k, g, 'tip'), u);

// 굽은 핏줄기: 대롱 모양을 프레임마다 다시 짠다

// 바닥 핏자국. mode 0 고인 피, 1 방사형으로 튄 피, 2 둥글게 뿌려진 피

// 화면을 보는 작은 그림(별·흔들림 표시)
class Marks {
  constructor(group) {
    this.group = group;
    this.pool = [];
    this.maps = {};
    const make = (name, draw) => {
      const c =
        typeof OffscreenCanvas === 'function'
          ? new OffscreenCanvas(128, 128)
          : document.createElement('canvas');
      c.width = c.height = 128;
      const x = c.getContext('2d');
      x.translate(64, 64);
      draw(x);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      this.maps[name] = t;
    };
    make('star', (x) => {
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 23 : 54,
          a = (i * Math.PI) / 5 - Math.PI / 2;
        x.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      x.closePath();
      x.lineJoin = 'round';
      x.lineWidth = 9;
      x.strokeStyle = '#a86a00';
      x.stroke();
      x.fillStyle = '#ffd52e';
      x.fill();
      x.beginPath();
      x.moveTo(-9, -22);
      x.lineTo(-20, -4);
      x.lineWidth = 6;
      x.lineCap = 'round';
      x.strokeStyle = '#fff6c4';
      x.stroke();
    });
    make('shake', (x) => {
      x.lineCap = 'round';
      x.strokeStyle = '#f4f2f6';
      for (const [r, w] of [
        [34, 6],
        [54, 5],
      ]) {
        x.lineWidth = w;
        x.beginPath();
        x.ellipse(24, 0, r, r * 1.05, 0, Math.PI * 0.72, Math.PI * 1.28);
        x.stroke();
      }
    });
  }
  begin() {
    for (const m of this.pool) m.visible = false;
    this.n = 0;
  }
  put(name, p, size, alpha, rot = 0) {
    if (alpha < 0.01) return;
    let m = this.pool[this.n++];
    if (!m) {
      m = new T.Sprite(
        new T.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })
      );
      m.renderOrder = 6;
      this.pool.push(m);
      this.group.add(m);
    }
    if (m.material.map !== this.maps[name]) {
      m.material.map = this.maps[name];
      m.material.needsUpdate = true;
    }
    m.visible = true;
    m.position.copy(p);
    m.scale.setScalar(size);
    m.material.opacity = alpha;
    m.material.rotation = rot;
  }
}
// 결정 파편: 양끝이 뾰족한 조각
function crystals(group) {
  const m = new T.InstancedMesh(
    new T.OctahedronGeometry(1, 0),
    new T.ShaderMaterial({
      transparent: true,
      vertexShader:
        'varying vec3 e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec3 e;void main(){vec3 N=normalize(cross(dFdx(e),dFdy(e))),D=normalize(e);if(dot(N,D)<0.)N=-N;float l=dot(N,normalize(vec3(-.4,.75,.5))),f=1.-dot(N,D);vec3 c=mix(vec3(.07,.0006,.004),vec3(.42,.008,.022),smoothstep(-.3,.9,l))+vec3(1.,.42,.46)*smoothstep(.88,.99,l)*.75+vec3(.55,.03,.05)*f*f;gl_FragColor=vec4(c,.93);\n#include <colorspace_fragment>\n}',
    }),
    40
  );
  m.frustumCulled = false;
  m.count = 0;
  m.name = 'Extra crystals';
  group.add(m);
  return m;
}

export async function makeExtra(parent, camera, vanish, fx) {
  const group = new EffectGroup();
  group.name = 'Extra';
  parent.add(group);
  const forms = new ParticleForms(group),
    strands = new Strands(group),
    pool = new Stain(group, 0),
    burst = new Stain(group, 1),
    ring = new Stain(group, 2),
    marks = new Marks(group),
    ice = crystals(group);
  const four = fx.meleePages.some((k) => k >= 24 && k <= 25)
      ? await makeFour(group, fx)
      : { hide() {}, dispose() {} },
    pits = SPOUTS.map(() => new Stain(group, 0)),
    spouts = fx.meleePages.includes(25)
      ? await makeSpouts(group, fx.jets)
      : { begin() {}, dispose() {} };
  const orbit = new T.Mesh(
    new T.TorusGeometry(1, 0.012, 6, 64).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial({
      color: '#e0a81c',
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
  orbit.renderOrder = 5;
  group.add(orbit);
  const quat = (d, roll = 0) => {
    const q = new T.Quaternion().setFromUnitVectors(X, d.clone().normalize());
    return roll ? q.multiply(new T.Quaternion().setFromAxisAngle(X, roll)) : q;
  };
  // 사방에서 검으로 빨려드는 핏줄기 (a~b 프레임)
  function gather(k, g, a, b, n, seed, reach = 1.5) {
    if (g <= a || g >= b + 3) return;
    const near = (u) => blade(k, g, u);
    for (let i = 0; i < n; i++) {
      const s = seed + i * 17,
        t = (g - a - 2.2 * rnd(s)) / (b - a - 2.2),
        hi = ease(t / 0.55),
        lo = ease((t - 0.4) / 0.6);
      if (hi <= 0.02 || lo >= 0.985) continue;
      const an = i * 2.39996 + rnd(s + 1),
        el = -0.25 + 1.15 * rnd(s + 2),
        R = reach * (0.75 + 0.5 * rnd(s + 3)),
        goal = near(0.25 + 0.7 * rnd(s + 4)),
        d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
        S = goal.clone().addScaledVector(d, R);
      if (S.y < 0.12) S.y = 0.12;
      const w = d
          .clone()
          .cross(V(rnd(s + 5) - 0.5, rnd(s + 6) - 0.5, rnd(s + 7) - 0.5))
          .normalize()
          .multiplyScalar(R * (0.3 + 0.26 * rnd(s + 8))),
        c1 = S.clone().lerp(goal, 0.35).add(w),
        c2 = S.clone().lerp(goal, 0.72).addScaledVector(w, -0.75);
      const curve = new T.CubicBezierCurve3(S, c1, c2, goal),
        r = (0.02 + 0.03 * rnd(s + 9) ** 1.5) * Math.min(1, (hi - lo) * 2.4);
      strands.add(
        (u) => curve.getPoint(lo + (hi - lo) * u),
        (u) =>
          r *
          Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + u * 0.94)), 0.7) *
          (0.75 + 0.35 * Math.sin(u * 17 + s)),
        i
      );
      for (let m = 0; m < 5; m++) {
        const u = lo + (hi - lo) * rnd(s + m * 3 + 20),
          p = curve.getPoint(clamp(u));
        forms.spray.emit(
          p,
          (rnd(s + m) - 0.5) * 0.12,
          (rnd(s + m + 9) - 0.5) * 0.12,
          (rnd(s + m + 5) - 0.5) * 0.12,
          0.008 + 0.012 * rnd(m + s),
          0.95,
          0.8
        );
      }
    }
  }
  // 검이 지나가며 날아가는 피: 칼날에서 태어나 휘두른 쪽으로 날다가 떨어지고, 바닥에 닿으면 얼룩으로 남는다
  function fling(
    k,
    g,
    a,
    b,
    n,
    seed,
    { gone = 60, speed = 1, up = 0, beads = 3, pull = null } = {}
  ) {
    if (g <= a) return;
    for (let i = 0; i < n; i++) {
      const s = seed + i * 13,
        born = a + (b - a) * Math.pow(rnd(s), 0.8),
        age = g - born;
      if (age <= 0 || g > gone) continue;
      const u = 0.45 + 0.55 * rnd(s + 1),
        p0 = blade(k, born, u),
        v = blade(k, born, u).sub(blade(k, born - 0.6, u));
      const L = v.length();
      if (L < 0.004) continue;
      v.multiplyScalar(1 / L);
      const sp = speed * Math.min(0.075, 0.018 + L * 0.1) * (0.35 + 0.9 * rnd(s + 2));
      v.addScaledVector(
        V(rnd(s + 3) - 0.5, rnd(s + 4) - 0.45 + up, rnd(s + 5) - 0.5),
        0.75
      ).multiplyScalar(sp);
      for (let m = 0; m <= beads; m++) {
        const j = m ? 0.55 + 0.8 * rnd(s + m * 7) : 1,
          D = 0.075,
          q = V(
            p0.x + (v.x * j * (1 - Math.exp(-age * D))) / D + (m ? (rnd(s + m) - 0.5) * 0.1 : 0),
            0,
            p0.z + (v.z * j * (1 - Math.exp(-age * D))) / D + (m ? (rnd(s + m + 3) - 0.5) * 0.1 : 0)
          ),
          y = (x) => p0.y + (v.y * j * (1 - Math.exp(-x * D))) / D - 0.003 * x * x,
          life = 13 + 13 * rnd(s + m * 4 + 8),
          size = (m ? 0.014 : 0.031) * (0.45 + 1.1 * rnd(s + m * 5 + 6) ** 2),
          left = 1 - ease((g - gone + 14) / 14);
        q.y = y(age);
        if (pull) {
          const wet = q.y < 0.012;
          if (wet) q.y = 0.012;
          const from = q.clone(),
            c = pull(q, s + m * 3);
          if (c >= 1) continue;
          if (c > 0) {
            const v = q
                .clone()
                .sub(from)
                .add(V(0, 0.001, 0)),
              z = 1 - 0.35 * c;
            if (m) forms.spray.emit(q, 0, 0, 0, size * 1.25 * z, 0.95, 0.85);
            else
              bit(
                group,
                'thrown',
                q,
                quat(v),
                (0.045 + 0.09 * c) * z,
                size * 0.9 * z,
                size * 0.75 * z
              );
            continue;
          }
          if (wet) q.y = 0;
        }
        if (q.y > 0.012) {
          const now = Math.min(1, age / 1.5) * (1 - ease((age - life * 0.55) / (life * 0.45)));
          if (now < 0.03) continue;
          if (m) forms.spray.emit(q, 0, 0, 0, size * 1.25 * now, 0.95, 0.85);
          else {
            const d = V(
                v.x * Math.exp(-age * D),
                v.y * Math.exp(-age * D) - 0.004 * age,
                v.z * Math.exp(-age * D)
              ),
              sl = d.length();
            bit(
              group,
              'thrown',
              q,
              quat(d, i),
              Math.min(0.17, 0.03 + sl * 2.2) * now,
              size * 0.95 * now,
              size * 0.8 * now
            );
          }
        } else if (left > 0.02 && (m + i) % 2 === 0) {
          q.y = 0.007;
          const r = size * (1 + 0.7 * rnd(s + m)) * left;
          bit(group, 'drop', q, quat(V(v.x, 0, v.z)), r * (1.5 + rnd(s + m + 2)), 0.004, r);
        }
      }
    }
  }
  // 칼날에서 똑똑 떨어지는 피
  function drip(k, g, a, b, n, seed) {
    for (let i = 0; i < n; i++) {
      const s = seed + i * 11,
        born = a + ((b - a) * (i + rnd(s))) / n,
        age = g - born;
      if (age <= 0 || age > 34) continue;
      const p = blade(k, born, 0.35 + 0.6 * rnd(s + 1)),
        y = p.y - 0.00136 * age * age - 0.004 * age;
      if (y > 0.01) {
        p.y = y;
        bit(group, 'thrown', p, quat(V(0, -1, 0)), 0.03 + 0.0022 * age, 0.008, 0.008);
      } else {
        p.y = 0.006;
        const r = 0.016 * (1 + rnd(s + 2)) * (1 - ease((age - 20) / 14));
        if (r > 0.001) bit(group, 'drop', p, quat(V(1, 0, rnd(s))), r * 1.4, 0.004, r);
      }
    }
  }
  function haze(p, a, n, seed, w, h, color, t) {
    for (let i = 0; i < n; i++)
      smoke(
        group,
        V(
          p.x + (rnd(seed + i) - 0.5) * w * 0.9,
          Math.max(0.22, p.y + (rnd(seed + i * 3) - 0.5) * h),
          p.z + (rnd(seed + i * 5) - 0.5) * w * 0.9
        ),
        w * (0.55 + 0.5 * rnd(seed + i * 7)),
        h * (0.6 + 0.5 * rnd(seed + i * 9)),
        color,
        a,
        seed + i * 1.7,
        t
      );
  }
  const matrix = new T.Matrix4();
  function shards(k, g, hit, gone) {
    if (g <= hit || g > gone) return;
    const c = at(0, hit, 'tip'),
      age = g - hit;
    for (let i = 0; i < 30; i++) {
      const s = i * 19 + 3,
        an = (rnd(s) - 0.5) * 4.4,
        far = 0.16 + 0.75 * rnd(s + 1) ** 1.3,
        t = 1 - Math.exp(-age * 0.24),
        h = 0.1 + 0.52 * rnd(s + 2),
        x = c.x + Math.sin(an) * far * t,
        z = c.z + Math.cos(an) * far * t,
        air = h * 4 * Math.min(1, age / 16) * (1 - Math.min(1, age / 16)),
        L =
          (0.03 + 0.125 * rnd(s + 3) ** 2.2) *
          (1 - ease((g - gone + 12) / 12)) *
          Math.min(1, age / 1.5);
      if (L < 0.002) continue;
      const d = V(Math.sin(an), age < 16 ? 1.6 * (1 - age / 9) : 0.12, Math.cos(an)).normalize();
      ice.setMatrixAt(
        ice.count++,
        matrix.compose(
          V(x, Math.max(L * 0.22, air), z),
          quat(d, i + Math.min(age, 16) * 0.35),
          V(L, L * 0.26, L * 0.22)
        )
      );
    }
  }
  // 5타: 4타에서 튄 피가 이어서 사라지고(위), 아래는 5타에 더한 이펙트
  function five(n) {
    // 콘티1: 뜯는 동안 발밑에서 피어오르는 검붉은 기운
    const rage = env(n, 4, 12, 21, 27);
    if (rage > 0.01) aura(group, at(4, 14, 'hips').setY(0), rage * 0.8, n * 0.03);
    // 세 번 내리칠 때 칼날에서 튀는 피. 바닥의 피는 정신이 들 때까지 남는다
    fling(4, n, 25.2, 27.4, 44, 1100, { gone: 70, speed: 1.1 });
    fling(4, n, 31.4, 33.4, 54, 1300, { gone: 80, speed: 1.2 });
    fling(4, n, 49.2, 51.6, 96, 1500, { gone: 150, speed: 1.35, up: 0.1 });
    {
      const p = at(4, 33, 'tip');
      pool.show(
        V(p.x - 0.05, 0, p.z - 0.1),
        0.5,
        0.6,
        ease((n - 26.8) / 3) * 0.7 + ease((n - 32.8) / 3) * 0.3,
        1 - ease((n - 128) / 26)
      );
    }
    {
      const p = at(4, 51, 'tip');
      burst.show(V(p.x, 0, p.z - 0.05), 1.9, 0, ease((n - 50.6) / 5), 1 - ease((n - 134) / 28));
      spouts.paint(n, p, forms, strands);
      wells(p, n).forEach((q, i) =>
        pits[i].show(q.p, q.R, i * 1.3, q.grow, 1 - ease((n - 130 - i * 2) / 26))
      );
      if (n < 82)
        haze(
          V(p.x, 0.34, p.z),
          0.6 * env(n, 50.8, 54, 60, 80),
          6,
          1710,
          1.5,
          0.7,
          '#8e1a28',
          n * 0.04
        );
    }
    drip(4, n, 55, 88, 16, 1800);
    // 콘티4: 왼손에 묻은 피가 떨어진다
    for (let i = 0; i < 4; i++) {
      const born = 83 + 2.1 * i + rnd(i + 1900),
        age = n - born;
      if (age <= 0 || age > 30) continue;
      const p = at(4, born, 'left');
      p.x += (rnd(i + 1910) - 0.5) * 0.05;
      p.y += 0.02 - 0.00136 * age * age;
      if (p.y > 0.01) bit(group, 'thrown', p, quat(V(0, -1, 0)), 0.026 + 0.002 * age, 0.008, 0.008);
      else {
        p.y = 0.006;
        const q = 0.013 * (1 - ease((age - 22) / 8));
        if (q > 0.001) bit(group, 'drop', p, quat(V(1, 0, rnd(i))), q * 1.4, 0.004, q);
      }
    }
    // 손목을 털 때마다(94.4, 98.9) 손끝에서 피가 바깥 아래로 흩뿌려져 바닥에 점으로 남는다
    for (const [born, count, seed] of [
      [94.2, 14, 2100],
      [98.7, 11, 2300],
    ]) {
      const age = n - born;
      if (age <= 0 || age > 56) continue;
      const from = at(4, born, 'left');
      for (let i = 0; i < count; i++) {
        const s = seed + i * 7,
          vx = 0.035 + 0.07 * rnd(s),
          vy = -0.05 + 0.045 * rnd(s + 1),
          vz = 0.01 + 0.06 * rnd(s + 2),
          y0 = from.y - 0.06,
          fall = (vy + Math.sqrt(vy * vy + 4 * 0.0016 * y0)) / 0.0032,
          t = Math.min(age, fall),
          drag = (1 - Math.exp(-t * 0.1)) / 0.1,
          p = V(from.x + 0.05 + vx * drag, y0 + vy * t - 0.0016 * t * t, from.z + 0.03 + vz * drag),
          big = 0.7 + 0.8 * rnd(s + 3);
        if (age < fall)
          bit(
            group,
            'thrown',
            p,
            quat(V(vx, vy - 0.0032 * t, vz).normalize()),
            (0.055 + 0.001 * t) * big,
            0.013 * big,
            0.013 * big
          );
        else {
          const q = 0.022 * big * (1 - ease((age - 42) / 14));
          if (q > 0.001)
            bit(
              group,
              'drop',
              V(p.x, 0.006, p.z),
              quat(V(vx, 0, vz).normalize()),
              q * 1.7,
              0.004,
              q
            );
        }
      }
    }
    // 콘티5: 빗어 넘기는 머리 양옆의 흔들림 선. 64차에 한 번만 빗게 줄여서 그동안만 옅게 보인다
    const c = 0.7 * env(n, 107, 110, 114, 118);
    if (c > 0.01) {
      camera.updateMatrixWorld();
      const right = V().setFromMatrixColumn(camera.matrixWorld, 0),
        h = at(4, n, 'head').add(V(0, 0.13, 0)),
        j = Math.floor(n / 3) % 2;
      for (const q of [-1, 1])
        marks.put(
          'shake',
          h.clone().addScaledVector(right, q * (0.25 + 0.014 * (q > 0 ? j : 1 - j))),
          0.17,
          c * 0.9,
          q < 0 ? 0 : Math.PI
        );
    }
  }
  return {
    group,
    ground(hit, chain, pin) {
      if (hit === 1) {
        pin(burst.mesh, 20);
        pin(pool.mesh, chain ? 24 : 36);
      }
      if (hit === 2) {
        pin(burst.mesh, 0);
        pin(pool.mesh, 6);
        pin(ring.mesh, 21);
      }
      if (hit === 3) {
        pin(burst.mesh, 0);
        pin(ring.mesh, 0);
      }
      if (hit === 5) {
        pin(pool.mesh, 33);
        pin(burst.mesh, 51);
        for (const c of pits) pin(c.mesh, 51);
      }
    },
    dispose() {
      release(group);
      four.dispose();
      spouts.dispose();
      forms.dispose();
      for (const m of Object.values(marks.maps)) m.dispose();
      group.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.isMesh && !o.geometry?.userData?.form) o.geometry.dispose();
        if (o.isSprite || o.isMesh) o.material?.dispose();
      });
      group.removeFromParent();
    },
    paint(F) {
      clear(group);
      forms.begin();
      spouts.begin();
      strands.begin();
      marks.begin();
      ice.count = 0;
      orbit.visible = false;
      for (const s of [pool, burst, ring, ...pits]) s.mesh.visible = false;
      // 4타(4000~)에서는 3타에서 튄 피가 이어서 사라지고, 그 위에 4타의 무기 변화를 그린다
      if (F >= 5000) {
        four.hide();
        group.visible = true;
        if (F < 5040) four.paint(30 + F - 5000, forms, strands, true);
        five(F - 5000);
        vanish?.paint(F, group, forms, strands);
        strands.end();
        ice.instanceMatrix.needsUpdate = true;
        return;
      }
      isSolo = F >= 1000 && F < 2000;
      const past1 = isSolo && F > 1000 + 120;
      if (isSolo) F -= 1000;
      const is4 = F >= 4000,
        k = F >= 3000 ? 2 : F >= 2000 ? 1 : 0,
        g = is4 ? 96 + F - 4000 : k ? (F % 1000) + 30 * k : F;
      four.hide();
      group.visible = F >= 0 && !past1 && (k || isSolo || F <= 30.5);
      if (!group.visible) {
        strands.end();
        return;
      }
      if (is4) four.paint(F - 4000, forms, strands);
      const n = g - 30 * k;
      // ── 1타
      gather(0, g, 1.5, 14.5, k ? 0 : 16, 100, 1.5);
      if (g < 21)
        haze(blade(0, g, 0.4), 0.55 * env(g, 5, 9, 12, 17), 5, 7, 0.95, 0.75, '#a3182a', g * 0.05);
      if (g < 76) fling(0, g, 15.4, 20.2, 60, 300, { gone: 62, speed: 1.1 });
      {
        const c = at(0, 20, 'tip');
        burst.show(c, 1.45, 0, ease((g - 19.6) / 4), 1 - ease((g - 56) / 16));
        if (g < 44)
          haze(
            V(c.x, 0.3, c.z),
            0.62 * env(g, 19.8, 22, 25, 40),
            5,
            21,
            1.25,
            0.55,
            '#8e1a28',
            g * 0.04
          );
        shards(k, g, 20, 66);
      }
      // ── 2타
      if (isSolo) {
        drip(0, g, 41, 84, 14, 520);
        const c = V(-0.235, 0, 2.3);
        pool.show(c, 0.44, 0.4, ease((g - 35) / 7), 1 - ease((g - 92) / 14));
        if (g > 35 && g < 88) fling(0, g, 35.5, 39, 22, 560, { gone: 88, speed: 0.75 });
      } // 더 박아 넣은 자리에 고이는 피와 칼에서 떨어지는 피
      if (k || (g > 24 && !isSolo)) {
        const c = at(1, 36, 'tip');
        pool.show(c, 0.42, 0, ease((g - 23) / 11), 1 - ease((g - 46) / 14));
        drip(k || 1, g, 24, 38, 9, 500);
      }
      if (k) {
        gather(1, g, 35.5, 47, 14, 140, 1.45);
        if (g < 52)
          haze(
            blade(1, g, 0.5),
            0.5 * env(g, 38, 42, 45, 50),
            5,
            33,
            0.95,
            0.85,
            '#a3182a',
            g * 0.05
          );
        fling(1, g, 47.2, k === 1 ? 58 : 57, 84, 700, { gone: k === 1 ? 128 : 96, speed: 1.1 });
        const c = at(1, 51, 'foot');
        ring.show(
          V(c.x, 0, c.z + 0.02),
          1.55,
          -0.4,
          ease((g - 50) / 13),
          1 - (k === 1 ? ease((g - 122) / 18) : ease((g - 78) / 16))
        );
      }
      if (k === 1) {
        drip(1, g, 66, 100, 9, 560);
        const a = env(n, 37, 42, 84, 92);
        if (a > 0.01) {
          const h = at(1, g, 'head').add(V(0, 0.285, 0.0)),
            R = 0.185;
          orbit.visible = true;
          orbit.position.copy(h);
          orbit.scale.set(R, R, R);
          orbit.rotation.set(0.16, 0, 0.1);
          orbit.material.opacity = 0.75 * a;
          for (let i = 0; i < 4; i++) {
            const t = n * 0.105 + (i * Math.PI) / 2 + 0.2 * rnd(i),
              p = V(R * Math.cos(t), 0, R * Math.sin(t))
                .applyEuler(orbit.rotation)
                .add(h);
            marks.put(
              'star',
              p,
              (0.058 + 0.014 * rnd(i + 4)) * (1 + 0.12 * Math.sin(n * 0.3 + i)) * a,
              a,
              0.25 * Math.sin(n * 0.13 + i * 2)
            );
          }
        }
      }
      // ── 3타
      if (k === 2) {
        drip(2, g, 68, 83, 11, 600);
        if (g < 92)
          haze(
            blade(2, g, 0.75),
            0.34 * env(g, 68, 76, 80, 87),
            4,
            51,
            0.8,
            0.5,
            '#8e1a28',
            g * 0.04
          );
        fling(2, g, 80.8, 90.6, 84, 900, {
          gone: 120,
          speed: 1.15,
          up: 0.12,
          // 4타가 시작되면 3타에서 튄 피가 떠 있던 자리와 바닥에서 왼손 위의 구로 빨려든다
          pull: is4
            ? (q, s) => {
                const t = Math.min(1, (F - 4000.7 - 2.3 * rnd(s + 40)) / (3.7 + 1.2 * rnd(s + 41))),
                  c = t <= 0 ? 0 : Math.min(1, t * t * (1.6 - 0.6 * t));
                if (c > 0 && c < 1) {
                  const o = orbAt(F - 4000),
                    side = o
                      .clone()
                      .sub(q)
                      .cross(V(0, 1, 0))
                      .multiplyScalar(
                        0.45 *
                          Math.sin(Math.PI * c) *
                          (rnd(s + 42) < 0.5 ? -1 : 1) *
                          (0.5 + rnd(s + 43))
                      );
                  q.lerp(o, c).add(side);
                  if (q.y < 0.02) q.y = 0.02;
                }
                return c;
              }
            : null,
        });
        if (!is4) {
          camera.updateMatrixWorld();
          const right = V().setFromMatrixColumn(camera.matrixWorld, 0),
            up = V().setFromMatrixColumn(camera.matrixWorld, 1),
            j = Math.floor(n / 3) % 2;
          const a = env(n, 55, 58, 70, 75);
          if (a > 0.01) {
            const arm = at(2, g, 'arm'),
              h = at(2, g, 'head'),
              s = Math.sign(arm.clone().sub(h).dot(right)) || -1;
            marks.put(
              'shake',
              arm
                .clone()
                .addScaledVector(right, s * (0.135 + 0.012 * j))
                .addScaledVector(up, 0.075 + 0.01 * j),
              0.22,
              a * 0.9,
              s < 0 ? -0.55 : Math.PI + 0.55
            );
          }
          const b = env(n, 97, 100, 112, 117);
          if (b > 0.01) {
            const h = at(2, g, 'head').add(V(0, 0.075, 0));
            for (const s of [-1, 1])
              marks.put(
                'shake',
                h.clone().addScaledVector(right, s * (0.205 + 0.012 * (s > 0 ? j : 1 - j))),
                0.16,
                b * 0.9,
                s < 0 ? 0 : Math.PI
              );
          }
          if (n > 94 && n < 122) {
            const h = at(2, g, 'head');
            vein(
              group,
              V(h.x + 0.052, h.y + 0.142, h.z + 0.165),
              0.078 * env(n, 94, 97, 117, 122) * (1 + 0.1 * Math.sin(n * 0.55))
            );
          }
        }
      }
      vanish?.paint(isSolo ? F + 1000 : F, group, forms, strands);
      strands.end();
      ice.instanceMatrix.needsUpdate = true;
    },
  };
}
