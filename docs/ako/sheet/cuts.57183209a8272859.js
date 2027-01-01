import { actionOf, chapterOf, definitionOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { portfolioCopy } from '/docs/ako/pages-data.1e22df3f6d687c59.js';
import { repeatsPitchCuts } from '/docs/ako/frame-source.2181f535fd432696.js';

export const cutsNeeds = {
  reads: [
    '$', 'assign', 'boardBuffer', 'canRun', 'cutSequence', 'cutStrip', 'cycleHits',
    'cycleSteps', 'diagramCue', 'imageDialog', 'isActive', 'largeImage',
    'liberationDirection', 'make', 'pause', 'processHead', 'query', 'render', 'syncMode',
    'ui', 'updatePaperImage', 'zoomNextCut', 'zoomPrevCut',
  ],
  writes: ['firstPanel'],
};

// The storyboard strip: figures, the current cut and moving between cuts.
export function createCuts(sheet) {
  function cutFormat(page) {
    const action = actionOf(page);
    return definitionOf(action).cutFormat ?? (traitsOf(action).enhanced ? 'wide' : 'standard');
  }
  function cutFigure(cut, index, page, number, mirrored = false) {
    const action = actionOf(page);
    const fig = sheet.make('figure');
    fig.dataset.cut = index;
    fig.hidden = true;
    if (cut.image) {
      const button = sheet.make('button', 'image-button conti-image-field'),
        image = sheet.make('img');
      button.type = 'button';
      button.dataset.image = cut.image;
      button.setAttribute('aria-label', cut.title + ' 콘티 확대');
      image.decoding = 'async';
      sheet.boardBuffer.bind(image, cut.image);
      image.alt = cut.alt ?? cut.title;
      image.classList.toggle('mirrored-cut', mirrored);
      const caption = cut.portrait
        ? cut.alt
        : traitsOf(action).branchesOnWait
          ? page + 1 + '-' + (number === 0 ? 'A' : 'B')
          : '콘티 ' + String(number + 1).padStart(2, '0');
      const identifier = sheet.make('span', 'image-caption', caption);
      const originalCaption =
        chapterOf(action).part === '4' ||
        (traitsOf(action).blink && cut.image.startsWith('assets/conti/page-' + page + '/'));
      identifier.classList.toggle('source-caption-alpha', originalCaption);
      identifier.setAttribute('aria-hidden', 'true');
      const frame = sheet.make(
        'span',
        cut.portrait ? 'conti-image-frame cycle-portrait' : 'conti-image-frame'
      );
      frame.append(image, identifier);
      button.append(frame, sheet.make('span', 'zoom-badge', '⌕ 확대'));
      button.addEventListener('click', () => {
        sheet.pause();
        syncImageDialog();
        sheet.imageDialog.showModal();
      });
      fig.append(button);
    } else {
      const tile = sheet.make('div', 'rule-card');
      tile.append(sheet.make('strong', '', cut.title));
      if (cut.mark) tile.append(sheet.make('span', '', cut.mark));
      fig.append(tile);
    }
    return fig;
  }
  function cutButton(title, index) {
    const button = sheet.make('button', 'process-seek', title);
    button.type = 'button';
    button.dataset.cutSeek = index;
    button.addEventListener('click', () => seekCut(index));
    return button;
  }
  function addFigures() {
    sheet.cutStrip.replaceChildren();
    sheet.cutSequence.replaceChildren();
    sheet.cycleHits.replaceChildren();
    const { p } = sheet.ui;
    sheet.cutStrip.dataset.format = cutFormat(p.page);
    for (const key of ['sourcePage', 'sourceCut', 'attack']) delete sheet.cutStrip.dataset[key];
    sheet.$('contiLabel').textContent = '콘티';
    sheet.cycleHits.hidden = !traitsOf(p.actionId).playsCycle;
    sheet.query('.cycle-controls').hidden = !traitsOf(p.actionId).playsCycle;
    if (traitsOf(p.actionId).playsCycle) return;
    sheet.ui.route.pageCuts.forEach((cut, i) => {
      sheet.cutSequence.append(cutButton(cut.title, i));
      sheet.cutStrip.append(cutFigure(cut, i, p.page, i));
    });
  }
  function planCycleNavigation(p, mode) {
    const clips = sheet.ui.route.cycleClips,
      chapters = new Set(),
      attacks = new Set();
    sheet.cycleSteps.replaceChildren();
    sheet.cycleHits.replaceChildren();
    clips.forEach(({ chapter, attack }, index) => {
      if (mode.full && !chapters.has(chapter)) {
        const button = cutButton(
          chapter === 0
            ? '산화 반주 → 아코 변주'
            : chapter === 4
              ? '강화 일반 공격 1–5타'
              : p.sections[chapter].title,
          index
        );
        button.dataset.chapter = chapter;
        sheet.cycleSteps.append(button);
        chapters.add(chapter);
      }
      if (attack !== undefined && !attacks.has(attack)) {
        const button = cutButton(attack + '타', index);
        button.dataset.attack = attack;
        button.setAttribute('aria-label', '일반 공격 ' + attack + '타로 이동');
        sheet.cycleHits.append(button);
        attacks.add(attack);
      }
    });
    if (!mode.full) {
      const episode = mode.list.at(-1);
      const recovery =
        episode.mode.soloEnd ?? episode.base.segments.find((s) => s.performance)?.start;
      const index = clips.findIndex((clip) => clip.frame >= episode.start + recovery);
      const count = attacks.size;
      sheet.cycleSteps.append(cutButton(count === 1 ? '평타 1타' : '평타 1–' + count + '타', 0));
      if (index > 0) sheet.cycleSteps.append(cutButton('복귀 연기', index));
    }
  }
  function planCutNavigation() {
    const { p, mode } = sheet.ui;
    delete sheet.cutStrip.dataset.activeCut;
    if (traitsOf(p.actionId).playsCycle) {
      planCycleNavigation(p, mode);
      return;
    }
    [...sheet.cutSequence.children].forEach((button, i) => {
      button.disabled = !sheet.ui.route.cutTargets[i];
    });
  }
  function showProcessHead(index) {
    const { p, mode } = sheet.ui;
    if (traitsOf(p.actionId).hidesProcess) {
      sheet.assign(sheet.processHead, 'hidden', true);
      sheet.assign(sheet.$('cutIndex'), 'hidden', false);
      return;
    }
    const route = sheet.ui.route.cutTargets
      .map((target, cut) => ({ ...target, cut }))
      .filter((target) => target.mode === mode.id)
      .sort((a, b) => a.frame - b.frame);
    const position = route.findIndex((target) => target.cut === index);
    const sequential =
      position >= 0 &&
      route.length > 1 &&
      route.every((target, step) => step === 0 || target.frame > route[step - 1].frame);
    const show = sequential;
    sheet.processHead.hidden = !show;
    sheet.$('cutIndex').hidden = show;
    if (!show) return;
    const segment = sheet.ui.route.segments.findLast((segment) => segment.start <= route[position].frame);
    const kind = definitionOf(p.actionId).copy?.process ?? (segment?.performance ? '연기' : '액션');
    sheet.processHead.querySelector('.process-no').textContent = position + 1;
    sheet.processHead.querySelector('.process-kind').textContent = kind;
    sheet.processHead.setAttribute('aria-label', kind + ' ' + (position + 1) + ' / ' + route.length);
  }
  function seekCut(index) {
    if (!sheet.canRun()) return;
    const prior = sheet.ui.mode;
    if (!sheet.ui.selectCut(index)) return;
    if (prior !== sheet.ui.mode) sheet.syncMode(false);
    sheet.render();
  }
  function adjacentCut(direction, imagesOnly = false) {
    const index = +sheet.cutStrip.dataset.activeCut;
    // The waiting image precedes the expiry cut for the chosen A/B branch.
    // After that first step both comparison cuts remain directly accessible.
    if (index === -1 && direction > 0 && traitsOf(sheet.ui.p.actionId).lapses) {
      const same = sheet.ui.route.cutTargets.findIndex(
        (target, i) => target?.mode === sheet.ui.mode.id && (!imagesOnly || sheet.ui.route.pageCuts[i].image)
      );
      if (same >= 0) return same;
    }
    const clips = traitsOf(sheet.ui.p.actionId).playsCycle ? sheet.ui.route.cycleClips : null;
    for (let i = index + direction; i >= 0 && i < sheet.ui.route.cutTargets.length; i += direction) {
      if (!sheet.ui.route.cutTargets[i]) continue;
      if (!imagesOnly || (clips ? clips[i].step : sheet.ui.route.pageCuts[i]).image) return i;
    }
  }
  function moveCut(direction, imagesOnly = false) {
    const index = adjacentCut(direction, imagesOnly);
    if (index !== undefined) seekCut(index);
  }
  function syncImageDialog() {
    const image = sheet.cutStrip.querySelector('figure.active img');
    if (!image) {
      if (sheet.imageDialog.open) sheet.imageDialog.close();
      return;
    }
    const src = image.dataset.original ?? image.getAttribute('src');
    if (sheet.largeImage.getAttribute('src') !== src) sheet.largeImage.src = src;
    sheet.largeImage.alt = image.alt;
    sheet.largeImage.classList.toggle('mirrored-cut', image.classList.contains('mirrored-cut'));
    const focus = document.activeElement;
    sheet.zoomPrevCut.disabled = adjacentCut(-1, true) === undefined;
    sheet.zoomNextCut.disabled = adjacentCut(1, true) === undefined;
    if (focus === sheet.zoomPrevCut && sheet.zoomPrevCut.disabled) sheet.zoomNextCut.focus();
    if (focus === sheet.zoomNextCut && sheet.zoomNextCut.disabled) sheet.zoomPrevCut.focus();
  }
  // Reuse the detached image and caption of the first non-portrait cue.
  // It has no focus target or layout cost before the authored cue is shown.
  sheet.firstPanel = undefined;
  function primeFirstCut(clip) {
    const i = sheet.ui.route.cycleClips.indexOf(clip);
    const fig = cutFigure(clip.step, i, clip.source.page, clip.cut, clip.mirrored);
    sheet.firstPanel = { route: sheet.ui.route, index: i, fig };
    fig
      .querySelector('img')
      ?.decode?.()
      .catch(() => { });
  }
  function showCut(index) {
    const { p, mode } = sheet.ui,
      clip = traitsOf(p.actionId).playsCycle ? sheet.ui.route.cycleClips[index] : null;
    const step = clip?.step ?? sheet.ui.route.pageCuts?.[index];
    if (!step) return;
    const source = clip?.source ?? p;
    const repeated = repeatsPitchCuts(p, mode) && index >= 2;
    const sourceIndex = clip?.cut ?? (repeated ? index - 2 : index);
    if (clip) {
      sheet.cutStrip.dataset.format = cutFormat(source.page);
      sheet.cutStrip.dataset.sourcePage = source.page;
      sheet.cutStrip.dataset.sourceCut = sourceIndex;
      sheet.cutStrip.dataset.attack = clip.attack ?? '';
      const primed = sheet.firstPanel?.route === sheet.ui.route && sheet.firstPanel.index === index;
      sheet.cutStrip.replaceChildren(
        primed ? sheet.firstPanel.fig : cutFigure(step, index, source.page, sourceIndex, clip.mirrored)
      );
      if (primed) sheet.firstPanel = undefined;
      for (const button of sheet.cycleHits.children) {
        if (+button.dataset.attack === clip.attack) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
    }
    sheet.cutStrip.dataset.activeCut = index;
    for (const fig of sheet.cutStrip.children) {
      const show = +fig.dataset.cut === index;
      fig.hidden = !show;
      fig.classList.toggle('active', show);
    }
    if (sheet.isActive) sheet.updatePaperImage();
    const stages = clip ? sheet.cycleSteps : sheet.cutSequence;
    const activeStep = clip
      ? [...stages.children].findLast((button) => +button.dataset.cutSeek <= index)
      : stages.children[index];
    for (const button of stages.children) {
      const active = button === activeStep;
      if (active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    sheet.$('prevCut').disabled = !sheet.ui.route.cutTargets.slice(0, index).some(Boolean);
    sheet.$('nextCut').disabled = !sheet.ui.route.cutTargets.slice(index + 1).some(Boolean);
    sheet.$('cutIndex').value = index + 1 + ' / ' + sheet.ui.route.cutTargets.length;
    showProcessHead(index);
    sheet.$('currentCut').textContent = step.title;
    const captions = portfolioCopy[source.page]?.cuts ?? [];
    const file = step.image?.split('/').at(-1);
    const byAsset = file ? captions.find((c) => c.file === file) : null;
    let caption = step.portrait
      ? ''
      : (byAsset?.text ??
        (clip ? step.caption : undefined) ??
        (captions.length === source.sections.length ? captions[sourceIndex]?.text : ''));
    const leftPitch =
      traitsOf(actionOf(source.page)).pitches && sourceIndex < 2 && (clip ? clip.attack === 4 : repeated);
    if (caption && (clip?.mirrored || leftPitch)) caption = caption.replaceAll('오른손', '왼손');
    if (traitsOf(actionOf(source.page)).isCutscene) {
      const cues = sheet.liberationDirection[sourceIndex];
      if (cues) caption = cues.map((item) => item.text).join(' · ');
    }
    if (traitsOf(actionOf(source.page)).pitches && sourceIndex < 2 && !clip) {
      sheet.$('currentCut').textContent =
        (leftPitch ? '왼손' : '오른손') +
        (sourceIndex === 0 ? ' · 응집 준비' : leftPitch ? ' · 87f 발사' : ' · 39f 발사');
    }
    sheet.$('currentCutCopy').textContent = caption ?? '';
    sheet.$('currentCutCopy').hidden = !caption;
    if (sheet.imageDialog.open) syncImageDialog();
  }
  function showBlinkLeadCut(state) {
    const cut = state.cut;
    const figure = sheet.cutStrip.querySelector('[data-blink-lead]');
    if (!figure || Number(figure.dataset.blinkLead) !== cut) {
      figure?.remove();
      const lead = cutFigure(state.p.sections[cut], -1, 14, cut);
      lead.dataset.blinkLead = cut;
      sheet.cutStrip.prepend(lead);
      for (const image of sheet.cutStrip.children) {
        image.hidden = image !== lead;
        image.classList.toggle('active', image === lead);
      }
      sheet.cutStrip.dataset.activeCut = -1;
      sheet.cutStrip.dataset.sourcePage = 14;
      sheet.cutStrip.dataset.sourceCut = cut;
      for (const button of sheet.cutSequence.children) button.removeAttribute('aria-current');
      sheet.processHead.hidden = true;
      sheet.$('cutIndex').hidden = false;
      sheet.$('cutIndex').value = '대기 ' + (cut === 0 ? 'A' : 'B');
      sheet.$('prevCut').disabled = true;
      sheet.$('nextCut').disabled = false;
      if (sheet.imageDialog.open) syncImageDialog();
    }
    sheet.$('currentCut').textContent = sheet.diagramCue(state);
    sheet.$('currentCutCopy').textContent = '';
  }
  function finishBlinkLeadCut() {
    const figure = sheet.cutStrip.querySelector('[data-blink-lead]');
    if (!figure) return;
    figure.remove();
    for (const key of ['sourcePage', 'sourceCut', 'activeCut']) delete sheet.cutStrip.dataset[key];
  }
  function showStoryboard({ state, cut, time: { cursorF: f }, route: { mode } }) {
    if (sheet.isActive) {
      const clips = sheet.ui.route.cycleClips;
      // Start the upcoming decode a few samples before a visible handover.
      // The visible figure keeps its own reference for as long as it is shown.
      const next = clips && sheet.ui.running ? clips.findLastIndex((c) => c.frame <= f + 3) : cut;
      // Keep the opening portrait separate from the first four story panels.
      const afterPortrait = sheet.ui.mode.full && cut === 0 && clips?.[0]?.step.portrait ? 1 : cut;
      sheet.boardBuffer.move(Math.max(afterPortrait, next));
    }
    if (state.prelude) showBlinkLeadCut(state);
    else {
      if (sheet.ui.blinkChain) finishBlinkLeadCut();
      if (+sheet.cutStrip.dataset.activeCut !== cut || !sheet.cutStrip.querySelector('figure.active'))
        showCut(cut);
    }
    sheet.$('storyboard').dataset.frame = f;
    sheet.assign(sheet.$('storyboard').dataset, 'mode', mode.id);
    sheet.cutStrip.dataset.frame = f;
  }
  return { addFigures, planCutNavigation, seekCut, adjacentCut, moveCut, primeFirstCut, showStoryboard };
}
