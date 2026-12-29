// 바닥 핏자국. 근거리 extra-fx.js에서 그대로 옮겼다(65차 원거리용)
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
// 바닥 핏자국. mode 0 고인 피, 1 방사형으로 튄 피, 2 둥글게 뿌려진 피
export class Stain {
  constructor(group, mode) {
    this.mesh = new T.Mesh(
      new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        defines: { MODE: mode },
        uniforms: { R: { value: 1 }, grow: { value: 0 }, fade: { value: 0 }, seed: { value: 0 } },
        vertexShader:
          'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 p;uniform float R,grow,fade,seed;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7))+seed)*43758.5453);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 q){return .55*n(q)+.28*n(q*2.1+7.)+.17*n(q*4.3+3.);}
      // 흩어진 방울: 칸마다 하나. dir 쪽으로 길쭉하다
      float drops(vec2 q,float cell,vec2 dir,float far,float dens){float m=0.;vec2 c=floor(q/cell);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 i=c+vec2(a,b);if(h(i+.7)>dens)continue;vec2 o=(i+.2+.6*vec2(h(i),h(i+3.1)))*cell,d=q-o;float r=cell*(.10+.26*h(i+5.3)*h(i+9.1));vec2 e=vec2(dot(d,dir)/(1.+1.8*h(i+2.2)),dot(d,vec2(-dir.y,dir.x)));m=max(m,1.-length(e)/r);}return m;}
      float field(vec2 q){float r=length(q),a=atan(q.x,q.y),m=-1.;vec2 dir=q/max(r,.001);
        #if MODE==0
          float e=.62*grow*(.66+.62*fbm(vec2(a*1.3+4.,2.))+.10*sin(a*7.+seed));m=(e-r)/.10;m=max(m,drops(q,.13,dir,1.,.42*step(r,grow)));
        #elif MODE==1
          float N=40.,s=a/6.28318*N,i=floor(s),f=(fract(s)-.5)/N*6.28318*r;float L=grow*(.30+.70*h(vec2(i,1.))*h(vec2(i,4.)))*(.62+.38*cos(a));float w=(.012+.016*h(vec2(i,2.)))*(1.-smoothstep(.2,1.,r/max(L,.01)))*(.55+.9*n(vec2(r*22.,i)));
          m=(w-abs(f))/.010*step(r,L)*step(.06,r)+(-1.)*step(L,r);m=max(m,(.17*grow*(.6+.8*fbm(vec2(a*2.,1.)))-r)/.05);m=max(m,drops(q,.085,dir,1.,.34*smoothstep(1.02,.35,r/grow)*(.55+.45*cos(a))));
        #else
          float turn=a/6.28318+.5,on=smoothstep(0.,.10,grow*1.12-turn);vec2 c1=vec2(cos(a),sin(a));float ring=.70+.13*(fbm(c1*1.7+seed)-.5)+.035*(n(c1*7.+2.)-.5);float w=.075*pow(smoothstep(.34,.80,fbm(c1*3.1+9.)),1.4)*(.45+1.1*n(vec2(a*16.,r*26.)));
          vec2 tan2=vec2(dir.y,-dir.x);m=(w-abs(r-ring))/.016-.15;float ring2=ring+.10+.05*n(c1*4.);m=max(m,(.028*smoothstep(.48,.75,fbm(c1*3.7+21.))*(.4+n(vec2(a*20.,r*30.)))-abs(r-ring2))/.012-.1);m=max(m,max(drops(q,.11,tan2,1.,.60*(1.-smoothstep(.02,.26,abs(r-ring)))),drops(q+3.3,.055,tan2,1.,.55*(1.-smoothstep(.02,.20,abs(r-ring))))));m=mix(-1.,m,on);
        #endif
        return m;}
      void main(){vec2 q=p;float m=field(q);float a=smoothstep(0.,.35,m)*fade;if(a<.01)discard;float e=.006;vec2 g=vec2(field(q+vec2(e,0.))-m,field(q+vec2(0.,e))-m);vec3 N=normalize(vec3(-clamp(g,-1.,1.)*1.1*(1.-smoothstep(.6,2.5,m)),1.).xzy+vec3(.18*(n(q*9.)-.5),0.,.18*(n(q*9.+5.)-.5)));
        float l=dot(N,normalize(vec3(-.45,.72,-.53)));vec3 c=mix(vec3(.030,.0002,.001),vec3(.23,.002,.007),smoothstep(.2,.95,l))+vec3(.95,.30,.27)*smoothstep(.955,.992,l)*.55;gl_FragColor=vec4(c,a*.95);
        #include <colorspace_fragment>
      }`,
      })
    );
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
    this.mesh.name = 'Extra stain ' + mode;
    group.add(this.mesh);
  }
  show(p, R, yaw, grow, fade) {
    if (fade < 0.01 || grow < 0.01) {
      this.mesh.visible = false;
      return;
    }
    const u = this.mesh.material.uniforms;
    this.mesh.visible = true;
    this.mesh.position.set(p.x, 0.004, p.z);
    this.mesh.rotation.y = yaw;
    this.mesh.scale.set(R, 1, R);
    u.grow.value = grow;
    u.fade.value = fade;
    u.seed.value = 1.3;
  }
}
