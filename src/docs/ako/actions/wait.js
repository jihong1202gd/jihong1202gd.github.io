export const wait = {
  id: 'wait',
  sheet: 14,
  traits: ['blink', 'branchesOnWait', 'hidesProcess'],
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
};
