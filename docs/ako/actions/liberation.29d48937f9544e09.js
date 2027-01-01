import { held, mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const liberation = {
  id: 'liberation',
  sheet: 29,
  traits: ['opensFlowers', 'sideLens', 'usesStudio', 'playsOnce', 'hasNoNext'],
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
};
