// The development comparison switch is resolved only at the browser boundary.
export function readFormationOptions(search = '') {
  return Object.freeze({
    legacyFormation: new URLSearchParams(search).get('formation') === 'legacy',
  });
}
export const { legacyFormation } = readFormationOptions(globalThis.location?.search);
