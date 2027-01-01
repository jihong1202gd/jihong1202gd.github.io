// Every entry answers every trait with true or false, also the ones it lacks.
export function answers(entries) {
  const names = [...new Set(entries.flatMap(([, traits]) => traits))];
  const answer = (traits) =>
    Object.freeze(Object.fromEntries(names.map((name) => [name, traits.includes(name)])));
  const known = new Map(entries.map(([id, traits]) => [id, answer(traits)]));
  const none = answer([]);
  return (id) => known.get(id) ?? none;
}
