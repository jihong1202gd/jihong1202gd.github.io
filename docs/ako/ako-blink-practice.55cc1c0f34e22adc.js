import { counterCue, waitingFog, threatProgress } from '/docs/ako/ako-blink-cues.3de8136ed1efb1bb.js';
import { launchPractice, allowsWorker } from '/docs/ako/ako-blink-surface.fa16bb57206ef7b6.js';
import { gateFeedback } from '/common/gate-feedback.13751bf6eab4c37d.js';
import { input as inputRouter } from '/docs/ako/runtime/input.4fca2324f3a54bba.js';
import { ControllerLife, preparation, loadingText } from '/docs/ako/combat/reader-preparation.b70408d3360d7795.js';
import { PracticeSession, PracticeInput, AttemptStore } from '/docs/ako/ako-blink-session.22922484a429ba8e.js';
import {
  createPractice,
  arena,
  fogRadius,
  practiceFps,
  maxDodgeStacks,
} from '/docs/ako/ako-blink-practice-state.084fc4fb4417f4a6.js';
import { actorRadius, clamp, ease, ringPoints } from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { blinkStaging } from '/docs/ako/blink-staging.108b560f7f2e805e.js';
import { mountTouchPractice } from '/docs/ako/ako-blink-practice-touch.e05bc91154fdbc34.js';
import { mountReview, replayDialog } from '/docs/ako/combat/ako-blink-review.f645559bb7ae65e2.js';
import { mountCamera } from '/docs/ako/ako-blink-camera.7bd480e915b9105e.js';

const directionKeys = new Map([
  ['KeyW', 'forward'],
  ['KeyS', 'back'],
  ['KeyA', 'left'],
  ['KeyD', 'right'],
]);
const actions = new Map([
  ['ShiftLeft', 'evade'],
  ['ShiftRight', 'evade'],
  ['Space', 'jump'],
  ['Digit2', 'swap'],
]);
const actionHints = { evade: 'Shift · 우클릭', attack: '좌클릭', jump: 'Space', swap: '2' };
const phaseNames = {
  idle: '기본 대기',
  dodge: '일반 회피',
  backstep: '백스텝',
  mist: '안개화',
  pursuit: '마지막 좌표 추적',
  waiting: '안개화 · 반격 대기',
  success: '블러드 블링크 성공',
  expiry: '대기 만료',
  return: '시작 위치 복귀 대기',
  air: '공중',
};
const enemyNames = {
  idle: '적 공격 대기',
  aiming: '적 조준 중',
  flying: '투사체 발사',
  miss: '투사체 빗나감',
  contact: '투사체 접촉',
};

function makeTopPainter(canvas) {
  const ctx = canvas.getContext('2d');
  let width = canvas.width,
    height = canvas.height,
    scale;
  let center = (arena.far + arena.near) / 2;
  const screen = ({ x, z }) => [width / 2 - x * scale, height / 2 - (z - center) * scale];

  function line(from, to, color, weight = 2) {
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  function circle(point, r, fill, stroke) {
    ctx.beginPath();
    ctx.arc(...point, r, 0, 2 * Math.PI);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  function text(value, point, color) {
    ctx.fillStyle = color;
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, ...point);
  }
  function pawn(model, r, color, label, opacity = 1, align = 0) {
    if (opacity <= 0) return;
    const point = screen(model);
    ctx.save();
    ctx.globalAlpha = opacity;
    circle(point, r * scale, color, '#30343a');
    const forward = [-Math.sin(model.yaw), -Math.cos(model.yaw)];
    const head = point.map((v, i) => v + forward[i] * (r * scale + 11));
    line(point, head, '#34383f', 2.4);
    circle(head, 2.6, '#34383f');
    const labelAt = align
      ? [point[0] + align * (r * scale + 14 + ctx.measureText(label).width / 2), point[1]]
      : [point[0], point[1] + r * scale + 17];
    text(label, labelAt, '#30343a');
    ctx.restore();
  }
  function fog(point, size, opacity) {
    if (opacity <= 0) return;
    const at = screen(point);
    const r = size * scale * 0.49;
    const gradient = ctx.createRadialGradient(...at, 0, ...at, r);
    gradient.addColorStop(0, 'rgba(125,31,61,' + 0.78 * opacity + ')');
    gradient.addColorStop(0.62, 'rgba(169,52,77,' + 0.54 * opacity + ')');
    gradient.addColorStop(1, 'rgba(169,52,77,0)');
    circle(at, r, gradient);
  }
  return (sample) => {
    width = canvas.clientWidth || canvas.width;
    height = canvas.clientHeight || canvas.height;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const now = sample.practice;
    const { left: arenaLeft, right: arenaRight, near, far } = now.bounds;
    center = (far + near) / 2;
    scale = Math.min((width - 82) / (arenaRight - arenaLeft), (height - 49) / (far - near));
    const { actor, enemy, shot, projectile, action, actionFrame, hitAt, followHitAt } = now;
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, width, height);
    for (let z = Math.ceil(near / 2) * 2; z <= far; z += 2)
      line(screen({ x: arenaLeft, z }), screen({ x: arenaRight, z }), '#dadddf', 1);
    for (let x = Math.ceil(arenaLeft / 2) * 2; x <= arenaRight; x += 2)
      line(screen({ x, z: near }), screen({ x, z: far }), '#dadddf', 1);
    const [left, top] = screen({ x: arenaRight, z: far });
    const [right, bottom] = screen({ x: arenaLeft, z: near });
    ctx.strokeStyle = '#bcc3cb';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, top, right - left, bottom - top);
    text('1칸 = 2m', [width - 99, 27], '#515961');
    if (shot) {
      ctx.setLineDash([8, 6]);
      const progress = threatProgress(now);
      line(screen(enemy), screen(shot.target), '#b16724', 2 + 2 * progress);
      ctx.setLineDash([]);
      circle(screen(enemy), (enemy.r + 0.4 + 0.3 * progress) * scale, '#efc08544', '#b16724');
    }
    const staging = blinkStaging(sample);
    const heldMist = waitingFog(now);
    if (heldMist) {
      fog(heldMist.point, heldMist.size, heldMist.opacity);
      circle(screen(actor), fogRadius * scale, null, '#a6193f');
    }
    for (const cloud of staging?.fog ?? []) fog(cloud.point, cloud.size, cloud.opacity);
    const final = now.fourth;
    const latestHit = final
      ? final.hitAt == null
        ? null
        : actionFrame - final.frame + final.hitAt
      : (followHitAt ?? hitAt);
    const cue = counterCue(sample);
    const impact = screen(now.retainedEnemy && !now.following ? now.retainedEnemy : enemy);
    if (cue && cue.capture < 1) {
      circle(impact, (enemy.r + 0.75 * (1 - cue.capture)) * scale, '#b2184330', '#a6193f');
      if (cue.squeeze) {
        ctx.setLineDash([3, 4]);
        line(screen(actor), impact, '#a6193f', 2 + cue.capture);
        ctx.setLineDash([]);
      }
    }
    if (cue && cue.burst !== null) {
      const radius = enemy.r * (1 + 1.15 * ease(cue.burst)) * scale;
      ctx.save();
      ctx.globalAlpha = 1 - cue.burst;
      circle(impact, radius, '#b2184340', '#a6193f');
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        const at = (distance) => [
          impact[0] + Math.cos(angle) * distance,
          impact[1] + Math.sin(angle) * distance,
        ];
        line(at(radius * 0.77), at(radius * 1.17), '#ad2044', 2.4);
      }
      ctx.restore();
    } else if (
      action === 'success' &&
      latestHit !== null &&
      actionFrame >= latestHit &&
      actionFrame < latestHit + 8
    ) {
      circle(impact, (enemy.r + (actionFrame - latestHit) * 0.14) * scale, '#ac3e551e', '#ac3e55');
    }
    const swing = sample.counter?.swing;
    if (swing) {
      for (let i = 1; i < swing.length; i++) {
        line(
          screen(swing[i - 1]),
          screen(swing[i]),
          sample.counter.active ? '#9b2948' : '#c98798',
          5
        );
      }
    }
    for (const wall of now.walls) circle(screen(wall), wall.r * scale, '#59616c', '#30343a');
    if (now.directAge !== null && now.directAge < 9) {
      const at = {
        x: enemy.x + Math.sin(enemy.yaw) * (enemy.r + 1.15),
        z: enemy.z + Math.cos(enemy.yaw) * (enemy.r + 1.15),
      };
      circle(screen(at), 1.08 * scale, '#f0b96b50', '#b16724');
    }
    const side = actor.x > enemy.x ? -1 : 1;
    pawn(enemy, enemy.r, '#818c99', enemy.y > 10 ? '공격자 · 공중' : '공격자', 1, -side);
    if (now.ally) pawn(now.ally, actorRadius, '#577b86', '교대 캐릭터');
    pawn(
      actor,
      actorRadius,
      now.damageFlash ? '#e91f27' : '#b75267',
      '아코',
      staging?.bodyOpacity ?? 1,
      side
    );
    if (final?.shot) {
      line(screen(final.shot.origin), screen(final.shot.point), '#ad2044', 2);
      circle(screen(final.shot.point), 0.36 * scale, '#ad2044', '#80203a');
    }
    if (final?.id === 'melee.4' && sample.form?.active && sample.form.type === 'fan') {
      const path = ringPoints(sample.form).map(screen);
      ctx.beginPath();
      ctx.moveTo(...path[0]);
      for (const pt of path.slice(1)) ctx.lineTo(...pt);
      ctx.closePath();
      ctx.fillStyle = '#b2184320';
      ctx.fill();
      ctx.strokeStyle = '#9b2948';
      ctx.stroke();
    }
    const launch3 = sample.counter?.projectile ?? now.followFlight;
    if (launch3) {
      const { launch, point } = launch3;
      line(screen(launch), screen(point), '#ad2044', 2);
      circle(screen(point), 0.36 * scale, '#ad2044', '#80203a');
    }
    const flight = projectile ?? sample.blink?.projectile;
    if (flight) {
      const point = screen(flight.center),
        origin = screen(flight.launch);
      line(
        point.map((n, i) => n + (origin[i] - n) * 0.22),
        point,
        '#b96c28',
        3
      );
      circle(point, flight.radius * scale, '#efc085', '#985522');
    }
  };
}

function outcomeText(now, mobile) {
  if (now.fourth) return now.fourth.hitAt != null ? '일반 공격 4타 적중' : '일반 공격 4타';
  if (now.following && now.canFollow) return '일반 공격으로 4타 연계';
  if (now.followHitAt !== null)
    return now.followKind === 'ranged'
      ? '원거리 후속 투사체가 적중했습니다.'
      : '근거리 후속 공격이 적중했습니다.';
  if (now.followReleasedAt !== null) return '원거리 후속 투사체가 날아갑니다.';
  if (now.following)
    return now.followKind === 'ranged'
      ? '원거리 후속 공격 중입니다.'
      : '근거리 후속 공격 중입니다.';
  if (now.allyActive && now.action === 'blink')
    return '교대 캐릭터를 조작합니다. 아코는 반격 대기를 이어갑니다.';
  if (now.phase === 'pursuit') return '공격자가 이동해 마지막 유효 좌표를 확인합니다.';
  if (now.retainedEnemy && now.hitAt === null && now.action === 'success')
    return '마지막 유효 좌표에서 반격합니다.';
  if (now.phase === 'air') return '공중에서 회피하면 일반 회피가 나옵니다.';
  switch (now.outcome) {
    case 'dodge':
      return now.enemyPhase === 'miss'
        ? '일반 회피로 투사체를 피했습니다.'
        : '일반 회피를 사용했습니다.';
    case 'cancel':
      return '방향 입력으로 대기를 취소했습니다.';
    case 'expiryCancel':
      return '만료 연기를 취소했습니다.';
    case 'refresh':
      return '같은 A/B 상태로 반격 대기를 갱신했습니다.';
    case 'empty':
      return '회피는 1초마다 1회씩 최대 ' + maxDodgeStacks + '회까지 회복됩니다.';
    case 'expiry':
      return '공격이 닿지 않아 만료 연기로 이어졌어요.';
    case 'success':
      return now.hitAt === null
        ? now.contactAt +
            'f에 공격을 받아냈습니다. ' +
            {
              rear: '공격자 뒤',
              front: '공격자 앞',
              left: '공격자 측면',
              right: '공격자 측면',
              ground: '공격자 직하단',
              stay: '현재 위치',
            }[now.returnPath] +
            '에서 반격합니다.'
        : now.canFollow
          ? mobile
            ? '자동 반격 적중. 공격 버튼으로 후속 공격을 연결하세요.'
            : '자동 반격 적중. 좌클릭으로 후속 공격을 연결하세요.'
          : '자동 반격이 적중했습니다.';
    case 'contact':
      return '투사체가 아코에게 닿았어요.';
    default:
      if (now.shot)
        return mobile
          ? '이동 없이 회피를 누르면 반격을 준비합니다.'
          : '이동 키 없이 Shift 또는 우클릭으로 반격을 준비하세요.';
      if (now.projectile) return '투사체가 날아오고 있어요.';
      if (now.phase === 'waiting') return '투사체가 닿으면 적 뒤로 이동해 자동으로 반격합니다.';
      return '적의 조준 예고를 보고 회피하세요.';
  }
}

function mount(root) {
  const life = new ControllerLife();
  const feedback = new AbortController();
  life.add(() => feedback.abort());
  gateFeedback(root, feedback.signal, {
    locked: () => root.dataset.ready !== 'true',
    enabledKey: (e) => directionKeys.has(e.code) || actions.has(e.code),
    button:
      '[data-practice-start],[data-practice-field],[data-input],.blink-touch-launch,[data-touch-action]',
    target: (button) => button ?? root.querySelector('[data-practice-loading]'),
  });
  const attempts = new AttemptStore();
  const field = root.querySelector('[data-practice-field]');
  let canvas3d = root.querySelector('[data-practice-3d]');
  const template = canvas3d.cloneNode(false);
  const canvasTop = root.querySelector('[data-practice-top]');
  const button3d = root.querySelector('[data-practice-view="3d"]');
  const buttonTop = root.querySelector('[data-practice-view="top"]');
  const buff = root.querySelector('[data-practice-buff]');
  const lock = root.querySelector('[data-practice-lock]');
  const phase = root.querySelector('[data-practice-phase]');
  const result = root.querySelector('[data-practice-result]');
  const clock = root.querySelector('[data-practice-clock]');
  const threat = root.querySelector('[data-practice-threat]');
  const loading = root.querySelector('[data-practice-loading]');
  const attackButton = root.querySelector('[data-input="attack"]');
  const swapButton = root.querySelector('[data-input="swap"]');
  const stacks = root.querySelector('[data-practice-stacks]');
  const modeSelect = root.querySelector('[data-practice-mode]');
  const scenarioSelect = root.querySelector('[data-practice-scenario]');
  const allyLegend = root.querySelector('[data-practice-ally-legend]');
  const drawTop = makeTopPainter(canvasTop);
  root.querySelector('.blink-practice-controls-title small').textContent = 'WASD';
  field.setAttribute(
    'aria-label',
    '전투 화면. WASD로 이동, Shift 또는 우클릭으로 회피, Space로 점프, 2로 교대합니다. 자동 반격 뒤 좌클릭으로 후속 공격을 연결합니다. PC에서는 화면을 클릭해 확대하고 Esc로 지면에 돌아갑니다. 3D에서 마우스로 시점 회전, 휠로 거리 조절, T로 적 고정, C로 시점을 복귀합니다.'
  );
  for (const [action, hint] of Object.entries(actionHints)) {
    const button = root.querySelector('[data-input="' + action + '"]');
    const key = button.querySelector('kbd') ?? button.appendChild(document.createElement('kbd'));
    key.textContent = hint;
  }
  root.querySelector('.blink-practice-tip').textContent =
    '반격 대기 중 회피를 다시 누르면 갱신되고, 이동하면 취소됩니다. 자동 반격 뒤 좌클릭으로 후속 공격을 연결할 수 있습니다.';

  const controls = new PracticeInput(
    () => touch?.takeDirection(),
    () => (display === '3d' ? view?.camera.matrixWorld.elements : null)
  );
  const { keyboard, pointers, actions: pressed } = controls;
  const session = new PracticeSession(createPractice(), controls, attempts, practiceFps);
  let frameId = 0,
    isVisible = false,
    isDirty = true;
  let view,
    rendering,
    viewport,
    touch,
    review,
    film,
    display = 'loading',
    prefers3d = true;
  let isRunning = false;
  const start = document.createElement('button');
  start.type = 'button';
  start.dataset.practiceStart = '';
  start.textContent = '시작';
  button3d.before(start);
  const inputs = [start, button3d, buttonTop, ...root.querySelectorAll('[data-input]')];
  let orbit;

  function show(kind) {
    if (kind !== 'loading' && !available()) return;
    display = kind;
    orbit?.sync(kind === '3d');
    root.dataset.renderer = kind;
    canvas3d.hidden = kind !== '3d';
    canvasTop.hidden = kind !== 'top';
    loading.hidden = kind !== 'loading';
    threat.hidden = kind === 'loading';
    button3d.setAttribute('aria-pressed', String(kind !== 'top'));
    buttonTop.setAttribute('aria-pressed', String(kind === 'top'));
    isDirty = true;
    wake();
  }

  function text(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }

  function render() {
    if (!available()) return;
    const sample = session.present();
    try {
      if (display === '3d') {
        view.paint(sample);
      } else drawTop(sample);
      view.check();
    } catch {
      gate.invalidate();
      return;
    }
    const now = sample.practice;
    Object.assign(root.dataset, {
      phase: now.phase,
      result: now.outcome,
      frame: String(now.blinkFrame ?? now.actionFrame),
      actorX: now.actor.x.toFixed(3),
      actorZ: now.actor.z.toFixed(3),
      actorYaw: now.actor.yaw.toFixed(4),
      enemyX: now.enemy.x.toFixed(3),
      enemyZ: now.enemy.z.toFixed(3),
      enemyYaw: now.enemy.yaw.toFixed(4),
      contactFrame: String(now.contactAt ?? ''),
      hitFrame: String(now.hitAt ?? ''),
      projectile: String(Boolean(now.projectile)),
      simulationTick: String(now.tick),
      enemyPhase: now.enemyPhase,
      projectileAge: String(now.projectile?.age ?? ''),
      damageFlash: String(now.damageFlash),
      damageActive: String(now.damageActive),
      stacks: String(now.dodgeStacks),
      refreshCount: String(now.refreshCount),
      branch: String(now.branch),
      airborne: String(now.airborne),
      allied: String(now.allyActive),
      scenario: now.scenario,
      arrival: now.returnPath ?? '',
      releaseFrame: String(now.followReleasedAt ?? ''),
      followKind: now.followKind ?? '',
      followStep: String(now.fourth ? 4 : now.following ? 3 : 0),
      fourthHit: String(now.fourth?.hitAt ?? ''),
      attackCount: String(now.attackCount),
      following: String(now.following),
      followHitFrame: String(now.followHitAt ?? ''),
    });
    const counterPhase = now.fourth
      ? now.followKind === 'ranged'
        ? '원거리 일반 공격 4타'
        : '근거리 일반 공격 4타'
      : now.following
        ? now.followKind === 'ranged'
          ? '원거리 회피 반격 · 3타'
          : '근거리 회피 반격 · 3타'
        : now.hitAt !== null
          ? '혈액구 파열 · 반격'
          : '왼손으로 포획';
    const branchName = now.branch === 0 ? 'A' : 'B';
    const branchPhase = now.phase === 'waiting' || now.phase === 'expiry';
    text(
      phase,
      now.action === 'success'
        ? counterPhase
        : phaseNames[now.phase] + (branchPhase ? ' · ' + branchName : '')
    );
    text(stacks, now.dodgeStacks + ' / ' + maxDodgeStacks);
    modeSelect.disabled = now.action === 'success' || now.action === 'return';
    swapButton.disabled = !now.canSwap;
    allyLegend.hidden = !now.allyActive;
    text(
      clock,
      now.action === 'idle'
        ? '—'
        : now.phase === 'waiting'
          ? '남은 ' + now.remaining + 'f'
          : now.actionFrame + 'f'
    );
    const notice = isRunning
      ? outcomeText(now, touch?.isOpen())
      : '시작하거나 이동·회피를 입력하면 전투가 진행됩니다.';
    text(result, notice);
    orbit?.paintHud(phase.textContent, clock.textContent, stacks.textContent, notice);
    touch?.paint({ now, kind: display, canView3d: Boolean(view), result: notice });
    threat.dataset.state = now.enemyPhase;
    text(threat, enemyNames[now.enemyPhase]);
    attackButton.disabled = !now.canFollow;
    field.dataset.follow = String(now.canFollow);
    for (const chip of [buff, lock]) chip.dataset.active = String(now.buff);
    review?.sync(now);
  }

  function available() {
    if (!gate.ready || !view) return false;
    try {
      view.check();
      return true;
    } catch {
      gate.invalidate();
      return false;
    }
  }
  function stop() {
    isRunning = false;
    root.dataset.running = 'false';
    start.hidden = false;
    start.textContent = session.snapshot().tick ? '재개' : '시작';
    cancelAnimationFrame(frameId);
    frameId = 0;
    session.suspend();
    clearKeys();
  }
  function begin() {
    if (!available() || !playable()) return false;
    isRunning = true;
    root.dataset.running = 'true';
    start.hidden = true;
    session.resume();
    isDirty = true;
    wake();
    return true;
  }
  const early =
    allowsWorker() &&
    !navigator.connection?.saveData &&
    (navigator.deviceMemory ?? 8) >= 4 &&
    (navigator.hardwareConcurrency ?? 4) >= 4;
  let isInline = false;
  const gate = preparation(life, root, {
    async prepare(current) {
      const phase = (name) => {
        if (current()) root.dataset.warmPhase = name;
      };
      const scene = (rendering = launchPractice(canvas3d, {
        threaded: !isInline && allowsWorker(),
        current,
        phase,
        activateFallback() {
          isInline = true;
          if (!isVisible && !opened())
            queueMicrotask(() => {
              if (current() && !isVisible && !opened()) {
                isPrimed = false;
                gate.pause();
              }
            });
        },
        invalidate() {
          if (current()) gate.invalidate();
        },
        apply(camera, now) {
          if (!film?.open) orbit.apply(camera, now);
        },
      }));
      await Promise.all([scene.load(), touch?.prepare(current)]);
      if (!current()) return;
      const resize = () => {
        if (!current()) return;
        const { clientWidth: w, clientHeight: h } = field;
        if (w && h && !film?.open) scene.resize(w, h, touch?.isOpen() || orbit?.expanded());
        isDirty = true;
        wake();
      };
      resize();
      const sample = session.present();
      await scene.first(sample);
      if (!current()) return;
      scene.check();
      phase('ready');
      drawTop(sample);
      viewport = new ResizeObserver(resize);
      viewport.observe(field);
    },
    retire() {
      root.dataset.warmPhase = 'away';
      viewport?.disconnect();
      viewport = null;
      view = null;
      if (rendering) {
        const replacement = template.cloneNode(false);
        canvas3d.replaceWith(replacement);
        canvas3d = replacement;
        rendering.dispose();
        rendering = null;
      }
    },
    display(state) {
      const ready = state === 'ready';
      if (!ready)
        root.dataset.readerGeneration = String(1 + Number(root.dataset.readerGeneration || 0));
      for (const input of inputs) input.disabled = !ready;
      touch?.setReady(ready, loadingText[state]);
      if (!ready) {
        stop();
        film?.setReady(false, loadingText[state]);
        show('loading');
        text(loading, loadingText[state]);
        text(result, loadingText[state]);
        orbit?.paintHud(
          phase.textContent,
          clock.textContent,
          stacks.textContent,
          loadingText[state]
        );
        return;
      }
      view = rendering;
      show(prefers3d ? '3d' : 'top');
      render();
      if (available()) film?.setReady(true);
    },
  });

  function animated(now) {
    return (
      now.action !== 'idle' ||
      Boolean(now.shot || now.projectile) ||
      now.moving ||
      now.damageActive ||
      now.airborne ||
      now.allyActive ||
      (now.directAge !== null && now.directAge < 10)
    );
  }

  function playable() {
    return (
      !life.disposed &&
      !document.hidden &&
      !film?.open &&
      (touch ? touch.isOpen() : isVisible || orbit?.expanded())
    );
  }

  function wake() {
    if (gate.ready && playable() && display !== 'loading' && !frameId && (isRunning || isDirty))
      frameId = requestAnimationFrame(update);
  }

  function update(time) {
    frameId = 0;
    if (!playable() || !available()) {
      stop();
      return;
    }
    const before = session.snapshot();
    const steps = isRunning ? session.advance(time) : 0;
    const now = session.snapshot();
    if (steps) root.dataset.simulationTick = String(now.tick);
    if (
      isDirty ||
      (steps &&
        (animated(before) ||
          animated(now) ||
          (display === '3d' && orbit.settling()) ||
          before.enemyPhase !== now.enemyPhase ||
          before.dodgeStacks !== now.dodgeStacks ||
          before.outcome !== now.outcome))
    ) {
      render();
      isDirty = false;
    }
    wake();
  }

  function clearKeys() {
    controls.clear();
    touch?.clearInput();
    orbit?.leave();
    orbit?.release();
    for (const button of root.querySelectorAll('[data-pressed]')) delete button.dataset.pressed;
    isDirty = true;
    wake();
  }

  function command(key) {
    if (!available() || !playable()) return;
    if (key === 'reset') {
      clearKeys();
      review.clear();
      session.reset();
      orbit.reset();
      orbit.sync(display === '3d');
      isDirty = true;
    } else if (begin()) pressed.add(key);
    wake();
  }

  life.add(
    inputRouter.bind('practice', (event) => {
      if (!playable() || film?.open || event.defaultPrevented) return;
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest?.('select,input,textarea,[contenteditable=true]')
      )
        return;
      if (!root.contains(event.target)) {
        if (!isVisible || event.target !== document.body) return;
        const bounds = root.getBoundingClientRect();
        if (bounds.top > innerHeight / 2 || bounds.bottom <= innerHeight / 2) return;
      }
      if (!available() || event.repeat) {
        if (directionKeys.has(event.code) || actions.has(event.code)) event.preventDefault();
        return;
      }
      if (
        (event.code === 'KeyT' || event.code === 'KeyC') &&
        !event.repeat &&
        orbit.key(event.code)
      ) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const movement = directionKeys.get(event.code);
      const action = actions.get(event.code);
      if (display === 'loading' || (!movement && !action)) return;
      // Space on a focused button retains its native keyboard action.
      if (event.code === 'Space' && event.target.closest?.('button,a,[role=button]')) return;
      event.preventDefault();
      event.stopPropagation();
      if (movement && begin()) {
        keyboard.set(event.code, movement);
        if (!event.repeat) controls.tap = movement;
        wake();
      }
      if (action && !event.repeat) command(action);
    })
  );
  life.on(window, 'keyup', (event) => keyboard.delete(event.code), true);
  life.on(window, 'blur', clearKeys);
  life.on(document, 'reader:cancel-gesture', clearKeys);
  life.on(root, 'pointercancel', clearKeys, true);
  life.on(document, 'visibilitychange', () => {
    syncVisibility();
    if (!document.hidden) schedule();
  });
  life.on(root, 'focusout', (event) => {
    if (!root.contains(event.relatedTarget)) clearKeys();
  });
  life.on(field, 'pointerdown', (event) => {
    if (event.target.closest('button') || !available()) return;
    field.focus({ preventScroll: true });
    if (event.button !== 2 || event.pointerType !== 'mouse') return;
    event.preventDefault();
    command('evade');
  });
  life.on(field, 'contextmenu', (event) => event.preventDefault());
  // Camera capture consumes the first desktop click to expand the field.
  // It is still a fresh explicit start when the scene is ready.
  life.on(
    field,
    'click',
    (event) => {
      if (event.button === 0 && !event.target.closest('button') && !touch && !isRunning) begin();
    },
    true
  );
  life.on(field, 'click', (event) => {
    if (event.button === 0) command('attack');
  });
  life.on(start, 'click', begin);
  life.on(button3d, 'click', () => {
    prefers3d = true;
    show('3d');
  });
  life.on(buttonTop, 'click', () => {
    prefers3d = false;
    show('top');
  });
  life.on(modeSelect, 'change', () => {
    session.setMode(modeSelect.value);
    isDirty = true;
    wake();
  });
  life.on(scenarioSelect, 'change', () => {
    clearKeys();
    review.clear();
    orbit.reset();
    orbit.sync(display === '3d');
    session.reset(scenarioSelect.value);
  });

  for (const button of root.querySelectorAll('[data-input]')) {
    const input = button.dataset.input;
    if (['forward', 'back', 'left', 'right'].includes(input)) {
      life.on(button, 'pointerdown', (event) => {
        if (event.button !== 0 || !begin()) return;
        event.preventDefault();
        event.stopPropagation();
        field.focus({ preventScroll: true });
        button.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, input);
        controls.tap = input;
        button.dataset.pressed = 'true';
        wake();
      });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        life.on(button, end, (event) => {
          pointers.delete(event.pointerId);
          if (![...pointers.values()].includes(input)) delete button.dataset.pressed;
        });
      }
      life.on(button, 'click', (event) => {
        if (event.detail !== 0 || !begin()) return;
        controls.tap = input;
        wake();
      });
    } else {
      // Pointer-down permits a simultaneous direction hold on the touch controls.
      life.on(button, 'pointerdown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        field.focus({ preventScroll: true });
        if (!button.disabled) command(input);
      });
      life.on(button, 'click', (event) => {
        if (event.detail === 0) command(input);
      });
    }
  }

  // Preparation must never make an off-screen exercise take inputs or advance time.
  let isPrimed = false,
    wasVisited = false,
    release,
    startTimer,
    idleTicket;
  const opened = () => touch?.isOpen() || orbit?.expanded() || film?.open;
  function syncVisibility() {
    clearTimeout(release);
    if (document.hidden || life.disposed) {
      isPrimed = false;
      gate.pause();
      return;
    }
    if (isVisible || opened()) {
      wasVisited = true;
      gate.resume();
      return;
    }
    if (isRunning || frameId) stop();
    if (isPrimed && !wasVisited) {
      gate.resume();
      return;
    }
    if (wasVisited)
      release = setTimeout(() => {
        if (!isVisible && !opened() && !life.disposed) {
          isPrimed = false;
          gate.pause();
        }
      }, 15000);
  }
  function prime() {
    if (!early || isInline || life.disposed || document.hidden || !root.isConnected) return;
    isPrimed = true;
    clearTimeout(startTimer);
    clearTimeout(release);
    gate.resume();
  }
  function schedule() {
    clearTimeout(startTimer);
    if (idleTicket != null) window.cancelIdleCallback?.(idleTicket);
    if (!early || document.hidden || life.disposed) return;
    // Let the reader's existing previews finish their GPU work first.
    // A direct visit or approach always bypasses the background deadline.
    const by = performance.now() + 5000;
    function next() {
      if (isPrimed || wasVisited || life.disposed || document.hidden) return;
      const combat = document.querySelector('.lab-game');
      const cycle = document.querySelector('#slide-p2-c .ako-live-sheet');
      if (
        performance.now() < by &&
        ((combat && combat.dataset.ready !== 'true') ||
          (cycle && cycle.dataset.preparation === 'loading'))
      ) {
        startTimer = setTimeout(next, 120);
        return;
      }
      if (window.requestIdleCallback) idleTicket = requestIdleCallback(prime, { timeout: 600 });
      else prime();
    }
    startTimer = setTimeout(next, 350);
  }
  life.observe(
    new IntersectionObserver(
      (entries) => {
        isVisible = entries.at(-1).intersectionRatio >= 0.2;
        syncVisibility();
      },
      { threshold: [0, 0.2] }
    ),
    root
  );
  life.observe(
    new IntersectionObserver(
      (entries) => {
        if (entries.at(-1).isIntersecting) prime();
        else if (wasVisited && !isVisible) syncVisibility();
      },
      { rootMargin: '300%' }
    ),
    root
  );
  life.on(window, 'pagehide', (event) => {
    if (event.persisted) {
      clearTimeout(release);
      isPrimed = false;
      gate.pause();
    }
  });
  life.on(window, 'pageshow', (event) => {
    if (event.persisted) {
      syncVisibility();
      schedule();
    }
  });
  life.add(() => {
    clearTimeout(release);
    clearTimeout(startTimer);
    if (idleTicket != null) window.cancelIdleCallback?.(idleTicket);
  });
  touch = mountTouchPractice({
    life,
    root,
    field,
    command,
    onInput: begin,
    onOpen() {
      clearKeys();
      if (begin()) render();
    },
    onClose() {
      stop();
      syncVisibility();
      render();
    },
    showView(kind) {
      prefers3d = kind === '3d';
      show(kind);
      render();
    },
  });
  orbit = mountCamera({
    life,
    root,
    field,
    clearInput: clearKeys,
    active: () => display === '3d' && Boolean(view) && playable(),
    invalidate() {
      isDirty = true;
      wake();
    },
  });
  let replayTop;
  film = replayDialog({
    life,
    can3d: () => Boolean(view),
    initial3d: () => display === '3d',
    block() {
      stop();
      document.dispatchEvent(new Event('ako:pause-blink-spec'));
    },
    paint(canvas, state, three) {
      const sample = session.present(state);
      if (three && view) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        if (w && h) {
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          view.replay(sample, canvas, w, h);
        }
      } else {
        replayTop ??= makeTopPainter(canvas);
        replayTop(sample);
      }
      if (state.damageActive) return '피격';
      if (state.outcome === 'cancel') return '방향 입력 · 대기 취소';
      if (state.outcome === 'expiryCancel') return '만료 연기 취소';
      if (state.action === 'success') {
        const part =
          state.followHitAt !== null
            ? '후속 적중'
            : state.followReleasedAt !== null
              ? '투사체 발사'
              : state.following
                ? '후속 공격'
                : state.hitAt !== null
                  ? '반격 적중'
                  : state.retainedEnemy
                    ? '마지막 좌표 추적'
                    : '반격';
        return part + ' · ' + state.actionFrame + 'f';
      }
      return (
        phaseNames[state.phase] +
        (state.action === 'idle' ? '' : ' · ' + state.actionFrame + 'f') +
        (state.allyActive ? ' · 교대' : '')
      );
    },
    release() {
      clearKeys();
      if (view && field.clientWidth && field.clientHeight) {
        view.resize(field.clientWidth, field.clientHeight, touch?.isOpen() || orbit?.expanded());
        if (display === '3d') render();
      }
      session.suspend();
      isDirty = true;
      syncVisibility();
      wake();
    },
  });
  review = mountReview(root, {
    life,
    log: attempts,
    replay: (r, fromHistory) => {
      const ready = available();
      if (!ready && !fromHistory) return;
      film.launch(r, ready);
      if (!ready) syncVisibility();
    },
  });
  life.add(gate.pause);
  Object.assign(root.dataset, {
    simulationTick: '0',
    attackCount: '0',
    frame: '0',
    scenario: scenarioSelect.value,
    phase: 'idle',
  });
  review.sync(session.snapshot());
  gate.pause();
  schedule();
}

const prototype = document.getElementById('slide-blink-practice');
if (prototype) mount(prototype);
