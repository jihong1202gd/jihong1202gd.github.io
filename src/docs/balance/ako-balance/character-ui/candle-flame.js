(() => {
  'use strict';
  const hero = document.querySelector('.character-hero[data-hero-kind="weapon"]');
  const image = hero.querySelector('.hero-original');
  const flames = [...hero.querySelectorAll('.candle-flame-tongue')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animationFrameId = 0,
    lastDrawTime = 0;

  function stopAnimation() {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    hero.dataset.candleMotion = 'paused';
  }
  function drawFlames(now) {
    if (now - lastDrawTime >= 32) {
      const t = now / 1000;
      // Local origins are the wicks: the illustration and props stay still.
      flames.forEach((flame, i) => {
        const phase = i * 1.83;
        const bend = Math.sin(t * (2.7 + i * 0.23) + phase) * 3.4 + Math.sin(t * 6.9 + phase) * 1.1;
        const sx = 0.98 + Math.sin(t * 4.2 + phase) * 0.055;
        const sy = 1 + Math.sin(t * (3.3 + i * 0.19) + phase) * 0.075;
        flame.setAttribute(
          'transform',
          'skewX(' + bend.toFixed(3) + ') scale(' + sx.toFixed(4) + ' ' + sy.toFixed(4) + ')'
        );
        flame.setAttribute('opacity', (0.94 + Math.sin(t * 7.1 + phase) * 0.05).toFixed(4));
      });
      lastDrawTime = now;
    }
    animationFrameId = requestAnimationFrame(drawFlames);
  }
  function syncFlames() {
    const shouldRun =
      !hero.hidden &&
      !['idle', 'loading'].includes(hero.dataset.revealState) &&
      !document.hidden &&
      !reducedMotion.matches &&
      image.naturalWidth > 0;
    if (!shouldRun) return stopAnimation();
    if (animationFrameId) return;
    hero.dataset.candleMotion = 'running';
    animationFrameId = requestAnimationFrame(drawFlames);
  }
  new MutationObserver(syncFlames).observe(hero, {
    attributes: true,
    attributeFilter: ['hidden', 'data-reveal-state']
  });
  image.addEventListener('load', syncFlames);
  document.addEventListener('visibilitychange', syncFlames);
  reducedMotion.addEventListener('change', syncFlames);
  syncFlames();
})();
