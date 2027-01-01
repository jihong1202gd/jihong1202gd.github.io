import { definitionOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { blinkShotFrame } from '/docs/ako/geometry.4f7b3270e328f928.js';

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
    if (p.move === 'liberation') return done ? '전투 복귀' : '전투 시간 정지';
    if (p.move === 'blinkWait') {
      if (blink?.success) return f < blink.contact + 7 ? '반격 성공 · 배후 이동' : '공격자 배후';
      if (f >= p.end) return '대기 만료';
      if (f >= blink?.start) return blink.projectile ? '적 투사체 접근' : '공격 빗나감';
      return f < 10 ? '중립 회피 · 백스텝' : f < 30 ? '안개화' : '반격 대기';
    }
    if (p.move === 'blinkExpiry')
      return f < 15 ? section : f < 35 ? '무기 재결합' : f < 70 ? section : '전투 대기 복귀';
    if (p.move === 'blinkSuccess') {
      if (counter?.part === 'catch') return '혈액구 포획';
      if (counter?.part === 'compress') return '압축';
      if (counter?.part === 'rupture') return '파열';
      if (counter?.part === 'ranged') {
        if (f < blinkShotFrame) return '투사체 발사 준비';
        if (f === blinkShotFrame) return '투사체 발사';
        if (counter.hit) return '투사체 접촉 · ' + state.target.id;
        return counter.projectile ? '투사체 비행' : '복귀';
      }
      return section;
    }
    if (ranged) {
      const hand = ranged.hand === 'left' ? '왼손' : '오른손';
      const launch = p.move === 'shot' ? ' 발사' : ' 투척';
      if (f < ranged.attack.frame) return hand + (p.move === 'shot' ? ' 발사 준비' : ' 응집 준비');
      if (f === ranged.attack.frame) return hand + launch;
      const current = [...contact.current];
      if (p.move === 'pitch' && form?.latest > ranged.attack.frame && f === form.latest) {
        return current.length ? '후속 타격 · 접촉 ' + current.join(' · ') : '후속 타격';
      }
      if (current.length) return '투사체 접촉 · ' + current.join(' · ');
      if (f < ranged.attack.frame + 12) return '투사체 비행';
      return section;
    }
    if (mode.soloEnd && f >= mode.soloEnd) return '복귀';
    if (p.move === 'beam' && form && f < p.cuts[3]) {
      if (f < form.frame + 1) return '빔 시작';
      if (!contact.current.size) return form.active ? '빔 진행' : '빔 종료';
      const ordered = [...contact.current].sort(
        (a, b) => (contact.first.get(a) ?? f) - (contact.first.get(b) ?? f)
      );
      return '접촉 · ' + ordered.join(' · ');
    }
    if (p.move === 'outro' && f >= p.cuts.at(-1)) return '퇴장';
    const cues = definitionOf(p.actionId).diagram?.captions;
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
