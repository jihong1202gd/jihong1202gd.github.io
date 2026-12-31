// The one place that knows which sheet of the document shows which action.
// Everything that draws or simulates asks for the action or for a trait.
const sheets = Object.freeze({
  8: 'rotation',
  14: 'wait',
  15: 'counter',
  16: 'expiry',
  18: 'intro',
  19: 'resonance',
  20: 'stance',
  21: 'melee.1',
  22: 'melee.2',
  23: 'melee.3',
  24: 'melee.4',
  25: 'melee.5',
  26: 'ranged.12',
  27: 'ranged.34',
  28: 'ranged.5',
  29: 'liberation',
  30: 'enhanced.12',
  31: 'enhanced.34',
  32: 'enhanced.5',
  33: 'outro',
});
export const actionOf = (page) => sheets[page];

const melee = ['melee.1', 'melee.2', 'melee.3', 'melee.4', 'melee.5'];
const ranged = ['ranged.12', 'ranged.34', 'ranged.5'];
const enhanced = ['enhanced.12', 'enhanced.34', 'enhanced.5'];

// A trait names what several actions share. Add an action here, not in the
// code that draws it.
const groups = {
  // families
  melee,
  ranged,
  enhanced,
  blink: ['wait', 'counter', 'expiry'],
  // the last attack of a string
  finisher: ['melee.5', 'ranged.5', 'enhanced.5'],
  // two attacks share one sheet and one motion
  throwsPair: ['ranged.12', 'ranged.34'],
  branchesOnWait: ['wait', 'expiry'],

  // body and blade
  swingsSword: ['melee.1', 'melee.2', 'melee.3', 'melee.5'],
  leavesBlade: ['counter', 'melee.1', 'melee.2', 'melee.3', 'melee.5'],
  trailsSword: ['melee.2', 'melee.3', 'melee.5'],
  takesSwordOver: ['melee.2', 'melee.3'],
  turnsRound: ['melee.2', 'outro'],
  endsWithWink: ['intro', 'melee.1', ...ranged, 'enhanced.5'],

  // effects
  dome: ['melee.2', 'enhanced.5'],
  blast: ['ranged.5', 'enhanced.5'],
  blooms: ['enhanced.5', 'outro'],
  heavyForms: ['enhanced.12', 'enhanced.34'],
  shootsBlood: ['intro', 'resonance', 'stance', ...ranged],
  opensFlowers: ['liberation', 'enhanced.5', 'outro'],
  shattersFloor: ['melee.1', 'melee.3', 'melee.5'],
  inheritsTrail: ['melee.3', 'melee.5'],
  followsJet: ['melee.1', 'ranged.12'],
  flashesMuzzle: ['resonance', 'ranged.12'],
  strongFlow: ['resonance', ...ranged, 'enhanced.34'],
  glintsAlongCut: ['melee.2', 'melee.3', 'melee.4', 'melee.5'],

  // camera
  framesAction: ['resonance', 'stance', ...melee, ...ranged, ...enhanced, 'outro'],
  closeRange: ['intro', ...melee, 'outro'],
  midRange: ['resonance', 'stance', 'ranged.12', 'ranged.34', 'enhanced.12', 'enhanced.34'],
  sideLens: [
    'melee.2',
    'melee.3',
    'melee.4',
    'melee.5',
    'ranged.12',
    'ranged.34',
    'liberation',
    'enhanced.12',
    'enhanced.34',
  ],

  // diagram
  marksTip: ['melee.2', 'melee.4'],
  drawsOwnVolume: ['melee.2', 'melee.5', 'enhanced.34'],
  rigDrawsBlade: ['melee.2', 'melee.3', 'melee.4', 'melee.5'],

  // which private samples to draw before playback
  warmsThirdCut: ['intro', 'resonance', 'melee.1', 'melee.3', 'melee.5', 'ranged.5', 'enhanced.12'],
  warmsAfterCancel: ['melee.2', 'melee.3'],

  // needs the shared studio models
  usesStudio: ['rotation', 'counter', 'intro', 'resonance', 'stance', ...ranged, 'liberation', ...enhanced, 'outro'],

  // sheet layout
  hidesProcess: ['rotation', 'wait', 'expiry'],
  mergesEvents: ['rotation', 'counter'],
  cutsFollowMode: ['counter', 'ranged.34'],
  playsOnce: ['liberation', 'outro'],
  hasNoNext: ['counter', 'expiry', 'liberation'],
};
// Values that differ from action to action.

// The number of its first attack within the string.
export const firstHit = Object.freeze({
  'melee.1': 1,
  'melee.2': 2,
  'melee.3': 3,
  'melee.4': 4,
  'melee.5': 5,
  'ranged.12': 1,
  'ranged.34': 3,
  'ranged.5': 5,
  'enhanced.12': 1,
  'enhanced.34': 3,
  'enhanced.5': 5,
});
// Frame at which the hand lets go of the sword.
export const swordHeldUntil = Object.freeze({
  expiry: 90,
  stance: 49,
  'melee.2': 37,
  'melee.3': 42,
  'melee.4': 10,
  'melee.5': 60,
});
// How the action camera places the pair on screen.
const shot = (nearScale, anchorY, anchorX = 0.324) => Object.freeze({ nearScale, anchorX, anchorY });
export const shots = Object.freeze({
  resonance: shot(1.35, 0.55, 0.274),
  stance: shot(1.35, 0.55),
  'melee.1': shot(1.29, 0.618, 0.287),
  'melee.2': shot(1.44, 0.59, 0.287),
  'melee.3': shot(1.44, 0.59, 0.287),
  'melee.4': shot(1.29, 0.618, 0.287),
  'melee.5': shot(1.29, 0.618, 0.287),
  'ranged.12': shot(1.54, 0.624),
  'ranged.34': shot(1.54, 0.624),
  'enhanced.12': shot(1.65, 0.65),
  'enhanced.34': shot(1.42, 0.55),
});
// The chapter of the document that explains the action.
const chapters = {
  cycle: Object.freeze({ part: '2', header: 'PART 02' }),
  blink: Object.freeze({ part: '3', header: 'PART 03', kicker: '블러드 블링크' }),
  action: Object.freeze({ part: '4', header: 'PART 04', kicker: '액션 연속성 명세' }),
};
export const chapterOf = (action) =>
  action === 'rotation' ? chapters.cycle : groups.blink.includes(action) ? chapters.blink : chapters.action;
// Strings in the order they are played. The next attack takes over the motion.
const strings = [melee, enhanced];
export const follows = (action, previous) =>
  strings.some((list) => list.includes(previous) && list[list.indexOf(previous) + 1] === action);

const none = Object.freeze({});
const traits = {};
for (const id of Object.values(sheets))
  traits[id] = Object.freeze(
    Object.fromEntries(Object.keys(groups).map((name) => [name, groups[name].includes(id)]))
  );
export const traitsOf = (action) => traits[action] ?? none;
