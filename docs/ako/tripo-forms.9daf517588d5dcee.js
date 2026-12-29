import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { gltf, collection, texture } from '/docs/ako/asset-library.8d64c86a438119c8.js';

// The show file contains the normalized Studio models. Every page, including the
// real-time practice and the two rotations, shares a single immutable mesh set.
const forms = new Map();
const drawn = {};
async function panels() {
  await Promise.all(
    ['jet', 'charge', 'cast'].map(async (id) => {
      drawn[id] = await texture(id, 'panel');
    })
  );
}
export function loadForms() {
  return collection('TripoFlux', () =>
    Promise.all([gltf('TripoFlux'), panels()]).then(([g]) => {
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.userData = { ...o.userData, form: o.name };
        forms.set(o.name, { geometry: o.geometry, texture: o.material.map });
      });
      return forms;
    })
  );
}
export const formGeometry = (name) => forms.get(name)?.geometry;
export const formTexture = (name) => forms.get(name)?.texture;
const shadeProtocol = (shader) => {
  shader.uniforms.clockFX = { value: 0 };
  shader.uniforms.flowFX = { value: 0 };
  shader.vertexShader =
    'varying vec3 akoCrystal,akoLocal; varying float radialFX; uniform float clockFX;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    akoCrystal=position;
    akoLocal=mat3(modelViewMatrix)*position;
    radialFX=0.;
    #ifdef SHAFT
      float track=position.x+.5;
      vec3 shaftDir=normalize(modelViewMatrix[0].xyz);
      vec3 facing=normalize(cross(shaftDir,vec3(0.,0.,1.))+.00001);
      radialFX=dot(facing,normalize(akoLocal-shaftDir*dot(shaftDir,akoLocal)+.00001));
      transformed.yz*=(.31+.88*track)*(.97+.05*sin(33.*track-clockFX*9.));
    #endif
    #if defined(SPHERE_FX) || defined(BOMB_FX)
      vec3 radialDir=normalize(position+vec3(.000001));
      // Continuous in object space so the liquid skin stays joined at the UV seam.
      float swell=sin(5.*radialDir.y-2.25*clockFX+radialDir.x*2.6);
      float curl=sin(dot(radialDir,vec3(7.,-3.,6.))+clockFX*3.+swell);
      float stretch=.027*swell+.014*curl;
      transformed=mix(position,radialDir*.5,.52)*(1.+stretch);
      akoLocal=mat3(modelViewMatrix)*transformed;
    #endif
    #ifdef INFLOW_FX
      float t=clamp(position.x+.5,0.,1.);
      transformed.yz*=.045+.91*smoothstep(.15,.91,t);
      transformed.y+=(1.72+.70*sin(clockFX*1.2))*(1.-t)*(1.-t);
      transformed.z+=.65*(1.-t)*sin(2.7*t+clockFX);
    #endif
    #ifdef PLUME
      float falloff=position.y+.5;
      transformed.x+=.105*falloff*falloff;
      transformed.z+=.05*sin(clockFX*1.2+falloff*6.)*falloff;
    #endif
  `
    );
  shader.fragmentShader =
    `varying vec3 akoCrystal,akoLocal;
    varying float radialFX;
    uniform float clockFX,flowFX,castFX;
    uniform sampler2D boardJet,boardCharge,boardCast;
    mat2 fxSpin(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
    vec3 panel(sampler2D ref,vec2 pixel,vec2 offset){
      return texture2D(ref,vec2(pixel.x,1254.-pixel.y)/1254.+offset/1254.).rgb;
    }
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   vec3 dirFX = normalize(vViewPosition);
   float rimFX = pow(1. - abs(dot(normal,dirFX)),2.);
   float peakFX = max(0.,dot(normal,normalize(vec3(-.34,.64,.68))));
   float liquid = 2.35*akoCrystal.x+akoCrystal.z+akoCrystal.y*.55;
   float waveFX = .5+.5*sin(9.*liquid+sin(14.*akoCrystal.z+clockFX)+2.*clockFX);
   float tintFX = smoothstep(.58,.94,waveFX);
   float coat = smoothstep(.90,.95,peakFX);
   vec3 litRuby = diffuseColor.rgb*(.44+.56*smoothstep(-.36,.60,normal.y-.46*normal.x));
   outgoingLight = mix(litRuby, min(outgoingLight,vec3(1.)),.32);
   outgoingLight += diffuseColor.rgb*(.16*rimFX+flowFX*.89*tintFX);
   outgoingLight += vec3(1.,.18,.126)*rimFX*.29 + vec3(1.,.72,.61)*coat*(.28+.21*waveFX);
   outgoingLight += flowFX*vec3(1.,.325,.215)*pow(waveFX,6.)*.34;
   #ifdef ARC_WAVE
     float sp = atan(akoCrystal.y,akoCrystal.x);
     float ripple=.5+.5*sin(4.*sp+clockFX+sin(2.*sp+clockFX));
     diffuseColor.a*=.22+.78*smoothstep(.15,.86,ripple);
     outgoingLight+=vec3(1.,.61,.51)*pow(ripple,8.)*.7;
   #endif
   #ifdef SHAFT
     float along = akoCrystal.x+.5;
     float radial=abs(radialFX);
     float sidePulse=sin(25.*along-clockFX*6.+radialFX*7.);
     float span=.12+.85*along;
     vec3 ink=panel(boardJet,vec2(716.-640.*along,196.),vec2(0.,(radialFX+sidePulse*.046)*span*77.));
     float hot=1.-smoothstep(.02,.14,radial);
     float streak=pow(max(0.,sidePulse),12.);
     float run=smoothstep(.79,1.,sin(14.*along-clockFX*3.4-2.*radialFX));
     hot+=run*(1.-smoothstep(.09,.56,radial))*.73;
     outgoingLight=.09*outgoingLight+.95*ink*vec3(1.,.54,.53)+vec3(1.,.80,.69)*hot+vec3(.68,.017,.015)*streak;
     diffuseColor.a*=.98-.44*smoothstep(.73,.985,radial);
   #endif
   #ifdef BOMB_FX
     vec3 axis=normalize(akoLocal);
     vec2 surface=fxSpin(.125*clockFX)*axis.xy;
     vec2 flow=vec2(sin(surface.y*7.+clockFX),cos(surface.x*6.-clockFX))*.026;
     vec2 sampleAt=surface+flow*(1.-dot(surface,surface));
     vec3 charge=panel(boardCharge,vec2(638.,385.),sampleAt*350.);
     vec3 inFlight=panel(boardCast,vec2(482.,281.),sampleAt*242.);
     vec3 ink=mix(charge,inFlight,castFX);
     outgoingLight=ink*(.97+.25*waveFX)+diffuseColor.rgb*vec3(.043,.018,.02);
     outgoingLight+=vec3(.75,.009,.018)*pow(rimFX,3.)+vec3(1.,.38,.38)*pow(peakFX,68.)*.46;
   #endif
   #ifdef SPHERE_FX
     vec2 uvLiquid=fxSpin(.2*clockFX)*normalize(akoLocal).xy;
     vec3 ink=panel(boardJet,vec2(1162.,454.),uvLiquid*46.);
     outgoingLight=ink*vec3(1.15,.73,.75)+diffuseColor.rgb*.045+vec3(.54,.005,.01)*rimFX;
     outgoingLight+=vec3(1.,.53,.47)*pow(peakFX,28.)*.82;
   #endif
   #if defined(SPHERE_FX) || defined(BOMB_FX)
     vec3 nfx=normalize(akoLocal+vec3(.00001));
     float film=dot(nfx,normalize(vec3(-.47,.69,.54)))+.024*sin(nfx.x*12.+clockFX*2.3);
     float stripe=smoothstep(.94,.948,film)*(1.-smoothstep(.95,.961,film));
     stripe*=smoothstep(-.78,-.23,nfx.x)*smoothstep(.33,.69,nfx.y);
     outgoingLight+=vec3(1.,.61,.64)*(.64*stripe+.73*smoothstep(.987,1.012,film));
     outgoingLight+=vec3(.61,.046,.043)*smoothstep(.65,.94,rimFX)*waveFX;
   #endif
   #ifdef INK_FX
     float pen=max(0.,dot(normal,dirFX));
     outgoingLight=pow(outgoingLight*vec3(.74,.20,.20),vec3(1.65))+vec3(.062,.0005,.002);
     outgoingLight+=vec3(.80,.04,.03)*pow(1.-pen,4.);
     outgoingLight+=vec3(.86,.48,.46)*pow(peakFX,39.);
   #endif
   #ifdef HEART_FX
     float shell=abs(dot(normal,dirFX));
     diffuseColor.a*=1.-smoothstep(.62,.91,shell);
     if(diffuseColor.a<.08)discard;
   #endif
   #ifdef PLUME
     float y=akoCrystal.y+.5;
     float trail=.5+.5*cos(32.*y-5.7*clockFX+17.*akoCrystal.z);
     outgoingLight+=vec3(.93,.19,.11)*trail*.45;
     diffuseColor.a*=.87-.36*y+.23*trail;
   #endif
   #ifdef HELIX
     float edgeStrip=sin(akoCrystal.x*37.+clockFX*4.+akoCrystal.z*14.);
     diffuseColor.a*=.55+.38*smoothstep(-.51,.84,edgeStrip);
     outgoingLight+=vec3(1.,.32,.19)*pow(max(edgeStrip,0.),7.)*.61;
   #endif
\x20\x20\x20
   #ifdef USE_MAP
      // The liquid top coat must survive the storyboard dye and the toon ramp.
      vec3 pigment=texture2D(map,vMapUv).rgb;
      float pin=smoothstep(.035,.54,min(pigment.g,pigment.b));
      #ifdef BOMB_FX
        pin=max(pin, smoothstep(.48,.95,min(ink.g,ink.b))*smoothstep(.22,.68,peakFX));
      #endif
      #ifdef SHAFT
        pin=max(pin,.99*(1.-smoothstep(.045,.176,radial)));
      #endif
      float coatWidth = .78+.22*smoothstep(.12,.9,waveFX);
      outgoingLight=mix(outgoingLight,vec3(1.72,1.55,1.51),pin*coatWidth);
      diffuseColor.a=mix(diffuseColor.a, min(1.,diffuseColor.a*2.6),pin*.81);
   #endif
   #ifdef LASH_FX
     // 채찍 하이라이트: 텍스처의 흰 줄은 가늘게 늘어나면 전체를 하얗게 덮으므로 쓰지 않는다.
     // 붉게 비치는 몸 위에, 빛 받는 쪽으로 가는 분홍 줄 하나와 드문 반짝임만 둔다.
     vec3 nL=normalize(normal);
     // 채찍이 어느 쪽으로 휘어도 빛 줄이 끊기지 않게, 빛 방향에서 진행 방향 성분을 뺀다
     vec3 pxL=dFdx(-vViewPosition),pyL=dFdy(-vViewPosition);
     vec3 tL=cross(pyL,nL)*dFdx(akoCrystal.x)+cross(nL,pxL)*dFdy(akoCrystal.x);
     tL/=max(length(tL),1e-9);
     vec3 kL=normalize(vec3(-.30,.74,.60)),rL=normalize(vec3(.42,-.62,.66));
     float upL=dot(nL,normalize(kL-tL*dot(kL,tL)*.96));
     float lowL=dot(nL,normalize(rL-tL*dot(rL,tL)*.96));
     float faceL=abs(dot(nL,dirFX));
     float sL=akoCrystal.x*6.2832,aL=atan(akoCrystal.z+.00001,akoCrystal.y+.00001);
     // 길이를 따라 감기며 흐르는 결. 가로 줄무늬가 되지 않게 둘레 방향을 섞는다
     float swirlL=.5+.5*sin(2.*aL+sL*5.+1.2*sin(sL*2.3-clockFX));
     #ifdef BIT_FX
       swirlL=.6;
     #endif
     float gleamL=.5+.5*sin(sL*7.-clockFX*2.+1.7*sin(sL*2.1));
     vec3 bodyL=mix(vec3(.030,.0001,.001),vec3(.30,.0018,.006),smoothstep(-.35,.80,upL));
     bodyL*=.62+.55*swirlL;
     bodyL+=vec3(.46,.006,.012)*pow(1.-faceL,2.2)*(.55+.45*swirlL);
     bodyL+=vec3(.34,.010,.014)*smoothstep(.86,.97,lowL);
     float lineL=smoothstep(.915,.965,upL)*(.35+.65*gleamL);
     float dotL=smoothstep(.965,.988,upL)*smoothstep(.70,.97,gleamL);
     outgoingLight=bodyL+vec3(1.,.27,.23)*lineL*.80+vec3(.9,.66,.60)*dotL;
     diffuseColor.a=1.;
   #endif
   #include <opaque_fragment>
  `
    );
};
export function formMaterial(color, opacity = 1, shape) {
  const mat = new T.MeshStandardMaterial({
    color,
    metalness: 0.04,
    roughness: 0.26,
    transparent: true,
    opacity,
    depthWrite: opacity >= 0.96,
    toneMapped: false,
  });
  mat.userData.fx = { clock: 0, flow: 0.15, cast: 0 };
  mat.onBeforeCompile = function (shader) {
    shadeProtocol(shader);
    const fx = this.userData.fx;
    shader.uniforms.clockFX = {
      get value() {
        return fx.clock;
      },
    };
    shader.uniforms.flowFX = {
      get value() {
        return fx.flow;
      },
    };
    shader.uniforms.castFX = {
      get value() {
        return fx.cast;
      },
    };
    shader.uniforms.boardJet = { value: drawn.jet };
    shader.uniforms.boardCharge = { value: drawn.charge };
    shader.uniforms.boardCast = { value: drawn.cast };
  };
  mat.customProgramCacheKey = () => 'ako-wet-surface-1';
  if (shape) useSurface(mat, shape);
  if (shape === 'beam') mat.defines.SHAFT = 1;
  if (shape === 'ring') mat.defines.ARC_WAVE = 1;
  if (shape === 'spiral') mat.defines.HELIX = 1;
  if (shape === 'geyser') mat.defines.PLUME = 1;
  if (shape === 'bomb') mat.defines.BOMB_FX = 1;
  if (shape === 'idle' || shape === 'pressure' || shape === 'drop') mat.defines.SPHERE_FX = 1;
  if (shape === 'thrown' || shape === 'vine' || shape === 'whip') mat.defines.INK_FX = 1;
  if (shape === 'heart') mat.defines.HEART_FX = 1;
  if (arguments[3] === 'm64') mat.defines.LASH_FX = 1;
  return mat;
}
export function useSurface(mat, shape) {
  const map = forms.get(shape)?.texture;
  if (map) {
    mat.map = map;
    mat.color.setRGB(1.14, 1.08, 1.1);
    mat.needsUpdate = true;
  }
}
export const shaped = {
  BloodOrb: 'drop',
  BloodOrbIdle: 'idle',
  BloodOrbThrown: 'thrown',
  BloodOrbPressure: 'pressure',
  BloodOrbBomb: 'bomb',
  BloodHeart: 'heart',
  BloodBeam: 'beam',
  BloodCrossCut: 'cut',
  BlinkEnclosure: 'bubble',
};
const TAU = Math.PI * 2,
  clamp = (t) => Math.min(1, Math.max(0, t)),
  ease = (f) => {
    const t = clamp(f);
    return t * t * (3 - 2 * t);
  };
// Shape the original core, six threads and liquid sleeve around local +X.
// X is never displaced: the two ends remain on the sockets even as the beam grows.
function jetSurface(node) {
  const mat = node.material;
  const core = node.name.startsWith('Bright_continuous');
  const thread = node.name.startsWith('Longitudinal_jet');
  const part = core ? 'core' : thread ? 'thread' : 'column';
  mat.toneMapped = false;
  mat.fog = false;
  if (core) {
    mat.emissive.setRGB(1, 0.53, 0.47);
    mat.emissiveIntensity = 1.42;
  } else if (thread) {
    mat.emissiveIntensity *= 1.35;
  } else {
    mat.transparent = true;
    mat.depthWrite = false;
    mat.opacity = 0.53;
  }
  mat.customProgramCacheKey = () => 'ako-flow-' + part;
  mat.onBeforeCompile = (shader) => {
    const transform = core
      ? 'transformed.yz*=.43+.14*jetT;'
      : thread
        ? `float twist=-jetT*5.7;
       transformed.yz=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*position.yz;
       transformed.yz*=(.41+1.39*jetT)*(.97+.072*sin(jetT*18.));`
        : 'transformed.yz*=.32+.90*jetT;';
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfloat jetT=clamp(position.x,0.,1.);\n' + transform
    );
    if (!thread && !core) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float gloss=pow(max(0.,dot(normal,normalize(vec3(-.32,.66,.65)))),36.);
        outgoingLight=outgoingLight*vec3(.75,.28,.31)+vec3(.28,.0004,.009)+vec3(1.,.43,.42)*gloss;
        #include <opaque_fragment>
      `
      );
    }
  };
}
// The artist's GLB owns silhouette, UVs, emission and the authored animation.
// The Studio layer only adds moving surface light, filaments and separate droplets.
export function bindSurface(name, source) {
  const film = shapedInstance(name);
  const authored = source.root;
  const updateClip = source.setPhase,
    clear = source.dispose;
  const pass = new T.Group();
  pass.name = 'LiquidPass_' + name;
  source.container.add(pass);
  pass.add(authored, film.container);

  const layers = [],
    trim = [];
  let reach;
  authored.traverse((node) => {
    if (node.name.startsWith('Beam_reach')) reach = node;
    if (!node.isMesh) return;
    const mat = node.material;
    if (mat.map && mat.emissiveMap) {
      layers.push(mat);
      mat.toneMapped = false;
      mat.fog = false;
    } else if (name === 'BloodOrbBomb') {
      trim.push([mat, mat.emissiveIntensity]);
    }
    if (name === 'BloodBeam') jetSurface(node);
  });
  if (name === 'BloodBeam') reach = source.sockets.get('socketend')?.parent ?? reach;
  const speed = TAU / 60;
  const setPhase = (phase, frame = 0, motion = {}) => {
    const age = motion.age ?? frame,
      slot = motion.slot ?? 0;
    const clock = motion.clock ?? frame;
    const cast = ease((frame - 42) / 14);
    updateClip(phase);
    film.setPhase(phase, frame);
    switch (name) {
      case 'BloodOrbIdle': {
        const a = slot * 1.62 + clock * speed * (0.21 + 0.024 * slot);
        authored.rotation.set(0.12 * Math.sin(a), a, 0.19 * Math.cos(a * 0.83));
        film.container.rotation.y = -0.38 * a;
        break;
      }
      case 'BloodOrbPressure':
        // The compressed surface picks up speed during the last 16 frames.
        authored.rotation.x =
          speed *
          (0.61 * age + 0.043 * Math.max(0, Math.min(16, age + 16)) ** 2 + 1.03 * Math.max(0, age));
        break;
      case 'BloodOrbThrown':
      case 'BloodOrb':
        // +X remains on the launch ray. Even at release the tail never swings across it.
        authored.rotation.x = speed * (0.48 * age + 1.28 * Math.max(0, age));
        break;
      case 'BloodBeam': {
        // Length is already keyed by the diagram. Only roll the jet and breathe its radius.
        if (reach) reach.scale.x = 1;
        const roll = age * speed * 1.65;
        authored.rotation.x = roll;
        const reachRatio = source.container.scale.x / Math.max(0.001, source.container.scale.y);
        const opening = 0.23 + 0.77 * ease(reachRatio / 1.12);
        const width = opening * (0.87 + 0.036 * Math.sin(roll * 3));
        authored.scale.set(1, width, width);
        film.container.scale.set(1, opening, opening);
        break;
      }
      case 'BloodOrbBomb': {
        // The source currents turn with the ball. Rising drops stay in world up.
        const turn = frame * 0.038 + Math.max(0, frame - 40) ** 2 * 0.0029;
        authored.rotation.set(0.2 * Math.sin(turn), turn, 0.13 * turn + 0.39 * cast);
        for (const m of layers) m.emissiveIntensity = 0.48 + 0.69 * cast;
        for (const [m, base] of trim) m.emissiveIntensity = base * (0.55 + 0.6 * cast);
        break;
      }
    }
  };
  return {
    ...source,
    root: pass,
    setPhase,
    dispose() {
      film.dispose();
      clear();
    },
  };
}
function shapedInstance(name) {
  const shape = shaped[name];
  const container = new T.Group(),
    root = new T.Group(),
    parts = [];
  container.add(root);
  root.name = 'Tripo_' + name;
  function part(id, color, alpha = 1, map = false) {
    const geo = formGeometry(id);
    if (!geo) throw Error('Missing shape: ' + id);
    const node = new T.Mesh(geo, formMaterial(color, alpha, map ? id : undefined));
    node.name = 'FX_' + id;
    node.renderOrder = alpha === 1 ? 1 : 2;
    root.add(node);
    parts.push(node);
    return node;
  }
  const main = part(shape, 0xa50026, 1, true);
  main.material.fog = false;
  main.material.depthWrite = false;
  main.material.opacity = {
    idle: 0.24,
    pressure: 0.3,
    thrown: 0.17,
    bomb: 0.34,
    beam: 0.45,
    cut: 0.28,
    bubble: 0.1,
    heart: 0.15,
    drop: 0.23,
  }[shape];
  const idle = name === 'BloodOrbIdle',
    bomb = name === 'BloodOrbBomb';
  const beam = name === 'BloodBeam',
    cross = name === 'BloodCrossCut',
    shell = name === 'BlinkEnclosure';
  const extra = beam
    ? part('beam', 0xb10020, 0.24)
    : cross
      ? part('cut', 0xe20b34, 0.96, true)
      : shell
        ? part('ring', 0xf00e42, 0.7)
        : null;
  if (extra) {
    extra.material.depthWrite = false;
    if (cross) extra.material.opacity = 0.28;
  }
  const strands = bomb ? Array.from({ length: 3 }, () => part('ring', 0x960517, 0.8)) : [];
  const motes =
    bomb || idle
      ? Array.from({ length: bomb ? 19 : 4 }, () => {
          if (!bomb) return part('drop', 0x8a0019, 0.93);
          const stream = part('thrown', 0x950009, 0.98, true);
          stream.material.defines.INFLOW_FX = 1;
          return stream;
        })
      : [];
  const along = new T.Vector3(1, 0, 0),
    toward = new T.Vector3();
  if (shell) {
    main.material.depthWrite = false;
    main.material.side = T.DoubleSide;
    main.material.forceSinglePass = true;
  }
  if (cross) {
    main.name = 'Rising_X_stroke';
    extra.name = 'Reverse_X_stroke';
  }
  const setPhase = (p, frame = 0) => {
    const k = main.material.userData.fx;
    const u = clamp(p),
      clock = (frame * TAU) / 36,
      pulse = Math.sin(clock);
    k.clock = clock;
    k.flow = idle ? 0.09 : 0.28;
    if (extra) {
      extra.material.userData.fx.clock = -clock;
      extra.material.userData.fx.flow = 0.43;
    }
    if (beam) {
      // Keep muzzle and tip on the collision line, pulse only the transverse section.
      const shaft = 0.136 + 0.009 * Math.sin(clock * 4);
      main.position.x = extra.position.x = 0.5;
      main.scale.set(1, shaft, shaft);
      extra.scale.set(0.993, shaft * 1.35, shaft * 1.52);
      main.rotation.x = -clock * 0.84;
      extra.rotation.x = clock * 1.27;
      extra.material.opacity = 0.075 + 0.024 * Math.sin(clock * 3);
      k.flow = 0.91;
    } else if (cross) {
      for (const [i, node] of parts.entries()) {
        const open = i
          ? 0.035 + 0.965 * ease((u - 0.345) / 0.296)
          : 0.47 + 0.53 * ease((u - 0.205) / 0.246);
        const side = i ? -1 : 1;
        node.position.set(
          i * 0.016 - 0.74 * (1 - open),
          0.645 - side * 0.65 * (1 - open),
          -0.016 * i
        );
        node.rotation.z = (i ? -1 : 1) * 0.77;
        node.scale.set(open * 2.12, (0.085 + 0.08 * open) * open, 0.071 * open);
        node.material.userData.fx.flow = 0.67;
      }
    } else if (shell) {
      const rise = 0.13 + 0.87 * ease(u / 0.32);
      const squeeze = 1 - ease((u - 0.63) / 0.37);
      const x = rise * (1.19 - 0.47 * ease((u - 0.24) / 0.63)) * squeeze;
      const h = rise * (0.98 - 0.19 * ease((u - 0.47) / 0.39)) * squeeze;
      main.position.y = 0.55 * h;
      main.scale.set(x, h, x);
      main.rotation.y = clock * 0.54;
      main.material.opacity = 0.08 + 0.11 * ease(u / 0.58);
      extra.position.y = h * (0.13 + 0.76 * ease(u / 0.73));
      extra.rotation.set(Math.PI / 2, 0.12 * Math.sin(u * 6), clock);
      extra.scale.set(x, x, 0.09 * x);
      extra.material.opacity = 0.68 * squeeze;
    } else if (name === 'BloodHeart') {
      const beat =
        (0.15 + 0.85 * ease(u / 0.24)) *
        (1 - 0.37 * ease((u - 0.64) / 0.36)) *
        (1 + 0.088 * Math.sin(u * 12));
      main.scale.set(beat, beat * 0.92, beat * 0.48);
      main.rotation.y = 0.23 * Math.sin(u * 6);
      k.flow = 0.51;
    } else if (name === 'BloodOrbThrown') {
      main.scale.set(1.46, 0.94, 0.94);
      main.position.x = -0.18;
      main.rotation.x = -clock * 0.69;
      k.flow = 0.5;
    } else if (name === 'BloodOrbPressure') {
      const surge = 0.03 * Math.sin(u * TAU) + 0.038 * pulse;
      main.scale.set(0.95 + surge, 1.03 - surge, 1.03 - surge);
      main.rotation.x = -clock * 0.76;
      k.flow = 0.32 + u * 0.48;
    } else if (bomb) {
      main.rotation.y = clock * 0.32;
      k.flow = 0.25 + 0.22 * Math.sin(clock * 1.45);
      main.material.color.setRGB(0.86, 0.71, 0.68);
      k.cast = ease((frame - 42) / 14);
      main.scale.setScalar(1.036);
      main.material.opacity = 0.35 + 0.13 * k.cast;
      strands.forEach((s, i) => {
        const phase = i * 2.09 + clock * (i === 1 ? -0.49 : 0.44);
        s.rotation.set(phase, 0.41 + i * 0.8, 0.62 * clock);
        const extension = 1 + 0.125 * k.cast + 0.023 * Math.sin(phase * 3);
        s.scale.set(extension, extension * (0.94 + 0.08 * Math.cos(phase)), 0.012);
        s.material.opacity = (0.035 + 0.26 * k.cast) * (0.72 + 0.22 * Math.cos(phase));
        s.material.userData.fx.clock = phase;
      });
    } else {
      const t = u * TAU;
      main.rotation.y = t;
      main.scale.set(1 - 0.025 * Math.sin(t), 1 + 0.049 * Math.sin(t), 1 - 0.025 * Math.sin(t));
    }
    motes.forEach((bit, i) => {
      if (bomb) {
        // Rise outside the arms, bend into the lower hemisphere, then trail the release.
        const seed = (i * 0.61803398875 + frame / (21 + (i % 6))) % 1;
        const t = seed * (0.58 + 0.42 * seed),
          a = i * 2.39996 - 0.014 * frame - 0.57 * t * t;
        const intake = 1 - k.cast,
          r0 = 0.46 + 0.29 * Math.sin(Math.PI * (0.15 + 0.75 * t)) + 0.08 * Math.cos(11 * i);
        const h0 = -0.96 + 0.79 * t + 0.11 * Math.sin(17 * i),
          h1 = 0.41 * Math.sin(i * 2.1 + 0.39 * clock);
        const r1 = Math.sqrt(0.322 - h1 * h1) + 0.052 * Math.sin(7 * i + clock);
        const r = r0 * intake * (1 - 0.48 * t * t) + r1 * k.cast,
          h = h0 * intake + h1 * k.cast;
        bit.position.set(r * Math.sin(a), h, r * Math.cos(a));
        toward.set(
          -Math.sin(a) * (0.18 + t) - 0.3 * Math.cos(a),
          1,
          0.3 * Math.sin(a) - Math.cos(a) * (0.18 + t)
        );
        bit.quaternion.setFromUnitVectors(along, toward.normalize());
        bit.rotateX(i * 1.83);
        const growth = ease(t / 0.19) * ease((1 - t) / 0.22),
          size = 0.46 + 0.5 * growth + 0.17 * Math.cos(i * 14);
        const width = (0.044 * intake + 0.014 * k.cast) * size;
        bit.scale.set((0.24 * intake + 0.029 * k.cast) * size, width, width);
        bit.material.opacity = 0.99 * (growth * intake + 0.91 * k.cast) * ease(frame / 7);
        bit.material.userData.fx.clock = clock + i;
        return;
      }
      const phase = i * 2.39996 + clock * (0.8 + 0.06 * i);
      const radius = (idle ? 0.67 : 0.535) + 0.033 * Math.sin(i + clock * 2);
      const h = (idle ? 0.28 : 0.38) * Math.sin(i * 2.1 + 0.39 * clock);
      const r = Math.sqrt(Math.max(0.001, radius ** 2 - h * h));
      bit.position.set(r * Math.sin(phase), h, r * Math.cos(phase));
      bit.rotation.y = phase;
      const size = 0.077 * (1 + 0.38 * Math.cos(i + clock * 2));
      bit.scale.set(size * (1.7 + 0.44 * pulse), size, size);
    });
    root.updateMatrixWorld(true);
  };
  setPhase(0.5);
  return {
    container,
    root,
    sockets: new Map(),
    bounds: new T.Box3().setFromObject(root),
    setPhase,
    dispose() {
      container.removeFromParent();
      parts.forEach((o) => o.material.dispose());
    },
  };
}
