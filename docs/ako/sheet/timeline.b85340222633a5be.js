import { definitionOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { blinkShotFrame } from '/docs/ako/geometry.63d07759aa15242c.js';
import { eventsFor, blinkChainPhase } from '/docs/ako/frame-source.2181f535fd432696.js';

export const timelineNeeds = {
  reads: [
    '$', 'addForteMarkers', 'all', 'assign', 'attr', 'detailScrub', 'make',
    'playbackStart', 'query', 'seek', 'sliders', 'specs', 'surface', 'timeLine', 'track',
    'ui', 'updatePlaybackControls',
  ],
  writes: ['telemetry'],
};

// The time ruler: segments, events and where the play head stands.
export function createTimeline(sheet) {
  function timelineEvents() {
    const { p, mode } = sheet.ui;
    const events = eventsFor(p, mode)
      .filter((event) => !traitsOf(p.actionId).playsCycle || event.kind !== 'phase')
      .map((event) => {
        if (traitsOf(p.actionId).firesBeam && event.kind === 'hit')
          return { ...event, label: event.frame + 'f · 분사 시작' };
        if (traitsOf(p.actionId).answersBlow && event.additional) return { ...event, additional: false };
        return event;
      });
    if (traitsOf(p.actionId).answersBlow && sheet.ui.route.blinkContact !== null && sheet.ui.route.blinkContact !== undefined) {
      events.push({
        frame: sheet.ui.route.blinkContact,
        kind: 'hit',
        label: sheet.ui.route.blinkContact + 'f · 예시 접촉',
        description: '현재 탑뷰의 예시 접촉',
        additional: true,
      });
      events.sort((a, b) => a.frame - b.frame);
    }
    return events;
  }
  function addBlinkFlight() {
    if (!traitsOf(sheet.ui.p.actionId).answersBlow) return;
    const stage = sheet.track.parentElement;
    stage.querySelector('.blink-source-flight')?.remove();
    const whole = sheet.$('storyboard');
    const { p, mode } = sheet.ui;
    const isRanged = mode.follow === 'ranged';
    whole.dataset.blinkFlight = String(isRanged);
    if (!isRanged) return;
    const line = sheet.make('div', 'blink-source-flight');
    line.setAttribute('role', 'group');
    line.setAttribute('aria-label', '원거리 투사체 시간축');
    line.append(sheet.make('span', 'blink-flight-title', '투사체'), sheet.make('div', 'blink-flight-rail'));
    const stops = [{ kind: 'launch', frame: blinkShotFrame, label: '발사' }];
    if (sheet.ui.route.blinkContact !== null)
      stops.push({ kind: 'contact', frame: sheet.ui.route.blinkContact, label: '예시 접촉' });
    const duration = sheet.ui.route.blinkContact ?? mode.end;
    const span = sheet.make('div', 'blink-flight-span');
    span.style.left = (100 * blinkShotFrame) / mode.end + '%';
    span.style.width = (100 * (duration - blinkShotFrame)) / mode.end + '%';
    line.append(span);
    for (const { kind, frame, label } of stops) {
      const link = sheet.make('button', 'blink-flight-stop', frame + 'f · ' + label);
      link.type = 'button';
      link.dataset.frame = String(frame);
      link.dataset.blinkFlightEvent = kind;
      link.style.left = (100 * frame) / mode.end + '%';
      link.addEventListener('click', () => sheet.seek(frame, kind === 'contact' ? 'hit' : 'phase'));
      line.append(link);
    }
    line.append(sheet.make('span', 'blink-flight-cursor'));
    stage.append(line);
  }
  sheet.telemetry = undefined;
  function addTimeline() {
    sheet.all('.time-track>.time-segment,.time-track>.time-boundaries').forEach((e) => e.remove());
    sheet.timeLine.replaceChildren();
    const { end, n } = sheet.ui.mode;
    for (const s of sheet.ui.route.segments) {
      const segment = sheet.make(
        'div',
        'time-segment ' + (s.performance ? 'segment-performance' : 'segment-action')
      );
      segment.style.flexBasis = (s.length / end) * 100 + '%';
      segment.style.flexShrink = '0';
      const width = (1668 * s.length) / end;
      if (width >= 24) segment.append(sheet.make('span', '', s.length + 'f'));
      segment.title = s.start + '–' + (s.start + s.length) + 'f';
      if (s.label) {
        segment.dataset.sourcePage = s.sourcePage;
        segment.dataset.sourceEnd = s.sourceEnd;
        segment.dataset.cancel = String(s.cancel);
        segment.title =
          s.label + ' · ' + segment.title + (s.cancel ? ' · ' + s.sourceEnd + 'f 캔슬' : '');
      }
      sheet.track.insertBefore(segment, sheet.timeLine);
    }
    const marks = sheet.make('div', 'time-boundaries');
    function addBoundary(f, label, cls) {
      const b = sheet.make('button', 'time-boundary ' + cls, label);
      b.type = 'button';
      b.dataset.frame = f;
      b.addEventListener('click', () => sheet.seek(f));
      if (cls === 'boundary-action-end') b.style.left = (f / end) * 100 + '%';
      marks.append(b);
    }
    addBoundary(0, definitionOf(sheet.ui.p.actionId).copy?.start ?? '0f', 'boundary-start');
    const performance = sheet.ui.route.segments.find((s) => s.performance);
    sheet.query('.zone-performance').hidden = !performance;
    if (performance) addBoundary(performance.start, performance.start + 'f', 'boundary-action-end');
    addBoundary(end, end + 'f', 'boundary-full-end');
    sheet.track.insertBefore(marks, sheet.timeLine);
    addBlinkFlight();
    const events = timelineEvents();
    if (traitsOf(sheet.ui.p.actionId).playsCycle && sheet.ui.mode.full) sheet.addForteMarkers();
    const jump = sheet.$('timelineJump');
    jump.replaceChildren(
      new Option('선택', ''),
      ...events.map(
        (event, i) =>
          new Option(
            event.label.startsWith(event.frame + 'f')
              ? event.label
              : event.frame + 'f · ' + event.label,
            String(i)
          )
      )
    );
    sheet.$('timelineJumpRow').hidden = !events.length;
    const icons = sheet.$('originalFramePins').content;
    for (const e of events.filter((event) => !event.additional)) {
      const button = sheet.make('button', 'time-pin pin-' + e.kind);
      button.type = 'button';
      button.dataset.kind = e.kind;
      button.dataset.frame = e.frame;
      if (e.labelSide) button.dataset.labelSide = e.labelSide;
      button.style.left = (100 * e.frame) / end + '%';
      button.title = e.description;
      button.setAttribute('aria-label', e.label);
      const icon = icons.querySelector('[data-pin-icon="' + e.kind + '"]');
      if (icon) {
        button.classList.add('has-glyph');
        button.append(icon.cloneNode(true));
        const sameFrame = events.filter(
          (other) => other.frame === e.frame && !other.additional && other.kind !== 'phase'
        );
        if (sameFrame.length === 1) {
          button.append(sheet.make('span', 'pin-frame', e.label));
        } else {
          const first = e === sameFrame[0];
          button.dataset.pair = first ? 'left' : 'right';
          if (first) {
            const kinds = sameFrame.map((other) => other.label.split(' · ').at(-1));
            button.append(sheet.make('span', 'pin-frame', e.frame + 'f · ' + kinds.join('·')));
          }
        }
      } else {
        button.append(sheet.make('span', 'pin-frame', e.label));
      }
      button.addEventListener('click', () => sheet.seek(e.frame, e.kind));
      sheet.timeLine.append(button);
    }
    fitFramePins();
    const { p, mode } = sheet.ui;
    const options = traitsOf(p.actionId).mergesEvents ? timelineEvents() : eventsFor(p, mode);
    const steps = sheet.all('.time-track>.time-segment');
    const markers = sheet.all('.timeline-area button[data-frame]').map((node) => ({
      node,
      frame: +node.dataset.frame,
    }));
    const rows = [...sheet.specs.children].map((row, i) => ({
      i,
      row,
      kind: row.dataset.kind,
      attack: row.dataset.row === undefined ? null : Number(row.dataset.row),
      from: +row.dataset.start,
      to: +row.dataset.end,
      label: row.classList.contains('row-label'),
    }));
    const changes = new Set([0, 1, Math.max(0, mode.swap - 6), Math.max(0, mode.swap - 6) + 1]);
    for (const row of rows)
      if (row.kind === 'cycle') {
        changes.add(row.from);
        changes.add(row.to);
      }
    sheet.telemetry = { options, steps, markers, rows, changes, notice: sheet.query('.spec-content') };
  }
  function fitFramePins() {
    if (traitsOf(sheet.ui.p.actionId).playsCycle && sheet.ui.mode.full) return;
    const width = sheet.timeLine.clientWidth;
    if (!width) return;
    // Measure on the unscaled paper. Rotation, browser zoom and the physical
    // pixel ratio must never affect the selected frame or strip the event name.
    const pins = [...sheet.timeLine.querySelectorAll('.has-glyph')];
    const spread = (slots, gap) => {
      if (!slots.length) return;
      slots.sort((a, b) => a.x - b.x);
      const packs = [];
      for (const s of slots) {
        let group = { members: [s], sum: s.x - s.w / 2, w: s.w };
        while (packs.length) {
          const p = packs.at(-1);
          if (p.sum / p.members.length + p.w + gap <= group.sum / group.members.length) break;
          packs.pop();
          group = {
            members: [...p.members, ...group.members],
            w: p.w + gap + group.w,
            sum: p.sum + group.sum - (p.w + gap) * group.members.length,
          };
        }
        packs.push(group);
      }
      let from = 0;
      for (const pack of packs) {
        let left = Math.max(from, Math.min(width - pack.w, pack.sum / pack.members.length));
        for (const s of pack.members) {
          s.offset = left + s.w / 2 - s.x;
          left += s.w + gap;
        }
        from = left;
      }
      let right = width;
      for (const s of slots.slice().reverse()) {
        s.offset = Math.min(s.offset, right - s.w / 2 - s.x);
        right = s.x + s.offset - s.w / 2 - gap;
      }
    };
    const icons = pins.map((node) => ({
      node,
      w: node.offsetWidth,
      x:
        (parseFloat(node.style.left) * width) / 100 +
        (node.dataset.pair === 'left' ? -15 : node.dataset.pair === 'right' ? 15 : 0),
    }));
    spread(icons, 3);
    const labels = [];
    for (const icon of icons) {
      const label = icon.node.querySelector('.pin-frame');
      if (!label) continue;
      const w = label.offsetWidth;
      const center = icon.x + icon.offset + (icon.node.dataset.pair === 'left' ? 15 : 0);
      const correction =
        icon.node.dataset.labelSide === 'before'
          ? -(w + icon.w) / 2
          : icon.node.dataset.labelSide === 'after'
            ? (w + icon.w) / 2
            : 0;
      labels.push({ node: label, w, x: center + correction });
    }
    spread(labels, 13);
    for (const input of [...icons, ...labels]) {
      const value = Math.abs(input.offset) < 0.1 ? '' : input.offset.toFixed(1) + 'px 0';
      if (input.node.style.translate !== value) input.node.style.translate = value;
    }
  }
  const blinkPhaseLabel = {
    activation: '발동',
    mist: '안개화',
    waiting: '반격 대기',
    success: '성공',
    expiry: '만료',
  };
  function showTimeline({ state, cut, time: { cursorF: f }, route: { p, mode } }) {
    const start = sheet.playbackStart();
    const elapsed = (Math.max(0, f) / mode.end) * 100 + '%';
    const played = ((f - start) / (mode.end - start)) * 100 + '%';
    const clockText = String(f).padStart(2, '0') + ' / ' + mode.end + 'f';
    const phase = state.prelude ? blinkChainPhase(state) : traitsOf(p.actionId).answersBlow ? 'success' : 'expiry';
    const label = sheet.ui.blinkChain
      ? blinkPhaseLabel[phase] + ' ' + (state.prelude ? state.f + 'f' : clockText)
      : clockText;
    sheet.assign(sheet.$('frameLabel'), 'value', label);
    sheet.assign(sheet.$('frame3d'), 'value', label);
    for (const slider of sheet.sliders) {
      sheet.assign(slider, 'value', String(slider === sheet.detailScrub ? Math.max(0, f) : f));
      if (sheet.ui.blinkChain) sheet.attr(slider, 'aria-valuetext', label);
    }
    sheet.$('playerScrub').style.setProperty('--played', played);
    sheet.$('timeCursor').style.left = elapsed;
    sheet.telemetry.steps.forEach((el, i) => {
      const seg = sheet.ui.route.segments[i],
        on = f >= seg.start && (f < seg.start + seg.length || i === sheet.ui.route.segments.length - 1);
      el.classList.toggle('active', on);
      sheet.attr(el, 'aria-current', on ? 'step' : 'false');
    });
    for (const marker of sheet.telemetry.markers)
      marker.node.classList.toggle('active', marker.frame === f);
    if (traitsOf(p.actionId).answersBlow && mode.follow === 'ranged') {
      sheet.query('.blink-flight-cursor').style.left = elapsed;
    }
    const jumps = sheet.telemetry.options;
    const jumpIndex = jumps.findIndex((e) => e.frame === f && (!sheet.ui.event || e.kind === sheet.ui.event));
    sheet.assign(sheet.$('timelineJump'), 'value', jumpIndex < 0 ? '' : String(jumpIndex));
    sheet.telemetry.notice.dataset.frame = f;
    sheet.assign(sheet.telemetry.notice.dataset, 'cut', String(cut));
    sheet.assign(sheet.$('intentView').dataset, 'cut', String(cut));
    sheet.track.dataset.frame = f;
    sheet.assign(sheet.$('prev'), 'disabled', f === start);
    sheet.assign(sheet.$('next'), 'disabled', f >= mode.end);
    const middle = sheet.ui.running && f > start && f < mode.end && !sheet.surface.preparing;
    if (!middle || !sheet.telemetry.playing) sheet.updatePlaybackControls(f, mode.end);
    sheet.telemetry.playing = middle;
  }
  return { timelineEvents, addTimeline, fitFramePins, showTimeline };
}
