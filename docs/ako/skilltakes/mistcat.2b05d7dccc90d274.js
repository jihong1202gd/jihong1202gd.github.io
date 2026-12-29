// 안개 고양이(강화 1타): 아코 뒤에 앉은 고양이의 몸을 부피로 만든다. 카메라를 따라 돌지 않고 아코가 선 자리와 방향에 고정된다
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { surface, join, egg, cone } from '/docs/ako/skilltakes/shape.f2ba8f4cc548bcd7.js';
export const HEAD = [0, 2.5, -0.82];
const [, HY, HZ] = HEAD;
const tail = [
  [0, 0.36, -1.8],
  [0.42, 0.24, -2.35],
  [0.98, 0.52, -2.62],
  [1.2, 1.1, -2.52],
  [1.06, 1.66, -2.34],
];
function dist(x, y, z) {
  const s = Math.abs(x);
  let d = egg(x, y, z, HEAD, [0.76, 0.6, 0.6]);
  d = join(d, egg(s, y, z, [0.34, HY - 0.16, HZ + 0.1], [0.38, 0.34, 0.46]), 0.2); // 볼
  d = join(d, egg(x, y, z, [0, HY - 0.2, HZ + 0.5], [0.27, 0.19, 0.22]), 0.18); // 주둥이
  d = join(
    d,
    cone(s, y, z, [0.44, HY + 0.36, HZ - 0.06], [0.8, HY + 1.04, HZ - 0.1], 0.31, 0.03),
    0.12
  ); // 귀
  d = join(
    d,
    cone(s, y, z, [0.62, HY - 0.16, HZ - 0.04], [1.0, HY - 0.34, HZ - 0.12], 0.2, 0.02),
    0.1
  ); // 볼털
  let b = egg(x, y, z, [0, 1.6, -1.04], [0.64, 0.7, 0.52]);
  b = join(b, egg(x, y, z, [0, 0.92, -1.34], [0.68, 0.74, 0.64]), 0.35);
  b = join(b, egg(s, y, z, [0.52, 1.7, -0.9], [0.32, 0.34, 0.34]), 0.25); // 어깨
  b = join(b, egg(s, y, z, [0.6, 0.52, -1.3], [0.36, 0.5, 0.56]), 0.22); // 뒷다리
  b = join(b, egg(s, y, z, [0.66, 0.15, -0.74], [0.21, 0.15, 0.36]), 0.16); // 뒷발
  for (let i = 0; i < 4; i++)
    b = join(b, cone(x, y, z, tail[i], tail[i + 1], 0.2 - 0.022 * i, 0.178 - 0.022 * i), 0.1);
  return join(d, b, 0.3);
}
const vert = `attribute vec3 rest;varying vec3 n,w,q;uniform float t;void main(){q=rest;vec3 p=position;p+=normal*(.030*sin(dot(rest,vec3(9.,7.,8.))+t*.30)+.020*sin(dot(rest,vec3(-13.,15.,11.))-t*.42));vec4 g=modelMatrix*vec4(p,1.);w=g.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*g;}`;
const frag = `varying vec3 n,w,q;uniform float t,on,reach,face;uniform vec3 look,head;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return .54*v3(p)+.29*v3(p*2.1+7.)+.17*v3(p*4.3+3.);}
void main(){vec3 E=normalize(cameraPosition-w);float nv=abs(dot(normalize(n),E));vec3 p=q*2.3+20.;p.y-=t*.055;p+=.55*vec3(v3(p*1.3+t*.03),v3(p*1.3+5.),v3(p*1.3-t*.03+9.));
  float c=smoothstep(.28,.72,fb(p)),r=1.-abs(2.*fb(p*1.35+11.)-1.),fil=pow(clamp(r,0.,1.),16.),soft=smoothstep(.02,.34,nv),rim=pow(1.-nv,1.7);
  // 아코와 카메라 사이에 오는 부분은 옅게 비운다
  vec3 x=w-cameraPosition;float z=dot(x,look),d=length(x-look*z),m=clamp(z/reach,0.,1.),gap=z>reach-.45?1.:mix(.16,1.,smoothstep(.34*m+.10,.78*m+.20,d));
  float show=smoothstep(0.,.35,on*1.35-c)*gap*soft;
  float a=(.20+.34*c)*(.55+.6*rim)*show;vec3 g=vec3(1.75,.085,.075)*(rim*(.10+.75*c*c)+fil*(.10+.50*rim))*show;
  // 치켜뜬 눈: 얼굴 표면에 붙는다
  vec3 e=q-head;float s=abs(e.x),u=clamp((s-.17)/.36,0.,1.),y=e.y-(-.06+.24*u-.05*sin(3.1416*u)),wd=.042*sin(3.1416*clamp(u*.92+.04,0.,1.)),in1=step(.15,s)*step(s,.55)*step(.15,e.z)*face;
  float eye=in1*smoothstep(wd,wd*.25,abs(y)),halo=in1*exp(-abs(y)*16.)*sin(3.1416*u);a*=1.-.5*halo;g+=(vec3(3.0,.75,.45)*eye+vec3(1.3,.07,.06)*halo*.35)*smoothstep(.2,.9,on)*gap;
  gl_FragColor=vec4(vec3(.105,.0014,.0055)*a+g,a);}`;
let shell;
function bodyShell() {
  let g = shell?.deref();
  if (!g) {
    g = surface(dist, [-1.35, -0.1, -3.0], [1.55, 3.62, 0.2], 0.065);
    if (typeof WeakRef === 'function') shell = new WeakRef(g);
  }
  return g.clone();
}
export class MistCat {
  constructor(group) {
    const mat = (face) =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        uniforms: {
          t: { value: 0 },
          on: { value: 0 },
          reach: { value: 1 },
          face: { value: face },
          look: { value: new T.Vector3() },
          head: { value: new T.Vector3(...HEAD) },
        },
        vertexShader: vert,
        fragmentShader: frag,
      });
    const g = bodyShell();
    g.setAttribute('rest', g.attributes.position.clone());
    this.body = new T.Mesh(g, mat(1));
    this.M = 30;
    this.K = 16;
    this.arms = [-1, 1].map(() => {
      const { M, K } = this,
        a = new T.BufferGeometry(),
        ix = [];
      for (const k of ['position', 'normal', 'rest'])
        a.setAttribute(
          k,
          new T.BufferAttribute(new Float32Array((M + 1) * (K + 1) * 3), 3).setUsage(
            T.DynamicDrawUsage
          )
        );
      for (let i = 0; i < M; i++)
        for (let j = 0; j < K; j++) {
          const p = i * (K + 1) + j,
            q = p + K + 1;
          ix.push(p, p + 1, q, p + 1, q + 1, q);
        }
      a.setIndex(ix);
      return new T.Mesh(a, mat(0));
    });
    this.all = [this.body, ...this.arms];
    for (const m of this.all) {
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 4;
      group.add(m);
    }
    this.spots = g.attributes.position;
    this.ns = g.attributes.normal;
  }
  hide() {
    for (const m of this.all) m.visible = false;
  }
  set(m, f, on, look, reach) {
    m.visible = on > 0.01;
    const u = m.material.uniforms;
    u.t.value = f;
    u.on.value = on;
    u.look.value.copy(look);
    u.reach.value = reach;
  }
  // 앞다리: 어깨에서 발까지 휘는 통. 끝은 둥근 발
  arm(i, path, f, on, look, reach) {
    const m = this.arms[i];
    this.set(m, f, on, look, reach);
    if (!m.visible) return;
    const { M, K } = this,
      { position: p, normal: n, rest: r } = m.geometry.attributes,
      q = Array.from({ length: M + 1 }, (_, j) => path(j / M)),
      N = new T.Vector3(1, 0, 0),
      t = new T.Vector3(),
      b = new T.Vector3(),
      d = new T.Vector3();
    let L = 0;
    const wide = (u) =>
      (0.23 -
        0.05 * Math.sin(Math.PI * Math.min(1, u * 1.15)) +
        0.13 * Math.exp(-(((u - 0.93) / 0.1) ** 2))) *
      Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.93) / 0.07) ** 2));
    for (let j = 0; j <= M; j++) {
      t.copy(q[Math.min(M, j + 1)])
        .sub(q[Math.max(0, j - 1)])
        .normalize();
      N.addScaledVector(t, -N.dot(t)).normalize();
      b.copy(t).cross(N);
      if (j) L += q[j].distanceTo(q[j - 1]);
      const w = wide(j / M),
        cap = Math.max(0, (j / M - 0.93) / 0.07);
      for (let k = 0; k <= K; k++) {
        const a = (k / K) * 2 * Math.PI,
          o = j * (K + 1) + k;
        d.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
        p.setXYZ(o, q[j].x + d.x * w, q[j].y + d.y * w, q[j].z + d.z * w);
        r.setXYZ(o, 3 + i * 5 + 0.24 * Math.cos(a), L, 0.24 * Math.sin(a));
        d.addScaledVector(t, cap * 1.6).normalize();
        n.setXYZ(o, d.x, d.y, d.z);
      }
    }
    p.needsUpdate = n.needsUpdate = r.needsUpdate = true;
  }
}
