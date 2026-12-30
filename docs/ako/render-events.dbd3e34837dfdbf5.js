// Use the same action definitions as the reader. The worker additionally
// draws the follow-up explosion at frame 70 of ranged attack 5.
import { pages as actions } from '/docs/ako/pages-data.32d31cda48213232.js';

const bomb = actions[28];
const events = bomb.events.map(event =>
  event.frame === 70 && event.kind === 'hit' ? { ...event, additional: true } : event
);

export const pages = { ...actions, 28: { ...bomb, events } };
