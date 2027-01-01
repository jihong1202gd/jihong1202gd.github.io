import { ease, span } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held, mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const liberation = {
  id: 'liberation',
  sheet: 29,
  traits: ['opensFlowers', 'sideLens', 'usesStudio', 'playsOnce', 'hasNoNext', 'hidesAim', 'keepsHeading', 'hidesTrails', 'isCutscene', 'stopsTime'],
  // metres to the first opponent at the start
  distance: 4.4,
  // body clips, and the source frames they cover
  takes: [{ "label": "공명 해방 · 콘티 카메라", "first": 0, "last": 150, "origin": 0, "fps": 60, "clip": 20 }],
  // when blood gathers into a weapon and when it scatters
  material: {
    heart: (s) => held(s.f, [12, 18], [28, 40], 'gesture'),
    residue: (s) => [mark('Candelabrum', 'candelabrum', s.p.end - 8, 8, 'left', 0.31)],
  },
  // the top view
  diagram: {
    caption: ({ done }) => (done ? '전투 복귀' : '전투 시간 정지'),
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [8, 12, 18, 47, 88, 110],
  },
  // the simple body that stands in for her model
  stand: {
    turn: ({ f }) => 2 * Math.PI * ease((f - 70) / 40),
    winks: [15, 27],
    heart: { frames: [12, 40], at: [0.2, 1.88] },
    carriesFrom: 40,
  },
  // the heart of blood
  heart: {
    place: ({ f }, { face, right, up, ahead, lens, melts }) => ({
      slot: 'head',
      facing: lens,
      anchor: face()
        ?.addScaledVector(right, 0.145)
        .addScaledVector(up, 0.08)
        .addScaledVector(ahead, 0.12),
      size: melts ? 0.078 * (1 - ease(span(f, 28, 40))) : 0.078,
      phase: span(f, 12, 39),
    }),
  },
  // last frame she follows the target
  turnsUntil: () => -1,
  // the lines it adds to the reach of its attack
  strokes: 'candles',
  // the flowers that open
  flowers: 'candles',
  // words on its sheet
  copy: {
    process: '컷신',
    restart: '컷신',
  },
  // shape of its storyboard
  cutFormat: 'cutscene',
  // what it does in the live fight
  moves: {
    liberation: {
      name: '공명 해방',
      does: ['commanded', 'ignoresTarget', 'isFilm'],
      command: 'liberation',
    },
  },
};
