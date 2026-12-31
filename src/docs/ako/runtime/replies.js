export const counterOrigins = Object.freeze({
  'counter.melee': 'melee.3',
  'counter.ranged': 'ranged.3',
  'counter.enhanced': 'enhanced.3',
});
export const followSpecs = Object.freeze({
  'melee': {
    'lead': 6,
    'cancel': 36,
    'end': 42,
    'next': {
      'id': 'melee.4',
      'internal': 24,
      'movement': { 'kind': 'whip', 'advance': 0, 'lockRadius': null },
      'contacts': [
        { 'at': 21, 'kind': 'strike', 'shape': { 'type': 'fan', 'radius': 4, 'angle': 120 } },
        { 'at': 26, 'kind': 'strike', 'shape': { 'type': 'fan', 'radius': 4, 'angle': 120 } },
      ],
      'end': 132,
      'motion': { 'primary': { 'id': 'melee-4', 'offset': 0 } },
    },
  },
  'ranged': {
    'lead': 6,
    'cancel': 48,
    'end': 69,
    'next': {
      'id': 'ranged.4',
      'internal': 27,
      'movement': {
        'kind': 'pitch',
        'advance': 0.5,
        'lockRadius': null,
        'hand': 'left',
        'advanceStart': 27,
        'advanceEnd': 39,
        'limit': 'enemy-capsules',
      },
      'contacts': [
        {
          'at': 39,
          'kind': 'launch',
          'shape': { 'type': 'sphere', 'radius': 2 },
          'sampleContact': 43,
        },
      ],
      'projectile': {
        'origin': [0.23, 1.35, 0.79],
        'launch': 39,
        'flightFrames': 9,
        'aimHeightRatio': 0.74,
        'overshoot': 0.5,
        'lock': 'at-release',
        'hand': 'left',
        'referenceContactOnly': true,
      },
      'end': 165,
      'motion': { 'primary': { 'id': 'ranged-3-4', 'offset': 48 } },
    },
  },
});
