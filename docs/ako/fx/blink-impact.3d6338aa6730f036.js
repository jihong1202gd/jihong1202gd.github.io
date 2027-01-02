import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { Strands as BurstStrands } from '/docs/ako/fx/strands.49521acbd7406ccb.js';
import { Fog as BurstMist } from '/docs/ako/fx/ghosts.70d8324e36b03a25.js';
import { Sparks as BurstSparks } from '/docs/ako/skilltakes/lib-fx.6cace026f65a11f7.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { bindCapture } from '/docs/ako/fx/blink-center.217cc464571c9fe6.js';

const V = (...p) => new T.Vector3(...p),
  up = V(0, 1, 0);
const ease = (t) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};

// One shared skin. The pool owns its geometry and material, the asset bank owns the map.
export function makeMembrane(map) {
  const material = new T.ShaderMaterial({
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { alpha: { value: 0 }, phase: { value: 0 }, dye: { value: map } },
    vertexShader: `
      varying vec3 n,eye,local;
      varying vec2 st;
      void main(){
        local=position;st=uv;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float alpha,phase;
      uniform sampler2D dye;
      varying vec3 n,eye,local;
      varying vec2 st;
      void main(){
        vec3 N=normalize(n);
        float rim=1.-abs(dot(N,normalize(eye)));
        float t=phase*3.7;
        float fold=sin(local.y*13.+t+sin(6.*local.z))+sin(8.*local.x-3.*local.y-t);
        float vein=abs(2.2*local.y+sin(local.z*2.9+local.x*2.7+t)+fold*.22);
        vec3 base=texture2D(dye,st).rgb;
        float lace=1.-smoothstep(.0,.075,vein);
        float edge=smoothstep(.27,.76,rim+fold*.082+base.r*.09);
        float light=dot(N,normalize(vec3(-.49,.64,.6)));
        float spec=smoothstep(.92,.985,light+.034*fold);
        vec3 c=mix(vec3(.08,.0008,.006),vec3(.81,.003,.026),.4*base.r+.47*edge+.11*fold);
        c+=vec3(.34,.018,.035)*lace;
        c+=vec3(1.24,.86,.9)*(spec+.76*smoothstep(.895,.962,rim)*smoothstep(.04,.9,fold));
        float a=alpha*(.055+.82*edge+.35*lace+.24*spec);
        if(a<.006)discard;
        gl_FragColor=vec4(c,min(.97,a));
        #include <colorspace_fragment>
      }`,
  });
  return new T.Mesh(new T.SphereGeometry(1, 40, 26), material);
}

// Three pairs of world-space fragments around the real capsule. No camera offsets
// on either the capture or the rupture. The camera only orients the thin glint.
export function paintCapture(kit, fx, s) {
  if (s.f < s.p.attacks[0].frame + 8) {
    fx.standIns.replace('sphere');
    fx.standIns.replace('flash');
  }
  const hit = bindCapture(s);
  if (!hit) return;
  if (hit.age < 0) {
    const wrap = (kit.enclosure ??= new Enclosure(kit.root));
    wrap.draw(fx, hit, s.f);
    (kit.inflow ??= new Inflow(wrap.group)).draw(fx, hit, s.f);
    return;
  }
  const { focus, enemy, age, catchUp, pressure, xz, y } = hit;
  const c = V(focus.x, focus.y, focus.z);
  const u = Math.max(0, age) / 8,
    drift = 1 - (1 - u) ** 2;
  const fade = 1 - ease((u - 0.27) / 0.73);
  const take = (0.22 + 0.78 * catchUp) * fade;
  const film = kit.put(
    'capture',
    c,
    null,
    xz * (1 + 0.18 * drift),
    y,
    xz * (1 + 0.18 * drift),
    take * (1 - ease((age + 1.15) / 3)),
    s.f / s.p.attacks[0].frame
  );
  if (film) film.userData.attacker = enemy.id;
  const twirl = 0.23 + Math.min(12, s.f) * 0.062 + pressure * 0.19;
  const span = Math.min(xz, y),
    w = (1 - 0.77 * drift) * (age < 0 ? 1 : 0.73 - 0.57 * ease(age / 5));
  for (let i = 0; i < 6; i++) {
    const a = twirl + (i * Math.PI) / 3;
    const h = 0.56 * Math.sin(a * 3 + 0.73) + 0.155 * Math.sin(a);
    const horizontal = Math.sqrt(1 - h * h);
    const dir = V(Math.sin(a) * horizontal, h, Math.cos(a) * horizontal);
    const surface = V(dir.x * xz, h * y, dir.z * xz);
    const at = c.clone().addScaledVector(surface, 0.91 + 0.94 * drift);
    const normal = V(dir.x / xz, h / y, dir.z / xz).normalize();
    const tangent = V().crossVectors(up, normal).normalize();
    const q = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(tangent, V().crossVectors(normal, tangent), normal)
    );
    q.multiply(
      new T.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.42 + u * 1.72 + 0.23 * Math.cos(a * 2))
    );
    const front = normal.dot(kit.eye);
    const alpha = take * (1 - 0.66 * ease((front - 0.25) / 0.67));
    kit.put('veil', at, q, 0.68 * xz * w, 1.1 * y * w, 0.23 * span * w, alpha, u);
    const tip = c.clone().addScaledVector(surface, 1.12 + 0.22 * Math.cos(i * 2.1) + 0.46 * drift);
    kit.strand('feeder', at, tip, 0.22 * span * w, 0.13 * span * w, alpha, u, i);
    if (age < 0) continue;
    const core = c.clone().addScaledVector(surface, 0.06 + 0.35 * u);
    kit.band(
      [
        core,
        core
          .clone()
          .lerp(at, 0.54)
          .addScaledVector(tangent, 0.14 * span),
        at,
        tip,
      ],
      0.13 * span,
      0xb00024,
      fade * (1 - ease(u * 1.9)),
      u
    );
    for (let j = 0; j < 6; j++) {
      const b = a + 0.52 * Math.sin(5 * j + 3 * i),
        l = xz * (0.76 + u * (1.7 + 0.66 * Math.cos(4 * j + i)));
      fx.particles.spray.emit(
        c,
        Math.sin(b) * l,
        (h + 0.4 * Math.sin(j)) * y * (0.61 + u) - 0.45 * u * u,
        Math.cos(b) * l,
        (0.041 + 0.043 * Math.cos(j) ** 2) * span,
        fade,
        0.85
      );
    }
  }
  if (age >= 0) {
    const size = Math.min(y, 1.3 * xz);
    const burst = kit.put(
      'burst',
      c,
      fx.view.camera.quaternion,
      size * (1.41 + 2 * u),
      size * (1.24 + 1.45 * u),
      0.33 * span,
      0.65 * fade * (1 - ease(u * 1.37)),
      u
    );
    if (burst) burst.userData.attacker = enemy.id;
  }
}

// Display only. Success tick 18 is owned by the combat timeline. The free
// combat renderer also receives the contact when an early follow-up has
// already replaced blink.success by the time the next image is presented.
const tauBloom = Math.PI * 2;
const seedBloom = (n) => {
  const z = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return z - Math.floor(z);
};
function resolveBloom(s) {
  const actor = s.practice;
  if (s.live && s.blinkStrike) {
    const { tick, body } = s.blinkStrike,
      age = s.live.tick - tick;
    if (age >= 0 && age < 16) return { body, age };
  }
  if (!traitsOf(s.p.actionId).answersBlow || !s.counter) return;
  const hit = s.p.attacks[0].frame,
    age = s.f - hit;
  if (age < -5 || age >= 16) return;
  if (s.live && age >= 0) return; // No confirmed strike, no burst.
  if (
    actor?.retainedEnemy ||
    (actor?.action && (actor.action !== 'success' || (age >= 0 && actor.hitAt !== hit)))
  )
    return;
  const id =
    s.live?.combat.motion?.target ??
    actor?.encounter?.attacker?.id ??
    s.blink?.attacker?.id ??
    s.target?.id;
  const body = s.enemies.find((e) => e.id === id);
  if (body) return { body, age };
}

// One batch of beveled glints, like the layered red/ivory cross in rhit.
// Only this thin layer faces the player. Fluid and mist use world coordinates.
class BlinkBreak {
  constructor(parent) {
    const root = (this.root = new T.Group());
    parent.add(root);
    root.name = 'BloodBlink/Impact';
    this.tubes = new BurstStrands(root, 32, 18, 6);
    this.mist = new BurstMist(root, 96);
    this.light = new BurstSparks(root, 100);
    this.light.mesh.renderOrder = 34;
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([0, 0, 0, 0.24, 1, 0, 1, 0, 0, 0.24, -1, 0], 3)
    );
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const rays = (this.rays = new T.InstancedMesh(
      geo,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        toneMapped: false,
        fog: false,
        forceSinglePass: true,
      }),
      64
    ));
    rays.instanceMatrix.setUsage(T.DynamicDrawUsage);
    rays.frustumCulled = false;
    rays.renderOrder = 36;
    rays.name = 'Blink/Contact shards';
    root.add(rays);
    this.unit = new T.Object3D();
    this.tint = new T.Color();
    this.rays.count = 0;
    root.visible = false;
  }
  ray(p, rotation, a, r, l, w, color) {
    const m = this.rays;
    if (w < 0.0001 || l < 0.001 || m.count >= 64) return;
    const d = this.unit;
    d.quaternion.copy(rotation);
    d.rotateZ(a);
    d.position.copy(p);
    if (r) d.translateX(r);
    d.scale.set(l, w, 1);
    d.updateMatrix();
    m.setMatrixAt(m.count, d.matrix);
    m.setColorAt(m.count++, this.tint.setHex(color));
  }
  draw(fx, body, t) {
    const cam = fx.view.camera,
      center = V(body.x, (body.y ?? 0) + body.h * 0.5, body.z);
    const { tubes, mist, light, rays } = this;
    const radius = body.r ?? 0.45,
      H = body.h * 0.5;
    const span = Math.max(0.58, Math.min(1.57, H * 0.63 + radius * 0.82));
    const eye = cam.position.clone().sub(center),
      distance = eye.length();
    eye.normalize();
    const push = Math.min(distance * 0.26, Math.max(radius * 1.11, H * 0.52) + 0.07);
    const face = center.clone().addScaledVector(eye, push);
    const tall = (body.y ?? 0) > 6;
    const size = ((span * (distance - push)) / Math.max(0.1, distance)) * (tall ? 1.19 : 1);
    this.root.visible = true;
    this.root.userData.owner = body.id;
    this.root.userData.age = t;
    this.root.userData.origin = center.toArray();
    rays.count = 0;
    tubes.begin();
    mist.n = 0;
    light.begin();
    light.mesh.material.uniforms.h.value = (fx.view.canvas.height || 432) * 0.5;
    const rnd = seedBloom;
    if (t < 0) {
      // Only motes collapse before contact. No light core or outward jet yet.
      const p = ease((t + 5) / 5);
      for (let j = 0; j < 23; j++) {
        const k = 63 + 31 * j,
          angle = 2.39996 * j + 0.74 * p;
        const r = (1.29 + 0.41 * rnd(k)) * (1 - 0.69 * p),
          h = Math.sin(j * 3.92) * 0.66;
        const pt = center
          .clone()
          .add(V(Math.cos(angle) * r * span, h * H * (1 - p * 0.83), Math.sin(angle) * span * r));
        light.add(
          pt,
          [2.45, 0.095, 0.1],
          (0.052 + 0.074 * rnd(k + 1)) * span,
          p * (0.68 + 0.32 * rnd(k + 4))
        );
        if (j < 11 && p > 0) {
          // Short dashes pull into the membrane and vanish on the snap.
          const m = 1 - 0.68 * p,
            fade = Math.sin(Math.PI * p);
          const d = (0.94 + 0.75 * rnd(k + 3)) * size * m;
          const a = angle + 0.18 * m,
            len = (0.13 + 0.18 * rnd(k + 1)) * size * fade;
          this.ray(face, cam.quaternion, a, d, len, 0.014 * size * fade, 0xda133b);
          this.ray(face, cam.quaternion, a, d, len * 0.43, 0.008 * size * fade, 0xffb58b);
        }
      }
    } else {
      if (t < 7) {
        const tail = 1 - ease((t - 1.25) / 5.4),
          l = size * (1 + 0.14 * Math.sin(t * 1.04)) * tail;
        const tilt = 0.147 - 0.014 * t;
        for (let j = 0; j < 4; j++) {
          const a = j * Math.PI * 0.5 + tilt,
            k = l * (j % 2 ? 0.62 : 1.02);
          this.ray(face, cam.quaternion, a, 0, k, 0.089 * l, 0xeb123e);
          this.ray(face, cam.quaternion, a, 0, 0.89 * k, 0.046 * l, 0xffe1bf);
          this.ray(face, cam.quaternion, a, 0, 0.44 * k, 0.093 * l, 0xffffff);
        }
        light.add(face, [2.8, 0.07, 0.145], 1.32 * size, 0.89 * tail);
        light.add(face, [3.6, 1.26, 0.58], 0.48 * size, tail);
      }
      // Fine angled sparks develop faster than the high-mass curved jets.
      for (let j = 0; j < 17; j++) {
        const k = 109 + 53 * j,
          u = (t + 0.62 - 0.84 * rnd(k)) / (5.5 + 4.8 * rnd(k + 1));
        if (u < 0 || u >= 1) continue;
        const g = 1 - Math.exp(-5.9 * u),
          a = j * 2.39996 + 0.46 * rnd(k + 2) + 0.06 * g;
        const fade = 1 - ease((u - 0.15) / 0.85);
        const r = (0.16 + (0.52 + 1.02 * rnd(k + 4)) * g) * size;
        const w = size * (0.009 + 0.025 * rnd(k + 3)) * fade,
          len = size * (0.09 + 0.41 * rnd(k + 5)) * fade;
        this.ray(face, cam.quaternion, a, r, len, w, 0xd50332);
        this.ray(face, cam.quaternion, a, r, len * 0.73, w * 0.53, 0xffebcf);
      }
      // A thin pressure wave breaks into swept, open arcs. It is not a
      // second ground-area marker. Its radius is independent of hit tests.
      if (t < 7) {
        const u = 1 - Math.exp(-0.64 * (t + 0.65)),
          fade = (1 - t / 7) ** 1.5;
        for (let j = 0; j < 5; j++) {
          const a0 = (j * tauBloom) / 5 + t * 0.053;
          tubes.add(
            (x) => {
              const a = a0 + x * (0.87 + 0.3 * rnd(813 + j)),
                r = span * (0.47 + 1.08 * u + 0.041 * Math.sin(a * 5 + j));
              return center
                .clone()
                .add(
                  V(
                    r * Math.sin(a),
                    r * 0.185 * Math.cos(a) + 0.055 * Math.sin(a * 4),
                    r * Math.cos(a)
                  )
                );
            },
            (x) => 0.025 * span * fade * Math.sin(Math.PI * x) ** 0.65,
            j + 4
          );
        }
      }
      for (let j = 0; j < 23; j++) {
        const k = j * 41 + 796;
        const age = t + 1.38 - 1.9 * rnd(k),
          life = (j < 9 ? 10.8 : 7.8) + 3 * rnd(k + 1);
        const a = j * 2.39996 + 0.42 * rnd(k + 2);
        const length = span * (j < 9 ? 1.45 + 0.65 * rnd(k + 3) : 0.82 + 0.88 * rnd(k + 3));
        const rise = (rnd(k + 4) - 0.39) * (tall ? 0.89 : 1.74) * span;
        const curve = (j % 2 ? -1 : 1) * (0.2 + 0.55 * rnd(k + 6));
        const at = (x) => {
          const u = 1 - Math.exp(-0.36 * x),
            q = a + curve * u;
          const h = Math.max(
            -H + 0.045,
            rise * u + 0.27 * span * Math.sin(Math.PI * u) - 0.0048 * x * x
          );
          return center.clone().add(V(Math.cos(q) * length * u, h, Math.sin(q) * length * u));
        };
        if (age > 0 && age < life) {
          const u = age / life,
            loss = 1 - ease((u - 0.26) / 0.74);
          const tail = Math.max(0, age - 3.65 - 0.88 * rnd(k + 5));
          const width = (j < 9 ? 0.052 : 0.025) * span * (0.68 + 0.49 * rnd(k + 7)) * loss;
          tubes.add(
            (x) => at(tail + (age - tail) * x),
            (x) =>
              width *
              Math.sin(Math.PI * x) ** 0.57 *
              (0.32 + 0.83 * x + 0.75 * Math.exp(-(((x - 0.87) / 0.098) ** 2))),
            k
          );
          const tip = at(age);
          light.add(tip, [2.3, 0.2, 0.14], span * (0.052 + 0.045 * rnd(k + 11)), loss * 0.9);
        }
        // Retain the tip's momentum, split the beads, then dissolve the
        // outer edges to wisps. Sample the clock directly so seeks replay.
        for (let i = 0; i < 5; i++) {
          const seed = k * 7 + i * 13,
            lifeDrop = 9 + 7 * rnd(seed),
            u = (t - 0.56 * rnd(seed + 3)) / lifeDrop;
          if (u < 0 || u >= 1) continue;
          const tail = 1 - ease((u - 0.28) / 0.72),
            pt = at(0.69 + u * (5 + 7 * rnd(seed + 1)));
          const spread = 0.07 + 0.32 * u;
          pt.x += spread * (rnd(seed + 7) - 0.5);
          pt.z += spread * (rnd(seed + 4) - 0.5);
          pt.y += (rnd(seed + 5) - 0.33) * spread - 0.21 * u * u;
          if (pt.y < (body.y ?? 0) + 0.025) continue;
          const sz = span * (0.018 + 0.041 * rnd(seed + 6) ** 1.7) * tail;
          if (sz > 0.003) fx.particles.spray.emit(pt, 0, 0, 0, sz, 0.92 * tail, 0.85);
          if (i < 2) light.add(pt, [2.45, 0.38, 0.23], sz * 1.6, tail * 0.76);
        }
        for (let i = 0; i < 4; i++) {
          const seed = k * 3 + 19 * i,
            ageMist = t - 0.5 - 2.6 * rnd(seed),
            u = ageMist / (9 + 4 * rnd(seed + 2));
          if (u <= 0 || u >= 1) continue;
          const pt = at(1.1 + 2.45 * rnd(seed + 1) + 2.4 * u);
          const turn = a + u * 1.3;
          pt.x += 0.27 * u * Math.cos(turn);
          pt.z += 0.27 * u * Math.sin(turn);
          pt.y += span * (0.17 * u + 0.4 * (rnd(seed + 3) - 0.47));
          mist.add(
            pt,
            span * (0.27 + 0.24 * rnd(seed + 7)) * (0.8 + 1.1 * u),
            0.44 * ease(u * 5) * (1 - ease(u)),
            rnd(seed + 4),
            1.41 * u
          );
        }
      }
    }
    tubes.end();
    light.end();
    mist.end();
    rays.visible = rays.count > 0;
    if (rays.visible) {
      rays.instanceMatrix.needsUpdate = true;
      rays.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    this.root.removeFromParent();
    this.mist.dispose?.();
    this.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      o.geometry?.dispose();
      o.material?.dispose();
    });
    this.root.clear();
  }
}

export function paintBlinkBreak(fx, s) {
  const data = fx.view.canvas.dataset;
  const cue = resolveBloom(s);
  if (!cue) {
    if (fx.blinkBreak) fx.blinkBreak.root.visible = false;
    data.ruptureOwner = '';
    data.ruptureAge = '';
    return;
  }
  const emitter = (fx.blinkBreak ??= new BlinkBreak(fx.group));
  emitter.draw(fx, cue.body, cue.age);
  data.ruptureOwner = cue.body.id;
  data.ruptureAge = String(cue.age);
}

// Torn liquid sheets get pulled up around the real attacker's
// capsule. Evaluate everything from the local action clock, including seeks.
const wetBlood = `
 vec3 ruby(vec3 N,vec3 E,float depth,float grain){
   float nv=clamp(abs(dot(N,E)),0.,1.);
   vec3 R=reflect(-E,N);
   float soft=pow(max(0.,dot(R,normalize(vec3(-.47,.84,.33)))),6.);
   float high=exp(-pow(abs(R.y-.62+.19*R.x)*10.,2.)) * smoothstep(-.4,.5,R.z);
   float pin=pow(max(0.,dot(R,normalize(vec3(-.53,.56,.58)))),46.);
   float cut=exp(-pow(abs(R.x+.72-.16*R.y)*25.,2.))*smoothstep(-.5,.42,R.y);
   float edge=pow(1.-nv,2.);
   vec3 dark=vec3(.009,.00008,.0014),red=vec3(.213,.0008,.008);
   vec3 color=mix(red,dark,clamp(.27+depth*.66-.19*grain,0.,1.));
   color+=vec3(.47,.0015,.009)*(soft*.38+edge*.31);
   color+=vec3(.77,.063,.095)*(high*.52+cut*.72);
   color+=vec3(1.55,1.14,1.06)*(pin+.99*high*high*high*max(0.,grain)+.64*cut*cut);
   return color;
 }
`;

// Indexed, open liquid fans. Every crest has its own height, curl and
// arrival clock. The cuff is scooped at the ankle and pulled into several
// separate sheets. No closed contour is generated at any point.
const sheetCount = 4,
  across = 48,
  along = 38;
function fanMesh() {
  const geo = new T.BufferGeometry(),
    ix = [],
    st = [];
  for (let k = 0; k < sheetCount; k++) {
    const start = st.length / 3;
    for (let r = 0; r <= along; r++)
      for (let j = 0; j <= across; j++) {
        st.push(j / across, r / along, k);
        if (r === along || j === across) continue;
        const a = start + r * (across + 1) + j,
          b = a + across + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  geo.setIndex(ix);
  geo.setAttribute('param', new T.Float32BufferAttribute(st, 3));
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(new Float32Array(st.length), 3).setUsage(T.DynamicDrawUsage)
  );
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `
    attribute vec3 param;
    varying vec3 uvw,n,e;
    void main(){
      uvw=param;
      vec4 eye=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;e=-eye.xyz;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:
      wetBlood +
      `
    uniform float time;
    varying vec3 uvw,n,e;
    void main(){
      float i=uvw.z, u=uvw.x,v=uvw.y;
      vec3 E=normalize(e),N=normalize(n);
      if(dot(N,E)<0.)N=-N;
      float inner=abs(2.*u-1.);
      float a=6.283*u+4.9*i+.25*time;
      float twist=sin(a+5.*v+.8*sin(5.*v-a));
      float b=18.*u-3.*v+3.7*i+1.7*twist-.36*time;
      float ripple=sin(b)*sin(10.*v-2.*u+twist);
      float fine=sin(b*2.6+2.1*twist+11.*v);
      float fold=.45*twist+.35*ripple+.20*fine;
      float top=1.-v-.081*(.5+.5*twist)-.056*ripple-.011*fine;
      float gap=(.90-inner)+.18*twist+.19*ripple+.07*fine;
      // Pull holes open between stretched veins rather than drawing the
      // same thickness from one end of the film to the other.
      float holes=sin(b+v*3.+twist)*.49+cos(v*14.+1.85*twist+i)*.41+.10*fine;
      float g=min(min(gap,top*3.),.59+.22*(1.-v)-holes+.22*inner);
      float f=clamp(abs(dot(N,E)),0.,1.);
      float aa=clamp(fwidth(g)*.68,.016,.15);
      float lip=1.-smoothstep(.0,.067+.52*aa,abs(g-.02));
      float coverage=smoothstep(-aa,aa,g);
      if(coverage<.009)discard;
      float vein=1.-smoothstep(.01,.085+.027*fwidth(b),abs(sin(b*.74+v*5.+.4*ripple)));
      vec3 col=ruby(N,E,.70+.30*fold,twist);
      float light=sin(10.*u-8.*v+1.3*ripple+.31*time+i);
      float flash=pow(max(0.,light),13.);
      col+=vec3(.36,.002,.015)*(lip+.88*vein+.32*max(0.,fine));
      col+=vec3(1.31,.74,.69)*(flash*lip+.65*vein*pow(max(0.,twist),9.));
      float opacity=mix(.48,.97,clamp(.57+.31*fold+.45*lip-.29*f,0.,1.));
      // The raised sheets rejoin the film as the free edge is pulled in.
      float merge=smoothstep(12.,17.,time);
      gl_FragColor=vec4(col,opacity*coverage*(1.-merge*(.74-.32*lip)));
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Envelope/Torn silk';
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  return mesh;
}

// Polar coordinates are relative to the actual capsule, not the camera.
// Broad rising back, hooked flank, low hem and oblique shoulder splash.
const fanProfiles = [
  [3.14, 2.18, 1.19, 0.48, 0.02, 0.08],
  [0.18, 1.74, 1.16, -0.66, 0.18, 0.17],
  [1.6, 1.16, 0.9, 0.94, 0.11, 0.01],
  [4.83, 1.37, 0.92, -0.83, 0.24, 0.04],
];
function shapeOfFan(j, f, r, h, high, tight) {
  const [yaw, peak, span, bend, wait, seed] = fanProfiles[j];
  const rise = ease(((f + 1) / 12.2 - wait) / (1 - wait));
  const turn = 0.19 * Math.sin(0.23 * f + j) + 0.19 * tight;
  const base = yaw + turn - 0.66 * bend;
  const phase = f * 0.183 + seed * 27 + j;
  const close = ease((f - 13.7) / 3.7);
  return (u, t, out) => {
    const x = 2 * u - 1;
    const g = Math.sin(3.7 * x + phase * 0.48);
    const rag =
      0.115 * Math.sin(7.4 * x + 0.9 * j + phase * 0.37) +
      0.083 * Math.sin(13 * x + phase * 0.48) +
      0.054 * Math.sin(21 * x + 0.6 * g + phase * 0.35);
    const rim =
      0.15 +
      (peak - 0.15) * (0.48 + 0.51 * Math.sqrt(Math.max(0, 1 - x * x)) + 0.118 * g + 0.74 * rag);
    const v = rise * t;
    const throat = 1 - 0.67 * Math.sin(Math.PI * Math.min(1, v) * 0.93);
    const wide = 0.76 + 0.2 * Math.cos(v * 5.4 + j) + 0.24 * throat;
    const ang =
      base + x * span * wide + v * (bend + 0.58 * Math.sin(3.45 * v + 0.84 * j)) + 0.12 * g * v;
    const height =
      Math.min(high ? 2.08 : 2.31, 0.035 + t * (0.18 + rise * (rim - 0.18))) +
      0.038 * Math.sin(6 * x + 6 * v + j) * t;
    const climb = height - close * Math.max(0, height - 1.39) * 0.39;
    const billow =
      0.11 * Math.cos(v * 7 + j) +
      0.085 * Math.sin(6 * x + v * 6 + phase) +
      0.048 * Math.sin(x * 13 - v * 3 + phase * 0.74);
    const curl = Math.max(0, climb - 1.38);
    const reach = 0.4 + 0.72 * Math.sin(Math.min(1.92, climb) * 1.32) + 0.23 * (1 - rise) * t;
    const open = Math.max(
      0.19,
      reach + billow + rag * t * t - 0.58 * curl * curl - 0.12 * tight * v - 0.18 * close * t * t
    );
    const skin = 1.08 * Math.sqrt(Math.max(0.02, 1 - ((climb - 1) / 1.065) ** 2));
    const merge = ease((f - 12) / 4.8);
    const rad = r * (open + merge * 0.91 * (skin - open));
    out.set(rad * Math.sin(ang), h * (climb - 1), rad * Math.cos(ang));
    return out;
  };
}
function bloodBeads() {
  const shape = new T.SphereGeometry(1, 12, 9);
  const P = shape.attributes.position;
  for (let j = 0; j < P.count; j++) {
    const y = P.getY(j),
      w = 0.82 + 0.27 * y;
    P.setXYZ(j, P.getX(j) * w, y - 0.24 * Math.pow(Math.max(0, -y), 2), P.getZ(j) * w);
  }
  shape.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    toneMapped: false,
    vertexShader: `
    varying vec3 E,N;
    void main(){
      mat3 m=mat3(instanceMatrix);
      vec3 n=normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      N=normalMatrix*m*n;
      vec4 view=modelViewMatrix*instanceMatrix*vec4(position,1.);
      E=-view.xyz;gl_Position=projectionMatrix*view;
    }`,
    fragmentShader:
      wetBlood +
      `
    varying vec3 N,E;
    void main(){
      gl_FragColor=vec4(ruby(normalize(N),normalize(E),.74,.82),1.);
      #include <colorspace_fragment>
    }`,
  });
  const m = new T.InstancedMesh(shape, mat, 112);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false;
  m.name = 'Envelope/Beads';
  m.count = 0;
  return m;
}

class Enclosure {
  constructor(host) {
    const group = (this.group = new T.Group());
    group.name = 'BloodBlink/Envelope';
    host.add(group);
    this.volume = bloodVolume();
    this.shell = fanMesh();
    this.beads = bloodBeads();
    group.add(this.volume, this.shell, this.beads);
    this.shadow = new SubmergedBody(group);
    this.liquid = new BurstStrands(group, 38, 24, 6);
    this.liquid.mesh.name = 'Envelope/Filaments';
    this.unit = new T.Object3D();
  }
  reset() {
    this.group.visible = false;
    this.data.envelopeOwner = '';
    this.data.envelopeFrame = '';
  }
  bead(p, dir, r, elongation) {
    if (r < 0.002 || this.beads.count === 112) return;
    const node = this.unit;
    node.position.copy(p);
    node.scale.set(r, r * elongation, r);
    node.quaternion.setFromUnitVectors(up, dir);
    node.updateMatrix();
    this.beads.setMatrixAt(this.beads.count++, node.matrix);
  }
  draw(fx, hit, f) {
    const { focus, enemy, pressure } = hit;
    const { group, shell, beads, liquid } = this;
    this.data = fx.view.canvas.dataset;
    this.data.envelopeOwner = String(enemy.id);
    this.data.envelopeFrame = String(f);
    group.visible = true;
    group.position.set(focus.x, focus.y, focus.z);
    this.shadow.draw(fx.view.dummies.get(enemy.id), group.position, f);
    group.userData.origin = group.position.toArray();
    group.userData.owner = enemy.id;
    group.userData.frame = f;
    const grow = ease((f + 0.8) / 11.1),
      tight = pressure;
    const height = enemy.h * 0.5;
    const radius = Math.max(enemy.r * 1.13, Math.min(height * 0.872, enemy.r + 0.58));
    const close = ease((f - 13.7) / 3.7);
    const width = radius * (1.21 - 0.17 * grow - 0.29 * tight - 0.08 * close);
    const high = (enemy.y || 0) > 5;
    const unit = Math.min(1.48, Math.max(0.56, radius));
    // Keep the open, asymmetric 11F crest. The continuous film closes
    // separately, without turning the moving sheets into an opaque ball.
    const fill = ease((f - 11) / 2.9),
      orbRadius = radius * (1.065 - 0.226 * tight);
    this.volume.visible = f > 11;
    this.volume.scale.set(orbRadius, height * (1.08 - 0.047 * tight), orbRadius);
    const u = this.volume.material.uniforms;
    u.clock.value = (f - 11) * 0.24;
    u.pinch.value = tight;
    u.filled.value = fill;
    const rnd = seedBloom;
    const waves = fanProfiles.map((_, j) => shapeOfFan(j, f, width, height, high, tight));
    const pt = V(),
      geo = shell.geometry,
      pos = geo.attributes.position;
    let cursor = 0;
    for (const point of waves) {
      for (let row = 0; row <= along; row++)
        for (let col = 0; col <= across; col++) {
          point(col / across, row / along, pt);
          pos.setXYZ(cursor++, pt.x, pt.y, pt.z);
        }
    }
    shell.material.uniforms.time.value = f;
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    beads.count = 0;
    liquid.begin();
    const foot = -height + 0.012,
      cap = height * (high ? 1.12 : 1.36);
    const eye = fx.view.camera.position.clone().sub(group.position).normalize();
    // Each tip is fed by its own crest. Its broad root necks down to an
    // elastic thread and a stretched bead. Secondary tears travel farther.
    for (let j = 0; j < 27; j++) {
      const k = 173 + 31 * j,
        i = j % 4,
        fan = waves[i];
      const x = 0.11 + 0.78 * rnd(k + 2),
        rise = 0.62 + 0.35 * rnd(k + 3);
      const origin = fan(x, rise, V());
      const dir = V(
        origin.x / width,
        0.35 + (origin.y / height) * 0.58,
        origin.z / width
      ).normalize();
      const side = V(dir.z, 0, -dir.x).normalize();
      const reveal = ease((f + 1 - 5 * rnd(k + 1)) / 5);
      if (!reveal) continue;
      const fade = 1 - 0.83 * ease((dir.dot(eye) - 0.38) / 0.55);
      const length =
        unit *
        (0.28 + 0.79 * rnd(k + 4) ** 1.6) *
        reveal *
        (1 - 0.36 * tight - 0.32 * close) *
        fade;
      const bend = (rnd(k + 5) - 0.5) * 0.95;
      const path = (t) => {
        const q = origin
          .clone()
          .addScaledVector(dir, length * t)
          .addScaledVector(side, length * (t * (1 - t) * bend + 0.19 * t));
        q.y = Math.min(
          cap,
          Math.max(foot, q.y + length * (0.4 * t - 0.3 * t * t) - close * t * 0.22 * unit)
        );
        return q;
      };
      const r =
        unit *
        (0.018 + 0.057 * rnd(k + 7) ** 1.13) *
        reveal *
        (1 - 0.24 * tight - 0.27 * close) *
        fade;
      if (r > 0.006)
        liquid.add(
          path,
          (u) =>
            r *
            (0.12 +
              1.29 * (1 - u) ** 5 +
              0.28 * Math.exp(-(((u - 0.91) / 0.13) ** 2)) +
              0.065 * Math.sin(k + 13 * u)),
          k
        );
      const end = path(1),
        aim = end.clone().sub(path(0.88)).normalize();
      this.bead(end, aim, r, 1.8);
      for (let m = 0; m < 3; m++) {
        const z = rnd(7 * k + m + 1),
          q = path(1.13 + z * 0.97);
        q.addScaledVector(side, length * (rnd(k + 11 + m) - 0.5) * 0.26);
        this.bead(q, aim, r * (0.18 + 0.33 * rnd(k + 17 + m)) * (1 - 0.38 * z), 1.3 + 0.65 * z);
      }
    }
    // Draw a few vascular connections from a fold to the torso or a leg.
    // No circular centreline. End points close on the body as it compresses.
    for (let j = 0; j < 8; j++) {
      const k = 57 + j * 61,
        fan = waves[j % 4];
      const origin = fan(0.12 + 0.74 * rnd(k), 0.42 + 0.41 * rnd(k + 1), V());
      const amount = ease((f - 3.4 - 3.1 * rnd(k + 4)) / 5.5);
      if (amount <= 0) continue;
      const end = V(
        origin.x * 0.13,
        Math.min(0.58 * height, origin.y + height * (rnd(k + 2) - 0.25) * 0.63),
        origin.z * 0.13
      );
      const path = (x) => {
        const t = x * amount,
          q = origin.clone().lerp(end, t);
        q.x += Math.sin(t * Math.PI) * width * 0.11;
        q.z += Math.sin(t * Math.PI) * width * 0.15 * Math.cos(k);
        q.y = Math.max(foot, q.y - height * 0.16 * Math.sin(t * Math.PI) * (1 - 0.72 * tight));
        return q;
      };
      liquid.add(
        path,
        (t) =>
          unit *
          (0.009 + 0.016 * tight) *
          (0.31 + 2.7 * (1 - t) ** 5 + 0.66 * t * t + 0.18 * Math.cos(t * 15 + j)),
        k
      );
    }
    liquid.end();
    beads.instanceMatrix.needsUpdate = true;
    group.updateMatrixWorld(true);
  }
  dispose() {
    this.group.removeFromParent();
    this.shadow.dispose();
    this.beads.dispose();
    for (const m of [this.volume, this.shell, this.liquid.mesh, this.beads]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.group.clear();
  }
}

// The pooled core renders the continuous liquid between the folded sheets.
// Optical thickness is greatest along the centre ray. Keep a red front skin
// over the target even where the outer splashes are completely separated.
function bloodVolume() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { clock: { value: 0 }, filled: { value: 0 }, pinch: { value: 0 } },
    vertexShader: `
     uniform float clock,pinch;
     varying vec3 loc,N,eye;
     vec3 distort(vec3 p){
       float x=sin(dot(p,vec3(5.,3.5,2.7))+clock);
       float z=sin(dot(p,vec3(-3.,5.,4.))+x*.75-clock*.8);
       float ripple=sin(dot(p,vec3(3.,-9.,5.))+1.1*z+clock*1.5);
       float dr=(.011*x+.006*z+.003*ripple)*(1.-pinch*.63);
       vec3 q=p*(1.+dr);
       q.x+=.009*x*(1.-p.y*p.y);
       q.z+=.007*ripple*(1.-p.y*p.y);
       q.y=mix(q.y,p.y,.83*p.y*p.y);
       return q;
     }
     void main(){
       loc=normalize(position);
       vec3 a=normalize(cross(loc,abs(loc.y)>.93?vec3(1,0,0):vec3(0,1,0)));
       vec3 b=cross(loc,a);
       vec3 da=distort(normalize(loc+a*.007))-distort(normalize(loc-a*.007));
       vec3 db=distort(normalize(loc+b*.007))-distort(normalize(loc-b*.007));
       N=normalMatrix*normalize(cross(da,db));\x20
       vec4 mv=modelViewMatrix*vec4(distort(loc),1.);
       eye=-mv.xyz;
       gl_Position=projectionMatrix*mv;
     }`,
    fragmentShader:
      wetBlood +
      `
     uniform float clock,filled,pinch;
     varying vec3 loc,N,eye;
     mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
     vec3 sweep(vec3 p,vec3 axis,float a){
       return p*cos(a)+cross(axis,p)*sin(a)+axis*dot(axis,p)*(1.-cos(a));
     }
     // Differential rotation on a sphere transports pigment. Both vortices
     // pull the same continuous field; there is no UV seam or frame noise.
     vec3 surfaceFlow(vec3 p,float t){
       p.xz=spin(.58*t+.73*p.y)*p.xz;
       p.yz=spin(.29*t-.46*p.x)*p.yz;
       vec3 a=normalize(vec3(.64,.26,-.8)),b=normalize(vec3(-.85,-.51,.37));
       p=sweep(p,a,(1.33+.83*t)*exp(-3.85*(1.-dot(a,p))));
       p=sweep(p,b,-(1.53+.65*t)*exp(-3.15*(1.-dot(b,p))));
       return p;
     }
     void main(){
       vec3 p=normalize(loc),n=normalize(N),view=normalize(eye);
       vec3 f=surfaceFlow(p,clock);
       vec3 a=sin(3.9*f.zxy+1.21*f.yzx+vec3(1.15,3.84,-.35));
       vec3 b=sin(5.6*f.yzx+1.53*a.zxy-.82*a+vec3(.3,2.87,1.23));
       vec3 c0=cos(9.2*f+2.63*b+1.1*a.yzx);
       float ripple=sin(dot(f,vec3(13.2,5.3,-7.5))+3.4*c0.x+1.8*b.z);
       float flow=dot(a,vec3(.26,.23,-.14))+dot(b,vec3(.18,.17,-.21))
                 +.10*c0.y+.065*c0.z+.03*ripple;
       float dense=smoothstep(-.32,.34,flow);
       float adv=.42*flow+.08*b.x;
       float crest=filled*2.67-1.29-p.y-adv*(1.-filled*.91);
       float liquid=smoothstep(-.19,.22,crest);
       float crease=1.-smoothstep(.0,.025+.58*fwidth(flow),abs(flow-.11));
       float seam=1.-smoothstep(.0,.013+.5*fwidth(flow),abs(flow+.037));
       float glint=pow(max(0.,.5+.5*c0.x),5.)*(.6+.4*ripple);
       float meniscus=1.-smoothstep(0.,.073,abs(crest));
       // A narrow band of reflected light moves along the thick/thin
       // interface. Optical depth varies broadly even across the front.
       vec3 wine=mix(vec3(.48,.0017,.019),vec3(.022,.0002,.003),dense);
       vec3 c=wine+(.60+.38*glint)*ruby(n,view,.96,b.x);
       float foam=pow(.5+.5*sin(c0.x*1.45+a.z*2.13+b.y*1.47),4.);
       c+=vec3(.43,.012,.020)*(.72*crease+.29*glint+.53*meniscus+.26*seam);
       c+=vec3(1.1,.73,.65)*(glint*crease+.25*meniscus*glint+.53*seam*foam);
       // The strongest wet highlights skim the swirls; the silhouette
       // only receives the much smaller displacement in the vertex stage.
       vec3 refl=reflect(-view,n);
       float strip=dot(refl,normalize(vec3(.22,.96,.19)))+.21*flow+.088*ripple;
       float skim=1.-smoothstep(.0,.047+fwidth(strip)*.47,abs(strip-.77));
       c+=vec3(1.26,.69,.68)*skim*(.23+.77*foam);
       // Leave travelling windows between dense folds, keeping pigment
       // in the thinnest part as well as over the trapped body.
       float thin=1.-smoothstep(-.36,-.025,flow+.071*b.y);
       float optical=.68+.241*dense-.209*thin+.045*b.y+.021*pinch+.048*crease;
       float alpha=gl_FrontFacing?clamp(optical,.46,.956):.35+.42*dense;
       if(!gl_FrontFacing)c*=.53;
       if(liquid<.002)discard;
       gl_FragColor=vec4(c,liquid*alpha);
       #include <colorspace_fragment>
     }`,
  });
  const m = new T.Mesh(new T.SphereGeometry(1, 72, 48), material);
  m.name = 'Envelope/Liquid body';
  m.renderOrder = 6.4;
  m.frustumCulled = false;
  return m;
}

// Use the attacker's own body meshes, without copying the floor marker,
// label or surrounding targets. These instances borrow their geometries.
class SubmergedBody {
  constructor(parent) {
    this.root = new T.Group();
    this.root.name = 'Envelope/Body shadow';
    this.root.renderOrder = 7;
    parent.add(this.root);
    this.ink = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      toneMapped: false,
      uniforms: { density: { value: 0 } },
      vertexShader: `
       varying vec3 normalEye,ray;
       void main(){
         vec4 p=modelViewMatrix*vec4(position,1.);
         normalEye=normalMatrix*normal;ray=-p.xyz;
         gl_Position=projectionMatrix*p;
       }`,
      fragmentShader: `
       varying vec3 normalEye,ray;
       uniform float density;
       void main(){
         float grazing=1.-abs(dot(normalize(normalEye),normalize(ray)));
         float sheen=smoothstep(.52,.94,grazing);
         vec3 ink=mix(vec3(.007,.00015,.0014),vec3(.35,.008,.027),sheen);
         gl_FragColor=vec4(ink,density*(.89+.11*sheen));
         #include <colorspace_fragment>
       }`,
    });
  }
  draw(dummy, center, f) {
    const group = this.root;
    group.visible = !!dummy?.root.visible && f >= 12;
    if (!group.visible) return;
    const parts = dummy.root.children.filter((m) => m.isMesh && m.material === dummy.material);
    group.position.copy(dummy.root.position).sub(center);
    group.quaternion.copy(dummy.root.quaternion);
    group.scale.copy(dummy.root.scale);
    this.ink.uniforms.density.value = 0.55 * ease((f - 11) / 3);
    let i = 0;
    for (const part of parts) {
      let m = group.children[i++];
      if (!m) {
        m = new T.Mesh(part.geometry, this.ink);
        m.renderOrder = 7;
        m.frustumCulled = false;
        group.add(m);
      }
      m.geometry = part.geometry;
      m.visible = part.visible;
      m.position.copy(part.position);
      m.quaternion.copy(part.quaternion);
      m.scale.copy(part.scale);
    }
    for (; i < group.children.length; i++) group.children[i].visible = false;
  }
  dispose() {
    this.root.removeFromParent();
    this.root.clear();
    this.ink.dispose();
  }
}

// Peripheral cues use their own buffers. All coordinates here are local
// to the approved contact volume, so no animation pose or hit is changed.
class Inflow {
  constructor(parent) {
    this.root = new T.Group();
    this.root.name = 'Envelope/Inflow';
    parent.add(this.root);
    this.fog = new BurstMist(this.root, 85);
    this.pins = new BurstSparks(this.root, 145);
    this.stems = new BurstStrands(this.root, 22, 12, 5);
    this.pins.mesh.renderOrder = 29;
  }
  draw(fx, hit, f) {
    const { enemy, pressure } = hit;
    const { pins, fog, stems } = this;
    const H = enemy.h * 0.5,
      S = Math.max(0.52, Math.min(1.46, H * 0.63 + enemy.r * 0.82));
    const r = Math.max(enemy.r * 1.13, Math.min(H * 0.872, enemy.r + 0.58));
    const fade = (lo, hi) => ease((f - lo) / (hi - lo)),
      noise = seedBloom;
    const rising = 1 - fade(6, 11),
      pull = fade(11, 15),
      sink = 1 - fade(15, 18);
    const tall = (enemy.y || 0) > 5;
    pins.begin();
    fog.n = 0;
    stems.begin();
    pins.mesh.material.uniforms.h.value = (fx.view.canvas.height || 432) * 0.5;
    // Wisps gather underneath, rolling up into the rising jets. Airborne
    // targets keep the whole effect in the air, never on a false floor.
    if (rising > 0) {
      for (let j = 0; j < 78; j++) {
        const k = 97 + 23 * j,
          u = (f + 1 - 4.3 * noise(k)) / (6.1 + 4.3 * noise(k + 2));
        if (u < 0 || u > 1) continue;
        const a = j * 2.39996 + u * (0.58 + noise(k + 9)),
          dr = S * (0.18 + 0.97 * noise(k + 1)) * (0.66 + 0.76 * u - 0.75 * u * u);
        const height = -H + S * (0.032 + u * u * (0.17 + 0.69 * noise(k + 6)));
        const pt = V(Math.sin(a) * dr, height, Math.cos(a) * dr);
        fog.add(
          pt,
          S * (0.23 + 0.39 * noise(k + 3)) * (1.1 - 0.55 * u),
          (0.25 + 0.2 * noise(k + 5)) * Math.sin(Math.PI * u) * rising,
          noise(k + 7),
          u * 1.55
        );
        if (j % 3 === 0)
          pins.add(
            pt,
            [2.7, 0.13, 0.07],
            S * (0.023 + 0.044 * noise(k + 11)),
            0.87 * rising * Math.sin(Math.PI * u)
          );
      }
    }
    if (pull > 0) {
      // Separate groups sweep in at different heights rather than tracing
      // one perimeter. The droplets taper with the direction of travel.
      for (let j = 0; j < 19; j++) {
        const k = 461 + j * 47,
          a = j * 2.39996 + 0.31 * noise(k + 2);
        const age = (f - 11 - 1.66 * noise(k + 4)) / (4.64 + noise(k + 8) * 1.81);
        if (age < 0 || age >= 1) continue;
        const lat = (noise(k + 5) - 0.45) * (tall ? 1.33 : 1.66);
        const scale = S * (0.36 + 0.94 * noise(k + 7));
        const radius = r * (1.065 - 0.226 * pressure) * Math.sqrt(1 - lat * lat);
        const pos = (u) => {
          const q = Math.max(0.0, age - (1 - u) * (0.23 + 0.19 * noise(k + 10)));
          const d = 1 - q,
            theta = a + 0.58 * d * d;
          const R = radius + 0.027 + scale * d ** 1.55;
          return V(
            R * Math.cos(theta),
            H * lat + 0.14 * S * Math.sin(q * 3.14) * d,
            R * Math.sin(theta)
          );
        };
        const alpha = Math.sin(age * Math.PI) ** 0.7;
        const size = S * (0.009 + 0.015 * noise(k + 3)) * alpha;
        if (age > 0.02)
          stems.add(
            pos,
            (u) =>
              size *
              (0.08 + 0.39 * u + 0.96 * Math.exp(-(((u - 0.9) / 0.12) ** 2))) *
              Math.sin(Math.PI * u) ** 0.4,
            k
          );
        const point = pos(1);
        pins.add(point, [3.6, 0.63, 0.29], S * (0.055 + 0.035 * noise(k + 11)), alpha);
        for (let i = 0; i < 3; i++) {
          const v = pos(0.52 + 0.15 * i);
          v.y += S * 0.08 * (noise(k + 12 + i) - 0.5);
          pins.add(v, [2.2, 0.035, 0.045], 0.045 * S, 0.64 * alpha);
        }
      }
      // Small moving catches of light skim the surface and go dark before
      // the existing strike. The brightest, central flash belongs to 18F.
      for (let j = 0; j < 7; j++) {
        const k = 421 + 251 * j,
          u = (f - 11) / 7,
          a = j * 2.39996 + u * 1.84;
        const height = 0.73 * Math.sin(j * 1.3 + 0.89 * u),
          R = r * (1.09 - 0.212 * pressure) * Math.sqrt(1 - height * height);
        const p = V(Math.sin(a) * R, H * height, Math.cos(a) * R);
        const spread = Math.exp(-(((u - 0.27 - 0.48 * noise(k)) / 0.17) ** 2)) * sink;
        pins.add(p, [3.4, 0.75, 0.58], 0.14 * S, spread);
        pins.add(p, [2.1, 0.06, 0.12], 0.45 * S, 0.3 * spread);
      }
    }
    pins.end();
    fog.end();
    stems.end();
  }
  dispose() {
    this.root.removeFromParent();
    this.fog.dispose?.();
    this.root.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    this.root.clear();
  }
}
