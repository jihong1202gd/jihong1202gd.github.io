// 4타의 무기 형태에 딸린 이펙트. 공개본의 ParticleForms(핏방울·늘어진 핏줄기·안개)로만 그린다. 단위는 미터
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { formGeometry, formMaterial } from '/docs/ako/tripo-forms.9daf517588d5dcee.js';
const V = (x, y, z) => new T.Vector3(x, y, z),
  X = V(1, 0, 0);
const rnd = (i) => {
  const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return q - Math.floor(q);
};
const turn = (d) => new T.Quaternion().setFromUnitVectors(X, d.clone().normalize());
const deep = 0x8c0b31,
  red = 0xc50a2e,
  rose = 0xe82046;
// 핏조각: 공개본의 핏줄기·방울 모양에 채찍과 같은 재질을 입혀 한 번에 그린다
const pools = new WeakMap();
function pool(group) {
  if (!pools.has(group)) pools.set(group, { bits: {}, smokes: [], used: 0, style: 'm64' });
  return pools.get(group);
}
export function release(parent) {
  const p = pools.get(parent);
  if (!p) return;
  for (const b of Object.values(p.bits)) {
    b.dispose();
    b.material.dispose();
    b.removeFromParent();
  }
  p.mark?.material?.map?.dispose();
  pools.delete(parent);
}
// One batch, one material and the same matrices. Keep both index ranges in
// this emitter's private geometry. The imported template stays immutable.
function fitParticleSurface(mesh, encoded, expected, wet) {
  const original = mesh.geometry;
  if (original.index?.count !== expected || original.attributes.position.count > 65535) return;
  const packed = atob(encoded),
    short = packed.length / 2;
  const index = new Uint16Array(expected + short);
  index.set(original.index.array);
  for (let i = 0; i < short; i++) {
    const v = packed.charCodeAt(i * 2) | (packed.charCodeAt(i * 2 + 1) << 8);
    if (v >= original.attributes.position.count) return;
    index[expected + i] = v;
  }
  const geometry = (mesh.geometry = original.clone());
  geometry.setIndex(new T.BufferAttribute(index, 1));
  geometry.setDrawRange(0, expected);
  mesh.addEventListener('dispose', () => geometry.dispose());
  const view = new T.Matrix4(),
    small = new WeakMap();
  mesh.onBeforeRender = function (renderer, scene, camera) {
    const high = () => {
      geometry.setDrawRange(0, expected);
      small.set(camera, false);
    };
    if (!camera.isPerspectiveCamera || !this.count) return high();
    const a = this.instanceMatrix.array;
    const e = view.multiplyMatrices(camera.matrixWorldInverse, this.matrixWorld).elements;
    const scale2 = Math.max(
      e[0] ** 2 + e[1] ** 2 + e[2] ** 2,
      e[4] ** 2 + e[5] ** 2 + e[6] ** 2,
      e[8] ** 2 + e[9] ** 2 + e[10] ** 2
    );
    const pixel = renderer.domElement.height * Math.abs(camera.projectionMatrix.elements[5]) * 0.5;
    const limit = small.get(camera) ? 22 : 17;
    const bound = (pixel / limit + 0.5) ** 2 * scale2;
    for (let j = 0; j < this.count * 16; j += 16) {
      // Neither an airborne droplet nor a close-up may lose its original outline.
      if (
        wet &&
        (a[j + 13] > 0.012 ||
          Math.abs(a[j + 5] - 0.004) > 1e-6 ||
          Math.abs(a[j + 4]) + Math.abs(a[j + 6]) > 1e-6)
      )
        return high();
      const z = -(a[j + 12] * e[2] + a[j + 13] * e[6] + a[j + 14] * e[10] + e[14]);
      const length2 =
        a[j] ** 2 +
        a[j + 1] ** 2 +
        a[j + 2] ** 2 +
        a[j + 4] ** 2 +
        a[j + 5] ** 2 +
        a[j + 6] ** 2 +
        a[j + 8] ** 2 +
        a[j + 9] ** 2 +
        a[j + 10] ** 2;
      if (z <= 0 || bound * length2 > z * z) return high();
    }
    small.set(camera, true);
    geometry.setDrawRange(expected, short);
  };
}
const settledIndex =
  'XgBRAAEAAQBRAB0AAQAdAMMGAQDDBukAEQHpAMMGFwhKAB0AFwgdAEsASwAdAEwATAAdAE0ATQAdAFEATgZRAF4AAQDFAfcBxQEBAHsAewABAIwAmQHFAXsAuACMAAEAewCMALgAewC4AJABTgG4AM0AzQC4AOYA5gDcAM0A6QDmALgAuAABAOkA6QARAeYAEQHDBvAGTgHNANwATgHcAEIBTgFQAZABaAFuAVABUAFuAZABbgGZAZABewCQAZkBkAG4AE4BmQFuAWgBmQFoAcUBxQFoAb8BxQG/AcoBxQHKAdQBAQD3AV4A9wEOAl4ADgL3AcUBDgLFAdQBDgLUAegBUAE4AmgBOAJfAhkDOAJQAV8CUAFOAV8CQgFfAk4BggJCAdwAQgGCAl8C4AOCAtwAaAE4Ar8BOAIZA78ByQLUAcoBvwEZA+UCvwHlAsoBygHlAskC5QLyAskC6AHJAvICyQLoAdQBHgPlAhkD7gPlAh4D5QLuA/IC8gLuA2QF7gMeA08D7gNPA/0DqAMeAxkDHgOoA08DqAMZA18CuwOoA88DqANfAs8DzwNfAoICzwOOBLsDjgTPA4ICuwOOBDEEjgSCAuAD/QNPA6gD/QOoAz8EuwM/BKgDMQSOBJ8EPwQxBJ8EuwMxBD8E7gQ/BHMEPwSfBHMEnwSOBOADcwSfBMAEwASfBOADcwSSB0UHkgdzBL4EcwTABL4EBQUtBVMFEQUFBVMFBQURBe4E7gQRBT8EPwQRBVMFLQUFBS4FLgUFBe4ELgXuBFcHVwfuBHMEPwRTBf0DUwW1Bf0D/QO1BWQF/QNkBe4DrAV8BvICZAW1BawFZAWsBfICrAW1BU4GTga1BfAF8AW1BVMFBgbwBVMFUwUtBQYGBgYtBS4FLgUqBwYGBgYqB9kG2QYqBzgHBgbZBr4GBga+BvAFrAVOBl4ASgBOBvAFXgAOAnwGXgB8BqwFfAYOAugBfAboAfICUQBOBoUGUQCFBk0AhQZOBocGhQaHBk0ATQCHBksAhwZOBhcIhwYXCEsASgDwBb4GSgC+Bh0AHQC+BsMGwwa+BtkGwwbZBvAG2QY4B/AGLgVXByoHKgdFBzgHRQcqB1cHRQdXB3MEOAdFB5IHOAeSB/AG8AaSB6cHEQHwBuwH3AARAewHEQHcAOYA3ADABOADzgfcAOwHzgfABNwAwATOB74E8AanB+wH7AenB84Hpwe+BM4HvgSnB5IHSgAXCEwAFwhOBkwATABOBksASwBOBk0ATQBOBkoATQBKAEwA';
export function bit(group, shape, p, q, sx, sy, sz) {
  const { bits, style } = pool(group);
  let b = bits[shape];
  if (!b) {
    const m = new T.InstancedMesh(
      formGeometry(shape),
      formMaterial(0xea1635, 1, 'whip', style),
      600
    );
    m.name = 'Extra bits';
    m.material.defines = { ...m.material.defines, BIT_FX: 1 };
    m.frustumCulled = false;
    m.renderOrder = 3;
    m.count = 0;
    if (shape === 'drop' && group.name === 'Extra' && group.parent?.name === 'Melee performance') {
      fitParticleSurface(m, settledIndex, 9204, true);
    }
    group.add(m);
    b = bits[shape] = m;
  }
  if (b.count < 600) {
    b.setMatrixAt(b.count++, new T.Matrix4().compose(p, q, V(sx, sy, sz)));
    dirtyInstances(b);
  }
}
export function clear(parent, style = 'm64') {
  const bag = pool(parent),
    { bits, smokes, windGroup, mark } = bag;
  bag.used = 0;
  bag.style = style;
  for (const k in bits) bits[k].count = 0;
  for (const o of smokes) o.visible = false;
  if (windGroup) windGroup.visible = false;
  if (mark) mark.visible = false;
}
export const clearRanged = (parent) => clear(parent, 'range');
// 채찍을 따라 튀는 피. line: 채찍 점들, trail(p,u): 채찍이 지나온 쪽(피가 남는 쪽)

export function smoke(group, p, w, h, color, alpha, seed, t) {
  const bag = pool(group),
    { smokes } = bag;
  let m = smokes[bag.used++];
  if (!m) {
    m = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          tint: { value: new T.Color() },
          alpha: { value: 0 },
          seed: { value: 0 },
          t: { value: 0 },
          size: { value: new T.Vector2() },
        },
        vertexShader:
          'varying vec2 u;uniform vec2 size;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*size;gl_Position=projectionMatrix*c;}',
        fragmentShader: `varying vec2 u;uniform vec3 tint;uniform vec2 size;uniform float alpha,seed,t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n(p);p=p*2.03+17.;k*=.5;}return a;}
      void main(){vec2 q=(u-.5)*size*vec2(2.6,3.4)+seed*13.7;q.y-=t*.35;vec2 w=vec2(fbm(q+3.1),fbm(q+9.2));float d=fbm(q+2.6*w);vec2 e=(u-.5)*2.;float edge=1.-smoothstep(.15,1.,length(e));float a=alpha*edge*smoothstep(.44,.80,d)*1.3;gl_FragColor=vec4(tint*(.10+1.55*d*d),a);
      #include <colorspace_fragment>
      }`,
      })
    );
    m.frustumCulled = false;
    m.renderOrder = 2;
    smokes.push(m);
    group.add(m);
  }
  const u = m.material.uniforms;
  m.visible = true;
  m.position.copy(p);
  u.size.value.set(w, h);
  u.tint.value.set(color);
  u.alpha.value = alpha;
  u.seed.value = seed;
  u.t.value = t;
}
export function aura(group, at, power = 1, t = 0) {
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996,
      r = 0.45 + 1.25 * rnd(i * 3 + 2),
      z = r * Math.cos(a);
    if (z > 0.9) continue;
    smoke(
      group,
      V(at.x + 1.25 * r * Math.sin(a), 0.34 + 0.22 * rnd(i * 5), at.z + z - 0.25),
      1.7 + 0.8 * rnd(i * 7),
      0.72 + 0.35 * rnd(i * 9),
      i % 3 ? '#6f6064' : '#7d3a44',
      0.85 * power,
      i * 1.7,
      t
    );
  }
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1; // 등 뒤로 오르는 가는 줄기
    smoke(
      group,
      V(at.x + s * (0.22 + 0.1 * i * 0.5), 1.15 + 0.28 * rnd(i * 4 + 1) + 0.05 * i, at.z - 0.35),
      0.42,
      1.35,
      '#76525a',
      0.34 * power,
      i * 2.3 + 40,
      t
    );
  }
}
// 도는 몸을 따라 치마 둘레에 남는 옅은 바람결

export function wind(group, center, arcs) {
  let { windGroup } = pool(group);
  if (!windGroup) {
    windGroup = pools.get(group).windGroup = new T.Group();
    group.add(windGroup);
  }
  let ri = 0;
  for (const m of windGroup.children) m.visible = false;
  windGroup.visible = true;
  for (const [r, y, a0, a1, w, tilt = 0] of arcs) {
    const N = 40,
      pos = [],
      al = [],
      ix = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        a = ((a0 + (a1 - a0) * u) * Math.PI) / 180,
        k = w * Math.sin(Math.PI * u);
      for (const s of [-1, 1]) {
        pos.push(
          center.x + (r + s * k * 0.4) * Math.sin(a),
          y + s * k * 0.5 + tilt * r * Math.cos(a),
          center.z + (r + s * k * 0.4) * Math.cos(a)
        );
        al.push(s < 0 ? 0 : Math.sin(Math.PI * u) * 0.55);
      }
      if (i < N) {
        const b = i * 2;
        ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const reused = windGroup.children[ri++];
    if (reused) {
      const g = reused.geometry;
      g.attributes.position.array.set(pos);
      g.attributes.position.needsUpdate = true;
      g.attributes.al.array.set(al);
      g.attributes.al.needsUpdate = true;
      g.computeBoundingSphere();
      reused.visible = true;
      continue;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('al', new T.Float32BufferAttribute(al, 1));
    g.setIndex(ix);
    windGroup.add(
      new T.Mesh(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          vertexShader:
            'attribute float al;varying float v;void main(){v=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(.93,.90,.93,v);}',
        })
      )
    );
  }
}
// 화를 참는 표시(콘티 5컷의 머리 옆 붉은 핏대)

export function vein(group, p, size) {
  let { mark } = pool(group);
  if (!mark) {
    const c =
      typeof OffscreenCanvas === 'function'
        ? new OffscreenCanvas(128, 128)
        : document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.lineWidth = 13;
    x.lineCap = 'round';
    x.strokeStyle = '#d3122c';
    x.translate(64, 64);
    x.rotate(0.2);
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.moveTo(14, 50);
      x.quadraticCurveTo(15, 15, 50, 14);
      x.stroke();
      x.rotate(Math.PI / 2);
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    mark = pools.get(group).mark = new T.Sprite(
      new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })
    );
    mark.renderOrder = 6;
    group.add(mark);
  }
  mark.visible = true;
  mark.position.copy(p);
  mark.scale.setScalar(size);
}

// Spawns are dense and reset to index zero every paint. Grow a single
// pending range instead of issuing an update for each particle.
function dirtyInstances(mesh) {
  const a = mesh.instanceMatrix,
    ranges = a.updateRanges;
  if (mesh.count === 1 || !ranges.length) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, mesh.count * 16);
    a.needsUpdate = true;
  } else ranges[0].count = mesh.count * 16;
}
