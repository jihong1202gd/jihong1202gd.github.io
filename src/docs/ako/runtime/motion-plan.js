// This is the only bridge from old frame-table numbers to stable take IDs.
// File order, human-readable clip labels and page numbering are not identities.
const names = [
  'idle-near',
  'idle-near-acting',
  'idle-far-acting',
  'blink-entry',
  'blink-counter',
  'blink-recovery',
  'intro',
  'resonance',
  'stance',
  'melee-1-chain',
  'melee-1-finish',
  'melee-2',
  'melee-3',
  'melee-4',
  'melee-5',
  'ranged-1',
  'ranged-1-2',
  'ranged-3',
  'ranged-3-4',
  'ranged-5',
  'liberation',
  'enhanced-1-2',
  'enhanced-1',
  'enhanced-3-4',
  'enhanced-3',
  'enhanced-5',
  'outro',
  null,
  null,
  'm64-melee-1-chain',
  'm64-melee-1-finish',
  'm64-melee-2',
  'm64-melee-3',
  'm64-melee-4',
  'm64-melee-5',
  'v67-intro',
  'v67-resonance',
  'v67-stance-to-far',
  'v67-stance-to-near',
  'v67-ranged-1',
  'v67-ranged-1-2',
  'v67-ranged-3',
  'v67-ranged-3-4',
  'v67-ranged-5',
  'v67-liberation',
  'v67-outro',
  'v68-enhanced',
];
const ids = new Map(names.map((name, i) => [name, i]).filter(([name]) => name));
if (ids.size !== names.filter(Boolean).length) throw Error('Duplicate motion ID');
export function slotsById(id) {
  if (!ids.has(id)) throw Error('Unregistered motion ' + id);
  return ids.get(id);
}
export function motionId(slot) {
  if (!Number.isInteger(slot) || !names[slot]) throw RangeError('Unknown motion slot ' + slot);
  return names[slot];
}

// Whole-page callers (including free practice) still need all available
// branches. A sheet with a selected route supplies its own frozen subset.
const scopes = {
  '8': [35, 36, 29, 30, 31, 32, 33, 34, 39, 40, 41, 42, 43, 44, 46, 45],
  '11': [1, 2],
  'activation': [3],
  'practice': [3, 4, 5, 32, 41, 33, 42],
  '14': [3],
  '15': [3, 4, 32, 41],
  '16': [3, 5],
  '18': [35],
  '19': [36],
  '20': [37, 38],
  '21': [30],
  '22': [31],
  '23': [32],
  '24': [33],
  '25': [34],
  '26': [39, 40],
  '27': [41, 42],
  '28': [43],
  '29': [44],
  '30': [46],
  '31': [46],
  '32': [46],
  '33': [45],
};
export class MotionPlan {
  constructor(routes = scopes, identify = motionId) {
    this.routes = routes;
    this.identify = identify;
  }
  forScope(scope) {
    const slots = scope === 'all' ? [...ids.values()] : (scope?.slots ?? this.routes[scope]);
    if (!Array.isArray(slots) || !slots.length)
      throw RangeError('Missing motion plan for ' + scope);
    return new Map(slots.map((slot) => [slot, this.identify(slot)]));
  }
}
