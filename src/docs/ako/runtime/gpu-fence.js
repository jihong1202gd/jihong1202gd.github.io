// A fence reports that everything submitted before it has finished. Direct3D
// answers late (about 280 ms) when nothing was drawn since the last answer,
// which is the usual case after a shader link or a texture upload. Painting one
// private pixel just before the fence makes the answer arrive at once.
const pixels = new WeakMap();

function paintPixel(gl) {
  const bound = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
  let pixel = pixels.get(gl);
  if (!pixel) {
    const color = gl.createRenderbuffer(),
      target = gl.createFramebuffer();
    const last = gl.getParameter(gl.RENDERBUFFER_BINDING);
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1);
    gl.bindRenderbuffer(gl.RENDERBUFFER, last);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
    gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    pixels.set(gl, (pixel = { target, value: 0 }));
  }
  // The renderer remembers its own state, so put back whatever it had set.
  const mask = gl.getParameter(gl.COLOR_WRITEMASK),
    scissor = gl.isEnabled(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pixel.target);
  gl.colorMask(true, true, true, true);
  if (scissor) gl.disable(gl.SCISSOR_TEST);
  pixel.value = 1 - pixel.value;
  gl.clearBufferfv(gl.COLOR, 0, [pixel.value, 0, 0, 1]);
  if (scissor) gl.enable(gl.SCISSOR_TEST);
  gl.colorMask(...mask);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, bound);
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 4));

// Null when the context is gone. Hand the result to passed().
export function submitFence(gl) {
  if (gl.isContextLost()) return null;
  paintPixel(gl);
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return sync;
}

// Resolves when the GPU reaches the fence, or early when `live` turns false or
// the context is lost. `rest` decides what the thread does in between.
export async function passed(gl, sync, { live = () => true, rest = pause, limit = Infinity } = {}) {
  if (!sync) return;
  const end = performance.now() + limit;
  try {
    while (live() && !gl.isContextLost()) {
      const state = gl.clientWaitSync(sync, 0, 0);
      if (state === gl.WAIT_FAILED || performance.now() >= end)
        throw Error('GPU preparation timed out');
      if (state !== gl.TIMEOUT_EXPIRED) return;
      await rest();
    }
  } finally {
    gl.deleteSync(sync);
  }
}
export const finished = (gl, options) => passed(gl, submitFence(gl), options);
