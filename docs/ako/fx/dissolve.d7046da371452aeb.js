import { V, clamp, rnd } from '/docs/ako/fx/basics.426084e03daa2422.js';
export const line = (n, keys) => {
  if (n <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (n <= keys[i][0]) {
      const [a, p] = keys[i - 1],
        [b, q] = keys[i];
      return p + ((q - p) * (n - a)) / (b - a);
    }
  return keys.at(-1)[1];
};
export const BODY = [
    [1, 1],
    [2, 0.74],
    [3, 0.36],
    [4, 0],
    [7, 0],
    [8, 0.34],
    [9, 0.68],
    [10, 0.92],
    [11, 1],
  ],
  WEAPON = [
    [0, 1],
    [1, 0.74],
    [2, 0.36],
    [3, 0],
    [5, 0],
    [6, 0.34],
    [7, 0.72],
    [8, 1],
  ];
// 삭는 무늬는 맨 처음 자세의 좌표로 그려서 몸이 움직여도 피부 위에 붙어 있다. 녹는 순서만 지금 높이로 정한다
function coat(mat, u) {
  const before = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '|ako-vanish-1';
  mat.onBeforeCompile = function (s, ...a) {
    before.call(this, s, ...a);
    const vs = '#include <project_vertex>',
      fs = '#include <clipping_planes_fragment>';
    if (!s.vertexShader.includes(vs) || !s.fragmentShader.includes(fs)) return;
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'varying vec4 akoMelt;uniform float akoUnit;\n' +
      s.vertexShader.replace(
        vs,
        'akoMelt=vec4(position*akoUnit,(modelMatrix*vec4(transformed,1.)).y);\n' + vs
      );
    s.fragmentShader =
      'varying vec4 akoMelt;uniform float akoBody;\n' +
      s.fragmentShader
        .replace(
          fs,
          fs +
            `
      float akoGlow=0.;
      if(akoBody<.9999){vec3 p=akoMelt.xyz*vec3(26.,13.,26.);vec3 c=sin(p+1.7*cos(p.zxy*.57)+.52*sin(p.yzx*2.6));
        float m=.5+dot(c,vec3(.22,.15,.13)),e=akoBody-(.52*m+.48*clamp(akoMelt.w/1.35,0.,1.));if(e<0.)discard;akoGlow=1.-smoothstep(.015,.10,e);}
    `
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=mix(outgoingLight,vec3(.95,.018,.045)+vec3(.9,.34,.28)*pow(akoGlow,9.),akoGlow);\n#include <opaque_fragment>'
        );
  };
  mat.needsUpdate = true;
}

// One shader and one body sampler per animated character. Consumers have
// independent histories. Only the layer currently hiding the skin may restore it.
const active = new WeakMap();
function open(model) {
  const meshes = [],
    original = new Map(),
    fill = { value: 1 },
    unit = { value: 1 };
  let tall = 0;
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    meshes.push(o);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    tall = Math.max(tall, max.x - min.x, max.y - min.y, max.z - min.z);
    for (const m of [].concat(o.material)) {
      if (original.has(m)) continue;
      original.set(m, [m.onBeforeCompile, m.customProgramCacheKey]);
      coat(m, { akoBody: fill, akoUnit: unit });
    }
  });
  unit.value = 1.86 / Math.max(0.0001, tall);
  const cast = meshes.map((o) => o.castShadow);
  function sample(count) {
    model.updateWorldMatrix(true, true);
    const len = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
    return Array.from({ length: count }, (_, i) => {
      let c = Math.floor(rnd(i * 3 + 2) * len);
      const m = meshes.find((q) => {
        const n = q.geometry.attributes.position.count;
        if (c < n) return true;
        c -= n;
        return false;
      });
      return m.getVertexPosition(c, V()).applyMatrix4(m.matrixWorld);
    });
  }
  function apply(k) {
    fill.value = k;
    meshes.forEach((o, i) => {
      o.visible = k > 0;
      o.castShadow = cast[i] && k > 0.5;
    });
  }
  return {
    meshes,
    apply,
    sample,
    get fill() {
      return fill.value;
    },
    users: 0,
    owner: null,
    close() {
      apply(1);
      for (const [m, [before, key]] of original) {
        m.onBeforeCompile = before;
        m.customProgramCacheKey = key;
        m.needsUpdate = true;
      }
      original.clear();
    },
  };
}
export function borrowBody(model) {
  if (!active.has(model)) active.set(model, open(model));
  const state = active.get(model);
  state.users++;
  let isClosed = false;
  const control = {
    meshes: state.meshes,
    sample: state.sample,
    frame(n) {
      state.owner = control;
      state.apply(n == null ? 1 : line(n, BODY));
    },
    reset() {
      if (state.owner === control) {
        state.apply(1);
        state.owner = null;
      }
    },
    dispose() {
      if (isClosed) return;
      isClosed = true;
      control.reset();
      if (--state.users === 0) {
        state.close();
        active.delete(model);
      }
    },
  };
  return control;
}

export function bodyFill(model) {
  return active.get(model)?.fill ?? 1;
}

// A body leaves as a stream along the floor. These three shape it: a point
// beside the stream, its rippling path, and how thick each thread swells.
export const beside = (river, i) => (u, spread, height) => {
  const q = river.getPoint(u),
    t = river.getTangent(u);
  return q
    .add(V(t.z, 0, -t.x).multiplyScalar((rnd(i + Math.round(u * 50)) - 0.5) * spread))
    .setY(height);
};
export const current = (curve, lo, hi, i, n) => (u) => {
  const x = lo + (hi - lo) * u,
    p = curve.getPoint(x);
  p.y = Math.max(0.018, p.y + 0.03 * Math.sin(x * 13 + i + n * 0.5) * Math.sin(Math.PI * x));
  return p;
};
export const swell = (r, i) => (u) =>
  r *
  Math.pow(Math.sin(Math.PI * clamp(0.03 + u ** 0.8 * 0.95)), 0.75) *
  (0.7 + 0.3 * Math.sin(u * 11 + i) + 0.18 * Math.sin(u * 29 + i * 2));
