export const rangedHit34 = {
  id: 'ranged.34',
  sheet: 27,
  traits: ['ranged', 'throwsPair', 'endsWithWink', 'shootsBlood', 'strongFlow', 'framesAction', 'midRange', 'sideLens', 'usesStudio', 'cutsFollowMode'],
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
    samples: [0, 6, 40, 43, 46, 52, 53, 101],
  },
  // [side, height, ahead] of the throwing hand
  wrist: [0.23, 1.35, 0.79],
  // the mark where the orb leaves the hand
  release: { kind: 'rings', size: 1.44 },
};
