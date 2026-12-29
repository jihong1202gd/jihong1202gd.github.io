import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { formGeometry, formMaterial, formTexture } from '/docs/ako/tripo-forms.9daf517588d5dcee.js';

const pi = Math.PI,
  clamp = (x) => Math.min(1, Math.max(0, x));
const V = () => new T.Vector3();
// Uncurl the sculpt once, then lay each section on the recorded trajectory.
let profile;
function sectionProfile() {
  if (profile) return profile;
  const p = formGeometry('cut').attributes.position,
    n = 27;
  const rows = Array.from({ length: n + 1 }, () => [1, -1]);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      y = p.getY(i);
    const r = rows[Math.round(clamp(u) * n)];
    r[0] = Math.min(r[0], y);
    r[1] = Math.max(r[1], y);
  }
  const mid = rows.map(([a, b]) => (a + b) / 2);
  const depth = Math.max(0.12, ...rows.map(([a, b]) => b - a));
  profile = [];
  for (let i = 0; i < p.count; i++) {
    const u = clamp(p.getX(i) + 0.5),
      k = Math.min(n - 1, Math.floor(u * n)),
      a = u * n - k;
    const y = (p.getY(i) - T.MathUtils.lerp(mid[k], mid[k + 1], a)) / depth;
    profile.push([u, y, p.getZ(i)]);
  }
  return profile;
}
function spectral() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { strength: { value: 0 }, clock: { value: 0 }, coat: { value: formTexture('mist') } },
    vertexShader: `
      varying vec3 spot,norm,eye;
      varying vec2 surfaceUV;
      uniform float clock;
      void main(){
        spot=position;surfaceUV=uv;
        vec3 p=position;
        float fall=1.-smoothstep(-.5,.26,p.y);
        p.x+=.036*fall*sin(15.*p.y+clock);
        p.z+=.029*fall*cos(p.y*14.+clock*1.7);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        norm=normalMatrix*normal;eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 spot,norm,eye;
      uniform float strength,clock;
      uniform sampler2D coat;
      varying vec2 surfaceUV;
      void main(){
        float edge=pow(1.-abs(dot(normalize(norm),normalize(eye))),1.4);
        float t=sin((spot.y*.7-spot.z*.45)*27.-clock+sin(spot.x*17.+clock*.3));
        float mist=smoothstep(-.51,.05,spot.y+.074*t);
        float alpha=strength*mist*(.30+.12*t+.37*edge);
        vec3 wine=mix(vec3(.051,.002,.020),vec3(.82,.013,.056),edge*.80+.10*t);
        vec3 painted=texture2D(coat,surfaceUV).rgb;
        gl_FragColor=vec4(mix(wine,painted,.42),alpha);
        #include <colorspace_fragment>
      }`,
  });
}
export class ShapeSweeps {
  constructor(group) {
    this.group = group;
    this.pool = [];
    this.head = null;
  }
  begin() {
    for (const m of this.pool) m.visible = false;
    this.cursor = 0;
    if (this.head) this.head.visible = false;
  }
  feline(point, q, width, height, opacity, clock) {
    if (!this.head) {
      this.head = new T.Mesh(formGeometry('mist'), spectral());
      this.head.name = 'Flow/Feline';
      this.head.renderOrder = 1;
      this.group.add(this.head);
    }
    const head = this.head;
    const s = 0.41 + 0.59 * Math.sqrt(clamp(opacity));
    head.position.copy(point);
    head.position.y += 0.36 * s;
    head.quaternion.copy(q);
    head.scale.set(width * 0.68 * s, height * 0.86 * s, 1.67 * s);
    head.material.uniforms.clock.value = clock * 0.24;
    head.material.uniforms.strength.value = opacity;
    head.visible = opacity > 0.006;
  }
  sweep(curve, normal, width, opacity, scratch = false) {
    if (opacity < 0.015 || width < 0.001) return;
    const k = this.cursor++;
    let mesh = this.pool[k];
    if (!mesh) {
      const geo = formGeometry('cut').clone();
      const mat = formMaterial(0xc90c2d, 0.93, 'cut');
      mesh = new T.Mesh(geo, mat);
      mesh.name = 'Flow/Sweep';
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      this.group.add(mesh);
      this.pool[k] = mesh;
    }
    const N = 40;
    const centers = curve.getPoints(N);
    const axes = centers.map((p, i) => {
      let tangent = centers[Math.min(i + 1, N)]
        .clone()
        .sub(centers[Math.max(i - 1, 0)])
        .normalize();
      return tangent.cross(normal).normalize();
    });
    const p = mesh.geometry.attributes.position,
      info = sectionProfile();
    const a = V(),
      b = V();
    for (let i = 0; i < p.count; i++) {
      const [u, y, z] = info[i],
        id = Math.min(N - 1, Math.floor(u * N)),
        t = u * N - id;
      const w = width * (0.15 + 0.85 * Math.pow(Math.sin(pi * u), 0.58));
      a.lerpVectors(centers[id], centers[id + 1], t);
      b.lerpVectors(axes[id], axes[id + 1], t).normalize();
      a.addScaledVector(b, w * (y - (scratch ? 0 : 0.33))).addScaledVector(normal, z * w * 0.42);
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.material.opacity = 0.91 * opacity;
    mesh.material.userData.fx.flow = scratch ? 0.47 : 0.3;
    mesh.material.userData.fx.clock = centers[0].distanceTo(centers[N]) * 1.5;
    mesh.visible = true;
  }
  blade(curve, normal, width, opacity) {
    this.sweep(curve, normal, width * 0.95, opacity);
  }
  scratch(points, index, opacity) {
    const dir = points.at(-1).clone().sub(points[0]).normalize();
    const normal = new T.Vector3(0, 1, 0).cross(dir).normalize().cross(dir).normalize();
    this.sweep(
      new T.CatmullRomCurve3(points),
      normal,
      index % 3 === 1 ? 0.119 : 0.079,
      opacity,
      true
    );
  }
  dispose() {
    for (const m of this.pool) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    }
    if (this.head) {
      this.head.removeFromParent();
      this.head.material.dispose();
    }
  }
}
