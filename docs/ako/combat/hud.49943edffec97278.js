import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
const title = { ako: '아코', sanhua: '산화', verina: '벨리나' };
const moves = {
  intro: '변주 스킬',
  outro: '반주 스킬',
  skill: '공명 스킬',
  liberation: '공명 해방',
  heavy: '강공격',
  blink: '블러드 블링크',
  'blink.success': '회피 성공',
  'blink.expiry': '회피 종료',
  counter: '회피 반격',
};
function move(id) {
  if (!id) return '대기';
  if (moves[id]) return moves[id];
  const [kind, step] = id.split('.');
  return moves[kind] ?? (kind === 'enhanced' ? '강화 ' : '') + '일반 공격 ' + step + '타';
}
const put = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const toggle = (el, attr, b) => {
  if (el.dataset[attr] !== String(b)) el.dataset[attr] = b;
};
const portraits = {
  ako: new URL(assetPath('portrait.ako'), import.meta.url),
  sanhua: new URL('/common/media/sanhua.e90a6d43de883e97.webp', import.meta.url),
  verina: new URL('/common/media/verina.ef15539b5d9721ba.webp', import.meta.url),
};
export function createHud(game) {
  const q = (s) => game.querySelector(s);
  game.innerHTML = `<canvas aria-label="자유 전투"></canvas>
  <button type="button" class="lab-launch" disabled>준비 중</button>
  <div class="lab-readout"><b></b><span></span><small></small></div>
  <div class="lab-top"><button data-reset>초기화 · T</button><button data-close>나가기 · Esc</button></div>
  <div class="lab-party"><button class="lab-face"><img alt=""><em></em></button><button class="lab-face"><img alt=""><em></em></button></div>
  <button aria-label="이동" class="lab-stick" data-key="stick"></button><div class="lab-pad"></div>
  <div class="lab-vitals"><div aria-label="핏방울" class="lab-drops"><i></i><i></i><i></i><i></i></div><div class="lab-meters"><span></span><span></span><span></span></div></div>
  <div class="lab-notice" hidden>적 공격 예고</div><div class="lab-event" hidden></div>`;
  const controls = {};
  for (const [key, icon, label, hotkey] of [
    ['attack', 'attack', '일반 공격', '클릭'],
    ['jump', 'jump', '점프', 'Space'],
    ['evade', 'dodge', '회피', 'Shift'],
    ['skill', 'skill', '공명 스킬', 'E'],
    ['liberation', 'liberation', '공명 해방', 'R'],
  ]) {
    const btn = document.createElement('button');
    btn.className = 'lab-action';
    btn.dataset.key = key;
    btn.setAttribute('aria-label', label);
    const image = document.getElementById('ako-action-body').content
      .querySelector('.hud-' + icon + ' :is(img,svg)')
      .cloneNode(true);
    image.removeAttribute('class');
    image.removeAttribute('id');
    btn.append(image);
    btn.insertAdjacentHTML('beforeend', '<em>' + hotkey + '</em><output></output>');
    q('.lab-pad').append(btn);
    controls[key] = btn;
  }
  const faces = [...game.querySelectorAll('.lab-face')],
    drops = [...game.querySelectorAll('.lab-drops i')];
  const [energy, gauge, evade] = game.querySelectorAll('.lab-meters span');
  const [owner, action, extra] = q('.lab-readout').children,
    notice = q('.lab-notice'),
    message = q('.lab-event');
  let until = 0;
  const timers = new Map();
  function feedback(e) {
    const button = q('[data-key="' + e.control + '"]');
    if (!button) return;
    button.dataset.down = true;
    clearTimeout(timers.get(button));
    timers.set(
      button,
      setTimeout(() => {
        button.dataset.down = false;
        timers.delete(button);
      }, 125)
    );
  }
  function observe(s) {
    for (const e of s.events) {
      const info =
        e.type === 'strike'
          ? move(e.id) + ' 적중 · ' + e.target
          : {
              hit: '피격',
              'evade-contact': '회피 성공',
              'blink-success': '회피 성공',
              owner: '교대',
              recharge: '회피 1회 회복',
            }[e.type];
      if (info) {
        put(message, info);
        until = s.tick + 30;
      }
    }
  }
  function render(s, party) {
    const { resources: r, motion, outgoing, stance } = s.combat,
      ako = s.owner === 'ako';
    const label = ako
      ? r.enhanced
        ? '강화'
        : stance === 'melee'
          ? '근거리'
          : '원거리'
      : title[s.owner];
    put(owner, label);
    put(
      action,
      s.airStrike
        ? '점프 공격 · 1타'
        : motion
          ? move(motion.id)
          : s.evadeFX
            ? s.evadeWindow === 'ready'
              ? '회피 반격 가능'
              : s.evadeWindow === 'queued'
                ? '반격 예약됨'
                : '회피 성공'
            : s.dash
              ? s.jumpAt != null
                ? '공중 회피'
                : '대시'
              : s.travel?.contact != null
                ? '회피 복귀'
                : s.travel?.walk
                  ? '이동'
                  : s.travel?.at != null && s.jumpAt == null
                    ? '대시 정지'
                    : s.jumpAt != null
                      ? '점프'
                      : ako
                        ? '대기'
                        : game.classList.contains('touch')
                          ? '아코 초상화로 교대'
                          : '아코로 교대 · 1'
    );
    const follow = motion?.id === 'blink.success' && motion.frame >= 18 && motion.frame < 39;
    put(
      extra,
      ako && !motion && s.evadeWindow === 'closed'
        ? ''
        : ako && !motion && s.evadeWindow === 'queued'
          ? '30F에 반격'
          : ako && !motion && (s.evadeFX || s.jumpAt != null)
            ? (game.classList.contains('touch') ? '공격 → ' : '클릭 → ') +
              (s.evadeWindow === 'buffer' ? '반격 예약' : s.evadeFX ? '회피 반격' : '점프 공격')
            : follow
              ? game.classList.contains('touch')
                ? '공격 터치 → 3타'
                : '클릭 → 3타'
              : outgoing
                ? '아코 · ' + move(outgoing.id)
                : r.enhanced
                  ? (r.remaining / 60).toFixed(1) + '초'
                  : ''
    );
    put(energy, '공명 ' + r.energy);
    put(gauge, '협주 ' + party.concerto);
    put(evade, '회피 ' + s.charges + '/2');
    drops.forEach((b, i) => b.classList.toggle('on', i < r.drops));
    party.portraits.forEach(({ id, control }, i) => {
      const btn = faces[i];
      if (btn.dataset.key === control) return;
      btn.dataset.key = control;
      btn.setAttribute('aria-label', title[id] + ' 교대');
      btn.firstChild.src = portraits[id];
      put(btn.lastChild, control.slice(-1));
    });
    for (const key of ['skill', 'liberation', 'attack', 'evade']) {
      const b = controls[key],
        wait = r.cooldowns[key] ?? 0;
      const dim =
        key === 'evade'
          ? s.charges === 0
          : !ako || wait > 0 || (key === 'liberation' && r.energy < 100);
      toggle(b, 'dim', dim);
      toggle(b, 'hot', !dim && (key === 'liberation' || (key === 'attack' && follow)));
      put(b.lastChild, wait ? (wait / 60).toFixed(1) : '');
    }
    notice.hidden = !s.telegraphs.some((t) => t.release != null);
    message.hidden = s.tick >= until;
    toggle(game, 'hit', s.flashUntil > s.combatTick);
  }
  return {
    observe,
    render,
    feedback,
    clear() {
      until = 0;
      for (const [b, t] of timers) {
        clearTimeout(t);
        b.dataset.down = false;
      }
      timers.clear();
    },
  };
}
