import { createCombatEntry } from '/docs/ako/combat/mobile-entry.3c4476ea8a42b3f4.js';
import { combatLook } from '/docs/ako/combat/mouse-look.7147a40cbcb13462.js';
import { $, statusText, fatal } from '/docs/ako/solo/ui.429b6f0605e62cbe.js';
import { createCombat } from '/docs/ako/combat/index.f76c2d68f0905e43.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { openSurface } from '/docs/ako/combat/arena-surface.bb99288f630ce0b8.js';
import { clamp } from '/docs/ako/geometry.eb39cfdfd1283f05.js';
import { Gait, filmOf, waitingPose } from '/docs/ako/solo/cues.816c9b4d6ade4e9e.js';
let canvas = $('world'),
  cut = $('cut');
const body = document.body,
  field = $('field'),
  data = await (await fetch(new URL('/docs/ako/combat/catalog.75cd7d1881a2b7b1.json', import.meta.url))).json();
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const title = { ako: '아코', sanhua: '산화', verina: '벨리나' };
const inputTime = (e) => {
  const now = performance.now(),
    stamp = e?.timeStamp;
  return stamp > 0 && stamp <= now + 1 && now - stamp < 2000 ? stamp : now;
};
const buttons = Object.fromEntries(
  [...document.querySelectorAll('#pad button')].map((b) => [b.dataset.key, b])
);
const put = (el, t) => {
  t = String(t);
  if (el.textContent !== t) el.textContent = t;
};
const flag = (el, k, v) => {
  if (el.dataset[k] !== String(v)) el.dataset[k] = String(v);
};
const show = (el, v) => {
  if (el.hidden === !!v) el.hidden = !v;
};
const text = (id, s) => put($(id), s);
const state = (k, v) => flag(body, k, v);
const typed = matchMedia('(pointer:coarse)');
const settings = { stance: 'melee', enemy: 'auto', targets: 'one', resources: 'full' };
const options = [
  ['stance', '시작 태세', { melee: '근거리', ranged: '원거리' }],
  ['enemy', '적 행동', { still: '정지', auto: '자동 공격' }],
  ['targets', '표적 배치', { one: '단일', many: '다중', blink: '블링크' }],
  ['resources', '시작 자원', { basic: '기본', full: '충전', cycle: '출전' }],
];
let mode = 'home',
  arena,
  game,
  latest,
  playFrame = 0,
  menuFrame = 0,
  isReady = false;
let nHits = 0,
  nHurt = 0,
  toastUntil = 0,
  press = new Map(),
  contacts = new Map();
const gait = new Gait();
let waiting = null,
  isMenu = false,
  lastFrame = 0,
  menuTick = 0;
function updateDetails(option) {
  const mobile = body.classList.contains('touch'),
    { resources, stance, enemy, targets } = settings;
  let msg =
    resources === 'cycle'
      ? '산화로 시작합니다. 적과 12m 이내에서 아코로 교대하면 변주 스킬이 발동합니다.'
      : resources === 'full'
        ? '공명과 협주가 가득 찼습니다. ' +
          (mobile ? '공명 해방을 누르고' : 'R로 해방하고') +
          ' 강화 일반 공격을 이어 보세요.'
        : '핏방울 1개로 시작합니다. 일반 공격 5타를 적중시켜 핏방울을 모으세요.';
  if (option === 'enemy')
    msg =
      enemy === 'auto'
        ? '‘지금 회피’가 뜨면 방향키를 놓고 회피하세요. 이동한 거리에 따라 재출현 위치가 달라집니다.'
        : '표적이 공격하지 않습니다. 5연타와 태세 전환을 자유롭게 연습하세요.';
  if (option === 'targets')
    msg =
      targets === 'blink'
        ? layoutHelp
        : targets === 'many'
          ? '크기와 거리가 다른 표적 4개를 배치합니다. 공명 스킬로 여러 표적을 맞혀 보세요.'
          : '표적 하나를 상대하며 공격 거리와 반격 타이밍을 연습합니다.';
  if (option === 'stance')
    msg =
      (stance === 'melee'
        ? '검으로 가까운 적을 공격합니다.'
        : '혈액구를 던져 멀리 있는 적을 공격합니다.') + ' 공격을 길게 누르면 태세가 바뀝니다.';
  text('context', msg);
}
const lookPC = combatLook(
  field,
  () => mode === 'play' && !body.classList.contains('touch'),
  pause,
  (el, event, fn) => el.addEventListener(event, fn)
);
let hasManualDevice = false;
function touchMode(on) {
  if (on) lookPC.release();
  const name = on ? 'mobile' : 'pc';
  body.classList.toggle('touch', on);
  state('device', name);
  for (const el of document.querySelectorAll('[data-device][aria-pressed]'))
    el.setAttribute('aria-pressed', String(el.dataset.device === name));
  field.setAttribute(
    'aria-label',
    on
      ? '자유 전투. 왼쪽 스틱으로 움직이고 오른쪽 버튼으로 공격합니다.'
      : '자유 전투. 좌클릭으로 공격하고 길게 눌러 태세를 전환합니다.'
  );
  updateDetails();
  if (latest && mode === 'pause') hud(latest);
}
for (const button of document.querySelectorAll('button[data-device]')) {
  button.onclick = () => {
    if (mode === 'play') return;
    hasManualDevice = true;
    touchMode(button.dataset.device === 'mobile');
  };
}
touchMode(typed.matches);
typed.addEventListener('change', () => {
  if (!hasManualDevice) touchMode(typed.matches);
});
for (const [name, label, values] of options) {
  const row = document.createElement('div');
  row.className = 'option';
  row.innerHTML = '<span>' + label + '</span><div role="group" aria-label="' + label + '"></div>';
  for (const [value, caption] of Object.entries(values)) {
    const b = document.createElement('button');
    b.className = 'choice';
    b.dataset.option = name;
    b.value = value;
    b.textContent = caption;
    b.setAttribute('aria-pressed', value === settings[name]);
    b.onclick = () => {
      if (mode !== 'home') return;
      settings[name] = value;
      for (const el of row.querySelectorAll('button')) el.setAttribute('aria-pressed', el === b);
      updateDetails(name);
      if (arena && name === 'stance') preview();
    };
    row.lastChild.append(b);
  }
  $('options').append(row);
}
import {
  positionLabel,
  timeToContact,
  attackerName,
  challenger,
  layoutHelp,
} from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
let report;
function drillEvent(s, e) {
  if (e.type === 'blink-success') {
    report = {
      id: e.target,
      start: s.tick,
      arrival: positionLabel[e.kind],
      retained: e.retained,
      distance: e.distance,
    };
  }
  if (e.type === 'strike' && e.id === 'blink.success' && report && e.target === report.id)
    report.hit = s.tick - report.start;
}
function trialStatus(s) {
  const tag = $('trial-label');
  const p = s.combat.motion;
  const active = s.blink && report && s.blink.at === report.start && s.tick - report.start < 130;
  const source = s.shots[0]?.owner ?? s.telegraphs.find((t) => t.aim)?.id;
  const foe = s.enemies.find((e) => e.id === source) ?? challenger(s.enemies, s.actor);
  show(tag, s.drill === 'blink' || active || !!s.pursuit);
  if (tag.hidden) return;
  const d = foe ? Math.hypot(foe.x - s.actor.x, foe.z - s.actor.z) : 0;
  let label = (foe?.id ?? '') + ' · ' + (foe ? attackerName(foe) : '표적 없음');
  let status = foe?.y > 10 ? '고도 ' + foe.y + ' m' : d.toFixed(1) + ' m';
  if (s.pursuit) {
    label = s.pursuit.id + ' · 대상 이탈';
    status = '마지막 위치 확인 중';
  } else if (active) {
    label = report.id + ' · ' + report.distance.toFixed(1) + ' m';
    status =
      report.arrival +
      ' · ' +
      (report.retained
        ? '대상 이탈'
        : report.hit != null
          ? report.hit + 'F 적중'
          : p?.frame >= 12
            ? '압축'
            : '포획');
  } else if (p?.id === 'blink') status = '블링크 대기 · ' + p.frame + 'F';
  else if (p?.id === 'blink.expiry') status = '대기 만료';
  text('lesson-label', label);
  text('lesson-status', status);
}
function signal(s, active, motion) {
  const eta = timeToContact(s),
    wind = s.telegraphs.filter((q) => q.aim);
  const close = wind.some((t) => {
    const e = s.enemies.find((e) => e.id === t.id);
    return e?.direct || (e && Math.hypot(e.x - s.actor.x, e.z - s.actor.z) < 7);
  });
  const waiting = motion?.id === 'blink';
  const warning = wind.length > 0 || eta < Infinity;
  const urgent = (close || eta <= 45) && !waiting && active;
  let txt = !active
    ? '적 공격 예고'
    : waiting
      ? '블링크 대기 중'
      : urgent
        ? body.classList.contains('touch')
          ? '지금 회피'
          : '지금 회피  ·  우클릭 / Shift'
        : wind.length
          ? '적 조준 중'
          : '투사체 접근 중';
  show(
    threat,
    warning && !s.combat.resources.invulnerable && !s.pursuit && motion?.id !== 'blink.success'
  );
  flag(threat, 'urgent', urgent);
  if (warning) text('threat', txt);
  trialStatus(s);
}
function gameOptions() {
  const enemies = [{ id: 'A', x: 0, z: 5, h: 1.9 }];
  if (settings.targets === 'many')
    enemies.push(
      { id: 'B', x: 2.4, z: 5, h: 1.9 },
      { id: 'C', x: -2.9, z: 5.5, h: 1.85 },
      { id: 'D', x: 0.8, z: 7.3, r: 1.15, h: 3.45 }
    );
  const extra =
    settings.resources === 'cycle'
      ? { preset: 'cycle' }
      : settings.resources === 'full'
        ? { resources: { energy: 100, concerto: 100, drops: 4 } }
        : {};
  return {
    enemies,
    drill: settings.targets === 'blink' ? 'blink' : null,
    stance: settings.stance,
    auto: settings.enemy === 'auto',
    ...extra,
  };
}
function stageMode(m) {
  mode = m;
  state('screen', m);
  show($('home'), m === 'home');
  show($('pausemenu'), m === 'pause');
  show($('hud'), m !== 'home');
  $('stage').classList.toggle('film', m !== 'home' && !cut.hidden);
}
function help(open) {
  if (open && mode === 'play') pause();
  $('manual').hidden = !open;
  syncMenu();
  $('home').inert = $('pausemenu').inert = open;
  if (open) $('closeHelp').focus({ preventScroll: true });
}
$('closeHelp').onclick = () => help(false);
$('guide').onclick = $('how').onclick = () => help(true);
$('manual').onclick = (e) => {
  if (e.target === $('manual')) help(false);
};
if (!document.fullscreenEnabled) $('fullscreen').hidden = true;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
};
// The page keeps the simulation, the input and the HUD. The stage draws.
function scene(s) {
  const film = filmOf(s);
  const reserve =
    film && body.classList.contains('touch') && film.frame >= data.actions.liberation.end - 60
      ? 'visible'
      : '';
  if (buttons.attack.style.visibility !== reserve) {
    buttons.attack.style.visibility = reserve;
    buttons.skill.style.visibility = reserve;
  }
  waiting = waitingPose(s, { menu: isMenu, ticks: isMenu ? menuTick : gait.resting });
  arena.render(s, {
    menu: isMenu,
    menuTick,
    resting: gait.resting,
    stride: { ...gait.stride },
    zoom,
    pinned: isMenu ? null : pinned,
  });
}
// Runs with the picture it belongs to, so the movie never opens on an old frame.
function presented({ film, aim }) {
  if (cut.hidden === film) {
    cut.hidden = !film;
    $('stage').classList.toggle('film', film);
  }
  show(reticle, !!aim);
  if (aim) {
    reticle.style.left = aim.x + '%';
    reticle.style.top = aim.y + '%';
  }
}
let demo,
  menuLast = 0;
function preview(animate = true) {
  cancelAnimationFrame(menuFrame);
  isMenu = true;
  arena.clear();
  demo = createCombat(data, {
    auto: false,
    stance: settings.stance,
    enemies: [{ id: 'A', x: 0, z: 4, h: 1.9 }],
  });
  menuTick = 0;
  menuLast = 0;
  drawMenu(performance.now() + 34, animate);
}
function drawMenu(now, animate = true) {
  if (mode !== 'home' || !isMenu || !demo || portrait.matches || document.hidden || !$('manual').hidden) return;
  if (now - menuLast >= 33) {
    menuLast = now;
    menuTick += 2;
    demo.session.step();
    scene(demo.session.step());
  }
  if (animate && !reduced) menuFrame = requestAnimationFrame(drawMenu);
}
function syncMenu() {
  if (mode !== 'home' || !isMenu || !demo) return;
  cancelAnimationFrame(menuFrame);
  drawMenu(performance.now() + 34, isReady);
}
function fit() {
  if (!arena || !canvas.clientWidth || portrait.matches) return;
  arena.resize();
}
new ResizeObserver(fit).observe($('stage'));
function toast(t, good = false, frames = 43) {
  text('event', t);
  flag($('event'), 'good', good);
  toastUntil = (latest?.tick || 0) + frames;
}
// Target selection stays on the input side. The current attack keeps its own target.
let pinned,
  holdTarget = null,
  zoom = 1,
  wantZoom = 1;
const portrait = matchMedia('(orientation:portrait)');
const aimButton = $('center'),
  reticle = $('reticle');
const targetSpeed = 0.23;
function retarget(id) {
  pinned = id;
  const ended = id === undefined;
  if (game) game.session.options = Object.freeze({ ...game.session.options, targetId: id });
  aimButton.setAttribute('aria-pressed', !ended);
  aimButton.dataset.target = id || '';
  aimButton.querySelector('span').textContent = ended ? '표적 고정' : id + ' 고정';
  if (ended) reticle.hidden = true;
}
function nextTarget() {
  const { actor: a, enemies, view } = latest;
  let idx = enemies.findIndex((e) => e.id === pinned);
  let e;
  if (idx >= 0) e = enemies[(idx + 1) % enemies.length];
  else {
    const score = (q) => {
      const d = Math.hypot(q.x - a.x, q.z - a.z);
      const dot =
        ((q.x - a.x) * Math.sin(view.yaw) + (q.z - a.z) * Math.cos(view.yaw)) / Math.max(0.01, d);
      return (1 - dot) * 13 + d;
    };
    e = [...enemies].sort((l, r) => score(l) - score(r))[0];
  }
  if (e) {
    retarget(e.id);
    toast(e.id + ' 고정　·　길게 눌러 해제', true, 55);
  }
}
function holdRelease() {
  if (!holdTarget || holdTarget.done || mode !== 'play') return;
  holdTarget.done = true;
  retarget();
  toast('표적 고정 해제', true, 31);
}
function beginFocus() {
  if (mode !== 'play' || holdTarget) return;
  holdTarget = { at: inputTime(), timer: setTimeout(holdRelease, 350) };
}
function cancelFocus() {
  clearTimeout(holdTarget?.timer);
  holdTarget = null;
}
function endFocus() {
  if (!holdTarget || mode !== 'play') return;
  if (inputTime() - holdTarget.at >= 350) holdRelease();
  if (!holdTarget.done) nextTarget();
  cancelFocus();
}
function wireCamera(driver) {
  const port = driver.input,
    drain = port.drain.bind(port);
  port.drain = (now, ...windows) => {
    if (pinned) {
      const { field, view } = driver.session;
      const e = field.enemies.find((q) => q.id === pinned);
      if (!e) retarget();
      else {
        const a = field.actor;
        const angle = Math.atan2(e.x - a.x, e.z - a.z) - view.yaw;
        const diff = Math.atan2(Math.sin(angle), Math.cos(angle));
        const gain = Math.abs(diff) < 0.14 ? 0.7 : 0.38;
        port.look(
          clamp(diff * gain, -targetSpeed, targetSpeed),
          -view.pitch * 0.23,
          now
        );
      }
    }
    zoom += (wantZoom - zoom) * 0.19;
    return drain(now, ...windows);
  };
}
aimButton.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  if (e.pointerType !== 'mouse') aimButton.setPointerCapture(e.pointerId);
  beginFocus();
  if (holdTarget) holdTarget.button = true;
});
window.addEventListener('pointerup', (e) => {
  if (e.button === 0 && holdTarget?.button) endFocus();
});
aimButton.addEventListener('pointercancel', cancelFocus);
aimButton.addEventListener('click', (e) => {
  if (e.detail === 0 && mode === 'play') nextTarget();
});
window.addEventListener(
  'wheel',
  (e) => {
    if (mode !== 'play' || e.ctrlKey || e.metaKey || e.target !== field) return;
    e.preventDefault();
    if (!cut.hidden) wantZoom = zoom;
    else wantZoom = clamp(wantZoom + Math.sign(e.deltaY) * 0.1, 0.82, 1.62);
  },
  { passive: false }
);
document.addEventListener('auxclick', (e) => {
  if (mode === 'play') e.preventDefault();
});
function orient() {
  $('stage').inert = portrait.matches;
  if (portrait.matches && mode === 'play') pause();
  if (!portrait.matches && arena)
    requestAnimationFrame(() => {
      fit();
      if (mode === 'home') preview();
    });
}
portrait.addEventListener('change', orient);
orient();

function observe(s) {
  gait.observe(s);
  latest = s;
  arena.observe(s);
  document.dispatchEvent(new CustomEvent('practiceframe', { detail: s }));
  for (const e of s.events) {
    drillEvent(s, e);
    if (e.type === 'strike') nHits++;
    if (e.type === 'evade-contact') toast('회피 성공', true, 22);
    if (e.type === 'hit') {
      nHurt++;
      toast('피격', false, 26);
    }
    if (e.type === 'blink-success') {
      if (!pinned) game.input.look(s.actor.yaw - s.view.yaw, 0, inputTime());
      toast(
        e.retained
          ? '마지막 위치에서 반격'
          : '블러드 블링크  ·  ' + e.target + '  ·  ' + positionLabel[e.kind],
        true,
        23
      );
    }
    if (e.type === 'mist-start') toast('강화 일반 공격 · 6초', true, 58);
    if (e.type === 'stance') toast(e.stance === 'melee' ? '근거리 전환' : '원거리 전환', true, 30);
    if (e.type === 'party-change')
      toast(title[e.to] + (e.intro ? ' · 변주 진입' : ' · 일반 교대'), true, 30);
    if (e.type === 'blocked' && e.reason === 'condition') {
      if (e.input === 'liberation')
        toast(
          s.combat.resources.cooldowns.liberation
            ? '공명 해방 재사용 대기 중'
            : '공명 에너지 100 필요'
        );
      if (e.input === 'skill') toast('공명 스킬 재사용 대기 중');
    }
  }
}
const labelMap = {
  intro: '변주 스킬',
  skill: '공명 스킬',
  heavy: '강공격',
  liberation: '공명 해방',
  outro: '반주 스킬',
  blink: '블러드 블링크',
  'blink.expiry': '블링크 종료',
  'blink.success': '자동 반격',
};
function move(id) {
  if (labelMap[id]) return labelMap[id];
  const [k, i] = id.split('.');
  return k === 'counter'
    ? '회피 반격'
    : (k === 'enhanced' ? '강화 ' : '') + '일반 공격 ' + i + '타';
}
const members = ['ako', 'sanhua', 'verina'];
for (const [idx, key] of members.entries()) {
  const b = document.createElement('button');
  b.ariaLabel = title[key] + ' 교대';
  b.className = 'swap';
  b.dataset.key = 'party' + (idx + 1);
  b.innerHTML = title[key] + '<div class="face ' + key + '"><kbd>' + (idx + 1) + '</kbd></div>';
  $('party').append(b);
  buttons[b.dataset.key] = b;
}
const drops = [...document.querySelectorAll('.drops i')];
const cueBar = $('chain'),
  opening = $('opening'),
  threat = $('threat');
function cue(s) {
  const a = s.action,
    prev = a?.id ?? s.link,
    id = s.pending?.id;
  const spec = data.actions[prev],
    follow = prev === 'blink.success';
  const basic = /^(melee|ranged|enhanced|counter)\./.test(prev || '');
  const restart = s.pending?.restartFrom;
  const length = restart == null ? spec?.cancel : s.pending.readyAt - restart;
  const limit = basic
    ? Math.max(spec.cancel + 16, length)
    : Math.max(spec?.actionEnd ?? 0, spec?.cancel ?? 0);
  if (
    s.owner !== 'ako' ||
    spec?.cancel == null ||
    a?.frame > limit ||
    (!id && !spec.next && !follow)
  ) {
    cueBar.hidden = true;
    return false;
  }
  const from = follow ? (spec.reservation?.[0] ?? 18) : 0,
    available = (a?.frame ?? limit) >= from;
  const label =
    id && s.pending.type !== 'attack'
      ? move(id)
      : follow
        ? '회피 반격'
        : (id ?? spec.next).split('.').at(-1) + '타';
  cueBar.hidden = false;
  text('cue', id ? label + ' 예약' : available ? '다음 공격  ·  ' + label : '반격 준비');
  opening.style.width = (follow ? 100 * (1 - from / spec.cancel) : 0).toFixed(1) + '%';
  const elapsed = restart == null ? (a?.frame ?? length) : s.tick - restart;
  $('tick').style.transform = 'scaleX(' + Math.min(1, elapsed / length) + ')';
  flag(cueBar, 'open', !!id || (follow && available));
  return available;
}
const energyRing = $('energy'),
  concertoRing = $('gauge'),
  circuit = $('circuit');
function meter(circle, raw, cap) {
  const value = Math.min(cap, Math.max(0, raw)),
    label = String(value);
  const ring = circle.parentElement;
  if (ring.dataset.value === label) return;
  ring.dataset.value = label;
  ring.setAttribute('aria-valuenow', label);
  ring.setAttribute('aria-valuemax', String(cap));
  circle.setAttribute('stroke-dashoffset', String(100 * (1 - value / cap)));
  flag(ring.parentElement, 'charged', value >= cap);
  ring.parentElement.title = ring.getAttribute('aria-label') + ' ' + label + ' / ' + cap;
}
for (const k of ['attack', 'evade', 'skill', 'jump'])
  buttons[k].title = buttons[k].getAttribute('aria-label');
function hud(s) {
  const { motion, outgoing, resources: r, party, stance } = s.combat,
    active = s.owner === 'ako',
    touch = body.classList.contains('touch');
  const stanceName = r.enhanced
    ? '강화 ' + (r.remaining / 60).toFixed(1) + '초'
    : stance === 'ranged'
      ? '원거리'
      : '근거리';
  const foe =
    s.enemies.find((e) => e.id === (pinned ?? motion?.target)) ??
    s.enemies.reduce(
      (q, e) =>
        !q ||
        Math.hypot(e.x - s.actor.x, e.z - s.actor.z) < Math.hypot(q.x - s.actor.x, q.z - s.actor.z)
          ? e
          : q,
      null
    );
  const range = foe
    ? '  ·  ' + Math.hypot(foe.x - s.actor.x, foe.z - s.actor.z).toFixed(1) + ' m'
    : '';
  const entering = party.lastChange && s.tick - party.lastChange.at < 34;
  const canIntro = foe && Math.hypot(foe.x - s.actor.x, foe.z - s.actor.z) <= 12 + 1e-9;
  text('owner', title[s.owner]);
  text(
    'stance',
    active
      ? stanceName + range
      : (entering ? (party.lastChange.intro ? '변주 진입' : '일반 교대') : '교대 대기') + range
  );
  if (!$('pilot').classList.contains(s.owner)) $('pilot').className = 'face ' + s.owner;
  const action = s.airStrike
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
                  : outgoing
                    ? '아코 · ' + move(outgoing.id)
                    : !active
                      ? party.akoBusy
                        ? '아코 · 투사체 판정 중'
                        : canIntro
                          ? '아코 변주 가능'
                          : '아코 일반 교대'
                      : waiting?.special
                        ? '특수 대기'
                        : gait.stride.weight > 0.12
                          ? '이동'
                          : '대기';
  text('ability', action);
  text('hits', nHits);
  text('damage', nHurt);
  const gauge = party.concerto[s.owner];
  meter(energyRing, r.energy, data.resources.liberationCost);
  meter(concertoRing, gauge, data.resources.concertoCap);
  if (circuit.getAttribute('aria-valuenow') !== String(r.drops))
    circuit.setAttribute('aria-valuenow', String(r.drops));
  text('stock', s.charges + '/2');
  flag(buttons.evade, 'charges', s.charges);
  drops.forEach((d, i) => d.classList.toggle('on', i < r.drops));
  $('hud').classList.toggle('hurt', s.flashUntil > s.combatTick);
  show($('event'), s.tick < toastUntil);
  signal(s, active, motion);
  const go = cue(s);
  for (let i = 0; i < members.length; i++) {
    const b = buttons['party' + (i + 1)];
    b.hidden = members[i] === s.owner;
    b.disabled = !!(i === 0 && party.akoBusy && !active);
  }
  for (const k of ['attack', 'skill', 'liberation', 'evade']) {
    const b = buttons[k],
      cd = r.cooldowns[k] || 0;
    const dim =
      !active ||
      cd > 0 ||
      (k === 'liberation' && r.energy < 100) ||
      (k === 'evade' && s.charges === 0);
    flag(b, 'dim', dim);
    flag(b, 'cooling', cd > 0);
    flag(b, 'active', !dim && (k === 'liberation' || (k === 'attack' && (go || r.enhanced))));
    put(b.querySelector('output'), cd ? (cd / 60).toFixed(1) : '');
  }
  put(buttons.evade.querySelector('em'), '회피 ' + s.charges + '/2');
  const hint =
    active && s.evadeFX && !motion
      ? s.evadeWindow === 'closed'
        ? '회피 중'
        : s.evadeWindow === 'queued'
          ? '30F에 반격'
          : (touch ? '공격 터치 → ' : '클릭 → ') +
            (s.evadeWindow === 'buffer' ? '반격 예약' : '회피 반격')
      : active && s.jumpAt != null
        ? touch
          ? '공격 터치 → 점프 공격'
          : '클릭 → 점프 공격'
        : !active
          ? party.akoBusy
            ? '아코의 동작이 끝나면 교대할 수 있습니다.'
            : canIntro
              ? touch
                ? '아코 · 변주 스킬'
                : '1 · 아코 변주 스킬'
              : '적과 12m 이내에서 아코 변주 가능'
          : motion?.id === 'blink'
            ? '이동하면 블링크 대기가 끝납니다.'
            : r.enhanced
              ? '공격을 연속 입력해 강화 5타까지 이어 보세요.'
              : motion && !pinned
                ? 'WASD · 다음 타 방향　휠 클릭 · 고정'
                : pinned
                  ? 'WASD · 표적 주위 이동　휠 길게 · 고정 해제'
                  : '좌클릭 · 공격　길게 · 태세 전환';
  text(
    'tips',
    field.dataset.mouseLook === 'retry'
      ? '마우스 잠금 재시도 · 전투 화면 클릭'
      : field.dataset.mouseLook === 'free'
        ? '잠금 불가 · Esc로 멈춘 뒤 다시 시작'
        : hint
  );
}
function present(s) {
  scene(s);
  hud(s);
}
function loop(now) {
  if (mode !== 'play') return;
  try {
    // Rebase a stalled display clock without advancing through hidden seconds.
    if (lastFrame && now - lastFrame > 250 && game.origin !== null)
      game.origin += now - lastFrame - 50;
    lastFrame = now;
    // Rebase resume 1 ms behind the first display timestamp. Rounded rAF
    // timestamps can straddle an exact tick. Never drain a future input.
    let stamp = game.origin === null ? now - 1 : now;
    if (renderSizing.mobile && game.origin !== null) {
      // A callback can arrive just after a tick while its rounded display
      // timestamp is still just before it. Never sample a future input.
      const due = game.origin + (game.session.tick * 1000) / game.fps;
      if (due > now && due - now <= 1 && performance.now() >= due) stamp = due;
    }
    if (game.advance(stamp, observe) && mode === 'play') present(latest);
    playFrame = requestAnimationFrame(loop);
  } catch (e) {
    pause();
    fatal(e);
  }
}
function clearInput() {
  cancelFocus();
  press.clear();
  contacts.clear();
  for (const b of Object.values(buttons)) flag(b, 'push', false);
  $('stick').style.removeProperty('--x');
  $('stick').style.removeProperty('--y');
}
const combatEntry = createCombatEntry({
  id: 'solo',
  button: $('start'),
  canStart: () => isReady && mode === 'home' && !portrait.matches && $('manual').hidden,
  onStart: (event) => start(false, event),
});

function start(resume = false, event) {
  if (!isReady || portrait.matches || !$('manual').hidden) return;
  combatEntry.enter(event);
  cancelAnimationFrame(menuFrame);
  cancelAnimationFrame(playFrame);
  isMenu = false;
  lastFrame = 0;
  clearInput();
  stageMode('play');
  if (!resume) {
    arena.clear();
    nHits = nHurt = toastUntil = 0;
    gait.reset();
    game = createCombat(data, { ...gameOptions(), onAccept: ({ control }) => feedback(control) });
    report = null;
    retarget();
    zoom = wantZoom = 1;
    wireCamera(game);
    game.advance(inputTime(), observe);
    present(latest);
  } else game.resume();
  field.focus({ preventScroll: true });
  if (!body.classList.contains('touch')) lookPC.acquire();
  playFrame = requestAnimationFrame(loop);
}
function pause() {
  if (mode !== 'play') return;
  cancelAnimationFrame(playFrame);
  game.pause();
  stageMode('pause');
  combatEntry.leave();
  lookPC.release();
  clearInput();
  text('summary', nHits + '회 적중　·　' + nHurt + '회 피격');
  $('resume').focus({ preventScroll: true });
}
function home() {
  if (mode === 'play') pause();
  retarget();
  cut.hidden = true;
  stageMode('home');
  preview();
  $('start').focus({ preventScroll: true });
}
function feedback(k) {
  const b = buttons[k];
  if (!b) return;
  flag(b, 'push', true);
  clearTimeout(press.get(k));
  press.set(
    k,
    setTimeout(() => flag(b, 'push', false), 124)
  );
}
$('again').onclick = $('reset').onclick = (event) => start(false, event);
$('resume').onclick = (event) => start(true, event);
$('pause').onclick = pause;
$('pause').addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' && mode === 'play') {
    e.preventDefault();
    pause();
  }
});
$('back').onclick = home;
// Escape can unlock at browser level without dispatching a keydown.
window.addEventListener('blur', pause);
field.addEventListener('mouseleave', () => {
  if (holdTarget) cancelFocus();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  syncMenu();
});
document.addEventListener('contextmenu', (e) => {
  if (mode === 'play') e.preventDefault();
});
window.addEventListener(
  'keydown',
  (e) => {
    if (portrait.matches || e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.code;
    if (
      ![
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyE',
        'KeyR',
        'ShiftLeft',
        'ShiftRight',
        'Space',
        'Digit1',
        'Digit2',
        'Digit3',
        'Escape',
        'Enter',
        'KeyT',
        'Slash',
        'F1',
      ].includes(k)
    )
      return;
    if (!$('manual').hidden) {
      if (['Escape', 'Slash', 'F1'].includes(k)) {
        e.preventDefault();
        if (!e.repeat) help(false);
      }
      return;
    }
    if (k === 'F1' || k === 'Slash') {
      e.preventDefault();
      if (!e.repeat) help(true);
      return;
    }
    if (mode !== 'play') {
      if (
        k === 'Enter' &&
        !e.repeat &&
        (!e.target.closest('button') || ['start', 'resume'].includes(e.target.id))
      ) {
        e.preventDefault();
        start(mode === 'pause', e);
      }
      if (k === 'KeyT' && mode === 'pause' && !e.repeat) {
        e.preventDefault();
        start();
      }
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    if (k === 'Escape') pause();
    else if (k === 'KeyT') start();
    else game.input.key(k, true, inputTime(e));
  },
  true
);
window.addEventListener('keyup', (e) => {
  if (mode !== 'play') return;
  game.input.key(e.code, false, inputTime(e));
});
function finger(e, phase) {
  if (mode !== 'play') return;
  const id = e.pointerId,
    t = inputTime(e);
  let p = contacts.get(id);
  if (phase === 'down') {
    const target = e.target.closest('[data-key]');
    if (target?.disabled || (!target && e.target !== field)) return;
    if (!hasManualDevice && e.pointerType === 'touch' && !body.classList.contains('touch'))
      touchMode(true);
    if (!target && e.pointerType === 'mouse') return;
    const key = target?.dataset.key || 'look';
    if (key === 'stick' && [...contacts.values()].some((c) => c.key === 'stick')) return;
    e.preventDefault();
    p = { key, x: e.clientX, y: e.clientY };
    contacts.set(id, p);
    if (e.pointerType !== 'mouse') (target || field).setPointerCapture(id);
  }
  if (!p) return;
  let x = 0,
    z = 0;
  if (p.key === 'look' && !pinned) {
    x = ((p.x - e.clientX) * 3.35) / innerWidth;
    z = ((e.clientY - p.y) * 3) / innerHeight;
    p.x = e.clientX;
    p.y = e.clientY;
  } else if (p.key === 'stick') {
    const el = $('stick'),
      r = el.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const scale =
      phase === 'cancel' || phase === 'up'
        ? 0
        : 1 / Math.max(1, r.width * 0.42, Math.hypot(dx, dy));
    x = -dx * scale;
    z = -dy * scale;
    el.style.setProperty('--x', -x * 72 + '%');
    el.style.setProperty('--y', -z * 72 + '%');
  } else if (phase === 'move') return;
  game.input.touch(id, p.key, phase, t, x, z);
  if (phase === 'up' || phase === 'cancel') contacts.delete(id);
}
for (const phase of ['down', 'move', 'up', 'cancel'])
  document.addEventListener('pointer' + phase, (e) => finger(e, phase), { passive: false });
document.addEventListener('lostpointercapture', (e) => finger(e, 'cancel'));
document.addEventListener('mousedown', (e) => {
  if (mode !== 'play' || e.target !== field) return;
  if (lookPC.consumeDown(e)) return;
  if (e.button === 1) {
    e.preventDefault();
    beginFocus();
    return;
  }
  game.input.mouse(e.button, true, inputTime(e));
});
window.addEventListener('mouseup', (e) => {
  if (mode !== 'play' || lookPC.consumeUp(e)) return;
  if (e.button === 1) {
    e.preventDefault();
    endFocus();
    return;
  }
  game.input.mouse(e.button, false, inputTime(e));
});
document.addEventListener('mousemove', (e) => {
  if (mode !== 'play' || pinned || body.classList.contains('touch') || e.target !== field) return;
  if (!lookPC.owns() && Math.abs(e.movementX) + Math.abs(e.movementY) > 280) return;
  game.input.look(-e.movementX * 0.003, e.movementY * 0.004, inputTime(e));
});
function progress(key) {
  const labels = {
    scene: '3D 연습장 준비 중',
    programs: '동작과 이펙트 준비 중',
    cut: '공명 해방 준비 중',
    claw: '강화 공격 준비 중',
  };
  statusText(labels[key] || '아코를 불러오는 중');
}
if (portrait.matches)
  await new Promise((resolve) => portrait.addEventListener('change', resolve, { once: true }));
// Let the compositor prepare the action bar and portraits in parallel
// with the arena. It is inert until the first actual fight.
const headsUp = $('hud');
headsUp.inert = true;
headsUp.style.opacity = '.004';
headsUp.hidden = false;
hud(createCombat(data, gameOptions()).session.step());
const lost = (e) => {
  pause();
  cancelAnimationFrame(menuFrame);
  fatal(e);
};
let channel;
async function open() {
  channel = openSurface(canvas, data, () => true, lost, progress, {
    scene: 'solo',
    size: 'solo',
    labels: 'soloLabels',
    film: cut,
    presented,
  });
  arena = await channel.ready;
}
// A canvas keeps the first context it was given. Start over on new ones.
function renew() {
  channel?.dispose();
  [canvas, cut] = [canvas, cut].map((old) => {
    const next = old.cloneNode();
    old.replaceWith(next);
    return next;
  });
}
async function settle(attempt = 1) {
  try {
    await open();
    unveil();
    await channel.complete;
  } catch (e) {
    if (attempt === 3) throw e;
    console.warn('[load] retry', e.message);
    renew();
    await settle(attempt + 1);
  }
}
function unveil() {
  headsUp.hidden = true;
  headsUp.style.removeProperty('opacity');
  headsUp.inert = false;
  preview(false);
  body.classList.add('ready');
}
await settle();
preview(false);
$('loading').hidden = true;
isReady = true;
$('start').disabled = false;
syncMenu();
// Leave the shared worker with the page. A restored page starts clean.
window.addEventListener('pagehide', () => channel.dispose());
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
