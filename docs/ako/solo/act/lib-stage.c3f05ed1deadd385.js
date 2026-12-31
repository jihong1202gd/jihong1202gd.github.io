import { noise, lamp, trayBlood } from '/docs/ako/skilltakes/lib-stage.62e98c97a9541805.js';
export { noise, lamp, trayBlood };
// 공명해방 컷신의 무대: 몸과 촛대가 받는 조명, 뒤 배경, 피가 고이는 젖은 바닥(거울처럼 비침), 빛 번짐과 화면 효과
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  C = () => new T.Color(0, 0, 0);
// 몸·촛대가 함께 읽는 빛. 세계 좌표
const block = `{vec3 Ns=normalize(normal),Es=normalize(vViewPosition),Ps=-vViewPosition,lit=outgoingLight,base=diffuseColor.rgb;
 vec3 o=lit*sAmb;
 vec3 tf=(viewMatrix*vec4(sFire,1.)).xyz-Ps;float df=length(tf);float wf=dot(Ns,tf/max(df,.001));
 o+=(lit*.75+base*.35)*sFireC*(.12+.88*smoothstep(-.10,.40,wf))/(1.75+2.2*df*df);
 vec3 tu=(viewMatrix*vec4(sUpP,1.)).xyz-Ps;float wu=dot(Ns,normalize(tu));
 o+=(lit*.55+vec3(.10,.01,.012))*sUpC*smoothstep(-.25,.75,wu);
 float fr=1.-clamp(dot(Ns,Es),0.,1.);vec3 rd=normalize((viewMatrix*vec4(sRimD,0.)).xyz);
 o+=sRimC*pow(fr,2.4)*smoothstep(-.25,.55,dot(Ns,rd))*(.55+.8*dot(lit,vec3(.3,.5,.2)));
 outgoingLight=o;`;
export function lightUp(root, extra = '') {
  const seen = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m || seen.has(m) || !m.isMeshStandardMaterial) continue;
      seen.add(m);
      const old = m.onBeforeCompile,
        key = m.customProgramCacheKey?.() ?? '';
      m.onBeforeCompile = function (s, r) {
        old.call(this, s, r);
        Object.assign(s.uniforms, lamp, extra ? { sHeat: heat } : {});
        s.fragmentShader =
          'uniform vec3 sAmb,sFire,sFireC,sRimD,sRimC,sUpC,sUpP;' +
          (extra ? 'uniform float sHeat;' : '') +
          '\n' +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            block + extra + '}\n#include <opaque_fragment>'
          );
      };
      m.customProgramCacheKey = () => key + '|stage-2' + (extra ? 'h' : '');
      m.toneMapped = false;
      m.needsUpdate = true;
    }
  });
}
export const heat = { value: 0 }; // 촛대가 피에서 막 맺힐 때의 붉은 달아오름
// 은빛 촛대: 원본 무늬는 그대로 두고 빛을 더 받게
export const silver =
  '{float bl=max(base.r-max(base.g,base.b),0.);outgoingLight+=(1.-smoothstep(.03,.12,bl))*(base*.9+vec3(.055,.048,.048))*(sAmb*1.1+sRimC*.35*pow(fr,1.5))*(.4+.9*smoothstep(-.2,.9,Ns.y+.3*Ns.x));}';
// 쟁반에 고인 피
export const heatGlow =
  'outgoingLight=mix(outgoingLight,vec3(1.5,.05,.06)*(.35+.9*pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.5)),sHeat);';

const skyF = `uniform vec3 top,low,glow,dir;uniform float size,t;${noise}vec3 skyAt(vec3 q){float g=acos(clamp(dot(q,normalize(dir)),-1.,1.));return mix(low,top,smoothstep(-.25,.65,q.y))+glow*exp(-g*g/(size*size))*(.8+.4*fbm(q.xy*5.+vec2(t*.01,-t*.012)));}`;
export function makeStage(scene, renderer) {
  // 배경: 위아래 색과, 인물 뒤에서 번지는 빛
  const sky = {
    top: { value: C() },
    low: { value: C() },
    glow: { value: C() },
    dir: { value: V3(0, 0, -1) },
    size: { value: 0.5 },
    t: { value: 0 },
  };
  const back = new T.Mesh(
    new T.SphereGeometry(40, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: sky,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;${skyF}void main(){vec3 c=skyAt(normalize(d));c+=(h1(gl_FragCoord.xy)-.5)*.006;gl_FragColor=vec4(max(c,0.),1.);}`,
    })
  );
  back.renderOrder = -10;
  back.frustumCulled = false;
  scene.add(back);
  // 바닥
  const mirror = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType }),
    fu = {
      ...sky,
      map: { value: mirror.texture },
      M: { value: new T.Matrix4() },
      base: { value: C() },
      pool: { value: 0 },
      poolC: { value: V3() },
      wet: { value: 0.2 },
      fire: lamp.sFire,
      fireC: lamp.sFireC,
      upC: lamp.sUpC,
      upP: lamp.sUpP,
      ring: { value: new T.Vector4() },
      lamps: { value: [V3(), V3(), V3()] },
      lampK: { value: 0 },
      grid: { value: 0 },
      shade: { value: new T.Vector4() },
      eye: { value: V3() },
    };
  const floor = new T.Mesh(
    new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: fu,
      vertexShader:
        'uniform mat4 M;varying vec4 s;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;s=M*p;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec4 s;varying vec3 w;uniform sampler2D map;uniform vec3 base,poolC,fire,fireC,upC,upP,eye;uniform float pool,wet,lampK,grid;uniform vec4 shade;uniform vec3 lamps[3];uniform vec4 ring;${skyF}
    float blood(vec2 q){float r=length(q-poolC.xz);float n=fbm(q*1.7+3.)*.62+fbm(q*5.3)*.38;float hole=fbm(q*2.6+21.);return smoothstep(0.,.045,pool*.52-.36*r-(1.-n)*.85+.10)*smoothstep(.27+.05*r,.33+.05*r,hole+.25*smoothstep(.7,.0,r));}
    void main(){vec2 q=w.xz;float d=length(eye-w),m=pool>.01?blood(q):0.;
      vec2 e=vec2(.012,0.);vec2 g=vec2(fbm((q+e)*7.)-fbm(q*7.),fbm((q+e.yx)*7.)-fbm(q*7.))*.35*m;
      float rr=length(q-ring.xy),wave=ring.w*exp(-pow((rr-ring.z)*5.,2.))*sin((rr-ring.z)*26.)+ring.w*.35*exp(-pow((rr-ring.z*.55)*6.,2.))*sin((rr-ring.z*.55)*30.);vec2 rd=(q-ring.xy)/max(rr,.01);
      vec2 off=(g*.9+rd*wave*.05)/(1.+d*.12);
      vec3 V=normalize(eye-w);float fr=.10+.90*pow(1.-clamp(V.y,0.,1.),3.);
      vec3 ref=texture2D(map,s.xy/s.w+off).rgb;float soft=.004+.010*(1.-m);ref=ref*.4+.15*(texture2D(map,s.xy/s.w+off+vec2(0.,soft)).rgb+texture2D(map,s.xy/s.w+off-vec2(0.,soft)).rgb+texture2D(map,s.xy/s.w+off+vec2(soft,0.)).rgb+texture2D(map,s.xy/s.w+off-vec2(soft,0.)).rgb);
      vec2 gq=abs(fract(q/.62)-.5);float line=smoothstep(.488,.498,max(gq.x,gq.y))*exp(-d*.16);
      vec3 c=base*(.75+.5*fbm(q*3.))*(1.-.45*line)+grid*line;c*=1.-shade.z*exp(-dot(q-shade.xy,q-shade.xy)*shade.w);
      vec3 bl=vec3(.070,.0008,.002)*(.4+1.1*fbm(q*4.+9.));c=mix(c,bl*(.45+base*5.),m);
      vec3 tf=fire-w;float a=1./(1.+2.2*dot(tf,tf));c+=(mix(vec3(.10),vec3(.20,.008,.010),m))*fireC*a*1.2;
      vec3 tu=upP-w;c+=mix(vec3(.05,.01,.01),vec3(.17,.004,.006),m)*upC/(1.+.5*dot(tu,tu));
      c+=ref*mix(wet*fr,.14+.50*fr,m)*mix(vec3(1.),vec3(1.1,.62,.62),m);for(int i=0;i<3;i++){vec2 a2=lamps[i].xz-eye.xz,h=normalize(a2);vec2 z=q-eye.xz;float al=dot(z,h),la=z.x*h.y-z.y*h.x,mid=length(a2)*.90;float rip=fbm(vec2(la*26.+float(i)*5.,al*13.)+t*.012);la+=(rip-.5)*.13+(fbm(vec2(al*4.1+float(i)*3.,la*2.))-.5)*.20;float st=exp(-la*la*700.)*exp(-pow((al-mid)*1.25,2.))*smoothstep(.34,.66,rip)*.9;c+=vec3(1.35,.17,.07)*st*lampK*(.04+1.0*m);}
      c+=vec3(1.,.10,.09)*max(0.,wave)*.55*ring.w*(.35+m);
      c=mix(c,skyAt(-V),1.-exp(-pow(max(0.,d-2.2)*.16,1.7)));gl_FragColor=vec4(c,1.);}`,
    })
  );
  scene.add(floor);
  const vc = new T.PerspectiveCamera();
  function reflect(cam) {
    const p = cam.position,
      q = cam.getWorldDirection(V3());
    vc.copy(cam);
    vc.position.set(p.x, -p.y, p.z);
    const u = V3(0, 1, 0).applyQuaternion(cam.quaternion);
    vc.up.set(u.x, -u.y, u.z);
    vc.lookAt(p.x + q.x, -(p.y + q.y), p.z + q.z);
    vc.projectionMatrix.copy(cam.projectionMatrix);
    vc.updateMatrixWorld();
    fu.M.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(vc.projectionMatrix)
      .multiply(vc.matrixWorldInverse);
    floor.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, vc);
    renderer.setRenderTarget(null);
    floor.visible = true;
  }
  // 화면 효과
  const opt = { type: T.HalfFloatType, depthBuffer: false },
    main = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, samples: 4 }),
    b = [0, 1, 2, 3, 4, 5].map(() => new T.WebGLRenderTarget(8, 8, opt)),
    oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    os = new T.Scene();
  quad.frustumCulled = false;
  os.add(quad);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    mat = (uniforms, f) =>
      new T.ShaderMaterial({
        uniforms,
        vertexShader: vs,
        fragmentShader: 'varying vec2 u;' + f,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
  const bright = mat(
    { a: { value: null }, px: { value: new T.Vector2() }, cut: { value: 0.9 } },
    'uniform sampler2D a;uniform vec2 px;uniform float cut;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.)*px;c+=min(texture2D(a,u+o).rgb,vec3(6.));}c*=.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(cut,cut+.5,m),1.);}'
  );
  const blur = mat(
    { a: { value: null }, d: { value: new T.Vector2() } },
    'uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.1964;c+=(texture2D(a,u+d*1.41).rgb+texture2D(a,u-d*1.41).rgb)*.2969;c+=(texture2D(a,u+d*3.29).rgb+texture2D(a,u-d*3.29).rgb)*.0945;c+=(texture2D(a,u+d*5.18).rgb+texture2D(a,u-d*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}'
  );
  const post = {
    a: { value: null },
    b1: { value: null },
    b2: { value: null },
    b3: { value: null },
    bloom: { value: 0.6 },
    vig: { value: 0.4 },
    zoom: { value: 0 },
    at: { value: new T.Vector2(0.5, 0.5) },
    split: { value: 0 },
    flash: { value: C() },
    gain: { value: C().set(1, 1, 1) },
    t: { value: 0 },
  };
  const last = mat(
    post,
    `uniform sampler2D a,b1,b2,b3;uniform float bloom,vig,zoom,split,t;uniform vec2 at;uniform vec3 flash,gain;${noise}
    vec3 grab(vec2 p){vec2 q=p-at;return vec3(texture2D(a,at+q*(1.+split)).r,texture2D(a,p).g,texture2D(a,at+q*(1.-split)).b);}
    vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
    void main(){vec3 c=vec3(0.);if(zoom>.0005||zoom<-.0005){float j=h1(gl_FragCoord.xy+t);for(int i=0;i<12;i++){float k=(float(i)+j)/12.;c+=grab(at+(u-at)*(1.-zoom*k));}c/=12.;}else c=grab(u);
      c+=bloom*(texture2D(b1,u).rgb*.50+texture2D(b2,u).rgb*.42+texture2D(b3,u).rgb*.26);c=c*gain+flash;c=max(vec3(0.),mix(vec3(dot(c,vec3(.25,.65,.10))),c,1.06)-.0022);
      float r=length((u-.5)*vec2(1.25,1.));c*=1.-vig*smoothstep(.28,.95,r);
      float m=max(c.r,max(c.g,c.b));c*=m>.8?(.8+(1.-exp(-(m-.8)*1.6))*.2)/m:1.;c+=max(0.,m-1.4)*.05;
      gl_FragColor=vec4(srgb(c)+(h1(gl_FragCoord.xy+t*1.7)-.5)*.016,1.);}`
  );
  let W = 0,
    H = 0;
  const pass = (m, to) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(os, oc);
  };
  return {
    sky,
    fu,
    post,
    back,
    floor,
    size(w, h) {
      if (w === W && h === H) return;
      W = w;
      H = h;
      main.setSize(w, h);
      mirror.setSize(w >> 1, h >> 1);
      b.forEach((r, i) => {
        const s = [4, 8, 16][i >> 1];
        r.setSize(Math.max(4, (w / s) | 0), Math.max(4, (h / s) | 0));
      });
    },
    // over: 앞서 그린 화면 위에 이만큼만 겹쳐 그린다(몸이 옅어질 때)
    render(cam, over = 1) {
      back.position.copy(cam.position);
      fu.eye.value.copy(cam.position);
      reflect(cam);
      renderer.setRenderTarget(main);
      renderer.clear();
      renderer.render(scene, cam);
      let src = main;
      for (let i = 0; i < 3; i++) {
        const [p, q] = [b[i * 2], b[i * 2 + 1]];
        bright.uniforms.a.value = src.texture;
        bright.uniforms.px.value.set(1 / src.width, 1 / src.height);
        bright.uniforms.cut.value = i ? -0.6 : 0.86;
        pass(bright, p);
        blur.uniforms.a.value = p.texture;
        blur.uniforms.d.value.set(1 / p.width, 0);
        pass(blur, q);
        blur.uniforms.a.value = q.texture;
        blur.uniforms.d.value.set(0, 1 / p.height);
        pass(blur, p);
        src = p;
      }
      post.a.value = main.texture;
      post.b1.value = b[0].texture;
      post.b2.value = b[2].texture;
      post.b3.value = b[4].texture;
      if (over < 1) {
        last.transparent = true;
        last.blending = T.CustomBlending;
        last.blendSrc = last.blendSrcAlpha = T.ConstantAlphaFactor;
        last.blendDst = last.blendDstAlpha = T.OneMinusConstantAlphaFactor;
        last.blendAlpha = over;
        const c = renderer.autoClear;
        renderer.autoClear = false;
        pass(last, null);
        renderer.autoClear = c;
        last.transparent = false;
        last.blending = T.NormalBlending;
      } else pass(last, null);
    },
  };
}
