export const rangedHit34 = {
  id: 'ranged.34',
  sheet: 27,
  traits: ['ranged', 'throwsPair', 'endsWithWink', 'shootsBlood', 'strongFlow', 'framesAction', 'midRange', 'sideLens', 'usesStudio', 'cutsFollowMode', 'pitches'],
  firstHit: 3,
  // metres to the first opponent at the start
  distance: 5.45,
  // how the action camera places the pair
  camera: { nearScale: 1.54, anchorX: 0.324, anchorY: 0.624 },
  // body clips, and the source frames they cover
  takes: [{ "label": "원거리 3타 · 미입력", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 17 }, { "label": "원거리 3→4타 연계", "first": 0, "last": 213, "origin": 0, "fps": 60, "clip": 18 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => ([0.37, attack.frame === 39 ? 0.91 : -0.91, 0.18]),
  // the top view
  diagram: {
    launchWords: [' 응집 준비', ' 투척'],
    scale: 28,
  },
  // frames to draw before the reader can press play
  warm: {
    fromEnd: [24, 23, 22, 20],
    samples: [0, 6, 40, 43, 46, 52, 53, 101],
  },
  // [side, height, ahead] of the throwing hand
  wrist: [0.23, 1.35, 0.79],
  // the mark where the orb leaves the hand
  release: { kind: 'rings', size: 1.44 },
  // the simple body that stands in for her model
  stand: {
    // poses of the arm, and frames it swings before the release
    arm: { ready: 'pitchReady', release: 'pitch', swing: 12, settle: 0.82 },
  },
  // which of the clips plays
  chooseTake: ({ mode }) => (mode.n === 2 ? 1 : 0),
  // how its blood flows
  flows: 'orb',
  // words on its sheet
  copy: {
    solo: { hit: '오른손으로 반경 2m의 혈액구를 던짐. 도표의 43f는 접촉 예시' },
  },
  // what it does in the live fight
  moves: {
    'ranged.3': {
      name: '일반 공격 3타',
      does: ['commanded', 'chains', 'steers', 'ranged'],
      take: ({ linked }) => (linked ? 'ranged.link.3' : 'ranged.3'),
    },
    'ranged.4': {
      name: '일반 공격 4타',
      does: ['commanded', 'chains', 'steers', 'ranged', 'continuesTake', 'mayFollowReply'],
      runsInto: 'ranged.5',
    },
  },
};
