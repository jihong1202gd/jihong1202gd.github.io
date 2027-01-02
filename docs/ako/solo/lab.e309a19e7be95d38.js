import { only } from '/common/ports.9a8b2547e57f1817.js';
import { createCombatEntry } from '/docs/ako/combat/mobile-entry.3c4476ea8a42b3f4.js';
import { combatLook } from '/docs/ako/combat/mouse-look.7147a40cbcb13462.js';
import { $, statusText, fatal } from '/docs/ako/solo/ui.429b6f0605e62cbe.js';
import { createCombat } from '/docs/ako/combat/index.885094d77bbf5ba2.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { openSurface } from '/docs/ako/combat/arena-surface.53029c5bb633adb1.js';
import { clamp } from '/docs/ako/geometry.63d07759aa15242c.js';
import { Gait, filmOf, waitingPose } from '/docs/ako/solo/cues.61e7b1658f7f390d.js';
import { positionLabel } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { createTargeting, targetingNeeds } from '/docs/ako/solo/targeting.9c778250e6602642.js';
import { createPracticeHud, practiceHudNeeds } from '/docs/ako/solo/practice-hud.5eabce4a9412d1a9.js';
import { createMenu, menuNeeds } from '/docs/ako/solo/menu.9056be21890b7326.js';

// The free practice page. It puts the parts together, owns the clock of the
// fight and hands every picture to the stage.
export async function mountPractice() {
  // What the parts of this page need from each other.
  const desk = { scene, pause };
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
  let playFrame = 0;
  desk.mode = 'home';
  desk.arena = undefined;
  desk.game = undefined;
  desk.latest = undefined;
  desk.menuFrame = 0;
  desk.isReady = false;
  let contacts = new Map();
  desk.nHits = 0;
  desk.nHurt = 0;
  desk.toastUntil = 0;
  desk.press = new Map();
  const gait = new Gait();
  let lastFrame = 0;
  desk.waiting = null;
  desk.isMenu = false;
  desk.menuTick = 0;
  const lookPC = combatLook(
    field,
    () => desk.mode === 'play' && !body.classList.contains('touch'),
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
    desk.updateDetails();
    if (desk.latest && desk.mode === 'pause') desk.hud(desk.latest);
  }
  for (const button of document.querySelectorAll('button[data-device]')) {
    button.onclick = () => {
      if (desk.mode === 'play') return;
      hasManualDevice = true;
      touchMode(button.dataset.device === 'mobile');
    };
  }
  Object.assign(desk, { body, field, data, reduced, title, inputTime, buttons, put, flag, show, text, gait });
  Object.assign(desk, createTargeting(only(desk, targetingNeeds)));
  Object.assign(desk, createPracticeHud(only(desk, practiceHudNeeds)));
  Object.assign(desk, createMenu(only(desk, menuNeeds)));
  touchMode(typed.matches);
  typed.addEventListener('change', () => {
    if (!hasManualDevice) touchMode(typed.matches);
  });
  function stageMode(m) {
    desk.mode = m;
    state('screen', m);
    show($('home'), m === 'home');
    show($('pausemenu'), m === 'pause');
    show($('hud'), m !== 'home');
    $('stage').classList.toggle('film', m !== 'home' && !cut.hidden);
  }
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
    desk.waiting = waitingPose(s, { menu: desk.isMenu, ticks: desk.isMenu ? desk.menuTick : gait.resting });
    desk.arena.render(s, {
      menu: desk.isMenu,
      menuTick: desk.menuTick,
      resting: gait.resting,
      stride: { ...gait.stride },
      zoom: desk.zoom,
      pinned: desk.isMenu ? null : desk.pinned,
    });
  }
  // Runs with the picture it belongs to, so the movie never opens on an old frame.
  function presented({ film, aim }) {
    if (cut.hidden === film) {
      cut.hidden = !film;
      $('stage').classList.toggle('film', film);
    }
    show(desk.reticle, !!aim);
    if (aim) {
      desk.reticle.style.left = aim.x + '%';
      desk.reticle.style.top = aim.y + '%';
    }
  }
  function fit() {
    if (!desk.arena || !canvas.clientWidth || portrait.matches) return;
    desk.arena.resize();
  }
  new ResizeObserver(fit).observe($('stage'));
  const portrait = matchMedia('(orientation:portrait)');
  Object.assign(desk, { portrait });
  window.addEventListener('pointerup', (e) => {
    if (e.button === 0 && desk.holdTarget?.button) desk.endFocus();
  });
  window.addEventListener(
    'wheel',
    (e) => {
      if (desk.mode !== 'play' || e.ctrlKey || e.metaKey || e.target !== field) return;
      e.preventDefault();
      if (!cut.hidden) desk.wantZoom = desk.zoom;
      else desk.wantZoom = clamp(desk.wantZoom + Math.sign(e.deltaY) * 0.1, 0.82, 1.62);
    },
    { passive: false }
  );
  document.addEventListener('auxclick', (e) => {
    if (desk.mode === 'play') e.preventDefault();
  });
  function orient() {
    $('stage').inert = portrait.matches;
    if (portrait.matches && desk.mode === 'play') pause();
    if (!portrait.matches && desk.arena)
      requestAnimationFrame(() => {
        fit();
        if (desk.mode === 'home') desk.preview();
      });
  }
  portrait.addEventListener('change', orient);
  orient();

  function observe(s) {
    gait.observe(s);
    desk.latest = s;
    desk.arena.observe(s);
    document.dispatchEvent(new CustomEvent('practiceframe', { detail: s }));
    for (const e of s.events) {
      desk.drillEvent(s, e);
      if (e.type === 'strike') desk.nHits++;
      if (e.type === 'evade-contact') desk.toast('회피 성공', true, 22);
      if (e.type === 'hit') {
        desk.nHurt++;
        desk.toast('피격', false, 26);
      }
      if (e.type === 'blink-success') {
        if (!desk.pinned) desk.game.input.look(s.actor.yaw - s.view.yaw, 0, inputTime());
        desk.toast(
          e.retained
            ? '마지막 위치에서 반격'
            : '블러드 블링크  ·  ' + e.target + '  ·  ' + positionLabel[e.kind],
          true,
          23
        );
      }
      if (e.type === 'mist-start') desk.toast('강화 일반 공격 · 6초', true, 58);
      if (e.type === 'stance') desk.toast(e.stance === 'melee' ? '근거리 전환' : '원거리 전환', true, 30);
      if (e.type === 'party-change')
        desk.toast(title[e.to] + (e.intro ? ' · 변주 진입' : ' · 일반 교대'), true, 30);
      if (e.type === 'blocked' && e.reason === 'condition') {
        if (e.input === 'liberation')
          desk.toast(
            s.combat.resources.cooldowns.liberation
              ? '공명 해방 재사용 대기 중'
              : '공명 에너지 100 필요'
          );
        if (e.input === 'skill') desk.toast('공명 스킬 재사용 대기 중');
      }
    }
  }
  const members = ['ako', 'sanhua', 'verina'];
  Object.assign(desk, { members });
  for (const [idx, key] of members.entries()) {
    const b = document.createElement('button');
    b.ariaLabel = title[key] + ' 교대';
    b.className = 'swap';
    b.dataset.key = 'party' + (idx + 1);
    b.innerHTML = title[key] + '<div class="face ' + key + '"><kbd>' + (idx + 1) + '</kbd></div>';
    $('party').append(b);
    buttons[b.dataset.key] = b;
  }
  for (const k of ['attack', 'evade', 'skill', 'jump'])
    buttons[k].title = buttons[k].getAttribute('aria-label');
  function present(s) {
    scene(s);
    desk.hud(s);
  }
  function loop(now) {
    if (desk.mode !== 'play') return;
    try {
      // Rebase a stalled display clock without advancing through hidden seconds.
      if (lastFrame && now - lastFrame > 250 && desk.game.origin !== null)
        desk.game.origin += now - lastFrame - 50;
      lastFrame = now;
      // Rebase resume 1 ms behind the first display timestamp. Rounded rAF
      // timestamps can straddle an exact tick. Never drain a future input.
      let stamp = desk.game.origin === null ? now - 1 : now;
      if (renderSizing.mobile && desk.game.origin !== null) {
        // A callback can arrive just after a tick while its rounded display
        // timestamp is still just before it. Never sample a future input.
        const due = desk.game.origin + (desk.game.session.tick * 1000) / desk.game.fps;
        if (due > now && due - now <= 1 && performance.now() >= due) stamp = due;
      }
      if (desk.game.advance(stamp, observe) && desk.mode === 'play') present(desk.latest);
      playFrame = requestAnimationFrame(loop);
    } catch (e) {
      pause();
      fatal(e);
    }
  }
  function clearInput() {
    desk.cancelFocus();
    desk.press.clear();
    contacts.clear();
    for (const b of Object.values(buttons)) flag(b, 'push', false);
    $('stick').style.removeProperty('--x');
    $('stick').style.removeProperty('--y');
  }
  const combatEntry = createCombatEntry({
    id: 'solo',
    button: $('start'),
    canStart: () => desk.isReady && desk.mode === 'home' && !portrait.matches && $('manual').hidden,
    onStart: (event) => start(false, event),
  });

  function start(resume = false, event) {
    if (!desk.isReady || portrait.matches || !$('manual').hidden) return;
    combatEntry.enter(event);
    cancelAnimationFrame(desk.menuFrame);
    cancelAnimationFrame(playFrame);
    desk.isMenu = false;
    lastFrame = 0;
    clearInput();
    stageMode('play');
    if (!resume) {
      desk.arena.clear();
      desk.nHits = desk.nHurt = desk.toastUntil = 0;
      gait.reset();
      desk.game = createCombat(data, { ...desk.gameOptions(), onAccept: ({ control }) => desk.feedback(control) });
      desk.report = null;
      desk.retarget();
      desk.zoom = desk.wantZoom = 1;
      desk.wireCamera(desk.game);
      desk.game.advance(inputTime(), observe);
      present(desk.latest);
    } else desk.game.resume();
    field.focus({ preventScroll: true });
    if (!body.classList.contains('touch')) lookPC.acquire();
    playFrame = requestAnimationFrame(loop);
  }
  function pause() {
    if (desk.mode !== 'play') return;
    cancelAnimationFrame(playFrame);
    desk.game.pause();
    stageMode('pause');
    combatEntry.leave();
    lookPC.release();
    clearInput();
    text('summary', desk.nHits + '회 적중　·　' + desk.nHurt + '회 피격');
    $('resume').focus({ preventScroll: true });
  }
  function home() {
    if (desk.mode === 'play') pause();
    desk.retarget();
    cut.hidden = true;
    stageMode('home');
    desk.preview();
    $('start').focus({ preventScroll: true });
  }
  $('again').onclick = $('reset').onclick = (event) => start(false, event);
  $('resume').onclick = (event) => start(true, event);
  $('pause').onclick = pause;
  $('pause').addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' && desk.mode === 'play') {
      e.preventDefault();
      pause();
    }
  });
  $('back').onclick = home;
  // Escape can unlock at browser level without dispatching a keydown.
  window.addEventListener('blur', pause);
  field.addEventListener('mouseleave', () => {
    if (desk.holdTarget) desk.cancelFocus();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    desk.syncMenu();
  });
  document.addEventListener('contextmenu', (e) => {
    if (desk.mode === 'play') e.preventDefault();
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
          if (!e.repeat) desk.help(false);
        }
        return;
      }
      if (k === 'F1' || k === 'Slash') {
        e.preventDefault();
        if (!e.repeat) desk.help(true);
        return;
      }
      if (desk.mode !== 'play') {
        if (
          k === 'Enter' &&
          !e.repeat &&
          (!e.target.closest('button') || ['start', 'resume'].includes(e.target.id))
        ) {
          e.preventDefault();
          start(desk.mode === 'pause', e);
        }
        if (k === 'KeyT' && desk.mode === 'pause' && !e.repeat) {
          e.preventDefault();
          start();
        }
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      if (k === 'Escape') pause();
      else if (k === 'KeyT') start();
      else desk.game.input.key(k, true, inputTime(e));
    },
    true
  );
  window.addEventListener('keyup', (e) => {
    if (desk.mode !== 'play') return;
    desk.game.input.key(e.code, false, inputTime(e));
  });
  function finger(e, phase) {
    if (desk.mode !== 'play') return;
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
    if (p.key === 'look' && !desk.pinned) {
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
    desk.game.input.touch(id, p.key, phase, t, x, z);
    if (phase === 'up' || phase === 'cancel') contacts.delete(id);
  }
  for (const phase of ['down', 'move', 'up', 'cancel'])
    document.addEventListener('pointer' + phase, (e) => finger(e, phase), { passive: false });
  document.addEventListener('lostpointercapture', (e) => finger(e, 'cancel'));
  document.addEventListener('mousedown', (e) => {
    if (desk.mode !== 'play' || e.target !== field) return;
    if (lookPC.consumeDown(e)) return;
    if (e.button === 1) {
      e.preventDefault();
      desk.beginFocus();
      return;
    }
    desk.game.input.mouse(e.button, true, inputTime(e));
  });
  window.addEventListener('mouseup', (e) => {
    if (desk.mode !== 'play' || lookPC.consumeUp(e)) return;
    if (e.button === 1) {
      e.preventDefault();
      desk.endFocus();
      return;
    }
    desk.game.input.mouse(e.button, false, inputTime(e));
  });
  document.addEventListener('mousemove', (e) => {
    if (desk.mode !== 'play' || desk.pinned || body.classList.contains('touch') || e.target !== field) return;
    if (!lookPC.owns() && Math.abs(e.movementX) + Math.abs(e.movementY) > 280) return;
    desk.game.input.look(-e.movementX * 0.003, e.movementY * 0.004, inputTime(e));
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
  desk.hud(createCombat(data, desk.gameOptions()).session.step());
  const lost = (e) => {
    pause();
    cancelAnimationFrame(desk.menuFrame);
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
    desk.arena = await channel.ready;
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
      await channel.playable;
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
    desk.preview(false);
    body.classList.add('ready');
  }
  // The movie and the enhanced string may still be on their way. Should they
  // fail, prepare again behind the menu, but never in the middle of a fight.
  async function play() {
    await settle();
    desk.preview(false);
    $('loading').hidden = true;
    desk.isReady = true;
    $('start').disabled = false;
    desk.syncMenu();
    channel.complete.catch((e) => {
      if (desk.mode !== 'home') return lost(e);
      desk.isReady = false;
      $('start').disabled = true;
      renew();
      play().catch(lost);
    });
  }
  await play();
  // Leave the shared worker with the page. A restored page starts clean.
  window.addEventListener('pagehide', () => channel.dispose());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
}
