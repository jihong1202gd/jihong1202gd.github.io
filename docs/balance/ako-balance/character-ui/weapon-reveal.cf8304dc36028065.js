(() => {
  'use strict';
  const heroes = Object.fromEntries(
    [...document.querySelectorAll('.character-hero')].map(element => [
      element.dataset.heroKind,
      element
    ])
  );
  let hero = heroes.weapon;
  let original = hero.querySelector('.hero-original');
  let silhouette = hero.querySelector('.hero-mist');
  const glow = document.querySelector('.hero-glow');
  const canvas = document.querySelector('.hero-particles');
  const replay = document.querySelector('.reveal-replay');
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 2600;
  const effectsDelay = 1000;
  let runId = 0,
    animationFrameId = 0,
    finishTimer = 0,
    effectsTimer = 0,
    animations = [],
    isActive = false;

  function clearRun() {
    runId++;
    cancelAnimationFrame(animationFrameId);
    clearTimeout(finishTimer);
    clearTimeout(effectsTimer);
    hero.dataset.effectsReady = 'false';
    animations.forEach(animation => animation.cancel());
    animations = [];
    context.clearRect(0, 0, canvas.width, canvas.height);
    hero.setAttribute('aria-busy', 'false');
  }
  function animate(element, keyframes) {
    if (
      element === silhouette &&
      (hero.dataset.heroKind === 'weapon' || hero.dataset.heroKind === 'attributes')
    ) {
      keyframes = keyframes.map(step => ({
        ...step,
        filter: step.filter + ' url(#weapon-silhouette-tint)'
      }));
    }
    const animation = element.animate(keyframes, {
      duration,
      easing: 'linear',
      fill: 'both'
    });
    animations.push(animation);
  }
  function drawParticles(start, id) {
    const bounds = hero.getBoundingClientRect();
    const width = innerWidth,
      height = innerHeight;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    let seed = 1448;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const stamp = document.createElement('canvas');
    stamp.width = stamp.height = 192;
    const ink = stamp.getContext('2d');
    for (let i = 0; i < 24; i++) {
      const x = 44 + random() * 104,
        y = 44 + random() * 104,
        r = 32 + random() * 42;
      const g = ink.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(193,11,42,.13)');
      g.addColorStop(0.35, 'rgba(153,4,31,.10)');
      g.addColorStop(1, 'rgba(91,0,22,0)');
      ink.fillStyle = g;
      ink.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const clouds = Array.from({ length: 14 }, (unused, i) => {
      const side = i % 3;
      return {
        fromX:
          side === 0
            ? -0.15 - random() * 0.15
            : side === 1
              ? 1.15 + random() * 0.15
              : 0.1 + random() * 0.8,
        fromY: side === 2 ? 1.12 + random() * 0.2 : 0.15 + random() * 0.85,
        x:
          (bounds.left +
            (i % 4 === 0 ? 0.22 + random() * 0.25 : 0.48 + random() * 0.4) * bounds.width) /
          width,
        y: (bounds.top + (0.12 + random() * 0.83) * bounds.height) / height,
        radius: 0.16 + random() * 0.1,
        phase: random() * Math.PI * 2
      };
    });
    const motes = Array.from({ length: 36 }, () => ({
      x: 0.1 + random() * 0.84,
      y: 0.14 + random() * 0.78,
      phase: random() * Math.PI * 2,
      radius: 0.7 + random() * 1.4
    }));
    function drawFrame(now) {
      if (id !== runId || !isActive || hero.dataset.revealState === 'settled') return;
      const t = Math.min(1, (now - start) / duration);
      if (t >= 1) {
        context.clearRect(0, 0, width, height);
        hero.dataset.revealState = 'settled';
        hero.setAttribute('aria-busy', 'false');
        return;
      }
      const phase =
        t < 0.1
          ? 'gathering'
          : t < 0.28
            ? 'fog-cloud'
            : t < 0.46
              ? 'silhouette'
              : t < 0.84
                ? 'materializing'
                : 'dissipating';
      hero.dataset.revealState = phase;
      context.clearRect(0, 0, width, height);
      const q = Math.min(1, t / 0.3),
        gather = 1 - (1 - q) ** 3;
      const release = Math.max(0, (t - 0.46) / 0.54);
      const fogOpacity =
        t < 0.12
          ? Math.sin(((t / 0.12) * Math.PI) / 2)
          : t < 0.38
            ? 1
            : Math.max(0, 1 - (t - 0.38) / 0.62) ** 1.7;
      clouds.forEach(cloud => {
        const x =
          (cloud.fromX +
            (cloud.x - cloud.fromX) * gather +
            Math.sin(cloud.phase + t * 3) * 0.035 +
            (cloud.x < 0.6 ? -1 : 1) * release * 0.17) *
          width;
        const y =
          (cloud.fromY +
            (cloud.y - cloud.fromY) * gather -
            release * 0.16 +
            Math.cos(cloud.phase + t * 3) * 0.02) *
          height;
        const radius = cloud.radius * width * (1.16 - gather * 0.48 + release * 0.38);
        context.save();
        context.globalAlpha = fogOpacity * 0.55;
        context.translate(x, y);
        context.rotate(Math.sin(cloud.phase + t * 2) * 0.35);
        context.scale(1.3, 0.92);
        context.drawImage(stamp, -radius, -radius, radius * 2, radius * 2);
        context.restore();
      });
      const strength = Math.sin(Math.PI * t) ** 1.3;
      context.globalCompositeOperation = 'screen';
      motes.forEach(mote => {
        const side = mote.x < 0.58 ? -1 : 1;
        const x =
          (mote.x -
            side * 0.18 * Math.sin((gather * Math.PI) / 2) +
            side * release * 0.22 +
            Math.sin(mote.phase + t * 5) * 0.025) *
          width;
        const y = (mote.y - release * 0.2 + Math.cos(mote.phase + t * 3) * 0.022) * height;
        const alpha = strength * (0.18 + 0.2 * Math.sin(mote.phase) ** 2);
        context.strokeStyle = 'rgba(240,56,83,' + alpha * 0.5 + ')';
        context.lineWidth = 0.65;
        context.beginPath();
        context.moveTo(x - side * width * 0.035, y + height * 0.03);
        context.quadraticCurveTo(x + width * 0.016, y - height * 0.015, x, y);
        context.stroke();
        context.fillStyle = 'rgba(255,103,123,' + alpha + ')';
        context.beginPath();
        context.arc(x, y, mote.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.globalCompositeOperation = 'source-over';
      if (t < 1) animationFrameId = requestAnimationFrame(drawFrame);
      else context.clearRect(0, 0, width, height);
    }
    animationFrameId = requestAnimationFrame(drawFrame);
  }

  async function playReveal() {
    if (!isActive) return;
    clearRun();
    const id = runId;
    hero.dataset.revealState = 'loading';
    hero.dataset.revealDurationMs = String(duration);
    await Promise.allSettled([original.decode(), silhouette.decode()]);
    if (id !== runId || !isActive) return;
    hero.hidden = false;
    if (reducedMotion.matches || !original.animate || !silhouette.naturalWidth) {
      hero.dataset.revealState = 'settled';
      hero.dataset.effectsReady = 'true';
      return;
    }
    hero.dataset.revealState = 'gathering';
    hero.dataset.effectsDelayMs = String(effectsDelay);
    delete hero.dataset.effectsElapsedMs;
    const effectsStart = performance.now();
    effectsTimer = setTimeout(() => {
      if (id !== runId || !isActive || hero.hidden) return;
      hero.dataset.effectsElapsedMs = String(Math.round(performance.now() - effectsStart));
      hero.dataset.effectsReady = 'true';
    }, effectsDelay);
    hero.setAttribute('aria-busy', 'true');
    animate(silhouette, [
      { offset: 0, opacity: 0, filter: 'blur(20px)', transform: 'translateY(18px) scale(.96)' },
      { offset: 0.27, opacity: 0, filter: 'blur(18px)', transform: 'translateY(12px) scale(.97)' },
      {
        offset: 0.36,
        opacity: 0.82,
        filter: 'blur(4px)',
        transform: 'translateY(3px) scale(.995)'
      },
      { offset: 0.44, opacity: 0.86, filter: 'blur(1px)', transform: 'translateY(0) scale(1)' },
      {
        offset: 0.61,
        opacity: 0.6,
        filter: 'blur(4px)',
        transform: 'translateY(-5px) scale(1.025)'
      },
      {
        offset: 0.82,
        opacity: 0.1,
        filter: 'blur(14px)',
        transform: 'translateY(-20px) scale(1.075)'
      },
      { offset: 1, opacity: 0, filter: 'blur(22px)', transform: 'translateY(-34px) scale(1.11)' }
    ]);
    const appearance = [
      { offset: 0, opacity: 0, filter: 'blur(7px) brightness(.88)' },
      { offset: 0.34, opacity: 0, filter: 'blur(7px) brightness(.88)' },
      { offset: 0.5, opacity: 0.6, filter: 'blur(3px) brightness(.98)' },
      { offset: 0.72, opacity: 0.98, filter: 'blur(.3px) brightness(1.02)' },
      { offset: 0.86, opacity: 1, filter: 'blur(0) brightness(1)' },
      { offset: 1, opacity: 1, filter: 'blur(0) brightness(1)' }
    ];
    animate(original, appearance);
    // Flames and the temple mark follow the character. Surrounding
    // aura/orbs use the separate one-second effects timer.
    hero.querySelectorAll('.weapon-flame-layer,.attribute-anger-layer').forEach(layer => {
      animate(layer, appearance);
    });
    animate(glow, [
      { offset: 0, opacity: 0, transform: 'scale(.92)' },
      { offset: 0.4, opacity: 0.36, transform: 'scale(1)' },
      { offset: 0.63, opacity: 0.16, transform: 'scale(1.06)' },
      { offset: 0.9, opacity: 0, transform: 'scale(1.15)' },
      { offset: 1, opacity: 0, transform: 'scale(1.15)' }
    ]);
    drawParticles(performance.now(), id);
    finishTimer = setTimeout(() => {
      if (id !== runId || !isActive) return;
      hero.dataset.revealState = 'settled';
      hero.setAttribute('aria-busy', 'false');
      animations.forEach(animation => animation.cancel());
      animations = [];
      cancelAnimationFrame(animationFrameId);
      context.clearRect(0, 0, canvas.width, canvas.height);
    }, duration);
  }

  window.akoCharacterReveal = {
    select(kind) {
      clearRun();
      Object.values(heroes).forEach(element => {
        element.hidden = true;
        element.dataset.revealState = 'idle';
      });
      const next = heroes[kind];
      isActive = Boolean(next);
      replay.hidden = !isActive;
      canvas.hidden = !isActive;
      glow.hidden = !isActive;
      if (!isActive) return;
      hero = next;
      original = hero.querySelector('.hero-original');
      silhouette = hero.querySelector('.hero-mist');
      playReveal();
    }
  };
  replay.addEventListener('click', playReveal);
  reducedMotion.addEventListener('change', () => {
    if (isActive) playReveal();
  });
})();
