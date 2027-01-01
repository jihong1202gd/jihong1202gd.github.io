import { renderers } from '/docs/ako/runtime/renderer-provider.cdd2a0c343b81058.js';
import { characters } from '/docs/ako/runtime/character.3d2eb83704312984.js';
import { addContiStage } from '/docs/ako/conti-stage.3e922b7105f263ce.js';
import { createOptics } from '/docs/ako/conti-optics.b303d6e08ea7ae1a.js';
import { wetFloor } from '/docs/ako/conti-reflection.f270a90b7300e4ed.js';
import { lightSource } from '/docs/ako/ink.8d20cb7d6fd40592.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { instantiateModel, loadModel } from '/docs/ako/integrated-assets.76636ebc82be3cf4.js';
import { installSourceSkin } from '/docs/ako/authored-motion.5a64cb82bbb1cc70.js';
import { idlePose } from '/docs/ako/runtime/idle-clock.43381ba273d0f3f3.js';
import { idleArt } from '/docs/ako/fx/idle-art.bfcc4f5763029d39.js';
import { loadForms } from '/docs/ako/tripo-forms.b158f8983d6e1e4a.js';
import { sources } from '/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js';
const up = new T.Vector3(0, 1, 0);

// Both panels sample the same rig in turn. Keep its skinned meshes, morph targets
// and textures in a single WebGL context, even when one panel is enlarged.
let loading,
  clients = 0;

function softSpot() {
  const image =
    typeof document === 'undefined'
      ? new OffscreenCanvas(96, 96)
      : document.createElement('canvas');
  image.width = image.height = 96;
  const ctx = image.getContext('2d');
  const fill = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  fill.addColorStop(0, '#fff');
  fill.addColorStop(0.4, 'rgba(255,255,255,.55)');
  fill.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(image);
}

async function makeStudio({ canvas, provider = renderers } = {}, source = characters) {
  const [prepared, sphere, forms] = await Promise.all([
    source.prepare(11),
    loadModel('BloodOrbIdle'),
    loadForms(),
  ]);
  const lease = provider.acquire({ canvas, profile: 'idle' });
  let body, release;
  try {
    body = prepared.create();
    release = sources.retain(forms, sphere);
    return await buildStudio(lease, body, sphere, canvas, release);
  } catch (error) {
    release?.();
    body?.dispose();
    lease.release();
    throw error;
  }
}

async function buildStudio(lease, body, sphere, surface, release) {
  const { renderer } = lease;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 34);
  const { floor, sky } = addContiStage(scene, true);
  const sun = new T.DirectionalLight(0xfff8ee, 2.42);
  sun.position.set(-2.5, 4, 3.8);
  const rim = new T.DirectionalLight(0xffeff1, 2.1);
  rim.position.set(2.6, 3, -3);
  scene.add(new T.HemisphereLight(0xffffff, 0xc2c9db, 2.1), sun, rim);

  const ink = softSpot();
  const plane = new T.PlaneGeometry(1, 1);
  function spot(width, depth, opacity) {
    const m = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        map: ink,
        color: 0x343346,
        transparent: true,
        opacity,
        depthWrite: false,
        toneMapped: false,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.002;
    m.scale.set(width, depth, 1);
    scene.add(m);
    return m;
  }
  const shadow = spot(0.95, 0.79, 0.19);
  const feet = [spot(0.19, 0.36, 0.46), spot(0.19, 0.36, 0.46)];
  const removeSkin = installSourceSkin(body.root);
  const bones = new Map();
  const group = new T.Group();
  group.add(body.root);
  body.root.traverse((node) => {
    if (node.isBone) bones.set(node.name.replace(/[^a-z0-9]/gi, '').toLowerCase(), node);
    if (node.isMesh) node.frustumCulled = false;
  });
  const bone = (name) => bones.get('mixamorig' + name);
  const toes = [bone('lefttoebase'), bone('righttoebase')];
  const anchor = new T.Vector3();
  const front = new T.Vector3();
  scene.add(group);
  group.updateMatrixWorld(true);
  for (const [i, toe] of toes.entries()) {
    front.add(toe.getWorldPosition(anchor));
    front.sub(bone((i ? 'right' : 'left') + 'foot').getWorldPosition(anchor));
  }
  group.rotation.y = -Math.atan2(front.x, front.z);
  group.updateMatrixWorld(true);
  const rest = new T.Box3().setFromObject(body.root);
  const scale = 1.86 / (rest.max.y - rest.min.y);
  const hips = bone('hips').getWorldPosition(anchor);
  group.scale.setScalar(scale);
  group.position.set(-hips.x * scale, 0.008 - rest.min.y * scale, -hips.z * scale);
  const optics = createOptics(renderer);
  let reflection, art;
  function clean() {
    art?.dispose();
    removeSkin();
    floor.geometry.dispose();
    sky.geometry.dispose();
    for (const node of [sky, floor, shadow, ...feet]) node.material.dispose();
    plane.dispose();
    ink.dispose();
    reflection?.dispose();
    optics.dispose();
  }
  try {
    art = await idleArt(scene, bone, (name) => {
      if (name !== 'BloodOrbIdle') throw Error('Unregistered idle model ' + name);
      return instantiateModel(sphere);
    });
    const reflections = [group, ...art.roots];
    reflection = wetFloor(renderer, scene, () => reflections, true);
  } catch (error) {
    clean();
    throw error;
  }

  // The renderer may belong to several pages. Leave its exposure as found.
  function render(w, h, near, stage, frame, position) {
    if (!current()) throw new Error('대기 장면의 그래픽 연결이 끊어졌습니다.');
    const take = idlePose(near ? 0 : 1, stage, frame);
    body.player.sample(take.clip, take.seconds);
    group.updateMatrixWorld(true);
    for (const [i, foot] of feet.entries()) {
      anchor.setFromMatrixPosition(toes[i].matrixWorld);
      foot.position.set(anchor.x, 0.003, anchor.z - 0.06);
      foot.material.opacity = T.MathUtils.clamp(0.67 - anchor.y * 5, 0.12, 0.46);
    }
    if (lease.focus) lease.focus(w, h);
    else if (renderer.domElement.width !== w || renderer.domElement.height !== h)
      renderer.setSize(w, h, false);
    const yaw = near ? 0.61 : 0.255;
    camera.aspect = w / h;
    camera.zoom = Math.min(1, camera.aspect / 0.82);
    camera.position.set(0, 1.51, 4.52).applyAxisAngle(up, yaw);
    camera.lookAt(0, 0.93, 0.03);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const drift = stage === 0 && Number.isFinite(position) ? position - 240 : take.frame;
    const glowPoint = art.draw(near, take.frame, camera, h, drift);
    lightSource(body.root, glowPoint, near ? 0.18 : 0.26);
    scene.userData.contiWet.wetLight.value.set(
      glowPoint.x,
      glowPoint.z,
      glowPoint.y,
      near ? 0.21 : 0.34
    );
    const exposure = renderer.toneMappingExposure;
    renderer.toneMappingExposure = 1.08;
    try {
      reflection.draw(camera);
      renderer.render(scene, camera);
      optics.apply(camera);
      lease.present?.();
    } finally {
      renderer.toneMappingExposure = exposure;
    }
    if (!current()) throw new Error('대기 장면을 복원하는 중입니다.');
    return {
      sourceMotionClip: take.clip,
      sourceMotionFrame: take.frame,
      idleTake: near ? 'sk7' : 'sk8',
      sourceMotionLabel: take.label,
      idleOrbs: near ? 0 : 4,
    };
  }
  function dispose() {
    try {
      clean();
    } finally {
      try {
        body.dispose();
      } finally {
        release();
        lease.release();
      }
    }
  }
  function current() {
    return lease.current() && !renderer.getContext().isContextLost();
  }
  return { render, dispose, current, surface: surface ?? lease.output ?? renderer.domElement };
}

// Both sides of the page share one studio, in the worker or in the document.
export async function createIdleScene(side, onLoss, host) {
  loading ??= makeStudio(host).catch((error) => {
    loading = null;
    throw error;
  });
  const studio = await loading;
  clients++;
  let isDisposed = false;
  function lost(event) {
    event.preventDefault();
    onLoss?.();
  }
  studio.surface.addEventListener('webglcontextlost', lost);
  return {
    source: studio.surface,
    current: () => !isDisposed && studio.current(),
    render: (w, h, stage, frame, pos) => studio.render(w, h, side === 'near', stage, frame, pos),
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      studio.surface.removeEventListener('webglcontextlost', lost);
      if (--clients === 0) {
        studio.dispose();
        loading = null;
      }
    },
  };
}
