export const wait = {
  id: 'wait',
  sheet: 14,
  traits: ['blink', 'branchesOnWait', 'hidesProcess'],
  // metres to the first opponent at the start
  distance: 4.2,
  // the top view
  diagram: {
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 5, 18, 40, 65],
  },
};
