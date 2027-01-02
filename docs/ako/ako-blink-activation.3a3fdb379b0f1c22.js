import {
  ControllerLife,
  ExplanationSession,
  VisibleLease,
  preparation,
  loadingText,
} from '/docs/ako/combat/reader-preparation.4a451a2c6bfb502f.js';
import { pages } from '/docs/ako/pages-data.1e22df3f6d687c59.js';
import { frameState } from '/docs/ako/geometry.63d07759aa15242c.js';
import { openPanel } from '/docs/ako/runtime/stage-panel.d71db6315ae84f36.js';
import { threaded } from '/docs/ako/runtime/stage-thread.40e5f63cf3ec861b.js';
import { makeLabels, placeLabels } from '/docs/ako/runtime/enemy-labels.7384fbc0af32e898.js';
import { activationScenes, openActivation, preview } from '/docs/ako/ako-blink-activation-scene.b7bc010f99a44572.js';
import { blinkStaging } from '/docs/ako/blink-staging.e7fe7fcf71d2f922.js';

const entry = pages[14];
const scenes = activationScenes(entry);

const phaseLabels = {
  ready: '발동 전',
  backstep: '백스텝',
  mist: '안개 속으로 사라짐',
  reveal: '실루엣 등장',
  waiting: '반격 대기',
  approach: '적 투사체 접근',
  contact: '접촉 · 피해 무효',
  rear: '공격자 뒤에 등장',
};

function phaseFor(scene, f, hasPlayed) {
  if (!hasPlayed) return 'ready';
  if (f < 10) return 'backstep';
  if (f < 30) return 'mist';
  if (scene === scenes.success) {
    if (f >= preview.contact) return f === preview.contact ? 'contact' : 'rear';
    if (f >= preview.start) return 'approach';
  }
  return f < 43 ? 'reveal' : 'waiting';
}

function createDiagram(fallback) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 560 174');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = [
    '<defs><radialGradient id="blink-staging-fog"><stop stop-color="#7b1334" stop-opacity=".95"/><stop offset=".54" stop-color="#b32149" stop-opacity=".74"/><stop offset="1" stop-color="#b32149" stop-opacity="0"/></radialGradient></defs>',
    '<path d="M20 137H540M20 150H540M20 163H540M135 119L86 174M204 119L179 174M274 119L273 174M344 119L366 174M414 119L459 174" stroke="#ded4d9" fill="none"/>',
    '<g data-diagram-enemy><ellipse rx="32" ry="8" fill="#d5d7dc" stroke="#818894"/><path d="M0-82l-12 10 5 15-12 11v19l6 23h8l5-19 5 19h8l6-23v-19L7-57l5-15z" fill="#717984" stroke="#3a4049" stroke-width="2"/><path d="M-17-61l-9 7 9 7" stroke="#444c57" stroke-width="2" fill="none"/><text x="0" y="21" text-anchor="middle" fill="#4a505c" font-size="12">공격자</text></g>',
    '<g data-diagram-source><ellipse rx="19" ry="6" fill="none" stroke="#9c5165" stroke-dasharray="3 3"/></g>',
    '<g data-diagram-actor><ellipse rx="18" ry="6" fill="none" stroke="#961c40" stroke-dasharray="3 3"/>',
    '<g data-diagram-body stroke-linecap="round" stroke-linejoin="round">',
    '<circle cx="4" cy="-63" r="10" fill="#c2445d" stroke="#4d232e" stroke-width="2"/>',
    '<path d="M10-65l7 4-6 3M2-49c-5 8-6 19-7 28l12 1c-1-10 4-19 2-27z" fill="#c2445d" stroke="#4d232e" stroke-width="2"/>',
    '<path data-diagram-limbs fill="none" stroke="#4d232e" stroke-width="5"/></g></g>',
    '<g data-diagram-fog></g>',
    '<g data-diagram-shot><path d="M6-6L36 0 6 6Z" fill="#d08a44" fill-opacity=".48"/><circle r="6" fill="#f8ddae" stroke="#a06027" stroke-width="2"/></g>',
    '<g data-diagram-contact><circle r="18" fill="none" stroke="#b0622d" stroke-width="2.5"/><circle r="27" fill="none" stroke="#e2a352" stroke-width="1.5" stroke-dasharray="3 3"/></g>',
  ].join('');
  fallback.replaceChildren(svg);
  const parts = Object.fromEntries(
    ['enemy', 'source', 'actor', 'body', 'limbs', 'fog', 'shot', 'contact'].map((name) => [
      name,
      svg.querySelector('[data-diagram-' + name + ']'),
    ])
  );
  const visible = (element, show) =>
    element.setAttribute('visibility', show ? 'visible' : 'hidden');
  const move = (element, x, y) =>
    element.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  const worldWidth = preview.to.z - preview.from.z;
  const fogNodes = Array.from({ length: 3 }, () => {
    const cloud = document.createElementNS(svg.namespaceURI, 'g');
    cloud.innerHTML =
      '<ellipse cy="-28" rx="35" ry="30"/><ellipse cx="-14" cy="-14" rx="33" ry="18"/><ellipse cx="13" cy="-39" rx="23" ry="25"/>';
    cloud.setAttribute('fill', 'url(#blink-staging-fog)');
    parts.fog.append(cloud);
    return cloud;
  });

  return (state, successScene, cue) => {
    const { actor, f, blink } = state;
    const horizontal = successScene
      ? ({ z }) => 85 + ((z - preview.from.z) * 385) / worldWidth
      : ({ z }) => 320 + z * 136;
    const height = 137;
    visible(parts.enemy, successScene);
    move(parts.enemy, horizontal(preview.attacker), height);
    visible(parts.source, Boolean(blink?.success));
    move(parts.source, horizontal(preview.from), height);
    move(parts.actor, horizontal(actor), height);
    parts.body.setAttribute('transform', 'scale(' + (blink?.success ? '-1' : '1') + ' 1)');
    parts.body.setAttribute('opacity', cue.bodyOpacity);
    visible(parts.body, cue.bodyOpacity > 0);
    const stride = f < 10 ? Math.sin((Math.PI * f) / 10) * 11 : 0;
    const walk =
      'M0-47l9 12 12-8m-17 23-8 9 ' + (-7 - stride) + ' 8m' + (17 + stride) + '-17 7 10 1 7';
    parts.limbs.setAttribute('d', walk);
    fogNodes.forEach((node, index) => {
      const cloud = cue.fog[index];
      visible(node, Boolean(cloud));
      if (!cloud) return;
      const size = 0.75 + cloud.size * 0.25;
      const roll = Math.sin((f + index * 3) / 5) * 8;
      node.setAttribute(
        'transform',
        'translate(' +
          horizontal(cloud.point) +
          ' ' +
          height +
          ') rotate(' +
          roll +
          ' 0 -28) scale(' +
          size +
          ')'
      );
      node.setAttribute('opacity', cloud.opacity);
    });
    visible(parts.shot, Boolean(blink?.projectile));
    if (blink?.projectile) move(parts.shot, horizontal(blink.projectile.center), height - 42);
    const age = blink?.success ? f - blink.contact : Infinity;
    visible(parts.contact, age < 9);
    if (age < 9) {
      move(parts.contact, horizontal(preview.from), height - 42);
      parts.contact.setAttribute('opacity', 1 - age / 9);
    }
  };
}

function initializeActivation(root) {
  const stage = root.querySelector('[data-activation-stage]');
  let canvas = root.querySelector('[data-activation-canvas]');
  const canvasTemplate = canvas?.cloneNode(false);
  let viewport = null,
    rendering = null;
  const fallback = root.querySelector('[data-activation-fallback]');
  const activationButton = root.querySelector('[data-activation-play]');
  const successButton = root.querySelector('[data-success-play]');
  const activationMilestones = root.querySelector('[data-activation-milestones]');
  const successMilestones = root.querySelector('[data-success-milestones]');
  const frameOutput = root.querySelector('[data-activation-frame]');
  const stepOutput = root.querySelector('[data-activation-step]');
  const chips = [...root.querySelectorAll('[data-activation-buff], [data-activation-lock]')];
  if (!stage || !fallback || !activationButton || !successButton || !frameOutput || !stepOutput)
    return;

  const drawDiagram = createDiagram(fallback);
  let view = null;
  let animation = 0;
  const life = new ControllerLife();
  const session = new ExplanationSession(preview.contact);
  session.select(scenes.activation, false, 0);
  root.dataset.scene = 'activation';
  root.dataset.renderer = 'diagram';
  root.dataset.running = 'false';

  function showDiagram() {
    view = null;
    fallback.hidden = false;
    if (canvas) canvas.hidden = true;
    root.dataset.renderer = 'diagram';
  }

  function draw(frame) {
    const { scene, hasPlayed } = session;
    const successScene = scene === scenes.success;
    const original = frameState(scene.page, scene.mode, frame);
    const state = { ...original, enemies: successScene ? [preview.attacker] : [] };
    const cue = blinkStaging(state);
    const phase = phaseFor(scene, frame, hasPlayed);
    root.dataset.frame = String(frame);
    root.dataset.actorZ = state.actor.z.toFixed(3);
    root.dataset.actorX = state.actor.x.toFixed(3);
    root.dataset.actorYaw = state.actor.yaw.toFixed(4);
    root.dataset.bodyOpacity = cue.bodyOpacity.toFixed(3);
    root.dataset.fog = cue.fog.map(({ kind }) => kind).join(' ');
    root.dataset.projectile = state.blink?.projectile ? 'visible' : 'hidden';
    root.dataset.attackerZ = successScene ? preview.attacker.z.toFixed(3) : '';
    root.dataset.phase = phase;
    frameOutput.textContent = frame + 'f';
    if (stepOutput.textContent !== phaseLabels[phase]) stepOutput.textContent = phaseLabels[phase];
    const protectedDuringWait = frame >= 10 && !state.blink?.success;
    for (const chip of chips) chip.dataset.active = String(protectedDuringWait);
    drawDiagram(state, successScene, cue);
    if (view) {
      try {
        view.paint(successScene ? 'success' : 'activation', frame);
      } catch {
        gate.invalidate();
      }
    }
  }

  // The attacker is the only marker this explanation needs.
  function mark(layer, frame, success) {
    layer.hidden = !success;
    const marker = layer.children[frame.points.findIndex(({ id }) => id === preview.attacker.id)];
    if (marker) marker.textContent = '공격자';
  }
  const size = () => ({ w: stage.clientWidth || 160, h: stage.clientHeight || 90 });
  // The shared worker draws; this document only shows the finished pictures.
  function shared(surface, current) {
    const labels = makeLabels(surface);
    labels.hidden = true;
    const panel = openPanel({
      kind: 'activation',
      canvas: surface,
      init: { entry },
      current,
      onLost: () => gate.invalidate(),
      onFrame(frame) {
        const { w, h } = size();
        placeLabels(labels, frame, w, h);
        mark(labels, frame, frame.attacker);
      },
    });
    return {
      ready: panel.ready,
      current: panel.current,
      paint: (name, frame) => panel.paint({ ...size(), name, frame }),
      first: (name, frame) => panel.first({ ...size(), name, frame }),
      dispose() {
        panel.dispose();
        labels.remove();
      },
    };
  }
  function inline(surface, current) {
    let scene,
      isAlive = true;
    const valid = () => isAlive && current();
    const lost = (event) => {
      event.preventDefault();
      if (valid()) gate.invalidate();
    };
    surface.addEventListener('webglcontextlost', lost);
    function paint(name, frame) {
      const { w, h } = size();
      scene.resize(w, h);
      scene.paint(name, frame);
      mark(scene.view.enemyLabels, scene.view.labelFrame, name === 'success');
    }
    return {
      ready: openActivation(surface, entry, valid).then((built) => {
        scene = built;
      }),
      current: () => valid() && !scene.view.renderer.getContext().isContextLost(),
      paint,
      first: paint,
      dispose() {
        isAlive = false;
        surface.removeEventListener('webglcontextlost', lost);
        scene?.dispose();
      },
    };
  }
  const gate = preparation(life, root, {
    async prepare(current) {
      const candidate = (rendering = (threaded('activation') ? shared : inline)(canvas, current));
      await candidate.ready;
      if (!current()) return;
      await candidate.first(
        session.scene === scenes.success ? 'success' : 'activation',
        session.frame
      );
      if (!current()) return;
      viewport = new ResizeObserver(() => {
        if (current() && gate.ready) draw(session.frame);
      });
      viewport.observe(stage);
    },
    retire() {
      viewport?.disconnect();
      viewport = null;
      if (rendering) {
        const replacement = canvasTemplate.cloneNode(false);
        canvas.replaceWith(replacement);
        canvas = replacement;
        rendering.dispose();
        rendering = null;
      }
      showDiagram();
    },
    display(state) {
      const ready = state === 'ready';
      activationButton.disabled = successButton.disabled = !ready;
      if (!ready) {
        pause();
        stepOutput.textContent = loadingText[state];
        return;
      }
      view = rendering;
      fallback.hidden = true;
      canvas.hidden = false;
      root.dataset.renderer = '3d';
      draw(session.frame);
    },
  });
  function selectScene(name, running) {
    cancelAnimationFrame(animation);
    animation = 0;
    session.select(scenes[name], running, performance.now());
    root.dataset.scene = name;
    activationButton.setAttribute('aria-pressed', String(name === 'activation'));
    successButton.setAttribute('aria-pressed', String(name === 'success'));
    if (activationMilestones) activationMilestones.hidden = name !== 'activation';
    if (successMilestones) successMilestones.hidden = name !== 'success';
    root.dataset.running = String(running);
    draw(0);
  }

  function play(name) {
    if (!gate.ready || !view.current()) return;
    selectScene(name, true);
    function tick(now) {
      if (!gate.ready) return;
      if (session.advance(now)) draw(session.frame);
      if (session.playing) {
        animation = requestAnimationFrame(tick);
      } else {
        animation = 0;
        root.dataset.running = 'false';
      }
    }
    animation = requestAnimationFrame(tick);
  }

  life.on(root, 'ako:blink-input', ({ detail }) => {
    if (!gate.ready) return;
    // Keep these as independent rule examples, never an automatic replay.
    selectScene(detail === 'success' ? 'success' : 'activation', false);
  });
  life.on(activationButton, 'click', () => play('activation'));
  life.on(successButton, 'click', () => play('success'));
  function pause() {
    session.pause();
    cancelAnimationFrame(animation);
    animation = 0;
    root.dataset.running = 'false';
  }
  draw(0);
  gate.pause();
  new VisibleLease(life, stage, {
    threshold: 0.1,
    resume: gate.resume,
    pause: gate.pause,
    release: () => {},
  });
}

document.querySelectorAll('#slide-11 [data-blink-activation]').forEach(initializeActivation);
