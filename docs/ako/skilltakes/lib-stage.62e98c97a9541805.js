// 공명해방 컷신의 무대: 몸과 촛대가 받는 조명, 뒤 배경, 피가 고이는 젖은 바닥(거울처럼 비침), 빛 번짐과 화면 효과
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
export const noise = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n1(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;k*=.5;}return a;}`;
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  C = () => new T.Color(0, 0, 0);
// 몸·촛대가 함께 읽는 빛. 세계 좌표
export const lamp = {
  sAmb: { value: C().set(1, 1, 1) },
  sFire: { value: V3() },
  sFireC: { value: C() },
  sRimD: { value: V3(0, 1, -1) },
  sRimC: { value: C() },
  sUpC: { value: C() },
  sUpP: { value: V3() },
};
export function trayBlood() {
  const m = new T.Mesh(
    new T.CircleGeometry(0.236, 56).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: { ...lamp, full: { value: 0 } },
      vertexShader:
        'varying vec3 w;varying vec2 q;void main(){q=position.xz;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;varying vec2 q;uniform vec3 sAmb,sFire,sFireC,sRimD,sRimC;uniform float full;${noise}void main(){float r=length(q)/.236;if(r>full)discard;vec3 E=normalize(cameraPosition-w),N=normalize(vec3((fbm(q*26.)-.5)*.35,1.,(fbm(q*26.+9.)-.5)*.35)),L=normalize(sFire-w);float s=pow(max(dot(reflect(-L,N),E),0.),22.);float fl=fbm(q*14.+3.);vec3 c=vec3(.17,.0016,.004)*(.45+1.1*fl)*(sAmb*.8+.25*sFireC)+(s*1.6+.10*smoothstep(.55,.72,fl))*sFireC*vec3(.9,.38,.28)+sRimC*vec3(.10,.03,.04)*pow(1.-abs(E.y),4.);gl_FragColor=vec4(c,1.);}`,
    })
  );
  m.position.y = 0.052;
  return m;
}
