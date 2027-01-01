import { keeps } from '/docs/ako/combat/contract.3dd0a36de1cba94a.js';

// Both combat pages use one channel to the 3D worker. They differ only in the
// stage that is built behind it.
const scenes = {
  arena: () => import('/docs/ako/combat/arena-view.88a020e809a64992.js').then((m) => m.loadArena),
  solo: () => import('/docs/ako/solo/arena.61571936ff295b3b.js').then((m) => m.loadSolo),
};
export async function sceneLoader(name = 'arena') {
  if (!Object.hasOwn(scenes, name)) throw Error('Unknown combat scene ' + name);
  const load = await scenes[name]();
  return async (...args) => {
    const stage = await load(...args);
    return stage && keeps('stage', stage);
  };
}
