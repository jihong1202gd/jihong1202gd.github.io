import { answers } from '/docs/ako/actions/answers.87d6e552dd0bcda4.js';
import { definitions } from '/docs/ako/actions/index.ed9e488273a96dd4.js';

// The moves of the live fight. One action of the document can hold several,
// such as the first two ranged attacks. catalog.json keeps their numbers. How a
// move behaves is in the file of its action, and the fight asks here.
const entries = definitions.flatMap((d) => Object.entries(d.moves ?? {}));
const byId = new Map(entries);
const byCommand = new Map(entries.filter(([, m]) => m.command).map(([id, m]) => [m.command, id]));
const none = Object.freeze({});

export const moveOf = (id) => byId.get(id) ?? none;
export const moveDoes = answers(entries.map(([id, m]) => [id, m.does]));
// The move a command starts on its own. An attack depends on the string instead.
export const moveFor = (command) => byCommand.get(command) ?? null;
// Attack, skill and heavy can replace one another.
export const isRegular = (command) => command === 'attack' || moveDoes(moveFor(command)).regular;
// The counters play the clip of another move.
export const counterOrigins = Object.freeze(
  Object.fromEntries(entries.filter(([, m]) => m.borrows).map(([id, m]) => [id, m.borrows]))
);
