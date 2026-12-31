(() => {
  const slide = document.getElementById('slide-12');
  if (!slide) return;

  const buttons = Array.from(slide.querySelectorAll('[data-blink-location]'));
  const panels = Array.from(slide.querySelectorAll('[data-blink-location-panel]'));
  const play = slide.querySelector('[data-blink-location-play]');
  const status = slide.querySelector('[data-blink-location-step]');
  const label = slide.querySelector('.blink-rules-proof .p3r3-diagram-label');
  const source = slide.querySelector('.blink-location-source');
  const originalLabel = label.textContent;
  const sourceTemplate = source.cloneNode(true);
  const rows = slide.querySelectorAll('.p3r3-info-row');
  for (const row of rows) {
    const choices = row.querySelector('.blink-case-options');
    if (choices) row.querySelector('.p3r3-key-cell').append(choices);
  }
  let selected = buttons.find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset
    .blinkLocation;
  let activeMap = null;
  // Step duration belongs only to the diagram, not the combat simulation.
  class LocationSequence {
    timer = 0;
    stop() {
      window.clearTimeout(this.timer);
      this.timer = 0;
    }
    start(steps, paint) {
      this.stop();
      const next = (i) => {
        const step = steps[i];
        paint(step);
        if (step.hold) this.timer = window.setTimeout(() => next(i + 1), step.hold);
      };
      next(0);
    }
  }
  const sequencePlayer = new LocationSequence();
  const listeners = new AbortController();
  const on = (node, type, fn) => node.addEventListener(type, fn, { signal: listeners.signal });
  const originalLabels = new WeakMap();
  let context = null;
  let previous = selected;
  let extra = null;

  function resetReplay() {
    sequencePlayer.stop();
    if (activeMap) {
      activeMap.removeAttribute('data-blink-replay-step');
      const targetLabel = activeMap.querySelector('[data-blink-replay-target] b');
      if (targetLabel) targetLabel.textContent = originalLabels.get(targetLabel);
    }
    activeMap = null;
    if (status) status.textContent = '이동 전·후 위치';
  }

  function choose(key) {
    resetReplay();
    selected = key;
    for (const option of buttons) {
      option.setAttribute('aria-pressed', String(option.dataset.blinkLocation === key));
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.blinkLocationPanel !== key;
      delete panel.dataset.practicePath;
    }
    for (const row of rows) {
      delete row.dataset.blinkContext;
      row.removeAttribute('aria-current');
    }
    label.textContent = originalLabel;
    source.replaceChildren(...sourceTemplate.cloneNode(true).childNodes);
    if (context?.choice !== key) return;
    const row = rows[key === 'direct' || key === 'lost' ? 0 : context.layout === 'terrain' ? 2 : 1];
    row.dataset.blinkContext = key;
    row.setAttribute('aria-current', 'true');
    if (key === 'direct') {
      label.textContent = '직접 공격 예시';
      source.querySelector('b').textContent = '아코에게 닿은 직접 공격';
      source.querySelector('div:last-child b').textContent = '공격한 객체';
    }
    if (key === 'lost') {
      label.textContent = '공격자 순간이동 예시';
      source.querySelector('b').textContent = '투사체 접촉 후 공격자 순간이동';
      source.querySelector('div:last-child b').textContent = '마지막 유효 좌표';
      source.querySelector('small').textContent = '0.1초 뒤 적용';
    }
    if (!context.path) return;
    const active = panels.find((panel) => !panel.hidden);
    active.dataset.practicePath = context.path;
    const height = context.path === 'ground' ? ' · 고도 ' + context.altitude + 'm' : '';
    const distance = Number(context.distance.toFixed(2));
    const distanceText =
      (distance === 20 || distance === 40) && context.distance > distance
        ? distance + 'm 초과'
        : distance + 'm';
    status.textContent = '수평 거리 ' + distanceText + height + ' · ' + result[key];
  }

  if (!play || !status) return;
  for (const button of buttons) on(button, 'click', () => choose(button.dataset.blinkLocation));
  function prepare(panel) {
    const target = panel.querySelector('.blink-map-final');
    const origin = panel.querySelector('.blink-map-origin') ?? target;
    target?.setAttribute('data-blink-replay-target', '');
    const targetLabel = target?.querySelector('b');
    if (targetLabel) originalLabels.set(targetLabel, targetLabel.textContent);
    origin?.setAttribute('data-blink-replay-origin', '');
  }
  panels.forEach(prepare);

  const result = {
    near: '공격자 뒤에 재등장',
    mid: '공격자 앞에 재등장',
    far: '이동 없이 제자리에서 반격',
    high: '공격자 아래 지상에 재등장',
    terrain: '측면에서 재등장',
    direct: '공격자 뒤에 재등장',
    lost: '마지막 유효 좌표 기준으로 재등장',
    front: '측면이 막혀 전방에 재등장',
    stay: '모든 후보가 막혀 제자리에서 반격',
  };

  const variants = {
    direct: [
      '직접 공격',
      '공격한 객체를 추적',
      '직접 공격이 닿으면 그 공격을 한 객체를 추적합니다.',
    ],
    lost: [
      '공격자 순간이동',
      '마지막 유효 좌표에서 위치 계산',
      '공격자가 이동하기 직전의 위치를 기준으로 재출현할 곳을 정합니다.',
    ],
    front: [
      '배후·측면 차단',
      '남은 전방에 재출현',
      '배후와 양쪽 측면이 막혀 공격자 앞에 나타납니다.',
    ],
    stay: [
      '모든 후보 차단',
      '제자리에서 반격',
      '배후와 양쪽 측면, 전방이 모두 막혀 이동하지 않습니다.',
    ],
  };

  function addCase({ choice, layout }) {
    const [title, heading, caption] = variants[choice];
    const panel = panels.find((item) => item.dataset.blinkLocationPanel === layout).cloneNode(true);
    panel.id = 'blink-location-' + choice;
    panel.dataset.blinkLocationPanel = choice;
    const name = panel.querySelector('.blink-map-heading strong');
    name.id = 'blink-location-title-' + choice;
    panel.setAttribute('aria-labelledby', name.id);
    name.textContent = heading;
    panel.querySelector('.blink-map-heading span').textContent = title;
    panel.querySelector('figcaption').textContent = caption;
    if (choice === 'direct') panel.querySelector('.blink-location-shot').remove();
    if (choice === 'lost') {
      panel.querySelector('.blink-map-owner b').textContent = '마지막 유효 위치';
      panel.querySelector('.blink-map-owner small').textContent = '순간이동 직전';
    }
    if (layout === 'terrain') {
      const blocked = panel.querySelector('.blink-map-blocked');
      for (const side of ['우측', '좌측']) {
        const point = blocked.cloneNode(true);
        point.classList.add('blink-route-side');
        if (side === '좌측') point.classList.add('blink-route-opposite');
        point.querySelector('b').textContent = side + ' 후보';
        blocked.after(point);
      }
      const front = panel.querySelector('.blink-map-candidate');
      if (choice === 'front') {
        front.remove();
        panel.querySelector('.blink-map-final b').textContent = '전방에 재출현';
      } else {
        front.querySelector('small').textContent = '지형에 막힘';
        front.classList.add('blink-map-blocked');
        panel.querySelector('.blink-map-origin').remove();
        panel.querySelector('.blink-map-final b').textContent = '아코 · 제자리';
      }
    }
    prepare(panel);
    panels[0].parentElement.append(panel);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.dataset.blinkLocation = choice;
    button.setAttribute('aria-controls', panel.id);
    button.addEventListener('click', () => choose(choice));
    let holder = rows[2].querySelector('.blink-case-options');
    if (layout !== 'terrain') {
      holder = document.createElement('div');
      holder.className = 'blink-case-options';
      rows[0].querySelector('.p3r3-key-cell').append(holder);
    }
    holder.append(button);
    panels.push(panel);
    buttons.push(button);
    return () => {
      panels.pop().remove();
      buttons.pop().remove();
      if (layout !== 'terrain') holder.remove();
    };
  }

  on(slide, 'ako:blink-location', ({ detail }) => {
    if (!context && !detail) return;
    if (!context) previous = selected;
    resetReplay();
    extra?.();
    context = detail;
    extra = variants[context?.choice] ? addCase(context) : null;
    choose(context?.choice ?? previous);
  });

  on(play, 'click', () => {
    resetReplay();
    const panel = panels.find((item) => item.dataset.blinkLocationPanel === selected);
    activeMap = panel?.querySelector('[data-blink-map]');
    if (!activeMap) return;

    const flightTime = Number.parseFloat(
      getComputedStyle(activeMap).getPropertyValue('--projectile-time')
    );
    const direct = selected === 'direct';
    const stationary = selected === 'far' || selected === 'stay';
    const timing = context?.choice === selected ? context.contactAt : null;
    const sequence = [
      { step: 'input', label: '0f · 중립 상태에서 회피', hold: 340 },
      { step: 'backstep', label: '0–10f · 백스텝', hold: 440 },
      { step: 'activation-mist', label: '10f · 안개화 · 특수 무적', hold: 600 },
    ];
    if (timing == null || timing >= 30)
      sequence.push({ step: 'standby', label: '30f · 실루엣 등장 · 반격 대기', hold: 490 });
    if (!direct)
      sequence.push({ step: 'projectile', label: '공격자의 투사체 접근', hold: flightTime });
    const hitLabel = direct ? '직접 공격 접촉 · 피해 무효' : '투사체 접촉 · 피해 무효';
    sequence.push({
      step: 'contact',
      label: timing == null ? hitLabel : timing + 'f · ' + hitLabel,
      hold: 540,
    });
    if (selected === 'lost')
      sequence.push({
        step: 'retained',
        label: '공격자 순간이동 · 0.1초 뒤 마지막 유효 좌표 적용',
        hold: 620,
      });
    sequence.push({
      step: 'mist',
      label: stationary ? '제자리에서 반격 준비' : '아코가 안개 속으로 사라짐',
      hold: 540,
    });
    if (selected === 'terrain' || selected === 'front' || selected === 'stay') {
      sequence.push({ step: 'route', label: '배후 차단 · 측면 후보 검사', hold: 540 });
    }
    if (selected === 'front' || selected === 'stay')
      sequence.push({ step: 'route', label: '양쪽 측면 차단 · 전방 후보 검사', hold: 540 });
    sequence.push(
      { step: 'emerge', label: result[selected], hold: 620 },
      { step: 'settled', label: result[selected] }
    );

    sequencePlayer.start(sequence, ({ step, label }) => {
      if (step === 'emerge' && !stationary) {
        const targetLabel = activeMap.querySelector('[data-blink-replay-target] b');
        if (targetLabel) targetLabel.textContent = '아코 · 재등장';
      }
      activeMap.dataset.blinkReplayStep = step;
      if (status.textContent !== label) status.textContent = label;
    });
  });
  const observer = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) sequencePlayer.stop();
  });
  observer.observe(slide);
  on(document, 'visibilitychange', () => {
    if (document.hidden) sequencePlayer.stop();
  });
  on(window, 'pagehide', (event) => {
    sequencePlayer.stop();
    if (!event.persisted) {
      listeners.abort();
      observer.disconnect();
    }
  });
})();
