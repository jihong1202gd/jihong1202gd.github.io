import { actionOf, chapterOf, definitionOf, traitsOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { portfolioCopy } from '/docs/ako/pages-data.1e22df3f6d687c59.js';
import { eventsFor } from '/docs/ako/frame-source.04684f2c83656cb5.js';

export const specsNeeds = {
  reads: [
    '$', 'addBlinkComparison', 'assign', 'attr', 'diagramCue', 'forteText', 'make',
    'query', 'specPreview', 'specs', 'tabs', 'telemetry', 'ui',
  ],
};

// The intent, the specification table and its live preview.
export function createSpecs(sheet) {
  function intentSection(label, items, { cueLabels = false } = {}) {
    const section = sheet.make('section', 'intent-section');
    const body = sheet.make('div', 'intent-items');
    const classification = ['전투 기획', '캐릭터 기획', '컷신 연출', '콘티 연출'].includes(label);
    if (label) section.append(sheet.make('h3', classification ? 'classification-label' : '', label));
    else section.classList.add('intent-section-wide');
    section.append(body);
    for (const item of items) {
      if (cueLabels && item.label) {
        const cue = sheet.make('div', 'intent-cue');
        cue.append(sheet.make('span', 'intent-cue-label', item.label), sheet.make('p', '', item.text));
        body.append(cue);
      } else body.append(sheet.make('p', '', item.text));
    }
    return section;
  }
  function addIntent() {
    const wrapper = sheet.query('.intent-copy'),
      conditions = sheet.query('.spec-conditions');
    const groups = portfolioCopy[sheet.ui.p.page]?.groups ?? [];
    const intent = groups.filter((g) => g.label !== '조건');
    const page = sheet.ui.p.page;
    if (traitsOf(actionOf(page)).branchesOnWait) {
      sheet.addBlinkComparison(page, wrapper);
      conditions.replaceChildren();
      conditions.hidden = true;
      return;
    }
    sheet.$('intentLabel').textContent = '기획 의도';
    wrapper.replaceChildren(
      ...intent.map((g) =>
        intentSection(['기획 의도', '이 페이지 읽는 법'].includes(g.label) ? '' : g.label, g.items)
      )
    );
    wrapper.hidden = !wrapper.children.length;
    conditions.replaceChildren(
      ...groups
        .filter((g) => g.label === '조건')
        .map((g) =>
          intentSection(
            g.label,
            g.items.map((item) => ({ ...item, text: item.text.replace(/^(조건|연계 예시) /, '') }))
          )
        )
    );
    conditions.hidden = !conditions.children.length;
  }
  function blinkSuccessBranch(p, mode) {
    const events = eventsFor(p, mode);
    const follow = events.find((event) => event.additional);
    if (!follow) {
      const end = events.find((event) => event.kind === 'phase').frame;
      return {
        title: '후속 입력 없음',
        result: `${end}f 고유 동작 종료 → 헛기침·자세 정돈·미소 → ${mode.end}f 복귀 완료`,
      };
    }
    const next = events.findLast((event) => event.kind === 'cancel').frame;
    const result =
      mode.follow === 'melee'
        ? `${follow.frame}f 올려 베기 별도 적중`
        : `${follow.frame}f 발사 → 비행 → 충돌 시 적중`;
    return {
      title: mode.follow === 'melee' ? '공격 입력 · 근거리' : '공격 입력 · 원거리',
      result: `${result} · ${next}f 다음 연계 · ${mode.end}f 액션 종료`,
    };
  }
  function buildBlinkSuccessRows() {
    const { p } = sheet.ui;
    const { frame, cancel } = p.attacks[0];
    const intent = sheet.$('intentLabel');
    intent.textContent = '공통 고유 타격';
    const intentBody = sheet.query('.intent-copy');
    intentBody.replaceChildren(
      intentSection('', [
        {
          text: `0f 성공·재출현 → 혈액구 포획·압축 → ${frame}f 파열·고유 타격 1회 → ${cancel}f 후속 연계 가능`,
        },
      ])
    );
    intentBody.hidden = false;
    sheet.$('specSummaryLabel').textContent = '후속 분기';
    sheet.specPreview.hidden = true;
    sheet.tabs.classList.add('blink-success-live-branches');
    sheet.tabs.setAttribute('aria-label', '고유 타격 뒤 후속 분기');
    sheet.tabs.setAttribute('aria-orientation', 'vertical');
    sheet.specPreview.before(sheet.tabs);
    for (const mode of sheet.ui.modes) {
      const button = sheet.$('mode-' + mode.id);
      const { title, result } = blinkSuccessBranch(p, mode);
      button.dataset.blinkBranch = mode.id;
      button.replaceChildren(
        sheet.make('strong', 'blink-success-choice', title),
        sheet.make('span', 'blink-success-outcome', result)
      );
    }
    const detail = sheet.query('.spec-conditions');
    const link = sheet.make('a', 'balance-detail-link', '24f를 기준으로 계수를 정한 이유 ↗');
    link.href = new URL('/kizaki-ako-balance.html#p14', import.meta.url).href;
    link.target = '_blank';
    link.rel = 'noopener';
    detail.replaceChildren(link);
    detail.hidden = false;
  }
  function blinkSuccessSpecs(p, mode) {
    const { frame, cancel } = p.attacks[0];
    const events = eventsFor(p, mode);
    const follow = events.find((event) => event.additional);
    const next = events.findLast((event) => event.kind === 'cancel');
    const phase = events.find((event) => event.kind === 'phase' && !event.additional);
    const common = {
      label: '고유 타격',
      row: null,
      kind: 'hit',
      values: [frame + 'f에 혈액구가 압축·파열하며 한 번 타격합니다.'],
    };
    const branch =
      mode.follow === 'melee'
        ? {
          label: '후속 판정',
          values: [follow.frame + 'f에 올려 베기가 적중합니다. 고유 타격과 별도로 판정합니다.'],
        }
        : mode.follow === 'ranged'
          ? {
            label: '후속 발사',
            values: [follow.frame + 'f에 투사체가 발사됩니다. 비행 후 충돌하면 적중합니다.'],
          }
          : { label: '수습 연기', values: [p.rows[0][2]] };
    const timing = follow
      ? cancel + 'f 반격 연결 · ' + next.frame + 'f 다음 연계 · ' + mode.end + 'f 액션 종료'
      : cancel +
      'f 후속 연계 가능 · ' +
      phase.frame +
      'f 미캔슬 시 고유 동작 종료 · ' +
      mode.end +
      'f 복귀 완료';
    const intent = mode.follow
      ? [
        {
          label: '연계 모션',
          row: null,
          kind: 'motion',
          values: ['현재 전투 모드의 일반 공격 3타 모션을 사용합니다.'],
        },
      ]
      : [];
    return [
      common,
      { ...branch, row: null, kind: 'blink-follow' },
      { label: '연계·종료', row: null, kind: 'frame', values: [timing] },
      ...intent,
    ];
  }
  function specRows() {
    const { p, mode } = sheet.ui,
      out = [];
    if (p.move === 'blinkSuccess') return blinkSuccessSpecs(p, mode);
    if (p.move === 'cycle') {
      if (!mode) return out;
      const steps = mode.ranges.map((e, i) => ({
        label: e.label,
        values: [e.start + 'f–' + e.end + 'f'],
        row: null,
        kind: 'cycle',
        step: i,
        start: e.start,
        end: e.end,
      }));
      if (mode.full) {
        const leave = mode.ranges.at(-1).start;
        steps.unshift({
          label: '아코 출전',
          values: [(leave / 60).toFixed(1) + '초 / 14초'],
          row: null,
          kind: 'cycle-summary',
        });
        for (const mark of mode.resources) {
          steps.push({
            label: mark.label,
            values: [mark.frame + 'f · ' + sheet.forteText(mark)],
            row: null,
            kind: 'cycle-resource',
          });
        }
        const starts = sheet.ui.route.cycleClips.filter(
          (clip, i, clips) => clip.attack && clip.attack !== clips[i - 1]?.attack
        );
        const endOfBasics = mode.ranges.find((range) => range.start === starts[0].frame).end;
        starts.forEach(({ attack, frame }, i) => {
          const end = starts[i + 1]?.frame ?? endOfBasics;
          steps.push({
            label: '일반 공격 ' + attack + '타',
            values: [frame + 'f–' + end + 'f'],
            row: null,
            kind: 'cycle',
            step: i,
            start: frame,
            end,
          });
        });
        for (const item of mode.list.filter(({ page }) => traitsOf(actionOf(page)).enhanced)) {
          item.base.attacks.forEach((attack, i) => {
            const number = definitionOf(actionOf(item.page)).firstHit + i;
            const start = item.start + (i ? item.base.attacks[i - 1].cancel : 0);
            const end =
              item.start + (i === item.base.attacks.length - 1 ? item.duration : attack.cancel);
            steps.push({
              label: '강화 ' + number + '타',
              values: [start + 'f–' + end + 'f'],
              row: null,
              kind: 'cycle',
              step: number,
              start,
              end,
            });
          });
        }
      }
      return steps;
    }
    for (const [rowIndex, row] of p.rows.entries()) {
      const multiple = p.rows.length > 1;
      if (multiple && sheet.ui.mode?.soloEnd && rowIndex > 0) continue;
      if (multiple) out.push({ label: row[0], heading: true, row: rowIndex });
      for (const [col, value] of row.entries()) {
        const header = p.headers[col];
        if (header === '타수') continue;
        const label = header.startsWith('프레임')
          ? '프레임'
          : header.includes('유도')
            ? '유도·이동'
            : header === '공격 판정'
              ? '공격 판정'
              : header;
        const kind =
          {
            '공격 판정': 'hit',
            '프레임': 'frame',
            '유도·이동': 'aim',
            '교대': 'swap',
            '캔슬': 'cancel',
          }[label] ?? '';
        let text = value;
        if (sheet.ui.mode?.soloEnd && kind === 'frame' && !multiple) {
          const first = p.attacks[0];
          text =
            '교대·발사 ' +
            first.frame +
            'f | 캔슬 ' +
            first.cancel +
            'f | 액션 ' +
            sheet.ui.mode.soloEnd +
            'f | 전체 ' +
            sheet.ui.mode.end +
            'f';
        }
        if (sheet.ui.mode?.soloEnd && header === '연계 예시') continue;
        if (p.actionId === 'ranged.34' && kind === 'hit' && sheet.ui.mode?.soloEnd)
          text = '오른손으로 반경 2m의 혈액구를 던짐. 도표의 43f는 접촉 예시';
        if (p.actionId === 'ranged.12' && kind === 'aim' && sheet.ui.mode?.soloEnd)
          text = '적의 높이와 방향에 맞춰 오른손으로 발사';
        const condensed =
          kind === 'frame' ? text.split(/(?<=f) (?=미입력|\d+f 연계 예시의)/) : [text];
        if (kind === 'hit' && chapterOf(p.actionId).part !== '4') {
          const frames = p.attacks.slice(0, sheet.ui.mode?.n || p.attacks.length).map((a) => {
            if (a.count) return a.frame + 'f 동시 ' + a.count + '회';
            return (a.ticks ?? [])
              .map((frame) => {
                const hit =
                  p.actionId === 'ranged.5' &&
                  p.events.find((event) => event.frame === frame && event.kind === 'hit');
                return hit ? hit.label.replace(' · ', ' ') : frame + 'f';
              })
              .join(' / ');
          });
          if (multiple) {
            if (frames[rowIndex]) condensed.push(frames[rowIndex]);
          } else if (frames.some(Boolean)) condensed.push(frames.filter(Boolean).join(' · '));
        }
        out.push({ label, row: multiple ? rowIndex : null, values: condensed, kind });
      }
      if (!multiple && p.events.some((e) => e.kind === 'swap')) {
        const events = eventsFor(p, sheet.ui.mode);
        const swaps = events.filter((e) => e.kind === 'swap'),
          cancels = events.filter((e) => e.kind === 'cancel');
        const both = p.attacks.length === 2 && !sheet.ui.mode?.soloEnd;
        const swapCopy = both
          ? [
            swaps.map((e) => e.frame + 'f').join(' / ') +
            '에 발사한 투사체는 교대해도 계속 날아갑니다.',
          ]
          : swaps.map((e) => e.description);
        const shortCancel = '부터 다음 공격으로 연계할 수 있습니다.';
        out.push({ label: '교대', row: null, values: swapCopy, kind: 'swap' });
        if (cancels.length)
          out.push({
            label: '캔슬',
            row: null,
            values:
              cancels.length === 1 && chapterOf(p.actionId).part === '4'
                ? [cancels[0].description]
                : [cancels.map((e) => e.frame + 'f').join(' / ') + shortCancel],
            kind: 'cancel',
          });
      }
    }
    return out;
  }
  function addSpecs() {
    sheet.specs.replaceChildren();
    delete sheet.specPreview.dataset.signature;
    for (const row of specRows()) {
      const el = sheet.make('div', row.heading ? 'row-label' : '');
      if (row.row !== null) el.dataset.row = row.row;
      if (row.heading) {
        el.append(sheet.make('dt', '', row.label), sheet.make('dd'));
      } else {
        el.dataset.kind = row.kind;
        if (row.step !== undefined) {
          el.dataset.start = row.start;
          el.dataset.end = row.end;
        }
        const value = sheet.make('dd');
        for (const datum of row.values) value.append(sheet.make('span', 'datum', datum));
        el.append(sheet.make('dt', '', row.label), value);
      }
      sheet.specs.append(el);
    }
  }
  function fitSpecPreview() {
    const rows = [...sheet.specPreview.children];
    for (const row of rows) row.hidden = false;
    if (sheet.ui.p.actionId === 'rotation' && sheet.ui.mode.full) return; // One horizontal row with two columns.
    if (!sheet.specPreview.clientWidth) return;
    // Mobile paper can rotate the sheet. Fit rows in the sheet's layout coordinates.
    const preview = getComputedStyle(sheet.specPreview);
    const capacity =
      parseFloat(preview.height) -
      parseFloat(preview.borderTopWidth) -
      parseFloat(preview.borderBottomWidth);
    const heights = rows.map((row) => parseFloat(getComputedStyle(row).height));
    let used = 0;
    rows.forEach((row, index) => {
      if (index && used + heights[index] > capacity + 0.01) row.hidden = true;
      else used += heights[index];
    });
  }
  function showSpecPreview(rows, frame, cut) {
    const precise = (entry) => Number(entry.row.dataset.end) - Number(entry.row.dataset.start);
    const focused = rows.filter((entry) => entry.selected).sort((a, b) => precise(a) - precise(b));
    const specific = focused.some(({ row }) => row.dataset.kind === 'cycle')
      ? focused.slice(0, 1)
      : focused;
    const related = rows.filter(
      ({ row, selected }) => !selected && ['hit', 'aim', 'cycle-summary'].includes(row.dataset.kind)
    );
    const keyRow = rows.find(({ row }) =>
      sheet.ui.p.actionId === 'liberation' ? row.querySelector('dt').textContent === '발동' : row.dataset.kind === 'hit'
    );
    const beginning = frame === 0 || frame === Math.max(0, sheet.ui.mode.swap - 6);
    const priority = beginning && keyRow ? [keyRow] : [];
    const ordered = [
      ...new Set([
        ...priority,
        ...specific,
        ...related,
        ...rows.filter((entry) => !entry.selected),
      ]),
    ].slice(0, 3);
    const signature = ordered.map(({ i, selected }) => i + ':' + selected).join('|');
    if (signature !== sheet.specPreview.dataset.signature) {
      sheet.specPreview.replaceChildren(...ordered.map(({ row }) => row.cloneNode(true)));
      sheet.specPreview.dataset.signature = signature;
      fitSpecPreview();
    }
    sheet.specPreview.dataset.frame = frame;
    sheet.specPreview.dataset.cut = cut;
  }
  function showSpecs({
    state,
    cut,
    time: { cursorF: f },
    active,
    attackIndex,
    route: { mode, p },
  }) {
    // Continuous samples within the same rules interval do not change which
    // rows are shown. Scrubs, jumps and condition changes always re-evaluate.
    const prior = sheet.telemetry.frame;
    sheet.telemetry.frame = f;
    const key = String(active) + '/' + attackIndex;
    const next = prior + 1 === f && !state.prelude && !sheet.telemetry.wasPrelude;
    sheet.telemetry.wasPrelude = Boolean(state.prelude);
    if (next && sheet.telemetry.key === key && !sheet.telemetry.changes.has(f)) {
      if (p.actionId !== 'counter') {
        sheet.specPreview.dataset.frame = f;
        sheet.assign(sheet.specPreview.dataset, 'cut', String(cut));
      }
      return;
    }
    sheet.telemetry.key = key;
    const visibleSpecs = [];
    for (const { i, row, attack, kind, from, to, label } of sheet.telemetry.rows) {
      const matchesAttack = attack === null || attack === attackIndex;
      const fallback = p.rows.length > 1 && ['cancel', 'swap'].includes(active) && kind === 'frame';
      const cycleMatch = f >= from && (f < to || (f === mode.end && f === to));
      const selected =
        kind === 'cycle' ? cycleMatch : matchesAttack && (kind === active || fallback);
      if (selected) sheet.attr(row, 'aria-current', 'step');
      else row.removeAttribute('aria-current');
      row.classList.toggle('active', selected);
      sheet.assign(row.dataset, 'currentEvent', selected ? active : '');
      sheet.assign(row, 'hidden', kind === 'cycle' ? !cycleMatch : !matchesAttack);
      if (!row.hidden && kind !== 'cycle-resource' && !label)
        visibleSpecs.push({ row, i, selected });
    }
    if (p.actionId !== 'counter') {
      if (state.prelude) {
        sheet.specPreview.dataset.frame = f;
        sheet.assign(sheet.specPreview.dataset, 'cut', String(cut));
        const label = sheet.diagramCue(state);
        if (sheet.specPreview.dataset.signature !== 'blink-lead ' + label) {
          const row = sheet.make('div');
          row.append(sheet.make('dt', '', '블러드 블링크 발동'), sheet.make('dd', '', label));
          sheet.specPreview.replaceChildren(row);
          sheet.specPreview.dataset.signature = 'blink-lead ' + label;
        }
      } else showSpecPreview(visibleSpecs, f, cut);
    }
    const openSpecs = sheet.$('specToggle');
    openSpecs.hidden =
      !sheet.specs.querySelector(':scope > div:not([hidden])') && sheet.query('.spec-conditions').hidden;
  }
  return { addIntent, buildBlinkSuccessRows, addSpecs, fitSpecPreview, showSpecs };
}
