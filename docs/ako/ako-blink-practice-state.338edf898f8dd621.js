import { bloodFocus } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import {
  FourthInput,
  FourthProjection,
  PracticeTravel,
} from '/docs/ako/combat/blink-continuation.c1d537bdf100045e.js';
import {
  actorRadius,
  aimFrom,
  blinkAttackPreview,
  blinkWaitEnd,
  blinkShotFrame,
  clamp,
  ease,
  sphereTouches,
  frameState,
  modesFor,
} from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { pages } from '/docs/ako/render-events.dbd3e34837dfdbf5.js';

const entryFrame = 10;
export const fogRadius = 0.78;
const ordinaryDodgeFrames = 12;
export const practiceFps = 60;
export const maxDodgeStacks = 2;
const dodgeRechargeMs = 1000;
const jumpFrames = 36;
const jumpHeight = 1.25;
const walkStep = 0.085;
const projectileSpeed = 0.16;
const openingDelay = 90;
const windup = 21;
const attackPause = 132;
const returnDelay = 42;
const hitFlashDuration = 24;
const hitPulseHalfPeriod = 6;
const actorStart = { x: 0, y: 0, z: 0.7, yaw: 0 };
const enemySource = blinkAttackPreview('direct').attacker;
export const arena = Object.freeze({ left: -10, right: 10, near: -3.8, far: 16.8 });
const scenarios = {
  near: {},
  direct: { z: 3.4, direct: true },
  lost: { lost: true },
  mid: { z: 30 },
  far: { z: 46 },
  high: { y: 12 },
  side: { walls: ['rear'] },
  front: { walls: ['rear', 'right', 'left'] },
  stay: { walls: ['rear', 'right', 'left', 'front'] },
};

// These arena values control the exercise setup; the Blink timings and shapes come from its specification.
function offset(point, yaw, distance) {
  return {
    x: point.x + Math.sin(yaw) * distance,
    y: point.y,
    z: point.z + Math.cos(yaw) * distance,
  };
}

import { counterPosition, positionOptions } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
export { counterPosition };

// Live combat owns decisions. The storyboard below is used only for the
// authored pose, frame layout and display shapes of those decisions.
export class BlinkRules {
  waiting(action, frame) {
    return action === 'blink' && frame >= entryFrame;
  }
  position(actor, enemy, blocked) {
    return counterPosition(actor, enemy, blocked);
  }
  receiver(actor, fog) {
    return { ...actor, r: fog ? fogRadius : actorRadius, h: 1.8 };
  }
  contact(actor, fog, impact) {
    return sphereTouches(this.receiver(actor, fog), impact);
  }
  hasExpired(tick, end) {
    return tick >= end;
  }
  deadline(tick) {
    return tick + blinkWaitEnd;
  }
}

class DodgeCharges {
  reset() {
    this.count = maxDodgeStacks;
    this.deadline = null;
  }
  spend(ms) {
    if (!this.count) return false;
    this.count--;
    this.deadline ??= ms + dodgeRechargeMs;
    return true;
  }
  update(ms) {
    while (this.deadline !== null && ms >= this.deadline) {
      this.count++;
      this.deadline = this.count < maxDodgeStacks ? this.deadline + dodgeRechargeMs : null;
    }
  }
}

export function createPractice(random = Math.random, rules = new BlinkRules()) {
  const charges = new DodgeCharges(),
    fourth = new FourthInput(),
    travel = new PracticeTravel();
  const actor = { ...actorStart };
  const enemy = { ...enemySource, y: 0 };
  const field = [enemy];
  const waiting = { ...pages[14], field };
  const success = { ...pages[15], field };
  const expiry = { ...pages[16], field };
  const waitModes = modesFor(waiting);
  const [successMode, meleeMode, rangedMode] = modesFor(success);
  const followModes = { melee: meleeMode, ranged: rangedMode };
  const { frame: counterFrame, cancel: followStart } = success.attacks[0];
  const counterEnd = success.events.find((event) => event.kind === 'phase').frame;
  const followFrame = meleeMode.events.find((event) => event.additional).frame;
  const expiryCancel = expiry.events.find((event) => event.kind === 'cancel').frame;
  const ally = { ...actorStart };
  const expiryModes = modesFor(expiry);

  let tick, action, actionFrame, startedAt, startPoint, direction, branch;
  let outcome, projectile, shot, encounter, hitAt, contactAt, buffEndsAt, moving;
  let nextAttackAt, attackCount, enemyResult, queuedFollow, following, followHitAt, lastHitTick;
  let refreshCount,
    jumpAt,
    combatMode = 'melee',
    followMode,
    allyActive,
    allyStartedAt;
  let followReleasedAt,
    followFlight,
    scenario = 'near',
    bounds,
    walls,
    returnPath,
    pendingCounter,
    retainedEnemy,
    struckAt;
  function blocked(point) {
    return walls.some(
      (wall) => Math.hypot(point.x - wall.x, point.z - wall.z) < wall.r + actorRadius
    );
  }
  function resetRound() {
    fourth.reset();
    travel.reset(actor);
    Object.assign(actor, actorStart);
    const config = scenarios[scenario];
    Object.assign(enemy, enemySource, { y: config.y ?? 0, z: config.z ?? enemySource.z });
    enemy.yaw = aimFrom(enemy, actor);
    const positions = positionOptions(enemy);
    walls = (config.walls ?? []).map((key) => ({ ...positions[key], r: 1.2 }));
    bounds = { ...arena, far: Math.max(arena.far, enemy.z + 6) };
    returnPath = null;
    pendingCounter = null;
    retainedEnemy = null;
    struckAt = null;
    action = 'idle';
    actionFrame = 0;
    startedAt = null;
    startPoint = null;
    direction = 0;
    branch = 0;
    outcome = '';
    projectile = null;
    shot = null;
    encounter = null;
    hitAt = null;
    contactAt = null;
    buffEndsAt = null;
    moving = false;
    nextAttackAt = tick + openingDelay;
    enemyResult = '';
    lastHitTick = null;
    queuedFollow = false;
    following = false;
    followHitAt = null;
    followReleasedAt = null;
    followFlight = null;
    refreshCount = 0;
    jumpAt = null;
    followMode = followModes[combatMode];
    allyActive = false;
    allyStartedAt = null;
  }
  function reset() {
    tick = 0;
    attackCount = 0;
    charges.reset();
    resetRound();
  }
  reset();

  function place(next, pawn = actor) {
    let x = clamp(next.x, bounds.left, bounds.right);
    let z = clamp(next.z, bounds.near, bounds.far);
    const dx = x - enemy.x,
      dz = z - enemy.z;
    const radius = actorRadius + enemy.r;
    const length = Math.hypot(dx, dz);
    if (length < radius && Math.abs((pawn.y ?? 0) - enemy.y) < enemy.h) {
      if (length < 0.001) return;
      x = enemy.x + (dx * radius) / length;
      z = enemy.z + (dz * radius) / length;
    }
    if (!blocked({ x, z })) {
      pawn.x = x;
      pawn.z = z;
    }
  }

  function launchAttack() {
    const target = allyActive ? ally : actor;
    enemy.yaw = aimFrom(enemy, target);
    shot = {
      start: tick,
      release: tick + windup,
      aim: enemy.yaw,
      target: { ...target },
      owner: enemy.id,
    };
    attackCount++;
    enemyResult = '';
  }

  function finishAttack(result) {
    projectile = null;
    enemyResult = result;
    nextAttackAt = tick + attackPause;
  }

  function spendDodge(playMs) {
    if (charges.spend(playMs)) return true;
    outcome = 'empty';
    return false;
  }

  function dodge(x, z, playMs) {
    if (action !== 'idle' || !spendDodge(playMs)) return;
    travel.reset(actor);
    startPoint = { ...actor };
    actionFrame = 0;
    startedAt = null;
    contactAt = null;
    hitAt = null;
    encounter = null;
    outcome = '';
    queuedFollow = false;
    following = false;
    followHitAt = null;
    refreshCount = 0;
    if (x || z || jumpAt !== null) {
      direction = x || z ? Math.atan2(x, z) : actor.yaw;
      actor.yaw = direction;
      action = 'dodge';
      outcome = 'dodge';
    } else {
      actor.yaw = aimFrom(actor, enemy);
      direction = actor.yaw;
      startedAt = tick;
      buffEndsAt = rules.deadline(tick);
      branch = random() < 0.5 ? 0 : 1;
      action = 'blink';
    }
  }

  function updateActor(x, z) {
    if (action === 'dodge') {
      place(offset(startPoint, direction, 1.35 * ease(actionFrame / ordinaryDodgeFrames)));
      if (actionFrame >= ordinaryDodgeFrames) action = 'idle';
      return;
    }
    if (action === 'blink') {
      travel.step(
        'blink',
        Math.min(actionFrame, blinkWaitEnd),
        actor,
        enemy,
        bounds,
        walls,
        branch
      );
      if (actionFrame < entryFrame) return;
      if (x || z) {
        action = 'idle';
        travel.reset(actor);
        outcome = 'cancel';
        buffEndsAt = null;
      } else if (rules.hasExpired(tick, buffEndsAt)) {
        travel.reset(actor);
        action = 'expiry';
        actionFrame = 0;
        outcome = 'expiry';
        buffEndsAt = null;
      }
    }
    if (action !== 'idle') return;
    if (x || z) {
      const length = Math.hypot(x, z);
      place({ x: actor.x + (x / length) * walkStep, z: actor.z + (z / length) * walkStep });
      actor.yaw = Math.atan2(x, z);
      moving = true;
    }
  }

  function tickProjectile() {
    if (shot && tick >= shot.release) {
      if (scenarios[scenario].direct) {
        const origin = offset(enemy, shot.aim, enemy.r + 1.15);
        const strike = {
          center: origin,
          altitude: 1.05,
          radius: 1.08,
          owner: shot.owner,
          direct: true,
        };
        shot = null;
        struckAt = tick;
        if (!receiveAttack(strike)) finishAttack('miss');
        return;
      }
      const launch = offset(enemy, shot.aim, enemy.r + 0.35);
      const distance = Math.hypot(launch.x - shot.target.x, launch.z - shot.target.z);
      const speed = enemy.z > arena.far ? distance / 47 : projectileSpeed;
      projectile = {
        launch,
        center: { ...launch },
        altitude: 1.18 + enemy.y,
        radius: 0.43,
        yaw: shot.aim,
        age: 0,
        baseY: enemy.y,
        speed,
        travel: Math.max(1, distance / speed),
        owner: shot.owner,
      };
      shot = null;
    } else if (projectile) {
      projectile.center = offset(projectile.center, projectile.yaw, projectile.speed);
      projectile.age++;
      projectile.altitude =
        1.18 + projectile.baseY * (1 - clamp(projectile.age / projectile.travel));
      const { x, z } = projectile.center;
      const r = projectile.radius;
      if (
        projectile.age > 100 ||
        x < bounds.left - r ||
        x > bounds.right + r ||
        z < bounds.near - r ||
        z > bounds.far + r
      ) {
        finishAttack('miss');
      }
    }
    if (projectile) receiveAttack(projectile);
  }

  function receiveAttack(impact) {
    const inFog = rules.waiting(action, actionFrame);
    if (!rules.contact(actor, inFog, impact)) {
      if (!allyActive || !rules.contact(ally, false, impact)) return false;
      finishAttack('contact');
      return true;
    }
    finishAttack('contact');
    if (!inFog) {
      if (action === 'dodge') outcome = 'dodge';
      else {
        outcome = 'contact';
        lastHitTick = tick;
      }
      return true;
    }
    contactAt = actionFrame;
    const attacker = field.find((candidate) => candidate.id === impact.owner);
    if (scenarios[scenario].lost) {
      retainedEnemy = { ...attacker };
      enemy.x += 7;
      pendingCounter = { impact, at: tick + 6 };
      action = 'pursuit';
      buffEndsAt = null;
      nextAttackAt = Infinity;
    } else beginCounter(impact, attacker);
    return true;
  }

  function beginCounter(impact, attacker) {
    const arrival = rules.position(actor, attacker, blocked);
    returnPath = arrival.kind;
    encounter = {
      from: { ...actor },
      to: arrival.point,
      attacker: { ...attacker },
      projectile: impact.direct ? null : impact,
      success: true,
      contact: 0,
      start: 0,
    };
    const yaw = returnPath === 'ground' ? attacker.yaw + Math.PI : aimFrom(encounter.to, attacker);
    travel.reset(actor);
    Object.assign(actor, encounter.to, { yaw });
    action = 'success';
    actionFrame = 0;
    hitAt = null;
    outcome = 'success';
    buffEndsAt = null;
    nextAttackAt = Infinity;
  }

  function nextFollowTick() {
    // On a short counter the remaining link overlaps the normal reset.
    return (action === 'return' ? followMode.end : 0) + actionFrame + 1 - followStart;
  }
  function canContinue() {
    return (
      (action === 'success' || action === 'return') &&
      !allyActive &&
      following &&
      // Commands are dequeued before advancing the world. Test the tick that will consume this command.
      fourth.accepts(followMode.follow, nextFollowTick())
    );
  }
  function canFollow() {
    return (
      action === 'success' &&
      !allyActive &&
      !following &&
      actionFrame >= counterFrame &&
      actionFrame < counterEnd
    );
  }

  function advance(
    { x = 0, z = 0, evade = false, attack = false, jump = false, swap = false } = {},
    playMs = Math.round(((tick + 1) * 1000) / practiceFps)
  ) {
    tick++;
    charges.update(playMs);
    if (outcome === 'empty' && charges.count) outcome = '';
    moving = false;
    if (attack && canFollow()) queuedFollow = true;
    else if (attack && canContinue()) {
      fourth.request(followMode.follow, nextFollowTick());
      if (action === 'return') {
        action = 'success';
        actionFrame += followMode.end;
      }
    }
    actionFrame++;
    if (
      action === 'expiry' &&
      actionFrame >= expiryCancel &&
      !allyActive &&
      (x || z || jump || (evade && charges.count))
    ) {
      action = 'idle';
      outcome = 'expiryCancel';
    }
    if (!allyActive && action === 'idle' && jump && jumpAt === null) jumpAt = tick;
    if (jumpAt !== null) {
      const age = tick - jumpAt;
      actor.y = jumpHeight * Math.sin(Math.PI * clamp(age / jumpFrames));
      if (age >= jumpFrames) {
        actor.y = 0;
        jumpAt = null;
      }
    }
    if (swap && !allyActive && rules.waiting(action, actionFrame)) {
      allyStartedAt = tick;
      allyActive = true;
      const allyFrom = offset(actor, actor.yaw + 0.91, 2.4);
      Object.assign(ally, allyFrom, { yaw: actor.yaw, y: 0 });
    }
    if (evade && !allyActive) {
      if (rules.waiting(action, actionFrame) && !x && !z) {
        if (spendDodge(playMs)) {
          refreshCount++;
          buffEndsAt = rules.deadline(tick);
          outcome = 'refresh';
        }
      } else if (action !== 'blink') dodge(x, z, playMs);
    }
    if (!shot && !projectile && tick >= nextAttackAt) launchAttack();
    if (action === 'pursuit' && tick >= pendingCounter.at) {
      beginCounter(pendingCounter.impact, retainedEnemy);
      pendingCounter = null;
      return;
    }
    if (action === 'success') {
      if (
        actionFrame === counterFrame &&
        !retainedEnemy &&
        frameState(success, successMode, actionFrame).hits.has(enemy.id)
      ) {
        hitAt = actionFrame;
      }
      if (queuedFollow && actionFrame >= followStart) {
        queuedFollow = false;
        following = true;
      }
      const mode = following ? followMode : successMode;
      if (following) {
        if (!fourth.run)
          travel.step(
            'counter.' + mode.follow,
            actionFrame - followStart,
            actor,
            enemy,
            bounds,
            walls
          );
        if (mode.follow === 'melee' && !fourth.run) {
          const targetDistance = Math.hypot(actor.x - enemy.x, actor.z - enemy.z) - enemy.r;
          if (actionFrame === followFrame && targetDistance <= 3 && enemy.y <= 2.22)
            followHitAt = actionFrame;
        } else if (mode.follow === 'ranged' && actionFrame === blinkShotFrame) {
          followReleasedAt = actionFrame;
          const launch = offset(actor, actor.yaw, 0.58);
          launch.y = actor.y + 1.4;
          const target = { x: enemy.x, y: enemy.y + Math.min(1.4, enemy.h * 0.8), z: enemy.z };
          const duration = Math.max(
            1,
            Math.ceil(
              Math.hypot(target.x - launch.x, target.y - launch.y, target.z - launch.z) / 0.34
            )
          );
          followFlight = { launch, target, duration, point: launch };
        } else if (followFlight) {
          const flight = followFlight;
          const u = clamp((actionFrame - followReleasedAt) / flight.duration);
          flight.point = {
            x: flight.launch.x + (flight.target.x - flight.launch.x) * u,
            y: flight.launch.y + (flight.target.y - flight.launch.y) * u,
            z: flight.launch.z + (flight.target.z - flight.launch.z) * u,
          };
          if (
            sphereTouches(enemy, { center: flight.point, altitude: flight.point.y, radius: 0.36 })
          ) {
            followHitAt = actionFrame;
            followFlight = null;
          } else if (u === 1) followFlight = null;
        }
      }
      const final =
        following &&
        fourth.advance(mode.follow, actionFrame - followStart, actor, enemy, bounds, walls);
      if ((final ? final.frame >= final.spec.end : actionFrame >= mode.end) && !followFlight) {
        action = 'return';
        actionFrame = 0;
      }
    } else if (action === 'expiry') {
      if (actionFrame >= expiry.end) action = 'idle';
    } else if (action === 'return' && actionFrame >= returnDelay) {
      resetRound();
      return;
    }
    if (allyActive) {
      updateActor(0, 0);
      const length = Math.hypot(x, z);
      if (length) {
        place({ x: ally.x + (x / length) * walkStep, z: ally.z + (z / length) * walkStep }, ally);
        ally.yaw = Math.atan2(x, z);
      }
    } else updateActor(x, z);
    tickProjectile();
  }

  function snapshot() {
    const blinkFrame = action === 'blink' ? actionFrame : null;
    const phase =
      action === 'blink'
        ? actionFrame < entryFrame
          ? 'backstep'
          : 'waiting'
        : jumpAt !== null && action === 'idle'
          ? 'air'
          : action;
    const enemyPhase = shot ? 'aiming' : projectile ? 'flying' : enemyResult || 'idle';
    const damageAge = lastHitTick === null ? Infinity : tick - lastHitTick;
    const damageActive = damageAge < hitFlashDuration;
    const damageFlash = damageActive && Math.floor(damageAge / hitPulseHalfPeriod) % 2 === 0;
    return {
      tick,
      phase,
      action,
      actionFrame,
      blinkFrame,
      outcome,
      contactAt,
      hitAt,
      actor: { ...actor },
      damageActive,
      damageFlash,
      dodgeStacks: charges.count,
      refreshCount,
      combatMode,
      airborne: jumpAt !== null,
      scenario,
      bounds,
      walls,
      returnPath,
      retainedEnemy,
      directAge: struckAt === null ? null : tick - struckAt,
      allyActive,
      ally: allyActive ? { ...ally } : null,
      allyStartedAt,
      followReleasedAt,
      followKind: following ? followMode.follow : null,
      followFlight: followFlight ? { ...followFlight } : null,
      canSwap: !allyActive && rules.waiting(action, actionFrame),
      canCancelExpiry: action === 'expiry' && actionFrame >= expiryCancel,
      enemy: { ...enemy },
      projectile: projectile ? { ...projectile } : null,
      shot,
      encounter,
      branch,
      moving,
      enemyPhase,
      attackCount,
      following,
      followHitAt,
      canFollow: canContinue() || (canFollow() && !queuedFollow),
      fourth: action === 'success' ? (fourth.run?.snapshot() ?? null) : null,
      buff: rules.waiting(action, actionFrame),
      remaining: action === 'blink' ? Math.max(0, buffEndsAt - tick) : 0,
      startedAt,
    };
  }

  const projection = new PracticeProjection({
    success,
    waiting,
    expiry,
    followModes,
    successMode,
    expiryModes,
    waitModes,
  });

  function setMode(mode) {
    if (!Object.hasOwn(followModes, mode)) return;
    combatMode = mode;
    if (action !== 'success' && !(action === 'return' && following)) followMode = followModes[mode];
  }
  function setScenario(key) {
    if (!Object.hasOwn(scenarios, key)) return;
    scenario = key;
    reset();
  }
  return {
    reset,
    advance,
    snapshot,
    visualState: (state = snapshot()) => projection.sample(state),
    setMode,
    setScenario,
  };
}

export class PracticeProjection {
  constructor(definitions) {
    this.definitions = definitions;
    this.tail = new FourthProjection(pages);
  }
  sample(state) {
    if (state.fourth) return this.tail.sample(state);
    const { success, waiting, expiry, followModes, successMode, expiryModes, waitModes } =
      this.definitions;
    const {
      action,
      actionFrame,
      branch,
      following,
      followFlight,
      followHitAt,
      actor,
      moving,
      tick,
      enemy,
      encounter,
      projectile,
      retainedEnemy,
      allyActive,
      ally,
      allyStartedAt,
    } = state;
    const followMode = followModes[state.followKind];
    const atTime = (page) => ({ ...page, field: [enemy] });
    let sample;
    if (action === 'success')
      sample = frameState(atTime(success), following ? followMode : successMode, actionFrame);
    else if (action === 'expiry')
      sample = frameState(atTime(expiry), expiryModes[branch], actionFrame);
    else {
      const frame =
        action === 'blink'
          ? Math.min(actionFrame, blinkWaitEnd - 1)
          : action === 'dodge'
            ? Math.min(actionFrame, 9)
            : 0;
      sample = frameState(atTime(waiting), waitModes[branch], frame);
    }
    const flight =
      action === 'success' && actionFrame < 19
        ? { ...encounter, projectile: actionFrame === 0 ? encounter.projectile : null }
        : projectile
          ? { attacker: enemy, projectile, contact: null, success: false, start: 0 }
          : null;
    const pose = { ...actor };
    if (moving) pose.y += 0.035 * Math.abs(Math.sin(tick * 0.25));
    let counter = sample.counter;
    let hits = sample.hits;
    if (counter) {
      const released = following && (counter.part === 'melee' || counter.part === 'ranged');
      const impact = !following && retainedEnemy ? null : released ? followHitAt : state.hitAt;
      const hit = impact != null && actionFrame >= impact && actionFrame < impact + 6;
      counter = { ...counter, hit };
      hits = new Set(hit ? [enemy.id] : []);
      if (released && counter.part === 'melee' && counter.swing) {
        const angle = actor.yaw - sample.actor.yaw;
        const cos = Math.cos(angle),
          sin = Math.sin(angle);
        counter.swing = counter.swing.map((point) => {
          const x = point.x - sample.actor.x,
            z = point.z - sample.actor.z;
          return {
            x: actor.x + x * cos + z * sin,
            y: actor.y + point.y - sample.actor.y,
            z: actor.z - x * sin + z * cos,
          };
        });
      }
      if (released && counter.part === 'ranged') counter.projectile = followFlight;
      if (retainedEnemy && !following) counter.focus = bloodFocus(retainedEnemy);
    }
    const pilot = allyActive
      ? { swapped: true, swapAge: tick - allyStartedAt, incoming: { ...ally } }
      : null;
    return { ...sample, ...pilot, actor: pose, counter, hits, blink: flight, practice: state };
  }
}
