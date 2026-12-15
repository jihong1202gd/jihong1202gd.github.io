import {assetResponse as stored,checkedResponse,hasAsset} from '../../assets/portfolio-index/byte-store.js';
export {checkedResponse,hasAsset};

// A Blob has independent readers. Its backing store stays shared across
// threads. The window that downloaded it owns validation and retry policy.
let broker;
export function useBroker(fn){broker=fn;}
export function assetResponse(url){
  return broker&&hasAsset(url)?broker(String(url)):stored(url);
}
