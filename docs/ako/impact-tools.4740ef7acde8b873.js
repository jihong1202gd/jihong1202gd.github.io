// The impact model on Three vectors, shared by everything that marks a hit.
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { createImpactModel } from '/docs/ako/impact-model.de0e00c0f4a11677.js';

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
