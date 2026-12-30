import { pages } from '/docs/ako/render-events.dbd3e34837dfdbf5.js';
import { ease, enemiesAt, frameState, storyboardState, modesFor } from '/docs/ako/geometry.055ec6dfa0640f65.js';

const chapterNames = [
  '아코 변주',
  '공명 스킬',
  '일반 공격 1–5타',
  '공명 해방',
  '강화 일반 공격',
  '벨리나 교대',
];
const [entry, skill, basic, liberation, special, exit] = chapterNames.keys();
const modeFor = (page, id = 'normal') =>
  modesFor(pages[page]).find((m) => m.id === id) ?? modesFor(pages[page])[0];
const step = (page, id, duration, label, chapter = basic) => ({
  page,
  id,
  duration,
  label,
  chapter,
});
const short = ['1타', '2타', '3타', '4타', '5타'];
const cancelAt = (page, attack = -1) => pages[page].attacks.at(attack).cancel;

function basics(kind, count, finish) {
  if (kind === 'melee')
    return short.slice(0, count).map((label, i) => {
      const page = 21 + i;
      return step(
        page,
        'normal',
        finish && i === count - 1 ? pages[page].end : cancelAt(page),
        label
      );
    });
  if (count === 1)
    return [step(26, 'solo', finish ? modeFor(26, 'solo').end : cancelAt(26, 0), '1타')];
  const result = [
    step(26, 'normal', finish && count === 2 ? modeFor(26).end : cancelAt(26), '1–2타'),
  ];
  if (count > 2)
    result.push(
      step(
        27,
        count === 3 ? 'solo' : 'normal',
        finish && count === 3
          ? modeFor(27, 'solo').end
          : finish && count === 4
            ? modeFor(27).end
            : cancelAt(27, count === 3 ? 0 : -1),
        count === 3 ? '3타' : '3–4타'
      )
    );
  if (count === 5) result.push(step(28, 'normal', finish ? modeFor(28).end : cancelAt(28), '5타'));
  return result;
}

function rotation(kind) {
  return [
    // The rotation continues from the introductory flip's landing.
    step(18, 'normal', pages[18].cuts[4], '반주', entry),
    step(19, 'normal', cancelAt(19), '공명 스킬', skill),
    ...basics(kind, 5, false),
    step(29, 'normal', pages[29].end, '해방 발동', liberation),
    step(30, 'normal', cancelAt(30), '특수공격 1–2타', special),
    step(31, 'normal', cancelAt(31), '특수공격 3–4타', special),
    step(32, 'normal', pages[32].end, '특수공격 5타', special),
    step(33, 'outro', pages[33].end, '변주 교대', exit),
  ];
}

function chapterRanges(list, full) {
  const ranges = [];
  const push = (chapter, start, end, label) => {
    if (full && ranges.at(-1)?.chapter === chapter) ranges.at(-1).end = end;
    else ranges.push({ chapter, start, end, label: full ? chapterNames[chapter] : label });
  };
  for (const item of list) push(item.chapter, item.start, item.start + item.duration, item.label);
  return ranges;
}

function resourceEvents(list) {
  const events = [{ frame: 0, key: 'start', label: '비전투', amount: 1 }];
  for (const item of list) {
    if (item.chapter === liberation)
      events.push({ frame: item.start, key: 'release', label: '공명 해방', reset: true });
    if (item.chapter === entry || item.chapter === skill) {
      const firstHit = Array.from({ length: item.duration }, (_, i) => i).find(
        (f) => frameState(item.world, item.mode, f).hits.size > 0
      );
      if (firstHit !== undefined)
        events.push({
          frame: item.start + firstHit,
          amount: 1,
          key: item.chapter === entry ? 'intro' : 'skill',
          label: item.chapter === entry ? '변주 스킬' : '공명 스킬',
        });
    }
    if ([25, 28, 32].includes(item.page)) {
      const attack = item.base.attacks.at(-1);
      const lastHit = (attack.ticks ?? [attack.frame]).findLast(
        (f) => frameState(item.world, item.mode, f).hits.size > 0
      );
      if (lastHit !== undefined)
        events.push(
          item.chapter === special
            ? {
                frame: item.start + item.duration,
                key: 'restore',
                label: '강화 5타 종료',
                amount: 1,
              }
            : { frame: item.start + lastHit, key: 'basic', label: '일반 공격 5타', amount: 1 }
        );
    }
  }
  let held = 0;
  return events.map((event) => {
    const before = held;
    held = event.reset ? 0 : Math.min(4, held + event.amount);
    return { ...event, before, held };
  });
}

function build(kind, id, raw, title) {
  const full = id === 'rotation';
  const targetDepth = full ? 7 : kind === 'melee' ? 2.46 : 6.12;
  let cursor = 0,
    fieldCursor = 0,
    previous = null;
  const fieldEnd = raw.reduce(
    (total, step) => total + (step.chapter === liberation ? 0 : step.duration),
    0
  );
  const fieldOrigin = enemiesAt(pages[raw[0].page], 0)[0];
  const field = (frame) =>
    enemiesAt(pages[raw[0].page], frame).map((enemy) => ({
      ...enemy,
      x: enemy.x - fieldOrigin.x,
      z: enemy.z + targetDepth - fieldOrigin.z,
    }));
  const list = raw.map((entry) => {
    const base = pages[entry.page],
      mode = modeFor(entry.page, entry.id);
    const start = cursor,
      fieldStart = fieldCursor;
    const world = {
      ...base,
      anchor: previous?.actor,
      field: (local) => field(fieldStart + local),
      fieldThrough: fieldEnd - fieldStart,
      aimAtGroup: base.move === 'beam',
    };
    const result = { ...entry, base, mode, start, world, previous };
    const last = frameState(world, mode, entry.duration);
    const gesture =
      entry.page === 32 ? last : frameState(world, mode, Math.max(0, entry.duration - 0.001));
    previous = { actor: last.actor, gesture };
    cursor += entry.duration;
    if (base.move !== 'liberation') fieldCursor += entry.duration;
    return result;
  });
  const ranges = chapterRanges(list, full);
  const events = ranges
    .filter((e) => e.start || full)
    .map((e) => ({ frame: e.start, kind: 'phase', label: e.label, description: e.label }));
  const resources = full ? resourceEvents(list) : null;
  if (full) {
    const outro = list.at(-1);
    const recovered = resources.some((m) => m.key === 'restore' && m.frame === outro.start);
    Object.assign(events.at(-1), {
      kind: 'swap',
      label: outro.start + 'f · ' + (recovered ? '강화 종료 +1칸 · ' : '') + '벨리나 교대',
      description: '강화 일반 공격 종료 후 벨리나로 교대합니다. 아코의 반주 스킬은 계속됩니다.',
    });
    for (const mark of resources)
      events.push({
        kind: 'resource',
        frame: mark.frame,
        additional: true,
        mark,
        label: mark.label + ' · ' + (mark.reset ? '전량 소비' : '+1칸'),
      });
    const first = outro.start + outro.base.attacks[0].frame;
    events.push({
      kind: 'hit',
      frame: first,
      label: first + 'f · 아코 반주',
      description: '교대 후 아코의 반주 스킬 판정 시작',
    });
  }
  return {
    id,
    title,
    end: cursor,
    n: 0,
    list,
    ranges,
    full,
    motionRoute: full ? kind : null,
    resources,
    segments: list.flatMap((item, i) => {
      const last = i === list.length - 1;
      const recovery =
        item.mode.soloEnd ?? item.base.segments.find((segment) => segment.performance)?.start;
      const action = {
        start: item.start,
        length: item.duration,
        label: item.label,
        sourcePage: item.page,
        sourceEnd: item.duration,
        cancel: !last && item.base.attacks.some((attack) => attack.cancel === item.duration),
      };
      if (full || !last || !(recovery < item.duration)) return [action];
      return [
        { ...action, length: recovery, sourceEnd: recovery },
        {
          ...action,
          start: item.start + recovery,
          length: item.duration - recovery,
          label: '복귀 연기',
          performance: true,
        },
      ];
    }),
    events: events.sort((a, b) => a.frame - b.frame),
  };
}

function portrait(member, title, name) {
  return { title, image: 'assets/portraits/' + member + '.webp', alt: name, portrait: true };
}
export function cyclePage(kind) {
  const replays = [
    ...short.map((label, i) =>
      build(kind, 'chain' + (i + 1), basics(kind, i + 1, true), label + ' 후 복귀')
    ),
    build(kind, 'rotation', rotation(kind), '출전 사이클'),
  ];
  return {
    page: 8,
    move: 'cycle',
    title: '두 모드가 공유하는 한 번의 출전 사이클',
    sections: chapterNames.map((title) => ({ title })),
    cuts: [0, 0, 0, 0, 0, 0],
    poses: [],
    events: [],
    attacks: [],
    segments: [],
    replays,
    headers: [],
    rows: [],
  };
}

// Ground contact is chosen once, in world space. The camera and mesh do not
// feed their later offsets back into targeting, hit tests or steering.
function partnerSeat(a, e, yaw, stick, valid, charged) {
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw),
    dist = (u, v) => Math.hypot(u.x - v.x, u.z - v.z);
  const axis = charged && e ? Math.atan2(e.x - a.x, e.z - a.z) : yaw;
  const side = stick.x * cs - stick.z * sn,
    front = stick.x * sn + stick.z * cs;
  const across = (q) => (q.x - a.x) * cs - (q.z - a.z) * sn;
  const z = (q) => (q.x - a.x) * sn + (q.z - a.z) * cs;
  const center = charged && e ? e : a;
  const range = charged && e ? Math.max(1.44, (e.r || 0.45) + 1.07) : 1.68;
  let best = null,
    cost = Infinity;
  // Prefer the open shoulder in the existing view. A lateral command
  // dominates the tie breaker, including on the exact swap tick.
  for (const dr of [0, 0.45, 0.94, 1.42]) {
    for (const angle of [
      65, -65, 48, -48, 83, -83, 32, -32, 100, -100, 15, -15, 0, 120, -120, 145, -145, 180,
    ]) {
      const phi = axis + (angle * Math.PI) / 180,
        r = range + dr;
      const q = { x: center.x + Math.sin(phi) * r, z: center.z + Math.cos(phi) * r };
      if (!valid(q)) continue;
      const gap = dist(a, q),
        lat = across(q),
        rel = lat - (e ? across(e) : 0);
      const nearEnemy = charged && e ? Math.max(0, 1.28 - Math.abs(rel)) : 0;
      const wanted = side > 0.08 ? 1 : side < -0.08 ? -1 : e && across(e) > 0.08 ? -1 : 1;
      const wrong = wanted * lat < 0.08;
      const heading =
        charged && e
          ? Math.abs(Math.abs(angle) - (front > 0.23 ? 92 : front < -0.23 ? 43 : 65))
          : Math.abs(Math.abs(angle) - 72);
      const score =
        dr * 0.65 +
        heading * 0.012 +
        0.52 * Math.abs(Math.min(gap, 2.05) - 2.05) +
        Math.max(0, 1.52 - Math.abs(lat)) * 2.9 +
        nearEnemy * 1.1 +
        Math.max(0, 1.6 - gap) * 5 +
        (wrong ? (Math.abs(side) > 0.08 ? 8 : 0.23) : 0) -
        (0.13 * (side * lat + front * z(q))) / Math.max(gap, 0.1);
      if (score < cost) {
        cost = score;
        best = q;
      }
    }
  }
  return best;
}
// The two partners are practice actors. Their wind-up is a visual cue,
// never an extra attack, an input lock, or a new damage event.
function partnerPlan(a, b, yaw, intro, outro) {
  const gap = Math.hypot(b.x - a.x, b.z - a.z);
  const landing = intro ? Math.min(14, 9 + Math.round(0.53 * gap)) : 5;
  const ready = intro ? landing + 9 : outro ? 13 : 8;
  return {
    x: a.x,
    z: a.z,
    dx: b.x - a.x,
    dz: b.z - a.z,
    yaw,
    landing,
    ready,
    mid: intro ? Math.min(9, landing - 2) : 4,
    side: (b.x - a.x) * Math.cos(yaw) - (b.z - a.z) * Math.sin(yaw) >= 0 ? 1 : -1,
    strength: intro ? 1 : outro ? 0.62 : 0.38,
    intro,
    outro,
  };
}

function incomingAt(actor, target) {
  const side = -2,
    forward = 4 / 3,
    yaw = actor.yaw;
  const x = actor.x + Math.cos(yaw) * side + Math.sin(yaw) * forward;
  const z = actor.z + Math.cos(yaw) * forward - Math.sin(yaw) * side;
  return { x, z, y: 0, yaw: Math.atan2(target.x - x, target.z - z) };
}
function episodeAt(mode, frame) {
  const episode = mode.list.findLast((s) => s.start <= frame);
  const local = Math.min(episode.duration, frame - episode.start);
  return { episode, local, chapter: mode.ranges.findLast((range) => range.start <= frame).chapter };
}
function showIncoming(episode, local) {
  return episode.chapter === entry && local < 4;
}
export function cycleAt(mode, frame) {
  const { episode, local, chapter } = episodeAt(mode, frame);
  const { base, world, previous } = episode;
  const sample = frameState(world, episode.mode, local);
  const normal = {
    ...sample,
    p: base,
    cycleFrame: frame,
    motionCycle: mode.motionRoute,
    cycleCut: chapter,
    stepLabel: episode.label,
    motionEnd: episode.duration,
  };
  if (previous && local < 6) {
    normal.poseFrom = previous.gesture;
    normal.poseBlend = ease(local / 6);
    normal.motionFrom = {
      ...previous.gesture,
      cycleFrame: episode.start,
      motionEnd: previous.gesture.f,
    };
  }
  if (episode.chapter === entry && local < 15) {
    normal.incoming = incomingAt(frameState(world, episode.mode, 0).actor, sample.target);
    normal.incomingAction = ease((local + 1) / 15);
    normal.entrySupport = true;
    normal.akoHidden = showIncoming(episode, local);
    if (normal.akoHidden) {
      normal.swapped = true;
      normal.swapAge = local + 3;
      normal.pilot = 'sanhua';
    }
  } else if (normal.swapped) {
    normal.pilot = 'verina';
    if (base.move === 'outro') {
      const opening = frameState(world, episode.mode, 0);
      const a = opening.actor,
        e = opening.target,
        yaw = a.stageYaw ?? a.yaw ?? 0;
      const valid = (q) =>
        Math.hypot(q.x - a.x, q.z - a.z) > 1.08 &&
        opening.enemies.every(
          (m) => (m.y || 0) > 1.8 || Math.hypot(q.x - m.x, q.z - m.z) >= (m.r || 0.45) + 0.53
        );
      const seat = partnerSeat(a, e, yaw, { x: 0, z: 0 }, valid, true) ?? opening.incoming;
      normal.incoming = { x: seat.x, y: 0, z: seat.z, yaw: Math.atan2(e.x - seat.x, e.z - seat.z) };
      normal.partner = partnerPlan(a, seat, yaw, true, true);
      normal.partnerBefore = cycleAt(mode, episode.start - 1);
    }
    normal.incomingAction = ease((normal.swapAge - 3) / 13);
  }
  if (mode.resources) {
    normal.forteEvent = mode.resources.findLast((e) => e.frame <= frame);
    normal.akoForte = normal.forteEvent.held;
  }
  return normal;
}

function basicAttackOf(state) {
  if (state.cycleCut !== basic) return undefined;
  const page = state.p.page;
  if (page <= 25) return page - 20;
  if (page === 28) return 5;
  const second = state.mode.n === 2 && state.f >= state.p.attacks[0].cancel;
  return (page === 26 ? 1 : 3) + Number(second);
}

function matchingRange(mode, frame) {
  const state = cycleAt(mode, frame);
  const recovery = mode.segments.find((segment) => segment.performance && frame >= segment.start);
  if (recovery) return { key: 'recovery', start: recovery.start, end: mode.end };
  const attack = basicAttackOf(state);
  if (attack !== undefined) {
    const step = mode.list.findLast((item) => item.start <= frame);
    const paired = [26, 27].includes(step.page) && step.mode.n === 2;
    const split = paired ? step.start + step.base.attacks[0].cancel : step.start;
    const recoveryStart = mode.segments.find((segment) => segment.performance)?.start ?? mode.end;
    // The fifth attack holds the last drop for 9f in melee but only 2f at range.
    // Compare the approach and the charged interval independently.
    const gain = attack === 5 && mode.resources?.find((e) => e.key === 'basic');
    if (gain)
      return frame < gain.frame
        ? { key: 'basic-5', start: step.start, end: gain.frame }
        : { key: 'basic-5-charged', start: gain.frame, end: step.start + step.duration };
    return {
      key: 'basic-' + attack,
      start: paired && frame >= split ? split : step.start,
      end: paired && frame < split ? split : Math.min(step.start + step.duration, recoveryStart),
    };
  }
  const range = mode.ranges.findLast((item) => item.start <= frame);
  return { ...range, key: 'chapter-' + range.chapter };
}

export function cycleModeFrame(from, to, frame) {
  if (frame >= from.end) return to.end;
  const source = matchingRange(from, frame);
  for (let start = 0; start < to.end; ) {
    const destination = matchingRange(to, start);
    if (destination.key === source.key) {
      const progress = (frame - source.start) / Math.max(1, source.end - source.start);
      // Preserve subframe progress so a paused comparison can return to the same frame.
      const mapped = destination.start + progress * (destination.end - destination.start);
      return Math.min(destination.end - 1e-5, mapped);
    }
    start = Math.max(start + 1, destination.end);
  }
  return 0;
}

export function cycleStoryboard(mode) {
  const clips = [];
  for (let frame = 0; frame <= mode.end; frame++) {
    const { episode, local, chapter } = episodeAt(mode, frame);
    const { base: source, world } = episode;
    const { cut } = storyboardState(world, episode.mode, local);
    const member = showIncoming(episode, local) ? 'sanhua' : undefined;
    const attack = basicAttackOf({ cycleCut: chapter, p: source, f: local, mode: episode.mode });
    const last = clips.at(-1);
    if (
      last?.chapter === chapter &&
      last.source === source &&
      last.cut === cut &&
      last.attack === attack &&
      last.member === member
    )
      continue;
    const original = source.sections[cut];

    const step = member ? portrait(member, '산화 반주', '산화') : original;
    const title =
      attack === undefined
        ? step.title
        : '평타 ' + attack + '타 · ' + original.title.replace(/\s+\d+f.*$/, '');
    clips.push({
      frame,
      chapter,
      source,
      cut,
      attack,
      member,
      step: { ...step, title },
      mirrored: source.page === 26 && attack % 2 === 0,
    });
  }
  return clips;
}
