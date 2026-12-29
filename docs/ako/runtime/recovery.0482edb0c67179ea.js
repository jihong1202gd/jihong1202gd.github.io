// A demand outlives any individual network, decode or GPU attempt.
// This policy cannot create play commands. The owner alone can grant input.
const transient = [500, 1000, 5000, 15000, 30000, 60000];
const permanent = [30000, 60000, 120000, 300000];
const later = (list, n) => list[Math.min(n, list.length - 1)];
const hidden = () => globalThis.document?.hidden === true;
const disconnected = () => globalThis.navigator?.onLine === false;
const hard = (e) =>
  [401, 403, 404, 410].includes(e?.status) || ['integrity', 'incompatible'].includes(e?.code);
export function recoveryDelay(error, attempt, random = Math.random) {
  const normal =
    error?.code === 'gpu' ? [1500, 5000, 15000, 30000, 60000] : hard(error) ? permanent : transient;
  const base = later(normal, attempt);
  return Math.max(
    Number(error?.retryAfterMs) || 0,
    Math.round(Math.min(normal.at(-1), base * (1 + random() * 0.1)))
  );
}
function nextSignal(ms, current, signal) {
  return new Promise((resolve) => {
    if (!current() || signal?.aborted) return resolve();
    let timer;
    const done = () => {
      clearTimeout(timer);
      globalThis.removeEventListener?.('online', done);
      globalThis.removeEventListener?.('offline', done);
      globalThis.removeEventListener?.('pageshow', done);
      globalThis.document?.removeEventListener('visibilitychange', done);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    globalThis.addEventListener?.('online', done);
    globalThis.addEventListener?.('offline', done);
    globalThis.addEventListener?.('pageshow', done);
    globalThis.document?.addEventListener('visibilitychange', done);
    signal?.addEventListener('abort', done, { once: true });
    timer = setTimeout(done, Math.min(ms, 2147483647));
    if (signal?.aborted || !current()) done();
  });
}
export async function recover(
  task,
  {
    current = () => true,
    onState = () => {},
    signal,
    wait = nextSignal,
    delay = recoveryDelay,
    now = Date.now,
  } = {}
) {
  let failures = 0,
    deadline = 0,
    server = 0,
    isOffline = false,
    reported;
  const live = () => !signal?.aborted && current();
  const report = (state, err) => {
    if (live() && reported !== state) {
      reported = state;
      onState(state, err);
    }
  };
  while (live()) {
    if (disconnected()) {
      isOffline = true;
      report('offline');
      await wait(60000, live, signal);
      continue;
    }
    if (isOffline) {
      deadline = server;
      isOffline = false;
    }
    if (hidden()) {
      await wait(60000, live, signal);
      continue;
    }
    const ms = deadline - now();
    if (ms > 0) {
      await wait(ms, live, signal);
      continue;
    }
    if (!failures) report('loading');
    let value;
    try {
      value = await task();
    } catch (error) {
      if (!live()) return;
      const time = now();
      server = Math.max(server, time + (Number(error?.retryAfterMs) || 0));
      deadline = Math.max(server, time + delay(error, failures++));
      report(hard(error) ? 'unavailable' : 'recovering', error);
      continue;
    }
    if (!live()) return;
    report('ready');
    return value;
  }
}
