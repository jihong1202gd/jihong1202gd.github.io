import * as T from '/docs/ako/assets/vendor/three.module.min.js';

// Three writes linear colour to an ordinary target, and builds a second copy of
// every program for it. A target flagged like a headset's screen receives the
// same display colour as the canvas, so the page and its reflection share one.
export function mirrorTarget(options = {}) {
  const target = new T.WebGLRenderTarget(2, 2, {
    colorSpace: T.SRGBColorSpace,
    internalFormat: 'RGBA8',
    ...options,
  });
  target.isXRRenderTarget = true;
  return target;
}
