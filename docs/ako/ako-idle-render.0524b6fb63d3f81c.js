import {renderers} from '/docs/ako/runtime/renderer-provider.9d714b36ae2e50e8.js';
import {characters} from '/docs/ako/runtime/character.569060035d65bc7e.js';
import {addContiStage} from '/docs/ako/conti-stage.d685464835863100.js';
import {createOptics} from '/docs/ako/conti-optics.9546720bd16f9f6a.js';
import {wetFloor} from '/docs/ako/conti-reflection.36edabfde90781c1.js';
import {lightSource} from '/docs/ako/ink.b88bd06ff3a43bf9.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { instantiateModel, loadModel } from '/docs/ako/integrated-assets.bebbeb761ea74c72.js';
import { installSourceSkin } from '/docs/ako/authored-motion.7b71e5d73c1cec67.js';
import { sourceTakes } from '/docs/ako/authored-motion-data.acc13a092b6e8e70.js';
import { formGeometry,formMaterial } from '/docs/ako/tripo-forms.ac6a96795c59f906.js';

const turns = Math.PI * 2;
const up = new T.Vector3(0, 1, 0);
const takes = sourceTakes.p11;

// Both panels sample the same rig in turn. Keep its skinned meshes, morph targets
// and textures in a single WebGL context, even when one panel is enlarged.
let loading, clients = 0;

function softSpot() {
  const image = document.createElement('canvas');
  image.width = image.height = 96;
  const ctx = image.getContext('2d');
  const fill = ctx.createRadialGradient(48,48,0,48,48,48);
  fill.addColorStop(0,'#fff');
  fill.addColorStop(.4,'rgba(255,255,255,.55)');
  fill.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = fill;
  ctx.fillRect(0,0,96,96);
  return new T.CanvasTexture(image);
}

async function makeStudio(source=characters,provider=renderers) {
  const [prepared, sphere] = await Promise.all([
    source.prepare(11), loadModel('BloodOrbIdle')
  ]);
  const lease=provider.acquire({profile:'idle'});
  let body;
  try {
    body=prepared.create();
    return buildStudio(lease,body,sphere);
  } catch(error){
    body?.dispose();
    lease.release();
    throw error;
  }
}

function buildStudio(lease,body,sphere){
  const {renderer}=lease;
  const optics=createOptics(renderer);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, .1, 34);
  const {floor,sky} = addContiStage(scene,true);
  const sun = new T.DirectionalLight(0xfff8ee, 2.42);
  sun.position.set(-2.5, 4, 3.8);
  const rim = new T.DirectionalLight(0xffeff1, 2.1);
  rim.position.set(2.6, 3, -3);
  scene.add(new T.HemisphereLight(0xffffff,0xc2c9db,2.1),sun,rim);


  const ink = softSpot();
  const plane = new T.PlaneGeometry(1,1);
  function spot(width,depth,opacity) {
    const m = new T.Mesh(plane, new T.MeshBasicMaterial({
      map:ink, color:0x343346, transparent:true, opacity, depthWrite:false, toneMapped:false
    }));
    m.rotation.x = -Math.PI/2;
    m.position.y = .002;
    m.scale.set(width,depth,1);
    scene.add(m);
    return m;
  }
  const shadow = spot(.95,.79,.19);
  const feet = [spot(.19,.36,.46),spot(.19,.36,.46)];
  const removeSkin = installSourceSkin(body.root);
  const bones = new Map();
  const rest = new T.Box3();
  body.root.updateMatrixWorld(true);
  body.root.traverse(node=>{
    if(node.isBone)bones.set(node.name.replace(/[^a-z0-9]/gi,'').toLowerCase(),node);
    if(!node.isMesh)return;
    node.frustumCulled=false;
    const box = new T.Box3().setFromBufferAttribute(node.geometry.attributes.position);
    rest.union(box.applyMatrix4(node.matrixWorld));
  });
  const scale = 1.86 / (rest.max.y - rest.min.y);
  body.root.scale.setScalar(scale);
  body.root.position.y = .005-rest.min.y*scale;
  scene.add(body.root);
  const bone = name => bones.get('mixamorig'+name);
  const toes = [bone('lefttoebase'),bone('righttoebase')];
  const wrists = [bone('lefthand'),bone('righthand')];
  // The four idle orbs sit in two elevated pairs, not in the fingers used for throws.
  const orbs = Array.from({length:4},()=>{
    const orb = instantiateModel(sphere);
    const glow = new T.Sprite(new T.SpriteMaterial({
      map:ink,color:0xe43155,opacity:.19,transparent:true,depthWrite:false,toneMapped:false
    }));
    glow.scale.setScalar(2.06);
    orb.container.add(glow);
    scene.add(orb.container);
    return orb;
  });

  // A tapered liquid tip points back along each droplet's path.
  const drops = Array.from({length:10},(_,i)=>{
    const drop = new T.Mesh(formGeometry('thrown'),formMaterial(0xbd1026));
    scene.add(drop);
    return drop;
  });
  const anchor = new T.Vector3(), other = new T.Vector3();
  const reflections=[body.root,...orbs.map(o=>o.container),...drops];
  const reflection=wetFloor(renderer,scene,()=>reflections,true);
  function decorate(near, stage, f, yaw) {
    for (const [i,foot] of feet.entries()) {
      toes[i].getWorldPosition(anchor);
      foot.position.set(anchor.x,.003,anchor.z-.06);
      foot.material.opacity = T.MathUtils.clamp(.67-anchor.y*5,.12,.46);
    }
    for(const {container} of orbs)container.visible=!near;
    for(const drop of drops)drop.visible=near;
    const phase = f/60*turns;
    if(!near) {
      const flutter=stage===1?Math.sin(Math.PI*f/60)**2:0;
      for(const [i,orb] of orbs.entries()){
        const side=i%2?1:-1;
        const angle=side*((i<2?.41:.452)+.022*Math.sin(phase+i)-flutter*(i<2?.095:-.044));
        const height=(i<2?1.53:1.01)-side*.046+.036*Math.cos(phase+i)+.13*flutter;
        orb.container.position.set(1.5*Math.sin(angle),height,-1.5*Math.cos(angle)).applyAxisAngle(up,yaw);
        orb.container.scale.setScalar(.135+.016*flutter);
        orb.container.rotation.y=.24*Math.sin(phase+i);
        orb.setPhase((f%84)/84+i*.2,f,{slot:i,clock:f});
      }
      return;
    }
    // The hands start behind the back, meet at the chest, then part again.
    wrists[0].getWorldPosition(anchor);
    wrists[1].getWorldPosition(other);
    const behind = T.MathUtils.smoothstep(-anchor.z,.005,.2);
    const raised = T.MathUtils.smoothstep(anchor.y,1.11,1.31);
    anchor.lerp(other, .55*raised);
    anchor.x += .12+.085*behind-.33*raised;
    anchor.z -= .13*behind-.078*raised;
    for(const [i,drop] of drops.entries()){
      const t = (f/60 + i*.61803399)%1;
      const a = i*2.4 + t*3.2;
      const r = .065 + .12*t;
      const y = i%3===0 ? -.29*t*t : (.35+.075*Math.cos(i))*t;
      const size = (.055 + (i%4)*.019)*Math.sin(t*Math.PI)**.55;
      drop.position.copy(anchor);
      drop.position.x += r*Math.cos(a);
      drop.position.z += r*Math.sin(a);
      drop.position.y += y;
      drop.quaternion.copy(camera.quaternion);
      drop.rotateZ((y<0?-1:1)*Math.PI/2+.43*Math.sin(a));
      drop.scale.set(size*.91,size*.39,size*.39);
      drop.material.opacity = Math.min(1,(1-t)*5);
    }
  }

  function draw(canvas, ctx, near, stage, frame) {
    if(!current())throw new Error('대기 장면의 그래픽 연결이 끊어졌습니다.');
    const take = takes[(near?0:3)+stage];
    const source = T.MathUtils.clamp(take.first+frame,take.first,take.last);
    body.player.sample(take.clip,(source-take.origin)/take.fps);
    body.root.updateMatrixWorld(true);

    const w=canvas.clientWidth||385, h=canvas.clientHeight||210;
    const pixelRatio=Math.min(2,Math.max(1.25,window.devicePixelRatio||1),1440/w,900/h);
    const width=Math.round(w*pixelRatio),height=Math.round(h*pixelRatio);
    if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const yaw=near?.61:.255;
    camera.aspect=width/height;
    camera.zoom=Math.min(1,camera.aspect/.82);
    camera.position.set(0,1.51,4.52).applyAxisAngle(up,yaw);
    camera.lookAt(0,.93,.03);
    camera.updateProjectionMatrix();
    decorate(near,stage,source-take.origin,yaw);
    const glowPoint=near?anchor:orbs[0].container.position;
    lightSource(body.root,glowPoint,near?.18:.26);
    scene.userData.contiWet.wetLight.value.set(glowPoint.x,glowPoint.z,glowPoint.y,near?.21:.34);
    reflection.draw(camera);
    renderer.render(scene,camera);
    optics.apply(camera);
    if(!current())throw new Error('대기 장면을 복원하는 중입니다.');
    ctx.drawImage(renderer.domElement,0,0);
    canvas.dataset.sourceMotionClip=String(take.clip);
    canvas.dataset.sourceMotionFrame=String(source);
    canvas.dataset.sourceMotionLabel=take.label;
    canvas.dataset.idleOrbs=near?'0':'4';
  }
  function dispose(){
    try{
      removeSkin();
      body.dispose();
      for(const orb of orbs){
        orb.container.children.at(-1).material.dispose();
        orb.dispose();
      }
      floor.geometry.dispose();sky.geometry.dispose();
      for(const node of [sky,floor,...drops]){
        node.material.dispose();
      }
      for(const node of [shadow,...feet])node.material.dispose();
      plane.dispose();ink.dispose();
      reflection.dispose();optics.dispose();
    }finally{lease.release();}
  }
  function current(){return lease.current()&&!renderer.getContext().isContextLost();}
  return {draw,dispose,current,surface:renderer.domElement};
}

export async function createIdleView(canvas,side,onLoss) {
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Idle display unavailable');
  loading??=makeStudio().catch(error=>{loading=null;throw error;});
  const studio=await loading;
  clients++;
  let disposed=false;
  function lost(event){event.preventDefault();onLoss?.();}
  studio.surface.addEventListener('webglcontextlost',lost);
  return {
    current:()=>!disposed&&studio.current(),
    paint(stage,frame){if(!disposed)studio.draw(canvas,ctx,side==='near',stage,frame);},
    dispose(){
      if(disposed)return;
      disposed=true;
      studio.surface.removeEventListener('webglcontextlost',lost);
      if(--clients===0){studio.dispose();loading=null;}
    }
  };
}
