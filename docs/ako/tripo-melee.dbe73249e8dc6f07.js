import { actionOf, traitsOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { gltf, collection } from '/docs/ako/asset-library.5637fbac6f498b36.js';
import { visibleHitEnemies } from '/docs/ako/geometry.56b6da59b7253094.js';

const zero = () => new T.Vector3(),
  X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0);
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => {
  const s = clamp(t);
  return s * s * (3 - 2 * s);
};
const RAIL = 16;
export function loadMeleeForms(page) {
  const action = actionOf(page);
  if (action !== 'rotation' && action !== 'ranged.5' && !traitsOf(action).melee) return null;
  return collection('TripoMelee', () =>
    gltf('TripoMelee').then(({ scene }) => {
      const bank = {};
      for (const name of ['burst', 'crest', 'tail', 'geyser', 'shard']) {
        const mesh = scene.getObjectByName(name);
        if (!mesh?.geometry.attributes.uv || !mesh.material.map?.image)
          throw new Error('Missing melee surface ' + name);
        bank[name] = { geometry: mesh.geometry, map: mesh.material.map };
      }
      return bank;
    })
  );
}

// Use the Studio base colour below a stepped coat. Thin white highlights
// retain their local UV as the liquid stretches. No wall-clock noise.
const vert = `
  uniform float phase;
  varying vec3 vN,vP,vLocal;
  varying vec2 vUV;
  #ifdef BEND
    uniform vec3 rail[17],inward[17];
    uniform float depth;
  #endif
  void main(){
    vUV=uv; vLocal=position;
    vec3 p=position,n=normal;
    #ifdef BEND
      float u=clamp(p.x+.5,0.,1.);
      float f=u*16.;
      int i=min(int(f),15);
      float a=f-float(i);
      vec3 origin=mix(rail[i],rail[i+1],a);
      vec3 dir=mix(inward[i],inward[i+1],a);
      vec3 tangent=normalize(rail[i+1]-rail[i]+vec3(.0000001));
      vec3 binormal=normalize(cross(tangent,dir)+vec3(.0000001));
      float taper=sin(3.14159265*u);
      #ifdef TAIL
        float width=.19+.81*smoothstep(0.,.2,u);
        p=origin+dir*(p.y*.97+.19)*width+binormal*depth*width*p.z;
      #else
        p=origin+dir*(.51+.68*p.y)*(.74+.26*taper)+binormal*depth*p.z;
      #endif
      n=tangent*n.x*.25+normalize(dir+vec3(.0000001))*n.y+binormal*n.z;
    #endif
    #ifdef PLUME
      float h=clamp(p.y,0.,1.);
      float spin=(.44-.86*phase)*h;
      p.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xz;
      p.x+=h*h*(.18+.16*phase)-.096*sin(6.283*h-1.6*phase)*smoothstep(0.,.24,h);
      p.z+=.138*sin(5.8*h)*smoothstep(.05,.73,h);
      p.xz*=1.+.12*sin(h*6.28-phase*5.)*h;
    #endif
    #ifdef IMPACT
      p.xy*=1.+.35*phase*dot(p.xy,p.xy);
      p.z+=phase*(.22-dot(p.xy,p.xy));
    #endif
    #ifdef USE_INSTANCING
      p=(instanceMatrix*vec4(p,1.)).xyz;
      mat3 basis=mat3(instanceMatrix);
      n=basis*(n/max(vec3(.0000001),vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
    #endif
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vN=normalize(normalMatrix*n); vP=mv.xyz;
    gl_Position=projectionMatrix*mv;
  }`;
const frag = `
  uniform sampler2D dye;
  uniform float phase,alpha;
  varying vec3 vN,vP,vLocal;
  varying vec2 vUV;
  void main(){
    vec3 base=texture2D(dye,vUV).rgb;
    vec3 normalEye=normalize(vN);
    vec3 eye=normalize(-vP);
    float side=abs(dot(normalEye,eye));
    float lit=dot(normalEye,normalize(vec3(-.48,.74,.47)));
    float band=smoothstep(.01,.105,lit+.22*base.r);
    float gleam=smoothstep(.93,.986,dot(normalEye,normalize(vec3(-.31,.49,.81))));
    float lacquer=smoothstep(.065,.74,base.r);
    vec3 dark=mix(vec3(.054,.0002,.0035),vec3(.245,.0006,.009),lacquer);
    vec3 red=mix(vec3(.44,.0009,.014),vec3(.94,.011,.045),lacquer);
    vec3 col=mix(dark,red,band*.82);
    col=mix(col,base*vec3(1.04,.42,.55),.32);
    col+=vec3(.46,.015,.033)*(1.-smoothstep(.06,.21,side));
    col+=vec3(.94,.52,.43)*max(gleam,smoothstep(.27,.78,base.g));
    float opacity=alpha;
    #ifdef BEND
      opacity*=smoothstep(-.5,-.36,vLocal.x);
      col+=vec3(.23,.009,.018)*smoothstep(.63,.77,lit);
      float silver=1.-smoothstep(.009,.045,abs(vLocal.y-.08-.152*vLocal.x));
      col+=vec3(.84,.244,.18)*silver*(.4+.6*lacquer);
      #ifdef TAIL
        col+=vec3(.27,.004,.012)*(.8+.2*lit);
      #endif
    #endif
    #ifdef PLUME
      float strip=1.-smoothstep(.014,.074,abs(vLocal.y-.86*phase-.13));
      float flow=sin(16.*vLocal.y+26.*vLocal.x+9.*vLocal.z-7.*phase);
      float pearl=smoothstep(.97,1.,flow)*smoothstep(.54,.87,abs(lit));
      col*=.74+.22*flow;
      col+=vec3(.43,.017,.02)*strip+vec3(.97,.42,.32)*pearl;
      float jet=vLocal.x*39.+vLocal.z*26.+vLocal.y*9.-phase*4.1;
      float veil=sin(jet+1.15*sin(15.*vLocal.y-phase*4.));
      float wisp=smoothstep(.81,.995,veil);
      col+=vec3(.65,.069,.038)*wisp*lacquer;
      col+=vec3(.85,.56,.51)*smoothstep(.965,.999,veil)*smoothstep(.52,.98,flow);
      opacity*=1.-smoothstep(.64,.99,vLocal.y)*(.5-.5*veil);
    #endif
    #ifdef IMPACT
      float r=length(vLocal.xy);
      opacity*=smoothstep(phase*.35-.085,phase*.35+.055,r);
      col+=vec3(.54,.08,.026)*smoothstep(.26,.45,r)*(1.-phase);
    #endif
    if(opacity<.014)discard;
\x20\x20\x20\x20
    float trim = smoothstep(.048,.66,min(base.g,base.b));
    #if defined(BEND)
      float edgeGlint = (.47+.53*trim)*smoothstep(.68,.99,silver);
      trim = max(trim,edgeGlint);
    #endif
    col = mix(col, vec3(1.43,1.15,1.15),trim);
    gl_FragColor=vec4(col,opacity);
    #include <colorspace_fragment>
  }`;
function makeMesh(form, name) {
  const sweep = name === 'tail' || name === 'crest',
    instanced = name === 'shard';
  const flags = {
    tail: { BEND: 1, TAIL: 1 },
    crest: { BEND: 1 },
    geyser: { PLUME: 1 },
    burst: { IMPACT: 1 },
    shard: {},
  };
  const uniforms = { dye: { value: form.map }, phase: { value: 0 }, alpha: { value: 1 } };
  if (sweep) {
    uniforms.rail = { value: Array.from({ length: RAIL + 1 }, zero) };
    uniforms.inward = { value: Array.from({ length: RAIL + 1 }, zero) };
    uniforms.depth = { value: 0 };
  }
  const material = new T.ShaderMaterial({
    defines: flags[name],
    vertexShader: vert,
    fragmentShader: frag,
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
    depthWrite: false,
  });
  const m = instanced
    ? new T.InstancedMesh(form.geometry, material, 32)
    : new T.Mesh(form.geometry, material);
  if (instanced) {
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.count = 0;
  }
  m.name = 'StudioMelee/' + name;
  m.frustumCulled = false;
  m.renderOrder = name === 'burst' ? 5 : 4;
  return m;
}
function railPoint(attr, t, j, out, spare) {
  const n = attr.count / 2 - 1;
  const value = clamp(t) * n,
    i = Math.min(n - 1, Math.floor(value));
  return out
    .fromBufferAttribute(attr, 2 * i + j)
    .lerp(spare.fromBufferAttribute(attr, 2 * i + 2 + j), value - i);
}
export class StudioMelee {
  constructor(parent, bank) {
    this.bank = bank;
    this.root = new T.Group();
    this.root.name = 'Studio melee liquid';
    parent.add(this.root);
    this.pools = {};
    this.counts = {};
    this.dummy = new T.Object3D();
  }
  begin() {
    for (const [key, list] of Object.entries(this.pools)) {
      for (let i = 0; i < this.counts[key]; i++) list[i].visible = false;
      this.counts[key] = 0;
    }
  }
  take(key, t, alpha) {
    if (!this.pools[key]) {
      this.pools[key] = [];
      this.counts[key] = 0;
    }
    const i = this.counts[key]++;
    let m = this.pools[key][i];
    if (!m) {
      m = makeMesh(this.bank[key], key);
      this.root.add(m);
      this.pools[key].push(m);
    }
    const u = m.material.uniforms;
    m.visible = true;
    u.phase.value = t;
    u.alpha.value = clamp(alpha);
    return m;
  }
  // The rail follows the final, corrected ribbon. Its inward axis is
  // interpolated from the two vertices whose UV ordinates are -.24 and 1.
  sweep(fx, state) {
    const action = state.p.actionId,
      tail = action === 'melee.4';
    const active = fx.melee.pool.filter((m) => m.visible);
    const work = tail ? active.slice(-1) : active;
    const spare = zero();
    for (const stroke of work) {
      const { life, span, seed } = stroke.userData;
      if (life < 0.04 || span < (tail ? 0.44 : 0.09)) continue;
      const attr = stroke.geometry.attributes.position;
      const count = action === 'melee.3' && span > 1.5 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const range = tail
          ? [Math.max(0, 1 - 2.82 / span), 1]
          : action === 'melee.3'
            ? k
              ? [0.55, 0.87]
              : [0.22, 0.41]
            : action === 'melee.2'
              ? [0.12, 0.91]
              : [0.22, 0.88];
        const t = 1 - life;
        const m = this.take(tail ? 'tail' : 'crest', t, life * (action === 'melee.3' ? 0.78 : 0.94));
        const u = m.material.uniforms;
        const factor =
          (tail ? 0.92 : action === 'melee.3' ? 0.79 : action === 'melee.2' ? 1.14 : 0.98) * (0.54 + 0.46 * life);
        for (let i = 0; i <= RAIL; i++) {
          const f = range[0] + ((range[1] - range[0]) * i) / RAIL;
          const origin = railPoint(attr, f, 0, u.rail.value[i], spare);
          const inner = railPoint(attr, f, 1, u.inward.value[i], spare)
            .sub(origin)
            .multiplyScalar(1 / 1.24);
          origin.addScaledVector(inner, 0.24);
          if (tail) origin.addScaledVector(inner, 0.16 * (1 - i / RAIL));
          inner.multiplyScalar(factor);
          if (i > 1 && i < RAIL && i % 2 === 0) {
            const release = (0.5 + 0.5 * Math.sin(seed + i * 13.6)) * 1.12 + 0.6;
            fx.particles.spray.emit(
              origin,
              inner.x * release,
              inner.y * release - 0.18 * t,
              inner.z * release,
              (0.017 + 0.026 * Math.abs(Math.cos(i * 4 + seed))) * life,
              0.89 * life,
              0.95
            );
          }
        }
        u.depth.value =
          Math.min(0.13, span * 0.12) * (tail ? 0.87 : action === 'melee.3' ? 0.51 : 0.74) * life;
        m.userData = { seed, part: k, span };
      }
    }
  }
  hits(fx, s) {
    const targets = visibleHitEnemies(s);
    if (!targets.size || s.done) return;
    const cam = fx.view.camera;
    for (const [i, e] of s.enemies.entries()) {
      if (!targets.has(e.id)) continue;
      const tick = s.contact?.first?.get(e.id) ?? s.form?.latest ?? s.attack?.frame;
      const dt = s.f - tick;
      if (!Number.isFinite(dt) || dt < 0 || dt >= 6) continue;
      const t = dt / 6,
        start = ease((dt + 0.24) / 1.82),
        fade = 1 - ease((dt - 1.42) / 4.55);
      const m = this.take('burst', t, 0.94 * fade);
      const h = Math.min(e.h * 0.8, Math.max(e.h * 0.29, s.form?.altitude ?? 1.02));
      const contact = fx.hitLight.centers.get(e.id);
      if (contact) m.position.copy(contact);
      else m.position.set(e.x, h + (e.y ?? 0), e.z);
      m.position.addScaledVector(
        zero().subVectors(cam.position, m.position).normalize(),
        e.r * 1.12 + 0.034
      );
      m.quaternion.copy(cam.quaternion);
      m.rotateZ(0.46 + i * 2.4 + tick * 0.23 + 0.22 * t);
      m.rotateY(0.19 * Math.cos(i * 11 + tick));
      const radius =
        (s.p.actionId === 'melee.5' && tick < 51 ? 0.64 : 1) *
        (0.57 + 0.47 * start + 0.13 * t) *
        (0.92 + 0.05 * Math.cos(i * 7.1)) *
        (s.p.actionId === 'melee.4' ? 0.86 : 1);
      m.scale.set(radius, radius * 0.77, radius * 0.25);
      m.userData = { target: e.id, tick };
    }
  }
  // Ground debris starts at the sampled contact, not the current grip.
  debris(base, dt, strength, seed) {
    if (dt < 0 || dt >= 8) return;
    const u = (dt + 0.54) / 8;
    const fade = 1 - ease((u - 0.43) / 0.57);
    const m = this.take('shard', u, fade * 0.98);
    m.count = 0;
    const d = this.dummy;
    const n = seed === 17 ? 7 : seed === 20 ? 13 : 9;
    const v = zero();
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + seed * 0.19;
      const delay = 0.044 * (i % 3);
      const t = clamp((u - delay) / (1 - delay));
      if (t <= 0) continue;
      const amp = 0.5 + 0.5 * Math.sin(19.2 * i + seed);
      const rise = strength * (0.12 + 0.51 * amp);
      const reach = strength * (0.32 + 0.45 * (0.5 + 0.5 * Math.cos(13 * i + seed)));
      const r = reach * t * (1.78 - 0.78 * t);
      const y = 4 * t * (1 - t) * rise;
      const speed = reach * (1.78 - 1.56 * t);
      v.set(Math.sin(a) * speed, 4 * (1 - 2 * t) * rise, Math.cos(a) * speed).normalize();
      d.quaternion.setFromUnitVectors(X, v);
      d.rotateX(a + 1.65 * t);
      const len = strength * (0.14 + 0.26 * amp) * (0.45 + 0.55 * ease(t * 5)) * (1 - 0.79 * t);
      d.scale.set(len, len * 0.27, len * 0.22);
      d.position.copy(base);
      d.position.x += Math.sin(a) * r;
      d.position.z += Math.cos(a) * r;
      d.position.y = Math.max(base.y + y, len * 0.54 + 0.014);
      d.updateMatrix();
      m.setMatrixAt(m.count++, d.matrix);
    }
    m.userData = { seed, base: base.toArray() };
    m.instanceMatrix.needsUpdate = true;
  }
  geyser(base, w, h, t, alpha, index, particles) {
    const rise = ease(t / 0.26),
      fall = ease((t - 0.39) / 0.61);
    const m = this.take('geyser', t, alpha * (1 - 0.35 * fall));
    const width = w * (0.22 + 0.42 * rise) * (1 - 0.43 * fall);
    const height = h * (0.085 + 0.84 * rise) * (1 - 0.84 * fall);
    m.position.copy(base);
    m.quaternion.setFromAxisAngle(Y, index * 2.39996 + 0.19 + 0.46 * rise + 0.16 * fall);
    m.rotateZ([-0.075, 0.045, -0.038, 0.086][index] * rise);
    m.scale.set(width, height, width * 0.68);
    m.userData = { index };
    if (t > 0.065 && t < 0.82) {
      const beads = this.take('shard', t, alpha * (1 - ease((t - 0.46) / 0.36)));
      const d = this.dummy,
        axis = zero();
      beads.count = 0;
      beads.userData = { seed: 100 + index };
      for (let i = 0; i < 12; i++) {
        const angle = index * 1.67 + i * 2.4,
          amp = 0.5 + 0.5 * Math.sin(17 * i + index);
        const u = clamp((t - 0.022 * (i % 6)) / 0.76);
        if (!u || u === 1) continue;
        const r = w * (0.088 + 0.59 * u) * (0.55 + 0.45 * amp);
        const lift = h * (0.28 + 0.79 * Math.abs(Math.sin(9.14 * i + index))) * 4 * u * (1 - u);
        d.position.set(r * Math.sin(angle), lift, r * Math.cos(angle)).add(base);
        axis.set(Math.sin(angle) * 0.53, 3 * (1 - 2 * u), Math.cos(angle) * 0.53).normalize();
        d.quaternion.setFromUnitVectors(X, axis);
        d.rotateX(angle + 2 * u);
        const size = (0.085 + 0.18 * amp) * (1 - u * 0.67) * ease(u * 5);
        d.scale.set(size, size * 0.25, size * 0.25);
        d.updateMatrix();
        beads.setMatrixAt(beads.count++, d.matrix);
      }
      beads.instanceMatrix.needsUpdate = true;
    }
    // Diffuse the rising tip into droplets; each stem retains its own local age.
    for (let j = 0; j < 27; j++) {
      const a = j * 2.39996 + index;
      const f = clamp((t - (0.11 * (j % 4)) / 3) / 0.86);
      const r = w * (0.036 + 0.31 * f) * (0.67 + 0.33 * Math.sin(j * 17));
      const y = h * (0.32 + 0.7 * Math.abs(Math.sin(8.85 * j + index))) * 4 * f * (1 - f);
      if (f > 0 && f < 1)
        particles.spray.emit(
          base,
          Math.sin(a) * r,
          y,
          Math.cos(a) * r,
          (0.02 + 0.047 * Math.pow(Math.abs(Math.sin(j * 91)), 5)) * (1 - f * 0.5),
          alpha * (1 - f * f),
          0.89
        );
    }
  }
  paint(fx, s, frameAt) {
    const action = s.p.actionId;
    if (!traitsOf(action).melee) return;
    this.sweep(fx, s);
    this.hits(fx, s);
    if (!frameAt || !traitsOf(action).shattersFloor) return;
    const a = s.p.attacks[0];
    const frames = action === 'melee.5' ? a.ticks : [action === 'melee.1' ? a.frame : 17];
    for (const [i, f] of frames.entries()) {
      // Keep the crystals at the original floor point, but wait for their
      // storyboard cue. The 17F drag and the 27F lift do not spawn a second hit.
      const emission = action === 'melee.3' || action === 'melee.1' ? s.p.cuts[2] : f;
      const age = s.f - emission;
      if (age < 0 || age >= 8) continue;
      const point = fx.melee.sample(fx, s, frameAt, f - 1, f, false).at(-1)?.point;
      if (point)
        this.debris(
          point.clone().setY(0.032),
          age,
          action === 'melee.1' ? 1.25 : action === 'melee.3' ? 0.72 : i === 2 ? 1.08 : 0.79,
          f
        );
    }
  }
  dispose() {
    for (const pool of Object.values(this.pools))
      for (const m of pool) {
        m.material.dispose();
        if (m.isInstancedMesh) m.dispose();
      }
    this.root.removeFromParent();
  }
}
