import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { MaterialLifecycle, BloodActionCatalog } from '/docs/ako/blood-action-catalog.3115fa00a0d357ae.js';

const v = () => new T.Vector3();

const mixSeed = (x) => {
  const q = Math.sin(x * 97.271 + 31.532) * 31478.324;
  return q - Math.floor(q);
};
const bloodPalette = new T.Color(0xb6052c);
const temp = v();
const capacity = 1152;

// Keep the GLB's own lighting, emission and maps. This passes a fill fraction
// to each material instance, never to a cached source scene or geometry.
function coat(mat, coverage) {
  const before = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '-ako-blood-surface-2';
  mat.onBeforeCompile = function(shader, ...args) {
    before.call(this, shader, ...args);
    const vs = '#include <project_vertex>',
      fs = '#include <clipping_planes_fragment>';
    if (!shader.vertexShader.includes(vs) || !shader.fragmentShader.includes(fs)) return;
    shader.uniforms.akoBloodFill = coverage;
    shader.vertexShader =
      'varying vec3 akoVein;\n' +
      shader.vertexShader.replace(
        vs,
        `
      akoVein=transformed*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
      #include <project_vertex>
    `
      );
    shader.fragmentShader =
      'varying vec3 akoVein; uniform float akoBloodFill;\n' +
      shader.fragmentShader
        .replace(
          fs,
          `
      #include <clipping_planes_fragment>
      float akoRim=0.;
      if(akoBloodFill<.99999){
        if(akoBloodFill<=.00001)discard;
        vec3 p=akoVein*vec3(38.,26.,34.);
        vec3 curl=sin(p+1.7*cos(p.zxy*.57)+.52*sin(p.yzx*2.6));
        float pattern=.5+dot(curl,vec3(.22,.15,.13));
        float edge=akoBloodFill-pattern;
        if(edge<0.)discard;
        akoRim=(1.-smoothstep(.012,.082,edge))*smoothstep(0.,.16,1.-akoBloodFill);
      }
    `
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight=mix(outgoingLight, vec3(1.62,.061,.093)+vec3(1.,.54,.45)*pow(akoRim,6.),akoRim);
      #include <opaque_fragment>
    `
        );
  };
  mat.needsUpdate = true;
}

export class ShapeProvider {
  constructor(instance, decorate = true) {
    this.instance = instance;
    this.fill = { value: 1 };
    this.surfaces = [];
    const materials = new Set();
    instance.container.traverse((node) => {
      if (!node.isMesh || !node.geometry?.attributes.position) return;
      for (const mat of [].concat(node.material))
        if (decorate && !materials.has(mat)) {
          materials.add(mat);
          coat(mat, this.fill);
        }
      this.surfaces.push(node);
    });
  }
  // Use the live, deformed vertices and attachment hierarchy. A hidden half
  // of a paired asset (e.g. L/R claws) must never seed a second cloud.
  sample(count) {
    const group = this.instance.container;
    group.updateWorldMatrix(true, true);
    const surfaces = this.surfaces.filter((n) => {
      for (let i = n; i && i !== group; i = i.parent) if (!i.visible) return false;
      return true;
    });
    if (!surfaces.length) return [];
    const length = surfaces.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
    return Array.from({ length: count }, (_, i) => {
      let cursor = Math.floor(mixSeed(i + 2) * length);
      const m = surfaces.find((n) => {
        const size = n.geometry.attributes.position.count;
        if (cursor < size) return true;
        cursor -= size;
        return false;
      });
      return m.getVertexPosition(cursor, v()).applyMatrix4(m.matrixWorld);
    });
  }
}

// One draw call for all visible mist and liquid beads. The point sprites have
// a soft curling veil and a separate, hard lacquered centre for liquid drops.
class Emitter {
  constructor(group) {
    const geo = new T.BufferGeometry();
    this.pos = new T.Float32BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
      T.DynamicDrawUsage
    );
    this.data = new T.Float32BufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
      T.DynamicDrawUsage
    );
    geo.setAttribute('position', this.pos);
    geo.setAttribute('bead', this.data);
    this.mesh = new T.Points(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: { dye: { value: bloodPalette }, screen: { value: 360 } },
        vertexShader: `
        attribute vec4 bead;
        varying vec4 drop;
        uniform float screen;
        void main(){
          drop=bead;
          vec4 eye=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(bead.x*screen*abs(projectionMatrix[1][1])/max(.01,-eye.z),1.,100.);
        }`,
        fragmentShader: `
        varying vec4 drop;
        uniform vec3 dye;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          float angle=atan(uv.y,uv.x)+drop.w;
          float r=length(uv);
          float rim=r+.075*sin(3.*angle+2.*r)+.08*cos(5.*angle);
          float veil=pow(1.-smoothstep(.02,1.,rim),1.4);
          float bead=1.-smoothstep(.68,.93,r);
          float gloss=1.-smoothstep(.07,.27,length(uv+vec2(.26,.33)));
          vec3 color=mix(dye,vec3(.69,.004,.031),.15+.41*drop.z);
          color+=drop.z*vec3(1.25,.93,.86)*gloss;
          float a=mix(veil,bead,drop.z)*drop.y;
          if(a<.004)discard;
          gl_FragColor=vec4(color,a);
          #include <colorspace_fragment>
        }`,
      })
    );
    this.mesh.name = 'Blood/condensation';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    const viewport = new T.Vector4();
    this.mesh.onBeforeRender = (renderer) => {
      renderer.getCurrentViewport(viewport);
      this.mesh.material.uniforms.screen.value = 0.5 * viewport.w;
    };
    group.add(this.mesh);
    this.begin();
  }
  begin() {
    this.count = 0;
    this.mesh.visible = false;
  }
  add(point, seed, u, rad, opacity) {
    if (this.count >= capacity || opacity <= 0.002) return;
    const drop = seed % 3 !== 0;
    const radius = rad * (0.62 + 0.68 * mixSeed(seed + 0.56));
    const t = mixSeed(seed + 0.81) * 6.2832;
    const s = mixSeed(seed + 0.18) - 0.5;
    const i = this.count++;
    this.pos.setXYZ(
      i,
      point.x + Math.cos(t) * radius * u,
      Math.max(0.006, point.y + (0.49 + s * 0.94) * radius * u - 0.13 * u * u),
      point.z + Math.sin(t) * radius * u
    );
    const size = drop ? 0.022 + 0.037 * mixSeed(seed + 0.33) : 0.2 + 0.23 * mixSeed(seed + 0.33);
    this.data.setXYZW(
      i,
      size * (0.74 + 0.46 * rad) * (drop ? 1 - 0.5 * u : 1 + 0.4 * u),
      opacity * (drop ? 0.98 : 0.39),
      +drop,
      t + u * 2
    );
  }
  finish() {
    this.mesh.geometry.setDrawRange(0, this.count);
    if (!(this.mesh.visible = this.count > 0)) return;
    for (const attr of [this.pos, this.data]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const bladePoints = 99;
const lifetime = 11;

// A release is evaluated at its own frame, not the current hand position.
// Seeking directly to the mist after the model has gone gives the same result.
export class ReleaseSampler {
  constructor() {
    this.frames = new WeakMap();
  }
  sample(state, frameAt, rig, frame) {
    const offset = (state.cycleFrame ?? state.f) - state.f;
    const source = frameAt?.(frame + offset);
    const fixed = source?.p?.page === state.p.page ? source : { ...state, f: frame };
    let cache = this.frames.get(state.mode);
    if (!cache) {
      cache = new Map();
      this.frames.set(state.mode, cache);
    }
    const key = [
      state.p.page,
      offset,
      state.motionCycle ?? '',
      frame,
      fixed.actor.x,
      fixed.actor.z,
      fixed.actor.yaw,
    ].join(':');
    if (!cache.has(key)) {
      const pose = rig?.sampleAuthored(state, [fixed], (player, s) => player.sword(s))?.[0];
      if (!pose?.visible) return null;
      if (cache.size >= 64) cache.clear();
      cache.set(
        key,
        new T.Matrix4().compose(pose.position, pose.quaternion, v().setScalar(pose.scale))
      );
    }
    return cache.get(key);
  }
}

export class BloodPresenter {
  constructor(group, catalog = new BloodActionCatalog(), lifecycle = new MaterialLifecycle()) {
    this.catalog = catalog;
    this.lifecycle = lifecycle;
    this.shapes = new WeakMap();
    this.release = new ReleaseSampler();
    this.emitter = new Emitter(group);
  }
  begin(state) {
    this.state = state;
    this.active = [];
    this.emitter.begin();
  }
  coverage(instance) {
    return this.shapes.get(instance)?.fill.value ?? 1;
  }
  bind(name, instance, props) {
    if (!instance || legacyFormation) return;
    const cue = this.catalog.cue(this.state, name, props);
    if (!cue) return;
    let shape = this.shapes.get(instance);
    if (!shape) {
      shape = new ShapeProvider(instance);
      this.shapes.set(instance, shape);
    }
    const event = this.lifecycle.sample(cue);
    shape.fill.value = event.fill;
    this.active.push({ name, shape, event, sink: props?.sink?.clone() });
  }
  describe(name, event, scale, particles) {
    const { id, phase, fill } = event;
    return {
      name,
      id,
      phase,
      fill: +fill.toFixed(5),
      scale: scale.toArray().map((s) => +s.toFixed(5)),
      particles,
    };
  }
  emitBlade(state, frameAt, rig, points, cue) {
    const [start, end] = cue.release;
    const f = cue.frame;
    if (f < start || f > end + lifetime) return;
    const batches = 4;
    for (let k = 0; k < batches; k++) {
      const birth = Math.floor(start + ((end - start) * k) / batches);
      const u = (f - birth) / lifetime;
      if (u < 0 || u >= 1) continue;
      const world = this.release.sample(state, frameAt, rig, birth);
      if (!world) continue;
      for (let i = k; i < points.length; i += batches) {
        temp.copy(points[i]).applyMatrix4(world);
        this.emitter.add(temp, i, Math.sqrt(u), 0.66, Math.min(1, 1.48 * (1 - u), u * 9));
      }
    }
  }
  emitWorldMarks(view, frameAt, resolve, report) {
    const { state, emitter } = this;
    if (legacyFormation || !frameAt) return;
    const origin = (state.cycleFrame ?? state.f) - state.f;
    for (const mark of this.catalog.aftermath(state)) {
      const source = frameAt(origin + mark.birth);
      if (source?.p?.page !== state.p.page) continue;
      const { id, name, birth, life, anchor, radius } = mark;
      const point =
        anchor === 'palms' || anchor === 'right' || anchor === 'left'
          ? view.akoRig?.sampleAuthored(state, [source], (rig) => {
            const hand = rig.hand(anchor === 'left' ? 0 : 1, true);
            return anchor === 'palms' ? hand.lerp(rig.hand(0, true), 0.5) : hand;
          })?.[0]
          : resolve(mark, source);
      // Large props shed across the surface at release, not from the hand
      // that has since moved on. A direct seek samples the same local pose.
      const cloud = Array.isArray(point) ? point : [point];
      if (!cloud.length || cloud.some((p) => !p || !Number.isFinite(p.x + p.y + p.z))) continue;
      const u = (state.f - birth) / life;
      const before = emitter.count;
      for (let i = 0; i < Math.max(31, cloud.length); ++i)
        emitter.add(cloud[i % cloud.length], i, Math.sqrt(u), radius, Math.sin(Math.PI * u) * 0.81);
      const particles = emitter.count - before;
      const visible = report.find((r) => r.id === id && r.name === name);
      if (visible) visible.particles += particles;
      else if (particles) report.push({ name, id, phase: 'mist', fill: 0, scale: null, particles });
    }
  }
  finish(view, frameAt, template, resolve) {
    const { state } = this,
      report = [];
    const bladeCase =
      (traitsOf(state.p.actionId).leavesBlade || state.meleeTake?.hit === 4) &&
      (!traitsOf(state.p.actionId).answersBlow || state.counter?.part === 'melee');
    const bladeEvent = bladeCase ? this.catalog.cue(state, 'BloodSword') : null;
    let detached = 0;
    if (
      !legacyFormation &&
      bladeEvent?.release &&
      template &&
      state.f >= bladeEvent.release[0] &&
      state.f <= bladeEvent.release[1] + lifetime
    ) {
      let points = this.blade;
      if (!points) {
        const source = new ShapeProvider({ container: template.scene.clone(true) }, false);
        points = this.blade = source.sample(bladePoints);
      }
      this.emitBlade(state, frameAt, view.akoRig, points, bladeEvent);
      detached = this.emitter.count;
    }
    let isBladeVisible = false;
    for (const { name, shape, event, sink } of this.active) {
      const container = shape.instance.container;
      const blade = bladeCase && name === 'BloodSword';
      if (blade) isBladeVisible = true;
      const count = this.emitter.count;
      const { phase, fill } = event;
      if (phase === 'gather' || (phase === 'scatter' && !blade)) {
        const large = [
          'BloodSword',
          'BloodClaws',
          'BloodDrill',
          'BloodWhip',
          'ThornTether',
          'RoseThornSpiral',
        ].includes(name);
        const points = shape.sample(event.mistPoints ?? (large ? 84 : 23));
        const travel = 1 - fill,
          weight = Math.sin(Math.PI * travel) ** 0.58;
        const span = event.mistSpan ?? (large ? 0.59 : 0.29);
        for (let i = 0; i < points.length; i++) {
          if (sink) points[i].lerp(sink, travel);
          this.emitter.add(points[i], i, sink ? travel * (1 - travel) : travel, span, weight);
        }
      }
      report.push(
        this.describe(
          name,
          event,
          container.scale,
          this.emitter.count - count + (blade ? detached : 0)
        )
      );
    }
    if (detached && !isBladeVisible)
      report.push({
        name: 'BloodSword',
        id: bladeEvent.id,
        phase: 'mist',
        fill: 0,
        scale: null,
        particles: detached,
      });
    this.emitWorldMarks(view, frameAt, resolve, report);
    this.emitter.finish();
    view.canvas.dataset.bloodFX = JSON.stringify(report);
  }
  dispose() {
    this.emitter.dispose();
  }
}
