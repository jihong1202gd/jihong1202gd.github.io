// Both the reader and a live combat lease share a single immutable source plan.
// Per-instance meshes are private. The preparation itself never owns a scene.
export async function prepareEffects(scope, provider) {
  const pages = scope?.effectPages ?? [scope];
  const melee = pages.find((p) => p === 8 || (p >= 21 && p <= 25));
  const bank = melee ?? pages.find((p) => p === 28);
  const studio =
    pages.find((p) => [8, 15, 18, 19, 20, 26, 27, 28, 29, 33].includes(p)) ??
    pages.find((p) => p === 24);
  const demand = provider.catalog.forPage(scope);
  const jobs = [
    ['TripoFlux', () => provider.forms(), true],
    ['TripoMelee', () => (bank === undefined ? null : provider.melee(bank)), bank !== undefined],
    [
      'TripoSuite',
      () => (studio === undefined ? null : provider.studio(studio)),
      studio !== undefined,
    ],
    ...demand.map(({ type, id }) => [
      id,
      () => (type === 'model' ? provider.model(id) : provider.texture(id)),
      true,
    ]),
  ];
  const values = await Promise.allSettled(jobs.map(([, load]) => Promise.resolve().then(load)));
  let failure;
  const missing = [],
    assets = new Map();
  values.forEach((r, i) => {
    const [id, , required] = jobs[i];
    if (r.status === 'rejected' || (required && r.value == null)) {
      missing.push(id);
      if (!failure || r.reason?.retryAfterMs > (failure.retryAfterMs ?? 0))
        failure = r.reason ?? Error('Missing ' + id);
    } else if (i >= 3) assets.set(id, r.value);
  });
  if (missing.length) {
    const e = Error('Effect sources unavailable: ' + missing.join(','), { cause: failure });
    e.missing = missing;
    e.retryAfterMs = failure.retryAfterMs;
    throw e;
  }
  const [forms, jets, full] = values.map((r) => r.value);
  return Object.freeze({
    assets,
    forms,
    jets,
    studio: full,
    melee: melee == null ? null : jets,
    retain: () => provider.retain(forms, jets, full, ...assets.values()),
    instantiate: (value) => provider.instantiate(value),
    instance(name) {
      if (!assets.has(name)) throw Error('Undeclared model ' + name);
      return provider.instantiate(assets.get(name));
    },
  });
}
