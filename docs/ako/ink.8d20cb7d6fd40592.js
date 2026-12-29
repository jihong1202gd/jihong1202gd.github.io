import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Keep the authored base maps, alpha, extra joint weights and depth pass intact.
// One fragment pass: banded key, cool shadows, hair sheen, a warm silhouette.
const cel = `
  vec3 Nako=normalize(normal);
  vec3 Vako=normalize(vViewPosition);
  vec3 albedoAko=diffuseColor.rgb;
  float valueAko=max(max(albedoAko.r,albedoAko.g),albedoAko.b);
  float paleAko=smoothstep(.21,.56,valueAko)*(1.-smoothstep(.25,.60,albedoAko.r-albedoAko.b));
  float redAko=smoothstep(.046,.25,albedoAko.r-max(albedoAko.g,albedoAko.b));
  float warmth=albedoAko.r-albedoAko.g;
  float skinAko=smoothstep(.105,.41,albedoAko.g)*smoothstep(.025,.124,warmth)
    *(1.-smoothstep(.29,.52,warmth));
  float dAko=dot(Nako,normalize(vec3(-.42,.72,.58)));
  float aaAko=clamp(fwidth(dAko)*.55,.018,.123);
  float lightAko=smoothstep(.025-aaAko,.025+aaAko,dAko);
  float topAko=smoothstep(.58-aaAko,.58+aaAko,dAko);
  float rimAko=1.-abs(dot(Nako,Vako));
  // The head shares one painted texture. Reject warm skin and black trim
  // before assigning lacquer highlights to the pale locks.
  float hairAko=akoHead*smoothstep(.16,.48,albedoAko.b)*smoothstep(.28,.67,valueAko)
    *(1.-smoothstep(.14,.34,albedoAko.r-albedoAko.b));
  float faceAko=akoHead*skinAko*(1.-hairAko);
  float porcelainSkin=skinAko*(1.-hairAko);
  float satin=(1.-akoHead)*smoothstep(.04,.21,albedoAko.r-albedoAko.g)
    *(1.-smoothstep(.065,.19,albedoAko.g));
  float lace=(1.-smoothstep(.028,.11,valueAko))*(1.-satin);
  float linen=(1.-akoHead)*paleAko*(1.-skinAko)*(1.-satin);
  vec3 shadeAko=mix(vec3(.37,.345,.51),vec3(.48,.17,.31),satin);
  shadeAko=mix(shadeAko,vec3(.49,.45,.62),hairAko);
  shadeAko=mix(shadeAko,vec3(.93,.605,.59),porcelainSkin);
  vec3 toneAko=mix(shadeAko,vec3(.95,.90,.98),lightAko)+vec3(.21,.16,.15)*topAko;
  // Give the silver hair and red silk independent value ramps. Keeping
  // the diffuse below white leaves room for a clean strip of specular.
  toneAko=mix(toneAko,mix(vec3(.54,.475,.61),vec3(.86,.802,.86),lightAko)
     +topAko*vec3(.056,.055,.05),hairAko);
  toneAko=mix(toneAko,mix(vec3(.42,.14,.235),vec3(1.02,.87,.975),lightAko)
     +topAko*vec3(.24,.11,.09),satin);
  vec3 pigmentAko=mix(vec3(dot(albedoAko,vec3(.24,.64,.12))),albedoAko,1.085);
  pigmentAko=max(pigmentAko,vec3(.004));
  pigmentAko=mix(pigmentAko,vec3(1.,.947,.93)*dot(albedoAko,vec3(.32,.38,.30)),.81*hairAko);
  pigmentAko*=mix(vec3(1.),vec3(1.32,.74,.88),satin);
  vec3 paintedAko=pigmentAko*toneAko;
  paintedAko+=vec3(.015,.013,.022)*(1.-smoothstep(.005,.15,valueAko))*(.36+.64*lightAko);
  float shineAko=dot(Nako,normalize(vec3(-.25,.52,.82)));
  // Lock the anisotropic hair band to the comb direction. The fine breaks
  // follow the painted strands rather than scrolling with the camera.
  float strand=dot(albedoAko,vec3(.28,.56,.16));
  float ridge=Nako.y+.18*Nako.x-.23*(strand-.45);
  float aaBand=clamp(fwidth(ridge)*.48,.019,.14);
  float bandAko=1.-smoothstep(.048,.094+aaBand,abs(ridge-.32));
  float fineBand=1.-smoothstep(.008,.038+aaBand*.48,abs(ridge-.505));
  float breakUp=mix(.35,1.,smoothstep(.19,.69,strand));
  paintedAko+=vec3(.39,.37,.34)*(bandAko+.41*fineBand)*hairAko*
      smoothstep(.08,.72,Nako.z)*breakUp;
  float fold=dot(Nako,normalize(vec3(-.48,.24,.85)));
  float satinSpec=smoothstep(.81,.85,shineAko)*.36+smoothstep(.941,.977,shineAko)*.64;
  paintedAko+=vec3(.31,.055,.069)*satinSpec*satin;
  paintedAko+=vec3(.081,.014,.025)*satin*smoothstep(.90,.98,fold);
  paintedAko+=vec3(.035,.029,.054)*smoothstep(.91,.992,shineAko)*lace;
  paintedAko+=vec3(.049,.048,.060)*linen*topAko;
  paintedAko+=vec3(.083,.036,.027)*porcelainSkin*lightAko;
  float edgeAko=smoothstep(.45,.87,rimAko);
  float rimKey=smoothstep(.09,.78,Nako.y+.69*Nako.x);
  paintedAko+=vec3(.35,.23,.205)*edgeAko*rimKey*(.42+.58*lightAko)*(1.-.57*hairAko-.47*linen-.65*faceAko);
  float inkAko=smoothstep(.64+.15*hairAko,.935,rimAko)*(1.-.86*faceAko);
  paintedAko=mix(paintedAko,vec3(.018,.005,.018),inkAko*(.81-.56*rimKey));
  vec3 sourceAko=max(vec3(.0),outgoingLight);
  outgoingLight=mix(paintedAko,sourceAko,.072+.068*akoHead);
  float silverLuma=dot(outgoingLight,vec3(.26,.62,.12));
  outgoingLight=mix(outgoingLight,vec3(1.02,.988,1.04)*silverLuma,.72*hairAko);
  float porcelain=akoHead*smoothstep(.29,.65,albedoAko.g);
  outgoingLight=mix(outgoingLight,outgoingLight.bgr*vec3(1.03,1.,.95),.27*porcelain);
  vec3 toEmber=(viewMatrix*vec4(akoEmber.xyz,1.)).xyz+vViewPosition;
  float distanceAko=length(toEmber);
  float wetEdge=(.14+.86*max(0.,dot(Nako,toEmber/max(.001,distanceAko))))*(.48+.52*edgeAko);
  float flash=akoEmber.w*wetEdge/(1.+.82*distanceAko*distanceAko);
  outgoingLight+=vec3(1.,.024,.043)*flash*(.62+.38*valueAko)*(1.-.63*hairAko-.34*linen);
`;

const lighting = new WeakMap();
export function applyInk(model) {
  const ember = new T.Vector4(0, 0, 0, 0);
  lighting.set(model, ember);
  const seen = new Set();
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const head = o.name.toLowerCase().includes('head');
    for (const m of [].concat(o.material)) {
      if (!m.isMeshStandardMaterial || seen.has(m)) continue;
      seen.add(m);
      const old = m.onBeforeCompile,
        oldKey = m.customProgramCacheKey();
      const headMask = head || m.name.includes('a06e3be8') ? 1 : 0;
      m.onBeforeCompile = function (shader, renderer) {
        old.call(this, shader, renderer);
        shader.uniforms.akoHead = { value: headMask };
        shader.uniforms.akoEmber = { value: ember };
        shader.fragmentShader =
          'uniform float akoHead; uniform vec4 akoEmber;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            cel + '\n#include <opaque_fragment>'
          );
      };
      m.customProgramCacheKey = () => oldKey + '|ako-conti-cel-3-' + headMask;
      m.toneMapped = false;
      m.needsUpdate = true;
    }
  });
  return () => lighting.delete(model);
}
export function lightSource(model, point, energy) {
  const e = lighting.get(model);
  if (e) e.set(point.x, point.y, point.z, energy);
}
