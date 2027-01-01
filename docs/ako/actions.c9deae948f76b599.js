import { answers } from '/docs/ako/actions/answers.87d6e552dd0bcda4.js';
import { definitions } from '/docs/ako/actions/index.ed9e488273a96dd4.js';

// Everything that draws or simulates asks here. What an action is lives in its
// own file under actions/. Nothing else maps a sheet of the document to it.
const bySheet = new Map(definitions.map((d) => [d.sheet, d.id]));
const byId = new Map(definitions.map((d) => [d.id, Object.freeze(d)]));
const none = Object.freeze({});

export const actionOf = (page) => bySheet.get(page);
export const definitionOf = (action) => byId.get(action) ?? none;
export const paperOf = (action) => definitionOf(action).paper ?? [540, 243];

// A trait names what several actions share, such as 'swingsSword'. Every action
// answers every trait with true or false.
export const traitsOf = answers(definitions.map((d) => [d.id, d.traits]));

// The chapter of the document that explains the action.
const chapters = {
  cycle: Object.freeze({ part: '2', header: 'PART 02' }),
  blink: Object.freeze({ part: '3', header: 'PART 03', kicker: '블러드 블링크' }),
  action: Object.freeze({ part: '4', header: 'PART 04', kicker: '액션 연속성 명세' }),
};
export const chapterOf = (action) =>
  traitsOf(action).playsCycle
    ? chapters.cycle
    : traitsOf(action).blink
      ? chapters.blink
      : chapters.action;

// Strings in the order they are played. The next attack takes over the motion.
const strings = ['melee', 'enhanced'].map((family) =>
  definitions
    .filter((d) => d.traits.includes(family))
    .sort((a, b) => a.firstHit - b.firstHit)
    .map((d) => d.id)
);
export const follows = (action, previous) =>
  strings.some((list) => list.includes(previous) && list[list.indexOf(previous) + 1] === action);
