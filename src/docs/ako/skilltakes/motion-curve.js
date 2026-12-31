export function track(keys) {
  const k = keys.map(([f, v, i, o]) => ({ f, v: [].concat(v), i, o }));
  const n = k[0].v.length,
    slope = (a, b, c) => (b.v[c] - a.v[c]) / (b.f - a.f);
  k.forEach((p, j) => {
    const a = k[j - 1],
      b = k[j + 1];
    p.mi = [];
    p.mo = [];
    for (let c = 0; c < n; c++) {
      const s0 = a ? slope(a, p, c) : 0,
        s1 = b ? slope(p, b, c) : 0;
      let m = 0;
      if (a && b && s0 * s1 > 0) {
        const h0 = p.f - a.f,
          h1 = b.f - p.f,
          w1 = 2 * h1 + h0,
          w2 = h1 + 2 * h0;
        m = (w1 + w2) / (w1 / s0 + w2 / s1);
      }
      p.mi[c] = p.i == null ? m : p.i.d ? p.i.d[c] : (p.i.at?.(c) ?? p.i) * s0;
      p.mo[c] = p.o == null ? m : p.o.d ? p.o.d[c] : (p.o.at?.(c) ?? p.o) * s1;
    }
  });
  return (f) => {
    if (f <= k[0].f) return k[0].v;
    if (f >= k.at(-1).f) return k.at(-1).v;
    let j = 1;
    while (k[j].f < f) j++;
    const a = k[j - 1],
      b = k[j],
      h = b.f - a.f,
      t = (f - a.f) / h,
      t2 = t * t,
      t3 = t2 * t;
    return a.v.map(
      (v, c) =>
        v * (2 * t3 - 3 * t2 + 1) +
        h * a.mo[c] * (t3 - 2 * t2 + t) +
        b.v[c] * (3 * t2 - 2 * t3) +
        h * b.mi[c] * (t3 - t2)
    );
  };
}
