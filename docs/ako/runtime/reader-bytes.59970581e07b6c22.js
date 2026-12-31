import {
  assetResponse as stored,
  checkedResponse,
  hasAsset,
} from '/common/byte-store.e2634c4a1e19a664.js';
export { checkedResponse, hasAsset };

// A Blob has independent readers. Its backing store stays shared across
// threads. The window that downloaded it owns validation and retry policy.
let broker;
export function useBroker(fn) {
  broker = fn;
}
export function assetResponse(url) {
  return broker && hasAsset(url) ? broker(String(url)) : stored(url);
}
