import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { formGeometry, formMaterial } from '/docs/ako/tripo-forms.b158f8983d6e1e4a.js';

// The old animation remains the motion guide, including the moving flower sockets.
// The visible surface and the thorns come from the Studio meshes.
const forms = {
  BloodWhip: { id: 'whip', vertices: 1000, sides: 10, count: 1 },
  ThornTether: { id: 'vine', vertices: 816, sides: 8, count: 2 },
  RoseThornSpiral: { id: 'vine', vertices: 1008, sides: 9, count: 5 },
  DrillSpiral: { id: 'spiral', vertices: 1056, sides: 8, count: 7 },
};
const states = new WeakMap();
const profiles = new WeakMap();
const mix = T.MathUtils.lerp;
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b);
const unit = (v) => Math.min(1, Math.max(0, v));

// Keep most of the vine in shadow. Wet highlights run along the thorned
// surface in the source coordinates, so they bend with it without sliding.
const vineSurface = `
  vec3 eyeT = normalize(vViewPosition);
  float faceT = abs(dot(normal,eyeT));
  float edgeT = pow(1.-min(faceT,1.),3.);
  float sT = veinCoord.x;
  float aT = atan(veinCoord.z+.00001,veinCoord.y+.00001);
  float veinT = .5+.5*cos(3.*aT+13.*sT+.83*sin(41.*sT));
  float fleckT = .5+.5*cos(139.*sT+5.*aT+sin(106.*sT));
  float lightT = smoothstep(-.42,.86,dot(normal,vec3(-.51,.76,.39)));
  float specT = pow(max(0.,dot(normal,normalize(eyeT+vec3(-.58,.8,.5)))),44.);
  float pulseT = smoothstep(.8,1.,cos(29.*sT+tendrilTime));
  vec3 coreT = diffuseColor.rgb*(.19+.65*lightT+.14*veinT);
  vec3 seamT = vec3(.36,.002,.007)*pow(veinT,7.)*(.2+.8*lightT)*(.5+.5*fleckT);
  outgoingLight = coreT+seamT+vec3(.13,.002,.005)*edgeT;
  outgoingLight += vec3(.86,.22,.18)*specT*(.39+.45*fleckT+.16*pulseT);
  outgoingLight += vec3(.63,.016,.02)*pow(fleckT,12.)*edgeT*pulseT*.54;
`;

// Only the narrow crests on the Tripo spiral catch white light. The material
// between turns is a thin translucent spray through which the drill is visible.
const helixSurface = `
  float xT = veinCoord.x+.5;
  float angleT = atan(veinCoord.z+.00001,veinCoord.y+.00001);
  float windingT = 6.2831853*(3.45*xT+1.06*xT*xT)-angleT;
  float distT = abs(atan(sin(windingT),cos(windingT)));
  float aaT = clamp(fwidth(distT),.01,.24);
  float hotT = 1.-smoothstep(.05,.18+aaT,distT);
  float ridgeT = 1.-smoothstep(.22,.65+aaT,distT);
  float falloffT = 1.-smoothstep(.3,1.45,distT);
  float hairT = 1.-smoothstep(.018,.068+aaT,abs(distT-.77));
  float edgeT = pow(1.-min(abs(dot(normal,normalize(vViewPosition))),1.),3.);
  float moteT = pow(.5+.5*cos(172.*xT+7.*angleT+tendrilTime*3.),5.);
  float throatT = smoothstep(.76,1.,xT);
  vec3 baseT = vec3(.074,.001,.005)+diffuseColor.rgb*vec3(.29,.034,.029);
  outgoingLight = baseT + vec3(.56,.006,.012)*falloffT;
  outgoingLight += vec3(.93,.049,.047)*ridgeT+vec3(.3,.09,.07)*edgeT;
  outgoingLight += vec3(1.,.83,.76)*hotT*(.89+.32*moteT+.28*throatT);
  outgoingLight += vec3(1.,.28,.19)*hairT*(.36+.6*moteT);
  diffuseColor.a*=clamp(.045+.10*edgeT+.13*falloffT+.53*ridgeT+.52*hotT+
    .37*hairT+.19*moteT*edgeT+.16*throatT,0.,1.);
`;

const glints =
  '\n#ifdef USE_MAP\nvec3 lacquerX=texture2D(map,vMapUv).rgb;float maskX=smoothstep(.062,.62,min(lacquerX.g,lacquerX.b)); outgoingLight=mix(outgoingLight,vec3(1.52,1.21,1.19),maskX);\n#endif\n';
function strandMaterial(color, helix = false) {
  const mat = helix ? formMaterial(color, 0.97, 'spiral') : formMaterial(color, 1, 'vine');
  mat.depthWrite = !helix;
  if (helix) mat.side = T.DoubleSide;
  mat.onBeforeCompile = function (shader) {
    const fx = this.userData.fx;
    shader.uniforms.tendrilTime = {
      get value() {
        return fx.clock;
      },
    };
    const varying = 'varying vec3 veinCoord;\n';
    const attr = helix ? '' : 'attribute vec3 stalkCoord;\n';
    shader.vertexShader =
      attr +
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nveinCoord=' + (helix ? 'position' : 'stalkCoord') + ';'
      );
    shader.fragmentShader =
      varying +
      'uniform float tendrilTime;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        (helix ? helixSurface : vineSurface) + glints + '\n#include <opaque_fragment>'
      );
  };
  mat.customProgramCacheKey = () => (helix ? 'ako-helix-ink-1' : 'ako-vine-ink-1');
  return mat;
}

// Remove the large-scale bend of the source before bending it onto the animated
// guide. Local fluting, splinters and the variation in width are retained.
function sectionProfile(geometry, whip) {
  if (profiles.has(geometry)) return profiles.get(geometry);
  const p = geometry.getAttribute('position'),
    basis = geometry.getAttribute('_profile');
  const steps = 32,
    ys = [],
    zs = [],
    offsets = new Float32Array(p.count * 3);
  const median = (a) => a.sort((a, b) => a - b)[a.length >> 1];
  for (let s = 0; s <= steps; s++) {
    const y = [],
      z = [];
    for (let j = 0; j < p.count; j++) {
      if ((basis && !basis.getX(j)) || Math.abs((p.getX(j) + 0.5) * steps - s) > 1.45) continue;
      y.push(p.getY(j));
      z.push(p.getZ(j));
    }
    ys.push(median(y) ?? ys[s - 1] ?? 0);
    zs.push(median(z) ?? zs[s - 1] ?? 0);
  }
  const radii = [];
  for (let j = 0; j < p.count; j++) {
    const u = unit(p.getX(j) + 0.5),
      t = u * steps,
      a = Math.min(steps - 1, t | 0);
    const y = p.getY(j) - mix(ys[a], ys[a + 1], t - a),
      z = p.getZ(j) - mix(zs[a], zs[a + 1], t - a);
    offsets[3 * j] = u;
    offsets[3 * j + 1] = y;
    offsets[3 * j + 2] = z;
    if ((!basis || basis.getX(j)) && u > 0.025 && u < 0.975) radii.push(Math.hypot(y, z));
  }
  const medianRadius = Math.max(0.012, median(radii) ?? 0.16);
  for (let i = 0; i < offsets.length; i += 3) {
    const r = Math.hypot(offsets[i + 1], offsets[i + 2]);
    // The raw cuff on the whip is wider than the wrist. On the vine keep
    // the core plump and compress just the outer portion of the thorns.
    const u = offsets[i],
      ratio = r / medianRadius;
    const strength = whip
      ? (0.24 + 0.91 * smooth(u, 0.018, 0.163)) / Math.max(medianRadius, r / 3)
      : (ratio <= 1.1 ? 1.13 : (1.243 + 0.51 * (Math.min(3, ratio) - 1.1)) / ratio) / medianRadius;
    offsets[i + 1] *= strength;
    offsets[i + 2] *= strength;
  }
  profiles.set(geometry, offsets);
  return offsets;
}

// Each original tube was authored as rings of 8, 9 or 10 vertices. Reading
// their centres directly keeps both whiplash poses and the two rock windings
// in lockstep with the mixer, even on a backward seek.
function ringCentres(attr, sides) {
  return Array.from({ length: attr.count / sides }, (_, i) => {
    const c = new T.Vector3();
    for (let k = 0; k < sides; k++) {
      const j = i * sides + k;
      c.x += attr.getX(j);
      c.y += attr.getY(j);
      c.z += attr.getZ(j);
    }
    return c.divideScalar(sides);
  });
}

// Two bones per station. The CTRL chain carries only rigid local transforms,
// so a change to one section's width never scales its descendants. The DEF
// children skin the unbent mesh and carry the travelling pulse in their radii.
class StrandRig {
  constructor(surface, offsets, tag, segments) {
    this.surface = surface;
    const g = surface.geometry,
      pos = g.attributes.position;
    this.controls = [];
    this.deform = [];
    const bind = [],
      span = 4;
    this.unit = span / segments;
    const indices = new T.Uint16BufferAttribute(new Uint16Array(pos.count * 4), 4);
    const weights = new T.Float32BufferAttribute(new Float32Array(pos.count * 4), 4);
    for (let j = 0; j < pos.count; j++) {
      const u = offsets[3 * j],
        x = u * segments;
      const at = Math.min(segments - 1, Math.floor(x)),
        a = x - at;
      indices.setXYZW(j, at, at + 1, 0, 0);
      weights.setXYZW(j, 1 - a, a, 0, 0);
      pos.setXYZ(j, u * span, offsets[3 * j + 1] * 0.03, offsets[3 * j + 2] * 0.03);
    }
    g.setAttribute('skinIndex', indices);
    g.setAttribute('skinWeight', weights);
    g.computeVertexNormals();
    let parent = surface;
    for (let i = 0; i <= segments; i++) {
      const ctrl = new T.Bone(),
        def = new T.Bone();
      ctrl.name = 'CTRL.' + tag + '.' + i;
      def.name = 'DEF.' + tag + '.' + i;
      ctrl.position.x = i ? this.unit : 0;
      parent.add(ctrl);
      ctrl.add(def);
      this.controls.push(ctrl);
      this.deform.push(def);
      bind.push(new T.Matrix4().makeTranslation(-i * this.unit, 0, 0));
      parent = ctrl;
    }
    surface.bind(new T.Skeleton(this.deform, bind), new T.Matrix4());
  }
  drive(points, radiusAt) {
    const basis = new T.Matrix4(),
      q = new T.Quaternion(),
      parentInverse = new T.Quaternion();
    const tangent = new T.Vector3(),
      normal = new T.Vector3(0, 1, 0),
      binormal = new T.Vector3();
    const last = points.length - 1;
    for (let i = 0; i <= last; i++) {
      const ctrl = this.controls[i],
        def = this.deform[i];
      const prev = points[Math.max(0, i - 1)],
        next = points[Math.min(last, i + 1)];
      tangent.subVectors(next, prev);
      const length = tangent.length();
      if (length < 1e-7) tangent.set(1, 0, 0);
      else tangent.divideScalar(length);
      if (Math.abs(normal.dot(tangent)) > 0.998) {
        if (Math.abs(tangent.z) < 0.95) normal.set(0, 0, 1);
        else normal.set(1, 0, 0);
      }
      binormal.crossVectors(tangent, normal).normalize();
      normal.crossVectors(binormal, tangent).normalize();
      q.setFromRotationMatrix(basis.makeBasis(tangent, normal, binormal));
      ctrl.position.copy(points[i]);
      if (i) ctrl.position.sub(prev).applyQuaternion(parentInverse);
      ctrl.quaternion.multiplyQuaternions(parentInverse, q);
      parentInverse.copy(q).invert();
      const width = radiusAt(i / last) / 0.03;
      def.scale.set(
        Math.max(0.001, length / this.unit / (i === 0 || i === last ? 1 : 2)),
        width,
        width
      );
    }
    this.surface.updateMatrixWorld(true);
  }
}

// Only the run from the sleeve to the rock stretches. The winding is fitted
// in world units around the rock, independent of the distance to the caster.
// Release uses the supplied lagged free endpoint, never the airborne rock.
function coilPath({ from, end, wrap, unwind }, phase, index, segments) {
  const delta = end.clone().sub(from),
    axis = delta.clone().setY(0);
  if (axis.lengthSq() < 1e-6) axis.set(0, 0, 1);
  else axis.normalize();
  const side = new T.Vector3(axis.z, 0, -axis.x);
  const sign = index ? -1 : 1;
  const feed = smooth(phase, 0, 0.49);
  const curl = feed * (1 - smooth(unwind, 0.035, 0.99));
  const tension = smooth(phase, 0.6, 0.64) * (1 - smooth(unwind, 0, 0.55));
  const kick = Math.sin(Math.PI * unwind);
  const radius = (0.68 + 0.015 * index + 0.13 * kick) * wrap;
  const seam = end
    .clone()
    .addScaledVector(axis, -radius)
    .addScaledVector(side, sign * (0.077 * wrap + 0.17 * kick));
  seam.y += sign * 0.17 * wrap;
  const lead = seam.clone().sub(from);
  const split = 0.975 - 0.445 * curl,
    count = Math.round(split * segments);
  const result = [];
  for (let i = 0; i <= segments; i++) {
    if (i <= count) {
      const u = i / count,
        w = Math.sin(Math.PI * u),
        p = from.clone().addScaledVector(lead, u);
      p.addScaledVector(side, w * sign * (0.095 + 0.12 * kick) * feed);
      p.y = Math.max(
        0.025,
        p.y + w * (0.14 * (1 - feed) - 0.18 * (1 - tension) + 0.22 * kick) * feed
      );
      result.push(p);
    } else {
      const u = (i - count) / (segments - count);
      const angle = sign * u * (Math.PI * 2.21 * curl + 0.48 * kick);
      const p = seam
        .clone()
        .addScaledVector(axis, radius * (1 - Math.cos(angle)))
        .addScaledVector(side, radius * Math.sin(angle));
      p.y = Math.max(
        0.025,
        p.y + sign * wrap * (-0.35 * u + 0.095 * Math.sin(angle * 1.63)) + 0.24 * u * kick
      );
      result.push(p);
    }
  }
  return result;
}

function poseRig(strand, phase, path) {
  const { surface, rig, whip, index } = strand;
  const count = rig.controls.length - 1;
  const world = whip ? path : coilPath(path, phase, index, count);
  surface.updateWorldMatrix(true, false);
  const matrix = surface.matrixWorld.clone().invert();
  const local = world.map((p) => p.clone().applyMatrix4(matrix));
  const stroke = phase < 0.48 ? phase / 0.39 : (phase - 0.48) / 0.19;
  rig.drive(local, (u) => {
    const peak = 1 - smooth(Math.abs(u - stroke), 0, 0.34);
    const radius = whip
      ? (0.025 + 0.031 * (1 - u)) * (1 + 0.38 * peak) * (1 - 0.44 * smooth(phase, 0.75, 1))
      : (0.024 - 0.008 * u) *
        (0.62 + 0.54 * smooth(phase, 0, 0.46)) *
        (1 - 0.7 * smooth(phase, 0.66, 1));
    return (path.width ? path.width(u) : radius) * (1 - 0.9 * smooth(u, 0.943, 1));
  });
}

function makeStrand(node, sides, shape, index, name, path) {
  const source = node.geometry,
    base = ringCentres(source.attributes.position, sides);
  const deltas = (source.morphAttributes.position || []).map((attr) => {
    const points = ringCentres(attr, sides);
    if (!source.morphTargetsRelative) points.forEach((p, i) => p.sub(base[i]));
    return points;
  });
  const frames = base.map(() => ({
    origin: new T.Vector3(),
    n: new T.Vector3(),
    b: new T.Vector3(),
  }));
  const geometry = shape.clone();
  geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  const whip = name === 'BloodWhip',
    offsets = sectionProfile(shape, whip);
  if (!whip) geometry.setAttribute('stalkCoord', new T.BufferAttribute(offsets, 3));
  const colors = [0x63040a, 0x460309, 0x710916, 0x540208, 0x670207];
  const skinned = !!path && (whip || name === 'ThornTether');
  const Mesh = skinned ? T.SkinnedMesh : T.Mesh;
  const surface = new Mesh(
    geometry,
    whip
      ? formMaterial(0xea1635, 1, 'whip', path?.width ? 'm64' : null)
      : strandMaterial(colors[index])
  );
  surface.name = 'Tripo_' + name + '_' + (index + 1);
  surface.frustumCulled = false;
  node.parent.add(surface);
  const rig = skinned
    ? new StrandRig(surface, offsets, name + '.' + index, whip ? path.length - 1 : 56)
    : null;
  return { node, base, deltas, frames, surface, index, offsets, whip, rig };
}

function updateFrames(strand, path) {
  const { node, base, deltas, frames } = strand;
  for (let i = 0; i < frames.length; i++) {
    const p = frames[i].origin.copy(base[i]);
    for (let j = 0; j < deltas.length; j++)
      p.addScaledVector(deltas[j][i], node.morphTargetInfluences[j]);
  }
  // Keep the authored curl while pinning the last cross section to the lash tip.
  if (strand.whip && path) {
    strand.surface.updateWorldMatrix(true, false);
    const local = strand.surface.matrixWorld.clone().invert();
    const curve = new T.CatmullRomCurve3(path, false, 'centripetal');
    for (let i = 0; i < frames.length; i++) {
      curve.getPoint(i / (frames.length - 1), frames[i].origin).applyMatrix4(local);
    }
  } else if (strand.whip) {
    const delta = frames
      .at(-1)
      .origin.clone()
      .sub(new T.Vector3(1.85, 0, 0));
    for (let i = 1; i < frames.length; i++)
      frames[i].origin.addScaledVector(delta, -smooth(i / (frames.length - 1), 0, 1));
  }
  const tangent = new T.Vector3();
  for (let i = 0; i < frames.length; i++) {
    const { n, b } = frames[i];
    tangent
      .subVectors(
        frames[Math.min(i + 1, frames.length - 1)].origin,
        frames[Math.max(0, i - 1)].origin
      )
      .normalize();
    if (i) n.copy(frames[i - 1].n);
    else n.set(0, 1, 0);
    if (Math.abs(n.dot(tangent)) > 0.99) n.set(0, 0, 1);
    if (Math.abs(n.dot(tangent)) > 0.99) n.set(1, 0, 0);
    b.crossVectors(tangent, n).normalize();
    n.crossVectors(b, tangent).normalize();
  }
}

function bend(strand, name, phase, path) {
  const { surface, offsets, frames, index } = strand;
  updateFrames(strand, path);
  const whip = name === 'BloodWhip',
    rose = name === 'RoseThornSpiral';
  // Each flower is attached at 68% along its stem. The tip must already
  // have passed that socket before the corresponding bud opens.
  const extension = whip
    ? 1
    : rose
      ? 0.1 +
        0.65 * smooth(phase, index * 0.038, 0.14 + index * 0.038) +
        0.25 * smooth(phase, 0.14 + index * 0.038, 0.39 + index * 0.038)
      : (0.53 + 0.47 * smooth(phase, 0.01, 0.36)) * (1 - 0.43 * smooth(phase, 0.72, 1));
  const positions = surface.geometry.attributes.position;
  const stroke = phase < 0.48 ? phase / 0.39 : (phase - 0.48) / 0.19;
  for (let i = 0; i < positions.count; i++) {
    const u = offsets[3 * i],
      t = u * extension;
    const cursor = t * (frames.length - 1),
      low = Math.min(cursor | 0, frames.length - 2);
    const a = frames[low],
      b = frames[low + 1],
      w = cursor - low;
    let radius;
    if (whip) {
      const peak = 1 - smooth(Math.abs(u - stroke), 0, 0.34);
      radius = (0.025 + 0.031 * (1 - u)) * (1 + 0.38 * peak) * (1 - 0.44 * smooth(phase, 0.75, 1));
    } else if (rose) {
      radius =
        (0.036 - 0.016 * u) *
        (0.37 + 0.63 * smooth(extension, u - 0.16, u + 0.06)) *
        (1 + 0.14 * (1 - smooth(Math.abs(phase - 0.14 - index * 0.13), 0, 0.19)));
    } else {
      radius =
        (0.024 - 0.008 * u) *
        (0.62 + 0.54 * smooth(phase, 0, 0.46)) *
        (1 - 0.7 * smooth(phase, 0.66, 1));
    }
    radius *= 1 - 0.9 * smooth(u, 0.943, 1);
    const y = offsets[3 * i + 1] * radius,
      z = offsets[3 * i + 2] * radius;
    positions.setXYZ(
      i,
      mix(a.origin.x, b.origin.x, w) + mix(a.n.x, b.n.x, w) * y + mix(a.b.x, b.b.x, w) * z,
      mix(a.origin.y, b.origin.y, w) + mix(a.n.y, b.n.y, w) * y + mix(a.b.y, b.b.y, w) * z,
      mix(a.origin.z, b.origin.z, w) + mix(a.n.z, b.n.z, w) * y + mix(a.b.z, b.b.z, w) * z
    );
  }
  positions.needsUpdate = true;
  surface.geometry.computeVertexNormals();
}

// The caller scales the helix to the active envelope and rotates it with the
// drill. Keep the original tip socket at +.14, with no second spin animation.
function makeSpiral(node, shape) {
  const surface = new T.Mesh(shape, strandMaterial(0xe11236, true));
  surface.name = 'Tripo_DrillSpiral';
  surface.scale.set(1.555, 1.912, 1.912);
  surface.position.set(0.14 - 1.555 / 2, 0, 0);
  node.parent.add(surface);
  return { surface, shared: true };
}

export function fitTendril(instance, name, phase = 0, frame, path) {
  const config = forms[name];
  if (!config || !instance) return;
  let state = states.get(instance);
  if (!state) {
    const shape = formGeometry(config.id);
    if (!shape) return;
    const nodes = [];
    instance.root.traverse((node) => {
      if (node.isMesh) nodes.push(node);
    });
    const guides = nodes.filter(
      (node) => node.geometry.attributes.position.count === config.vertices
    );
    if (guides.length !== config.count) return;
    const strands =
      name === 'DrillSpiral'
        ? [makeSpiral(guides[0], shape)]
        : guides.map((node, i) => makeStrand(node, config.sides, shape, i, name, path));
    if (strands[0].rig) instance.tendrilRig = strands.map((strand) => strand.rig);
    state = { strands, originals: nodes.map((node) => [node, node.visible]), phase: NaN };
    nodes.forEach((node) => {
      node.visible = false;
    });
    states.set(instance, state);
  }
  const clockFrame = frame ?? (name === 'DrillSpiral' ? 30 : phase * 36);
  if (!path && state.phase === phase && state.frame === clockFrame) return;
  for (const strand of state.strands) {
    const fx = strand.surface.material.userData.fx;
    fx.clock = (-clockFrame * Math.PI) / 18;
    if (strand.shared) {
      // The mouth opens while charging. At launch it stays at the precise
      // radius of the hit volume. The tip and its longitudinal axis never move.
      const charge = smooth(clockFrame, 9, 30);
      const radius = 1.912 * (0.79 + 0.21 * charge);
      strand.surface.scale.set(1.555, radius, radius);
      fx.flow = 0.1 + 0.17 * charge + 0.23 * (1 - smooth(Math.abs(clockFrame - 30), 0, 4));
    } else {
      fx.flow = 0.15 + 0.22 * (1 - smooth(Math.abs(phase - 0.45 - 0.065 * strand.index), 0, 0.31));
      if (strand.rig && path) poseRig(strand, phase, path);
      else if (!strand.rig && (path || state.phase !== phase)) bend(strand, name, phase, path);
    }
    strand.surface.updateMatrixWorld(true);
  }
  if (instance.tendrilRig && path) {
    const rig = instance.tendrilRig[0];
    instance.joints = [rig.controls[0], rig.controls.at(-1)].map((o) =>
      o.getWorldPosition(new T.Vector3())
    );
    if (name === 'ThornTether') {
      for (const [key, anchor] of [
        ['socketsleeve', path.from],
        ['sockettarget', path.end],
      ]) {
        const node = instance.sockets.get(key);
        if (node) node.position.copy(node.parent.worldToLocal(anchor.clone()));
      }
    }
  } else if (path) {
    const { frames, surface } = state.strands[0];
    instance.joints = [frames[0], frames.at(-1)].map((j) => surface.localToWorld(j.origin.clone()));
  }
  state.phase = phase;
  state.frame = clockFrame;
}

export function disposeTendril(instance) {
  const state = states.get(instance);
  if (!state) return;
  for (const { surface, shared } of state.strands) {
    surface.skeleton?.dispose();
    surface.removeFromParent();
    if (!shared) surface.geometry.dispose();
    surface.material.dispose();
  }
  for (const [node, visible] of state.originals) node.visible = visible;
  delete instance.tendrilRig;
  states.delete(instance);
}
