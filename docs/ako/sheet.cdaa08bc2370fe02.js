import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
const cutURLs = {"page-11/01-near-idle.png":"/docs/ako/conti/page-11/01-near-idle.443d5f3438e3c39c.png","page-11/02-near-search.png":"/docs/ako/conti/page-11/02-near-search.dca5bf8e64479761.png","page-11/03-near-relief.png":"/docs/ako/conti/page-11/03-near-relief.e3b9ccd0d7b3a6ac.png","page-11/04-range-idle.png":"/docs/ako/conti/page-11/04-range-idle.c935272d0bac3325.png","page-11/05-range-dusting.png":"/docs/ako/conti/page-11/05-range-dusting.cbaf570e57b767a4.png","page-11/06-range-neatening.png":"/docs/ako/conti/page-11/06-range-neatening.9f7979be2f4a58c5.png","page-14/01-contempt-wait.png":"/common/media/ako-blood-blink-wait-a.322e1a8d98a2c82f.png","page-14/02-frightened-wait.png":"/common/media/ako-blood-blink-wait-b.1257101cacaef3a4.png","page-15/01-recovery-cough.png":"/docs/ako/conti/page-15/01-recovery-cough.7a0ea6f4f4bbce83.png","page-15/02-recovery-smile.png":"/docs/ako/conti/page-15/02-recovery-smile.982671a5fce4d8bb.png","page-15/03-blink-envelopment.png":"/docs/ako/conti/page-15/03-blink-envelopment.17d5d1b8e2669c3d.png","page-15/04-blink-rupture.png":"/docs/ako/conti/page-15/04-blink-rupture.0dc0bda370d0c604.png","page-16/01-expiry-frustration.png":"/docs/ako/conti/page-16/01-expiry-frustration.dc8e2141b4d23f54.png","page-16/02-expiry-relief.png":"/docs/ako/conti/page-16/02-expiry-relief.ce4df27e0af11f5c.png","page-18/page-18-cut-01.png":"/docs/ako/conti/page-18/page-18-cut-01.a2c2bd16054e1ac1.png","page-18/page-18-cut-02.png":"/docs/ako/conti/page-18/page-18-cut-02.a81ae9eeeccd1152.png","page-18/page-18-cut-03.png":"/docs/ako/conti/page-18/page-18-cut-03.6f5294fbdb5b9f72.png","page-18/page-18-cut-04.png":"/docs/ako/conti/page-18/page-18-cut-04.399453de19fbeee5.png","page-18/page-18-cut-05.png":"/docs/ako/conti/page-18/page-18-cut-05.c37232fe1e41bd7f.png","page-19/page-19-cut-01.png":"/docs/ako/conti/page-19/page-19-cut-01.600027fa1198977f.png","page-19/page-19-cut-02.png":"/docs/ako/conti/page-19/page-19-cut-02.96d3eaf015638b7d.png","page-19/page-19-cut-03.png":"/common/media/skill-hit.ed7c6b3892ecb8d1.png","page-19/page-19-cut-04.png":"/docs/ako/conti/page-19/page-19-cut-04.6d0493645a956215.png","page-20/page-20-cut-01.png":"/docs/ako/conti/page-20/page-20-cut-01.d272551e33ed450a.png","page-20/page-20-cut-02.png":"/docs/ako/conti/page-20/page-20-cut-02.35101e1ee09f0ef5.png","page-20/page-20-cut-03.png":"/docs/ako/conti/page-20/page-20-cut-03.a5f879c816d06911.png","page-21/page-21-cut-01-bloodsword-forming-square-v1.png":"/docs/ako/conti/page-21/page-21-cut-01-bloodsword-forming-square-v1.477bed56dcc56f39.png","page-21/page-21-cut-02-recoil-effects-square-v2.png":"/docs/ako/conti/page-21/page-21-cut-02-recoil-effects-square-v2.635b1c54fe9a1f79.png","page-21/page-21-cut-03.png":"/docs/ako/conti/page-21/page-21-cut-03.dd93bb2ebe1ee66a.png","page-21/page-21-cut-04.png":"/docs/ako/conti/page-21/page-21-cut-04.bf5bbbda6cc05400.png","page-21/page-21-cut-05.png":"/docs/ako/conti/page-21/page-21-cut-05.baedfee51ce949be.png","page-22/page-22-cut-01.png":"/docs/ako/conti/page-22/page-22-cut-01.06bf3e6d422332ce.png","page-22/page-22-cut-02-sword-gathering-v4.png":"/docs/ako/conti/page-22/page-22-cut-02-sword-gathering-v4.5217d398989b88ad.png","page-22/page-22-cut-03.png":"/docs/ako/conti/page-22/page-22-cut-03.728db958d3398855.png","page-22/page-22-cut-04.png":"/docs/ako/conti/page-22/page-22-cut-04.e1ecfa24af9f0c1c.png","page-22/page-22-cut-05.png":"/docs/ako/conti/page-22/page-22-cut-05.3f151b2a16f3b883.png","page-23/page-23-cut-01.png":"/docs/ako/conti/page-23/page-23-cut-01.d2acb0c277dc8937.png","page-23/page-23-cut-02.png":"/docs/ako/conti/page-23/page-23-cut-02.ae5bd46dc6cbea20.png","page-23/page-23-cut-03.png":"/docs/ako/conti/page-23/page-23-cut-03.2581dfc65714bbe1.png","page-23/page-23-cut-04.png":"/docs/ako/conti/page-23/page-23-cut-04.8e6a1a897c0f559a.png","page-23/page-23-cut-05.png":"/docs/ako/conti/page-23/page-23-cut-05.9a37b5e31cddf2f4.png","page-24/page-24-cut-01.png":"/docs/ako/conti/page-24/page-24-cut-01.918800b5eb769df1.png","page-24/page-24-cut-02.png":"/docs/ako/conti/page-24/page-24-cut-02.ec8a583535e5c19c.png","page-24/page-24-cut-03.png":"/docs/ako/conti/page-24/page-24-cut-03.7146018b2caf476f.png","page-24/page-24-cut-04.png":"/docs/ako/conti/page-24/page-24-cut-04.70cf2c10c0e5bdc5.png","page-24/page-24-cut-05.png":"/docs/ako/conti/page-24/page-24-cut-05.272f09081c000e1b.png","page-25/page-25-cut-01.png":"/docs/ako/conti/page-25/page-25-cut-01.5d29b2bf60e8c22e.png","page-25/page-25-cut-02.png":"/docs/ako/conti/page-25/page-25-cut-02.f9440fef5706e0af.png","page-25/page-25-cut-03.png":"/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png","page-25/page-25-cut-04.png":"/common/media/ako-attack5-followup-acting.14e9dd3c6dd00090.png","page-25/page-25-cut-05.png":"/docs/ako/conti/page-25/page-25-cut-05.e68bd330a01d0b1e.png","page-25/page-25-cut-06.png":"/docs/ako/conti/page-25/page-25-cut-06.14041a5c7e318f80.png","page-26/page-26-cut-01.png":"/docs/ako/conti/page-26/page-26-cut-01.a2548478a487337e.png","page-26/page-26-cut-02.png":"/docs/ako/conti/page-26/page-26-cut-02.852676457cd6ef43.png","page-26/page-26-cut-03.png":"/docs/ako/conti/page-26/page-26-cut-03.9b3e93fcd4dee30b.png","page-26/page-26-cut-04.png":"/docs/ako/conti/page-26/page-26-cut-04.07c552618cf0311d.png","page-27/page-27-cut-01.png":"/docs/ako/conti/page-27/page-27-cut-01.7dcdcfa228b3b030.png","page-27/page-27-cut-02.png":"/docs/ako/conti/page-27/page-27-cut-02.4c73acf631bba1e9.png","page-27/page-27-cut-03.png":"/docs/ako/conti/page-27/page-27-cut-03.ba9f897b20e4b76e.png","page-27/page-27-cut-04.png":"/docs/ako/conti/page-27/page-27-cut-04.05a8772fe02b2acf.png","page-27/page-27-cut-05.png":"/docs/ako/conti/page-27/page-27-cut-05.014566066787c33a.png","page-27/page-27-cut-06.png":"/docs/ako/conti/page-27/page-27-cut-06.627706e35cd3419e.png","page-28/page-28-cut-01.png":"/docs/ako/conti/page-28/page-28-cut-01.b853612681bd1e0a.png","page-28/page-28-cut-02.png":"/docs/ako/conti/page-28/page-28-cut-02.d3992d3bc61c2d23.png","page-28/page-28-cut-03.png":"/common/media/ranged-hit.1e53f6db147c0619.png","page-28/page-28-cut-04.png":"/docs/ako/conti/page-28/page-28-cut-04.2a467dccca85998a.png","page-28/page-28-cut-05.png":"/docs/ako/conti/page-28/page-28-cut-05.d26eef1ec56d7b1c.png","page-28/page-28-cut-06.png":"/docs/ako/conti/page-28/page-28-cut-06.3adeddd24aae6c0f.png","page-29/page-29-cut-01-wink-heart-v5.png":"/docs/ako/conti/page-29/page-29-cut-01-wink-heart-v5.d9a213d58f73ef06.png","page-29/page-29-cut-02-grab-effects-v2.png":"/docs/ako/conti/page-29/page-29-cut-02-grab-effects-v2.5c7ce58cb11c8b1b.png","page-29/page-29-cut-03-spin-overflow-v6.png":"/docs/ako/conti/page-29/page-29-cut-03-spin-overflow-v6.0042b4a20482c27f.png","page-29/page-29-cut-04-transformation-aura-v2.png":"/docs/ako/conti/page-29/page-29-cut-04-transformation-aura-v2.eb2c237b2f9c730f.png","page-30/page30-cut01-v-claw-feline-aura-effects-v5.png":"/docs/ako/conti/page-30/page30-cut01-v-claw-feline-aura-effects-v5.e1afa6d19d719d7e.png","page-30/page30-cut02-claw-swipes-v30.png":"/docs/ako/conti/page-30/page30-cut02-claw-swipes-v30.8db8ef69099edd79.png","page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.png":"/docs/ako/conti/page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.d45bca61f39f06b5.png","page-30/page30-cut04-ground-surrounding-effects-v65.png":"/docs/ako/conti/page-30/page30-cut04-ground-surrounding-effects-v65.d86c5d892fb32be1.png","page-31/page31-cut01-spiral-intake-noise-clean-v13.png":"/docs/ako/conti/page-31/page31-cut01-spiral-intake-noise-clean-v13.c66a31b70b28f585.png","page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.png":"/docs/ako/conti/page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.0e9a1a0b1b9b7a78.png","page-31/page31-cut03-creeping-blood-pool-selected-v4.png":"/docs/ako/conti/page-31/page31-cut03-creeping-blood-pool-selected-v4.8a9cda6061c2051e.png","page-31/page31-cut04-thicker-floor-link-v4.png":"/docs/ako/conti/page-31/page31-cut04-thicker-floor-link-v4.667897eebac3caf9.png","page-32/page32-cut01-even-crimson-mist-v5.png":"/docs/ako/conti/page-32/page32-cut01-even-crimson-mist-v5.5dc5cb0b37b01c72.png","page-32/page32-cut02-light-crimson-mist-v7.png":"/docs/ako/conti/page-32/page32-cut02-light-crimson-mist-v7.6280f95d26297767.png","page-32/page32-cut03-single-blood-rose-selected-v5.png":"/docs/ako/conti/page-32/page32-cut03-single-blood-rose-selected-v5.49405098838eaf17.png","page-33/page33-cut01-diffuse-mist-selected-v5.png":"/docs/ako/conti/page-33/page33-cut01-diffuse-mist-selected-v5.2e906d7086281649.png","page-33/page33-cut02-light-mist-selected-v4.png":"/docs/ako/conti/page-33/page33-cut02-light-mist-selected-v4.73eef5d3f7285b91.png","page-33/page33-cut03-body-overlap-tornado-selected-v8.png":"/docs/ako/conti/page-33/page33-cut03-body-overlap-tornado-selected-v8.c5cd82d4aa24cd32.png","page-33/page33-cut04-irregular-pool-selected-v5.png":"/docs/ako/conti/page-33/page33-cut04-irregular-pool-selected-v5.4eea80c30cf25a31.png","page-33/page33-cut05-deep-bow-light-fade-v4.png":"/docs/ako/conti/page-33/page33-cut05-deep-bow-light-fade-v4.f2ad710b49ddaae0.png"},
  portraitURLs = {
    'ako-portrait.png': assetPath('portrait.ako'),
    'sanhua.webp': '/common/media/sanhua.e90a6d43de883e97.webp',
    'verina.webp': '/common/media/verina.ef15539b5d9721ba.webp',
  };
import { SwapPortraits } from '/docs/ako/swap-portraits.a5aedf3b5c601309.js';
import { gateFeedback } from '/common/gate-feedback.13751bf6eab4c37d.js';
import { StoryboardBuffer } from '/docs/ako/runtime/storyboard-buffer.f5aa64c5ec4ad37a.js';
import { planForRoute } from '/docs/ako/runtime/route-plan.a728f8bcc101e8ce.js';
import { portfolioCopy } from '/docs/ako/pages-data.32d31cda48213232.js';
import { clamp, ease, blinkShotFrame } from '/docs/ako/geometry.055ec6dfa0640f65.js';
import {
  catalog,
  FrameSource,
  repeatsPitchCuts,
  eventsFor,
  blinkChainPhase,
} from '/docs/ako/frame-source.cbf4d70e6482cdf7.js';
import { PlaybackSession } from '/docs/ako/playback-session.23a5df06de98d599.js';
import { DisplayPacer } from '/docs/ako/runtime/frame-window.75725b62747294ee.js';
import { FramePresenter, DisplaySlot } from '/docs/ako/frame-presenter.5940e7680a2fb3fc.js';
import { createDiagramOutput } from '/docs/ako/diagram-output.bf46918d16cd4722.js';
import { createSurface } from '/docs/ako/runtime/cycle-surface.0bcd70c2048fea35.js';

// The first visible use of a portrait mask, a dashed contact ring or the
// moving scrub fill can compile a new browser raster pipeline. Ask for just
// those paints while the selected sheet is already preparing its 3D scene.
// This layer has no controls, frame markers, model or playback clock.
const painted = new WeakMap();
function warmPaper(root, { hud, strip, preview, standby }) {
  const doc = root.ownerDocument;
  const seen = painted.get(doc) ?? new Set();
  const kind = preview ? 'cycle' : 'controls';
  if (seen.has(kind) || !CSS.supports('filter', 'opacity(0)')) return;
  const stage = doc.createElement('div');
  stage.inert = true;
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText =
    'position:absolute;left:12px;top:15px;pointer-events:none;width:554px;height:260px;isolation:isolate;contain:strict;filter:opacity(0);will-change:filter';
  function surface(cls, css) {
    const node = doc.createElement('div');
    node.className = cls;
    node.style.cssText = 'position:absolute;left:0;top:0;will-change:transform;' + css;
    stage.append(node);
    return node;
  }
  if (preview) {
    const next = hud.cloneNode(true);
    for (const el of [next, ...next.querySelectorAll('[id],[data-ako-ref],[name]')]) {
      el.removeAttribute('id');
      el.removeAttribute('data-ako-ref');
      el.removeAttribute('name');
    }
    next.hidden = false;
    next.dataset.skillActive = 'true';
    next.dataset.forte = '2';
    const icon = next.querySelector('.hud-party-slot img');
    if (icon) icon.src = standby;
    const width = hud.offsetWidth || 542,
      height = hud.offsetHeight || 244;
    const actor = surface(
      'game-view',
      'width:' + width + 'px;height:' + height + 'px;--hud-scale:' + width / 540
    );
    actor.dataset.actor = 'ako';
    actor.append(next);
    const box = surface(
      'conti-strip',
      'width:' + strip.offsetWidth + 'px;height:' + strip.offsetHeight + 'px'
    );
    box.dataset.format = 'standard';
    const card = doc.createElement('div');
    card.className = 'image-button conti-image-field';
    const frame = doc.createElement('span');
    frame.className = 'conti-image-frame';
    const image = doc.createElement('img');
    image.alt = '';
    image.src = preview;
    const caption = doc.createElement('span');
    caption.className = 'image-caption source-caption-alpha';
    caption.textContent = strip.querySelector('.image-caption')?.textContent ?? '';
    frame.append(image, caption);
    card.append(frame);
    box.append(card);
  }
  const legend = surface('legend', 'top:70px;left:45px;width:120px;height:50px');
  const mark = doc.createElement('i');
  mark.className = 'past-contact-dot';
  legend.append(mark);
  surface(
    '',
    'will-change:auto;left:14px;top:20px;width:320px;height:4px;background:linear-gradient(to right,#e8ecef 33%,#77818d 33%);border-radius:3px'
  );
  root.append(stage);
  let first, second;
  first = requestAnimationFrame(() => {
    second = requestAnimationFrame(() => {
      if (!stage.isConnected || !stage.offsetWidth) return;
      seen.add('controls');
      seen.add(kind);
      painted.set(doc, seen);
    });
  });
  return () => {
    cancelAnimationFrame(first);
    cancelAnimationFrame(second);
    stage.remove();
  };
}

export function mountStoryboard(root, initialPage, shared, go, services = {}) {
  const source = services.source ?? new FrameSource(services.catalog ?? catalog);
  const ui = new PlaybackSession(source);
  const listeners = new AbortController();
  const { signal } = listeners;
  // Keep permanent controls attached while a renderer is suspended. Dispose
  // removes them as a group, including the document's circuit-to-cycle link.
  const listen = (node, type, handler, options = {}) =>
    node?.addEventListener(type, handler, { ...options, signal });
  let scene,
    isDisposed = false;
  const prefix = 'visual-' + initialPage + '-';
  const identify = (node, id) => {
    node.dataset.akoRef = id;
    node.id = prefix + id;
    return node;
  };
  function asset(path) {
    const contiRoot = 'assets/conti/';
    const portraitRoot = 'assets/portraits/';
    let file = path;
    if (path.startsWith(contiRoot)) {
      const image = path.slice(contiRoot.length);
      const folder = image.startsWith('page-19-cut-') ? 'page-19/' : '';
      file = cutURLs[folder + image];
    } else if (path.startsWith(portraitRoot)) {
      file = portraitURLs[path.slice(portraitRoot.length)];
    }
    return new URL(file, import.meta.url).href;
  }
  const boardBuffer = new StoryboardBuffer(asset);
  const portraits = new SwapPortraits(asset);
  const roleSelector = (selector) => selector.replace(/#([\w-]+)/g, '[data-ako-ref="$1"]');
  const cycleKinds = [
    { id: 'melee', title: '근거리' },
    { id: 'ranged', title: '원거리' },
  ];
  let cycleKind = cycleKinds[0].id;

  const liveRefs = new Map();
  const $ = (id) => {
    const current = liveRefs.get(id);
    if (current && root.contains(current)) return current;
    const node = root.querySelector('[data-ako-ref="' + id + '"]');
    if (node) liveRefs.set(id, node);
    else liveRefs.delete(id);
    return node;
  };
  const query = (selector) => root.querySelector(roleSelector(selector));
  const all = (selector) => [...root.querySelectorAll(roleSelector(selector))];
  const panel = $('diagramPanel'),
    canvas = $('diagram');
  const motion = $('motion');

  const diagramHome = panel.parentElement,
    diagramDialog = $('diagramDialog'),
    diagramZoom = $('diagramZoom');
  let diagramOpener = diagramZoom;
  const gameView = $('gameView'),
    motionZoom = $('motionZoom');
  const imageDialog = $('imageDialog'),
    largeImage = $('largeImage');
  const zoomPrevCut = $('zoomPrevCut'),
    zoomNextCut = $('zoomNextCut');
  let printing = false,
    isActive = false,
    animationFrame;
  // Keep the active storyboard, HUD, and diagram on separate paint layers.
  // Reserve no layers for suspended pages and restore any existing hints.
  const hints = new Set();
  let paperImage;
  function promote(node) {
    if (!node || node.style.willChange) return;
    node.style.willChange = 'transform';
    hints.add(node);
  }
  function release(node) {
    if (hints.delete(node) && node.style.willChange === 'transform') node.style.willChange = '';
  }
  // A cycle replaces its entire figure. Keep only the displayed cut on its
  // own surface and release the old image even if it has left the DOM.
  function updatePaperImage() {
    const next = cutStrip.querySelector('figure.active img');
    if (next === paperImage) return;
    release(paperImage);
    promote(next);
    paperImage = next;
  }
  function paintLayers(visible) {
    if (visible) {
      for (const layer of root.querySelectorAll(
        '.conti-strip,.mobile-hud,.mobile-hud svg,.mobile-hud img,.diagram-screen,.timeline-area,.spec-content'
      ))
        promote(layer);
      // Group the swap portrait with the transient glowing ring.
      promote($('hudSwapSlot'));
      updatePaperImage();
    } else {
      for (const node of hints) release(node);
      paperImage = undefined;
    }
  }
  const assign = (node, key, value) => {
    if (node[key] !== value) node[key] = value;
  };
  function attr(node, key, value) {
    if (node.getAttribute(key) !== value) node.setAttribute(key, value);
  }
  const surface = createSurface(
    motion,
    initialPage,
    (available) => {
      gameView.hidden = motionZoom.hidden = !available;
      motionFallback.hidden = available;
      resize();
    },
    services.openScene,
    () => diagram.window
  );
  surface.preview = () => ui.sample();
  const font = getComputedStyle(root).fontFamily;

  const tabs = query('[role=tablist]'),
    track = query('.time-track'),
    timeLine = query('.time-line');
  const modePanel = $('cycleViews') ?? panel;
  const cutStrip = query('.conti-strip'),
    cutSequence = query('.cut-sequence'),
    cycleHits = query('#cycleHits'),
    cycleSteps = query('#cycleSteps'),
    cycleReplay = query('#cycleReplay');
  // Both slots take their size from the paper grid (or its zoom dialog).
  // Keep swaps and aspect changes from recomputing the whole paper layout.
  for (const slot of [cutStrip, gameView]) slot.style.contain = 'size layout';
  const roleIcons = Array.from(
    gameView.querySelectorAll('.hud-action .hud-glyph-ako,.hud-action .hud-glyph-sanhua')
  );
  let hasPairedIcons = false,
    prevRole;
  $('storyboard').style.contain = 'size layout';
  const specs = $('specList'),
    specPreview = $('specPreview');
  const branchNavigation = query('.branch-navigation');
  const processHead = query('.process-head');
  tabs.classList.add('replay-choices');
  const detailScrub = $('scrub');
  const sliders = [$('playerScrub'), detailScrub, $('scrub3d')];

  function make(tag, cls = '', value = '') {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value) node.textContent = value;
    return node;
  }
  const blinkComparisonCopy = {
    14: [
      {
        pose: '미간을 찌푸리고 아래를 내려다봅니다.',
        lines: [
          ['선행', '“더러운 손으로…”'],
          ['성공', '“저리 꺼져!!”'],
          ['미피격', '“…만지지 마.”'],
        ],
      },
      {
        pose: '어깨를 움츠리고 몸을 떱니다.',
        lines: [
          ['선행', '“꺄아악~!!”'],
          ['성공', '“여깄지롱~♡”'],
          ['미피격', '“…무서워요~”'],
        ],
      },
    ],
    16: [
      {
        title: '15-A 경멸 → 짜증',
        pose: '덫에 걸리지 않은 적을 보며 짜증을 드러냅니다.',
        lines: [['35f', '“아… 왜 안 걸리냐고!”']],
      },
      {
        title: '15-B 두려움 → 안도',
        pose: '겁먹은 연기를 풀고 안도하는 모습을 보입니다.',
        lines: [['35f', '“휴… 잘 버텼어요, 주인님!”']],
      },
    ],
  };

  function addBlinkComparison(page, wrapper) {
    const waiting = page === 14;
    let comparison = $('blinkComparison');
    if (!comparison) {
      comparison = make('div', 'blink-comparison');
      identify(comparison, 'blinkComparison');
      const copy = blinkComparisonCopy[page];
      const condition = waiting
        ? '진입 시 A/B를 50:50으로 한 번 결정 · 성공 또는 만료까지 유지'
        : '15쪽에서 정한 A/B를 이어받아 종결';
      comparison.append(make('p', 'blink-comparison-condition', condition));
      comparison.append(tabs);
      const cards = make('div', 'blink-comparison-branches');
      for (const branch of copy) {
        const card = make('div', 'blink-comparison-branch');
        card.append(make('p', 'blink-comparison-pose', branch.pose));
        const lines = make('dl', 'blink-comparison-lines');
        for (const [label, quote] of branch.lines)
          lines.append(make('dt', '', label), make('dd', '', quote));
        card.append(lines);
        cards.append(card);
      }
      comparison.append(cards);
      wrapper.replaceChildren(comparison);
      const summary = query('.detail-spec');
      if (waiting) {
        summary.append(branchNavigation);
        const control = make('label', 'blink-swap-toggle');
        const input = make('input');
        identify(input, 'blinkSwapToggle');
        input.type = 'checkbox';
        listen(input, 'change', () => {
          const id = ui.mode.branch === 0 ? 'branchA' : 'branchB';
          setMode(input.checked ? 'swap' + id : id, false, false);
        });
        control.append(input, document.createTextNode('10f 교대'));
        $('blinkAttackControl').before(control);
      } else {
        const summaryLine = make(
          'p',
          'blink-expiry-summary',
          '15f 캔슬 · 15–35f 무기 재결합 → 70f 모션 전환 → 90f 전투 대기'
        );
        summary.append(summaryLine);
      }
      identify(specPreview, 'specPreview');
      $('specSummaryLabel').textContent = waiting ? '대기 결과' : '공통 복귀';
    }
    wrapper.hidden = false;
    $('intentLabel').textContent = waiting ? '대기 감정선' : '이어받은 감정선';
    tabs.setAttribute('aria-label', '감정선 재생');
  }

  function selectBlinkBranch(id) {
    const swap = ui.p.page === 14 && ui.mode.swap !== undefined;
    setMode(swap ? 'swap' + id : id, true, false);
  }

  function updateBlinkComparison() {
    const comparison = $('blinkComparison');
    if (comparison) comparison.dataset.selected = ui.mode.branch === 0 ? 'A' : 'B';
    const toggle = $('blinkSwapToggle');
    if (toggle) toggle.checked = ui.mode.swap !== undefined;
  }

  function markBlinkOutcome(state) {
    const outcome = state.blink?.success ? 15 : state.f >= state.p.end ? 16 : null;
    for (const option of branchNavigation.children) {
      if (Number(option.dataset.destination) === outcome)
        option.setAttribute('aria-current', 'step');
      else option.removeAttribute('aria-current');
    }
  }

  const motionFallback = make('div', 'motion-fallback');
  const motionNotice = make('p', '', '3D 동작 화면을 불러올 수 없습니다.');
  motionNotice.setAttribute('role', 'status');
  const fallbackDiagram = make('button', '', '탑뷰 도표 확대');
  fallbackDiagram.type = 'button';
  fallbackDiagram.setAttribute('aria-haspopup', 'dialog');
  fallbackDiagram.setAttribute('aria-controls', diagramDialog.id);
  motionFallback.append(motionNotice, fallbackDiagram);
  motionFallback.hidden = true;
  $('motionStage').append(motionFallback);

  let carryBranch = shared.blinkBranch;
  let successLeadBranch = shared.blinkBranch;
  const blinkAttackPath = $('blinkAttackPath');
  const liberationDirection = [
    [
      { 'label': '카메라', 'text': '정면에서 얼굴과 어깨를 담는 클로즈업' },
      { 'label': '액션', 'text': '윙크하며 애교를 부리고, 눈 옆으로 작은 하트를 날림' },
    ],
    [
      { 'label': '카메라', 'text': '상반신과 촛대를 함께 담도록 빠르게 줌아웃' },
      { 'label': '액션', 'text': '왼손으로 증폭기를 잡아채며 촛대 둘레에 핏빛 안개가 퍼짐' },
    ],
    [
      { 'label': '카메라', 'text': '턴을 따라 우측으로 이동하며 전신과 바닥을 담음' },
      { 'label': '액션', 'text': '양손으로 촛대를 들고 턴. 쟁반의 피가 넘쳐 바닥에 고임' },
    ],
    [
      { 'label': '카메라', 'text': '후면 사선 전신 샷. 아우라를 담고 기본 시점으로 복귀' },
      { 'label': '액션', 'text': '포효와 함께 핏빛 아우라를 펼치며 “피의 안개”로 전환' },
    ],
  ];
  const diagram = createDiagramOutput({
    canvas,
    panel,
    font,
    $,
    query,
    markBlinkOutcome,
    trace: (...args) => surface.motionTrace(...args),
  });
  const diagramCue = diagram.cue;
  const pacer = new DisplayPacer();
  const layerClock = {
    route: () => ui.route,
    staging: () => ui.running && ui.speed === 1 && surface.asynchronous && pacer.spare,
  };
  const plotSlot = new DisplaySlot(layerClock, (packet, ctx) => diagram.present(packet, ctx));
  const boardSlot = new DisplaySlot(layerClock, showStoryboard);
  const rulerSlot = new DisplaySlot(layerClock, showTimeline);
  function flushViews() {
    plotSlot.flush();
    boardSlot.flush();
    rulerSlot.flush();
  }
  const presenter = new FramePresenter({
    hasSpareTick: () => pacer.spare,
    motion: () => (surface.available ? surface : null),
    diagram: { present: (packet, source) => plotSlot.offer(packet, source) },
    hud: showHud,
    storyboard: (packet) => boardSlot.offer(packet),
    specs: showSpecs,
    timeline: (packet) => rulerSlot.offer(packet),
    flushViews,
  });

  function cutFormat(page) {
    return page === 29 ? 'cutscene' : [30, 31, 32].includes(page) ? 'wide' : 'standard';
  }

  function cutFigure(cut, index, page, number, mirrored = false) {
    const fig = make('figure');
    fig.dataset.cut = index;
    fig.hidden = true;
    if (cut.image) {
      const button = make('button', 'image-button conti-image-field'),
        image = make('img');
      button.type = 'button';
      button.dataset.image = cut.image;
      button.setAttribute('aria-label', cut.title + ' 콘티 확대');
      image.decoding = 'async';
      boardBuffer.bind(image, cut.image);
      image.alt = cut.alt ?? cut.title;
      image.classList.toggle('mirrored-cut', mirrored);
      const caption = cut.portrait
        ? cut.alt
        : [14, 16].includes(page)
          ? page + 1 + '-' + (number === 0 ? 'A' : 'B')
          : '콘티 ' + String(number + 1).padStart(2, '0');
      const identifier = make('span', 'image-caption', caption);
      const originalCaption =
        (page >= 18 && page <= 33) ||
        ([14, 15, 16].includes(page) && cut.image.startsWith('assets/conti/page-' + page + '/'));
      identifier.classList.toggle('source-caption-alpha', originalCaption);
      identifier.setAttribute('aria-hidden', 'true');
      const frame = make(
        'span',
        cut.portrait ? 'conti-image-frame cycle-portrait' : 'conti-image-frame'
      );
      frame.append(image, identifier);
      button.append(frame, make('span', 'zoom-badge', '⌕ 확대'));
      button.addEventListener('click', () => {
        pause();
        syncImageDialog();
        imageDialog.showModal();
      });
      fig.append(button);
    } else {
      const tile = make('div', 'rule-card');
      tile.append(make('strong', '', cut.title));
      if (cut.mark) tile.append(make('span', '', cut.mark));
      fig.append(tile);
    }
    return fig;
  }

  function cutButton(title, index) {
    const button = make('button', 'process-seek', title);
    button.type = 'button';
    button.dataset.cutSeek = index;
    button.addEventListener('click', () => seekCut(index));
    return button;
  }

  function addFigures() {
    cutStrip.replaceChildren();
    cutSequence.replaceChildren();
    cycleHits.replaceChildren();
    const { p } = ui;
    cutStrip.dataset.format = cutFormat(p.page);
    for (const key of ['sourcePage', 'sourceCut', 'attack']) delete cutStrip.dataset[key];
    $('contiLabel').textContent = '콘티';
    cycleHits.hidden = p.move !== 'cycle';
    query('.cycle-controls').hidden = p.move !== 'cycle';
    if (p.move === 'cycle') return;
    ui.route.pageCuts.forEach((cut, i) => {
      cutSequence.append(cutButton(cut.title, i));
      cutStrip.append(cutFigure(cut, i, p.page, i));
    });
  }

  function planCycleNavigation(p, mode) {
    const clips = ui.route.cycleClips,
      chapters = new Set(),
      attacks = new Set();
    cycleSteps.replaceChildren();
    cycleHits.replaceChildren();
    clips.forEach(({ chapter, attack }, index) => {
      if (mode.full && !chapters.has(chapter)) {
        const button = cutButton(
          chapter === 0
            ? '산화 반주 → 아코 변주'
            : chapter === 4
              ? '강화 일반 공격 1–5타'
              : p.sections[chapter].title,
          index
        );
        button.dataset.chapter = chapter;
        cycleSteps.append(button);
        chapters.add(chapter);
      }
      if (attack !== undefined && !attacks.has(attack)) {
        const button = cutButton(attack + '타', index);
        button.dataset.attack = attack;
        button.setAttribute('aria-label', '일반 공격 ' + attack + '타로 이동');
        cycleHits.append(button);
        attacks.add(attack);
      }
    });
    if (!mode.full) {
      const episode = mode.list.at(-1);
      const recovery =
        episode.mode.soloEnd ?? episode.base.segments.find((s) => s.performance)?.start;
      const index = clips.findIndex((clip) => clip.frame >= episode.start + recovery);
      const count = attacks.size;
      cycleSteps.append(cutButton(count === 1 ? '평타 1타' : '평타 1–' + count + '타', 0));
      if (index > 0) cycleSteps.append(cutButton('복귀 연기', index));
    }
  }

  function planCutNavigation() {
    const { p, mode } = ui;
    delete cutStrip.dataset.activeCut;
    if (p.move === 'cycle') {
      planCycleNavigation(p, mode);
      return;
    }
    [...cutSequence.children].forEach((button, i) => {
      button.disabled = !ui.route.cutTargets[i];
    });
  }

  function showProcessHead(index) {
    const { p, mode } = ui;
    if (p.page === 8 || p.page === 14 || p.page === 16) {
      assign(processHead, 'hidden', true);
      assign($('cutIndex'), 'hidden', false);
      return;
    }
    const route = ui.route.cutTargets
      .map((target, cut) => ({ ...target, cut }))
      .filter((target) => target.mode === mode.id)
      .sort((a, b) => a.frame - b.frame);
    const position = route.findIndex((target) => target.cut === index);
    const sequential =
      position >= 0 &&
      route.length > 1 &&
      route.every((target, step) => step === 0 || target.frame > route[step - 1].frame);
    const show = sequential;
    processHead.hidden = !show;
    $('cutIndex').hidden = show;
    if (!show) return;
    const segment = ui.route.segments.findLast((segment) => segment.start <= route[position].frame);
    const kind = p.page === 29 ? '컷신' : segment?.performance ? '연기' : '액션';
    processHead.querySelector('.process-no').textContent = position + 1;
    processHead.querySelector('.process-kind').textContent = kind;
    processHead.setAttribute('aria-label', kind + ' ' + (position + 1) + ' / ' + route.length);
  }

  function seekCut(index) {
    if (!canRun()) return;
    const prior = ui.mode;
    if (!ui.selectCut(index)) return;
    if (prior !== ui.mode) syncMode(false);
    render();
  }

  function adjacentCut(direction, imagesOnly = false) {
    const index = +cutStrip.dataset.activeCut;
    // The waiting image precedes the expiry cut for the chosen A/B branch.
    // After that first step both comparison cuts remain directly accessible.
    if (index === -1 && direction > 0 && ui.p.page === 16) {
      const same = ui.route.cutTargets.findIndex(
        (target, i) => target?.mode === ui.mode.id && (!imagesOnly || ui.route.pageCuts[i].image)
      );
      if (same >= 0) return same;
    }
    const clips = ui.p.move === 'cycle' ? ui.route.cycleClips : null;
    for (let i = index + direction; i >= 0 && i < ui.route.cutTargets.length; i += direction) {
      if (!ui.route.cutTargets[i]) continue;
      if (!imagesOnly || (clips ? clips[i].step : ui.route.pageCuts[i]).image) return i;
    }
  }

  function moveCut(direction, imagesOnly = false) {
    const index = adjacentCut(direction, imagesOnly);
    if (index !== undefined) seekCut(index);
  }

  function syncImageDialog() {
    const image = cutStrip.querySelector('figure.active img');
    if (!image) {
      if (imageDialog.open) imageDialog.close();
      return;
    }
    const src = image.dataset.original ?? image.getAttribute('src');
    if (largeImage.getAttribute('src') !== src) largeImage.src = src;
    largeImage.alt = image.alt;
    largeImage.classList.toggle('mirrored-cut', image.classList.contains('mirrored-cut'));
    const focus = document.activeElement;
    zoomPrevCut.disabled = adjacentCut(-1, true) === undefined;
    zoomNextCut.disabled = adjacentCut(1, true) === undefined;
    if (focus === zoomPrevCut && zoomPrevCut.disabled) zoomNextCut.focus();
    if (focus === zoomNextCut && zoomNextCut.disabled) zoomPrevCut.focus();
  }

  // Reuse the detached image and caption of the first non-portrait cue.
  // It has no focus target or layout cost before the authored cue is shown.
  let firstPanel;
  function primeFirstCut(clip) {
    const i = ui.route.cycleClips.indexOf(clip);
    const fig = cutFigure(clip.step, i, clip.source.page, clip.cut, clip.mirrored);
    firstPanel = { route: ui.route, index: i, fig };
    fig
      .querySelector('img')
      ?.decode?.()
      .catch(() => {});
  }
  function showCut(index) {
    const { p, mode } = ui,
      clip = p.move === 'cycle' ? ui.route.cycleClips[index] : null;
    const step = clip?.step ?? ui.route.pageCuts?.[index];
    if (!step) return;
    const source = clip?.source ?? p;
    const repeated = repeatsPitchCuts(p, mode) && index >= 2;
    const sourceIndex = clip?.cut ?? (repeated ? index - 2 : index);
    if (clip) {
      cutStrip.dataset.format = cutFormat(source.page);
      cutStrip.dataset.sourcePage = source.page;
      cutStrip.dataset.sourceCut = sourceIndex;
      cutStrip.dataset.attack = clip.attack ?? '';
      const primed = firstPanel?.route === ui.route && firstPanel.index === index;
      cutStrip.replaceChildren(
        primed ? firstPanel.fig : cutFigure(step, index, source.page, sourceIndex, clip.mirrored)
      );
      if (primed) firstPanel = undefined;
      for (const button of cycleHits.children) {
        if (+button.dataset.attack === clip.attack) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
    }
    cutStrip.dataset.activeCut = index;
    for (const fig of cutStrip.children) {
      const show = +fig.dataset.cut === index;
      fig.hidden = !show;
      fig.classList.toggle('active', show);
    }
    if (isActive) updatePaperImage();
    const stages = clip ? cycleSteps : cutSequence;
    const activeStep = clip
      ? [...stages.children].findLast((button) => +button.dataset.cutSeek <= index)
      : stages.children[index];
    for (const button of stages.children) {
      const active = button === activeStep;
      if (active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    $('prevCut').disabled = !ui.route.cutTargets.slice(0, index).some(Boolean);
    $('nextCut').disabled = !ui.route.cutTargets.slice(index + 1).some(Boolean);
    $('cutIndex').value = index + 1 + ' / ' + ui.route.cutTargets.length;
    showProcessHead(index);
    $('currentCut').textContent = step.title;
    const captions = portfolioCopy[source.page]?.cuts ?? [];
    const file = step.image?.split('/').at(-1);
    const byAsset = file ? captions.find((c) => c.file === file) : null;
    let caption = step.portrait
      ? ''
      : (byAsset?.text ??
        (clip ? step.caption : undefined) ??
        (captions.length === source.sections.length ? captions[sourceIndex]?.text : ''));
    const leftPitch =
      source.page === 27 && sourceIndex < 2 && (clip ? clip.attack === 4 : repeated);
    if (caption && (clip?.mirrored || leftPitch)) caption = caption.replaceAll('오른손', '왼손');
    if (source.page === 29) {
      const cues = liberationDirection[sourceIndex];
      if (cues) caption = cues.map((item) => item.text).join(' · ');
    }
    if (source.page === 27 && sourceIndex < 2 && !clip) {
      $('currentCut').textContent =
        (leftPitch ? '왼손' : '오른손') +
        (sourceIndex === 0 ? ' · 응집 준비' : leftPitch ? ' · 87f 발사' : ' · 39f 발사');
    }
    $('currentCutCopy').textContent = caption ?? '';
    $('currentCutCopy').hidden = !caption;
    if (imageDialog.open) syncImageDialog();
  }

  function intentSection(label, items, { cueLabels = false } = {}) {
    const section = make('section', 'intent-section');
    const body = make('div', 'intent-items');
    const classification = ['전투 기획', '캐릭터 기획', '컷신 연출', '콘티 연출'].includes(label);
    if (label) section.append(make('h3', classification ? 'classification-label' : '', label));
    else section.classList.add('intent-section-wide');
    section.append(body);
    for (const item of items) {
      if (cueLabels && item.label) {
        const cue = make('div', 'intent-cue');
        cue.append(make('span', 'intent-cue-label', item.label), make('p', '', item.text));
        body.append(cue);
      } else body.append(make('p', '', item.text));
    }
    return section;
  }

  function addIntent() {
    const wrapper = query('.intent-copy'),
      conditions = query('.spec-conditions');
    const groups = portfolioCopy[ui.p.page]?.groups ?? [];
    const intent = groups.filter((g) => g.label !== '조건');
    const page = ui.p.page;
    if (page === 14 || page === 16) {
      addBlinkComparison(page, wrapper);
      conditions.replaceChildren();
      conditions.hidden = true;
      return;
    }
    $('intentLabel').textContent = '기획 의도';
    wrapper.replaceChildren(
      ...intent.map((g) =>
        intentSection(['기획 의도', '이 페이지 읽는 법'].includes(g.label) ? '' : g.label, g.items)
      )
    );
    wrapper.hidden = !wrapper.children.length;
    conditions.replaceChildren(
      ...groups
        .filter((g) => g.label === '조건')
        .map((g) =>
          intentSection(
            g.label,
            g.items.map((item) => ({ ...item, text: item.text.replace(/^(조건|연계 예시) /, '') }))
          )
        )
    );
    conditions.hidden = !conditions.children.length;
  }

  function blinkSuccessBranch(p, mode) {
    const events = eventsFor(p, mode);
    const follow = events.find((event) => event.additional);
    if (!follow) {
      const end = events.find((event) => event.kind === 'phase').frame;
      return {
        title: '후속 입력 없음',
        result: `${end}f 고유 동작 종료 → 헛기침·자세 정돈·미소 → ${mode.end}f 복귀 완료`,
      };
    }
    const next = events.findLast((event) => event.kind === 'cancel').frame;
    const result =
      mode.follow === 'melee'
        ? `${follow.frame}f 올려 베기 별도 적중`
        : `${follow.frame}f 발사 → 비행 → 충돌 시 적중`;
    return {
      title: mode.follow === 'melee' ? '공격 입력 · 근거리' : '공격 입력 · 원거리',
      result: `${result} · ${next}f 다음 연계 · ${mode.end}f 액션 종료`,
    };
  }
  function buildBlinkSuccessRows() {
    const { p } = ui;
    const { frame, cancel } = p.attacks[0];
    const intent = $('intentLabel');
    intent.textContent = '공통 고유 타격';
    const intentBody = query('.intent-copy');
    intentBody.replaceChildren(
      intentSection('', [
        {
          text: `0f 성공·재출현 → 혈액구 포획·압축 → ${frame}f 파열·고유 타격 1회 → ${cancel}f 후속 연계 가능`,
        },
      ])
    );
    intentBody.hidden = false;
    $('specSummaryLabel').textContent = '후속 분기';
    specPreview.hidden = true;
    tabs.classList.add('blink-success-live-branches');
    tabs.setAttribute('aria-label', '고유 타격 뒤 후속 분기');
    tabs.setAttribute('aria-orientation', 'vertical');
    specPreview.before(tabs);
    for (const mode of ui.modes) {
      const button = $('mode-' + mode.id);
      const { title, result } = blinkSuccessBranch(p, mode);
      button.dataset.blinkBranch = mode.id;
      button.replaceChildren(
        make('strong', 'blink-success-choice', title),
        make('span', 'blink-success-outcome', result)
      );
    }
    const detail = query('.spec-conditions');
    const link = make('a', 'balance-detail-link', '24f를 기준으로 계수를 정한 이유 ↗');
    link.href = new URL('/kizaki-ako-balance.html#p14', import.meta.url).href;
    link.target = '_blank';
    link.rel = 'noopener';
    detail.replaceChildren(link);
    detail.hidden = false;
  }

  function blinkSuccessSpecs(p, mode) {
    const { frame, cancel } = p.attacks[0];
    const events = eventsFor(p, mode);
    const follow = events.find((event) => event.additional);
    const next = events.findLast((event) => event.kind === 'cancel');
    const phase = events.find((event) => event.kind === 'phase' && !event.additional);
    const common = {
      label: '고유 타격',
      row: null,
      kind: 'hit',
      values: [frame + 'f에 혈액구가 압축·파열하며 한 번 타격합니다.'],
    };
    const branch =
      mode.follow === 'melee'
        ? {
            label: '후속 판정',
            values: [follow.frame + 'f에 올려 베기가 적중합니다. 고유 타격과 별도로 판정합니다.'],
          }
        : mode.follow === 'ranged'
          ? {
              label: '후속 발사',
              values: [follow.frame + 'f에 투사체가 발사됩니다. 비행 후 충돌하면 적중합니다.'],
            }
          : { label: '수습 연기', values: [p.rows[0][2]] };
    const timing = follow
      ? cancel + 'f 반격 연결 · ' + next.frame + 'f 다음 연계 · ' + mode.end + 'f 액션 종료'
      : cancel +
        'f 후속 연계 가능 · ' +
        phase.frame +
        'f 미캔슬 시 고유 동작 종료 · ' +
        mode.end +
        'f 복귀 완료';
    const intent = mode.follow
      ? [
          {
            label: '연계 모션',
            row: null,
            kind: 'motion',
            values: ['현재 전투 모드의 일반 공격 3타 모션을 사용합니다.'],
          },
        ]
      : [];
    return [
      common,
      { ...branch, row: null, kind: 'blink-follow' },
      { label: '연계·종료', row: null, kind: 'frame', values: [timing] },
      ...intent,
    ];
  }

  function specRows() {
    const { p, mode } = ui,
      out = [];
    if (p.move === 'blinkSuccess') return blinkSuccessSpecs(p, mode);
    if (p.move === 'cycle') {
      if (!mode) return out;
      const steps = mode.ranges.map((e, i) => ({
        label: e.label,
        values: [e.start + 'f–' + e.end + 'f'],
        row: null,
        kind: 'cycle',
        step: i,
        start: e.start,
        end: e.end,
      }));
      if (mode.full) {
        const leave = mode.ranges.at(-1).start;
        steps.unshift({
          label: '아코 출전',
          values: [(leave / 60).toFixed(1) + '초 / 14초'],
          row: null,
          kind: 'cycle-summary',
        });
        for (const mark of mode.resources) {
          steps.push({
            label: mark.label,
            values: [mark.frame + 'f · ' + forteText(mark)],
            row: null,
            kind: 'cycle-resource',
          });
        }
        const starts = ui.route.cycleClips.filter(
          (clip, i, clips) => clip.attack && clip.attack !== clips[i - 1]?.attack
        );
        const endOfBasics = mode.ranges.find((range) => range.start === starts[0].frame).end;
        starts.forEach(({ attack, frame }, i) => {
          const end = starts[i + 1]?.frame ?? endOfBasics;
          steps.push({
            label: '일반 공격 ' + attack + '타',
            values: [frame + 'f–' + end + 'f'],
            row: null,
            kind: 'cycle',
            step: i,
            start: frame,
            end,
          });
        });
        for (const item of mode.list.filter(({ page }) => page >= 30 && page <= 32)) {
          item.base.attacks.forEach((attack, i) => {
            const number = 1 + 2 * (item.page - 30) + i;
            const start = item.start + (i ? item.base.attacks[i - 1].cancel : 0);
            const end =
              item.start + (i === item.base.attacks.length - 1 ? item.duration : attack.cancel);
            steps.push({
              label: '강화 ' + number + '타',
              values: [start + 'f–' + end + 'f'],
              row: null,
              kind: 'cycle',
              step: number,
              start,
              end,
            });
          });
        }
      }
      return steps;
    }
    for (const [rowIndex, row] of p.rows.entries()) {
      const multiple = p.rows.length > 1;
      if (multiple && ui.mode?.soloEnd && rowIndex > 0) continue;
      if (multiple) out.push({ label: row[0], heading: true, row: rowIndex });
      for (const [col, value] of row.entries()) {
        const header = p.headers[col];
        if (header === '타수') continue;
        const label = header.startsWith('프레임')
          ? '프레임'
          : header.includes('유도')
            ? '유도·이동'
            : header === '공격 판정'
              ? '공격 판정'
              : header;
        const kind =
          {
            '공격 판정': 'hit',
            '프레임': 'frame',
            '유도·이동': 'aim',
            '교대': 'swap',
            '캔슬': 'cancel',
          }[label] ?? '';
        let text = value;
        if (ui.mode?.soloEnd && kind === 'frame' && !multiple) {
          const first = p.attacks[0];
          text =
            '교대·발사 ' +
            first.frame +
            'f | 캔슬 ' +
            first.cancel +
            'f | 액션 ' +
            ui.mode.soloEnd +
            'f | 전체 ' +
            ui.mode.end +
            'f';
        }
        if (ui.mode?.soloEnd && header === '연계 예시') continue;
        if (p.page === 27 && kind === 'hit' && ui.mode?.soloEnd)
          text = '오른손으로 반경 2m의 혈액구를 던짐. 도표의 43f는 접촉 예시';
        if (p.page === 26 && kind === 'aim' && ui.mode?.soloEnd)
          text = '적의 높이와 방향에 맞춰 오른손으로 발사';
        const condensed =
          kind === 'frame' ? text.split(/(?<=f) (?=미입력|\d+f 연계 예시의)/) : [text];
        if (kind === 'hit' && p.page < 18) {
          const frames = p.attacks.slice(0, ui.mode?.n || p.attacks.length).map((a) => {
            if (a.count) return a.frame + 'f 동시 ' + a.count + '회';
            return (a.ticks ?? [])
              .map((frame) => {
                const hit =
                  p.page === 28 &&
                  p.events.find((event) => event.frame === frame && event.kind === 'hit');
                return hit ? hit.label.replace(' · ', ' ') : frame + 'f';
              })
              .join(' / ');
          });
          if (multiple) {
            if (frames[rowIndex]) condensed.push(frames[rowIndex]);
          } else if (frames.some(Boolean)) condensed.push(frames.filter(Boolean).join(' · '));
        }
        out.push({ label, row: multiple ? rowIndex : null, values: condensed, kind });
      }
      if (!multiple && p.events.some((e) => e.kind === 'swap')) {
        const events = eventsFor(p, ui.mode);
        const swaps = events.filter((e) => e.kind === 'swap'),
          cancels = events.filter((e) => e.kind === 'cancel');
        const both = p.attacks.length === 2 && !ui.mode?.soloEnd;
        const swapCopy = both
          ? [
              swaps.map((e) => e.frame + 'f').join(' / ') +
                '에 발사한 투사체는 교대해도 계속 날아갑니다.',
            ]
          : swaps.map((e) => e.description);
        const shortCancel = '부터 다음 공격으로 연계할 수 있습니다.';
        out.push({ label: '교대', row: null, values: swapCopy, kind: 'swap' });
        if (cancels.length)
          out.push({
            label: '캔슬',
            row: null,
            values:
              cancels.length === 1 && p.page >= 18
                ? [cancels[0].description]
                : [cancels.map((e) => e.frame + 'f').join(' / ') + shortCancel],
            kind: 'cancel',
          });
      }
    }
    return out;
  }
  function addSpecs() {
    specs.replaceChildren();
    delete specPreview.dataset.signature;
    for (const row of specRows()) {
      const el = make('div', row.heading ? 'row-label' : '');
      if (row.row !== null) el.dataset.row = row.row;
      if (row.heading) {
        el.append(make('dt', '', row.label), make('dd'));
      } else {
        el.dataset.kind = row.kind;
        if (row.step !== undefined) {
          el.dataset.start = row.start;
          el.dataset.end = row.end;
        }
        const value = make('dd');
        for (const datum of row.values) value.append(make('span', 'datum', datum));
        el.append(make('dt', '', row.label), value);
      }
      specs.append(el);
    }
  }
  function addTabs() {
    tabs.replaceChildren();
    const cycle = ui.p.move === 'cycle';
    const single = ui.p.page === 29 || ui.p.page === 33;
    tabs.setAttribute('role', single ? 'group' : 'tablist');
    tabs.setAttribute(
      'aria-label',
      single ? '재생 초기화' : cycle ? '출전 사이클 전투 모드' : '판정 재생 방식'
    );
    modePanel.setAttribute('role', single ? 'group' : 'tabpanel');
    if (cycle) {
      cycleReplay.replaceChildren(
        ...[...ui.modes]
          .sort((a, b) => Number(b.full) - Number(a.full))
          .map((mode) => new Option(mode.full ? mode.title : '일반 공격 ' + mode.title, mode.id))
      );
    }
    const options = cycle
      ? cycleKinds
      : ui.p.page === 14
        ? ui.modes.filter((mode) => mode.swap === undefined)
        : ui.modes;
    for (const { id, title } of options) {
      const label =
        ui.p.page === 16
          ? blinkComparisonCopy[16][id === 'branchA' ? 0 : 1].title
          : single
            ? (ui.p.page === 29 ? '컷신' : '교대 후 발동') + ' 첫 프레임으로'
            : title;
      const button = make('button', single ? 'mode-reset' : '', label);
      identify(button, (cycle ? 'cycle-kind-' : 'mode-') + id);
      button.type = 'button';
      if (!single) button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', modePanel.id);
      button.addEventListener('click', () => {
        if (cycle) setCycleKind(id);
        else if (ui.p.page === 14 || ui.p.page === 16) selectBlinkBranch(id);
        else setMode(id, true);
      });
      tabs.append(button);
    }
    if (ui.p.page === 15) buildBlinkSuccessRows();
  }
  function timelineEvents() {
    const { p, mode } = ui;
    const events = eventsFor(p, mode)
      .filter((event) => p.move !== 'cycle' || event.kind !== 'phase')
      .map((event) => {
        if (p.move === 'beam' && event.kind === 'hit')
          return { ...event, label: event.frame + 'f · 분사 시작' };
        if (p.page === 15 && event.additional) return { ...event, additional: false };
        return event;
      });
    if (p.page === 15 && ui.route.blinkContact !== null && ui.route.blinkContact !== undefined) {
      events.push({
        frame: ui.route.blinkContact,
        kind: 'hit',
        label: ui.route.blinkContact + 'f · 예시 접촉',
        description: '현재 탑뷰의 예시 접촉',
        additional: true,
      });
      events.sort((a, b) => a.frame - b.frame);
    }
    return events;
  }

  // This meter belongs to Ako even while the combat HUD shows a teammate.
  const fortePanel = $('cycleForte');
  const forteCause = {
    start: '비전투 시작',
    intro: '변주 스킬 적중',
    skill: '공명 스킬 첫 적중',
    basic: '일반 공격 5타 마지막 적중',
    release: '공명 해방 발동',
    restore: '강화 일반 공격 종료',
  };
  function forteText(mark) {
    if (mark.key === 'start') return '비전투 상태에서 ' + mark.held + '칸으로 시작';
    const change = mark.reset ? '전량 소비' : mark.key === 'restore' ? '1칸 회복' : '1칸 획득';
    return forteCause[mark.key] + ' · ' + change + ' · ' + mark.before + '칸 → ' + mark.held + '칸';
  }
  function buildForte() {
    if (!fortePanel) return;
    fortePanel.hidden = !ui.mode.full;
    const steps = fortePanel.querySelector('.forte-steps');
    steps.replaceChildren();
    delete fortePanel.dataset.current;
    if (!ui.mode.full) return;
    for (const mark of ui.mode.resources) {
      const button = make('button', 'forte-step');
      button.type = 'button';
      button.dataset.key = mark.key;
      button.dataset.frame = mark.frame;
      button.title = mark.frame + 'f · ' + forteText(mark);
      button.setAttribute('aria-label', button.title + ' 시점으로 이동');
      const cells = make('span', 'forte-cells');
      cells.setAttribute('aria-hidden', 'true');
      for (let n = 1; n <= 4; n++) cells.append(make('i', n <= mark.held ? 'filled' : ''));
      button.append(
        make('span', 'forte-name', mark.label),
        cells,
        make('span', 'forte-total', mark.held + '칸')
      );
      button.addEventListener('click', () => seek(mark.frame, 'resource'));
      steps.append(button);
    }
  }
  function syncForte(state) {
    const mark = state.forteEvent;
    if (!mark || !fortePanel || fortePanel.dataset.current === mark.key) return;
    fortePanel.dataset.current = mark.key;
    fortePanel.dataset.held = state.akoForte;
    $('forteResult').textContent = mark.frame + 'f  ·  ' + forteText(mark);
    for (const button of fortePanel.querySelectorAll('.forte-step')) {
      if (button.dataset.key === mark.key) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
  }
  function addForteMarkers() {
    // Use the existing 0f boundary and swap pin at the two shared positions.
    // The fifth hit and release can be only two frames apart. Their labels
    // extend in opposite directions and their stems stay on the real frames.
    for (const mark of ui.mode.resources) {
      if (mark.key === 'start' || mark.key === 'restore') continue;
      const button = make('button', 'forte-mark');
      button.type = 'button';
      button.dataset.frame = mark.frame;
      button.dataset.key = mark.key;
      button.style.left = (100 * mark.frame) / ui.mode.end + '%';
      button.title = forteText(mark);
      button.setAttribute('aria-label', mark.frame + 'f · ' + button.title);
      const action = {
        intro: '변주 +1칸',
        skill: '공명 스킬 +1칸',
        basic: '일반 공격 +1칸',
        release: '공명 해방 전량 소비',
      };
      button.append(make('span', '', mark.frame + 'f · ' + action[mark.key]));
      button.addEventListener('click', () => seek(mark.frame, 'resource'));
      timeLine.append(button);
    }
  }
  if (fortePanel) {
    listen(document.querySelector('[data-open-rotation]'), 'click', (event) => {
      if (
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      )
        setMode('rotation', false, false);
    });
  }

  function addBlinkFlight() {
    if (ui.p.page !== 15) return;
    const stage = track.parentElement;
    stage.querySelector('.blink-source-flight')?.remove();
    const whole = $('storyboard');
    const { p, mode } = ui;
    const isRanged = mode.follow === 'ranged';
    whole.dataset.blinkFlight = String(isRanged);
    if (!isRanged) return;
    const line = make('div', 'blink-source-flight');
    line.setAttribute('role', 'group');
    line.setAttribute('aria-label', '원거리 투사체 시간축');
    line.append(make('span', 'blink-flight-title', '투사체'), make('div', 'blink-flight-rail'));
    const stops = [{ kind: 'launch', frame: blinkShotFrame, label: '발사' }];
    if (ui.route.blinkContact !== null)
      stops.push({ kind: 'contact', frame: ui.route.blinkContact, label: '예시 접촉' });
    const duration = ui.route.blinkContact ?? mode.end;
    const span = make('div', 'blink-flight-span');
    span.style.left = (100 * blinkShotFrame) / mode.end + '%';
    span.style.width = (100 * (duration - blinkShotFrame)) / mode.end + '%';
    line.append(span);
    for (const { kind, frame, label } of stops) {
      const link = make('button', 'blink-flight-stop', frame + 'f · ' + label);
      link.type = 'button';
      link.dataset.frame = String(frame);
      link.dataset.blinkFlightEvent = kind;
      link.style.left = (100 * frame) / mode.end + '%';
      link.addEventListener('click', () => seek(frame, kind === 'contact' ? 'hit' : 'phase'));
      line.append(link);
    }
    line.append(make('span', 'blink-flight-cursor'));
    stage.append(line);
  }
  let telemetry;
  function addTimeline() {
    all('.time-track>.time-segment,.time-track>.time-boundaries').forEach((e) => e.remove());
    timeLine.replaceChildren();
    const { end, n } = ui.mode;
    for (const s of ui.route.segments) {
      const segment = make(
        'div',
        'time-segment ' + (s.performance ? 'segment-performance' : 'segment-action')
      );
      segment.style.flexBasis = (s.length / end) * 100 + '%';
      segment.style.flexShrink = '0';
      const width = (1668 * s.length) / end;
      if (width >= 24) segment.append(make('span', '', s.length + 'f'));
      segment.title = s.start + '–' + (s.start + s.length) + 'f';
      if (s.label) {
        segment.dataset.sourcePage = s.sourcePage;
        segment.dataset.sourceEnd = s.sourceEnd;
        segment.dataset.cancel = String(s.cancel);
        segment.title =
          s.label + ' · ' + segment.title + (s.cancel ? ' · ' + s.sourceEnd + 'f 캔슬' : '');
      }
      track.insertBefore(segment, timeLine);
    }
    const marks = make('div', 'time-boundaries');
    function addBoundary(f, label, cls) {
      const b = make('button', 'time-boundary ' + cls, label);
      b.type = 'button';
      b.dataset.frame = f;
      b.addEventListener('click', () => seek(f));
      if (cls === 'boundary-action-end') b.style.left = (f / end) * 100 + '%';
      marks.append(b);
    }
    addBoundary(0, ui.p.page === 16 ? '0f = 15쪽 대기 만료 72f' : '0f', 'boundary-start');
    const performance = ui.route.segments.find((s) => s.performance);
    query('.zone-performance').hidden = !performance;
    if (performance) addBoundary(performance.start, performance.start + 'f', 'boundary-action-end');
    addBoundary(end, end + 'f', 'boundary-full-end');
    track.insertBefore(marks, timeLine);
    addBlinkFlight();
    const events = timelineEvents();
    if (ui.p.page === 8 && ui.mode.full) addForteMarkers();
    const jump = $('timelineJump');
    jump.replaceChildren(
      new Option('선택', ''),
      ...events.map(
        (event, i) =>
          new Option(
            event.label.startsWith(event.frame + 'f')
              ? event.label
              : event.frame + 'f · ' + event.label,
            String(i)
          )
      )
    );
    $('timelineJumpRow').hidden = !events.length;
    const icons = $('originalFramePins').content;
    for (const e of events.filter((event) => !event.additional)) {
      const button = make('button', 'time-pin pin-' + e.kind);
      button.type = 'button';
      button.dataset.kind = e.kind;
      button.dataset.frame = e.frame;
      if (e.labelSide) button.dataset.labelSide = e.labelSide;
      button.style.left = (100 * e.frame) / end + '%';
      button.title = e.description;
      button.setAttribute('aria-label', e.label);
      const icon = icons.querySelector('[data-pin-icon="' + e.kind + '"]');
      if (icon) {
        button.classList.add('has-glyph');
        button.append(icon.cloneNode(true));
        const sameFrame = events.filter(
          (other) => other.frame === e.frame && !other.additional && other.kind !== 'phase'
        );
        if (sameFrame.length === 1) {
          button.append(make('span', 'pin-frame', e.label));
        } else {
          const first = e === sameFrame[0];
          button.dataset.pair = first ? 'left' : 'right';
          if (first) {
            const kinds = sameFrame.map((other) => other.label.split(' · ').at(-1));
            button.append(make('span', 'pin-frame', e.frame + 'f · ' + kinds.join('·')));
          }
        }
      } else {
        button.append(make('span', 'pin-frame', e.label));
      }
      button.addEventListener('click', () => seek(e.frame, e.kind));
      timeLine.append(button);
    }
    fitFramePins();
    const { p, mode } = ui;
    const options = p.page === 15 || p.page === 8 ? timelineEvents() : eventsFor(p, mode);
    const steps = all('.time-track>.time-segment');
    const markers = all('.timeline-area button[data-frame]').map((node) => ({
      node,
      frame: +node.dataset.frame,
    }));
    const rows = [...specs.children].map((row, i) => ({
      i,
      row,
      kind: row.dataset.kind,
      attack: row.dataset.row === undefined ? null : Number(row.dataset.row),
      from: +row.dataset.start,
      to: +row.dataset.end,
      label: row.classList.contains('row-label'),
    }));
    const changes = new Set([0, 1, Math.max(0, mode.swap - 6), Math.max(0, mode.swap - 6) + 1]);
    for (const row of rows)
      if (row.kind === 'cycle') {
        changes.add(row.from);
        changes.add(row.to);
      }
    telemetry = { options, steps, markers, rows, changes, notice: query('.spec-content') };
  }
  function fitFramePins() {
    if (ui.p.page === 8 && ui.mode.full) return;
    const width = timeLine.clientWidth;
    if (!width) return;
    // Measure on the unscaled paper. Rotation, browser zoom and the physical
    // pixel ratio must never affect the selected frame or strip the event name.
    const pins = [...timeLine.querySelectorAll('.has-glyph')];
    const spread = (slots, gap) => {
      if (!slots.length) return;
      slots.sort((a, b) => a.x - b.x);
      const packs = [];
      for (const s of slots) {
        let group = { members: [s], sum: s.x - s.w / 2, w: s.w };
        while (packs.length) {
          const p = packs.at(-1);
          if (p.sum / p.members.length + p.w + gap <= group.sum / group.members.length) break;
          packs.pop();
          group = {
            members: [...p.members, ...group.members],
            w: p.w + gap + group.w,
            sum: p.sum + group.sum - (p.w + gap) * group.members.length,
          };
        }
        packs.push(group);
      }
      let from = 0;
      for (const pack of packs) {
        let left = Math.max(from, Math.min(width - pack.w, pack.sum / pack.members.length));
        for (const s of pack.members) {
          s.offset = left + s.w / 2 - s.x;
          left += s.w + gap;
        }
        from = left;
      }
      let right = width;
      for (const s of slots.slice().reverse()) {
        s.offset = Math.min(s.offset, right - s.w / 2 - s.x);
        right = s.x + s.offset - s.w / 2 - gap;
      }
    };
    const icons = pins.map((node) => ({
      node,
      w: node.offsetWidth,
      x:
        (parseFloat(node.style.left) * width) / 100 +
        (node.dataset.pair === 'left' ? -15 : node.dataset.pair === 'right' ? 15 : 0),
    }));
    spread(icons, 3);
    const labels = [];
    for (const icon of icons) {
      const label = icon.node.querySelector('.pin-frame');
      if (!label) continue;
      const w = label.offsetWidth;
      const center = icon.x + icon.offset + (icon.node.dataset.pair === 'left' ? 15 : 0);
      const correction =
        icon.node.dataset.labelSide === 'before'
          ? -(w + icon.w) / 2
          : icon.node.dataset.labelSide === 'after'
            ? (w + icon.w) / 2
            : 0;
      labels.push({ node: label, w, x: center + correction });
    }
    spread(labels, 13);
    for (const input of [...icons, ...labels]) {
      const value = Math.abs(input.offset) < 0.1 ? '' : input.offset.toFixed(1) + 'px 0';
      if (input.node.style.translate !== value) input.node.style.translate = value;
    }
  }
  function resizeMotion() {
    const enlarged = $('view3dDialog').open;
    const viewport = enlarged ? $('view3dMount') : $('gameView');
    const w = viewport.clientWidth,
      h = viewport.clientHeight;
    if (w && h) surface.resize(w, h);
    if (w) $('gameView').style.setProperty('--hud-scale', w / 540);
  }
  function setPage(page, record = false, preferredMode, targetFrame, match) {
    if (record) {
      go(page);
      return;
    }
    scene = source.actions.scene(page, { stance: cycleKind, path: blinkAttackPath.value });
    const initialIndex = page === 14 || page === 16 ? shared.blinkBranch : 0;
    const defaultId = page === 8 ? 'rotation' : (scene.modes[initialIndex] ?? scene.modes[0]).id;
    const initial = scene.modes.find((mode) => mode.id === preferredMode)?.id ?? defaultId;
    ui.selectMode(scene, initial, { lead: shared.blinkBranch, frame: targetFrame, match });
    $('blinkAttackControl').hidden = page !== 14;
    $('blinkHostileLegend').hidden = ![14, 15, 16].includes(page);
    $('intentView').scrollTop = 0;
    diagram.setPage(page);
    $('storyboard').dataset.page = page;
    $('storyboard').dataset.part = page === 8 ? '2' : page < 17 ? '3' : '4';
    const displayPage = root.dataset.folio;
    query('.doc-header span').textContent =
      (page === 8 ? 'PART 02' : page < 17 ? 'PART 03' : 'PART 04') + ' · ' + displayPage;
    query('.kicker').textContent =
      page === 8
        ? '한 번의 출전 사이클 · ' +
          cycleKinds.find((kind) => kind.id === cycleKind).title +
          ' 모드'
        : page < 17
          ? '블러드 블링크'
          : '액션 연속성 명세';
    query('.zone-action').textContent = page === 14 ? '선행 구간' : '액션 통제 구간';
    query('.zone-performance').textContent = page === 14 ? '무적 연기 구간' : '캐릭터 연기 구간';
    for (const swatch of ['.hit-swatch', '.hit-dot'])
      query('.legend ' + swatch).parentElement.hidden =
        (page < 17 && ![8, 15].includes(page)) || page === 29;
    if (branchNavigation) {
      branchNavigation.replaceChildren();
      branchNavigation.hidden = false;
      const paths =
        page === 14
          ? [
              [15, '공격이 닿으면 성공 · 16쪽 →'],
              [16, '72f까지 닿지 않으면 만료 · 17쪽 →'],
            ]
          : [[14, '대기 연기 · 15쪽 →']];
      for (const [destination, label] of paths) {
        const button = make('button', 'expiry-link', label);
        button.type = 'button';
        button.dataset.destination = destination;
        if (destination === 16) identify(button, 'expiryLink');
        button.addEventListener('click', () => {
          if (page === 14) {
            shared.blinkBranch = ui.mode.branch;
            shared.blinkFocusPage = destination;
          }
          setPage(destination, true);
        });
        branchNavigation.append(button);
      }
    }
    let frozen = $('frozenLegend');
    if (!frozen) {
      frozen = make('span', '', '전투 시간 정지 · 무적');
      identify(frozen, 'frozenLegend');
      query('.legend').append(frozen);
    }
    frozen.hidden = page !== 29;
    query('.doc-footer span').textContent =
      displayPage + ' / 34 · ' + (page === 8 ? 'CHARACTER PROPOSAL' : 'ACTION SPECIFICATION');
    query('h1').textContent = ui.p.title;
    $('storyboard').setAttribute('aria-label', ui.p.title);
    let bombLegend = $('bombLegend');
    if (!bombLegend) {
      bombLegend = make('span');
      identify(bombLegend, 'bombLegend');
      bombLegend.append(make('i', 'bomb-swatch'), document.createTextNode('혈액구'));
      query('.legend .hit-swatch').parentElement.before(bombLegend);
    }
    bombLegend.hidden = page !== 28;
    const release = query('.legend .aim-line').parentElement;
    query('.legend .next-dot').parentElement.hidden = [12, 13, 15, 16, 29].includes(page);
    release.hidden =
      ['outro', 'heading', 'blinkWait', 'blinkExpiry', 'liberation'].includes(ui.p.move) ||
      page === 32;
    surface.resetActors();
    if (page !== 15 && page !== 27) addFigures();
    addIntent();
    addTabs();
    syncMode(false);
    render();
  }
  function setCycleKind(kind) {
    if (kind !== cycleKind) {
      const match = { route: ui.route, frame: ui.frame, running: false };
      cycleKind = kind;
      setPage(8, false, ui.mode.id, undefined, match);
    }
    $('cycle-kind-' + kind).focus({ preventScroll: true });
  }

  function setMode(id, focus = false, seekSwap = true, targetFrame) {
    if (isDisposed) return;
    ui.selectMode(scene, id, { lead: shared.blinkBranch, preview: seekSwap, frame: targetFrame });
    syncMode(focus);
    render();
  }
  function syncMode(focus) {
    firstPanel = undefined;
    const id = ui.mode.id;
    if (ui.p.page === 15) successLeadBranch = shared.blinkBranch;
    if (ui.mode.branch !== undefined) {
      carryBranch = ui.mode.branch;
      if (focus && ui.p.page === 14) shared.blinkBranch = carryBranch;
    }
    const cycle = ui.p.move === 'cycle';
    const selectedId = ui.p.page === 14 ? id.replace(/^swap/, '') : id;
    const selectedTab = cycle ? 'cycle-kind-' + cycleKind : 'mode-' + selectedId;
    if (ui.p.page === 14 || ui.p.page === 16) updateBlinkComparison();
    for (const button of tabs.children) {
      const active = button.dataset.akoRef === selectedTab;
      if (button.getAttribute('role') === 'tab') {
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
      }
      if (focus && active) button.focus({ preventScroll: true });
    }
    modePanel.setAttribute('aria-labelledby', $(selectedTab).id);
    if (cycle) cycleReplay.value = id;
    syncPlaybackPreferences();
    for (const node of sliders) {
      // The two player controls include the lead-in. The printed frame strip
      // and all of its pins start at the outcome (success or expiry) at 0f.
      node.min = node === detailScrub ? 0 : playbackStart();
      node.max = ui.mode.end;
    }
    if (ui.p.page === 15 || ui.p.page === 27) addFigures();
    planCutNavigation();
    addSpecs();
    buildForte();
    addTimeline();
    $('specDialog').scrollTop = 0;
  }
  // Set up the existing overlay in the last few samples of a cinematic.
  // Its semantic state stays hidden and inert until the actual cue. Building
  // portrait masks and control layers must not block the return to combat.
  let hidePreview;
  function warmHud(hud, preparing) {
    if (!preparing) {
      hidePreview?.();
      hidePreview = undefined;
      return;
    }
    if (hidePreview || !CSS.supports('filter', 'opacity(0)')) return;
    const old = hud.style.cssText,
      inert = hud.inert;
    hud.inert = true;
    hud.style.setProperty('filter', 'opacity(0)', 'important');
    hud.style.setProperty('display', 'block', 'important');
    hidePreview = () => {
      hud.style.cssText = old;
      hud.inert = inert;
    };
  }
  function showHud({ state, pilotId: pilot, resources, time, route }) {
    // Have the exact visible image element request its pixels ahead of an
    // ordinary cut. No new image URL, second layout or pending control.
    if (ui.running && route.pageCuts && !route.cycleClips) {
      const at = time.cursorF + 8;
      const idx = route.cutTargets.findIndex((t) => t?.frame === at && t.mode === route.modeId);
      const img = idx >= 0 && cutStrip.children[idx]?.querySelector('img');
      if (img?.currentSrc) img.decode?.().catch(() => {});
    }
    if (ui.p.page === 8 && ui.mode.full) syncForte(state);
    const { swapped, p } = state;
    const portr = $('hudSwapPortrait'),
      subject = { ako: '아코', sanhua: '산화', verina: '벨리나' }[pilot],
      standby = swapped ? '아코' : '산화';
    const member = swapped ? 'ako' : 'sanhua';
    if (portr.dataset.member !== member) {
      portr.dataset.member = member;
      portr.alt = '교대 대기 ' + standby;
      portraits.show(portr, swapped);
    }
    const touch = clamp((state.swapAge + 1) / 8),
      show = state.swapAge >= 0 && state.swapAge < 7 && ui.p.move !== 'outro';
    const slot = $('hudSwapSlot');
    if (show || slot.dataset.touch === '1') {
      slot.style.setProperty('--touch-scale', 1 + 0.56 * ease(touch));
      slot.style.setProperty('--touch-opacity', show ? 1 - touch * touch : 0);
      slot.dataset.touch = show ? '1' : '0';
    }
    // The pilot can change four samples after a full cycle starts. Keep
    // both sets of action glyphs in one grid cell, using visibility rather
    // than rebuilding the button layouts on the handover.
    const retain = ui.running && ui.mode.full && ui.p.page === 8;
    if (retain !== hasPairedIcons) {
      for (const icon of roleIcons) {
        icon.style.gridArea = retain ? '1 / 1' : '';
        icon.style.display = retain ? 'block' : '';
        if (!retain) icon.style.visibility = '';
      }
      hasPairedIcons = retain;
      prevRole = undefined;
    }
    if (retain && prevRole !== pilot) {
      for (const icon of roleIcons)
        icon.style.visibility =
          icon.classList.contains('hud-glyph-sanhua') === (pilot === 'sanhua')
            ? 'visible'
            : 'hidden';
      prevRole = pilot;
    }
    assign(gameView.dataset, 'actor', pilot);
    const supportPortrait = $('supportPortrait');
    if (supportPortrait) {
      const src = asset(
        pilot === 'verina' ? 'assets/portraits/sanhua.webp' : 'assets/portraits/verina.webp'
      );
      if (supportPortrait.getAttribute('src') !== src) supportPortrait.src = src;
      assign(supportPortrait, 'alt', pilot === 'verina' ? '교대 대기 산화' : '교대 대기 벨리나');
    }
    const hud = $('mobileHud');
    const film = p.move === 'liberation' && !state.done;
    // Hidden HUD sprites can lose their decoded backing during the cinematic.
    // Request fresh pixels before the authored end, without revealing a sprite
    // or delaying the transport. Reuse the same nodes and native image cache.
    if (film && ui.running && state.f === (state.motionEnd ?? ui.route.last) - 12) {
      for (const image of hud.querySelectorAll('img'))
        if (image.currentSrc) image.decode?.().catch(() => {});
    }
    assign(hud, 'hidden', film);
    warmHud(
      hud,
      film && ui.running && ui.mode.full && state.f >= (state.motionEnd ?? ui.route.last) - 9
    );
    const frozen = $('frozenLegend');
    assign(frozen, 'hidden', p.move !== 'liberation' || !!state.done);
    assign(
      hud.dataset,
      'skillActive',
      String(String(p.move === 'beam' && !swapped && state.f < 41))
    );
    assign(hud.dataset, 'stance', String(String(p.page === 20 && state.f >= 20)));
    assign(hud.dataset, 'forte', String(String(resources.display)));
    assign(hud.dataset, 'akoForte', String(state.akoForte ?? ''));
    attr(hud, 'aria-label', '조작 중 ' + subject + ' · 교대 대기 ' + standby + ', 벨리나');
  }
  function fitSpecPreview() {
    const rows = [...specPreview.children];
    for (const row of rows) row.hidden = false;
    if (ui.p.page === 8 && ui.mode.full) return; // One horizontal row with two columns.
    if (!specPreview.clientWidth) return;
    // Mobile paper can rotate the sheet. Fit rows in the sheet's layout coordinates.
    const preview = getComputedStyle(specPreview);
    const capacity =
      parseFloat(preview.height) -
      parseFloat(preview.borderTopWidth) -
      parseFloat(preview.borderBottomWidth);
    const heights = rows.map((row) => parseFloat(getComputedStyle(row).height));
    let used = 0;
    rows.forEach((row, index) => {
      if (index && used + heights[index] > capacity + 0.01) row.hidden = true;
      else used += heights[index];
    });
  }

  document.fonts.ready.then(fitSpecPreview);

  function showSpecPreview(rows, frame, cut) {
    const precise = (entry) => Number(entry.row.dataset.end) - Number(entry.row.dataset.start);
    const focused = rows.filter((entry) => entry.selected).sort((a, b) => precise(a) - precise(b));
    const specific = focused.some(({ row }) => row.dataset.kind === 'cycle')
      ? focused.slice(0, 1)
      : focused;
    const related = rows.filter(
      ({ row, selected }) => !selected && ['hit', 'aim', 'cycle-summary'].includes(row.dataset.kind)
    );
    const keyRow = rows.find(({ row }) =>
      ui.p.page === 29 ? row.querySelector('dt').textContent === '발동' : row.dataset.kind === 'hit'
    );
    const beginning = frame === 0 || frame === Math.max(0, ui.mode.swap - 6);
    const priority = beginning && keyRow ? [keyRow] : [];
    const ordered = [
      ...new Set([
        ...priority,
        ...specific,
        ...related,
        ...rows.filter((entry) => !entry.selected),
      ]),
    ].slice(0, 3);
    const signature = ordered.map(({ i, selected }) => i + ':' + selected).join('|');
    if (signature !== specPreview.dataset.signature) {
      specPreview.replaceChildren(...ordered.map(({ row }) => row.cloneNode(true)));
      specPreview.dataset.signature = signature;
      fitSpecPreview();
    }
    specPreview.dataset.frame = frame;
    specPreview.dataset.cut = cut;
  }

  const blinkPhaseLabel = {
    activation: '발동',
    mist: '안개화',
    waiting: '반격 대기',
    success: '성공',
    expiry: '만료',
  };

  function showBlinkLeadCut(state) {
    const cut = state.cut;
    const figure = cutStrip.querySelector('[data-blink-lead]');
    if (!figure || Number(figure.dataset.blinkLead) !== cut) {
      figure?.remove();
      const lead = cutFigure(state.p.sections[cut], -1, 14, cut);
      lead.dataset.blinkLead = cut;
      cutStrip.prepend(lead);
      for (const image of cutStrip.children) {
        image.hidden = image !== lead;
        image.classList.toggle('active', image === lead);
      }
      cutStrip.dataset.activeCut = -1;
      cutStrip.dataset.sourcePage = 14;
      cutStrip.dataset.sourceCut = cut;
      for (const button of cutSequence.children) button.removeAttribute('aria-current');
      processHead.hidden = true;
      $('cutIndex').hidden = false;
      $('cutIndex').value = '대기 ' + (cut === 0 ? 'A' : 'B');
      $('prevCut').disabled = true;
      $('nextCut').disabled = false;
      if (imageDialog.open) syncImageDialog();
    }
    $('currentCut').textContent = diagramCue(state);
    $('currentCutCopy').textContent = '';
  }

  function finishBlinkLeadCut() {
    const figure = cutStrip.querySelector('[data-blink-lead]');
    if (!figure) return;
    figure.remove();
    for (const key of ['sourcePage', 'sourceCut', 'activeCut']) delete cutStrip.dataset[key];
  }

  function showStoryboard({ state, cut, time: { cursorF: f }, route: { mode } }) {
    if (isActive) {
      const clips = ui.route.cycleClips;
      // Start the upcoming decode a few samples before a visible handover.
      // The visible figure keeps its own reference for as long as it is shown.
      const next = clips && ui.running ? clips.findLastIndex((c) => c.frame <= f + 3) : cut;
      // Keep the opening portrait separate from the first four story panels.
      const afterPortrait = ui.mode.full && cut === 0 && clips?.[0]?.step.portrait ? 1 : cut;
      boardBuffer.move(Math.max(afterPortrait, next));
    }
    if (state.prelude) showBlinkLeadCut(state);
    else {
      if (ui.blinkChain) finishBlinkLeadCut();
      if (+cutStrip.dataset.activeCut !== cut || !cutStrip.querySelector('figure.active'))
        showCut(cut);
    }
    $('storyboard').dataset.frame = f;
    assign($('storyboard').dataset, 'mode', mode.id);
    cutStrip.dataset.frame = f;
  }
  function showSpecs({
    state,
    cut,
    time: { cursorF: f },
    active,
    attackIndex,
    route: { mode, p },
  }) {
    // Continuous samples within the same rules interval do not change which
    // rows are shown. Scrubs, jumps and condition changes always re-evaluate.
    const prior = telemetry.frame;
    telemetry.frame = f;
    const key = String(active) + '/' + attackIndex;
    const next = prior + 1 === f && !state.prelude && !telemetry.wasPrelude;
    telemetry.wasPrelude = Boolean(state.prelude);
    if (next && telemetry.key === key && !telemetry.changes.has(f)) {
      if (p.page !== 15) {
        specPreview.dataset.frame = f;
        assign(specPreview.dataset, 'cut', String(cut));
      }
      return;
    }
    telemetry.key = key;
    const visibleSpecs = [];
    for (const { i, row, attack, kind, from, to, label } of telemetry.rows) {
      const matchesAttack = attack === null || attack === attackIndex;
      const fallback = p.rows.length > 1 && ['cancel', 'swap'].includes(active) && kind === 'frame';
      const cycleMatch = f >= from && (f < to || (f === mode.end && f === to));
      const selected =
        kind === 'cycle' ? cycleMatch : matchesAttack && (kind === active || fallback);
      if (selected) attr(row, 'aria-current', 'step');
      else row.removeAttribute('aria-current');
      row.classList.toggle('active', selected);
      assign(row.dataset, 'currentEvent', selected ? active : '');
      assign(row, 'hidden', kind === 'cycle' ? !cycleMatch : !matchesAttack);
      if (!row.hidden && kind !== 'cycle-resource' && !label)
        visibleSpecs.push({ row, i, selected });
    }
    if (p.page !== 15) {
      if (state.prelude) {
        specPreview.dataset.frame = f;
        assign(specPreview.dataset, 'cut', String(cut));
        const label = diagramCue(state);
        if (specPreview.dataset.signature !== 'blink-lead ' + label) {
          const row = make('div');
          row.append(make('dt', '', '블러드 블링크 발동'), make('dd', '', label));
          specPreview.replaceChildren(row);
          specPreview.dataset.signature = 'blink-lead ' + label;
        }
      } else showSpecPreview(visibleSpecs, f, cut);
    }
    const openSpecs = $('specToggle');
    openSpecs.hidden =
      !specs.querySelector(':scope > div:not([hidden])') && query('.spec-conditions').hidden;
  }
  function showTimeline({ state, cut, time: { cursorF: f }, route: { p, mode } }) {
    const start = playbackStart();
    const elapsed = (Math.max(0, f) / mode.end) * 100 + '%';
    const played = ((f - start) / (mode.end - start)) * 100 + '%';
    const clockText = String(f).padStart(2, '0') + ' / ' + mode.end + 'f';
    const phase = state.prelude ? blinkChainPhase(state) : p.page === 15 ? 'success' : 'expiry';
    const label = ui.blinkChain
      ? blinkPhaseLabel[phase] + ' ' + (state.prelude ? state.f + 'f' : clockText)
      : clockText;
    assign($('frameLabel'), 'value', label);
    assign($('frame3d'), 'value', label);
    for (const slider of sliders) {
      assign(slider, 'value', String(slider === detailScrub ? Math.max(0, f) : f));
      if (ui.blinkChain) attr(slider, 'aria-valuetext', label);
    }
    $('playerScrub').style.setProperty('--played', played);
    $('timeCursor').style.left = elapsed;
    telemetry.steps.forEach((el, i) => {
      const seg = ui.route.segments[i],
        on = f >= seg.start && (f < seg.start + seg.length || i === ui.route.segments.length - 1);
      el.classList.toggle('active', on);
      attr(el, 'aria-current', on ? 'step' : 'false');
    });
    for (const marker of telemetry.markers)
      marker.node.classList.toggle('active', marker.frame === f);
    if (p.page === 15 && mode.follow === 'ranged') {
      query('.blink-flight-cursor').style.left = elapsed;
    }
    const jumps = telemetry.options;
    const jumpIndex = jumps.findIndex((e) => e.frame === f && (!ui.event || e.kind === ui.event));
    assign($('timelineJump'), 'value', jumpIndex < 0 ? '' : String(jumpIndex));
    telemetry.notice.dataset.frame = f;
    assign(telemetry.notice.dataset, 'cut', String(cut));
    assign($('intentView').dataset, 'cut', String(cut));
    track.dataset.frame = f;
    assign($('prev'), 'disabled', f === start);
    assign($('next'), 'disabled', f >= mode.end);
    const middle = ui.running && f > start && f < mode.end && !surface.preparing;
    if (!middle || !telemetry.playing) updatePlaybackControls(f, mode.end);
    telemetry.playing = middle;
  }
  const surfacePlayback = [
    [$('motionPlayback'), '동작 애니메이션'],
    [$('diagramPlayback'), '탑뷰'],
  ];
  // A selection invalidates all input rights immediately. No click is buffered.
  const controlIds = [
    'play',
    'play3d',
    'motionPlayback',
    'diagramPlayback',
    'prev',
    'next',
    'reset',
    'timelineJump',
  ];
  function lockControls(waiting) {
    for (const id of controlIds) {
      const el = $(id);
      if (!el) continue;
      if (id === 'prev' || id === 'next') {
        el.disabled = waiting || (id === 'prev' ? ui.tick <= ui.first : ui.tick >= ui.route.last);
      } else el.disabled = waiting;
    }
    for (const range of sliders) range.disabled = waiting;
    if (waiting) {
      $('prevCut').disabled = $('nextCut').disabled = true;
      zoomPrevCut.disabled = zoomNextCut.disabled = true;
    } else if (cutStrip.dataset.activeCut !== undefined) {
      const index = Number(cutStrip.dataset.activeCut);
      $('prevCut').disabled = !ui.route.cutTargets.slice(0, index).some(Boolean);
      $('nextCut').disabled = !ui.route.cutTargets.slice(index + 1).some(Boolean);
      if (index === -1) {
        $('prevCut').disabled = true;
        $('nextCut').disabled = false;
      }
      zoomPrevCut.disabled = adjacentCut(-1, true) === undefined;
      zoomNextCut.disabled = adjacentCut(1, true) === undefined;
    }
    for (const group of [cutSequence, cycleSteps, cycleHits, track]) {
      if (group) group.inert = waiting;
    }
  }
  const stateText = {
    offline: '연결 대기 중',
    recovering: '자료 복구 중',
    unavailable: '자료 확인 중',
    preparing: '화면 준비 중',
  };
  let clearPaint;
  surface.onState = (state) => {
    clearPaint?.();
    clearPaint = undefined;
    if (state === 'preparing' && isActive && ui.route) {
      const clip =
        ui.mode.full && ui.route.cycleClips?.find((c) => c.step.image && !c.step.portrait);
      const preview = clip ? boardBuffer.preview(clip.step.image) : undefined;
      // The opening portrait is visible already. Leave the four following
      // unique cuts decoded before the first transport action.
      if (clip && ui.tick === ui.route.first) {
        boardBuffer.move(ui.route.cycleClips.indexOf(clip));
        if (clip.source) primeFirstCut(clip);
      }
      clearPaint = warmPaper(root, {
        hud: $('mobileHud'),
        strip: cutStrip,
        preview,
        standby: asset('assets/portraits/sanhua.webp'),
      });
    }
    root.dataset.preparation = state;
    if (state === 'loading')
      root.dataset.readerGeneration = String(1 + Number(root.dataset.readerGeneration || 0));
    const locked = state !== 'ready';
    if (locked) {
      ui.pause();
      stopClock();
    }
    gameView.setAttribute('aria-busy', String(locked));
    if (ui.route) updatePlaybackControls(ui.tick, ui.route.last);
  };
  gateFeedback(root, signal, {
    locked: () => isActive && surface.preparing,
    enabledKey: (e) => ['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code),
    button:
      '[data-ako-ref="play"],[data-ako-ref="play3d"],[data-ako-ref="motionPlayback"],[data-ako-ref="diagramPlayback"],[data-ako-ref="playerScrub"],[data-ako-ref="next"],[data-ako-ref="prev"]',
    target: (button) => button ?? $('play'),
  });
  function canRun() {
    return (
      isActive &&
      !isDisposed &&
      !document.hidden &&
      surface.available &&
      surface.scope?.route === ui.route
    );
  }

  function updatePlaybackControls(frame, end) {
    const start = playbackStart();
    const namedEntry = [14, 15, 16].includes(ui.p.page) ? '발동부터 재생' : '재생';
    const waiting = !printing && surface.preparing;
    const playText = waiting
      ? (stateText[surface.state] ?? '준비 중')
      : ui.running
        ? '일시정지'
        : frame === end
          ? '다시 재생'
          : frame > start
            ? '계속 재생'
            : namedEntry;
    const glyph = ui.running ? 'Ⅱ' : '▶';
    // Put resume controls at the edge so a paused impact can still be inspected.
    const position = frame > start && frame < end ? 'edge' : 'center';
    for (const [button, surface] of surfacePlayback) {
      assign(button.dataset, 'playing', String(ui.running && !waiting));
      assign(button.dataset, 'position', position);
      assign(button.querySelector('.surface-play-label'), 'textContent', playText);
      attr(button, 'aria-label', surface + ' ' + playText);
    }
    assign(
      $('play'),
      'textContent',
      waiting
        ? playText
        : glyph + ' ' + (ui.running ? '일시정지' : frame === start ? namedEntry : '재생')
    );
    assign($('play'), 'title', playText);
    attr($('play'), 'aria-label', '애니메이션 ' + playText);
    assign($('play3d'), 'textContent', waiting ? playText : glyph + ' ' + playText);
    if (root.dataset.inputLock !== String(waiting)) {
      root.dataset.inputLock = String(waiting);
      lockControls(waiting);
    }
    if (waiting) {
      $('prev').disabled = $('next').disabled = true;
    }
  }

  const playbackStart = () => ui.first;
  const playbackFrame = () => ui.tick;
  function seek(value, event = null) {
    if (!canRun()) {
      for (const node of sliders) node.value = ui.tick;
      return;
    }
    ui.seek(value, event);
    render();
  }
  function pause() {
    warmHud(null, false);
    if (hasPairedIcons) {
      for (const icon of roleIcons)
        icon.style.gridArea = icon.style.display = icon.style.visibility = '';
      hasPairedIcons = false;
      prevRole = undefined;
    }
    // Freeze the sample the reader can see. Do not commit queued motion after pause.
    if (ui.running && surface.asynchronous && surface.receipt) ui.seek(surface.receipt.frame);
    else ui.pause();
    delete root.dataset.pendingPlaybackFrames;
    // The paused pose is already on screen. Do not wait for a fractional
    // preview to be retired before updating the transport.
    updatePlaybackControls(ui.tick, ui.mode.end);
    render(false, true);
  }
  function toggle() {
    if (!canRun()) return;
    if (ui.running) return pause();
    // Latch a play/resume to its first display opportunity. In particular,
    // a native click just before an animation tick must not collapse frames
    // 0 and 1 into one composited picture on a 60 Hz display.
    ui.play();
    updatePlaybackControls(ui.tick, ui.mode.end);
    stopClock();
    animationFrame = requestAnimationFrame((now) => {
      animationFrame = undefined;
      if (!ui.running || !canRun()) return;
      ui.advance(now, ui.tick);
      render(false, true);
      pacer.start(now, performance.now());
    });
  }
  listen(cycleReplay, 'change', () => setMode(cycleReplay.value));
  listen(blinkAttackPath, 'change', () => setPage(14, false, ui.mode.id, 0));
  listen(tabs, 'keydown', (e) => {
    const previous = tabs.getAttribute('aria-orientation') === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    const following = previous === 'ArrowUp' ? 'ArrowDown' : 'ArrowRight';
    if (
      tabs.getAttribute('role') !== 'tablist' ||
      ![previous, following, 'Home', 'End'].includes(e.key)
    )
      return;
    e.preventDefault();
    const buttons = [...tabs.children];
    const i = buttons.findIndex((button) => button.getAttribute('aria-selected') === 'true');
    const last = buttons.length - 1;
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? last
          : e.key === previous
            ? (i + last) % (last + 1)
            : (i + 1) % (last + 1);
    buttons[next]?.click();
  });
  // The browser still arbitrates scrolling, pinch and cancellation. Use the
  // native activation once for touch, pointer, keyboard and assistive input.
  for (const control of ['play', 'play3d', 'motionPlayback', 'diagramPlayback']) {
    const button = $(control);
    if (button) button.style.touchAction = 'manipulation';
    listen(button, 'click', toggle);
  }
  listen($('timelineJump'), 'change', (event) => {
    if (event.target.value === '') return;
    const mark = timelineEvents()[Number(event.target.value)];
    if (mark) seek(mark.frame, mark.kind);
  });
  listen($('specToggle'), 'click', () => {
    pause();
    $('specDialog').showModal();
  });
  listen($('specDialog'), 'close', () => $('specToggle').focus({ preventScroll: true }));
  const readingGuideToggle = $('readingGuideToggle');
  if (readingGuideToggle) {
    const readingGuide = $('readingGuideDialog');
    listen(readingGuideToggle, 'click', () => {
      pause();
      readingGuide.showModal();
    });
    listen(readingGuide, 'close', () => readingGuideToggle.focus({ preventScroll: true }));
  }
  listen($('prevCut'), 'click', () => moveCut(-1));
  listen($('nextCut'), 'click', () => moveCut(1));
  listen(zoomPrevCut, 'click', () => moveCut(-1, true));
  listen(zoomNextCut, 'click', () => moveCut(1, true));
  listen(imageDialog, 'keydown', (event) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !['ArrowLeft', 'ArrowRight'].includes(event.key)
    )
      return;
    event.preventDefault();
    moveCut(event.key === 'ArrowLeft' ? -1 : 1, true);
  });
  listen(imageDialog, 'close', () => {
    cutStrip.querySelector('figure.active .image-button')?.focus({ preventScroll: true });
  });
  for (const nav of [cutSequence, cycleSteps, cycleHits])
    listen(nav, 'keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      if (ui.p.move === 'cycle') {
        const next =
          direction < 0 ? event.target.previousElementSibling : event.target.nextElementSibling;
        if (next) {
          seekCut(+next.dataset.cutSeek);
          next.focus();
        }
      } else {
        moveCut(direction);
        cutSequence.querySelector('[aria-current="step"]')?.focus();
      }
    });
  listen($('reset'), 'click', () => seek(playbackStart()));
  listen($('prev'), 'click', () => seek(playbackFrame() - 1));
  listen($('next'), 'click', () => seek(playbackFrame() + 1));
  for (const range of sliders) {
    listen(range, 'input', () => seek(range.value));
    // A range input owns its drag while the common reader handles pan elsewhere.
    listen(range, 'touchstart', (event) => event.stopPropagation(), { passive: true });
  }
  function syncPlaybackPreferences() {
    ui.preferences(shared);
    $('speed').value = String(ui.speed);
    $('loop').checked = ui.loop;
  }
  listen($('speed'), 'change', (e) => {
    shared.speed = Number(e.target.value);
    syncPlaybackPreferences();
  });
  listen($('loop'), 'change', (e) => {
    shared.loop = e.target.checked;
    syncPlaybackPreferences();
  });
  for (const button of all('.dialog-close'))
    listen(button, 'click', () => button.closest('dialog').close());
  function openDiagram(opener) {
    diagramOpener = opener;
    diagramDialog.showModal();
    diagramDialog.append(panel);
  }
  listen(diagramZoom, 'click', () => openDiagram(diagramZoom));
  listen(fallbackDiagram, 'click', () => openDiagram(fallbackDiagram));
  listen(diagramDialog, 'close', () => {
    diagramHome.append(panel);
    diagramOpener.focus({ preventScroll: true });
  });
  listen(motionZoom, 'click', () => {
    if (!surface.available) return;
    $('view3dDialog').showModal();
    $('view3dMount').append($('gameView'));
    resizeMotion();
    render();
  });
  listen($('view3dDialog'), 'close', () => {
    $('motionStage').prepend($('gameView'));
    $('gameView').style.removeProperty('--hud-scale');
    resizeMotion();
    render();
  });
  function resize() {
    if (!isActive) return;
    resizeMotion();
    fitFramePins();
    render();
  }
  listen(window, 'resize', resize);
  document.fonts.ready.then(resize);

  function activate(reveal = false) {
    if (isDisposed) return;
    const attempt = shared.blinkExercise;
    if (attempt?.page === initialPage) {
      delete shared.blinkExercise;
      const branch = attempt.branch ? 'branchB' : 'branchA';
      shared.blinkBranch = attempt.branch;
      if (initialPage === 14) blinkAttackPath.value = attempt.hit ? 'toward' : 'across';
      const choice =
        initialPage === 15
          ? attempt.follow || 'normal'
          : initialPage === 14 && attempt.swap
            ? 'swap' + branch
            : branch;
      setPage(initialPage, false, choice);
    }
    if (ui.p.page === 15 && shared.blinkBranch !== successLeadBranch)
      setMode(ui.mode.id, false, false);
    if (ui.p.page === 16 && shared.blinkBranch !== carryBranch) {
      carryBranch = shared.blinkBranch;
      setPage(16);
    }
    if (shared.blinkFocusPage === ui.p.page) {
      const heading = query('h1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      delete shared.blinkFocusPage;
    }
    syncPlaybackPreferences();
    if (isActive) {
      // Mobile paper has no dimensions until the reader reveals the sheet.
      if (reveal) resize();
      return;
    }
    isActive = true;
    diagram.resume?.();
    paintLayers(true);
    delete root.dataset.inputLock;
    portraits.select(ui.route);
    boardBuffer.select(ui.route, ui.tick);
    surface.select(planForRoute(ui.p.page, ui.route));
    resize();
  }
  function suspend() {
    if (!isActive) return;
    isActive = false;
    firstPanel = undefined;
    warmHud(null, false);
    clearPaint?.();
    clearPaint = undefined;
    paintLayers(false);
    root.dataset.preparation = 'idle';
    ui.pause();
    stopClock();
    portraits.release();
    boardBuffer.release();
    plotSlot.clear();
    boardSlot.clear();
    rulerSlot.clear();
    presenter.drop();
    diagram.suspend?.();
    surface.release();
  }
  function stopClock() {
    if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
    animationFrame = undefined;
  }
  function render(advance = false, transportOnly = false) {
    if (isDisposed) return;
    if (isActive && surface.scope?.route !== ui.route) {
      ui.pause();
      delete root.dataset.inputLock;
      portraits.select(ui.route);
      boardBuffer.select(ui.route, ui.tick);
      surface.select(planForRoute(ui.p.page, ui.route));
    }
    try {
      presenter.present(ui, advance === true, transportOnly);
      if (!presenter.finishing || !ui.running) flushViews();
    } catch (error) {
      if (!surface.available) throw error;
      ui.pause();
      stopClock();
      surface.invalidate(error);
      return;
    }
    if (!ui.running || !isActive || surface.preparing) stopClock();
    else if (animationFrame === undefined) animationFrame = requestAnimationFrame(clock);
  }
  function clock(now) {
    animationFrame = undefined;
    if (!ui.running || !canRun()) return;
    pacer.adjust(now, ui, surface, presenter);
    assign(root.dataset, 'pendingPlaybackFrames', String(Math.round(ui.pendingFrames * 100) / 100));
    render(true);
  }
  setPage(initialPage);
  function handlePlaybackKey(event) {
    if (!isActive || isDisposed) return;
    event.preventDefault();
    if (!canRun() || (event.repeat && event.code === 'Space')) return;
    if (event.code === 'Space') toggle();
    else seek(playbackFrame() + (event.key === 'ArrowLeft' ? -1 : 1));
  }
  return {
    activate,
    suspend,
    handlePlaybackKey,
    paper(on) {
      if (isDisposed || printing === on) return;
      printing = on;
      if (on) {
        diagram.resume?.();
        fitFramePins();
        syncPlaybackPreferences();
        render();
      } else if (!isActive) {
        diagram.suspend?.();
      }
      updatePlaybackControls(ui.tick, ui.route.last);
    },
    programCount: () =>
      surface.available
        ? (surface.view?.renderer?.info?.programs?.length ?? surface.receipt?.programs ?? 0)
        : 0,
    isPending: () => surface.preparing,
    isProtected: () => ui.running || Boolean(root.querySelector('dialog[open]')),
    reset() {
      if (!isDisposed) setPage(initialPage);
    },
    pause() {
      if (ui.running) pause();
    },
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      suspend();
      listeners.abort();
    },
  };
}
