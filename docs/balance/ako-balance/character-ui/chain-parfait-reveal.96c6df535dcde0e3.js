(() => {
  'use strict';
  const hero = document.querySelector('[data-hero-kind="chain"]');
  const image = hero.querySelector('.hero-original');
  const canvas = document.querySelector('.chain-highlights');
  const context = canvas.getContext('2d');
  const replay = document.querySelector('.reveal-replay');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 1500;
  let entrance = null;
  let isActive = false,
    animationFrameId = 0,
    token = 0,
    elapsed = 0,
    lastFrameTime = 0,
    lastDrawTime = 0;
  let width = 0,
    height = 0,
    scale = 1,
    originX = 0,
    originY = 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  function measureCanvas() {
    width = innerWidth;
    height = innerHeight;
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    measureHero();
  }
  function measureHero() {
    const bounds = hero.getBoundingClientRect();
    scale = Math.min(bounds.width / 1086, bounds.height / 1448);
    originX = bounds.left + (bounds.width - 1086 * scale) / 2;
    originY = bounds.top;
  }
  function cancelReveal() {
    token++;
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    if (entrance) entrance.cancel();
    entrance = null;
    context.clearRect(0, 0, width, height);
    canvas.dataset.lightTarget = 'none';
    hero.setAttribute('aria-busy', 'false');
  }
  function setTarget(value) {
    if (canvas.dataset.lightTarget !== value) canvas.dataset.lightTarget = value;
  }
  function drawSparkle(x, y, radius, alpha, red = false) {
    if (alpha <= 0) return;
    context.save();
    context.translate(originX + x * scale, originY + y * scale);
    context.globalAlpha = alpha;
    const size = radius * scale;
    const glow = context.createRadialGradient(0, 0, 0, 0, 0, size * 4);
    glow.addColorStop(0, red ? 'rgba(255,211,205,.9)' : 'rgba(255,250,230,.95)');
    glow.addColorStop(0.2, red ? 'rgba(255,154,165,.3)' : 'rgba(255,247,220,.3)');
    glow.addColorStop(1, 'rgba(255,220,210,0)');
    context.fillStyle = glow;
    context.fillRect(-size * 4, -size * 4, size * 8, size * 8);
    context.restore();
  }
  const syrupPath = [
    [224, 429],
    [233, 479],
    [220, 545],
    [252, 606],
    [228, 681],
    [223, 760]
  ];
  function getPathPoint(progress) {
    const t = clamp(progress) * (syrupPath.length - 1);
    const i = Math.min(syrupPath.length - 2, Math.floor(t));
    const q = t - i,
      a = syrupPath[i],
      b = syrupPath[i + 1];
    return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
  }
  function drawSyrupSheen(progress) {
    if (progress <= 0 || progress >= 1) return;
    context.save();
    context.translate(originX, originY);
    context.scale(scale, scale);
    context.lineCap = 'round';
    context.shadowColor = 'rgba(255,152,165,.7)';
    context.shadowBlur = 8;
    for (let i = 0; i < 12; i++) {
      const q = progress - i * 0.009;
      if (q <= 0) continue;
      const a = getPathPoint(q),
        b = getPathPoint(Math.min(1, q + 0.014));
      context.strokeStyle = 'rgba(255,242,224,' + (1 - i / 12) * 0.25 + ')';
      context.lineWidth = 1.8 - i * 0.08;
      context.beginPath();
      context.moveTo(...a);
      context.lineTo(...b);
      context.stroke();
    }
    context.restore();
  }
  function getPulseStrength(time, start, length) {
    const t = (time - start) / length;
    return t > 0 && t < 1 ? Math.sin(t * Math.PI) ** 2 : 0;
  }
  function renderFrame(now) {
    if (!isActive || document.hidden || reducedMotion.matches) {
      animationFrameId = 0;
      return;
    }
    elapsed += Math.min(80, now - lastFrameTime);
    lastFrameTime = now;
    if (now - lastDrawTime >= 32) {
      lastDrawTime = now;
      measureHero();
      context.clearRect(0, 0, width, height);
      if (elapsed < duration) {
        hero.dataset.revealState = 'appearing';
        drawSparkle(282, 567, 3.5, getPulseStrength(elapsed, 550, 850) * 0.2);
        drawSyrupSheen((elapsed - 500) / 950);
        setTarget('glass-syrup');
      } else {
        if (hero.dataset.revealState !== 'settled') {
          hero.dataset.revealState = 'settled';
          hero.setAttribute('aria-busy', 'false');
          if (entrance) entrance.cancel();
          entrance = null;
        }
        const idle = ((elapsed - duration) / 1000) % 6.6;
        const glass = getPulseStrength(idle, 0.25, 0.85);
        const rose = getPulseStrength(idle, 2.7, 0.9);
        const foot = getPulseStrength(idle, 5, 0.6);
        drawSparkle(282, 567, 3, glass * 0.18);
        drawSparkle(138, 518, 3, rose * 0.13, true);
        drawSparkle(214, 997, 2.5, foot * 0.12);
        setTarget(rose > 0 ? 'rose' : glass > 0 || foot > 0 ? 'glass' : 'none');
      }
    }
    animationFrameId = requestAnimationFrame(renderFrame);
  }
  async function playReveal() {
    if (!isActive) return;
    cancelReveal();
    const id = token;
    elapsed = 0;
    hero.dataset.revealState = 'loading';
    hero.setAttribute('aria-busy', 'true');
    await image.decode().catch(() => {});
    if (id !== token || !isActive) return;
    hero.hidden = false;
    measureCanvas();
    if (reducedMotion.matches) {
      hero.dataset.revealState = 'settled';
      hero.setAttribute('aria-busy', 'false');
      return;
    }
    hero.dataset.revealState = 'appearing';
    entrance = image.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 1100,
      easing: 'cubic-bezier(.2,.65,.3,1)',
      fill: 'both'
    });
    lastFrameTime = performance.now();
    lastDrawTime = 0;
    if (!document.hidden) animationFrameId = requestAnimationFrame(renderFrame);
  }
  window.akoChainReveal = {
    select(isVisible) {
      isActive = isVisible;
      cancelReveal();
      canvas.hidden = !isVisible;
      hero.hidden = !isVisible;
      hero.dataset.revealState = 'idle';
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
    if (isActive && !document.hidden && !reducedMotion.matches) {
      lastFrameTime = performance.now();
      animationFrameId = requestAnimationFrame(renderFrame);
    }
  });
  reducedMotion.addEventListener('change', () => {
    if (isActive) playReveal();
  });
})();
