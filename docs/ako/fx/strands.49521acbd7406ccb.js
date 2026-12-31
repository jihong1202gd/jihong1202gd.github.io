// 굽은 핏줄기 대롱. 근거리 extra-fx.js에서 그대로 옮겼다(65차 원거리용)
import { V } from '/docs/ako/fx/basics.426084e03daa2422.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
export class Strands {
  constructor(group, MAX = 42, RINGS = 26, SIDES = 7) {
    this.max = MAX;
    this.rings = RINGS;
    this.sides = SIDES;
    const n = MAX * RINGS * SIDES,
      g = (this.g = new T.BufferGeometry()),
      ix = [];
    for (const [k, s] of [
      ['position', 3],
      ['normal', 3],
      ['along', 3],
    ])
      g.setAttribute(
        k,
        new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage)
      );
    for (let m = 0; m < MAX; m++)
      for (let i = 0; i < RINGS - 1; i++)
        for (let j = 0; j < SIDES; j++) {
          const o = m * RINGS * SIDES,
            a = o + i * SIDES + j,
            b = o + i * SIDES + ((j + 1) % SIDES);
          ix.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
    g.setIndex(ix);
    // The phase consists of a fixed ring parameter plus a per-strip seed.
    // A reused slot is refreshed when its seed changes. Keep dirty intervals
    // until Three actually uploads them (a hidden render may be skipped).
    this.phaseSeeds = new Float64Array(MAX).fill(NaN);
    const phase = new T.BufferAttribute(new Float32Array(n), 1);
    phase.setUsage(T.DynamicDrawUsage);
    phase.onUpload(() => phase.clearUpdateRanges());
    g.setAttribute('strandPhase', phase);
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        vertexShader: `attribute vec3 along;attribute float strandPhase;varying vec3 n,t,e;varying float s;void main(){n=normalMatrix*normal;t=(modelViewMatrix*vec4(along.xyz,0.)).xyz;s=strandPhase;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec3 n,t,e;varying float s;void main(){vec3 N=normalize(n),D=normalize(e),A=normalize(t);if(dot(N,D)<0.)N=-N;vec3 k=normalize(vec3(-.30,.74,.60));float up=dot(N,normalize(k-A*dot(k,A)*.96)),f=abs(dot(N,D)),g=.5+.5*sin(s*21.+1.7*sin(s*7.));
        vec3 c=mix(vec3(.035,.0002,.001),vec3(.34,.0024,.007),smoothstep(-.35,.8,up))+vec3(.46,.006,.012)*pow(1.-f,2.2);c+=vec3(1.,.27,.23)*smoothstep(.90,.96,up)*(.3+.7*g)*.8+vec3(.9,.66,.6)*smoothstep(.96,.988,up)*smoothstep(.7,.97,g);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.name = 'Extra strands';
    group.add(this.mesh);
    this.n = 0;
  }
  begin() {
    this.n = 0;
  }
  add(point, radius, seed = 0) {
    if (this.n >= this.max) return;
    const RINGS = this.rings,
      SIDES = this.sides;
    const index = this.n;
    const start = index * RINGS * SIDES;
    if (this.phaseSeeds[index] !== seed) {
      this.phaseSeeds[index] = seed;
      const attribute = this.g.attributes.strandPhase;
      for (let i = 0; i < RINGS; i++) {
        const first = start + i * SIDES;
        attribute.array.fill(i / (RINGS - 1) + seed, first, first + SIDES);
      }
      const range = attribute.updateRanges[0];
      if (!range) {
        attribute.addUpdateRange(start, RINGS * SIDES);
      } else {
        const end = Math.max(range.start + range.count, start + RINGS * SIDES);
        range.start = Math.min(range.start, start);
        range.count = end - range.start;
      }
      attribute.needsUpdate = true;
    }
    const o = this.n++ * RINGS * SIDES,
      { position: P, normal: N, along: A } = this.g.attributes,
      pts = Array.from({ length: RINGS }, (_, i) => point(i / (RINGS - 1)));
    let side = null;
    for (let i = 0; i < RINGS; i++) {
      const t = pts[Math.min(RINGS - 1, i + 1)]
        .clone()
        .sub(pts[Math.max(0, i - 1)])
        .normalize();
      if (!side) {
        side = V(0, 1, 0).cross(t);
        if (side.lengthSq() < 0.01) side = V(1, 0, 0).cross(t);
      }
      side.addScaledVector(t, -side.dot(t)).normalize();
      const b = t.clone().cross(side),
        r = radius(i / (RINGS - 1));
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2,
          q = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)),
          v = o + i * SIDES + j;
        P.setXYZ(v, pts[i].x + q.x * r, pts[i].y + q.y * r, pts[i].z + q.z * r);
        N.setXYZ(v, q.x, q.y, q.z);
        A.setXYZ(v, t.x, t.y, t.z);
      }
    }
  }
  end() {
    dirtyPrefix(this.g, this.n * this.rings * this.sides);
    this.g.setDrawRange(0, this.n * (this.rings - 1) * this.sides * 6);
    this.mesh.visible = this.n > 0;
  }
}

// The draw ranges of these emitters are dense prefixes. Keep the original
// capacity for re-entry and context restore but only upload the live vertices.
function dirtyPrefix(g, vertices) {
  for (const k in g.attributes) {
    if (k === 'strandPhase') continue;
    const a = g.attributes[k];
    a.clearUpdateRanges();
    if (vertices > 0 && vertices < a.count) a.addUpdateRange(0, vertices * a.itemSize);
    a.needsUpdate = true;
  }
}
