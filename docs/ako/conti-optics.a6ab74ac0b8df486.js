import { traitsOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Full-frame textures hold the already display-encoded canvas. Reading and
// writing raw channel values keeps the reference grey and cel tones intact.
const vertexShader = `varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const bright = `
float energy(vec3 c){
  float ruby=smoothstep(.26,.67,c.r-max(c.g,c.b*.79));
  // The hit dummy is a pale salmon. Reject wide flat pink areas.
  float hot=smoothstep(.68,1.,c.r)*(1.-smoothstep(.24,.51,c.g));
  return ruby*hot;
}
`;
const extract = `
varying vec2 coord;
uniform sampler2D src;
uniform vec2 texel;
${bright}
void main(){
  vec2 ofs=texel*.92;
  vec3 a=texture2D(src,coord+ofs).rgb, b=texture2D(src,coord-ofs).rgb;
  vec3 c=texture2D(src,coord+vec2(ofs.x,-ofs.y)).rgb;
  vec3 d=texture2D(src,coord+vec2(-ofs.x,ofs.y)).rgb;
  vec3 e=texture2D(src,coord).rgb;
  float red=max(energy(e),max(max(energy(a),energy(b)),max(energy(c),energy(d))));
  float brightCore=max(max(max(a.g,b.g),max(c.g,d.g)),e.g);
  float white=red*smoothstep(.48,.91,brightCore);
  gl_FragColor=vec4(red,white,.0,1.);
}`;
const soften = `
varying vec2 coord;
uniform sampler2D seed;
uniform vec2 stepUV;
void main(){
 vec2 r=texture2D(seed,coord).rg*.204;
 r+=.30*(texture2D(seed,coord-stepUV*1.31).rg+texture2D(seed,coord+stepUV*1.31).rg);
 r+=.098*(texture2D(seed,coord-stepUV*3.08).rg+texture2D(seed,coord+stepUV*3.08).rg);
 gl_FragColor=vec4(r,0.,1.);
}`;
const resolve = `
varying vec2 coord;
uniform sampler2D src,lightField;
uniform vec2 texel;
uniform vec4 mode;
uniform vec2 pathUV[5];
uniform float flowPower;
uniform vec4 contactUV[7]; // uv, elapsed frames, impulse
uniform int contactCount;

// Very short, localized pressure edge. Measure distance in viewport heights
// so the ripple stays circular on a phone, at page size and in the dialog.
vec2 contactWave(vec2 uv, out vec3 flash, out float shield){
  shield=0.;
  flash=vec3(0.);
  vec2 bend=vec2(0.);
  for(int i=0;i<7;i++){
    if(i>=contactCount)break;
    vec4 c=contactUV[i];
    vec2 d=(uv-c.xy)*vec2(texel.y/texel.x,1.);
    float r=length(d);
    if(r>.18)continue;
    float age=c.z;
    float heavy=smoothstep(.48,.98,c.w);
    float life=clamp(1.-age/(2.7+2.8*c.w),0.,1.);
    float amp=c.w*life*life;
    float core=1.-smoothstep(.004,.029+.055*c.w,r);
    // Preserve the straight edge of the cut. Refract the edge of the
    // travelling front only; the bright core must not ripple in place.
    shield=max(shield,1.-smoothstep(.043,.136,r));
    float flare=core*amp;
    vec2 n=d/max(r,.0005);
    float radius=.021+(.029+.108*heavy)*(1.-exp(-age*.49));
    float width=.006+.003*age;
    float band=1.-smoothstep(0.,width*2.,abs(r-radius));
    float arc=.18+.82*pow(abs(dot(n,vec2(.86,.51))),3.);
    float pulse=band*arc*heavy*life*smoothstep(.0,1.,age);
    bend+=n*(band*2.-1.)*band*heavy*life*min(.004,1.9*texel.y)*smoothstep(.042,.093,r);
    flash+=vec3(1.,.47,.35)*flare*.71+vec3(.70,.072,.081)*core*amp*.32
           +vec3(.64,.26,.20)*pulse*.53;
  }
  return bend*vec2(texel.x/texel.y,1.);
}
// Pick the tangent of the closest chord on the projected curve. Distance
// is evaluated in pixels, so the direction is stable at both canvas sizes.
vec2 opticalAxis(vec2 uv,out float mask){
  vec2 dir=vec2(0.);
  float best=1e8;
  for(int i=0;i<4;i++){
    vec2 a=(uv-pathUV[i])/texel;
    vec2 b=(pathUV[i+1]-pathUV[i])/texel;
    float len2=dot(b,b);
    if(len2<.025)continue;
    vec2 delta=a-b*clamp(dot(a,b)/len2,0.,1.);
    float dist2=dot(delta,delta);
    if(dist2<best){best=dist2;dir=b*inversesqrt(len2);}
  }
  mask=flowPower*(1.-smoothstep(.018,.092,sqrt(best)*texel.y));
  return dir;
}
${bright}
void main(){
 vec2 glow=texture2D(lightField,coord).rg;
 vec3 contactLight;
 float shield;
 vec2 uv=coord+contactWave(coord,contactLight,shield);
 vec2 radial=coord-mode.xy;

 // No history buffer. Repeating a frame or rewinding never reuses another pose.
 float pressure=mode.z*smoothstep(.008,.3,glow.x);
 vec2 wave=sin(vec2(144.,96.)*radial.yx+mode.w*vec2(.34,-.28));
 uv+=texel*wave*pressure*1.45*(1.-shield);
 vec3 base=texture2D(src,uv).rgb;
 if(mode.z>.05&&glow.x>.01){
   float amount=0.;
   vec2 d=opticalAxis(uv,amount);
   if(amount>.01){
     vec2 stepDir=texel*d*min(5.,.008/texel.y);
     // Sample towards the moving tip so the fading image stays behind it.
     vec3 s=texture2D(src,uv+stepDir).rgb;
     vec3 b=texture2D(src,uv+stepDir*2.1).rgb;
     vec3 c=texture2D(src,uv+stepDir*3.45).rgb;
     vec3 streak=.47*s*energy(s)+.26*b*energy(b)+.13*c*energy(c);
     base+=streak*amount*(1.-base)*vec3(.87,.62,.64);
   }
 }
 float l=dot(base,vec3(.25,.64,.11));
 vec3 grade=mix(vec3(l),base,1.045);
 grade=(grade-.36)*1.065+.36;
 grade+=vec3(.006,.003,.014)*(1.-smoothstep(.1,.52,l));
 float core=smoothstep(.052,.28,glow.y);
 vec3 halo=glow.x*vec3(.44,.019,.036)+glow.y*vec3(.88,.28,.18);
 halo+=core*vec3(.24,.15,.11)*(.3+.7*mode.z);
 vec3 color=grade+(halo+min(vec3(.84,.52,.44),contactLight))*(1.-clamp(grade,0.,1.));
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`;

export function createOptics(renderer) {
  const paint = renderer.render.bind(renderer);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2);
  camera.position.z = 1;
  const arcUV = Array.from({ length: 5 }, () => new T.Vector2());
  const spots = Array.from({ length: 7 }, () => new T.Vector4());
  const uniforms = {
    contactUV: { value: spots },
    contactCount: { value: 0 },
    pathUV: { value: arcUV },
    flowPower: { value: 0 },
    src: { value: null },
    seed: { value: null },
    lightField: { value: null },
    texel: { value: new T.Vector2() },
    stepUV: { value: new T.Vector2() },
    mode: { value: new T.Vector4() },
  };
  const pass = (frag) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: frag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: T.NoBlending,
    });
  const high = pass(extract),
    blur = pass(soften),
    final = pass(resolve);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), high);
  quad.frustumCulled = false;
  scene.add(quad);
  const make = () =>
    new T.WebGLRenderTarget(2, 2, {
      depthBuffer: false,
      stencilBuffer: false,
      magFilter: T.LinearFilter,
      minFilter: T.LinearFilter,
      generateMipmaps: false,
    });
  const a = make(),
    b = make(),
    dims = new T.Vector2(),
    point = new T.Vector3();
  function draw(target, mat) {
    renderer.setRenderTarget(target);
    quad.material = mat;
    paint(scene, camera);
  }
  const result = {
    // Submits the three lens programs without drawing or waiting.
    compile() {
      const previous = renderer.getRenderTarget();
      try {
        for (const [target, material] of [
          [a, high],
          [a, blur],
          [null, final],
        ]) {
          renderer.setRenderTarget(target);
          quad.material = material;
          renderer.compile(scene, camera);
        }
      } finally {
        renderer.setRenderTarget(previous);
      }
    },
    apply(camera3d, state, fx) {
      if (renderer.getRenderTarget() !== null) return;
      renderer.getDrawingBufferSize(dims);
      const w = dims.x,
        h = dims.y;
      if (!w || !h) return;
      const ref = uniforms.src;
      if (!ref.value || ref.value.image.width !== w || ref.value.image.height !== h) {
        ref.value?.dispose();
        ref.value = new T.FramebufferTexture(w, h);
        ref.value.minFilter = ref.value.magFilter = T.LinearFilter;
        ref.value.generateMipmaps = false;
        const scale = Math.min(0.4, 510 / w);
        a.setSize(Math.max(2, Math.round(w * scale)), Math.max(2, Math.round(h * scale)));
        b.setSize(a.width, a.height);
        uniforms.texel.value.set(1 / w, 1 / h);
      }
      renderer.copyFramebufferToTexture(ref.value);
      const actor = state?.actor;
      let count = 0;
      for (const h of fx?.view?.contactBeat?.hits ?? []) {
        const center = fx.hitLight.centers.get(h.id);
        if (!center) continue;
        point.copy(center).project(camera3d);
        if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || point.z > 1) continue;
        spots[count++].set(0.5 + 0.5 * point.x, 0.5 + 0.5 * point.y, h.age, h.strength);
        if (count === spots.length) break;
      }
      uniforms.contactCount.value = count;
      if (actor) point.set(actor.x, actor.y + 1.1, actor.z).project(camera3d);
      else point.set(0, 0, 0);
      const arc = fx?.melee?.opticalArc;
      const beam = fx?.modelPools?.get('BloodBeam')?.find((it) => it.container.visible)?.container;
      const form = state?.form;
      let tail,
        head,
        flow = 0;
      if (arc?.length > 1) flow = 1;
      else if (beam) {
        tail = beam.getWorldPosition(new T.Vector3());
        head = beam.localToWorld(new T.Vector3(1, 0, 0));
        flow = 0.64;
      } else if (form?.active && form.axis) {
        const { center, axis } = form;
        head = new T.Vector3(center.x, center.y, center.z);
        tail = head.clone().addScaledVector(new T.Vector3(axis.x, axis.y, axis.z), -form.depth);
        flow = 0.52;
      } else if (form?.active && form.launch) {
        tail = new T.Vector3(form.launch.x, form.launch.y ?? actor.y + 1.2, form.launch.z);
        head = new T.Vector3(form.center.x, form.altitude, form.center.z);
        flow = 0.7;
      }
      if (flow) {
        const sample = new T.Vector3();
        for (let i = 0; i < 5; i++) {
          if (arc?.length > 1) sample.copy(arc[Math.round((i * (arc.length - 1)) / 4)]);
          else sample.copy(tail).lerp(head, i / 4);
          sample.project(camera3d);
          arcUV[i].set(0.5 + 0.5 * sample.x, 0.5 + 0.5 * sample.y);
        }
      }
      uniforms.flowPower.value = flow;
      const power = state?.form?.active
        ? traitsOf(state?.p?.actionId).strongFlow
          ? 1
          : 0.54
        : 0;
      uniforms.mode.value.set(
        0.5 + 0.5 * point.x,
        0.5 + 0.5 * point.y,
        Math.max(power, 0.43 * flow),
        state?.f ?? 0
      );
      const old = renderer.autoClear;
      try {
        renderer.autoClear = false;
        draw(a, high);
        uniforms.seed.value = a.texture;
        uniforms.stepUV.value.set(1.12 / a.width, 0);
        draw(b, blur);
        uniforms.seed.value = b.texture;
        uniforms.stepUV.value.set(0, 1.12 / a.height);
        draw(a, blur);
        uniforms.lightField.value = a.texture;
        draw(null, final);
      } finally {
        renderer.setRenderTarget(null);
        renderer.autoClear = old;
      }
    },
    dispose() {
      uniforms.src.value?.dispose();
      a.dispose();
      b.dispose();
      quad.geometry.dispose();
      high.dispose();
      blur.dispose();
      final.dispose();
    },
  };
  return result;
}
