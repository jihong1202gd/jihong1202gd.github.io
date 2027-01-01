// The impact model on Three vectors, shared by everything that marks a hit.
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { createImpactModel } from '/docs/ako/impact-model.421b3a5a0ce6fdcb.js';

export const {
  at,
  position,
  direction,
  slamContact,
  meleeWindows,
  whipHead,
  closingJets,
  bombSpray,
  whipPhase,
  whipReach,
  impactStyle,
  impactEvents,
  heldImpacts,
  impactMarks,
} = createImpactModel((x, y, z) => new THREE.Vector3(x, y, z));
