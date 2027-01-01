import { actionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';

export const blinkChoiceNeeds = {
  reads: [
    '$', 'branchNavigation', 'identify', 'listen', 'make', 'query', 'setMode',
    'specPreview', 'tabs', 'ui',
  ],
};

// Comparing the two waits of the blink.
export function createBlinkChoice(sheet) {
  const blinkComparisonCopy = {
    wait: [
      {
        pose: '미간을 찌푸리고 아래를 내려다봅니다.',
        lines: [
          ['선행', '“더러운 손으로…”'],
          ['성공', '“저리 꺼져!!”'],
          ['미피격', '“…만지지 마.”'],
        ],
      },
      {
        pose: '어깨를 움츠리고 몸을 떱니다.',
        lines: [
          ['선행', '“꺄아악~!!”'],
          ['성공', '“여깄지롱~♡”'],
          ['미피격', '“…무서워요~”'],
        ],
      },
    ],
    expiry: [
      {
        title: '15-A 경멸 → 짜증',
        pose: '덫에 걸리지 않은 적을 보며 짜증을 드러냅니다.',
        lines: [['35f', '“아… 왜 안 걸리냐고!”']],
      },
      {
        title: '15-B 두려움 → 안도',
        pose: '겁먹은 연기를 풀고 안도하는 모습을 보입니다.',
        lines: [['35f', '“휴… 잘 버텼어요, 주인님!”']],
      },
    ],
  };
  function addBlinkComparison(page, wrapper) {
    const waiting = traitsOf(actionOf(page)).waitsForBlow;
    let comparison = sheet.$('blinkComparison');
    if (!comparison) {
      comparison = sheet.make('div', 'blink-comparison');
      sheet.identify(comparison, 'blinkComparison');
      const copy = blinkComparisonCopy[actionOf(page)];
      const condition = waiting
        ? '진입 시 A/B를 50:50으로 한 번 결정 · 성공 또는 만료까지 유지'
        : '15쪽에서 정한 A/B를 이어받아 종결';
      comparison.append(sheet.make('p', 'blink-comparison-condition', condition));
      comparison.append(sheet.tabs);
      const cards = sheet.make('div', 'blink-comparison-branches');
      for (const branch of copy) {
        const card = sheet.make('div', 'blink-comparison-branch');
        card.append(sheet.make('p', 'blink-comparison-pose', branch.pose));
        const lines = sheet.make('dl', 'blink-comparison-lines');
        for (const [label, quote] of branch.lines)
          lines.append(sheet.make('dt', '', label), sheet.make('dd', '', quote));
        card.append(lines);
        cards.append(card);
      }
      comparison.append(cards);
      wrapper.replaceChildren(comparison);
      const summary = sheet.query('.detail-spec');
      if (waiting) {
        summary.append(sheet.branchNavigation);
        const control = sheet.make('label', 'blink-swap-toggle');
        const input = sheet.make('input');
        sheet.identify(input, 'blinkSwapToggle');
        input.type = 'checkbox';
        sheet.listen(input, 'change', () => {
          const id = sheet.ui.mode.branch === 0 ? 'branchA' : 'branchB';
          sheet.setMode(input.checked ? 'swap' + id : id, false, false);
        });
        control.append(input, document.createTextNode('10f 교대'));
        sheet.$('blinkAttackControl').before(control);
      } else {
        const summaryLine = sheet.make(
          'p',
          'blink-expiry-summary',
          '15f 캔슬 · 15–35f 무기 재결합 → 70f 모션 전환 → 90f 전투 대기'
        );
        summary.append(summaryLine);
      }
      sheet.identify(sheet.specPreview, 'specPreview');
      sheet.$('specSummaryLabel').textContent = waiting ? '대기 결과' : '공통 복귀';
    }
    wrapper.hidden = false;
    sheet.$('intentLabel').textContent = waiting ? '대기 감정선' : '이어받은 감정선';
    sheet.tabs.setAttribute('aria-label', '감정선 재생');
  }
  function selectBlinkBranch(id) {
    const swap = traitsOf(sheet.ui.p.actionId).waitsForBlow && sheet.ui.mode.swap !== undefined;
    sheet.setMode(swap ? 'swap' + id : id, true, false);
  }
  function updateBlinkComparison() {
    const comparison = sheet.$('blinkComparison');
    if (comparison) comparison.dataset.selected = sheet.ui.mode.branch === 0 ? 'A' : 'B';
    const toggle = sheet.$('blinkSwapToggle');
    if (toggle) toggle.checked = sheet.ui.mode.swap !== undefined;
  }
  function markBlinkOutcome(state) {
    const outcome = state.blink?.success ? 15 : state.f >= state.p.end ? 16 : null;
    for (const option of sheet.branchNavigation.children) {
      if (Number(option.dataset.destination) === outcome)
        option.setAttribute('aria-current', 'step');
      else option.removeAttribute('aria-current');
    }
  }
  return { blinkComparisonCopy, addBlinkComparison, selectBlinkBranch, updateBlinkComparison, markBlinkOutcome };
}
