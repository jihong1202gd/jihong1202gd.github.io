// Let queued messages run, then carry on. scheduler.yield() would resume
// ahead of them, so a page being prepared could hold back a page that plays.
const waiting = [];
let channel;
export function breathe() {
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => waiting.shift()?.();
  }
  return new Promise((resolve) => {
    waiting.push(resolve);
    channel.port2.postMessage(0);
  });
}
