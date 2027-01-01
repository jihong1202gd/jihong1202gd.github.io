import { actionOf, follows, traitsOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import { bodyFrameFor } from '/docs/ako/body-motion-map.789e54426f593c8e.js';
const isHitStopped = false;
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { meleeWindows, whipReach } from '/docs/ako/impact-tools.5d672da1b1a39146.js';

const V = () => new T.Vector3(),
  clamp = (t) => Math.min(1, Math.max(0, t));
const ramp = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const N = 48;

// A single thin swept surface. Only the trailing, inside edge is broken up.
// Coordinates are anchored to the swing, so the pattern doesn't swim on a seek.
const vertex = `
  varying vec2 st;
  varying float along;
  attribute float travel;
  void main(){
    st=uv;along=travel;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragment = `
  varying vec2 st;
  varying float along;
  uniform sampler2D slash;
  uniform float force,life,accent,seed;
  float hashArc(float x){return fract(sin(x*79.31+seed)*4333.165);}
  float jag(float x){return mix(hashArc(floor(x)),hashArc(floor(x)+1.),fract(x));}
  void main(){
    float u=st.x,y=st.y;
    float edgeAA=clamp(fwidth(y)*.38,.007,.103);
    float start=smoothstep(0.,.32,u);
    float head=1.-smoothstep(.82,1.,u);
    float taper=sqrt(max(.0,start*head));
    float x=along*1.3+seed;
    vec4 ref=texture2D(slash,vec2(fract(x*.16),clamp(.18+.63*y,.01,.99)));
    float jagged=.45*jag(5.2*x)+.35*jag(12.*x)+.2*jag(24.*x);
    float pool=(.36+.31*jagged+.12*ref.a)*taper;
    float outer=smoothstep(-edgeAA,edgeAA,y);
    float drip=outer*(1.-smoothstep(pool-edgeAA,pool+edgeAA,y));
    float ridge=abs(y-.054);
    float line=1.-smoothstep(.022,.079+edgeAA,ridge);
    float glint=(.36+.64*smoothstep(.33,.84,jag(x*2.)))*line;
    float foil=smoothstep(.08,.12,y)*(1.-smoothstep(.14,.20+edgeAA,y));
    float cut=1.-smoothstep(.015,.044+edgeAA,abs(y-pool*.71));
    float slip=smoothstep(.56,.87,jag(x*11.+y*1.8));
    float streak=abs(y-.37*taper-.032*sin(5.*x+1.4));
    float rivulet=1.-smoothstep(.018,.068+edgeAA,streak);
    vec3 body=mix(vec3(.095,.0002,.003),vec3(.38,.001,.013),jagged);
    body=mix(body,ref.rgb*vec3(.61,.04,.18),.17*ref.a);
    body+=vec3(.78,.008,.017)*foil+vec3(.65,.017,.018)*cut*slip;
    body+=vec3(.45,.004,.016)*rivulet*(.2+.8*jagged);
    body=mix(body,vec3(.94,.007,.041),line);
    body+=vec3(.83,.35,.23)*glint*accent;
    float alpha=max(drip*(.73+.21*jagged-.17*slip),line*.99);
    float halo=exp(-14.*abs(y))*.39;
    body=mix(vec3(.97,.013,.061),body,smoothstep(-.06,.035,y));
    alpha=max(alpha,halo)*force*life*taper*(.79+.21*u);
    if(alpha<.008)discard;
\x20\x20\x20\x20
    // Remap the native smooth crest at y=.054 to the bright bevel in blood-slash.
    vec4 lacquer=texture2D(slash,vec2(.08+.84*u, .73-(y-.054)*.80));
    float bevel=smoothstep(.015,.66,min(lacquer.g,lacquer.b))*lacquer.a;
    float hardRim=(1.-smoothstep(.022,.049+edgeAA*.65,abs(y-.054)));
    float wet=hardRim*smoothstep(.04,.38,taper)*(.42+.58*max(bevel,glint));
    body=mix(body,vec3(1.65,1.43,1.40),min(1.,wet));
    gl_FragColor=vec4(body,alpha);
    #include <colorspace_fragment>
  }`;

function makeTrail(parent, texture) {
  const g = new T.BufferGeometry(),
    ids = [];
  for (const [k, n] of [
    ['position', 3],
    ['uv', 2],
    ['travel', 1],
  ]) {
    g.setAttribute(
      k,
      new T.BufferAttribute(new Float32Array((N + 1) * 2 * n), n).setUsage(T.DynamicDrawUsage)
    );
  }
  for (let j = 0; j < N; j++) {
    const i = j * 2;
    ids.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  g.setIndex(ids);
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    forceSinglePass: true,
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      slash: { value: texture },
      force: { value: 1 },
      life: { value: 1 },
      accent: { value: 1 },
      seed: { value: 0 },
    },
  });
  const mesh = new T.Mesh(g, m);
  mesh.name = 'Ako liquid stroke';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  parent.add(mesh);
  return mesh;
}

// During the first swing the rotation maps local 14–20F onto fewer sheet
// ticks. The blade trail must still integrate the same half-frame poses and
// measure its UV travel from the first *swing* pose, not the earlier raise.
function strokeClock(state, start, end) {
  if (legacyFormation || state.p.actionId !== 'melee.1' || !state.motionCycle) return null;
  const offset = state.cycleFrame - state.f;
  const read = (tick) => bodyFrameFor({ ...state, cycleFrame: offset + tick }).frame;
  const contact = read(end);
  const source = (tick) => end + (read(tick) - contact);
  return {
    current: state.f >= end ? state.f : Math.round(source(state.f) * 1e7) / 1e7,
    sheet(frame) {
      if (frame === end) return end;
      const first = source(start);
      const t = start + ((frame - first) * (end - start)) / (end - first);
      if (Math.abs(source(t) - frame) < 1e-6) return t;
      // Retain the same event if a later clip adds retime anchors mid-swing.
      let a = start,
        b = end;
      for (let i = 0; i < 24; i++) {
        const mid = 0.5 * (a + b);
        if (source(mid) < frame) a = mid;
        else b = mid;
      }
      return 0.5 * (a + b);
    },
  };
}

function smoothPath(samples) {
  // Only smooth interior samples. The leading edge stays locked to the tip.
  const path = samples.map((s) => s.point.clone());
  for (let j = 0; j < 2; j++) {
    const raw = path.map((v) => v.clone());
    for (let i = 1; i < raw.length - 1; i++) {
      path[i]
        .copy(raw[i])
        .multiplyScalar(0.38)
        .addScaledVector(raw[i - 1], 0.31)
        .addScaledVector(raw[i + 1], 0.31);
    }
  }
  return new T.CatmullRomCurve3(path, false, 'centripetal');
}

// Solve on the source clock, independent of render order and playback speed.
// A wave travels out from the palm. The outer coils are still accelerating
// when the wrist brakes. A smaller return wave unwinds after the second cut.
const span = (x, a, b) => ramp((x - a) / (b - a));
const linePoint = (curve, u, out = V()) => {
  const s = clamp(u) * (curve.length - 1),
    i = Math.min(curve.length - 2, Math.floor(s));
  return out.copy(curve[i]).lerp(curve[i + 1], s - i);
};
function closestOnLash(path, e) {
  let best = Infinity,
    anchor = V();
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      x = b.x - a.x,
      z = b.z - a.z;
    const t = clamp(((e.x - a.x) * x + (e.z - a.z) * z) / Math.max(0.000001, x * x + z * z));
    const d = (a.x + x * t - e.x) ** 2 + (a.z + z * t - e.z) ** 2;
    if (d < best) {
      best = d;
      anchor.copy(a).lerp(b, t);
    }
  }
  return anchor;
}
function solveLash(state, palm, handAt) {
  const { actor, target, f, p } = state,
    [a, b] = p.attacks[0].ticks;
  const reach = whipReach(f),
    r = p.attacks[0].radius;
  const forward = new T.Vector3(Math.sin(actor.yaw), 0, Math.cos(actor.yaw));
  const side = new T.Vector3(forward.z, 0, -forward.x);
  const pivot = new T.Vector3(actor.x, palm.y, actor.z);
  const toTarget = new T.Vector3(target.x, (target.y ?? 0) + 0.68 * target.h, target.z);
  const first = 1 - span(f, a + 0.4, b - 0.8),
    high = 0.18 - 0.42 * first;
  const air = span(f, 7, a - 2) * (1 - span(f, b + 1, b + 8));
  const path = [palm.clone()];
  for (let i = 1; i <= 40; i++) {
    const u = i / 40,
      belly = Math.sin(Math.PI * u);
    const lag = (1.84 - 0.39 * (1 - first)) * u ** 1.25,
      t = f - lag;
    const previous = handAt(f - lag * 1.8);
    const drag = previous.clone().sub(palm);
    // The cast rounds the corner slightly past each stroke before recoiling.
    const outward = span(t, a - 4.45, a + 1.5),
      back = span(t, b - 3.09, b + 0.64);
    const recovery = span(t, b + 0.7, b + 5.8),
      settle = span(t, b + 5.8, b + 10);
    const yaw =
      1.04 -
      2.13 * outward +
      2.19 * back -
      0.66 * recovery +
      0.25 * settle +
      0.18 * span(t, 7, 12) * (1 - span(t, 12, 17));
    const along = r * (0.83 + 0.17 * air);
    const pt = pivot
      .clone()
      .addScaledVector(forward, along * Math.cos(yaw))
      .addScaledVector(side, along * Math.sin(yaw));
    pt.y =
      palm.y +
      (toTarget.y - palm.y) * air +
      high * (0.8 - Math.abs(Math.sin(yaw))) * air +
      0.16 * Math.sin(0.54 * (t - 9)) * (1 - air);
    pt.lerp(palm, 1 - u * reach);
    const bow = (0.19 * Math.sin(0.57 * t - 0.95) - 0.42 * (1 - air) + 0.09 * air) * reach;
    pt.addScaledVector(drag, (0.32 + 0.49 * belly) * reach)
      .addScaledVector(forward, belly * reach * (0.13 + 0.15 * (1 - air)))
      .addScaledVector(side, belly * reach * (0.14 * Math.cos(0.61 * t) + 0.34 * (1 - air)));
    // Low, scooping first stroke, then a high casting arch from the rising hand.
    const down = span(f, a - 5, a - 1) * (1 - span(f, a + 0.5, a + 3.3));
    const arch = span(f, b - 3.5, b - 0.25) * (1 - span(f, b + 1, b + 5));
    const coil = Math.sin(Math.PI * clamp(u / 0.79)) * (1.2 - 0.53 * u);
    pt.y +=
      belly * bow +
      coil * (0.7 * arch - 0.75 * down) +
      span(u, 0.55, 1) * (0.47 * down - 0.45 * arch);
    pt.y = Math.max(0.06, pt.y);
    path.push(pt);
  }
  // Remove the residual lateral miss at the two keyed crossings, using a
  // smooth bend, never a teleport. No change to the scripted fan/radius.
  const contact = 1 - span(Math.min(Math.abs(f - a), Math.abs(f - b)), 0, 1.85);
  if (contact > 0) {
    const at = closestOnLash(path, target),
      offset = toTarget.clone().sub(at);
    offset.y *= 0.4;
    const station = Math.max(
      0.2,
      Math.min(1, palm.distanceTo(at) / Math.max(0.1, palm.distanceTo(path.at(-1))))
    );
    offset.clampLength(0, 0.85);
    path.forEach((p, i) => p.addScaledVector(offset, contact * span(i / 40, 0, station * 0.9)));
  }
  if (state.meleeTake && state.motionEnd !== 30 && f > 27) {
    const k = span(f, 27, 34),
      n = 1.45 * (1 - span(f, 33, 42));
    path.forEach((q, i) => {
      const u = i / 40,
        w = 0.16 * Math.sin(u * 9 - f * 0.7) * Math.sin(Math.PI * u) * (1 - k * 0.6);
      q.lerp(new T.Vector3(palm.x + w, palm.y + u * n, palm.z + w * 0.6), k);
    });
  }
  return { f, handle: path[0], point: path.at(-1), path, contact: closestOnLash(path, target) };
}

// 칼이 맞고 버티는 동안 한자리에 몰린 점을 솎아, 멈췄다 다시 도는 자리에서도 궤적이 둥글게 이어지게 한다.
function spaced(raw, gap = 0.32) {
  const out = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++)
    if (raw[i].point.distanceTo(out.at(-1).point) >= gap) out.push(raw[i]);
  if (out.length > 2 && raw.at(-1).point.distanceTo(out.at(-1).point) < gap * 0.6) out.pop();
  out.push(raw.at(-1));
  return out;
}
// 흰 날이 도중에 안팎으로 뒤집히지 않게, 어느 쪽이 안쪽(손 쪽)인지 휘두름 전체를 보고 자리마다 한 번만 정한다.
// 남은 궤적이 짧아져도 같은 자리는 늘 같은 쪽을 쓰고, 휘두르는 면이 뒤집혀 보이는 자리에서는 천천히 비틀린다.
function steadySide(pts, arc, view) {
  const M = 96,
    all = pts.full,
    path = smoothPath(all).getPoints(M),
    refs = [],
    raw = [],
    t = V();
  const walk = (line, n, each) => {
    let last = null;
    for (let i = 0; i <= n; i++) {
      t.subVectors(line[Math.min(n, i + 1)], line[Math.max(0, i - 1)]).normalize();
      const b = V().crossVectors(view, t).normalize();
      if (last && b.lengthSq() < 0.5) b.copy(last);
      if (last && b.dot(last) < 0) b.negate();
      last = b;
      each(b, i);
    }
  };
  walk(path, M, (b, i) => {
    refs.push(b);
    raw.push(
      b.dot(
        t
          .copy(all[Math.round((i / M) * (all.length - 1))].handle)
          .sub(path[i])
          .normalize()
      )
    );
  });
  const side = raw.map((_, i) => {
    let s = 0,
      w = 0;
    for (let k = -10; k <= 10; k++) {
      const q = raw[i + k];
      if (q === undefined) continue;
      const g = 11 - Math.abs(k);
      s += q * g;
      w += g;
    }
    return Math.max(-1, Math.min(1, (s / w) * 3.5));
  });
  const f0 = all[0].f,
    f1 = all.at(-1).f,
    at = (i) => {
      const v = (i / N) * (pts.length - 1),
        k = Math.min(pts.length - 2, Math.floor(v));
      return clamp((T.MathUtils.lerp(pts[k].f, pts[k + 1].f, v - k) - f0) / (f1 - f0)) * M;
    };
  const out = [];
  let vote = 0;
  walk(arc, N, (b, i) => {
    out.push(b);
    vote += b.dot(refs[Math.round(at(i))]);
  });
  return out.map((b, i) => {
    const x = at(i),
      k = Math.min(M - 1, Math.floor(x));
    return b.multiplyScalar((vote < 0 ? -1 : 1) * T.MathUtils.lerp(side[k], side[k + 1], x - k));
  });
}

export class MeleeTrails {
  constructor(parent) {
    this.root = new T.Group();
    this.root.name = 'Melee trails';
    parent.add(this.root);
    this.pool = [];
    this.cache = new WeakMap();
    this.lashes = new WeakMap();
  }

  lash(fx, current, frameAt, state = current) {
    if (!state || state.p.actionId !== 'melee.4') return null;
    const { f, mode } = state,
      offset = (state.cycleFrame ?? f) - f;
    const key = [
      state.motionCycle ?? 'local',
      offset,
      state.motionEnd,
      state.actor.x.toFixed(4),
      state.actor.z.toFixed(4),
    ].join(':');
    let paths = this.lashes.get(mode);
    if (!paths) {
      paths = new Map();
      this.lashes.set(mode, paths);
    }
    let take = paths.get(key);
    if (!take) {
      const samples = [];
      if (frameAt && fx.view.akoRig) {
        for (let k = 0; k <= 42; k++) {
          const cut = frameAt(offset + k);
          if (cut?.p.actionId !== 'melee.4' || Math.abs(cut.f - k) > 0.001) break;
          samples.push(cut);
        }
      }
      const hands = fx.view.akoRig?.sampleAuthored(current, samples, (player) =>
        player.hand(0, true)
      );
      if (!hands?.length || hands.some((h) => !h)) {
        const palm = fx.view.akoRig?.grip(0) ?? fx.rigHand(current, 0);
        return solveLash(state, palm, () => palm);
      }
      take = { hands, poses: new Map() };
      if (paths.size >= 8) paths.clear();
      paths.set(key, take);
    }
    const handAt = (x) => linePoint(take.hands, x / (take.hands.length - 1));
    if (!take.poses.has(f)) {
      const grip = state === current ? fx.view.akoRig.grip(0) : handAt(f);
      take.poses.set(f, solveLash(state, grip, handAt));
    }
    return take.poses.get(f);
  }
  begin() {
    this.opticalArc = null;
    this.liveLash = null;
    this.strikeLash = null;
    this.count = 0;
    for (const s of this.pool) s.visible = false;
  }
  sample(fx, state, frameAt, start, end, whip, restore = state, clock = null) {
    const { f, p, mode } = state;
    const offset = (state.cycleFrame ?? f) - f;
    let group = this.cache.get(mode);
    if (!group) {
      group = new Map();
      this.cache.set(mode, group);
    }
    const key = [
      state.meleeTake ? 'm64' : '',
      state.motionCycle ?? 'solo',
      offset,
      p.page,
      state.motionEnd,
      start,
      end,
      Boolean(clock),
    ].join(':');
    if (!state.live && group.has(key)) return group.get(key);
    const cuts = [],
      times = new Map();
    for (let i = start; i <= end; i += whip ? 0.25 : 0.5) {
      const tick = clock ? clock.sheet(i) : i;
      const sample = frameAt(offset + tick);
      if (sample?.p.page !== p.page || Math.abs(sample.f - tick) > 0.0001) break;
      cuts.push(sample);
      if (clock) times.set(sample, i);
    }
    let samples;
    if (whip) {
      samples = cuts.map((s) => this.lash(fx, restore, frameAt, s)).filter(Boolean);
    } else {
      const tip = fx.assets.get('BloodSword')?.scene.getObjectByName('BloodSword_TIP');
      if (!tip || !fx.view.akoRig) return [];
      const local = tip.getWorldPosition(V());
      const lookup = (rig, s) => {
        const pose = rig.sword(s);
        if (!pose?.visible) return null;
        const point = local
          .clone()
          .multiplyScalar(pose.scale)
          .applyQuaternion(pose.quaternion)
          .add(pose.position);
        return { point, handle: pose.position.clone() };
      };
      const rig = fx.view.akoRig;
      if (restore.live && restore.meleeTake) {
        // Each combat snapshot is immutable and belongs to one execution.
        // Keep only its own requested blade samples. Later targets never reuse
        // the position guessed for a not-yet-observed frame.
        const byState = (this.liveEdges ??= new WeakMap()),
          missing = [];
        const edges = cuts.map((s) => {
          const id = s.live ?? s;
          let frames = byState.get(id);
          if (!frames) byState.set(id, (frames = new Map()));
          const key = s.meleeTake.clip + ':' + s.f;
          let edge = frames.get(key);
          if (!edge) {
            frames.set(key, (edge = {}));
            if (id === restore.live && s.f === restore.f)
              edge.data = lookup({ sword: (q) => rig.swordPose(q) }, s);
            else missing.push([edge, s]);
          }
          return edge;
        });
        if (missing.length) {
          const a = rig.sampleAuthored(
            restore,
            missing.map((pair) => pair[1]),
            lookup
          );
          missing.forEach(([edge], i) => (edge.data = a[i]));
        }
        samples = edges
          .map((edge, i) => edge.data && { ...edge.data, f: times.get(cuts[i]) ?? cuts[i].f })
          .filter(Boolean);
      } else {
        samples = rig
          .sampleAuthored(restore, cuts, (r, s) => {
            const p = lookup(r, s);
            return p && { ...p, f: times.get(s) ?? s.f };
          })
          .filter(Boolean);
      }
    }
    if (!state.live && samples.length > 1) group.set(key, samples);
    return samples;
  }
  ribbon(fx, pts, width, life, advance, page, id) {
    const seed = page * 3 + id,
      whip = actionOf(page) === 'melee.4';
    const slot = this.count++;
    const stroke = (this.pool[slot] ??= makeTrail(this.root, fx.assets.get('BloodSlash')));
    const { position, uv, travel } = stroke.geometry.attributes;
    const uniforms = stroke.material.uniforms;
    let curve =
      actionOf(page) === 'melee.3' && fx.view.meleeActive
        ? new T.CatmullRomCurve3(
            pts.map((s) => s.point.clone()),
            false,
            'centripetal'
          )
        : smoothPath(pts);
    const center = pts[pts.length >> 1].handle;
    const view = fx.view.camera.getWorldDirection(V());
    // The lift briefly rolls over the grip near the apex. Fit the liquid edge
    // to the rising arc, leaving the sampled start and the live tip untouched.
    if (actionOf(page) === 'melee.3' && !fx.view.meleeActive) {
      const a = pts[0].point,
        b = pts.at(-1).point;
      const chord = b.clone().sub(a),
        middle = a.clone().lerp(b, 0.5);
      const normal = V().crossVectors(view, chord).normalize();
      if (normal.dot(fx.cameraRight) < 0) normal.negate();
      const reach = Math.min(0.98, 0.35 * chord.length());
      middle.lerp(curve.getPoint(0.5), 0.25).addScaledVector(normal, reach);
      curve = new T.QuadraticBezierCurve3(a, middle, b);
    }
    const arc = curve.getPoints(N);
    this.opticalArc = arc;
    const inside = arc[0]
      .clone()
      .lerp(arc[N], 0.5)
      .sub(arc[N / 2]);
    const across = V().crossVectors(view, V().subVectors(arc[N], arc[0])).normalize();
    if (across.dot(inside) < 0) across.negate();
    const steady = !whip && pts.full && true ? steadySide(pts, arc, view) : null;
    let span = 0;
    const tangent = V(),
      radial = V(),
      billboard = V(),
      last = V(),
      point = V();
    const total = curve.getLength();
    const speeds = pts.map((s, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(i + 1, pts.length - 1)];
      return a.point.distanceTo(b.point) / Math.max(0.02, b.f - a.f);
    });
    const flow = clamp(total / Math.max(0.18, pts.at(-1).f - pts[0].f) / (whip ? 1.16 : 0.49));
    const k =
      width *
      Math.min(1, 0.32 + (0.68 * total) / 1.82) *
      (whip ? 0.16 + 0.84 * ramp(total / 1.28) : 1);
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      if (i > 0) span += arc[i].distanceTo(arc[i - 1]);
      tangent.subVectors(arc[Math.min(N, i + 1)], arc[Math.max(0, i - 1)]).normalize();
      const h = pts[Math.min(pts.length - 1, Math.round(u * (pts.length - 1)))].handle;
      radial.copy(center).lerp(h, 0.23).sub(arc[i]);
      radial.addScaledVector(tangent, -radial.dot(tangent)).normalize();
      billboard.crossVectors(view, tangent).normalize();
      if (billboard.dot(i ? last : across) < 0) billboard.negate();
      if (steady) {
        billboard.copy(steady[i]);
        const n = billboard.lengthSq(),
          d = radial.dot(billboard);
        if (d < 0 && n > 1e-6) radial.addScaledVector(billboard, -d / n);
      } else if (radial.dot(billboard) < 0) radial.negate();
      radial.lerp(billboard, whip ? 0.64 : 0.59).normalize();
      if (i) radial.lerp(last, 0.65).normalize();
      last.copy(radial);
      const vpos = u * (speeds.length - 1),
        si = Math.min(speeds.length - 2, Math.floor(vpos));
      const velocity = T.MathUtils.lerp(speeds[si], speeds[si + 1], vpos - si);
      const w =
        k *
        (0.58 + 0.51 * ramp(velocity / (whip ? 1.5 : 0.61))) *
        (0.065 + 0.935 * Math.pow(Math.sin(u * Math.PI), 0.52));
      for (let j = 0; j < 2; j++) {
        const v = j ? 1 : -0.24,
          ix = i * 2 + j;
        point.copy(arc[i]).addScaledVector(radial, w * v);
        position.setXYZ(ix, point.x, Math.max(0.024, point.y), point.z);
        uv.setXY(ix, u, v);
        travel.setX(ix, advance + span);
      }
    }
    for (const a of [position, uv, travel]) a.needsUpdate = true;
    uniforms.seed.value = seed;
    uniforms.force.value = (whip ? 0.94 : 1) * (0.53 + 0.47 * flow);
    uniforms.life.value = life;
    uniforms.accent.value = (whip ? 0.75 : 0.86) * (0.38 + 0.8 * flow);
    stroke.visible = true;
    stroke.topArc = arc;
    stroke.userData = {
      seed,
      life,
      span,
      flow,
      begin: pts[0].f,
      end: pts.at(-1).sheetFrame ?? pts.at(-1).f,
      tip: arc[N].toArray(),
    };
    fx.used.add('BloodSlash');
    // Fine droplets leave the inner edge. The outside remains continuous.
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i],
        t = clamp((pts.at(-1).f - a.f) / 5 + 0.29 * (1 - life));
      const n = seed + 17 * a.f,
        fan = 0.12 + 0.17 * Math.cos(n);
      const v = V()
        .subVectors(a.point, pts[i - 1].point)
        .normalize()
        .multiplyScalar(0.23 * t);
      const d = a.point.clone().lerp(a.handle, 0.075 + 0.095 * Math.abs(Math.sin(n)));
      fx.particles.spray.emit(
        d,
        v.x + fan * t,
        v.y + 0.18 * t - 0.46 * t * t,
        v.z + Math.sin(4 * n) * 0.23 * t,
        0.013 + 0.027 * Math.abs(Math.cos(n * 4)),
        life * (1 - 0.53 * t),
        0.84
      );
    }
  }
  splash(fx, state, frameAt, frame, strength) {
    const age = state.f - frame;
    if (age < 0 || age >= 8) return;
    const samples = this.sample(fx, state, frameAt, frame - 1, frame, false);
    const base = samples.at(-1)?.point.clone().setY(0.032);
    if (!base) return;
    // Stem and crown use the contact from the strike, never the returning hand.
    const u = (age + 0.75) / 8,
      scatter = 1 - (1 - u) ** 2;
    const fade = 1 - ramp((u - 0.43) / 0.57);
    const rot = new T.Quaternion(),
      X = new T.Vector3(1, 0, 0);
    for (let i = 0; i < 39; i++) {
      const a = i * 2.39996 + frame * 0.19;
      const rad = (0.31 + 0.62 * Math.abs(Math.cos(i * 9))) * strength * scatter;
      const y =
        4 * u * (1 - u) * (0.065 + 0.55 * Math.pow(0.5 + 0.5 * Math.cos(5 * i), 2)) * strength;
      const offset = new T.Vector3(rad * Math.sin(a), y, rad * Math.cos(a));
      if (i % 5 === 0 && age < 5) {
        const size = offset.length(),
          s = 0.035 * strength * fade;
        rot.setFromUnitVectors(X, offset.clone().normalize());
        fx.particles.put(
          'thrown',
          offset.clone().multiplyScalar(0.63).add(base),
          rot,
          size * 1.06,
          s,
          s,
          i % 2 ? 0xd80e37 : 0x7d0015,
          fade * 0.85,
          i + u
        );
      }
      fx.particles.spray.emit(
        base,
        offset.x,
        y,
        offset.z,
        (0.014 + 0.031 * Math.abs(Math.sin(i * 6.7))) * strength,
        fade,
        0.76
      );
    }
  }
  paint(fx, state, frameAt, prop) {
    const { p, f } = state,
      whip = p.actionId === 'melee.4';
    if (!frameAt || !prop || !fx.assets.has('BloodSlash')) return;
    const tip = whip ? null : prop.sockets.get('bloodswordtip')?.getWorldPosition(V());
    if (p.actionId === 'melee.1') this.splash(fx, state, frameAt, p.attacks[0].frame, 1.36);
    if (p.actionId === 'melee.5')
      p.attacks[0].ticks.forEach((time, i) =>
        this.splash(fx, state, frameAt, time, i === 2 ? 1.18 : 0.81)
      );
    if (p.actionId === 'melee.5' && f > 28 && f < 31) {
      // A fine return stroke along the actual backtrack between two chops.
      // Its release is deliberately weaker than either of the downward beats.
      const raw = this.sample(fx, state, frameAt, 28, 30, false);
      const active = raw.filter((s) => s.f <= f);
      if (active.length > 1) this.ribbon(fx, active, 0.135, 0.52 * (1 - ramp(f - 30)), 0, 25, 3);
    }
    if (p.actionId === 'melee.3' && tip && f >= 10 && f < 20) {
      const strength = ramp((f - 9) / 2) * (1 - ramp((f - 17) / 3));
      const scrape = this.sample(fx, state, frameAt, 10, 17, false);
      for (const s of scrape) {
        const age = f - s.f;
        if (age < 0 || age >= 5) continue;
        const base = s.point.clone().setY(0.034);
        for (let j = 0; j < 4; j++) {
          const t = (age + 0.1) / 5,
            angle = j * 2.4 + s.f;
          fx.particles.spray.emit(
            base,
            Math.cos(angle) * t * 0.31,
            0.011 + 0.59 * t * (1 - t),
            Math.sin(angle) * t * 0.21,
            0.034 + 0.016 * Math.sin(j),
            strength * (1 - t),
            0.92
          );
        }
      }
    }
    // The counter uses the rising cut's silhouette but samples its own clip.
    const style = p.actionId === 'counter' ? 23 : p.page;
    const [first, second] = p.attacks[0].ticks ?? [];
    const windows =
      p.actionId === 'counter'
        ? meleeWindows(23, {
            frame:
              state.practice?.followHitAt ??
              state.mode.events.find((e) => e.additional && e.kind === 'hit')?.frame ??
              51,
          })
        : state.meleeTake && whip
          ? [
              [first - 3, first + 2, 2, 0.15, 1.9],
              [second - 2.25, second + 2, 1.8, 0.11, 1.7],
            ]
          : state.meleeTake && style === 22
            ? [[p.attacks[0].frame - 4, p.attacks[0].cancel - 1, 4.5, 0.5, 8.5]]
            : state.meleeTake && style === 23
              ? [
                  isHitStopped
                    ? [p.attacks[0].frame - 4, p.attacks[0].frame + 6.5, 9, 0.36, 10.5]
                    : [p.attacks[0].frame - 4, p.attacks[0].frame + 3, 11, 0.36, 7],
                ]
              : state.meleeTake && isHitStopped && style === 21
                ? [[p.attacks[0].frame - 6, p.attacks[0].frame + 4, 4.5, 0.46, 10.4]]
                : whip
                  ? [
                      [first - 4, first + 2.5, 2.9, 0.28, 3.2],
                      [second - 2.75, second + 2, 3.2, 0.31, 3],
                    ]
                  : meleeWindows(style, p.attacks[0]);
    for (const [id, [start, end, decay, width, hold]] of windows.entries()) {
      if (f <= start || f >= end + decay) continue;
      const fade = clamp((f - end) / decay);
      const clock = strokeClock(state, start, end);
      const now = clock?.current ?? f;
      if (now <= start) continue;
      const front = Math.min(now, end);
      const tail = Math.max(start, front - hold);
      let from = tail + (front - tail) * ramp(fade) * 0.93;
      const full = this.sample(fx, state, frameAt, start, end, whip, state, clock);
      if (full.length < 2) continue;
      const raw =
        state.meleeTake && (style === 21 || style === 22 || style === 23) ? spaced(full) : full;
      if (!clock && style === 21 && state.motionCycle) {
        // Map the swing start (source frame 14) onto the compressed cycle clock.
        from = Math.max(from, raw[0].f, end - ((end - start) * 9) / 19);
        if (front <= from) continue;
      }
      const pts = raw.filter((r) => r.f > from && r.f <= front);
      const i = raw.findLastIndex((r) => r.f <= from);
      if (i < 0 || !raw[i + 1]) continue;
      const a = raw[i],
        b = raw[i + 1];
      const t = clamp((from - a.f) / (b.f - a.f));
      const first = {
        point: a.point.clone().lerp(b.point, t),
        handle: a.handle.clone().lerp(b.handle, t),
        f: from,
      };
      pts.unshift(first);
      if (f <= end) {
        const point = whip ? this.liveLash?.point : tip;
        if (point) {
          if (
            pts.at(-1).f === now ||
            (raw !== full && pts.length > 2 && pts.at(-1).point.distanceTo(point) < 0.2)
          )
            pts.pop();
          pts.push({
            f: now,
            sheetFrame: f,
            point,
            handle: whip ? this.liveLash.handle : prop.container.position.clone(),
          });
        }
      }
      if (pts.length < 2) continue;
      if (state.meleeTake) pts.full = full;
      let travelled = a.point.distanceTo(first.point);
      for (let j = 0; j < i; j++) travelled += raw[j].point.distanceTo(raw[j + 1].point);
      this.ribbon(fx, pts, width, 1 - ramp(fade), travelled, style, id);
      if (whip && this.liveLash && f <= end) {
        // A short, translucent afterimage on the line itself, not a second
        // independent slash. Its root disappears into the moving hand.
        for (const dt of [0.38, 0.82]) {
          const past = this.lash(
            fx,
            state,
            frameAt,
            frameAt((state.cycleFrame ?? f) - f + Math.max(start, front - dt))
          );
          if (!past) continue;
          for (let k = 9; k < 40; k += 2) {
            const pt = past.path[k],
              drift = k / 40;
            fx.particles.spray.emit(
              pt,
              0,
              0,
              0,
              0.012 + 0.015 * drift,
              (0.46 - 0.31 * dt) * (1 - ramp(fade)) * drift,
              0.8
            );
          }
        }
      }
    }
  }
  release(fx, state, frameAt) {
    // The previous trail stays in world space across a cancel. The new clip
    // must never steer it, nor may it affect the next attack's hit test.
    const { p, f, cycleFrame } = state;
    if (!frameAt || cycleFrame == null || f >= 4 || !traitsOf(p.actionId).inheritsTrail) return;
    const last = cycleFrame - f - 1;
    if (last < 0) return;
    const prev = frameAt(last);
    if (!prev || !follows(p.actionId, prev.p.actionId) || !fx.assets.has('BloodSlash')) return;
    const lash = prev.p.actionId === 'melee.4';
    const key = prev.p.attacks[0];
    const [start, end, decay, width, hold] = prev.meleeTake
      ? lash
        ? [key.ticks[1] - 2.25, key.ticks[1] + 2, 1.8, 0.11, 1.7]
        : [key.frame - 4, key.cancel - 1, 4.5, 0.5, 8.5]
      : lash
        ? [key.ticks[1] - 2.75, key.ticks[1] + 2, 3.2, 0.31, 3]
        : meleeWindows(22, key)[0];
    const age = f + 1 + prev.f - end;
    if (age < 0 || age >= decay) return;
    const alpha = 1 - ramp(age / decay);
    const pts = this.sample(fx, prev, frameAt, start, end, lash, state);
    if (pts.length < 2) return;
    const from = end - hold * (0.07 + 0.93 * alpha);
    const tail = pts.filter((p) => p.f >= from);
    if (tail.length < 2) return;
    if (prev.meleeTake) tail.full = pts;
    const travel = pts
      .slice(1, 1 + pts.length - tail.length)
      .reduce((s, p, i) => s + p.point.distanceTo(pts[i].point), 0);
    this.ribbon(fx, tail, width, alpha, travel, prev.p.page, lash ? 1 : 0);
  }
  dispose() {
    for (const s of this.pool) {
      s.geometry.dispose();
      s.material.dispose();
    }
    this.root.removeFromParent();
  }
}
