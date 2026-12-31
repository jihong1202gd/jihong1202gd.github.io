// Bytes can arrive in either order. An effect may only bind the completed
// rig of its own scene. A detached or failed scene cannot wake a newer one.
const tasks = new WeakMap();
export function preparingRig(view, job) {
  const promise = Promise.resolve(job);
  tasks.set(view, promise);
  const forget = () => {
    if (tasks.get(view) === promise) tasks.delete(view);
  };
  promise.then(forget, forget);
  return promise;
}
export async function requireRig(view, current) {
  if (!view.akoRig) await tasks.get(view);
  if (!current()) return false;
  if (!view.akoRig) throw Error('Rig unavailable for effect attachment');
  return true;
}
