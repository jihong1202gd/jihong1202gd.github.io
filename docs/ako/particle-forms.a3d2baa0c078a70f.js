import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { formGeometry, formMaterial } from '/docs/ako/tripo-forms.9daf517588d5dcee.js';

const PI = Math.PI,
  TAU = 2 * PI,
  GOLDEN = 2.399963;
const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1);
const garnet = 0x8c0b31,
  red = 0xc50a2e,
  rose = 0xe82046,
  coral = 0xff5960,
  peach = 0xffb592;
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
const swell = (t, start, end) => ease(t / start) * (1 - ease((t - end) / (1 - end)));
const variety = (i) => 0.5 + 0.5 * Math.sin(i * 17.1 + 1.2);
const floorQ = new T.Quaternion().setFromAxisAngle(X, -PI / 2);
// On the Studio mesh the lower quarter is a splash skirt, while the upper
// stem is almost cylindrical. Bend above the root before applying world scale.
function wetMaterial(shape, color) {
  const mat = formMaterial(color, 1, shape);
  mat.fog = false;
  const plume = shape === 'geyser',
    floor = shape === 'crash' || shape === 'beam';
  mat.customProgramCacheKey = () => 'ako-fluid-' + shape + '-2';
  mat.onBeforeCompile = function (s) {
    const fx = this.userData.fx;
    s.uniforms.liquidTime = {
      get value() {
        return fx.clock;
      },
    };
    s.vertexShader =
      'varying vec3 dyePos;uniform float liquidTime;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      dyePos=position;
      ${
        plume
          ? `
      float yJet=clamp(position.y+.5,0.,1.);
      float stem=smoothstep(.135,.36,yJet);
      float wind=sin(yJet*6.2-liquidTime*.52);
      transformed.xz-=vec2(.057,.045)*stem;
      transformed.xz*=1.12+.12*wind-.93*smoothstep(.43,1.,yJet);
      transformed.x+=.52*yJet*yJet-.245*sin(yJet*3.14159)+.045*yJet*wind;
      transformed.z+=yJet*(.24*sin(yJet*5.5+.33*liquidTime)+.08*cos(yJet*9.));
      `
          : ''
      }
      ${
        shape === 'beam'
          ? `
      transformed.z+=sin(11.*position.x+.32*liquidTime)*.19+sin(position.x*19.+.31)*.085;
      transformed.z*=.84+.36*sin(32.*position.x+.22*liquidTime);
      `
          : ''
      }
      ${
        shape === 'cut'
          ? `
      transformed.z+=.46*sin(4.7*position.x+liquidTime*.5);
      `
          : ''
      }
    `
      );
    s.fragmentShader =
      'varying vec3 dyePos;uniform float liquidTime;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 viewWet=normalize(vViewPosition);
      float edgeWet=1.-abs(dot(normal,viewWet));
      vec3 lampWet=normalize(vec3(-.40,.56,.75));
      float spotWet=max(0.,dot(normal,lampWet));
      float specWet=smoothstep(.946,.995,spotWet);
      float stretchWet=dyePos.x*36.+dyePos.z*23.+sin(13.*dyePos.y-liquidTime*1.23);
      float streakWet=.5+.5*sin(stretchWet+2.*sin(6.*dyePos.y+liquidTime*.67));
      float fineWet=.5+.5*sin(3.73*stretchWet+sin(9.*dyePos.z+liquidTime)+dyePos.y*5.);
      float pathWet=smoothstep(.862,.995,streakWet)*smoothstep(.41,.79,fineWet);
      float dyeWet=clamp(diffuseColor.r,0.,1.);
      float waterWet=.14+.42*streakWet+.20*fineWet+.26*edgeWet;
      vec3 darkWet=vec3(.008,.00007,.00065);
      vec3 bodyWet=mix(darkWet,vec3(.255,.0009,.008),dyeWet*waterWet);
      vec3 borderWet=vec3(.58,.003,.012)*pow(edgeWet,4.)*(.18+.82*streakWet);
      vec3 lineWet=vec3(.58,.011,.010)*pathWet+vec3(1.,.58,.47)*pow(pathWet,8.)*.61;
      vec3 pearlWet=vec3(1.,.73,.65)*specWet*(.38+.62*fineWet);
      ${
        plume
          ? `
      float heightWet=dyePos.y+.5;
      float rushWet=.5+.5*sin(38.*heightWet-liquidTime*6.4+stretchWet*.28);
      bodyWet*=.44+.74*rushWet;
      borderWet*=.28+.6*rushWet;
      lineWet*=.25+.80*rushWet;
      diffuseColor.a*=1.-smoothstep(.93,1.,heightWet)*.62;
      `
          : ''
      }
      ${
        floor
          ? `
      float washWet=.5+.5*sin(22.*dyePos.x+11.*dyePos.z+fineWet*2.);
      diffuseColor.a*=.58+.42*washWet;
      bodyWet*=.46+.78*washWet;
      `
          : ''
      }
      ${
        shape === 'petal'
          ? `
      bodyWet+=vec3(.235,.001,.015)*(.5+.5*normal.y);
      lineWet*=.24;
      borderWet*=.48;
      `
          : ''
      }
      ${
        shape === 'drop'
          ? `
      bodyWet+=diffuseColor.rgb*pow(dyeWet,3.)*.095;
      lineWet*=.25;
      `
          : ''
      }
      outgoingLight=bodyWet+borderWet+lineWet+pearlWet;
      ${
        shape === 'drop' || shape === 'whip'
          ? `
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.65+.18,smoothstep(.06,.29,diffuseColor.g));
      `
          : ''
      }

      #ifdef USE_MAP
        vec3 glossTex=texture2D(map,vMapUv).rgb;
        float pinWet=smoothstep(.068,.71,min(glossTex.g,glossTex.b));
        outgoingLight=mix(outgoingLight,vec3(1.30,1.14,1.12),pinWet*.92);
      #endif
      #include <opaque_fragment>
    `
      );
  };
  return mat;
}

// Mesh drops carry the broad shapes. Small ballistic beads share one draw,
// with point diameters projected from metres at the active camera distance.
function sprayCloud(group) {
  const geometry = new T.BufferGeometry(),
    capacity = 832;
  const points = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
    T.DynamicDrawUsage
  );
  const bead = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
    T.DynamicDrawUsage
  );
  geometry.setAttribute('position', points);
  geometry.setAttribute('bead', bead);
  geometry.setDrawRange(0, 0);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { pixelH: { value: 600 } },
    vertexShader: `
      attribute vec3 bead;varying vec2 lightDrop;uniform float pixelH;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(bead.x*pixelH*.5*projectionMatrix[1][1]/max(.1,-mv.z),1.18,12.);
        lightDrop=bead.yz;
      }`,
    fragmentShader: `
      varying vec2 lightDrop;
      void main(){
        vec2 q=gl_PointCoord-vec2(.5);
        float radius=dot(q,q);
        if(radius>.25)discard;
        float glint=1.-smoothstep(.001,.043,dot(q+vec2(.14,.21),q+vec2(.14,.21)));
        vec3 tint=mix(vec3(.021,.0002,.0009),vec3(.38,.0006,.004),lightDrop.y);
        tint+=vec3(.36,.01,.014)*smoothstep(.076,.225,radius);
        tint+=vec3(.99,.81,.77)*glint;
        gl_FragColor=vec4(tint,(1.-smoothstep(.126,.25,radius))*lightDrop.x);
        #include <colorspace_fragment>
      }`,
  });
  const cloud = new T.Points(geometry, material),
    resolution = new T.Vector2();
  cloud.renderOrder = 4;
  cloud.frustumCulled = false;
  cloud.visible = false;
  cloud.onBeforeRender = (renderer) => {
    material.uniforms.pixelH.value = renderer.getDrawingBufferSize(resolution).y;
  };
  group.add(cloud);
  return {
    clear() {
      geometry.setDrawRange(0, 0);
      cloud.visible = false;
    },
    emit(p, dx, dy, dz, size, alpha, ruby) {
      const i = geometry.drawRange.count;
      if (i >= capacity || size < 0.0001 || alpha < 0.02) return;
      if (!i || !points.updateRanges.length) {
        points.clearUpdateRanges();
        bead.clearUpdateRanges();
        points.addUpdateRange(0, (i + 1) * 3);
        bead.addUpdateRange(0, (i + 1) * 3);
        points.needsUpdate = true;
        bead.needsUpdate = true;
        cloud.visible = true;
      } else {
        points.updateRanges[0].count = bead.updateRanges[0].count = (i + 1) * 3;
      }
      points.setXYZ(i, p.x + dx, p.y + dy, p.z + dz);
      bead.setXYZ(i, size, alpha, ruby);
      geometry.setDrawRange(0, i + 1);
    },
    dispose() {
      cloud.removeFromParent();
      material.dispose();
      geometry.dispose();
    },
  };
}

// Mist uses the imported shell. Thin silhouettes and turbulent density keep
// the volumes from reading as a stack of solid spheres against the white floor.
function mistMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { mistTime: { value: 0 }, strength: { value: 0 }, tint: { value: new T.Color() } },
    vertexShader: `
      varying vec3 localPos, eye, normalVS;
      uniform float mistTime;
      void main(){
        localPos=position;
        vec3 q=position;
        q.xz+=vec2(sin(position.y*6.+mistTime),cos(position.y*5.+mistTime))*.13;
        vec4 mv=modelViewMatrix*vec4(q,1.);
        normalVS=normalMatrix*normal;
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 localPos, eye, normalVS;
      uniform vec3 tint;
      uniform float mistTime,strength;
      void main(){
        vec3 p=localPos*8.;
        float a=sin(1.3*p.x+cos(p.y-mistTime)+p.z);
        float b=sin(1.5*p.y-mistTime+cos(1.8*p.z+a));
        float c=sin(3.1*p.x+4.*p.y+sin(p.z*3.+b*3.)-mistTime);
        float curl=.5+.5*sin(3.2*p.y+6.*a+3.*b+1.9*c-1.3*mistTime);
        float d=smoothstep(-.62,.84,a*.48+b*.56+c*.25+curl*.22);
        float view=max(0.,dot(normalize(eye),normalize(normalVS)));
        float wisps=smoothstep(.81,.992,curl)*smoothstep(.27,.81,d);
        float alpha=strength*view*(.055+.66*d+.44*wisps);
        if(alpha<.006)discard;
        gl_FragColor=vec4(tint*(.19+.69*d)+vec3(.64,.026,.026)*wisps,alpha);
        #include <colorspace_fragment>
      }`,
  });
}

export class ParticleForms {
  constructor(group) {
    this.group = group;
    this.spray = sprayCloud(group);
    this.pools = new Map();
    this.ordinals = Object.create(null);
    this.direction = new T.Vector3();
    this.point = new T.Vector3();
    this.rotation = new T.Quaternion();
    this.axis = new T.Vector3();
  }
  begin() {
    this.spray.clear();
    for (const pool of this.pools.values()) {
      for (let i = 0; i < pool.count; i++) pool.items[i].visible = false;
      pool.count = 0;
    }
    for (const key in this.ordinals) this.ordinals[key] = 0;
  }
  dispose() {
    this.spray.dispose();
    for (const pool of this.pools.values())
      for (const node of pool.items) {
        node.removeFromParent();
        node.material.dispose();
      }
    this.pools.clear();
    // Model buffers belong to the shared form library.
  }
  // All dimensions are world lengths. The long axis for streams is +X.
  put(shape, position, rotation, sx, sy, sz, color, alpha, clock) {
    if (alpha < 0.009 || Math.min(sx, sy, sz) < 0.0005) return;
    const mist = shape === 'mist';
    let pool = this.pools.get(shape);
    if (!pool) {
      const geometry = formGeometry(mist ? 'bubble' : shape);
      if (!geometry) return;
      pool = { geometry, count: 0, items: [] };
      this.pools.set(shape, pool);
    }
    let node = pool.items[pool.count++];
    if (!node) {
      const mat = mist
        ? mistMaterial()
        : shape === 'flame' || shape === 'ring'
          ? formMaterial(color, 1, shape)
          : wetMaterial(shape, color);
      mat.depthWrite = false;
      mat.transparent = true;
      node = new T.Mesh(pool.geometry, mat);
      node.name = 'AkoFX/' + shape;
      node.renderOrder = mist ? 1 : 3;
      this.group.add(node);
      pool.items.push(node);
    }
    if (mist) {
      const u = node.material.uniforms;
      u.tint.value.setHex(color);
      u.strength.value = clamp(alpha);
      u.mistTime.value = clock;
    } else {
      if (!node.material.map) node.material.color.setHex(color);
      node.material.userData.fx.clock = clock ?? sx * 2 + sy;
      node.material.userData.fx.flow = shape === 'geyser' ? 0.54 : 0.2;
      node.material.opacity = clamp(alpha);
    }
    node.position.copy(position);
    node.quaternion.copy(rotation);
    node.scale.set(sx, sy, sz);
    node.visible = true;
    return node;
  }
  runoff(impact, form, t, alpha) {
    const fade = alpha * ease(t / 0.16) * (1 - ease((t - 0.57) / 0.43));
    if (fade < 0.008) return;
    const c = Math.cos(form.yaw),
      s = Math.sin(form.yaw),
      base = this.point,
      rot = this.rotation;
    for (let i = 0; i < 9; i++) {
      const spread = variety(17 * i + 3),
        k = (i - 4) * 0.25;
      const depth = (0.21 + 0.57 * spread) * form.depth;
      const width = k * 0.46 * form.width;
      const x = form.caster.x + s * depth + c * width - impact.x;
      const z = form.caster.z + c * depth - s * width - impact.z;
      const u = ease((t - 0.046 * (i % 4)) / 0.48),
        length = Math.hypot(x, z) * u;
      if (length < 0.04) continue;
      base.set(impact.x + x * u * 0.5, 0.035 + 0.002 * i, impact.z + z * u * 0.5);
      rot.setFromAxisAngle(Y, -Math.atan2(z, x));
      const w = (0.048 + 0.12 * spread) * (1 - 0.5 * t);
      this.put('thrown', base, rot, length, 0.024, w, i % 3 ? garnet : red, fade * 0.85, i + t * 3);
      for (let n = 0; n < 8; n++) {
        const v = variety(i * 31 + n),
          k = 0.64 + 0.54 * v;
        this.spray.emit(
          impact,
          k * u * x + 0.13 * Math.sin(n * 4),
          0.028 - impact.y + 0.09 * (1 - u) * v,
          k * u * z + 0.14 * Math.cos(n),
          0.022 + 0.046 * v,
          fade,
          0.48 + 0.5 * v
        );
      }
    }
  }
  paint(name, mesh, p, w, h, phase, opacity, options = {}) {
    const t = clamp(phase),
      a = clamp(opacity);
    if (a < 0.009 || Math.min(w, h) < 0.001) return;
    const i = this.ordinals[name] ?? 0;
    this.ordinals[name] = i + 1;
    const axis = this.axis.copy(options.axis ?? X).normalize();
    if (axis.lengthSq() < 0.01) axis.copy(X);
    const d = this.direction,
      v = this.point,
      q = this.rotation;
    const yaw = options.yaw ?? 0;
    // Preserve the source flipbooks at their authored pivot and alpha.
    // Thin volume behind them gives a profile when seen from the side.
    let fringe = 1;
    switch (name) {
      case 'BloodGeyser': {
        const rise = ease(t / 0.27),
          fall = ease((t - 0.43) / 0.57);
        const height = h * (0.08 + (options.crown ? 0.84 : 0.75) * rise) * (1 - 0.91 * fall);
        const width = w * (0.18 + 0.3 * ease(t / 0.26)) * (1 - 0.54 * fall);
        const angle = yaw + i * GOLDEN + 0.36 * rise;
        const tilt = (options.side || 0) * rise * (0.13 + 0.14 * fall);
        q.setFromAxisAngle(Y, angle);
        v.copy(p);
        v.y += height * 0.5;
        const stem = this.put('geyser', v, q, width, height, width * 0.91, garnet, a, t * 6);
        if (stem) {
          fringe = 0.31 + 0.14 * swell(t, 0.25, 0.48);
          // Tip moves away from the root; the foot stays attached to the tile.
          stem.rotateZ(tilt);
          stem.position.addScaledVector(d.copy(Y).applyQuaternion(stem.quaternion), height * 0.5);
          stem.position.y -= height * 0.5;
        }
        // A thinner fork peels away at a different azimuth, rooted in the same splash.
        const fork = h * (0.63 + 0.08 * variety(i)) * swell(t, 0.31, 0.39);
        q.setFromAxisAngle(Y, angle + 2.72);
        v.copy(p);
        v.y += fork * 0.5;
        this.put('geyser', v, q, width * 0.63, fork, width * 0.67, red, a * 0.92, t * 6 + 1.6);
        for (let j = 0; j < 54; j++) {
          const seed = i * 54 + j,
            amp = variety(seed + 31);
          const u = clamp((t - 0.034 - 0.16 * variety(seed + 49)) / 0.83);
          if (!u || u === 1) continue;
          const azimuth = yaw + i * GOLDEN + j * GOLDEN;
          const size = w * (0.006 + 0.026 * amp ** 3) * swell(u, 0.12, 0.78);
          const radial = w * (0.04 + (0.32 + 0.77 * variety(seed + 16)) * u);
          const x = radial * Math.cos(azimuth),
            z = radial * Math.sin(azimuth);
          const y = h * (0.035 * (1 - u) + (0.12 + 0.83 * variety(seed + 91)) * 4 * u * (1 - u));
          if (j % 8) {
            this.spray.emit(p, x, y, z, size, a, 0.9 * amp);
          } else {
            v.set(x, y, z).add(p);
            q.setFromAxisAngle(Z, 0.49 * Math.cos(azimuth));
            this.put(
              'drop',
              v,
              q,
              size * 1.45,
              size * (2.04 - 1.1 * u),
              size * 1.33,
              garnet,
              a,
              t * 6 + seed
            );
          }
        }
        break;
      }
      case 'BloodStepImpact':
      case 'BloodImpact': {
        const extent = w * (0.16 + 0.76 * ease(t / 0.69));
        const height = h * (0.025 + 0.23 * swell(t, 0.32, 0.38));
        v.copy(p);
        v.y += height * 0.5;
        q.setFromAxisAngle(Y, yaw + 0.17);
        if (this.put('crash', v, q, extent * 0.91, height, extent * 0.91, garnet, 0.95 * a, t * 6))
          fringe = 0.39;
        for (let j = 0; j < 39; j++) {
          const u = clamp((t - 0.095 * variety(j + 6)) / 0.91);
          const dir = GOLDEN * j + yaw;
          const r = w * (0.11 + 0.63 * variety(j + 62)) * ease(u / 0.88);
          const y = h * (0.023 + 0.32 * variety(j + 23) ** 3) * 4 * u * (1 - u);
          this.spray.emit(
            p,
            r * Math.sin(dir),
            y,
            r * Math.cos(dir),
            w * (0.007 + 0.016 * variety(j + 7)),
            a * (1 - ease((u - 0.8) / 0.2)),
            variety(j)
          );
        }
        const r = w * (0.23 + 0.84 * ease(t));
        v.copy(p);
        v.y += 0.008;
        this.put(
          'ring',
          v,
          floorQ,
          r,
          r,
          0.012 * w,
          rose,
          0.42 * a * (1 - ease((t - 0.46) / 0.54))
        );
        break;
      }
      case 'BloodPool': {
        const k = 1 - ease((t - 0.74) / 0.26),
          s = 0.82 + 0.09 * ease(t / 0.6);
        v.copy(p);
        v.y += 0.005;
        q.setFromAxisAngle(Y, yaw);
        if (this.put('crash', v, q, w * s, 0.034 * w * k, h * s, garnet, a * k, t * 8))
          fringe = 0.72;
        break;
      }
      case 'BloodDroplet': {
        q.setFromUnitVectors(X, axis);
        const stretch = 0.7 + 0.26 * Math.cos(TAU * t);
        this.put(
          'drop',
          p,
          q,
          w * stretch,
          h * (0.74 - 0.19 * stretch),
          h * 0.57,
          i % 3 ? red : rose,
          a * 0.21
        );
        break;
      }
      case 'BloodLiquidTrail': {
        const pulse = Math.sin(TAU * t + i * 0.87);
        const length = w * (0.72 + 0.14 * pulse),
          r = h * (0.19 - 0.045 * pulse);
        v.copy(p).addScaledVector(axis, -0.2624 * length);
        q.setFromUnitVectors(X, axis);
        const streak = this.put('thrown', v, q, length, r, r * 0.78, red, 0.2 * a);
        if (streak) streak.rotateX(t * TAU + i * GOLDEN);
        break;
      }
      case 'BloodMuzzleFlash': {
        const power = (0.47 + 0.53 * ease(t / 0.23)) * (1 - ease((t - 0.24) / 0.76));
        q.setFromUnitVectors(X, axis);
        v.copy(p).addScaledVector(axis, 0.1 * w * power);
        this.put(
          'drop',
          v,
          q,
          w * 0.54 * power,
          h * 0.41 * power,
          h * 0.41 * power,
          peach,
          a * 0.18
        );
        for (let j = 0; j < 5; j++) {
          const angle = (TAU * j) / 5 + t * 0.5;
          q.setFromUnitVectors(X, axis);
          d.set(0.4 + 0.34 * variety(j), Math.cos(angle), Math.sin(angle))
            .normalize()
            .applyQuaternion(q);
          const length = w * (0.33 + 0.31 * variety(j)) * power,
            thin = h * 0.048 * power;
          v.copy(p).addScaledVector(d, length * 0.5);
          q.setFromUnitVectors(X, d);
          this.put('whip', v, q, length, thin, thin, j % 2 ? rose : coral, 0.19 * a);
        }
        break;
      }
      case 'BloodSonicRing': {
        // The pitched orb owns its three moving rings. Only drill recoil uses this path.
        if (options.normal) break;
        const factor = 0.24 + 0.82 * ease(t);
        q.setFromUnitVectors(Z, axis);
        if (
          this.put('ring', p, q, w * factor, h * factor, 0.068 * w * (1 - 0.84 * t), rose, a * 0.9)
        )
          fringe = 0.33;
        break;
      }
      case 'BloodFloorLink': {
        const span = h * 0.89 * ease(t);
        d.copy(Y).applyQuaternion(mesh.quaternion);
        v.copy(p).addScaledVector(d, span * 0.5);
        v.y += 0.012;
        q.setFromUnitVectors(X, d);
        const line = this.put(
          'beam',
          v,
          q,
          span,
          0.046,
          w * (0.17 + 0.18 * ease(t)),
          garnet,
          a * 0.93,
          t * 6
        );
        if (line) {
          // Keep the broad side parallel to the floor even when turning around.
          line.quaternion.setFromAxisAngle(Y, Math.atan2(-d.z, d.x));
          fringe = 0.71;
        }
        break;
      }
      case 'CandleFlame': {
        const wave = TAU * t + i * 2.3;
        const length = h * (0.91 + 0.19 * Math.sin(wave) + 0.075 * Math.sin(3 * wave));
        const breadth = w * (0.56 + 0.09 * Math.cos(2 * wave));
        q.setFromAxisAngle(Z, 0.13 * Math.sin(wave));
        v.copy(Y)
          .applyQuaternion(q)
          .multiplyScalar(length * 0.5)
          .add(p);
        if (this.put('flame', v, q, breadth, length, breadth, coral, a)) fringe = 0.35;
        v.lerp(p, 0.41);
        this.put('drop', v, q, breadth * 0.46, length * 0.52, breadth * 0.46, peach, a);
        break;
      }
      case 'BloodGather': {
        for (let j = 0; j < 5; j++) {
          const u = clamp(t * 1.2 - 0.05 * j),
            angle = j * GOLDEN + u * 2.7;
          const r = (1 - ease(u)) * 0.46;
          const size = 0.058 * w * swell(u, 0.23, 0.74);
          d.set(Math.cos(angle), Math.sin(j * 2.13 + 0.72), Math.sin(angle)).normalize();
          v.copy(p).addScaledVector(d, r * w);
          q.setFromUnitVectors(X, d);
          if (this.put('thrown', v, q, size * (2.3 - u), size, size, j % 2 ? garnet : rose, a))
            fringe = 0.54;
        }
        break;
      }
      case 'BloodRupture':
      case 'BloodCrystals': {
        const crack = name === 'BloodCrystals';
        const u = crack ? t : clamp((t - 0.46) / 0.54);
        const reach = 0.048 + 0.44 * (1 - (1 - u) ** 2);
        const power = (0.48 + 0.52 * ease(u / 0.19)) * (1 - ease((u - 0.36) / 0.64));
        const pieces = crack ? 6 : 8;
        for (let j = 0; j < pieces; j++) {
          const angle = (j * TAU) / pieces + 0.32 * variety(j) + yaw;
          const tilt = crack ? 0.45 + 0.98 * variety(j) : Math.sin(j * 3.74) * 0.86;
          d.set(Math.cos(angle), tilt, Math.sin(angle)).normalize();
          const depth = 0.72 + 0.28 * variety(j + 1);
          v.set(w * d.x, h * d.y, w * d.z)
            .multiplyScalar(reach * depth)
            .add(p);
          if (crack) v.y -= h * 0.2 * u * u;
          const length = (crack ? 0.24 : 0.3) * w * power * depth;
          const r = h * (crack ? 0.037 : 0.056) * power;
          q.setFromUnitVectors(X, d);
          if (this.put('whip', v, q, length, r, r, j % 3 ? red : rose, a))
            fringe = crack ? 0.32 : 0.48;
        }
        break;
      }
      case 'BloodBloom':
      case 'BloodPetalBurst':
      case 'BloodFade': {
        const flower = name === 'BloodBloom',
          fade = name === 'BloodFade';
        const u = flower ? clamp(((t - 6 / 11) * 11) / 5) : t;
        const count = flower ? 11 : fade ? 7 : 17;
        const open = 1 - (1 - u) ** 3;
        for (let j = 0; j < count; j++) {
          const vel = variety(j),
            angle = (j * TAU) / count + open * (1.6 + vel) + 0.18 * vel;
          const radius =
            w * (flower ? 0.09 + 0.37 * open : (0.045 + 0.47 * open) * (0.59 + 0.41 * vel));
          const rise = flower
            ? h * (0.32 * vel - 0.16 * open - 0.12)
            : fade
              ? h * (0.46 * u - 0.3 + 0.31 * vel)
              : h *
                ((0.16 + 0.43 * vel) * Math.sin(u * PI * 0.78) -
                  0.26 * u * u +
                  0.056 * u * Math.sin(17 * u + angle));
          v.set(Math.cos(angle) * radius, rise, Math.sin(angle) * radius).add(p);
          const full = flower ? 0.092 + 0.07 * vel : 0.032 + 0.054 * vel;
          const size = full * w * (0.36 + 0.64 * ease(u / 0.32)) * (1 - ease((u - 0.54) / 0.46));
          q.setFromAxisAngle(Y, PI / 2 - angle);
          const petal = this.put(
            'petal',
            v,
            q,
            size * 0.74,
            size,
            size * 0.29,
            j % 3 ? red : rose,
            a,
            j + t * 7
          );
          if (petal) {
            petal.rotateX(flower ? 0.35 + open * 1.22 + vel * 0.25 : j + u * (2.2 + 3 * vel));
            petal.rotateZ(flower ? 0.18 * Math.sin(j) : j + u * TAU);
            fringe = fade ? 0.75 : flower ? 0.53 : 0.22;
          }
        }
        for (let j = 0; j < 34; j++) {
          const edge = variety(j),
            ang = j * GOLDEN + open * (1.44 + edge);
          const r = w * (0.14 + 0.36 * edge) * open;
          const y = h * (0.43 * variety(j + 33) - 0.19) * open;
          this.spray.emit(
            p,
            r * Math.cos(ang),
            y,
            r * Math.sin(ang),
            w * (0.004 + 0.009 * edge),
            a * (1 - ease(u)),
            edge
          );
        }
        break;
      }
      case 'BloodAura': {
        const power = swell(t, 0.22, 0.76);
        for (let j = 0; j < 5; j++) {
          const angle = (j * TAU) / 5 + t * 5.1;
          v.set(
            0.32 * w * Math.cos(angle),
            h * (0.36 * t - 0.36 + j * 0.07),
            0.32 * w * Math.sin(angle)
          ).add(p);
          q.setFromAxisAngle(Y, -angle - PI / 2);
          const strand = this.put(
            'cut',
            v,
            q,
            w * 0.47 * power,
            h * 0.046 * power,
            0.039 * w,
            j ? garnet : rose,
            a * 0.87,
            t * 7 + j
          );
          if (strand) {
            strand.rotateZ(0.28);
            fringe = 0.72;
          }
          this.put(
            'mist',
            v,
            q,
            w * 0.5,
            h * 0.29,
            w * 0.18,
            j % 2 ? red : garnet,
            power * a * 0.52,
            j * 2.2 + t * 5.4
          );
        }
        for (let j = 0; j < 36; j++) {
          const s = variety(j + 8),
            ang = GOLDEN * j + t * 5.1;
          const r = w * (0.26 + 0.14 * s) * power;
          const y = h * (0.39 * t - 0.34 + 0.35 * variety(j + 3));
          this.spray.emit(
            p,
            r * Math.cos(ang),
            y,
            r * Math.sin(ang),
            w * (0.004 + 0.007 * s),
            a * power,
            s
          );
        }
        break;
      }
      case 'BloodFingerSmoke':
      case 'BloodBlinkVeil': {
        const fog = name === 'BloodBlinkVeil';
        const power =
          (fog ? 0.64 + 0.36 * ease(t / 0.25) : swell(t, 0.19, 0.69)) *
          (1 - ease((t - 0.74) / 0.26));
        const count = fog ? 5 : 3;
        for (let j = 0; j < count; j++) {
          const u = fog ? t : clamp(t * 1.26 - 0.13 * j);
          const angle = j * GOLDEN + u * 3.7;
          const size = fog ? 0.49 + 0.2 * variety(j) : 0.26 + 0.23 * u;
          const r = fog ? 0.055 + 0.24 * Math.sin(u * PI * 0.9) : 0.035 + 0.08 * u;
          const y = fog ? -0.27 + j * 0.106 + 0.18 * u : 0.1 + u * 0.63;
          v.set(w * r * Math.cos(angle), h * y, w * r * Math.sin(angle)).add(p);
          q.setFromAxisAngle(Y, -angle);
          if (
            this.put(
              'mist',
              v,
              q,
              w * size,
              h * size * (0.68 + 0.38 * u),
              w * size * 0.82,
              fog ? (j % 2 ? red : garnet) : 0xa65162,
              power * a * (fog ? 0.94 : 0.21),
              j * 2.7 + t * 5.8
            )
          ) {
            fringe = fog ? 0.76 : 1;
          }
        }
        if (fog)
          for (let j = 0; j < 28; j++) {
            const ang = GOLDEN * j + t * 4.8;
            const r = w * (0.16 + 0.24 * variety(j + 5)) * (0.46 + 0.76 * Math.sin(t * PI));
            const y = h * (0.56 * t - 0.51 + 0.49 * variety(j));
            this.spray.emit(
              p,
              r * Math.cos(ang),
              y,
              r * Math.sin(ang),
              w * (0.003 + 0.008 * variety(2 * j)),
              a * power,
              variety(j)
            );
          }
        break;
      }
      case 'SwapEntry': {
        // These streaks descend to the new character's feet.
        for (let j = 0; j < 5; j++) {
          const u = clamp(t * 1.16 - 0.04 * j),
            angle = GOLDEN * j;
          const size = (0.34 + 0.37 * variety(j)) * (1 - ease((u - 0.41) / 0.59));
          const radius = w * (0.19 + 0.12 * variety(j)) * (1 - 0.48 * u);
          v.set(
            radius * Math.cos(angle),
            h * ((1 - u) ** 2 * 0.55 + 0.5 * size),
            radius * Math.sin(angle)
          ).add(p);
          q.setFromAxisAngle(Z, -PI / 2);
          if (
            this.put('whip', v, q, h * size, 0.017 * w, 0.017 * w, j % 2 ? rose : coral, a * 0.92)
          )
            fringe = 0.54;
        }
        break;
      }
    }
    // A pool item may be reused by another frame or by a direct seek.
    if (
      name === 'BloodDroplet' ||
      name === 'BloodLiquidTrail' ||
      name === 'BloodMuzzleFlash' ||
      name === 'BloodFingerSmoke'
    ) {
      mesh.renderOrder = 4;
    }
    mesh.material.opacity = a * fringe;
  }
}
