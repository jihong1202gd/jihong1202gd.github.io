import {
  assetResponse as stored,
  checkedResponse,
  hasAsset,
} from '/common/byte-store.d5644cbf355a58d0.js';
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
