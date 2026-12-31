// First dependency: hold initial commands while the document descriptor loads.
const waiting = [];
const kind =
  typeof SharedWorkerGlobalScope !== 'undefined' && self instanceof SharedWorkerGlobalScope
    ? 'connect'
    : 'message';
function hold(event) {
  waiting.push(event);
}
self.addEventListener(kind, hold);
export function acceptPending() {
  self.removeEventListener(kind, hold);
  const dispatch = kind === 'connect' ? self.onconnect : self.onmessage;
  for (const event of waiting.splice(0)) dispatch.call(self, event);
}
