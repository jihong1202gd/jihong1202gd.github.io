// Capability belongs to this reader, not to a selected attack. Keep the
// CPU/network pipeline flowing while a serial driver waits for quiet time.
let serial=false;
export const reportSerial=()=>{serial=true};
export function waitForScroll(now,movingUntil,requested){
  return serial && now-movingUntil<1400 && now-requested<12000;
}
