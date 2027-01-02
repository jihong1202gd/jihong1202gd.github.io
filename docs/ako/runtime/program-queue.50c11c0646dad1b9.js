import { mirrorTarget } from '/docs/ako/runtime/mirror-target.bd983d51f52a84c4.js';

// A shader link blocks the thread as soon as somebody asks for its result, and
// drawing asks. Hand over the programs of many pictures first, let the driver
// link them side by side, and draw when they are done.

// Runs the drawing code of a scene, but only submits what it would use.
export function submit(renderer, draw) {
  const { render } = renderer;
  renderer.render = (scene, camera) => renderer.compile(scene, camera);
  try {
    draw();
  } finally {
    renderer.render = render;
  }
  renderer.getContext().flush();
}

// The same for a model inside a scene, as the lens and the wet floor see it.
export function submitModel(renderer, model, { scene, camera }) {
  const mirror = mirrorTarget();
  renderer.compile(model, camera, scene);
  try {
    renderer.setRenderTarget(mirror);
    renderer.compile(model, camera, scene);
  } finally {
    renderer.setRenderTarget(null);
    mirror.dispose();
  }
  renderer.getContext().flush();
}

// Resolves once every program handed over so far can be used without waiting.
export async function linked(renderer, current = () => true) {
  const gl = renderer.getContext();
  if (!gl.getExtension('KHR_parallel_shader_compile')) return;
  const waiting = () => renderer.info.programs.some((p) => p.program && !p.isReady());
  while (current() && !gl.isContextLost() && waiting())
    await new Promise((done) => setTimeout(done, 4));
}
