import { $ } from '/docs/ako/solo/ui.429b6f0605e62cbe.js';
import { positionLabel, timeToContact, attackerName, challenger } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';

export const practiceHudNeeds = {
  reads: [
    'body', 'buttons', 'data', 'field', 'flag', 'gait', 'latest', 'members', 'nHits',
    'nHurt', 'pinned', 'press', 'put', 'show', 'text', 'title', 'waiting',
  ],
  writes: ['report', 'toastUntil'],
};

// Everything the player reads during the fight.
export function createPracticeHud(desk) {
  desk.report = undefined;
  function drillEvent(s, e) {
    if (e.type === 'blink-success') {
      desk.report = {
        id: e.target,
        start: s.tick,
        arrival: positionLabel[e.kind],
        retained: e.retained,
        distance: e.distance,
      };
    }
    if (e.type === 'strike' && e.id === 'blink.success' && desk.report && e.target === desk.report.id)
      desk.report.hit = s.tick - desk.report.start;
  }
  function trialStatus(s) {
    const tag = $('trial-label');
    const p = s.combat.motion;
    const active = s.blink && desk.report && s.blink.at === desk.report.start && s.tick - desk.report.start < 130;
    const source = s.shots[0]?.owner ?? s.telegraphs.find((t) => t.aim)?.id;
    const foe = s.enemies.find((e) => e.id === source) ?? challenger(s.enemies, s.actor);
    desk.show(tag, s.drill === 'blink' || active || !!s.pursuit);
    if (tag.hidden) return;
    const d = foe ? Math.hypot(foe.x - s.actor.x, foe.z - s.actor.z) : 0;
    let label = (foe?.id ?? '') + ' · ' + (foe ? attackerName(foe) : '표적 없음');
    let status = foe?.y > 10 ? '고도 ' + foe.y + ' m' : d.toFixed(1) + ' m';
    if (s.pursuit) {
      label = s.pursuit.id + ' · 대상 이탈';
      status = '마지막 위치 확인 중';
    } else if (active) {
      label = desk.report.id + ' · ' + desk.report.distance.toFixed(1) + ' m';
      status =
        desk.report.arrival +
        ' · ' +
        (desk.report.retained
          ? '대상 이탈'
          : desk.report.hit != null
            ? desk.report.hit + 'F 적중'
            : p?.frame >= 12
              ? '압축'
              : '포획');
    } else if (p?.id === 'blink') status = '블링크 대기 · ' + p.frame + 'F';
    else if (p?.id === 'blink.expiry') status = '대기 만료';
    desk.text('lesson-label', label);
    desk.text('lesson-status', status);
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
          ? desk.body.classList.contains('touch')
            ? '지금 회피'
            : '지금 회피  ·  우클릭 / Shift'
          : wind.length
            ? '적 조준 중'
            : '투사체 접근 중';
    desk.show(
      threat,
      warning && !s.combat.resources.invulnerable && !s.pursuit && motion?.id !== 'blink.success'
    );
    desk.flag(threat, 'urgent', urgent);
    if (warning) desk.text('threat', txt);
    trialStatus(s);
  }
  function toast(t, good = false, frames = 43) {
    desk.text('event', t);
    desk.flag($('event'), 'good', good);
    desk.toastUntil = (desk.latest?.tick || 0) + frames;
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
  const drops = [...document.querySelectorAll('.drops i')];
  const cueBar = $('chain'),
    opening = $('opening'),
    threat = $('threat');
  function cue(s) {
    const a = s.action,
      prev = a?.id ?? s.link,
      id = s.pending?.id;
    const spec = desk.data.actions[prev],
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
    desk.text('cue', id ? label + ' 예약' : available ? '다음 공격  ·  ' + label : '반격 준비');
    opening.style.width = (follow ? 100 * (1 - from / spec.cancel) : 0).toFixed(1) + '%';
    const elapsed = restart == null ? (a?.frame ?? length) : s.tick - restart;
    $('tick').style.transform = 'scaleX(' + Math.min(1, elapsed / length) + ')';
    desk.flag(cueBar, 'open', !!id || (follow && available));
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
    desk.flag(ring.parentElement, 'charged', value >= cap);
    ring.parentElement.title = ring.getAttribute('aria-label') + ' ' + label + ' / ' + cap;
  }
  function hud(s) {
    const { motion, outgoing, resources: r, party, stance } = s.combat,
      active = s.owner === 'ako',
      touch = desk.body.classList.contains('touch');
    const stanceName = r.enhanced
      ? '강화 ' + (r.remaining / 60).toFixed(1) + '초'
      : stance === 'ranged'
        ? '원거리'
        : '근거리';
    const foe =
      s.enemies.find((e) => e.id === (desk.pinned ?? motion?.target)) ??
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
    desk.text('owner', desk.title[s.owner]);
    desk.text(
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
                        : desk.waiting?.special
                          ? '특수 대기'
                          : desk.gait.stride.weight > 0.12
                            ? '이동'
                            : '대기';
    desk.text('ability', action);
    desk.text('hits', desk.nHits);
    desk.text('damage', desk.nHurt);
    const gauge = party.concerto[s.owner];
    meter(energyRing, r.energy, desk.data.resources.liberationCost);
    meter(concertoRing, gauge, desk.data.resources.concertoCap);
    if (circuit.getAttribute('aria-valuenow') !== String(r.drops))
      circuit.setAttribute('aria-valuenow', String(r.drops));
    desk.text('stock', s.charges + '/2');
    desk.flag(desk.buttons.evade, 'charges', s.charges);
    drops.forEach((d, i) => d.classList.toggle('on', i < r.drops));
    $('hud').classList.toggle('hurt', s.flashUntil > s.combatTick);
    desk.show($('event'), s.tick < desk.toastUntil);
    signal(s, active, motion);
    const go = cue(s);
    for (let i = 0; i < desk.members.length; i++) {
      const b = desk.buttons['party' + (i + 1)];
      b.hidden = desk.members[i] === s.owner;
      b.disabled = !!(i === 0 && party.akoBusy && !active);
    }
    for (const k of ['attack', 'skill', 'liberation', 'evade']) {
      const b = desk.buttons[k],
        cd = r.cooldowns[k] || 0;
      const dim =
        !active ||
        cd > 0 ||
        (k === 'liberation' && r.energy < 100) ||
        (k === 'evade' && s.charges === 0);
      desk.flag(b, 'dim', dim);
      desk.flag(b, 'cooling', cd > 0);
      desk.flag(b, 'active', !dim && (k === 'liberation' || (k === 'attack' && (go || r.enhanced))));
      desk.put(b.querySelector('output'), cd ? (cd / 60).toFixed(1) : '');
    }
    desk.put(desk.buttons.evade.querySelector('em'), '회피 ' + s.charges + '/2');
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
                : motion && !desk.pinned
                  ? 'WASD · 다음 타 방향　휠 클릭 · 고정'
                  : desk.pinned
                    ? 'WASD · 표적 주위 이동　휠 길게 · 고정 해제'
                    : '좌클릭 · 공격　길게 · 태세 전환';
    desk.text(
      'tips',
      desk.field.dataset.mouseLook === 'retry'
        ? '마우스 잠금 재시도 · 전투 화면 클릭'
        : desk.field.dataset.mouseLook === 'free'
          ? '잠금 불가 · Esc로 멈춘 뒤 다시 시작'
          : hint
    );
  }
  function feedback(k) {
    const b = desk.buttons[k];
    if (!b) return;
    desk.flag(b, 'push', true);
    clearTimeout(desk.press.get(k));
    desk.press.set(
      k,
      setTimeout(() => desk.flag(b, 'push', false), 124)
    );
  }
  return { drillEvent, toast, hud, feedback };
}
