export const forteNeeds = {
  reads: ['$', 'make', 'seek', 'timeLine', 'ui'],
};

// The blood drops earned during the cycle.
export function createForte(sheet) {
  // This meter belongs to Ako even while the combat HUD shows a teammate.
  const fortePanel = sheet.$('cycleForte');
  const forteCause = {
    start: '비전투 시작',
    intro: '변주 스킬 적중',
    skill: '공명 스킬 첫 적중',
    basic: '일반 공격 5타 마지막 적중',
    release: '공명 해방 발동',
    restore: '강화 일반 공격 종료',
  };
  function forteText(mark) {
    if (mark.key === 'start') return '비전투 상태에서 ' + mark.held + '칸으로 시작';
    const change = mark.reset ? '전량 소비' : mark.key === 'restore' ? '1칸 회복' : '1칸 획득';
    return forteCause[mark.key] + ' · ' + change + ' · ' + mark.before + '칸 → ' + mark.held + '칸';
  }
  function buildForte() {
    if (!fortePanel) return;
    fortePanel.hidden = !sheet.ui.mode.full;
    const steps = fortePanel.querySelector('.forte-steps');
    steps.replaceChildren();
    delete fortePanel.dataset.current;
    if (!sheet.ui.mode.full) return;
    for (const mark of sheet.ui.mode.resources) {
      const button = sheet.make('button', 'forte-step');
      button.type = 'button';
      button.dataset.key = mark.key;
      button.dataset.frame = mark.frame;
      button.title = mark.frame + 'f · ' + forteText(mark);
      button.setAttribute('aria-label', button.title + ' 시점으로 이동');
      const cells = sheet.make('span', 'forte-cells');
      cells.setAttribute('aria-hidden', 'true');
      for (let n = 1; n <= 4; n++) cells.append(sheet.make('i', n <= mark.held ? 'filled' : ''));
      button.append(
        sheet.make('span', 'forte-name', mark.label),
        cells,
        sheet.make('span', 'forte-total', mark.held + '칸')
      );
      button.addEventListener('click', () => sheet.seek(mark.frame, 'resource'));
      steps.append(button);
    }
  }
  function syncForte(state) {
    const mark = state.forteEvent;
    if (!mark || !fortePanel || fortePanel.dataset.current === mark.key) return;
    fortePanel.dataset.current = mark.key;
    fortePanel.dataset.held = state.akoForte;
    sheet.$('forteResult').textContent = mark.frame + 'f  ·  ' + forteText(mark);
    for (const button of fortePanel.querySelectorAll('.forte-step')) {
      if (button.dataset.key === mark.key) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
  }
  function addForteMarkers() {
    // Use the existing 0f boundary and swap pin at the two shared positions.
    // The fifth hit and release can be only two frames apart. Their labels
    // extend in opposite directions and their stems stay on the real frames.
    for (const mark of sheet.ui.mode.resources) {
      if (mark.key === 'start' || mark.key === 'restore') continue;
      const button = sheet.make('button', 'forte-mark');
      button.type = 'button';
      button.dataset.frame = mark.frame;
      button.dataset.key = mark.key;
      button.style.left = (100 * mark.frame) / sheet.ui.mode.end + '%';
      button.title = forteText(mark);
      button.setAttribute('aria-label', mark.frame + 'f · ' + button.title);
      const action = {
        intro: '변주 +1칸',
        skill: '공명 스킬 +1칸',
        basic: '일반 공격 +1칸',
        release: '공명 해방 전량 소비',
      };
      button.append(sheet.make('span', '', mark.frame + 'f · ' + action[mark.key]));
      button.addEventListener('click', () => sheet.seek(mark.frame, 'resource'));
      sheet.timeLine.append(button);
    }
  }
  return { fortePanel, forteText, buildForte, syncForte, addForteMarkers };
}
