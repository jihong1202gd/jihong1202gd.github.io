import { definitionOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { blinkShotFrame } from '/docs/ako/geometry.63d07759aa15242c.js';

export const cuesNeeds = {
  reads: ['ctx', 'font', 'swift'],
};

// The caption that names the moment.
export function createCues(plan) {
  function diagramCue(state) {
    const {
      p,
      f,
      cut,
      mode,
      ranged,
      form,
      contact,
      counter,
      blink,
      done,
      entrySupport,
      akoHidden,
    } = state;
    const section = p.sections[cut]?.title ?? p.title;
    if (entrySupport && akoHidden) return '산화';
    if (ranged) {
      const hand = ranged.hand === 'left' ? '왼손' : '오른손';
      const [ready, launch] = definitionOf(p.actionId).diagram.launchWords;
      if (f < ranged.attack.frame) return hand + ready;
      if (f === ranged.attack.frame) return hand + launch;
      const current = [...contact.current];
      if (traitsOf(p.actionId).pitches && form?.latest > ranged.attack.frame && f === form.latest) {
        return current.length ? '후속 타격 · 접촉 ' + current.join(' · ') : '후속 타격';
      }
      if (current.length) return '투사체 접촉 · ' + current.join(' · ');
      if (f < ranged.attack.frame + 12) return '투사체 비행';
      return section;
    }
    if (mode.soloEnd && f >= mode.soloEnd) return '복귀';
    const { caption, captions: cues } = definitionOf(p.actionId).diagram ?? {};
    const own = caption?.(state, { section, blinkShotFrame });
    if (own) return own;
    const phase =
      mode.n === 1 && p.attacks.length > 1 ? Math.min(f, p.attacks[0].cancel - 0.001) : f;
    return cues?.findLast(([start]) => phase >= start)?.[1] ?? section.replace(/\s+\d+f.*$/i, '');
  }
  function drawDiagramCue(state) {
    const title = diagramCue(state);
    plan.ctx.save();
    plan.ctx.font = '700 20px ' + plan.font;
    const width = Math.min(242, plan.ctx.measureText(title).width + 32);
    plan.ctx.beginPath();
    plan.ctx.roundRect(14, 12, width, 33, 4);
    plan.ctx.fillStyle = '#ffffffeb';
    plan.ctx.fill();
    plan.ctx.strokeStyle = '#bac4ce';
    plan.ctx.lineWidth = 1;
    plan.ctx.stroke();
    const event = state.contact
      ? state.contact.current.size
      : state.counter
        ? state.counter.hit
        : Boolean(state.form?.active);
    const accent = event ? plan.swift.hit : state.swapped ? plan.swift.incoming : '#7b8795';
    plan.ctx.fillStyle = accent;
    plan.ctx.fillRect(20, 21, 3, 15);
    plan.ctx.fillStyle = plan.swift.ink;
    plan.ctx.textAlign = 'left';
    plan.ctx.textBaseline = 'middle';
    plan.ctx.fillText(title, 29, 28, width - 23);
    plan.ctx.restore();
  }
  return { diagramCue, drawDiagramCue };
}
