import { localMesh, releaseLocal } from '/docs/ako/runtime/owned-visuals.311a35030215a51a.js';
// 사라질 때 떠난 자리에 하나만 남는 몸 모양 잔상(65차). 사라지던 자세 그대로 핏빛 실루엣이 멈춰 있다가, 그 자리에서 안개로 풀려 흩어진다.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const rnd = (i) => {
  const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return q - Math.floor(q);
};
// 생기는 프레임, 또렷한 동안, 풀리는 동안, 안개가 남는 동안, 안개 덩이 수
const BORN = 1,
  SOLID = 4,
  MELT = 8,
  FOG = 17,
  PUFFS = 230;
export const LAST = BORN + SOLID + FOG;
const noise = `vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
vec3 n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function skin() {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { melt: { value: 0 }, alpha: { value: 1 }, seed: { value: 0 } },
    vertexShader: `varying vec3 n,e,w;uniform float melt,seed;${noise}
    #include <common>
    #include <morphtarget_pars_vertex>
    #include <skinning_pars_vertex>
    void main(){
    #include <beginnormal_vertex>
    #include <morphinstance_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    vec4 q=modelMatrix*vec4(transformed,1.);w=q.xyz;vec3 N=normalize(mat3(modelMatrix)*objectNormal);
    vec3 d=n3(q.xyz*4.2+seed+vec3(0.,-melt*1.2,0.))-.5;q.xyz+=(d*.55+N*.05+vec3(0.,.07,0.))*melt*melt;
    n=mat3(viewMatrix)*N;vec4 p=viewMatrix*q;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,e,w;uniform float melt,alpha,seed;${noise}
    void main(){vec3 N=normalize(n),D=normalize(e);if(dot(N,D)<0.)N=-N;float f=1.-abs(dot(N,D)),up=dot(N,normalize(vec3(-.30,.74,.60)));
    float m=.6*n3(w*7.+seed).x+.4*n3(w*17.+seed).y,a=alpha*(1.-smoothstep(m*.75,m*.75+.30,melt));if(a<.012)discard;
    vec3 c=mix(vec3(.030,.0004,.002),vec3(.20,.002,.008),smoothstep(-.4,.9,up))+vec3(.85,.022,.040)*pow(f,2.8)+vec3(.30,.03,.03)*smoothstep(.90,.99,up);
    gl_FragColor=vec4(mix(c,vec3(.34,.006,.018),melt*.7),a);
    #include <colorspace_fragment>
    }`,
  });
}
export class Fog {
  // 가장자리가 없는 안개 덩이. 한 번에 그린다
  constructor(group, max) {
    this.max = max;
    const g = (this.g = new T.BufferGeometry());
    for (const [k, s] of [
      ['position', 3],
      ['puff', 4],
    ])
      g.setAttribute(
        k,
        new T.BufferAttribute(new Float32Array(max * s), s).setUsage(T.DynamicDrawUsage)
      );
    const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { high: { value: 600 } },
        vertexShader: `attribute vec4 puff;varying vec4 k;uniform float high;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(900.,puff.x*high*.5*projectionMatrix[1][1]/max(.1,-p.z));k=puff;}`,
        fragmentShader: `varying vec4 k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;vec2 s=q*1.7+k.z*37.;s+=.6*vec2(v(s*1.3+k.w),v(s*1.3+9.-k.w));float d=.60*v(s)+.28*v(s*2.3)+.12*v(s*5.1),a=k.y*(1.-smoothstep(.15,1.,r))*smoothstep(.24,.74,d);if(a<.004)discard;
        vec3 c=mix(vec3(.10,.0012,.006),vec3(.52,.012,.030),smoothstep(.35,.75,d)*(.55+.45*(-q.y)));gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
        }`,
      }),
      size = new T.Vector2(),
      o = (this.o = new T.Points(g, m));
    o.name = 'Afterimage fog';
    o.frustumCulled = false;
    o.renderOrder = 30;
    o.onBeforeRender = (r) => {
      m.uniforms.high.value = r.getDrawingBufferSize(size).y;
    };
    group.add(localMesh(this, o));
    this.n = 0;
  }
  dispose() {
    releaseLocal(this);
  }
  add(p, size, alpha, seed, time) {
    if (this.n >= this.max || alpha < 0.006) return;
    const i = this.n++;
    this.g.attributes.position.setXYZ(i, p.x, p.y, p.z);
    this.g.attributes.puff.setXYZW(i, size, alpha, seed, time);
  }
  end() {
    for (const k of ['position', 'puff']) {
      const a = this.g.attributes[k];
      a.clearUpdateRanges();
      if (this.n > 0 && this.n < a.count) a.addUpdateRange(0, this.n * a.itemSize);
      a.needsUpdate = true;
    }
    this.g.setDrawRange(0, this.n);
    this.o.visible = this.n > 0;
  }
}
export class Ghosts {
  constructor(group, model, meshes) {
    Object.assign(this, { model, meshes, sets: {} });
    const mat = (this.mat = skin()),
      depth = (this.depth = skin());
    depth.colorWrite = false;
    // 깊이를 먼저 그려 옷 안쪽이 비쳐 겹치지 않게 한다
    this.parts = meshes.flatMap((m) =>
      [depth, mat].map((q, pass) => {
        const o = new T.SkinnedMesh(m.geometry, q);
        o.bindMode = T.DetachedBindMode;
        o.bindMatrix.copy(m.bindMatrix);
        o.matrixAutoUpdate = false;
        o.matrixWorldAutoUpdate = false;
        o.updateMatrixWorld = () => {}; // The afterimage is never culled. Sort both passes about one common body centre.
        o.frustumCulled = false;
        o.boundingSphere = new T.Sphere(new T.Vector3(), 1.8);
        o.visible = false;
        o.renderOrder = 10 + pass;
        o.name = 'Afterimage';
        if (m.morphTargetInfluences) o.morphTargetInfluences = [...m.morphTargetInfluences];
        group.add(o);
        return o;
      })
    );
    this.fog = new Fog(group, PUFFS);
  }
  // 사라지기 시작한 자세와 자리를 기억한다
  keep(i) {
    if (this.sets[i]) return;
    this.model.updateWorldMatrix(true, true);
    const skeletons = this.meshes.map((m) => {
      const s = new T.Skeleton(m.skeleton.bones, m.skeleton.boneInverses);
      s.update();
      s.computeBoneTexture();
      s.update = () => {};
      m.skeleton.update();
      return s;
    });
    // 머리와 옷에 점이 몰려 있으므로 7cm 칸마다 하나씩만 골라 온몸에서 고르게 피어나게 한다
    const len = this.meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0),
      cells = new Map();
    for (let q = 0; q < 2600; q++) {
      let c = Math.floor(rnd(q * 3 + 5) * len);
      const m = this.meshes.find((z) => {
          const n = z.geometry.attributes.position.count;
          if (c < n) return true;
          c -= n;
          return false;
        }),
        p = m.getVertexPosition(c, V()).applyMatrix4(m.matrixWorld),
        key = [p.x, p.y, p.z].map((v) => Math.round(v / 0.07)).join();
      if (!cells.has(key)) cells.set(key, p);
    }
    const all = [...cells.values()],
      dots = Array.from(
        { length: PUFFS },
        (_, q) => all[Math.floor(((q + 0.5) / PUFFS) * all.length)]
      ),
      mid = dots.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / PUFFS);
    this.sets[i] = {
      skeletons,
      dots,
      mid,
      face: this.meshes.map((m) => m.morphTargetInfluences?.slice()),
      world: this.meshes.map((m) => m.matrixWorld.clone()),
    };
  }
  hide() {
    for (const o of this.parts) o.visible = false;
    this.fog.n = 0;
  }
  draw(i, n) {
    this.hide();
    const s = this.sets[i],
      t = n - BORN;
    if (s && t >= 0) {
      const melt = clamp((t - SOLID) / MELT);
      if (melt < 1) {
        for (const m of [this.mat, this.depth]) {
          m.uniforms.melt.value = melt;
          m.uniforms.alpha.value = [0.45, 0.75, 0.9][t] ?? 0.94;
          m.uniforms.seed.value = i * 13.7;
        }
        this.parts.forEach((o, c) => {
          const m = c >> 1;
          o.visible = true;
          o.skeleton = s.skeletons[m];
          o.matrixWorld.copy(s.world[m]);
          o.bindMatrixInverse.copy(s.world[m]).invert();
          if (s.face[m])
            s.face[m].forEach((v, z) => {
              o.morphTargetInfluences[z] = v;
            });
        });
      }
      // 몸이 풀리는 자리마다 안개가 피어나, 밖으로 돌며 넓어지고 옅어진다
      for (let c = 0; c < PUFFS; c++) {
        const k = (t - SOLID + 0.6 - 3.4 * rnd(c + 40)) / (FOG * (0.62 + 0.38 * rnd(c + 41)) - 3);
        if (k <= 0 || k >= 1) continue;
        const o = 1 - (1 - k) ** 2,
          p = s.dots[c].clone(),
          out = p.clone().sub(s.mid).setY(0);
        if (out.lengthSq() < 1e-6) out.x = 1;
        out.normalize();
        const an = rnd(c + 45) * 6.28 + k * 2.4;
        p.addScaledVector(out, (0.1 + 0.42 * rnd(c + 42)) * o);
        p.x += out.z * 0.16 * o + Math.cos(an) * 0.11 * o;
        p.z += -out.x * 0.16 * o + Math.sin(an) * 0.11 * o;
        p.y += 0.4 * o * (rnd(c + 44) - 0.22);
        const size = (0.13 + 0.17 * rnd(c + 46)) * (0.6 + 1.7 * o);
        p.y = Math.max(size * 0.32, p.y);
        this.fog.add(
          p,
          size,
          0.4 * ease(k * 5) * (1 - ease((k - 0.12) / 0.88)),
          rnd(c + 47),
          k * 1.6
        );
      }
    }
    this.fog.end();
  }
}
