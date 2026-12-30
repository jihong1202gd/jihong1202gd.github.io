import { createCombatEntry } from '/docs/ako/combat/mobile-entry.3c4476ea8a42b3f4.js';
import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';

import { prepareImage } from '/docs/ako/combat/reader-preparation.9e6bb10ea3a426bb.js';
const mobilePointer = matchMedia('(pointer: coarse)');

function addStyle() {
  if (document.querySelector('[data-blink-touch-style]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('/docs/ako/ako-blink-practice-touch.38bd3eb32be49f19.css', import.meta.url).href;
  link.dataset.blinkTouchStyle = '';
  document.head.append(link);
}

export function mountTouchPractice({
  life,
  root,
  field,
  command,
  onOpen,
  onClose,
  onInput,
  showView,
}) {
  if (
    !mobilePointer.matches ||
    typeof HTMLDialogElement === 'undefined' ||
    !HTMLDialogElement.prototype.showModal
  )
    return null;
  addStyle();

  const launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'blink-touch-launch';
  launch.textContent = /Android/i.test(navigator.userAgent) ? '전투 시작' : '모바일로 조작';
  field.append(launch);
  root.classList.add('blink-touch-reader');

  const dialog = document.createElement('dialog');
  dialog.className = 'blink-touch-dialog';
  dialog.setAttribute('aria-labelledby', 'blink-touch-title');
  dialog.innerHTML = [
    '<header class="blink-touch-header">',
      '<strong id="blink-touch-title">블러드 블링크</strong>',
      '<div class="blink-touch-header-actions">',
        '<button type="button" data-touch-view>탑뷰</button>',
        '<button type="button" data-touch-reset>초기화</button>',
        '<button type="button" data-touch-close autofocus>닫기</button>',
      '</div>',
    '</header>',
    '<section class="blink-touch-board" aria-label="전투 및 가상패드">',
      '<div class="blink-touch-hud">',
        '<div class="blink-touch-feedback" data-touch-feedback role="status"></div>',
        '<details class="blink-touch-options"><summary>연습 설정</summary></details>',
      '</div>',
      '<button type="button" class="blink-touch-stick" aria-label="이동 패드" data-touch-stick><span></span></button>',
      '<div class="blink-touch-party">',
        '<button type="button" data-touch-action="swap" aria-label="산화로 교대" disabled><img alt="" draggable="false"></button>',
      '</div>',
      '<div class="blink-touch-actions" role="group" aria-label="전투 조작">',
        '<button type="button" data-touch-action="jump" aria-label="점프"><img alt="" draggable="false"></button>',
        '<button type="button" data-touch-action="evade" aria-label="회피"><img alt="" draggable="false"><output>2</output></button>',
        '<button type="button" data-touch-action="attack" aria-label="후속 공격" disabled><img alt="" draggable="false"></button>',
      '</div>',
    '</section>',
  ].join('');
  root.append(dialog);
  const board = dialog.querySelector('.blink-touch-board');
  const stick = dialog.querySelector('[data-touch-stick]');
  const options = root.querySelector('.blink-practice-options');
  const settings = dialog.querySelector('.blink-touch-options');
  const viewButton = dialog.querySelector('[data-touch-view]');
  const closeButton = dialog.querySelector('[data-touch-close]');
  const feedback = dialog.querySelector('[data-touch-feedback]');
  const actions = new Map(
    [...dialog.querySelectorAll('[data-touch-action]')].map((button) => [
      button.dataset.touchAction,
      button,
    ])
  );
  const charges = actions.get('evade').querySelector('output');
  const icons = {
    attack: new URL('/docs/ako/assets/hud/control-attack.2a64da583d5a9af5.png', import.meta.url),
    jump: new URL('/docs/ako/assets/hud/control-jump.d90efc3433cf4ed3.png', import.meta.url),
    evade: new URL('/docs/ako/assets/hud/control-dodge.64dac20a8db68369.png', import.meta.url),
  };
  for (const [name, url] of Object.entries(icons))
    actions.get(name).querySelector('img').src = url.href;
  const allyPortrait = new URL('/common/media/sanhua.e90a6d43de883e97.webp', import.meta.url).href;
  const akoPortrait = new URL(assetPath('portrait.ako'), import.meta.url).href;
  const swapIcon = actions.get('swap').querySelector('img');
  swapIcon.src = allyPortrait;
  const fieldHome = document.createComment('practice field');
  const optionsHome = document.createComment('practice options');
  field.before(fieldHome);
  options.before(optionsHome);

  let pointer = null;
  let vector = { x: 0, z: 0 };
  let pending = null;
  let display = 'loading';

  function neutral() {
    if (pointer !== null && stick.hasPointerCapture(pointer)) stick.releasePointerCapture(pointer);
    pointer = null;
    pending = null;
    setDirection(0, 0);
  }

  function setDirection(x, y) {
    const distance = Math.hypot(x, y);
    const scale = distance > 1 ? 1 / distance : 1;
    const dx = x * scale,
      dy = y * scale;
    stick.style.setProperty('--stick-x', dx * 28 + 'px');
    stick.style.setProperty('--stick-y', dy * 28 + 'px');
    vector = distance < 0.22 ? { x: 0, z: 0 } : { x: -dx, z: -dy };
    if (vector.x || vector.z) pending = vector;
  }

  function samplePointer(event) {
    const rect = stick.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const axes = new DOMMatrixReadOnly(getComputedStyle(dialog).transform).inverse();
    setDirection(
      (x * axes.a + y * axes.c) / (stick.clientWidth * 0.35),
      (x * axes.b + y * axes.d) / (stick.clientHeight * 0.35)
    );
    onInput();
  }

  life.on(stick, 'pointerdown', (event) => {
    if (pointer !== null || event.button !== 0 || display === 'loading') return;
    event.preventDefault();
    pointer = event.pointerId;
    stick.setPointerCapture(pointer);
    samplePointer(event);
  });
  life.on(stick, 'pointermove', (event) => {
    if (event.pointerId === pointer) samplePointer(event);
  });
  function release(event) {
    if (event.pointerId !== pointer) return;
    pointer = null;
    setDirection(0, 0);
  }
  life.on(stick, 'pointerup', release);
  life.on(stick, 'pointercancel', (event) => {
    if (event.pointerId === pointer) neutral();
  });
  life.on(stick, 'lostpointercapture', release);

  for (const [action, button] of actions) {
    life.on(button, 'pointerdown', (event) => {
      if (event.button !== 0 || button.disabled) return;
      event.preventDefault();
      command(action);
    });
    life.on(button, 'click', (event) => {
      if (event.detail === 0 && !button.disabled) command(action);
    });
  }

  const combatEntry = createCombatEntry({
    id: 'blink',
    button: launch,
    zone: field,
    page: root.closest('.slide'),
    canStart: () => !dialog.open && !life.disposed,
    onStart(event) {
      event.stopPropagation();
      board.prepend(field);
      settings.append(options);
      dialog.showModal();
      onOpen();
    },
  });
  life.add(combatEntry.dispose);
  function restorePaper() {
    if (field.parentElement !== board) return;
    neutral();
    fieldHome.after(field);
    optionsHome.after(options);
    settings.open = false;
    combatEntry.leave();
    onClose();
    launch.focus({ preventScroll: true });
  }
  life.on(closeButton, 'click', () => {
    dialog.close();
    restorePaper();
  });
  life.on(dialog, 'close', restorePaper);
  life.on(dialog.querySelector('[data-touch-reset]'), 'click', () => {
    neutral();
    command('reset');
  });
  life.on(viewButton, 'click', () => showView(display === 'top' ? '3d' : 'top'));

  return {
    async prepare(current) {
      await Promise.all(
        [...actions.values()].map((item) => prepareImage(item.querySelector('img')))
      );
      if (!current()) return;
      const other = new Image();
      other.src = swapIcon.src === allyPortrait ? akoPortrait : allyPortrait;
      await other.decode();
    },
    setReady(ready, notice) {
      launch.disabled = !ready;
      viewButton.disabled =
        stick.disabled =
        dialog.querySelector('[data-touch-reset]').disabled =
          !ready;
      if (ready) return;
      display = 'loading';
      feedback.textContent = notice;
      for (const button of actions.values()) button.disabled = true;
      neutral();
    },
    isOpen: () => dialog.open,
    clearInput: neutral,
    takeDirection() {
      const next = vector.x || vector.z ? vector : pending;
      pending = null;
      return next ?? { x: 0, z: 0 };
    },
    paint({ now, kind, canView3d, result }) {
      display = kind;
      const nextView = kind === 'top' ? '3D' : '탑뷰';
      if (viewButton.textContent !== nextView) viewButton.textContent = nextView;
      viewButton.disabled = kind === 'top' && !canView3d;
      for (const [key, button] of actions) {
        button.disabled =
          kind === 'loading' ||
          (key === 'attack' && !now.canFollow) ||
          (key === 'swap' && !now.canSwap);
      }
      const portrait = now.allyActive ? akoPortrait : allyPortrait;
      if (swapIcon.src !== portrait) {
        swapIcon.src = portrait;
        actions.get('swap').setAttribute('aria-label', now.allyActive ? '아코' : '산화로 교대');
      }
      const count = String(now.dodgeStacks);
      if (charges.textContent !== count) charges.textContent = count;
      const notice = kind === 'loading' ? '3D 준비 중' : result;
      if (feedback.textContent !== notice) feedback.textContent = notice;
    },
  };
}
