// What a combat stage and a combat surface promise. The worker and the page,
// the proposal and the practice page are interchangeable because all of them
// are checked against the same list when they open.
const method = (v) => typeof v === 'function';
const promises = {
  // Draws states. Lives in the worker or on the page.
  stage: {
    observe: method,
    render: method,
    resize: method,
    clear: method,
    receipt: method,
    finish: method,
    dispose: method,
    everyStep: (v) => typeof v === 'boolean',
    lease: (v) => method(v?.sample) && method(v?.dispose),
  },
  // What a page holds, wherever the stage behind it is.
  surface: {
    observe: method,
    render: method,
    committed: method,
    resize: method,
    clear: method,
    dispose: method,
    lease: (v) => method(v?.sample) && method(v?.dispose),
  },
};
export function keeps(promise, value) {
  const broken = Object.entries(promises[promise])
    .filter(([name, holds]) => !holds(value[name]))
    .map(([name]) => name);
  if (broken.length) throw TypeError(`A combat ${promise} breaks its promise: ${broken.join(', ')}`);
  return value;
}
