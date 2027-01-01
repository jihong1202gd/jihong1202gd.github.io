import { moveDoes, moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
import { finished } from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import { rockAt } from '/docs/ako/combat/attack-volumes.6dead86dafe429f6.js';
import { submitPrograms } from '/docs/ako/combat/programs.ab56deb4df15dd08.js';
import { createCombat } from '/docs/ako/combat/index.885094d77bbf5ba2.js';
import { sample } from '/docs/ako/combat/stage/sampling.e821c5e2a34274b9.js';

// Draws private samples so the first fight meets no new shader.

// Prime the real skinned, transparent and FX shader variants on the same
// context. Only private samples are drawn. They never reach the input clock.
export async function prime(view, data, instance, current, feedback) {
  const state = createCombat(data, {
    auto: false,
    enemies: [{ id: 'A', x: 0, z: 2.6, h: 1.9 }],
  }).session.snapshot();
  const canvas = view.canvas,
    gl = view.renderer.getContext();
  const yieldFrame = () => canvas.turn?.() ?? new Promise((r) => requestAnimationFrame(r));
  // [move, frame, pilot]. The order of the first draws settles how overlapping blood
  // is layered, so add new frames at the end.
  const samples = [['melee.1',20],['blink',18],['blink.success',4],['blink.success',15],['blink.success',18],
    ['skill',28],['ranged.1',22],['heavy',23],['heavy',30],['skill',37],['intro',45],['liberation',52],['liberation',121],['outro',51],['intro',21],['liberation',75],['melee.1',1],['melee.1',9],['melee.1',16],['melee.3',1],['melee.3',2],['melee.3',8],['melee.3',27],['melee.4',11],['melee.4',17],['melee.4',24],['melee.5',53],['melee.5',56],['melee.5',109],['ranged.5',66],
    ['enhanced.1',28],['enhanced.2',32],['enhanced.3',35],['enhanced.4',42],['enhanced.5',33],['outro',46],['intro',25],['melee.1',22],['ranged.1',1],['ranged.1',8],['ranged.1',16],['ranged.3',1],['ranged.3',3],['ranged.3',9],['ranged.3',0],['ranged.3',39],['ranged.5',70],
    ['enhanced.1',14],['enhanced.1',22],['enhanced.2',10],['melee.1',19,'sanhua'],
    // First frames that bring in a mesh, texture or program of their own.
    ['intro',6],['skill',6],['skill',10],['skill',18],['heavy',12],['heavy',47],['ranged.5',25],['liberation',22],['melee.2',22],['ranged.1',38],['ranged.5',6],['enhanced.3',22],['enhanced.4',38]];
  if (canvas.style) canvas.style.visibility = 'hidden';
  try {
    view.resize(144, 72);
    function stage([id, frame, owner = 'ako'], phase) {
      const spec = data.actions[id],
        clip = spec.motion.primary;
      // The live projectile supplies the boulder, not the skeleton pose.
      // Exercise its mesh and vine materials before the first lift.
      const p = spec.projectile;
      let rock;
      if (moveDoes(id).throwsRock) {
        const [x, y, z] = p.origin;
        rock = rockAt({ start: { x, y, z }, end: { x: p.side, y, z: 2.6 } }, p, frame);
      }
      const s = {
        ...state,
        owner,
        tick: frame,
        actor: { ...state.actor, yaw: 0 },
        combat: {
          ...state.combat,
          stance: moveOf(id).primedStance ?? state.combat.stance,
          motion: {
            id,
            clip: clip.id,
            clipFrame: frame + clip.offset,
            frame,
            rock,
            target: 'A',
            execution: 1,
          },
        },
      };
      instance.prepareFrame(s);
      const hitting = spec.contacts.some((c) => c.at === frame);
      feedback.hits.clear();
      feedback.stompRings.clear();
      feedback.blinkStrike = null;
      if (hitting) feedback.hits.set('A', frame);
      const q = sample(s, instance, data, new Set(feedback.hits.keys()));
      if (moveDoes(id).answers && hitting)
        q.blinkStrike = { tick: s.tick, body: s.enemies[0] };
      view.paint(q, (t) => sample(s, instance, data, new Set(), t - q.f), [], phase);
      return q;
    }
    const linked = await submitPrograms(view, samples, stage, current);
    let lastYield = performance.now();
    for (const [index, pose] of samples.entries()) {
      if (!current()) return;
      await linked(index);
      if (!current()) return;
      stage(pose, 'warm');
      if (canvas.turn || performance.now() - lastYield > 9) {
        await yieldFrame();
        lastYield = performance.now();
      }
    }
    if (!current()) return;
    await finished(gl, { live: current, rest: yieldFrame, limit: 60000 });
  } finally {
    if (canvas.style) canvas.style.visibility = '';
  }
}
