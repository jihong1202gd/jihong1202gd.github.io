import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// What a stage looks like. A page may pass its own; these numbers are the
// cool grey falloff of the reference drawings.
const grey = {
  id: 'grey',
  tone: 'vec3(36.,37.,45.) + vec3(63.,63.,63.) * soft + vec3(17.,16.,15.) * pool',
  grid: 'ground+=vec3(.112,.112,.117)*grid*horizon;',
  span: 60,
  centre: 10,
  fogFar: 42,
};
// Both the horizon and the floor use this curve, in display sRGB.
const rampFor = (look) => `
vec3 studioGrey(vec2 screen) {
  vec2 r = (screen - vec2(0.,-.065)) * vec2(1.03,.94);
  float soft = exp(-1.54*dot(r,r));
  float pool = exp(-4.2*dot(r*vec2(1.2,.86),r*vec2(1.2,.86)));
  return (${look.tone}) / 255.;
}
`;
const gridFor = (look) => `
varying vec3 studioClip;
varying vec2 studioFloor;
uniform sampler2D wetScene;
uniform vec2 wetPixel;
uniform float wetGain;
uniform vec4 wetLight;
${rampFor(look)}
float tileLine(vec2 p){
  vec2 fp=max(fwidth(p),vec2(.00001));
  vec2 dist=abs(fract(p-.5)-.5)/fp;
  vec2 aa=(1.-smoothstep(vec2(.06),vec2(.88),dist))*(1.-smoothstep(vec2(.06),vec2(.20),fp));
  return max(aa.x,aa.y);
}
`;
export function addContiStage(scene, idle = false, look = grey) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `varying vec2 screen;
    void main(){screen=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `${rampFor(look)}
    varying vec2 screen;
    void main(){gl_FragColor=vec4(studioGrey(screen),1.);}`,
    })
  );
  sky.name = 'Conti backdrop';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  const mat = new T.MeshStandardMaterial({ roughness: 0.72, color: 0xffffff, toneMapped: false });
  const wet = {
    wetScene: { value: null },
    wetPixel: { value: new T.Vector2() },
    wetGain: { value: 0 },
    wetLight: { value: new T.Vector4() },
  };
  scene.userData.contiWet = wet;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wet);
    shader.vertexShader =
      'varying vec3 studioClip;\nvarying vec2 studioFloor;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      studioClip=gl_Position.xyw;
      studioFloor=(modelMatrix*vec4(transformed,1.)).xz;
    `
      );
    shader.fragmentShader =
      gridFor(look) +
      shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
      vec2 xy=studioClip.xy/studioClip.z;
      float depth=length(vViewPosition);
      // At the practice camera's steep angles the actor is already far
      // from the lens. Keep the grid under the actor and fade by grazing angle.
      float highView=smoothstep(5.,11.,cameraPosition.y)*smoothstep(.25,.74,cameraPosition.y/max(.01,depth));
      float horizon=1.-smoothstep(${idle ? '5.35,10.5' : '8.5,22.0'},depth/(1.+1.1*highView));
      float grid=max(.80*tileLine(studioFloor*2.),tileLine(studioFloor*.5));
      vec3 ground=studioGrey(xy);
      vec3 illumination=clamp(sqrt(max(outgoingLight,vec3(.0))/${idle ? '1.28' : '1.43'}),vec3(.49),vec3(1.47));
      ground*=mix(vec3(1.),illumination,horizon*.91);
      ${look.grid}
      // A reflected camera renders the current skinned pose and visible
      // liquids only. Sampling in the floor pass guarantees occlusion.
      if(wetGain>0.&&horizon>.001) {
        vec2 loc=vec2(.5+.5*xy.x,.5-.5*xy.y);
        // A nearby contact stays crisp. Reflections soften with distance
        // and lose contrast when the emitter is high above the floor.
        float heightFade=smoothstep(.55,3.85,wetLight.z)*clamp(wetLight.w,0.,1.);
        float blur=1.+.73*heightFade+.32*smoothstep(6.,17.,depth);
        vec2 dx=wetPixel*vec2(1.07*blur,0.),dy=wetPixel*vec2(0.,2.07*blur);
        vec4 echo=texture2D(wetScene,loc)*.26;
        echo+=.135*(texture2D(wetScene,loc-dx)+texture2D(wetScene,loc+dx));
        echo+=.135*(texture2D(wetScene,loc-dy)+texture2D(wetScene,loc+dy));
        echo+=.10*(texture2D(wetScene,loc-2.12*dy)+texture2D(wetScene,loc+2.12*dy));
        float coverage=clamp(echo.a,0.,1.);
        // The mirror already holds display colour.
        vec3 refTone=clamp(echo.rgb/max(coverage,.075),0.,1.);
        float liquid=smoothstep(.09,.45,refTone.r-max(refTone.g,refTone.b));
        float nearLight=wetLight.w/(1.+.78*dot(studioFloor-wetLight.xy,studioFloor-wetLight.xy));
        float gloss=mix(.255,.31,liquid)+.11*min(1.,nearLight);
        float rough=wetGain*horizon*gloss*(1.-.53*heightFade*liquid);
        ground=mix(ground,refTone*vec3(.84,.78,.81),rough*coverage);
        ground+=vec3(.12,.012,.014)*rough*max(0.,echo.r-echo.g);
      }
      vec2 fromSource=studioFloor-wetLight.xy;
      float distanceSq=dot(fromSource,fromSource);
      float fall=wetLight.w/(1.+.68*distanceSq+.39*wetLight.z*wetLight.z);
      ground+=vec3(.16,.022,.03)*fall*fall*horizon;
      gl_FragColor=vec4(ground,1.);
    `
      );
  };
  mat.customProgramCacheKey = () => (idle ? 'idle-' : 'combat-') + look.id + '-wet-4';
  // Keep the base tile extent intact for the practice arena's extension.
  const span = idle ? 32 : look.span;
  const floor = new T.Mesh(new T.PlaneGeometry(span, span), mat);
  floor.name = 'Conti ground';
  floor.position.set(0, idle ? -0.008 : -0.012, idle ? 0 : look.centre);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.background = new T.Color(0x303139);
  scene.fog = new T.Fog(0x484952, idle ? 5.2 : 18, idle ? 11 : look.fogFar);
  scene.add(sky, floor);
  return { floor, sky };
}
