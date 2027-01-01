import { T } from '/docs/ako/solo/act/model.ff6374f7d76fcf96.js';
const R = Math.PI / 180;
// 허리 마디: 아래 마디는 곧 올 모양으로 먼저 가고 위 마디는 늦게 따라와 등이 S자로 휜다
export function bend(pel, che, next, k) {
  const log = (q) => {
    const s = q.w < 0 ? -1 : 1,
      v = new T.Vector3(q.x, q.y, q.z).multiplyScalar(s),
      l = v.length();
    return l < 1e-9 ? v : v.multiplyScalar((2 * Math.atan2(l, q.w * s)) / l);
  };
  const r = log(pel.clone().invert().multiply(che)),
    d = next && k > 0 ? log(next).sub(r) : new T.Vector3(),
    m = d.length() / R;
  if (m > 1e-6) d.multiplyScalar((k * 16 * (1 - Math.exp((-m * 0.5) / 16))) / m);
  return (w) => {
    const v = r
        .clone()
        .multiplyScalar(w)
        .addScaledVector(d, 4 * w * (1 - w)),
      l = v.length();
    return l < 1e-9
      ? pel.clone()
      : pel.clone().multiply(new T.Quaternion().setFromAxisAngle(v.divideScalar(l), l));
  };
}
