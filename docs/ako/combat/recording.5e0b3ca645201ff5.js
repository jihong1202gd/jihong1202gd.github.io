import { actionPolicy, isDefaultPolicy } from '/docs/ako/combat/timeline.1ab2c9a15d3b89de.js';

// Increment when the same packet stream would acquire a different meaning.
const version = 5;

// The catalog is JSON. Keep its full value once per recording, never per tick.
// Sort object keys only. The order of frames, contacts and routes is significant.
function canonical(value) {
  return JSON.stringify(value, (_, v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, v[k]])
    );
  });
}

function policyId(policy, catalog) {
  if (!policy || typeof policy !== 'object') throw TypeError('Replay policy mismatch');
  if (!Reflect.ownKeys(policy).length && Object.getPrototypeOf(policy) === Object.prototype)
    return 'empty';
  if (isDefaultPolicy(policy, catalog)) return 'default';
  const id = policy.replayId;
  return typeof id === 'string' && id && id !== 'default' ? 'custom:' + id : 'custom:custom';
}

// Compare outcomes, not function source text. Closures with the same name
// may have different conditions. F02 records decision edges. F03 also verifies continuous movement and flights.
export function decisionTrace(state, packet) {
  if (state.combat) {
    const { actor, owner, action, pending, events, combat } = state;
    return JSON.stringify([state.tick, owner, actor, action, pending, events, combat]);
  }
  if (!packet.commands.length && !state.events.length) return undefined;
  return JSON.stringify([
    state.tick,
    state.owner,
    state.action?.id,
    state.pending?.id,
    state.events.map((e) => [
      e.type,
      e.id,
      e.execution,
      e.owner,
      e.input,
      e.reason,
      e.index,
      e.slot,
      e.open,
    ]),
  ]);
}

export function encodeReplay(catalog, options, packets, policy) {
  const data = structuredClone({ source: catalog.source, options, packets });
  return { version, policy: policyId(policy, catalog), catalog: canonical(catalog), ...data };
}

export function resolveReplayPolicy(catalog, log, policy) {
  if (log?.version !== version) throw Error('Replay version mismatch');
  if (canonical(log.source) !== canonical(catalog.source)) throw Error('Replay source mismatch');
  if (log.catalog !== canonical(catalog)) throw Error('Replay catalog mismatch');
  if (policy === undefined) {
    if (log.policy === 'default') return actionPolicy(catalog);
    if (log.policy === 'empty') return {};
    throw Error('Explicit replay policy required');
  }
  if (policyId(policy, catalog) !== log.policy) throw Error('Replay policy mismatch');
  return policy;
}
