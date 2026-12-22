// This is the only bridge from old frame-table numbers to stable take IDs.
// File order, human-readable clip labels and page numbering are not identities.
const names = ["idle-near","idle-near-acting","idle-far-acting","blink-entry","blink-counter","blink-recovery","intro","resonance","stance","melee-1-chain","melee-1-finish","melee-2","melee-3","melee-4","melee-5","ranged-1","ranged-1-2","ranged-3","ranged-3-4","ranged-5","liberation","enhanced-1-2","enhanced-1","enhanced-3-4","enhanced-3","enhanced-5","outro","cycle-melee","cycle-ranged"];
export function motionId(slot){
  if(!Number.isInteger(slot)||!names[slot]) throw RangeError('Unknown motion slot '+slot);
  return names[slot];
}

// Whole-page callers (including free practice) still need all available
// branches. A sheet with a selected route supplies its own frozen subset.
const scopes = {"8":[9,10,11,12,13,14,15,16,17,18,19,27,28],"11":[0,1,2],"activation":[3],"practice":[3,4,5,12,18],"14":[3],"15":[3,4,12,18],"16":[3,5],"18":[6],"19":[7],"20":[8],"21":[10],"22":[11],"23":[12],"24":[13],"25":[14],"26":[15,16],"27":[17,18],"28":[19],"29":[20],"30":[21,22],"31":[23,24],"32":[25],"33":[26]};
export class MotionPlan {
  constructor(routes=scopes, identify=motionId){
    this.routes=routes;
    this.identify=identify;
  }
  forScope(scope){
    const slots=scope==='all'?names.map((_,i)=>i):scope?.slots??this.routes[scope];
    if(!Array.isArray(slots)||!slots.length)throw RangeError('Missing motion plan for '+scope);
    return new Map(slots.map(slot=>[slot,this.identify(slot)]));
  }
}
