(() => {
  'use strict';
  const hero = document.querySelector('.echo-composition');
  if (!hero) return;
  const character = hero.querySelector('.echo-character');
  const stage = hero.querySelector('.echo-terminal-stage');
  const canvas = document.querySelector('.echo-formation');
  const context = canvas.getContext('2d');
  const replay = document.querySelector('.reveal-replay');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let isActive = false,
    generation = 0,
    animationFrameId = 0,
    elapsed = 0,
    lastFrameTime = 0;
  let motions = [],
    center = { x: 0, y: 0 },
    scale = 1;
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => {
    n = clamp(n);
    return n * n * (3 - 2 * n);
  };
  function measureCanvas() {
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * pixelRatio;
    canvas.height = innerHeight * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const b = stage.getBoundingClientRect();
    center = { x: b.x + b.width * 0.5, y: b.y + b.height * 0.5 };
    scale = b.width / 335;
  }
  function clearCanvas() {
    context.clearRect(0, 0, innerWidth, innerHeight);
  }
  function cancelReveal() {
    generation++;
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    motions.forEach(m => m.cancel());
    motions = [];
    clearCanvas();
    hero.dataset.activeMotions = '0';
  }
  function animateElement(element, frames, options) {
    const m = element.animate(frames, options);
    motions.push(m);
    return m;
  }
  function drawGlow(x, y, r, a) {
    if (r <= 0 || a <= 0) return;
    const g = context.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,249,193,${a})`);
    g.addColorStop(0.2, `rgba(255,225,99,${a * 0.85})`);
    g.addColorStop(0.55, `rgba(245,184,44,${a * 0.2})`);
    g.addColorStop(1, 'rgba(245,184,44,0)');
    context.fillStyle = g;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  // Circular motes spiral inward; the final warm core hands over to the real PNG.
  function draw(t) {
    clearCanvas();
    const u = (t - 650) / 1900;
    if (u < 0 || t > 3500) return;
    const fade = 1 - smooth((t - 2530) / 970);
    context.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 28; i++) {
      const delay = (i % 7) * 0.026;
      const p = clamp((u - delay) / (1 - delay));
      const q = smooth(p),
        angle = i * 2.399963 + q * 2.3;
      const radius = (130 + (i % 9) * 23) * scale * (1 - q);
      const x = center.x + Math.cos(angle) * radius;
      const y = center.y + Math.sin(angle) * radius * 0.82;
      const a = smooth(p * 7) * (1 - smooth((p - 0.82) / 0.18)) * 0.6;
      drawGlow(x, y, (12 + (i % 5) * 3.8) * scale, a);
      context.strokeStyle = `rgba(255,224,112,${a * 0.65})`;
      context.lineWidth = 0.8 * scale;
      context.beginPath();
      context.arc(x, y, (2.5 + (i % 4)) * scale, 0, Math.PI * 2);
      context.stroke();
    }
    const gather = smooth((t - 1150) / 1200);
    drawGlow(center.x, center.y, (48 + gather * 68) * scale, gather * 0.6 * fade);
    for (let j = 0; j < 3; j++) {
      const p = clamp((t - 930 - j * 180) / 1580);
      const r = (150 * (1 - smooth(p)) + 19) * scale;
      context.strokeStyle = `rgba(255,218,92,${Math.sin(p * Math.PI) * 0.34 * fade})`;
      context.lineWidth = (1.1 + j * 0.3) * scale;
      context.beginPath();
      context.arc(center.x, center.y, r, 0, Math.PI * 2);
      context.stroke();
    }
    context.globalCompositeOperation = 'source-over';
  }
  function idle() {
    const loop = (selector, frames, duration) =>
      hero
        .querySelectorAll(selector)
        .forEach(element =>
          animateElement(element, frames, { duration, iterations: Infinity, easing: 'ease-in-out' })
        );
    loop(
      '.echo-terminal-stage',
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-4px)' },
        { transform: 'translateY(0)' }
      ],
      5600
    );
    loop(
      '.echo-terminal-aura,.echo-lens-light',
      [{ opacity: 0.5 }, { opacity: 1 }, { opacity: 0.5 }],
      4400
    );
    loop(
      '.echo-energy-ring',
      [
        { transform: 'rotate(-4deg)' },
        { transform: 'rotate(4deg)' },
        { transform: 'rotate(-4deg)' }
      ],
      8000
    );
    const trail = hero.querySelector('.echo-energy-trail');
    if (trail)
      animateElement(trail, [{ strokeDashoffset: '0' }, { strokeDashoffset: '-1138' }], {
        duration: 9000,
        iterations: Infinity
      });
    hero.dataset.activeMotions = String(motions.length);
  }
  function renderReveal(now) {
    elapsed += Math.min(now - lastFrameTime, 64);
    lastFrameTime = now;
    draw(elapsed);
    hero.dataset.terminalState =
      elapsed < 650
        ? 'waiting'
        : elapsed < 1300
          ? 'gathering'
          : elapsed < 2100
            ? 'converging'
            : elapsed < 3500
              ? 'forming'
              : 'ready';
    if (elapsed >= 3500) {
      hero.dataset.revealState = 'settled';
      hero.setAttribute('aria-busy', 'false');
      motions.forEach(m => m.cancel());
      motions = [];
      clearCanvas();
      idle();
      animationFrameId = 0;
      return;
    }
    animationFrameId = requestAnimationFrame(renderReveal);
  }
  async function playReveal() {
    if (!isActive) return;
    cancelReveal();
    const token = generation;
    hero.dataset.revealState = 'loading';
    hero.dataset.terminalState = 'waiting';
    hero.setAttribute('aria-busy', 'true');
    await Promise.all(
      [...hero.querySelectorAll('img')].map(image => image.decode().catch(() => {}))
    );
    if (token !== generation || !isActive) return;
    measureCanvas();
    elapsed = 0;
    if (reducedMotion.matches) {
      hero.dataset.revealState = 'settled';
      hero.dataset.terminalState = 'ready';
      hero.setAttribute('aria-busy', 'false');
      return;
    }
    hero.dataset.revealState = 'appearing';
    animateElement(character, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 1100,
      easing: 'cubic-bezier(.2,.65,.3,1)',
      fill: 'both'
    });
    animateElement(
      stage,
      [
        {
          opacity: 0,
          filter: 'brightness(2.8) sepia(1) saturate(1.5) drop-shadow(0 0 18px #ffda64)'
        },
        {
          opacity: 1,
          filter: 'brightness(1.8) sepia(.7) saturate(1.3) drop-shadow(0 0 12px #ffda64)',
          offset: 0.45
        },
        { opacity: 1, filter: 'none' }
      ],
      { delay: 2100, duration: 1100, easing: 'ease-out', fill: 'both' }
    );
    hero.dataset.activeMotions = String(motions.length);
    lastFrameTime = performance.now();
    if (!document.hidden) animationFrameId = requestAnimationFrame(renderReveal);
  }
  window.akoEchoReveal = {
    select(isVisible) {
      isActive = isVisible;
      cancelReveal();
      hero.hidden = !isVisible;
      canvas.hidden = !isVisible;
      hero.dataset.revealState = 'idle';
      hero.dataset.terminalState = 'waiting';
      if (isVisible) {
        replay.hidden = false;
        playReveal();
      }
    }
  };
  replay.addEventListener('click', playReveal);
  addEventListener('resize', () => {
    if (isActive) measureCanvas();
  });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    motions.forEach(m => (document.hidden ? m.pause() : m.play()));
    if (
      isActive &&
      !document.hidden &&
      !reducedMotion.matches &&
      hero.dataset.revealState === 'appearing'
    ) {
      lastFrameTime = performance.now();
      animationFrameId = requestAnimationFrame(renderReveal);
    }
  });
  reducedMotion.addEventListener('change', () => {
    if (isActive) playReveal();
  });
  if (document.body.classList.contains('echo-preview')) window.akoEchoReveal.select(true);
})();
