import { traitsOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import { planForRoute } from '/docs/ako/runtime/route-plan.47eb9263ec053627.js';

export const playbackNeeds = {
  reads: [
    '$', 'adjacentCut', 'assign', 'attr', 'boardBuffer', 'cutSequence', 'cutStrip',
    'cycleHits', 'cycleSteps', 'flushViews', 'isActive', 'isDisposed', 'pacer',
    'portraits', 'presenter', 'printing', 'roleIcons', 'root', 'shared', 'sliders',
    'surface', 'track', 'ui', 'warmHud', 'zoomNextCut', 'zoomPrevCut',
  ],
  writes: ['animationFrame', 'hasPairedIcons', 'prevRole'],
};

// Play, pause, seek and what the controls say meanwhile.
export function createPlayback(sheet) {
  const surfacePlayback = [
    [sheet.$('motionPlayback'), '동작 애니메이션'],
    [sheet.$('diagramPlayback'), '탑뷰'],
  ];
  // A selection invalidates all input rights immediately. No click is buffered.
  const controlIds = [
    'play',
    'play3d',
    'motionPlayback',
    'diagramPlayback',
    'prev',
    'next',
    'reset',
    'timelineJump',
  ];
  function lockControls(waiting) {
    for (const id of controlIds) {
      const el = sheet.$(id);
      if (!el) continue;
      if (id === 'prev' || id === 'next') {
        el.disabled = waiting || (id === 'prev' ? sheet.ui.tick <= sheet.ui.first : sheet.ui.tick >= sheet.ui.route.last);
      } else el.disabled = waiting;
    }
    for (const range of sheet.sliders) range.disabled = waiting;
    if (waiting) {
      sheet.$('prevCut').disabled = sheet.$('nextCut').disabled = true;
      sheet.zoomPrevCut.disabled = sheet.zoomNextCut.disabled = true;
    } else if (sheet.cutStrip.dataset.activeCut !== undefined) {
      const index = Number(sheet.cutStrip.dataset.activeCut);
      sheet.$('prevCut').disabled = !sheet.ui.route.cutTargets.slice(0, index).some(Boolean);
      sheet.$('nextCut').disabled = !sheet.ui.route.cutTargets.slice(index + 1).some(Boolean);
      if (index === -1) {
        sheet.$('prevCut').disabled = true;
        sheet.$('nextCut').disabled = false;
      }
      sheet.zoomPrevCut.disabled = sheet.adjacentCut(-1, true) === undefined;
      sheet.zoomNextCut.disabled = sheet.adjacentCut(1, true) === undefined;
    }
    for (const group of [sheet.cutSequence, sheet.cycleSteps, sheet.cycleHits, sheet.track]) {
      if (group) group.inert = waiting;
    }
  }
  const stateText = {
    offline: '연결 대기 중',
    recovering: '자료 복구 중',
    unavailable: '자료 확인 중',
    preparing: '화면 준비 중',
  };
  function canRun() {
    return (
      sheet.isActive &&
      !sheet.isDisposed &&
      !document.hidden &&
      sheet.surface.available &&
      sheet.surface.scope?.route === sheet.ui.route
    );
  }
  function updatePlaybackControls(frame, end) {
    const start = playbackStart();
    const namedEntry = traitsOf(sheet.ui.p.actionId).blink ? '발동부터 재생' : '재생';
    const waiting = !sheet.printing && sheet.surface.preparing;
    const playText = waiting
      ? (stateText[sheet.surface.state] ?? '준비 중')
      : sheet.ui.running
        ? '일시정지'
        : frame === end
          ? '다시 재생'
          : frame > start
            ? '계속 재생'
            : namedEntry;
    const glyph = sheet.ui.running ? 'Ⅱ' : '▶';
    // Put resume controls at the edge so a paused impact can still be inspected.
    const position = frame > start && frame < end ? 'edge' : 'center';
    for (const [button, surface] of surfacePlayback) {
      sheet.assign(button.dataset, 'playing', String(sheet.ui.running && !waiting));
      sheet.assign(button.dataset, 'position', position);
      sheet.assign(button.querySelector('.surface-play-label'), 'textContent', playText);
      sheet.attr(button, 'aria-label', surface + ' ' + playText);
    }
    sheet.assign(
      sheet.$('play'),
      'textContent',
      waiting
        ? playText
        : glyph + ' ' + (sheet.ui.running ? '일시정지' : frame === start ? namedEntry : '재생')
    );
    sheet.assign(sheet.$('play'), 'title', playText);
    sheet.attr(sheet.$('play'), 'aria-label', '애니메이션 ' + playText);
    sheet.assign(sheet.$('play3d'), 'textContent', waiting ? playText : glyph + ' ' + playText);
    if (sheet.root.dataset.inputLock !== String(waiting)) {
      sheet.root.dataset.inputLock = String(waiting);
      lockControls(waiting);
    }
    if (waiting) {
      sheet.$('prev').disabled = sheet.$('next').disabled = true;
    }
  }
  const playbackStart = () => sheet.ui.first;
  const playbackFrame = () => sheet.ui.tick;
  function seek(value, event = null) {
    if (!canRun()) {
      for (const node of sheet.sliders) node.value = sheet.ui.tick;
      return;
    }
    sheet.ui.seek(value, event);
    render();
  }
  function pause() {
    sheet.warmHud(null, false);
    if (sheet.hasPairedIcons) {
      for (const icon of sheet.roleIcons)
        icon.style.gridArea = icon.style.display = icon.style.visibility = '';
      sheet.hasPairedIcons = false;
      sheet.prevRole = undefined;
    }
    // Freeze the sample the reader can see. Do not commit queued motion after pause.
    if (sheet.ui.running && sheet.surface.asynchronous && sheet.surface.receipt) sheet.ui.seek(sheet.surface.receipt.frame);
    else sheet.ui.pause();
    delete sheet.root.dataset.pendingPlaybackFrames;
    // The paused pose is already on screen. Do not wait for a fractional
    // preview to be retired before updating the transport.
    updatePlaybackControls(sheet.ui.tick, sheet.ui.mode.end);
    render(false, true);
  }
  function toggle() {
    if (!canRun()) return;
    if (sheet.ui.running) return pause();
    // Latch a play/resume to its first display opportunity. In particular,
    // a native click just before an animation tick must not collapse frames
    // 0 and 1 into one composited picture on a 60 Hz display.
    sheet.ui.play();
    updatePlaybackControls(sheet.ui.tick, sheet.ui.mode.end);
    stopClock();
    sheet.animationFrame = requestAnimationFrame((now) => {
      sheet.animationFrame = undefined;
      if (!sheet.ui.running || !canRun()) return;
      sheet.ui.advance(now, sheet.ui.tick);
      render(false, true);
      sheet.pacer.start(now, performance.now());
    });
  }
  function syncPlaybackPreferences() {
    sheet.ui.preferences(sheet.shared);
    sheet.$('speed').value = String(sheet.ui.speed);
    sheet.$('loop').checked = sheet.ui.loop;
  }
  function stopClock() {
    if (sheet.animationFrame !== undefined) cancelAnimationFrame(sheet.animationFrame);
    sheet.animationFrame = undefined;
  }
  function render(advance = false, transportOnly = false) {
    if (sheet.isDisposed) return;
    if (sheet.isActive && sheet.surface.scope?.route !== sheet.ui.route) {
      sheet.ui.pause();
      delete sheet.root.dataset.inputLock;
      sheet.portraits.select(sheet.ui.route);
      sheet.boardBuffer.select(sheet.ui.route, sheet.ui.tick);
      sheet.surface.select(planForRoute(sheet.ui.p.page, sheet.ui.route));
    }
    try {
      sheet.presenter.present(sheet.ui, advance === true, transportOnly);
      if (!sheet.presenter.finishing || !sheet.ui.running) sheet.flushViews();
    } catch (error) {
      if (!sheet.surface.available) throw error;
      sheet.ui.pause();
      stopClock();
      sheet.surface.invalidate(error);
      return;
    }
    if (!sheet.ui.running || !sheet.isActive || sheet.surface.preparing) stopClock();
    else if (sheet.animationFrame === undefined) sheet.animationFrame = requestAnimationFrame(clock);
  }
  function clock(now) {
    sheet.animationFrame = undefined;
    if (!sheet.ui.running || !canRun()) return;
    sheet.pacer.adjust(now, sheet.ui, sheet.surface, sheet.presenter);
    sheet.assign(sheet.root.dataset, 'pendingPlaybackFrames', String(Math.round(sheet.ui.pendingFrames * 100) / 100));
    render(true);
  }
  return { canRun, updatePlaybackControls, playbackStart, playbackFrame, seek, pause, toggle, syncPlaybackPreferences, stopClock, render };
}
