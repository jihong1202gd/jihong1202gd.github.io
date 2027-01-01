import { $ } from '/docs/ako/solo/ui.429b6f0605e62cbe.js';
import { createCombat } from '/docs/ako/combat/index.c72d2a63781ad17d.js';
import { layoutHelp } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';

export const menuNeeds = {
  reads: [
    'arena', 'body', 'data', 'isReady', 'mode', 'pause', 'portrait', 'reduced', 'scene',
    'text',
  ],
  writes: ['isMenu', 'menuFrame', 'menuTick'],
};

// The settings before a fight and the resting Ako behind them.
export function createMenu(desk) {
  const settings = { stance: 'melee', enemy: 'auto', targets: 'one', resources: 'full' };
  const options = [
    ['stance', '시작 태세', { melee: '근거리', ranged: '원거리' }],
    ['enemy', '적 행동', { still: '정지', auto: '자동 공격' }],
    ['targets', '표적 배치', { one: '단일', many: '다중', blink: '블링크' }],
    ['resources', '시작 자원', { basic: '기본', full: '충전', cycle: '출전' }],
  ];
  function updateDetails(option) {
    const mobile = desk.body.classList.contains('touch'),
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
    desk.text('context', msg);
  }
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
        if (desk.mode !== 'home') return;
        settings[name] = value;
        for (const el of row.querySelectorAll('button')) el.setAttribute('aria-pressed', el === b);
        updateDetails(name);
        if (desk.arena && name === 'stance') preview();
      };
      row.lastChild.append(b);
    }
    $('options').append(row);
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
  function help(open) {
    if (open && desk.mode === 'play') desk.pause();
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
  let demo,
    menuLast = 0;
  function preview(animate = true) {
    cancelAnimationFrame(desk.menuFrame);
    desk.isMenu = true;
    desk.arena.clear();
    demo = createCombat(desk.data, {
      auto: false,
      stance: settings.stance,
      enemies: [{ id: 'A', x: 0, z: 4, h: 1.9 }],
    });
    desk.menuTick = 0;
    menuLast = 0;
    drawMenu(performance.now() + 34, animate);
  }
  function drawMenu(now, animate = true) {
    if (desk.mode !== 'home' || !desk.isMenu || !demo || desk.portrait.matches || document.hidden || !$('manual').hidden) return;
    if (now - menuLast >= 33) {
      menuLast = now;
      desk.menuTick += 2;
      demo.session.step();
      desk.scene(demo.session.step());
    }
    if (animate && !desk.reduced) desk.menuFrame = requestAnimationFrame(drawMenu);
  }
  function syncMenu() {
    if (desk.mode !== 'home' || !desk.isMenu || !demo) return;
    cancelAnimationFrame(desk.menuFrame);
    drawMenu(performance.now() + 34, desk.isReady);
  }
  return { updateDetails, gameOptions, help, preview, syncMenu };
}
