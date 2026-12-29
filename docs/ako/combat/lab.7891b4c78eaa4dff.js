import { layoutHelp } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { openSurface, supported } from '/docs/ako/combat/arena-surface.a2687be659a5ce48.js';
import {
  ControllerLife,
  preparation,
  loadingText,
} from '/docs/ako/combat/reader-preparation.b70408d3360d7795.js';
import { CombatHost } from '/docs/ako/combat/combat-host.038e944bd32a9e03.js';
import { createHud } from '/docs/ako/combat/hud.162ff2d7f495f212.js';
import { connect } from '/docs/ako/combat/controls.b0e5db31de3ec7fe.js';

const sheet = document.getElementById('slide-combat-practice');
const slot = sheet.querySelector('.lab-slot'),
  opts = sheet.querySelector('.lab-opts');
const game = document.createElement('div'),
  dialog = document.createElement('dialog');
game.className = 'lab-game';
game.tabIndex = -1;
slot.append(game);
dialog.id = 'lab-dialog';
dialog.setAttribute('aria-label', '아코 자유 전투');
document.body.append(dialog);
const life = new ControllerLife(),
  hud = createHud(game),
  launch = game.querySelector('.lab-launch');
let startup,
  channel,
  arena,
  host,
  data,
  raf,
  isNear = false;
const settings = { stance: 'melee', enemy: 'auto', targets: 'one', resources: 'basic' };
function options() {
  const enemies = [{ id: 'A', x: 0, z: settings.resources === 'cycle' ? 5 : 2.6, h: 1.9 }];
  if (settings.targets === 'many')
    enemies.push(
      { id: 'B', x: 2.4, z: 4.3, h: 1.9 },
      { id: 'C', x: -2.9, z: 5.5, h: 1.85 },
      { id: 'D', x: 0.8, z: 7.3, r: 1.15, h: 3.45 }
    );
  return {
    stance: settings.stance,
    enemies,
    ...(settings.targets === 'blink' ? { drill: 'blink' } : {}),
    auto: settings.enemy === 'auto',
    ...{
      full: { resources: { energy: 100, concerto: 100, drops: 4 } },
      cycle: { preset: 'cycle' },
    }[settings.resources],
  };
}
const coarse = matchMedia('(pointer:coarse)');
const keys = [...sheet.querySelectorAll('.lab-keys b')];
const pcKeys = keys.map((node) => node.textContent);
const padKeys = [
  '왼쪽 스틱 · 빈 곳 밀기',
  '공격 탭 · 길게 누르기',
  '회피 · 점프 버튼',
  '스킬 · 해방 버튼',
  '오른쪽 초상화 선택',
];
function hint() {
  const { resources, enemy, targets, stance } = settings;
  const input = coarse.matches ? padKeys : pcKeys;
  keys.forEach((node, i) => (node.textContent = input[i]));
  const info =
    targets === 'blink' && enemy === 'auto'
      ? layoutHelp
      : resources === 'cycle'
        ? '산화로 시작합니다. 아코로 교대해 변주 스킬을 사용하세요. 산화와 벨리나는 이동과 교대만 가능합니다.'
        : resources === 'full'
          ? '공명 해방으로 강화 일반 공격을 시작하거나 다른 캐릭터로 교대해 반주 스킬을 확인하세요.'
          : targets === 'many'
            ? '적의 위치를 보고 ' +
              (stance === 'melee'
                ? '검을 넓게 휘둘러 여럿을 베거나'
                : '거리를 벌려 혈액구를 던지거나') +
              ' 빔으로 여러 적을 한 번에 맞혀 보세요.'
            : enemy === 'auto'
              ? '적의 공격에 맞춰 회피하면 블러드 블링크로 반격합니다. 일반 공격을 눌러 3타부터 이어 보세요.'
              : (stance === 'melee' ? '검으로 접근해' : '멀리서 혈액구를 쏴') +
                ' 일반 공격을 다섯 번 이어 보세요. 마지막 공격이 적중하면 핏방울을 얻습니다.';
  sheet.querySelector('.lab-hint').textContent = info;
}
life.on(coarse, 'change', hint);
for (const [name, label, choices] of [
  ['stance', '시작 태세', { melee: '근거리', ranged: '원거리' }],
  ['enemy', '적 행동', { still: '정지', auto: '자동 공격' }],
  ['targets', '대상', { one: '단일', many: '다중', blink: '블링크' }],
  ['resources', '자원', { basic: '기본', full: '충전', cycle: '출전' }],
]) {
  const row = document.createElement('div');
  row.className = 'lab-setting';
  row.innerHTML = '<span>' + label + '</span><div role="group" aria-label="' + label + '"></div>';
  opts.append(row);
  for (const [value, text] of Object.entries(choices)) {
    const b = document.createElement('button');
    b.textContent = text;
    b.value = value;
    b.setAttribute('aria-pressed', value === settings[name]);
    row.lastChild.append(b);
    life.on(b, 'click', () => {
      if (dialog.open || settings[name] === value) return;
      settings[name] = value;
      hint();
      for (const btn of row.lastChild.children) btn.setAttribute('aria-pressed', btn === b);
      if (arena) void preview().catch(fail);
    });
  }
}
hint();
function clean() {
  cancelAnimationFrame(raf);
  hud.clear();
  arena?.clear();
}
async function preview() {
  clean();
  host?.dispose();
  const h = (host = new CombatHost(data, {
    options: options(),
    prepare: async () => ({ create: () => arena.lease }),
    feedback: hud.feedback,
    observe: (s) => {
      hud.observe(s);
      arena.observe(s);
      if (s.events.some((e) => e.type === 'blink-success'))
        h.input('look', s.actor.yaw - s.view.yaw, 0, performance.now());
    },
    present: (s, v) => {
      arena.render(s);
      hud.render(s, v.party);
    },
  }));
  if ((await h.enter()) && h === host) {
    h.advance(performance.now());
    h.suspend();
    await arena.committed?.();
  }
}
function fail(e) {
  console.error(e);
  gate.invalidate();
}
function animate(now) {
  if (!dialog.open || !host?.active) return;
  try {
    host.advance(performance.now());
    raf = requestAnimationFrame(animate);
  } catch (e) {
    fail(e);
  }
}
const close = connect(life, game, dialog, {
  send: (...args) => host?.input(...args),
  start: () => {
    arena.resize();
    host
      .enter()
      .then(() => {
        raf = requestAnimationFrame(animate);
      })
      .catch(fail);
  },
  stop: () => {
    cancelAnimationFrame(raf);
    host?.suspend();
    hud.clear();
  },
  reset: () => {
    hud.clear();
    arena.clear();
    host.reset();
  },
});
// A closed native dialog is already the arena's secondary home. Warm the
// real canvas there while off screen. The document slot stays a still image
// until the reader approaches it. Never mount a second renderer or HUD.
dialog.append(game);
function revealSlot() {
  if (!dialog.open && game.parentNode !== slot) slot.append(game);
}
const setPhase = (name) => {
  game.dataset.phase = name;
  if (launch.disabled)
    launch.textContent =
      {
        catalog: '전투 정보 준비 중',
        assets: '모델 불러오는 중',
        scene: '동작 연결 중',
        programs: '전투 화면 준비 중',
        preview: '첫 화면 표시 중',
      }[name] ?? '준비 중';
};
function begin() {
  if (startup) return;
  const job = (startup = {});
  const current = () => startup === job && game.isConnected && !document.hidden;
  setPhase('catalog');
  job.ready = (async () => {
    const catalog =
      data ??
      (await fetch(new URL('/docs/ako/combat/catalog.75cd7d1881a2b7b1.json', import.meta.url)).then(
        (r) => {
          if (!r.ok) throw Error('Catalog ' + r.status);
          return r.json();
        }
      ));
    if (!current()) return;
    data = catalog;
    setPhase('assets');
    channel = openSurface(game.querySelector('canvas'), data, current, fail, setPhase);
    const a = await channel.ready;
    if (!current() || !a) return;
    arena = a;
    setPhase('preview');
    await preview();
  })();
  // Recovery is handled once by the existing reader gate when this page settles.
  job.ready.catch(() => {});
}
const gate = preparation(life, game, {
  async prepare(current) {
    if (!current()) return;
    begin();
    await startup.ready;
    if (current() && !arena) throw Error('Combat renderer did not start');
  },
  retire() {
    startup = null;
    game.dataset.phase = 'away';
    close();
    clean();
    host?.dispose();
    host = null;
    channel?.dispose();
    channel = arena = null;
    const canvas = game.querySelector('canvas'),
      next = document.createElement('canvas');
    next.setAttribute('aria-label', '자유 전투');
    canvas.replaceWith(next);
  },
  display(state, error) {
    if (error) console.warn('전투 준비 재개', error);
    launch.disabled = state !== 'ready';
    launch.textContent = launch.disabled
      ? loadingText[state]
      : (launch.dataset.combatLabel ?? '전투 시작');
  },
});
// Use the existing prioritised byte store. Speculative construction is only
// allowed off-thread, never before the initial page has a chance to paint.
const early =
  supported() &&
  !navigator.connection?.saveData &&
  (navigator.deviceMemory ?? 8) >= 4 &&
  (navigator.hardwareConcurrency ?? 4) >= 4;
let hasWarmed = false,
  hasDeparted = false,
  release,
  check;
function visible() {
  if (document.hidden) {
    clearTimeout(release);
    hasWarmed = false;
    gate.pause();
    return;
  }
  if (isNear || dialog.open || hasWarmed) {
    clearTimeout(release);
    gate.resume();
  } else if (startup) {
    clearTimeout(release);
    release = setTimeout(() => {
      if (!isNear && !dialog.open && !hasWarmed) gate.pause();
    }, 15000);
  }
}
function reconcile() {
  if (!sheet.isConnected || document.hidden) return;
  const box = sheet.getBoundingClientRect();
  if (!box.width || !box.height) {
    if (isNear) {
      isNear = false;
      hasDeparted = true;
      hasWarmed = false;
      visible();
    }
    return;
  }
  const side = document.documentElement.classList.contains('paper-sideways');
  const extent = side ? window.paperView.width : window.paperView.height;
  const first = side ? box.left : box.top,
    last = side ? box.right : box.bottom;
  const distance = Math.max(0, -last, first - extent) / Math.max(extent, last - first);
  const next = distance <= 1.1;
  if (next) revealSlot();
  if (next !== isNear) {
    if (isNear) {
      hasDeparted = true;
      hasWarmed = false;
    }
    isNear = next;
  }
  if (early && !hasDeparted && distance <= 6) hasWarmed = true;
  if (early && hasDeparted && distance <= 3) hasWarmed = true;
  if (hasDeparted && distance > 4) hasWarmed = false;
  visible();
}
function schedule() {
  clearTimeout(check);
  if (!early || document.hidden || hasDeparted) return;
  check = setTimeout(() => {
    if (document.hidden || life.disposed || hasDeparted) return;
    const warm = () => {
      if (document.hidden || life.disposed || hasDeparted || !sheet.isConnected) return;
      // Opening the document at its front or jumping to either prototype
      // must not wait on a synchronous scroll listener or on viewport entry.
      hasWarmed = true;
      visible();
    };
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 1500 });
    else setTimeout(warm, 0);
  }, 60);
}
life.observe(new IntersectionObserver(reconcile, { rootMargin: '110%' }), sheet);
for (const key of ['load', 'pageshow', 'hashchange', 'resize', 'scrollend'])
  life.on(window, key, reconcile);
reconcile();
schedule();
life.add(() => {
  clearTimeout(release);
  clearTimeout(check);
});
life.observe(
  new ResizeObserver(() => {
    if (arena && game.clientWidth) arena.resize();
  }),
  game
);
life.on(document, 'visibilitychange', () => {
  if (document.hidden) visible();
  else {
    reconcile();
    schedule();
  }
});
life.on(
  game,
  'webglcontextlost',
  (e) => {
    if (e.target === game.querySelector('canvas') && gate.ready) {
      e.preventDefault();
      gate.invalidate();
    }
  },
  true
);
life.on(dialog, 'close', visible);
life.add(() => gate.pause());
