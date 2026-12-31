(() => {
  'use strict';
  const viewport = document.querySelector('#character-viewport');
  const sceneFrame = document.querySelector('#character-scene');
  const designSize = { width: 1920, height: 1080 };
  let pendingFrameId = 0;
  function fitViewport() {
    const scale = Math.min(innerWidth / designSize.width, innerHeight / designSize.height);
    viewport.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    viewport.dataset.scale = scale.toFixed(6);
    viewport.dataset.ready = 'true';
    pendingFrameId = 0;
  }
  function scheduleFit() {
    if (!pendingFrameId) pendingFrameId = requestAnimationFrame(fitViewport);
  }
  function closePage() {
    if (parent !== window)
      parent.postMessage(
        { type: 'ako:close-page' },
        location.protocol === 'file:' ? '*' : location.origin
      );
    else window.close();
  }
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && parent !== window) {
      event.preventDefault();
      sceneFrame.contentWindow?.postMessage(
        { type: 'ako:request-escape' },
        location.protocol === 'file:' ? '*' : location.origin
      );
    }
  });
  document.addEventListener('dragstart', event => event.preventDefault(), true);
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('message', event => {
    if (
      event.source === sceneFrame.contentWindow &&
      event.origin === location.origin &&
      event.data?.type === 'ako:close-page'
    ) {
      closePage();
    }
  });
  const sceneUrl = new URL('character-scene.html', location.href);
  sceneUrl.search = location.search;
  if (sceneFrame.src !== sceneUrl.href) sceneFrame.src = sceneUrl.href;
  fitViewport();
})();
