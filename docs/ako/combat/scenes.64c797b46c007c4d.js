// Both combat pages use one channel to the 3D worker. They differ only in the
// stage that is built behind it.
const scenes = {
  arena: () => import('/docs/ako/combat/arena-view.96b220755282519c.js').then((m) => m.loadArena),
  solo: () => import('/docs/ako/solo/arena.1b3a51e3acb7a617.js').then((m) => m.loadSolo),
};
export function sceneLoader(name = 'arena') {
  if (!Object.hasOwn(scenes, name)) throw Error('Unknown combat scene ' + name);
  return scenes[name]();
}
