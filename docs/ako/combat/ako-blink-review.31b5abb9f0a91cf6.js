import { AttemptStore, ReplaySession } from '/docs/ako/ako-blink-session.331f90b99e1e811b.js';
import { showBlinkContext } from '/docs/ako/ako-blink-context.b3608503a0ebd545.js';
const style = document.createElement('link');
style.rel = 'stylesheet';
style.href = new URL('/docs/ako/ako-blink-context.2234819ea9802716.css', import.meta.url).href;
document.head.append(style);

const titles = {
  12: '입력·취소',
  13: '재출현 위치',
  14: '반격 대기',
  15: '성공·후속',
  16: '만료·복귀',
};
const anchor = (page) => '#slide-' + (page - 1);
const folio = (page) => document.querySelector(anchor(page)).dataset.folio;
const branchName = (r) => (r.branch ? 'B' : 'A');
function resultName(r) {
  const branch = branchName(r) + ' · ';
  if (r.kind === 'success')
    return (
      branch +
      (r.swapped
        ? '교대 후 반격'
        : r.followKind === 'melee'
          ? '근거리 후속'
          : r.followKind === 'ranged'
            ? '원거리 후속'
            : '자동 반격')
    );
  if (r.kind === 'expiry') return branch + (r.cancelled ? '만료 연기 취소' : '대기 만료');
  if (r.kind === 'waiting') return branch + (r.swapped ? '교대 후 대기' : '반격 대기');
  return {
    cancel: '방향 입력 · 취소',
    refresh: '중립 회피 · 갱신',
    dodge: r.airborne ? '공중 회피' : '일반 회피',
    contact: '피격',
  }[r.kind];
}

export function attemptLog() {
  const store = new AttemptStore();
  return {
    observe: (now) => store.observe(now),
    latest: () => store.latest(),
    clear: () => store.clear(),
  };
}

// The reader receives a disposable command, never a reference to the saved frames.
function connect(page, record, log) {
  if (page <= 13) return showBlinkContext(page, record);
  const detail = log.command(page, record);
  if (detail) document.dispatchEvent(new CustomEvent('ako:practice-spec', { detail }));
}

function specPage(r, scenario) {
  if (!r) return scenario === 'near' ? 12 : 13;
  return { success: 15, expiry: 16, waiting: 14 }[r.kind] ?? 12;
}
function related(r) {
  if (!r || ['dodge', 'contact'].includes(r.kind)) return [12];
  return [
    12,
    ...(r.returnPath ? [13] : []),
    14,
    ...(r.kind === 'success' ? [15] : r.kind === 'expiry' ? [16] : []),
  ];
}
export function mountReview(root, { replay, log, life }) {
  function makeLink(page, text, record) {
    const a = document.createElement('a');
    a.href = anchor(page);
    a.textContent = text;
    a.addEventListener('click', () => connect(page, record, log));
    return a;
  }
  const next = root.querySelector('[data-practice-next]');
  const line = document.createElement('div');
  line.className = 'practice-path';
  next.before(line);
  line.append(next);
  const second = document.createElement('a');
  second.href = anchor(13);
  second.textContent = '위치 ' + folio(13) + '쪽';
  second.hidden = true;
  const watch = document.createElement('button');
  watch.type = 'button';
  watch.textContent = '▶ 내 조작';
  watch.setAttribute('aria-haspopup', 'dialog');
  watch.hidden = true;
  line.append(second, watch);
  let linked = null;
  const menus = new Map();
  // The in-page branch arrows must resolve to the same take as the review header.
  life.on(document, 'click', (event) => {
    if (!linked) return;
    const path = event.target.closest(
      '#slide-11 .blink-flow-branches a,#slide-11 .blink-wait-summary a'
    );
    const arrow = event.target.closest('.ako-live-sheet .branch-navigation [data-destination]');
    if (!path && !arrow) return;
    const target = path ? Number(path.hash.slice(7)) + 1 : Number(arrow.dataset.destination);
    if (!menus.has(target)) return;
    if (arrow) {
      const mode = arrow.closest('.sheet')?.dataset.mode;
      if (mode?.includes('branch') && !mode.endsWith(branchName(linked))) return;
    }
    connect(target, linked, log);
  });
  function showPages(r) {
    if (!r) return;
    for (const page of related(r)) {
      const slide = document.querySelector(anchor(page));
      const header = slide.querySelector('.p3r3-dochead,.ako-live-sheet .doc-header');
      const menu = document.createElement('nav');
      menu.className = 'practice-history';
      menu.setAttribute('aria-label', '내 조작과 관련 명세');
      const back = document.createElement('a');
      back.href = '#slide-blink-practice';
      back.textContent = '↩ 직접 조작';
      menu.append(back);
      for (const id of related(r)) {
        if (page !== id) menu.append(makeLink(id, titles[id] + ' ' + folio(id) + '쪽', r));
      }
      const play = document.createElement('button');
      play.type = 'button';
      play.textContent = '▶ 내 조작 · ' + resultName(r);
      play.setAttribute('aria-haspopup', 'dialog');
      play.addEventListener('click', () => replay(r, true));
      menu.append(play);
      header.insertBefore(menu, header.lastElementChild);
      menus.set(page, menu);
    }
  }
  function clearPages() {
    for (const menu of menus.values()) menu.remove();
    menus.clear();
    showBlinkContext(12, null);
    showBlinkContext(13, null);
    linked = null;
  }
  function jump(page) {
    clearPages();
    const current = log.latest();
    if (current) {
      linked = current;
      showPages(linked);
    }
    connect(page, linked ?? (page === 13 ? { scenario: root.dataset.scenario } : null), log);
  }
  life.on(next, 'click', () => jump(Number(next.dataset.page)));
  life.on(second, 'click', () => jump(13));
  life.on(watch, 'click', () => {
    const r = log.latest();
    if (r) replay(r);
  });
  const actions = root.querySelector('.blink-touch-header-actions');
  let mobile;
  if (actions) {
    mobile = document.createElement('button');
    mobile.type = 'button';
    actions.prepend(mobile);
    life.on(mobile, 'click', () => {
      actions.querySelector('[data-touch-close]').click();
      next.click();
    });
  }
  function sync(now) {
    const r = log.summary(),
      page = specPage(r, now.scenario);
    const title = titles[page] + ' ' + folio(page) + '쪽';
    if (next.dataset.page !== String(page)) {
      next.dataset.page = page;
      next.href = anchor(page);
      next.textContent = title + ' →';
      if (mobile) mobile.textContent = title;
    }
    second.hidden = !r?.returnPath;
    watch.hidden = !r?.count;
    if (r) {
      const key = resultName(r);
      if (key !== line.dataset.result) {
        line.dataset.result = key;
        watch.title = key + ' 다시 보기';
        watch.setAttribute('aria-label', '내 조작 다시 보기 · ' + key);
      }
    } else delete line.dataset.result;
  }
  life.add(clearPages);
  return {
    sync,
    clear() {
      clearPages();
      document.dispatchEvent(new Event('ako:practice-clear'));
    },
  };
}

export function replayDialog({ paint, block, release, can3d, initial3d, life }) {
  const box = document.createElement('dialog');
  box.className = 'part3-player practice-film';
  box.setAttribute('aria-label', '내 조작 다시 보기');
  box.innerHTML = `<header><strong></strong><span></span><button type="button" data-view></button><button type="button" data-end>닫기</button></header>
    <div class="practice-film-scene"><canvas></canvas></div>
    <div class="part3-controls"><button type="button" data-play>▶ 재생</button>
    <input type="range" min="0" step="1" value="0" aria-label="내 조작 프레임 탐색"><output></output></div>`;
  document.body.append(box);
  const surface = box.querySelector('.practice-film-scene'),
    toggle = box.querySelector('[data-play]');
  const change = box.querySelector('[data-view]'),
    scrub = box.querySelector('input'),
    counter = box.querySelector('output');
  const session = new ReplaySession();
  let request = 0,
    isThreeDimensional = false,
    previousFocus;
  const canvas = surface.querySelector('canvas');
  function show(state) {
    if (!box.open || !state || toggle.disabled) return;
    scrub.value = session.index;
    counter.value = session.index + ' / ' + session.last + 'f';
    box.dataset.attemptId = String(session.attemptId);
    box.dataset.tick = state.tick;
    box.dataset.action = state.action;
    box.dataset.frame = state.actionFrame;
    box.dataset.arrival = state.returnPath ?? '';
    box.dataset.follow = state.followKind ?? '';
    box.dataset.branch = state.branch;
    box.dataset.swapped = state.allyActive;
    box.querySelector('header span').textContent = paint(canvas, state, isThreeDimensional);
    change.textContent = isThreeDimensional ? '탑뷰' : '3D';
    change.disabled = !can3d();
  }
  function refresh() {
    show(session.seek(session.index));
  }
  function setReady(ready, notice) {
    if (!box.open) return;
    change.disabled = scrub.disabled = toggle.disabled = !ready;
    canvas.hidden = !ready;
    if (ready) {
      isThreeDimensional = initial3d() && can3d();
      refresh();
    } else {
      run(false);
      box.querySelector('header span').textContent = notice;
    }
  }
  function step(time) {
    if (!session.playing) return;
    show(session.advance(time));
    if (session.playing) request = requestAnimationFrame(step);
    else run(false);
  }
  function run(on) {
    cancelAnimationFrame(request);
    request = 0;
    toggle.textContent = on ? 'Ⅱ 정지' : '▶ 재생';
    if (on) {
      const restart = session.index === session.last;
      session.play(performance.now());
      if (restart) refresh();
      request = requestAnimationFrame(step);
    } else session.pause();
  }
  life.on(change, 'click', () => {
    isThreeDimensional = !isThreeDimensional;
    refresh();
  });
  life.on(toggle, 'click', () => run(!session.playing));
  life.on(scrub, 'input', () => {
    run(false);
    show(session.seek(Number(scrub.value)));
  });
  life.on(box.querySelector('[data-end]'), 'click', () => box.close());
  life.on(box, 'close', () => {
    if (box.open) return;
    run(false);
    session.dispose();
    release();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  });
  life.on(document, 'visibilitychange', () => {
    if (document.hidden && box.open) run(false);
  });
  life.observe(
    new ResizeObserver(() => {
      if (box.open) refresh();
    }),
    surface
  );
  life.add(() => {
    cancelAnimationFrame(request);
    session.dispose();
    box.remove();
  });
  return {
    get open() {
      return box.open;
    },
    setReady,
    close() {
      if (box.open) {
        run(false);
        box.close();
      }
    },
    launch(r, ready = true) {
      if (!r.frames.length || box.open) return;
      previousFocus = document.activeElement;
      block();
      session.load(r);
      isThreeDimensional = initial3d() && can3d();
      box.querySelector('strong').textContent = '내 조작 · ' + resultName(r);
      scrub.max = session.last;
      box.showModal();
      setReady(ready, '준비 중');
      if (ready) run(true);
    },
  };
}
