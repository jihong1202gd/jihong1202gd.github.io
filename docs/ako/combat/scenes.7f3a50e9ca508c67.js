// Both combat pages use one channel to the 3D worker. They differ only in the
// stage that is built behind it.
const scenes = {
  arena: () => import('/docs/ako/combat/arena-view.66bde37a8b52b15d.js').then((m) => m.loadArena),
  solo: () => import('/docs/ako/solo/arena.07cdbf7a5c7763f9.js').then((m) => m.loadSolo),
};
export function sceneLoader(name = 'arena') {
  if (!Object.hasOwn(scenes, name)) throw Error('Unknown combat scene ' + name);
  return scenes[name]();
}
