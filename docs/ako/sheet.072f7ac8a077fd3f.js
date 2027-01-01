import { only } from '/common/ports.9a8b2547e57f1817.js';
import { actionOf, chapterOf, traitsOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import { assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
import { gateFeedback } from '/common/gate-feedback.2f6fcdb51835c2ba.js';
import { StoryboardBuffer } from '/docs/ako/runtime/storyboard-buffer.f5aa64c5ec4ad37a.js';
import { planForRoute } from '/docs/ako/runtime/route-plan.47eb9263ec053627.js';
import { catalog, FrameSource } from '/docs/ako/frame-source.ac052bdfd5213b93.js';
import { PlaybackSession } from '/docs/ako/playback-session.23a5df06de98d599.js';
import { DisplayPacer } from '/docs/ako/runtime/frame-window.75725b62747294ee.js';
import { FramePresenter, DisplaySlot } from '/docs/ako/frame-presenter.c3e5e629bdfc2b13.js';
import { createDiagramOutput } from '/docs/ako/diagram-output.17bb59f73b52fda0.js';
import { createSurface } from '/docs/ako/runtime/cycle-surface.f77865e85fb598b6.js';
import { createCuts, cutsNeeds } from '/docs/ako/sheet/cuts.4df82ec50a279440.js';
import { createSpecs, specsNeeds } from '/docs/ako/sheet/specs.1210a5337cbb6020.js';
import { createTimeline, timelineNeeds } from '/docs/ako/sheet/timeline.854b846fac0ec546.js';
import { createForte, forteNeeds } from '/docs/ako/sheet/forte.06ac29683440e048.js';
import { createBlinkChoice, blinkChoiceNeeds } from '/docs/ako/sheet/blink-choice.9c3708f7dcd2474e.js';
import { createHud, hudNeeds } from '/docs/ako/sheet/hud.addcdc76a2958e9c.js';
import { createPlayback, playbackNeeds } from '/docs/ako/sheet/playback.4cffb0515ba9efb4.js';

const cutURLs = { "page-11/01-near-idle.png": "/docs/ako/conti/page-11/01-near-idle.443d5f3438e3c39c.png", "page-11/02-near-search.png": "/docs/ako/conti/page-11/02-near-search.dca5bf8e64479761.png", "page-11/03-near-relief.png": "/docs/ako/conti/page-11/03-near-relief.e3b9ccd0d7b3a6ac.png", "page-11/04-range-idle.png": "/docs/ako/conti/page-11/04-range-idle.c935272d0bac3325.png", "page-11/05-range-dusting.png": "/docs/ako/conti/page-11/05-range-dusting.cbaf570e57b767a4.png", "page-11/06-range-neatening.png": "/docs/ako/conti/page-11/06-range-neatening.9f7979be2f4a58c5.png", "page-14/01-contempt-wait.png": "/common/media/ako-blood-blink-wait-a.322e1a8d98a2c82f.png", "page-14/02-frightened-wait.png": "/common/media/ako-blood-blink-wait-b.1257101cacaef3a4.png", "page-15/01-recovery-cough.png": "/docs/ako/conti/page-15/01-recovery-cough.7a0ea6f4f4bbce83.png", "page-15/02-recovery-smile.png": "/docs/ako/conti/page-15/02-recovery-smile.982671a5fce4d8bb.png", "page-15/03-blink-envelopment.png": "/docs/ako/conti/page-15/03-blink-envelopment.17d5d1b8e2669c3d.png", "page-15/04-blink-rupture.png": "/docs/ako/conti/page-15/04-blink-rupture.0dc0bda370d0c604.png", "page-16/01-expiry-frustration.png": "/docs/ako/conti/page-16/01-expiry-frustration.dc8e2141b4d23f54.png", "page-16/02-expiry-relief.png": "/docs/ako/conti/page-16/02-expiry-relief.ce4df27e0af11f5c.png", "page-18/page-18-cut-01.png": "/docs/ako/conti/page-18/page-18-cut-01.a2c2bd16054e1ac1.png", "page-18/page-18-cut-02.png": "/docs/ako/conti/page-18/page-18-cut-02.a81ae9eeeccd1152.png", "page-18/page-18-cut-03.png": "/docs/ako/conti/page-18/page-18-cut-03.6f5294fbdb5b9f72.png", "page-18/page-18-cut-04.png": "/docs/ako/conti/page-18/page-18-cut-04.399453de19fbeee5.png", "page-18/page-18-cut-05.png": "/docs/ako/conti/page-18/page-18-cut-05.c37232fe1e41bd7f.png", "page-19/page-19-cut-01.png": "/docs/ako/conti/page-19/page-19-cut-01.600027fa1198977f.png", "page-19/page-19-cut-02.png": "/docs/ako/conti/page-19/page-19-cut-02.96d3eaf015638b7d.png", "page-19/page-19-cut-03.png": "/common/media/skill-hit.ed7c6b3892ecb8d1.png", "page-19/page-19-cut-04.png": "/docs/ako/conti/page-19/page-19-cut-04.6d0493645a956215.png", "page-20/page-20-cut-01.png": "/docs/ako/conti/page-20/page-20-cut-01.d272551e33ed450a.png", "page-20/page-20-cut-02.png": "/docs/ako/conti/page-20/page-20-cut-02.35101e1ee09f0ef5.png", "page-20/page-20-cut-03.png": "/docs/ako/conti/page-20/page-20-cut-03.a5f879c816d06911.png", "page-21/page-21-cut-01-bloodsword-forming-square-v1.png": "/docs/ako/conti/page-21/page-21-cut-01-bloodsword-forming-square-v1.477bed56dcc56f39.png", "page-21/page-21-cut-02-recoil-effects-square-v2.png": "/docs/ako/conti/page-21/page-21-cut-02-recoil-effects-square-v2.635b1c54fe9a1f79.png", "page-21/page-21-cut-03.png": "/docs/ako/conti/page-21/page-21-cut-03.dd93bb2ebe1ee66a.png", "page-21/page-21-cut-04.png": "/docs/ako/conti/page-21/page-21-cut-04.bf5bbbda6cc05400.png", "page-21/page-21-cut-05.png": "/docs/ako/conti/page-21/page-21-cut-05.baedfee51ce949be.png", "page-22/page-22-cut-01.png": "/docs/ako/conti/page-22/page-22-cut-01.06bf3e6d422332ce.png", "page-22/page-22-cut-02-sword-gathering-v4.png": "/docs/ako/conti/page-22/page-22-cut-02-sword-gathering-v4.5217d398989b88ad.png", "page-22/page-22-cut-03.png": "/docs/ako/conti/page-22/page-22-cut-03.728db958d3398855.png", "page-22/page-22-cut-04.png": "/docs/ako/conti/page-22/page-22-cut-04.e1ecfa24af9f0c1c.png", "page-22/page-22-cut-05.png": "/docs/ako/conti/page-22/page-22-cut-05.3f151b2a16f3b883.png", "page-23/page-23-cut-01.png": "/docs/ako/conti/page-23/page-23-cut-01.d2acb0c277dc8937.png", "page-23/page-23-cut-02.png": "/docs/ako/conti/page-23/page-23-cut-02.ae5bd46dc6cbea20.png", "page-23/page-23-cut-03.png": "/docs/ako/conti/page-23/page-23-cut-03.2581dfc65714bbe1.png", "page-23/page-23-cut-04.png": "/docs/ako/conti/page-23/page-23-cut-04.8e6a1a897c0f559a.png", "page-23/page-23-cut-05.png": "/docs/ako/conti/page-23/page-23-cut-05.9a37b5e31cddf2f4.png", "page-24/page-24-cut-01.png": "/docs/ako/conti/page-24/page-24-cut-01.918800b5eb769df1.png", "page-24/page-24-cut-02.png": "/docs/ako/conti/page-24/page-24-cut-02.ec8a583535e5c19c.png", "page-24/page-24-cut-03.png": "/docs/ako/conti/page-24/page-24-cut-03.7146018b2caf476f.png", "page-24/page-24-cut-04.png": "/docs/ako/conti/page-24/page-24-cut-04.70cf2c10c0e5bdc5.png", "page-24/page-24-cut-05.png": "/docs/ako/conti/page-24/page-24-cut-05.272f09081c000e1b.png", "page-25/page-25-cut-01.png": "/docs/ako/conti/page-25/page-25-cut-01.5d29b2bf60e8c22e.png", "page-25/page-25-cut-02.png": "/docs/ako/conti/page-25/page-25-cut-02.f9440fef5706e0af.png", "page-25/page-25-cut-03.png": "/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png", "page-25/page-25-cut-04.png": "/common/media/ako-attack5-followup-acting.14e9dd3c6dd00090.png", "page-25/page-25-cut-05.png": "/docs/ako/conti/page-25/page-25-cut-05.e68bd330a01d0b1e.png", "page-25/page-25-cut-06.png": "/docs/ako/conti/page-25/page-25-cut-06.14041a5c7e318f80.png", "page-26/page-26-cut-01.png": "/docs/ako/conti/page-26/page-26-cut-01.a2548478a487337e.png", "page-26/page-26-cut-02.png": "/docs/ako/conti/page-26/page-26-cut-02.852676457cd6ef43.png", "page-26/page-26-cut-03.png": "/docs/ako/conti/page-26/page-26-cut-03.9b3e93fcd4dee30b.png", "page-26/page-26-cut-04.png": "/docs/ako/conti/page-26/page-26-cut-04.07c552618cf0311d.png", "page-27/page-27-cut-01.png": "/docs/ako/conti/page-27/page-27-cut-01.7dcdcfa228b3b030.png", "page-27/page-27-cut-02.png": "/docs/ako/conti/page-27/page-27-cut-02.4c73acf631bba1e9.png", "page-27/page-27-cut-03.png": "/docs/ako/conti/page-27/page-27-cut-03.ba9f897b20e4b76e.png", "page-27/page-27-cut-04.png": "/docs/ako/conti/page-27/page-27-cut-04.05a8772fe02b2acf.png", "page-27/page-27-cut-05.png": "/docs/ako/conti/page-27/page-27-cut-05.014566066787c33a.png", "page-27/page-27-cut-06.png": "/docs/ako/conti/page-27/page-27-cut-06.627706e35cd3419e.png", "page-28/page-28-cut-01.png": "/docs/ako/conti/page-28/page-28-cut-01.b853612681bd1e0a.png", "page-28/page-28-cut-02.png": "/docs/ako/conti/page-28/page-28-cut-02.d3992d3bc61c2d23.png", "page-28/page-28-cut-03.png": "/common/media/ranged-hit.1e53f6db147c0619.png", "page-28/page-28-cut-04.png": "/docs/ako/conti/page-28/page-28-cut-04.2a467dccca85998a.png", "page-28/page-28-cut-05.png": "/docs/ako/conti/page-28/page-28-cut-05.d26eef1ec56d7b1c.png", "page-28/page-28-cut-06.png": "/docs/ako/conti/page-28/page-28-cut-06.3adeddd24aae6c0f.png", "page-29/page-29-cut-01-wink-heart-v5.png": "/docs/ako/conti/page-29/page-29-cut-01-wink-heart-v5.d9a213d58f73ef06.png", "page-29/page-29-cut-02-grab-effects-v2.png": "/docs/ako/conti/page-29/page-29-cut-02-grab-effects-v2.5c7ce58cb11c8b1b.png", "page-29/page-29-cut-03-spin-overflow-v6.png": "/docs/ako/conti/page-29/page-29-cut-03-spin-overflow-v6.0042b4a20482c27f.png", "page-29/page-29-cut-04-transformation-aura-v2.png": "/docs/ako/conti/page-29/page-29-cut-04-transformation-aura-v2.eb2c237b2f9c730f.png", "page-30/page30-cut01-v-claw-feline-aura-effects-v5.png": "/docs/ako/conti/page-30/page30-cut01-v-claw-feline-aura-effects-v5.e1afa6d19d719d7e.png", "page-30/page30-cut02-claw-swipes-v30.png": "/docs/ako/conti/page-30/page30-cut02-claw-swipes-v30.8db8ef69099edd79.png", "page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.png": "/docs/ako/conti/page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.d45bca61f39f06b5.png", "page-30/page30-cut04-ground-surrounding-effects-v65.png": "/docs/ako/conti/page-30/page30-cut04-ground-surrounding-effects-v65.d86c5d892fb32be1.png", "page-31/page31-cut01-spiral-intake-noise-clean-v13.png": "/docs/ako/conti/page-31/page31-cut01-spiral-intake-noise-clean-v13.c66a31b70b28f585.png", "page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.png": "/docs/ako/conti/page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.0e9a1a0b1b9b7a78.png", "page-31/page31-cut03-creeping-blood-pool-selected-v4.png": "/docs/ako/conti/page-31/page31-cut03-creeping-blood-pool-selected-v4.8a9cda6061c2051e.png", "page-31/page31-cut04-thicker-floor-link-v4.png": "/docs/ako/conti/page-31/page31-cut04-thicker-floor-link-v4.667897eebac3caf9.png", "page-32/page32-cut01-even-crimson-mist-v5.png": "/docs/ako/conti/page-32/page32-cut01-even-crimson-mist-v5.5dc5cb0b37b01c72.png", "page-32/page32-cut02-light-crimson-mist-v7.png": "/docs/ako/conti/page-32/page32-cut02-light-crimson-mist-v7.6280f95d26297767.png", "page-32/page32-cut03-single-blood-rose-selected-v5.png": "/docs/ako/conti/page-32/page32-cut03-single-blood-rose-selected-v5.49405098838eaf17.png", "page-33/page33-cut01-diffuse-mist-selected-v5.png": "/docs/ako/conti/page-33/page33-cut01-diffuse-mist-selected-v5.2e906d7086281649.png", "page-33/page33-cut02-light-mist-selected-v4.png": "/docs/ako/conti/page-33/page33-cut02-light-mist-selected-v4.73eef5d3f7285b91.png", "page-33/page33-cut03-body-overlap-tornado-selected-v8.png": "/docs/ako/conti/page-33/page33-cut03-body-overlap-tornado-selected-v8.c5cd82d4aa24cd32.png", "page-33/page33-cut04-irregular-pool-selected-v5.png": "/docs/ako/conti/page-33/page33-cut04-irregular-pool-selected-v5.4eea80c30cf25a31.png", "page-33/page33-cut05-deep-bow-light-fade-v4.png": "/docs/ako/conti/page-33/page33-cut05-deep-bow-light-fade-v4.f2ad710b49ddaae0.png" },
  portraitURLs = {
    'ako-portrait.png': assetPath('portrait.ako'),
    'sanhua.webp': '/common/media/sanhua.e90a6d43de883e97.webp',
    'verina.webp': '/common/media/verina.ef15539b5d9721ba.webp',
  };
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
  // The parts of one sheet share this: its elements, its state and each other.
  const sheet = { root, shared, asset, updatePaperImage, attr, make, flushViews, setMode, syncMode };
  const source = services.source ?? new FrameSource(services.catalog ?? catalog);
  const ui = new PlaybackSession(source);
  const listeners = new AbortController();
  const { signal } = listeners;
  // Keep permanent controls attached while a renderer is suspended. Dispose
  // removes them as a group, including the document's circuit-to-cycle link.
  const listen = (node, type, handler, options = {}) =>
    node?.addEventListener(type, handler, { ...options, signal });
  let scene;
  sheet.isDisposed = false;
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
  sheet.printing = false;
  sheet.isActive = false;
  sheet.animationFrame = undefined;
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
  Object.assign(sheet, { ui, listen, identify, boardBuffer, $, query, all, gameView, imageDialog, largeImage, zoomPrevCut, zoomNextCut, assign, surface, tabs, track, timeLine, cutStrip, cutSequence, cycleHits, cycleSteps, specs, specPreview, branchNavigation, processHead, detailScrub, sliders, liberationDirection });
  Object.assign(sheet, createCuts(only(sheet, cutsNeeds)));
  Object.assign(sheet, createSpecs(only(sheet, specsNeeds)));
  Object.assign(sheet, createTimeline(only(sheet, timelineNeeds)));
  Object.assign(sheet, createForte(only(sheet, forteNeeds)));
  Object.assign(sheet, createBlinkChoice(only(sheet, blinkChoiceNeeds)));
  Object.assign(sheet, createHud(only(sheet, hudNeeds)));
  Object.assign(sheet, createPlayback(only(sheet, playbackNeeds)));
  const diagram = createDiagramOutput({
    canvas,
    panel,
    font,
    $,
    query,
    markBlinkOutcome: sheet.markBlinkOutcome,
    trace: (...args) => surface.motionTrace(...args),
  });
  const diagramCue = diagram.cue;
  Object.assign(sheet, { diagramCue });
  const pacer = new DisplayPacer();
  Object.assign(sheet, { pacer });
  const layerClock = {
    route: () => ui.route,
    staging: () => ui.running && ui.speed === 1 && surface.asynchronous && pacer.spare,
  };
  const plotSlot = new DisplaySlot(layerClock, (packet, ctx) => diagram.present(packet, ctx));
  const boardSlot = new DisplaySlot(layerClock, sheet.showStoryboard);
  const rulerSlot = new DisplaySlot(layerClock, sheet.showTimeline);
  function flushViews() {
    plotSlot.flush();
    boardSlot.flush();
    rulerSlot.flush();
  }
  const presenter = new FramePresenter({
    hasSpareTick: () => pacer.spare,
    motion: () => (surface.available ? surface : null),
    diagram: { present: (packet, source) => plotSlot.offer(packet, source) },
    hud: sheet.showHud,
    storyboard: (packet) => boardSlot.offer(packet),
    specs: sheet.showSpecs,
    timeline: (packet) => rulerSlot.offer(packet),
    flushViews,
  });
  Object.assign(sheet, { presenter });
  function addTabs() {
    tabs.replaceChildren();
    const cycle = ui.p.move === 'cycle';
    const single = traitsOf(ui.p.actionId).playsOnce;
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
      : ui.p.actionId === 'wait'
        ? ui.modes.filter((mode) => mode.swap === undefined)
        : ui.modes;
    for (const { id, title } of options) {
      const label =
        ui.p.actionId === 'expiry'
          ? sheet.blinkComparisonCopy.expiry[id === 'branchA' ? 0 : 1].title
          : single
            ? (ui.p.actionId === 'liberation' ? '컷신' : '교대 후 발동') + ' 첫 프레임으로'
            : title;
      const button = make('button', single ? 'mode-reset' : '', label);
      identify(button, (cycle ? 'cycle-kind-' : 'mode-') + id);
      button.type = 'button';
      if (!single) button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', modePanel.id);
      button.addEventListener('click', () => {
        if (cycle) setCycleKind(id);
        else if (traitsOf(ui.p.actionId).branchesOnWait) sheet.selectBlinkBranch(id);
        else setMode(id, true);
      });
      tabs.append(button);
    }
    if (ui.p.actionId === 'counter') sheet.buildBlinkSuccessRows();
  }
  if (sheet.fortePanel) {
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
    const action = actionOf(page),
      chapter = chapterOf(action);
    scene = source.actions.scene(page, { stance: cycleKind, path: blinkAttackPath.value });
    const initialIndex = traitsOf(action).branchesOnWait ? shared.blinkBranch : 0;
    const defaultId = action === 'rotation' ? 'rotation' : (scene.modes[initialIndex] ?? scene.modes[0]).id;
    const initial = scene.modes.find((mode) => mode.id === preferredMode)?.id ?? defaultId;
    ui.selectMode(scene, initial, { lead: shared.blinkBranch, frame: targetFrame, match });
    $('blinkAttackControl').hidden = action !== 'wait';
    $('blinkHostileLegend').hidden = !traitsOf(action).blink;
    $('intentView').scrollTop = 0;
    diagram.setPage(page);
    $('storyboard').dataset.page = page;
    $('storyboard').dataset.part = chapter.part;
    const displayPage = root.dataset.folio;
    query('.doc-header span').textContent =
      chapter.header + ' · ' + displayPage;
    query('.kicker').textContent =
      action === 'rotation'
        ? '한 번의 출전 사이클 · ' +
        cycleKinds.find((kind) => kind.id === cycleKind).title +
        ' 모드'
        : chapter.kicker;
    query('.zone-action').textContent = action === 'wait' ? '선행 구간' : '액션 통제 구간';
    query('.zone-performance').textContent = action === 'wait' ? '무적 연기 구간' : '캐릭터 연기 구간';
    for (const swatch of ['.hit-swatch', '.hit-dot'])
      query('.legend ' + swatch).parentElement.hidden =
        (chapter.part !== '4' && !traitsOf(action).mergesEvents) || action === 'liberation';
    if (branchNavigation) {
      branchNavigation.replaceChildren();
      branchNavigation.hidden = false;
      const paths =
        action === 'wait'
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
          if (action === 'wait') {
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
    frozen.hidden = action !== 'liberation';
    query('.doc-footer span').textContent =
      displayPage + ' / 34 · ' + (action === 'rotation' ? 'CHARACTER PROPOSAL' : 'ACTION SPECIFICATION');
    query('h1').textContent = ui.p.title;
    $('storyboard').setAttribute('aria-label', ui.p.title);
    let bombLegend = $('bombLegend');
    if (!bombLegend) {
      bombLegend = make('span');
      identify(bombLegend, 'bombLegend');
      bombLegend.append(make('i', 'bomb-swatch'), document.createTextNode('혈액구'));
      query('.legend .hit-swatch').parentElement.before(bombLegend);
    }
    bombLegend.hidden = action !== 'ranged.5';
    const release = query('.legend .aim-line').parentElement;
    query('.legend .next-dot').parentElement.hidden = traitsOf(action).hasNoNext;
    release.hidden =
      ['outro', 'heading', 'blinkWait', 'blinkExpiry', 'liberation'].includes(ui.p.move) ||
      action === 'enhanced.5';
    surface.resetActors();
    if (!traitsOf(action).cutsFollowMode) sheet.addFigures();
    sheet.addIntent();
    addTabs();
    syncMode(false);
    sheet.render();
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
    if (sheet.isDisposed) return;
    ui.selectMode(scene, id, { lead: shared.blinkBranch, preview: seekSwap, frame: targetFrame });
    syncMode(focus);
    sheet.render();
  }
  function syncMode(focus) {
    sheet.firstPanel = undefined;
    const id = ui.mode.id;
    if (ui.p.actionId === 'counter') successLeadBranch = shared.blinkBranch;
    if (ui.mode.branch !== undefined) {
      carryBranch = ui.mode.branch;
      if (focus && ui.p.actionId === 'wait') shared.blinkBranch = carryBranch;
    }
    const cycle = ui.p.move === 'cycle';
    const selectedId = ui.p.actionId === 'wait' ? id.replace(/^swap/, '') : id;
    const selectedTab = cycle ? 'cycle-kind-' + cycleKind : 'mode-' + selectedId;
    if (traitsOf(ui.p.actionId).branchesOnWait) sheet.updateBlinkComparison();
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
    sheet.syncPlaybackPreferences();
    for (const node of sliders) {
      // The two player controls include the lead-in. The printed frame strip
      // and all of its pins start at the outcome (success or expiry) at 0f.
      node.min = node === detailScrub ? 0 : sheet.playbackStart();
      node.max = ui.mode.end;
    }
    if (traitsOf(ui.p.actionId).cutsFollowMode) sheet.addFigures();
    sheet.planCutNavigation();
    sheet.addSpecs();
    sheet.buildForte();
    sheet.addTimeline();
    $('specDialog').scrollTop = 0;
  }

  document.fonts.ready.then(sheet.fitSpecPreview);
  let clearPaint;
  surface.onState = (state) => {
    clearPaint?.();
    clearPaint = undefined;
    if (state === 'preparing' && sheet.isActive && ui.route) {
      const clip =
        ui.mode.full && ui.route.cycleClips?.find((c) => c.step.image && !c.step.portrait);
      const preview = clip ? boardBuffer.preview(clip.step.image) : undefined;
      // The opening portrait is visible already. Leave the four following
      // unique cuts decoded before the first transport action.
      if (clip && ui.tick === ui.route.first) {
        boardBuffer.move(ui.route.cycleClips.indexOf(clip));
        if (clip.source) sheet.primeFirstCut(clip);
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
      sheet.stopClock();
    }
    gameView.setAttribute('aria-busy', String(locked));
    if (ui.route) sheet.updatePlaybackControls(ui.tick, ui.route.last);
  };
  gateFeedback(root, signal, {
    locked: () => sheet.isActive && surface.preparing,
    enabledKey: (e) => ['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code),
    button:
      '[data-ako-ref="play"],[data-ako-ref="play3d"],[data-ako-ref="motionPlayback"],[data-ako-ref="diagramPlayback"],[data-ako-ref="playerScrub"],[data-ako-ref="next"],[data-ako-ref="prev"]',
    target: (button) => button ?? $('play'),
  });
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
    listen(button, 'click', sheet.toggle);
  }
  listen($('timelineJump'), 'change', (event) => {
    if (event.target.value === '') return;
    const mark = sheet.timelineEvents()[Number(event.target.value)];
    if (mark) sheet.seek(mark.frame, mark.kind);
  });
  listen($('specToggle'), 'click', () => {
    sheet.pause();
    $('specDialog').showModal();
  });
  listen($('specDialog'), 'close', () => $('specToggle').focus({ preventScroll: true }));
  const readingGuideToggle = $('readingGuideToggle');
  if (readingGuideToggle) {
    const readingGuide = $('readingGuideDialog');
    listen(readingGuideToggle, 'click', () => {
      sheet.pause();
      readingGuide.showModal();
    });
    listen(readingGuide, 'close', () => readingGuideToggle.focus({ preventScroll: true }));
  }
  listen($('prevCut'), 'click', () => sheet.moveCut(-1));
  listen($('nextCut'), 'click', () => sheet.moveCut(1));
  listen(zoomPrevCut, 'click', () => sheet.moveCut(-1, true));
  listen(zoomNextCut, 'click', () => sheet.moveCut(1, true));
  listen(imageDialog, 'keydown', (event) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !['ArrowLeft', 'ArrowRight'].includes(event.key)
    )
      return;
    event.preventDefault();
    sheet.moveCut(event.key === 'ArrowLeft' ? -1 : 1, true);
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
          sheet.seekCut(+next.dataset.cutSeek);
          next.focus();
        }
      } else {
        sheet.moveCut(direction);
        cutSequence.querySelector('[aria-current="step"]')?.focus();
      }
    });
  listen($('reset'), 'click', () => sheet.seek(sheet.playbackStart()));
  listen($('prev'), 'click', () => sheet.seek(sheet.playbackFrame() - 1));
  listen($('next'), 'click', () => sheet.seek(sheet.playbackFrame() + 1));
  for (const range of sliders) {
    listen(range, 'input', () => sheet.seek(range.value));
    // A range input owns its drag while the common reader handles pan elsewhere.
    listen(range, 'touchstart', (event) => event.stopPropagation(), { passive: true });
  }
  listen($('speed'), 'change', (e) => {
    shared.speed = Number(e.target.value);
    sheet.syncPlaybackPreferences();
  });
  listen($('loop'), 'change', (e) => {
    shared.loop = e.target.checked;
    sheet.syncPlaybackPreferences();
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
    sheet.render();
  });
  listen($('view3dDialog'), 'close', () => {
    $('motionStage').prepend($('gameView'));
    $('gameView').style.removeProperty('--hud-scale');
    resizeMotion();
    sheet.render();
  });
  function resize() {
    if (!sheet.isActive) return;
    resizeMotion();
    sheet.fitFramePins();
    sheet.render();
  }
  listen(window, 'resize', resize);
  document.fonts.ready.then(resize);

  function activate(reveal = false) {
    if (sheet.isDisposed) return;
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
    if (ui.p.actionId === 'counter' && shared.blinkBranch !== successLeadBranch)
      setMode(ui.mode.id, false, false);
    if (ui.p.actionId === 'expiry' && shared.blinkBranch !== carryBranch) {
      carryBranch = shared.blinkBranch;
      setPage(16);
    }
    if (shared.blinkFocusPage === ui.p.page) {
      const heading = query('h1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      delete shared.blinkFocusPage;
    }
    sheet.syncPlaybackPreferences();
    if (sheet.isActive) {
      // Mobile paper has no dimensions until the reader reveals the sheet.
      if (reveal) resize();
      return;
    }
    sheet.isActive = true;
    diagram.resume?.();
    paintLayers(true);
    delete root.dataset.inputLock;
    sheet.portraits.select(ui.route);
    boardBuffer.select(ui.route, ui.tick);
    surface.select(planForRoute(ui.p.page, ui.route));
    resize();
  }
  function suspend() {
    if (!sheet.isActive) return;
    sheet.isActive = false;
    sheet.firstPanel = undefined;
    sheet.warmHud(null, false);
    clearPaint?.();
    clearPaint = undefined;
    paintLayers(false);
    root.dataset.preparation = 'idle';
    ui.pause();
    sheet.stopClock();
    sheet.portraits.release();
    boardBuffer.release();
    plotSlot.clear();
    boardSlot.clear();
    rulerSlot.clear();
    presenter.drop();
    diagram.suspend?.();
    surface.release();
  }
  setPage(initialPage);
  function handlePlaybackKey(event) {
    if (!sheet.isActive || sheet.isDisposed) return;
    event.preventDefault();
    if (!sheet.canRun() || (event.repeat && event.code === 'Space')) return;
    if (event.code === 'Space') sheet.toggle();
    else sheet.seek(sheet.playbackFrame() + (event.key === 'ArrowLeft' ? -1 : 1));
  }
  return {
    activate,
    suspend,
    handlePlaybackKey,
    paper(on) {
      if (sheet.isDisposed || sheet.printing === on) return;
      sheet.printing = on;
      if (on) {
        diagram.resume?.();
        sheet.fitFramePins();
        sheet.syncPlaybackPreferences();
        sheet.render();
      } else if (!sheet.isActive) {
        diagram.suspend?.();
      }
      sheet.updatePlaybackControls(ui.tick, ui.route.last);
    },
    programCount: () =>
      surface.available
        ? (surface.view?.renderer?.info?.programs?.length ?? surface.receipt?.programs ?? 0)
        : 0,
    isPending: () => surface.preparing,
    isProtected: () => ui.running || Boolean(root.querySelector('dialog[open]')),
    reset() {
      if (!sheet.isDisposed) setPage(initialPage);
    },
    pause() {
      if (ui.running) sheet.pause();
    },
    dispose() {
      if (sheet.isDisposed) return;
      sheet.isDisposed = true;
      suspend();
      listeners.abort();
    },
  };
}
