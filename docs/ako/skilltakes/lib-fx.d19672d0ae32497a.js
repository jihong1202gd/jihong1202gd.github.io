import { heartShape } from '/docs/ako/skilltakes/shape.f2ba8f4cc548bcd7.js';
// 공명해방 컷신의 이펙트. 어느 프레임으로 바로 가도 같은 그림이 나오게, 미리 재어 둔 몸과 촛대의 길(path)에서 모두 계산한다. 단위는 미터
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { bit, clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
import { noise } from '/docs/ako/skilltakes/lib-stage.62e98c97a9541805.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  rnd = (i) => {
    const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return q - Math.floor(q);
  },
  R = Math.PI / 180;
const add = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  toneMapped: false,
};
export const BURST = 121.6;
// 4컷 줄기의 길: x는 화면 오른쪽, y는 위, z는 카메라에서 먼 쪽(4컷 카메라 방향 154도에 맞춘 고정 좌표)
const AT = (154 * Math.PI) / 180,
  AZ = V(-Math.sin(AT), 0, -Math.cos(AT)),
  AX = V(Math.cos(AT), 0, -Math.sin(AT));
const ARMS = [
  [
    [
      [-0.15, 0.02, 0.25],
      [-0.75, 0.12, 0.5],
      [-1.35, 0.55, 0.7],
      [-1.95, 1.15, 0.7],
      [-2.65, 1.25, 0.5],
      [-3.3, 0.95, 0.3],
    ],
    0.42,
    0.95,
    0,
    11,
    2,
  ],
  [
    [
      [0.2, 0.02, 0.25],
      [0.9, 0.12, 0.45],
      [1.65, 0.42, 0.6],
      [2.45, 1.0, 0.7],
      [2.65, 1.75, 0.7],
      [2.1, 2.2, 0.7],
      [1.5, 1.95, 0.7],
      [1.45, 1.45, 0.7],
    ],
    0.38,
    0.95,
    0.8,
    13,
    2,
  ],
  [
    [
      [-0.1, 0.02, 0.45],
      [-0.55, 0.5, 0.8],
      [-0.95, 1.15, 1.0],
      [-1.25, 1.8, 1.1],
      [-1.8, 2.35, 1.1],
      [-2.6, 2.6, 1.0],
    ],
    0.34,
    0.66,
    1.6,
    12,
    1,
  ],
  [
    [
      [0.15, 0.02, 0.5],
      [0.5, 0.6, 0.8],
      [0.75, 1.35, 1.0],
      [1.25, 1.95, 1.1],
      [1.75, 2.5, 1.1],
      [2.7, 2.65, 1.0],
    ],
    0.34,
    0.66,
    1.0,
    12,
    1,
  ],
  [
    [
      [0, 0.02, 0.6],
      [-0.3, 0.75, 0.9],
      [0.1, 1.5, 1.1],
      [-0.35, 2.2, 1.2],
      [-0.1, 3.0, 1.2],
    ],
    0.32,
    0.46,
    0.4,
    11,
    1,
  ],
  [
    [
      [0.05, 0.02, 0.7],
      [0.4, 0.8, 1.0],
      [0.25, 1.6, 1.2],
      [0.75, 2.3, 1.3],
      [0.7, 3.1, 1.3],
    ],
    0.3,
    0.44,
    2.2,
    12,
    0,
  ],
  [
    [
      [-0.2, 0.02, 0.0],
      [-0.9, 0.05, 0.05],
      [-1.6, 0.2, 0.2],
      [-2.2, 0.55, 0.3],
      [-2.5, 0.35, 0.3],
    ],
    0.24,
    0.75,
    2.6,
    12,
    1,
  ],
  [
    [
      [0.3, 0.02, 0.05],
      [1.0, 0.05, 0.1],
      [1.7, 0.18, 0.25],
      [2.4, 0.25, 0.3],
      [2.9, 0.62, 0.3],
    ],
    0.24,
    0.75,
    3.0,
    12,
    1,
  ],
].map(([p, w, k, late, len, core]) => {
  const curve = new T.CatmullRomCurve3(p.map((q) => V(...q)));
  return { curve, w, k, late, len, core, L: curve.getLength() };
});
// 늘 카메라를 보는 판
const board = `uniform vec3 at;uniform vec2 size;uniform float spin,lean;varying vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(at,1.);vec2 p=position.xy;p.x+=lean*(p.y+.5)*(p.y+.5);float a=cos(spin),b=sin(spin);p*=size;c.xy+=vec2(a*p.x-b*p.y,b*p.x+a*p.y);gl_Position=projectionMatrix*c;}`;
const plate = (group, uniforms, frag, extra = {}) => {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      ...add,
      ...extra,
      uniforms: {
        at: { value: V() },
        size: { value: new T.Vector2(1, 1) },
        spin: { value: 0 },
        lean: { value: 0 },
        k: { value: 1 },
        t: { value: 0 },
        ...uniforms,
      },
      vertexShader: board,
      fragmentShader: 'varying vec2 u;uniform float k,t;uniform vec2 size;' + noise + frag,
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  group.add(m);
  return m;
};
// 빛 꼬리: 지나온 길을 따라 카메라를 보는 띠
export class Ribbons {
  constructor(group, max, seg) {
    this.max = max;
    this.seg = seg;
    const n = max * seg * 2,
      g = (this.g = new T.BufferGeometry()),
      ix = [];
    for (const [k, s] of [
      ['position', 3],
      ['way', 3],
      ['tint', 4],
      ['edgeWidth', 1],
    ])
      g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s));
    for (let m = 0; m < max; m++)
      for (let i = 0; i < seg - 1; i++) {
        const a = (m * seg + i) * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    g.setIndex(ix);
    // Opposite sides always alternate. Buffer the sign only at setup.
    const sign = new Int8Array(n);
    for (let i = 0; i < n; i++) sign[i] = i & 1 ? 1 : -1;
    g.setAttribute('edgeSide', new T.BufferAttribute(sign, 1).setUsage(T.StaticDrawUsage));
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        ...add,
        side: T.DoubleSide,
        vertexShader:
          'attribute vec3 way;attribute vec4 tint;attribute float edgeSide;attribute float edgeWidth;varying vec4 c;varying float e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 d=(modelViewMatrix*vec4(way,0.)).xyz;vec2 s=normalize(vec2(-d.y,d.x)+1e-5);p.xy+=s*edgeSide*edgeWidth;c=tint;e=edgeSide;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'varying vec4 c;varying float e;void main(){float a=1.-e*e;gl_FragColor=vec4(c.rgb*c.a*a*a,1.);}',
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    group.add(this.mesh);
  }
  begin() {
    this.n = 0;
  }
  add(point, width, color, alpha, sampled = false) {
    if (this.n >= this.max) return;
    const S = this.seg,
      offset = this.n++ * S * 2;
    // Samples are valid only for this call. Keep double precision through
    // all eight smoothing steps, as in the original array arithmetic.
    const p = (this.points ??= new Array(S));
    for (let i = 0; i < S; i++) p[i] = point(i / (S - 1));
    const { position: P, way: W, tint: C, edgeWidth: E } = this.g.attributes;
    for (let i = 0; i < S; i++) {
      const u = i / (S - 1),
        now = p[i],
        next = p[Math.min(S - 1, i + 1)],
        prev = p[Math.max(0, i - 1)];
      const dx = next.x - prev.x,
        dy = next.y - prev.y,
        dz = next.z - prev.z;
      const a = sampled ? alpha(u, now) : alpha(u),
        w = sampled ? width(u, now) : width(u);
      for (let j = 0; j < 2; j++) {
        const k = offset + i * 2 + j;
        P.setXYZ(k, now.x, now.y, now.z);
        W.setXYZ(k, dx, dy, dz);
        E.setX(k, w);
        C.setXYZW(k, ...color, a);
      }
    }
  }
  end() {
    dirtyPrefix(this.g, this.n * this.seg * 2);
    this.g.setDrawRange(0, this.n * (this.seg - 1) * 6);
    this.mesh.visible = this.n > 0;
  }
}
// 결이 흐르는 붉은 기운 줄기: 폭이 있는 띠에 실핏줄 같은 결과 연기를 그린다
export class Arms {
  constructor(group, max, seg) {
    this.max = max;
    this.seg = seg;
    const n = max * seg * 2,
      g = (this.g = new T.BufferGeometry()),
      ix = [];
    for (const [k, s] of [
      ['position', 3],
      ['way', 3],
      ['inf', 4],
    ])
      g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s));
    for (let m = 0; m < max; m++)
      for (let i = 0; i < seg - 1; i++) {
        const a = (m * seg + i) * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    g.setIndex(ix);
    // Opposite sides always alternate. Buffer the sign only at setup.
    const sign = new Int8Array(n);
    for (let i = 0; i < n; i++) sign[i] = i & 1 ? 1 : -1;
    g.setAttribute('edgeSide', new T.BufferAttribute(sign, 1).setUsage(T.StaticDrawUsage));
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        ...add,
        side: T.DoubleSide,
        uniforms: { t: { value: 0 } },
        vertexShader:
          'attribute vec3 way;attribute float edgeSide;attribute vec4 inf;varying float e,gy;varying vec4 q;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 d=(modelViewMatrix*vec4(way,0.)).xyz;vec2 s=normalize(vec2(-d.y,d.x)+1e-5);p.xy+=s*edgeSide*inf.y;e=edgeSide;q=inf;gy=(inverse(viewMatrix)*p).y;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'varying float e,gy;varying vec4 q;uniform float t;' +
          noise +
          `void main(){float x=q.x,w=max(q.y,.02);vec2 p=vec2(x*1.5-t*.045+q.w*7.,e*w*3.2+q.w*3.);vec2 b=vec2(fbm(p*1.5),fbm(p*1.5+5.2))-.5;float f=fbm(p*vec2(1.4,2.2)+b*2.6),f2=fbm(p*vec2(2.6,4.6)+b*3.4+4.),f3=fbm(p*vec2(5.,9.)+b*4.+8.);
       float r1=pow(1.-abs(2.*f-1.),9.),r2=pow(1.-abs(2.*f2-1.),14.),r3=pow(1.-abs(2.*f3-1.),20.);float ed=abs(e+b.y*1.1);float a=1.-smoothstep(.35,.98,ed);a*=(1.-smoothstep(.8,1.,abs(e)))*smoothstep(.0,.16,gy);
       float fog=smoothstep(.30,.75,f)*.42+.05;vec3 c=vec3(.30,.003,.007)*fog+vec3(1.25,.016,.018)*(r1*.42+r2*.42)+vec3(2.3,.26,.14)*(r1*r2*1.2+r3*.16);gl_FragColor=vec4(c*a*q.z,1.);}`,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    group.add(this.mesh);
  }
  begin(t) {
    this.n = 0;
    this.mesh.material.uniforms.t.value = t;
  }
  add(point, width, alpha, lo, hi, L, seed, sampled = false) {
    if (this.n >= this.max) return;
    const S = this.seg,
      offset = this.n++ * S * 2;
    // Samples are valid only for this call. Keep double precision through
    // all eight smoothing steps, as in the original array arithmetic.
    const p = (this.points ??= new Array(S));
    for (let i = 0; i < S; i++) p[i] = point(i / (S - 1));
    const { position: P, way: W, inf: I } = this.g.attributes;
    const a = (this.dirA ??= new T.Vector3()),
      b = (this.dirB ??= new T.Vector3()),
      cross = (this.crossDir ??= new T.Vector3());
    let wide = (this.widthA ??= new Float64Array(S)),
      temp = (this.widthB ??= new Float64Array(S));
    for (let i = 0; i < S; i++) {
      const w = width(i / (S - 1));
      if (i < 2 || i > S - 3) {
        wide[i] = w;
        continue;
      }
      a.subVectors(p[i], p[i - 2]);
      b.subVectors(p[i + 2], p[i]);
      const l = a.length(),
        m = b.length(),
        k = cross.crossVectors(a, b).length() / Math.max(1e-6, l * m * (l + m) * 0.5);
      wide[i] = Math.min(w, 0.62 / Math.max(k, 0.01));
    }
    for (let i = 0; i < S; i++) {
      let w = Infinity;
      for (let j = Math.max(0, i - 4), end = Math.min(S, i + 5); j < end; j++)
        w = Math.min(w, wide[j]);
      temp[i] = w;
    }
    for (let r = 0; r < 8; r++) {
      for (let i = 0; i < S; i++)
        wide[i] = (temp[Math.max(0, i - 1)] + temp[i] + temp[Math.min(S - 1, i + 1)]) / 3;
      const swap = temp;
      temp = wide;
      wide = swap;
    }
    for (let i = 0; i < S; i++) {
      const u = i / (S - 1),
        now = p[i],
        next = p[Math.min(S - 1, i + 1)],
        prev = p[Math.max(0, i - 1)];
      const dx = next.x - prev.x,
        dy = next.y - prev.y,
        dz = next.z - prev.z;
      const a = sampled ? alpha(u, now) : alpha(u),
        w = temp[i];
      for (let j = 0; j < 2; j++) {
        const k = offset + i * 2 + j;
        P.setXYZ(k, now.x, now.y, now.z);
        W.setXYZ(k, dx, dy, dz);

        I.setXYZW(k, (lo + (hi - lo) * u) * L, w, a, seed);
      }
    }
  }
  end() {
    dirtyPrefix(this.g, this.n * this.seg * 2);
    this.g.setDrawRange(0, this.n * (this.seg - 1) * 6);
    this.mesh.visible = this.n > 0;
  }
}
// 떠다니는 빛점
export class Sparks {
  constructor(group, max) {
    this.max = max;
    const g = (this.g = new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute('tint', new T.BufferAttribute(new Float32Array(max * 4), 4));
    g.setAttribute('soft', new T.BufferAttribute(new Float32Array(max), 1));
    this.mesh = new T.Points(
      g,
      new T.ShaderMaterial({
        ...add,
        uniforms: { h: { value: 1000 } },
        vertexShader:
          'attribute vec4 tint;attribute float soft;uniform float h;varying vec4 c;varying float s;void main(){vec4 p=modelViewMatrix*vec4(position,1.);c=vec4(tint.rgb,1.);s=soft;gl_PointSize=tint.a*h*projectionMatrix[1][1]/max(.05,-p.z);gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'varying vec4 c;varying float s;void main(){float r=length(gl_PointCoord-.5)*2.;float a=mix(exp(-r*r*5.)*(1.-r),smoothstep(1.,.86,r)*(.55+.45*smoothstep(.5,.95,r)),s);if(r>1.)discard;gl_FragColor=vec4(c.rgb*max(0.,a),1.);}',
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    group.add(this.mesh);
  }
  begin() {
    this.n = 0;
  }
  add(p, c, size, k, soft = 0) {
    if (this.n >= this.max || k <= 0.003) return;
    const i = this.n++,
      g = this.g.attributes;
    g.position.setXYZ(i, p.x, p.y, p.z);
    g.tint.setXYZW(i, c[0] * k, c[1] * k, c[2] * k, size);
    g.soft.setX(i, soft);
  }
  end() {
    dirtyPrefix(this.g, this.n);
    this.g.setDrawRange(0, this.n);
    this.mesh.visible = this.n > 0;
  }
}
const flameF = `uniform float seed,hot;void main(){vec2 p=(u-vec2(.5,.0))*vec2(2.,1.);float y=p.y;p.x+=(fbm(vec2(y*2.6-t*.16+seed*7.,seed*3.+t*.03))-.5)*.62*y;float w=.36*pow(clamp(1.-y*1.06,0.,1.),.72)*smoothstep(-.02,.20,y+.03);float d=abs(p.x)/max(w,.001);float body=1.-smoothstep(.55,1.,d);float core=1.-smoothstep(.0,.62,d+.55*smoothstep(.25,.9,y));float halo=exp(-dot(p-vec2(0.,.3),p-vec2(0.,.3))*9.);
  vec3 c=mix(vec3(1.7,.24,.06),vec3(2.3,1.0,.34),core)*body*smoothstep(.98,.55,y);c+=vec3(2.0,1.7,1.1)*core*core*smoothstep(.62,.18,y);c+=vec3(.75,.09,.04)*halo*.26;gl_FragColor=vec4(c*k,1.);}`;
// 붉은 기운: 위로 흐르며 휘감기는 연기와 밝은 결
const auraF = `uniform float seed,rise,thin,swirl;uniform vec3 hue;void main(){vec2 p=(u-vec2(.5,.0))*size;float r=length(p-vec2(0.,1.0));vec2 q=p*.62+vec2(seed*5.3,-t*.030*rise);float a0=atan(p.x,p.y-.6);q+=vec2(cos(a0*2.+t*.02),sin(a0*2.-t*.017))*.18*swirl;
  vec2 w=vec2(fbm(q*1.3+t*.006),fbm(q*1.3+7.7-t*.005));vec2 g=q+1.5*w;float f=fbm(g*1.25),f2=fbm(g*2.3+w*2.+3.);float ridge=pow(1.-abs(2.*f-1.),mix(7.,13.,thin)),fine=pow(1.-abs(2.*f2-1.),16.);
  vec2 e=vec2(abs(u.x-.5)*2.,u.y);float edge=(1.-smoothstep(.42,1.,e.x+.12*(f-.5)))*(1.-smoothstep(.45,1.,e.y+.25*(f2-.5)))*smoothstep(.0,.38,e.y);
  float fog=smoothstep(.32,.78,f)*(1.-thin);vec3 c=hue*vec3(1.,.45,.5)*(fog*fog*.20+ridge*.34)+vec3(1.7,.14,.09)*(ridge*ridge*.24+fine*.16);gl_FragColor=vec4(c*edge*k,1.);}`;
const shockF = `uniform float grow;void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);float ray=pow(n1(vec2(a*7.+3.,grow*2.)),2.)*1.4+.25;float ring=exp(-pow((r-grow*.86)*(9.-4.*grow),2.));float streak=smoothstep(.0,.25,r)*smoothstep(grow,grow*.35,r)*pow(n1(vec2(a*22.,r*2.-grow*4.)),3.)*2.;float core=exp(-r*r*(18.+60.*grow));vec3 c=vec3(2.2,.16,.12)*(ring*ray+streak*.35)+vec3(1.3,.22,.13)*core*smoothstep(.45,.0,grow);gl_FragColor=vec4(c*k*smoothstep(1.,.82,r),1.);}`;
const HY = 0.0; // 하트가 보는 방향(라디안). 카메라가 아니라 무대에 고정
// 핏줄기의 흰 반사를 이 컷신의 어두운 빛에 맞게 줄인다
export const soft = (s) => {
  const m = s.mesh.material,
    a = '*.8+vec3(.9,.66,.6)*';
  if (!m.fragmentShader.includes(a)) throw Error('핏줄기 반사 자리가 바뀜');
  m.fragmentShader = m.fragmentShader.replace(a, '*.45+vec3(.42,.16,.13)*');
  return s;
};
export function makeFx(scene, path) {
  const group = new T.Group();
  scene.add(group);
  const forms = new ParticleForms(group),
    strands = soft(new Strands(group, 110)),
    ribbons = new Ribbons(group, 14, 44),
    arms = new Arms(group, 12, 64),
    sparks = new Sparks(group, 700);
  const flames = [0, 1, 2].map((i) =>
      plate(group, { seed: { value: i * 1.7 + 0.3 }, hot: { value: 1 } }, flameF)
    ),
    hue = () => ({ value: new T.Color(1.05, 0.035, 0.045) });
  const far = plate(
      group,
      {
        seed: { value: 0.4 },
        rise: { value: 1 },
        thin: { value: 0 },
        swirl: { value: 1 },
        hue: hue(),
      },
      auraF
    ),
    mid = plate(
      group,
      {
        seed: { value: 2.1 },
        rise: { value: 1.5 },
        thin: { value: 0.35 },
        swirl: { value: 1 },
        hue: hue(),
      },
      auraF
    ),
    front = plate(
      group,
      {
        seed: { value: 4.6 },
        rise: { value: 1.9 },
        thin: { value: 1 },
        swirl: { value: 1 },
        hue: hue(),
      },
      auraF
    ),
    wisp = plate(
      group,
      {
        seed: { value: 6.2 },
        rise: { value: 1.3 },
        thin: { value: 0.75 },
        swirl: { value: 0.1 },
        hue: hue(),
      },
      auraF
    );
  const shock = plate(group, { grow: { value: 0 } }, shockF),
    solid = new T.Mesh(
      heartShape(),
      new T.ShaderMaterial({
        transparent: true,
        uniforms: { k: { value: 1 } },
        vertexShader:
          'varying vec3 n,e;void main(){vec4 p=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*(normal/vec3(1.,1.,.52));e=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:
          'varying vec3 n,e;uniform float k;void main(){vec3 N=normalize(n),E=normalize(e),L=normalize(vec3(-.45,.62,.64));float l=dot(N,L),r=pow(1.-max(dot(N,E),0.),2.5),s=max(dot(reflect(-L,N),E),0.);vec3 c=mix(vec3(.78,.07,.19),vec3(1.12,.42,.52),smoothstep(-.35,.9,l));c+=vec3(1.,.96,.97)*smoothstep(.90,.96,s)*.8+vec3(.55,.16,.24)*r;gl_FragColor=vec4(c,k);}',
      })
    );
  solid.name = 'LibHeart';
  solid.frustumCulled = false;
  solid.visible = false;
  group.add(solid);
  far.renderOrder = -2;
  solid.renderOrder = 9;
  // 눈가에서 하트로 이어지는 꼬불한 줄: 작은 고리를 한 번 돈다
  const at = (f, k) => path.at(f, k),
    tray = (f, a, r = 0.262, y = 0.075) => {
      const m = path.matrix(f);
      return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.95).applyMatrix4(m);
    };
  const spray = (p, r, a = 0.95) => forms.spray.emit(p, 0, 0, 0, r, a, 0.85);
  function paint(f, cam, look) {
    const t = f * 1;
    forms.begin?.();
    strands.begin();
    ribbons.begin();
    sparks.begin();
    arms.begin(t);
    for (const m of [far, mid, front, wisp, shock, solid, ...flames]) m.visible = false;
    const right = V(1, 0, 0).applyQuaternion(cam.quaternion),
      up = V(0, 1, 0).applyQuaternion(cam.quaternion),
      view = cam.getWorldDirection(V()),
      show = (m, p, w, h, k) => {
        if (k <= 0.002) return;
        m.visible = true;
        m.material.uniforms.at.value.copy(p);
        m.material.uniforms.size.value.set(w, h);
        m.material.uniforms.k.value = k;
        m.material.uniforms.t.value = t;
      };
    // 1컷: 하트와 빛방울
    if (f < 41) {
      const off = 1 - ease((f - 35.6) / 2.2),
        head = at(f, 'Head'),
        hr = V(Math.cos(HY), 0, -Math.sin(HY)),
        hu = V(0, 1, 0),
        eye = head
          .clone()
          .addScaledVector(hr, 0.05)
          .addScaledVector(hu, 0.075)
          .add(V(0, 0, 0.13)),
        born = f - 14.5,
        pop =
          born <= 0
            ? 0
            : 1 +
              0.38 * Math.exp(-born * 0.3) * Math.sin(born * 0.75 + 0.2) -
              Math.exp(-born * 0.75),
        H = eye
          .clone()
          .addScaledVector(hr, 0.112)
          .addScaledVector(hu, 0.04 + 0.004 * Math.sin(f * 0.16));
      if (off > 0.01) {
        if (pop > 0.01) {
          const z = 0.066 * pop * (0.8 + 0.2 * off);
          solid.visible = true;
          solid.position.copy(H);
          solid.rotation.set(
            -0.06,
            HY + 0.42 * Math.sin(f * 0.11 - 0.9),
            -0.16 + 0.07 * Math.sin(f * 0.13),
            'YXZ'
          );
          solid.scale.set(z, z, z * 0.72);
          solid.material.uniforms.k.value = off;
          sparks.add(H, [1.0, 0.24, 0.36], 0.12 * pop, 0.16 * off);
        }
        const draw = ease((f - 9.5) / 7),
          pt = (x) => {
            const s = clamp((x - 0.22) / 0.56),
              a = 2 * Math.PI * s - 0.75 * Math.sin(2 * Math.PI * s),
              r = 0.0085,
              base = eye.clone().lerp(H.clone().addScaledVector(hr, -0.026), x);
            return base
              .addScaledVector(hr, r * Math.sin(a))
              .addScaledVector(hu, -0.01 * Math.sin(x * Math.PI) + r * (1 - Math.cos(a)));
          };
        if (draw > 0.02)
          ribbons.add(
            (x) => pt(x * draw),
            (x) => 0.0026 * (0.35 + 0.65 * Math.sin(Math.PI * clamp(0.08 + x * 0.92))),
            [1.5, 1.2, 1.25],
            () => off
          );
      }
      for (let i = 0; i < 46; i++) {
        const z = 0.25 - 1.7 * rnd(i + 3),
          x = (rnd(i) - 0.5) * (0.9 + Math.abs(z) * 0.8),
          y =
            1.6 + (rnd(i + 90) - 0.5) * (0.55 + Math.abs(z) * 0.5) + f * 0.0011 * (1 + rnd(i + 5)),
          tw = 0.5 + 0.5 * Math.sin(f * 0.13 * (1 + rnd(i + 7)) + i);
        if (Math.abs(x) < 0.17 && z > -0.2) continue;
        sparks.add(
          V(x + Math.sin(f * 0.03 + i) * 0.02, y, z),
          i % 4 ? [1, 0.46, 0.58] : [1, 0.86, 0.8],
          (0.008 + 0.036 * rnd(i + 11) ** 2) * (z < -0.5 ? 1.7 : 1),
          off * (0.1 + 0.26 * tw) * (i % 4 ? 1 : 0.8),
          1
        );
      }
    }
    // 2컷: 피가 모여 촛대가 되고, 쥐는 순간 붉은 기운이 터진다
    const grip = at(f, 'candle'),
      g0 = at(50.5, 'candle')
        .clone()
        .add(V(0, 0.12, 0));
    if (f > 38.5 && f < 52)
      for (let j = 0; j < 26; j++) {
        const s = j * 17 + 5,
          b = 38.6 + j * 0.3,
          L = 7.5,
          x = (f - b) / L;
        if (x <= 0 || x >= 1.35) continue;
        const y = 0.95 * (2 * ((j * 0.618) % 1) - 1),
          a = j * 2.39996,
          q = Math.sqrt(1 - y * y),
          o = V(q * Math.cos(a), y * 0.8, q * Math.sin(a)),
          far0 = 1.05 + 0.5 * rnd(s),
          wave = V(0.2, 1, 0.3).normalize();
        if (o.x < -0.1) o.x *= -1;
        o.z = -Math.abs(o.z) * 0.7 + 0.15;
        const pos = (v) => {
            const k = Math.pow(1 - v, 1.15) * far0;
            const p = o
              .clone()
              .applyAxisAngle(wave, 2.4 * v * v)
              .multiplyScalar(k)
              .add(g0);
            p.y = Math.max(0.05, p.y + 0.1 * Math.sin(v * 7 + s) * (1 - v));
            return p;
          },
          hi = clamp(Math.pow(clamp(x), 1.4)),
          lo = clamp(Math.pow(clamp(x - 0.42), 1.3) * 1.6);
        if (hi - lo < 0.03) continue;
        strands.add(
          (u) => pos(lo + (hi - lo) * u),
          (u) =>
            (0.007 + 0.013 * rnd(s + 2)) *
            Math.pow(Math.sin(Math.PI * clamp(0.04 + 0.92 * u)), 0.7) *
            (0.6 + 0.5 * Math.sin(u * 11 - f * 0.9 + s) ** 2),
          j
        );
        if (j % 2) spray(pos(clamp(hi + 0.05)), 0.008);
      }
    const burst = (f0, p, w, L, k) => {
      const x = (f - f0) / L;
      if (x < 0 || x >= 1) return;
      show(shock, p, w, w, k * (1 - x) * (1 - x));
      shock.material.uniforms.grow.value = 1 - Math.pow(1 - x, 3);
    };
    burst(50.2, grip.clone().add(V(0, 0.12, 0)), 1.5, 6, 0.7);
    if (f > 50.2 && f < 72) {
      const n = f - 50.2;
      for (let i = 0; i < 64; i++) {
        const s = i * 7 + 900,
          a = rnd(s) * 6.283,
          y = rnd(s + 1) * 1.6 - 0.55,
          v = 0.03 + 0.055 * rnd(s + 2),
          d = V(
            Math.cos(a) * Math.sqrt(1 - Math.min(0.9, y * y * 0.5)),
            y,
            Math.sin(a)
          ).normalize(),
          l = ((1 - Math.exp(-n * 0.13)) / 0.13) * v,
          p = g0.clone().addScaledVector(d, 0.05 + l);
        p.y -= 0.00125 * n * n;
        if (p.y < 0.02 || n > 20) continue;
        const k = 1 - ease((n - 10) / 9);
        if (i % 3 === 0)
          bit(
            group,
            'thrown',
            p,
            new T.Quaternion().setFromUnitVectors(
              X,
              d
                .clone()
                .add(V(0, -0.05 * n * 0.3, 0))
                .normalize()
            ),
            0.055 * k + 0.001,
            0.008 * k + 0.001,
            0.007 * k + 0.001
          );
        else spray(p, 0.01 * k);
      }
    }
    if (f > 50) {
      const fade = f < 70 ? ease((f - 50.2) / 3) * (0.34 - 0.1 * ease((f - 58) / 10)) : 0;
      if (f < 70)
        for (let j = 0; j < 7; j++) {
          const s = j * 23 + 7,
            a0 = j * 0.9 + 0.4,
            x = clamp((f - 50.4 - j * 0.35) / 8),
            hi = 1 - Math.pow(1 - x, 2.2);
          if (hi < 0.08) continue;
          const L = 1.0 + 0.5 * rnd(s),
            C = grip.clone().add(V(0, 0.06, 0));
          arms.add(
            (u) => {
              const v = u * hi,
                a = a0 + v * (1.7 + 0.8 * rnd(s + 1)) + (f - 50) * 0.012,
                r =
                  0.16 +
                  0.44 * Math.pow(v, 0.7) * (0.7 + 0.5 * rnd(s + 2)) +
                  0.03 * Math.sin(v * 9 + f * 0.09 + j);
              return C.clone()
                .addScaledVector(right, Math.cos(a) * r * (Math.cos(a) < 0 ? 0.72 : 1.25))
                .addScaledVector(up, Math.sin(a) * r * 0.82)
                .addScaledVector(view, 0.42 + 0.05 * j);
            },
            (u) => 0.085 * (0.25 + Math.sin(Math.PI * clamp(u * 0.95 + 0.03))),
            (u) => 0.72 * (1 - 0.25 * ease((f - 60) / 9)) * clamp((1 - u) / 0.25) * clamp(u / 0.15),
            0,
            hi,
            L * 1.6,
            j + 20
          );
        }
      show(
        wisp,
        grip
          .clone()
          .add(V(0, 0.1, 0))
          .addScaledVector(view, 0.3),
        1.5,
        1.35,
        fade
      );
    }
    // 촛불: 50.4·52·53.6에 차례로 켜진다. 4컷의 정적에서 오그라들었다가 포효에 치솟는다
    const power = path.fire(f);
    ['C', 'L', 'R'].forEach((w, i) => {
      const lit =
          ease((f - 50.4 - i * 1.6) / 1.6) *
          (1 + 0.9 * Math.exp(-Math.max(0, f - 51.5 - i * 1.6) * 0.35)),
        p = at(f, 'wick' + w),
        q = at(f - 2.2, 'wick' + w),
        v = p.clone().sub(q);
      if (f < 50.4 || power <= 0) return;
      const m = flames[i],
        tall =
          (0.135 + 0.012 * Math.sin(f * 0.9 + i * 2) + 0.008 * Math.sin(f * 1.7 + i)) *
          (0.45 + 0.55 * power);
      const th = Math.atan2(-right.y, up.y),
        rise = right.clone().multiplyScalar(-Math.sin(th)).addScaledVector(up, Math.cos(th));
      m.material.uniforms.spin.value = th;
      show(
        m,
        p
          .clone()
          .add(V(0, -0.012, 0))
          .addScaledVector(rise, tall * 0.5),
        0.092 * (0.6 + 0.4 * power),
        tall,
        lit * Math.min(1.5, 0.35 + 0.65 * power)
      );
      m.material.uniforms.lean.value = Math.max(-0.55, Math.min(0.55, -v.dot(right) * 3));
      // 턴: 불빛이 지나간 자리에 꼬리가 남는다
      if (f > 75 && f < 112) {
        const sp = Math.min(1, p.distanceTo(at(f - 1, 'wick' + w)) * 11),
          L = 7.5;
        if (sp > 0.12)
          ribbons.add(
            (x) =>
              at(Math.max(70.6, f - x * L), 'wick' + w)
                .clone()
                .add(V(0, 0.045, 0)),
            (x) => 0.018 * (1 - x) + 0.002,
            [1.5, 0.16, 0.07],
            (x) => sp * Math.pow(1 - x, 1.6) * 0.5 * ease((f - 75) / 5)
          );
      }
    });
    // 3컷: 쟁반에서 넘친 피가 원심력으로 흩뿌려져 몸을 감아 돌고 바닥에 떨어진다
    if (f > 78 && f < 122) {
      const START = 79,
        STOP = 97,
        G = 0.0019,
        fly = (k, age) => {
          const e = f - age,
            a = k * 2.39996 + 0.3 * Math.sin(k),
            p = tray(e, a),
            b = tray(e - 1, a),
            c = path.at(e, 'candle'),
            v = p.clone().sub(b);
          if (v.length() > 0.13) v.setLength(0.13);
          const out = p.clone().sub(c).setY(0).normalize(),
            s = (1 - Math.exp(-age * 0.11)) / 0.11;
          p.addScaledVector(v, s * (k === 0 ? 0.3 : k < 4 ? 0.4 : 0.12)).addScaledVector(
            out,
            (k < 4 ? 0.005 : 0.002) * s
          );
          p.y -= G * age * age * (0.75 + 0.35 * rnd(k));
          return p;
        };
      for (let k = 0; k < 11; k++) {
        const big = k === 0 ? 1.9 : k < 4 ? 0.75 : 0.18,
          Tm = k === 0 ? 30 : k < 4 ? 17 + 3 * k : 13 + k;
        for (const [a0, a1] of [
          [0, 10],
          [10, 20],
          [20, 30],
        ]) {
          const lo = Math.max(a0, f - STOP - k * 0.3),
            hi = Math.min(a1, Tm, f - START - k * 1.1);
          if (hi - lo < 0.6) continue;
          let end = hi;
          while (end > lo && fly(k, end).y < 0.012) end -= 0.5;
          if (end - lo < 0.6) continue;
          strands.add(
            (u) => {
              const p = fly(k, lo + (end - lo) * u);
              p.y = Math.max(0.01, p.y);
              return p;
            },
            (u) => {
              const age = lo + (end - lo) * u;
              return (
                (0.0055 + 0.0125 * big) *
                (1 - (0.45 * age) / Tm) *
                (0.45 +
                  0.75 *
                    Math.pow(
                      0.5 + 0.5 * Math.sin(age * (0.9 + 0.3 * rnd(k)) + k * 2 - f * 0.35),
                      1.5
                    )) *
                clamp((Math.min(Tm, f - START - k * 1.1) - age + 0.4) / (k === 0 ? 10 : 6)) *
                clamp((age - Math.max(0, f - STOP - k * 0.3) + 0.6) / 1.2)
              );
            },
            k
          );
        }
      }
      for (let i = 0; i < 330; i++) {
        const k = i % 11,
          age = ((i * 0.618 * 30 + f * 0.0) % 27) + 1.5 * rnd(i),
          e = f - age;
        if (e < START + k * 1.1 || e > STOP) continue;
        const p = fly(k, age).add(
          V(rnd(i + 31) - 0.5, rnd(i + 57) - 0.5, rnd(i + 77) - 0.5).multiplyScalar(
            0.03 + 0.011 * age
          )
        );
        if (p.y > 0.012) {
          const z = 0.005 + 0.013 * rnd(i + 3) ** 2;
          if (i % 4 === 0)
            bit(
              group,
              'drop',
              p,
              new T.Quaternion().setFromUnitVectors(
                X,
                fly(k, age + 0.6)
                  .sub(fly(k, Math.max(0, age - 0.6)))
                  .normalize()
              ),
              z * 2.6,
              z,
              z
            );
          else spray(p, z);
        }
      }
      // 도는 바람결
      const wind = ease((f - 82) / 4) * (1 - ease((f - 98) / 8));
      if (wind > 0.02)
        for (let i = 0; i < 5; i++) {
          const r = 0.62 + ((0.16 * i) % 3) * 0.13 + 0.1 * i,
            y = 0.92 + 0.1 * i - 0.05 * (i % 2),
            L = [4, 5.5, 3.5, 5, 4.5][i];
          ribbons.add(
            (x) => {
              const e = f - x * L,
                h = at(f, 'Hips'),
                a = (path.yaw(e) + i * 76 + 20) * R;
              return V(
                h.x + Math.sin(a) * r * (1 + 0.22 * x),
                y + 0.1 * x + 0.05 * Math.sin(a * 1.0 + i),
                h.z + Math.cos(a) * r * (1 + 0.22 * x)
              );
            },
            (x) => 0.01 * Math.sin(Math.PI * clamp(x * 0.96 + 0.03)),
            [0.72, 0.62, 0.68],
            (x) => wind * 0.15 * Math.sin(Math.PI * x) ** 2
          );
        }
    }
    // 4컷: 바닥의 피가 한꺼번에 솟아 휘감기며 기운이 된다
    const n = f - BURST,
      foot = at(f, 'Hips').setY(0);
    if (n > -1.2) {
      const on = ease((n + 0.4) / 3.2),
        hold = 1 - 0.55 * ease((f - 140) / 10),
        behind = view.clone().setY(0).normalize();
      burst(
        BURST,
        foot
          .clone()
          .add(V(0, 1.15, 0))
          .addScaledVector(behind, 0.4),
        4.6,
        9,
        0.55
      );
      const deep = on * hold;
      show(
        far,
        foot
          .clone()
          .addScaledVector(behind, 1.5)
          .add(V(0, 1.72, 0)),
        6.4,
        3.4,
        deep * 0.42
      );
      show(
        mid,
        foot
          .clone()
          .addScaledVector(behind, 0.8)
          .add(V(0, 1.36, 0)),
        3.4,
        2.6,
        deep * 0.34
      );
      // 바닥에서 갈라져 솟아 양옆과 위로 휘감기는 큰 줄기들. 겉은 결이 흐르는 붉은 기운, 속은 핏줄기
      ARMS.forEach((A, j) => {
        const x = (n - A.late) / A.len;
        if (x <= 0) return;
        const hi = 1 - Math.pow(1 - clamp(x), 2.6),
          away = ease((f - 140) / 9.5),
          lo = away * 0.55,
          pos = (v) => {
            const p = A.curve.getPoint(clamp(v)),
              sway = v * (0.5 + 0.5 * v),
              w = n * 0.055 + j * 1.7;
            p.x += sway * (0.1 * Math.sin(w + v * 5) + 0.05 * Math.sin(w * 2.1 + v * 9));
            p.y += sway * (0.09 * Math.sin(w * 1.2 + v * 6 + 2) + 0.004 * n);
            p.z += sway * 0.08 * Math.sin(w * 0.9 + v * 4);
            return V(
              foot.x + AX.x * p.x + AZ.x * p.z,
              Math.max(0.015, p.y),
              foot.z + AX.z * p.x + AZ.z * p.z
            );
          };
        if (hi - lo < 0.05) return;
        arms.add(
          (u) => pos(lo + (hi - lo) * u),
          (u) => {
            const v = lo + (hi - lo) * u;
            return (
              A.w *
              (0.35 + 1.0 * Math.sin(Math.PI * Math.pow(clamp(v * 0.94 + 0.03), 0.8))) *
              (1 + 0.5 * away) *
              Math.pow(clamp((1 - u) / 0.22), 0.55)
            );
          },
          (u) =>
            deep *
            A.k *
            0.74 *
            (1 - away) *
            clamp((1 - u) / 0.12) *
            (lo > 0.001 ? clamp(u / 0.35) : 1),
          lo,
          hi,
          A.L,
          j
        );
        const gone = ease((f - 136) / 7);
        if (gone < 1)
          for (let m = 0; m < A.core; m++) {
            const th = (0.015 + 0.016 * rnd(j * 5 + m)) * (1 - gone);
            strands.add(
              (u) => {
                const v = (gone * 0.6 + (1 - gone * 0.6) * u) * hi * (1 - 0.3 * m),
                  p = pos(v),
                  q = v * A.L * 1.5 + m * 2.6 - n * 0.07,
                  r = A.w * 0.34 * Math.sin(Math.PI * clamp(v + 0.05));
                p.y += Math.sin(q) * r;
                p.x += Math.cos(q) * r * AX.x * 0.6;
                p.z += Math.cos(q) * r * AX.z * 0.6;
                p.y = Math.max(0.01, p.y);
                return p;
              },
              (u) =>
                th *
                  (0.35 +
                    0.9 * Math.pow(0.5 + 0.5 * Math.sin(u * 13 - n * 0.32 + m * 2 + j), 1.6)) *
                  Math.pow(clamp((1 - u) / 0.3), 0.7) *
                  clamp((u + 0.03) / 0.08) +
                0.0004,
              j * 3 + m
            );
          }
        for (let i = 0; i < 9; i++) {
          const g = (rnd(j * 40 + i) + n * 0.018) % 1;
          if (g > hi) continue;
          const p = pos(g),
            q = V(rnd(j + i * 7) - 0.5, rnd(j + i * 9) - 0.3, rnd(j + i * 11) - 0.5).multiplyScalar(
              A.w * 1.9
            );
          spray(p.add(q), (0.006 + 0.013 * rnd(i * 3 + j) ** 2) * (1 - away));
        }
      });
      for (let i = 0; i < 300; i++) {
        const L = 16 + 22 * rnd(i + 1),
          b = -L + ((((n + rnd(i + 2) * L * 3) % L) + L) % L),
          age = (((n + rnd(i + 2) * 200) % L) + L) % L;
        if (age > n) continue;
        const x = age / L,
          a = i * 2.39996 + x * (1.2 + 1.4 * rnd(i + 4)),
          r = 0.35 + 2.3 * rnd(i + 5),
          p = V(
            foot.x + Math.sin(a) * r,
            0.05 + x * (1.0 + 2.4 * rnd(i + 6)),
            foot.z + Math.cos(a) * r
          );
        sparks.add(
          p,
          i % 5 ? [2.2, 0.22, 0.1] : [2.8, 1.1, 0.5],
          0.01 + 0.018 * rnd(i + 8) ** 2,
          hold * Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(f * 1.3 + i))
        );
      }
    }
    forms.end?.();
    strands.end();
    ribbons.end();
    arms.end();
    sparks.end();
  }
  return { group, paint, sparks, clear };
}

// The draw ranges of these emitters are dense prefixes. Keep the original
// capacity for re-entry and context restore but only upload the live vertices.
function dirtyPrefix(g, vertices) {
  for (const k in g.attributes) {
    if (k === 'edgeSide') continue;
    const a = g.attributes[k];
    a.clearUpdateRanges();
    if (vertices > 0 && vertices < a.count) a.addUpdateRange(0, vertices * a.itemSize);
    a.needsUpdate = true;
  }
}
