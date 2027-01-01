import { ease } from '/docs/ako/actions/ease.93ac40c9f0595548.js';

export const wait = {
  id: 'wait',
  sheet: 14,
  traits: ['blink', 'branchesOnWait', 'hidesProcess', 'hidesAim', 'waitsForBlow'],
  // metres to the first opponent at the start
  distance: 4.2,
  // the top view
  diagram: {
    caption: ({ p, f, blink }) => {
      if (blink?.success) return f < blink.contact + 7 ? '반격 성공 · 배후 이동' : '공격자 배후';
      if (f >= p.end) return '대기 만료';
      if (f >= blink?.start) return blink.projectile ? '적 투사체 접근' : '공격 빗나감';
      return f < 10 ? '중립 회피 · 백스텝' : f < 30 ? '안개화' : '반격 대기';
    },
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 5, 18, 40, 65],
  },
  // the simple body that stands in for her model
  stand: {
    pose: ({ p, f, mode }, pose, { poses, blend }) => {
      if (mode.branch === undefined) return pose;
      const waiting = blend(poses.idle, poses[p.poses[mode.branch]], ease((f - 28) / 7));
      if (f < 30 || mode.branch !== 1) return waiting;
      const tremor = Math.sin(f * 1.72) * 0.022;
      return waiting.map((v, i) => (i < 2 ? [v[0] + tremor, v[1], v[2]] : v));
    },
    eyes: ({ mode }) => (mode.branch === 0 ? 0.42 : 0.75),
  },
  // words on its sheet
  copy: {
    action: '선행 구간',
    performance: '무적 연기 구간',
    paths: [
      [15, '공격이 닿으면 성공 · 16쪽 →'],
      [16, '72f까지 닿지 않으면 만료 · 17쪽 →'],
    ],
  },
  // what it does in the live fight
  moves: {
    blink: {
      name: '블러드 블링크',
      does: ['waits', 'ownsLens'],
    },
  },
};
