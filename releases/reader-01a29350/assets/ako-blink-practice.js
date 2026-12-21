import {gateFeedback} from './gate-feedback.js';
import { input as inputRouter } from '../../ako-01a27a39/ako-visualization/runtime/input.js';
import { ControllerLife, bindScene, requireFrame, preparation, loadingText } from '../../ako-01a27a39/assets/ako-blink-controllers.js';
import { PracticeSession,PracticeInput,AttemptStore } from '../../ako-01a27a39/assets/ako-blink-session.js';
import { createPractice, arena, fogRadius, practiceFps, maxDodgeStacks } from '../../ako-01a27a39/assets/ako-blink-practice-state.js?v=recharge1';
import { actorRadius, clamp, ease } from '../../ako-01a27a39/ako-visualization/geometry.js?v=01a2253f';
import { blinkStaging } from '../../ako-01a27a39/ako-visualization/blink-staging.js';
import { mountTouchPractice } from '../../ako-01a27a39/assets/ako-blink-practice-touch.js';
import { mountReview, replayDialog } from '../../ako-01a27a39/assets/ako-blink-review.js';
import { mountCamera } from '../../ako-01a27a39/assets/ako-blink-camera.js';

const directionKeys = new Map([
  ['KeyW','forward'],['KeyS','back'],['KeyA','left'],['KeyD','right'],
]);
const actions = new Map([['ShiftLeft','evade'],['ShiftRight','evade'],['Space','jump'],['Digit2','swap']]);
const actionHints = {evade:'Shift · 우클릭',attack:'좌클릭',jump:'Space',swap:'2'};
const phaseNames = { idle:'기본 대기', dodge:'일반 회피', backstep:'백스텝', mist:'안개화',
  pursuit:'마지막 좌표 추적', waiting:'안개화 · 반격 대기', success:'블러드 블링크 성공', expiry:'대기 만료', return:'시작 위치 복귀 대기', air:'공중' };
const enemyNames = {idle:'적 공격 대기', aiming:'적 조준 중', flying:'투사체 발사', miss:'투사체 빗나감', contact:'투사체 접촉'};

function waitingFog(now) {
  if(now.phase!=='waiting')return null;
  return {point:now.actor,kind:'mist',opacity:.57,size:2.15,phase:0};
}

function threatProgress(now) {
  return (now.tick-now.shot.start)/(now.shot.release-now.shot.start);
}

function makeAimMarker(view,THREE) {
  const ring=new THREE.Mesh(new THREE.RingGeometry(.82,1,48),
    new THREE.MeshBasicMaterial({color:0xe9942c,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;
  const guide=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({color:0xc66821,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  guide.rotation.order='YXZ';
  guide.rotation.x=-Math.PI/2;
  view.scene.add(ring,guide);
  return (now)=>{
    ring.visible=guide.visible=Boolean(now.shot);
    if(!now.shot)return;
    const {enemy,shot}=now;
    const progress=threatProgress(now);
    const size=enemy.r+.40+.30*progress;
    ring.position.set(enemy.x,.04,enemy.z);
    ring.scale.set(size,size,1);
    ring.material.opacity=.60+.36*progress;
    guide.position.set((enemy.x+shot.target.x)/2,.036,(enemy.z+shot.target.z)/2);
    guide.rotation.y=shot.aim;
    guide.scale.set(.12+.12*progress,Math.hypot(shot.target.x-enemy.x,shot.target.z-enemy.z),1);
    guide.material.opacity=.48+.39*progress;
  };
}

function counterCue(sample) {
  const now=sample.practice;
  if(now.action!=='success')return null;
  const hit=sample.p.attacks[0].frame;
  const capture=clamp(sample.f/hit);
  const age=sample.f-hit;
  return {capture, burst:age>=0&&age<13?age/13:null, squeeze:sample.f>=8&&age<3};
}

function counterPainter3d(view,THREE) {
  const color=0xb21843;
  const shell=new THREE.Group();
  const shellMaterial=new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity:.55});
  for(const axes of [[0,0,0],[Math.PI/3,.45,0],[-Math.PI/3,.45,0]]){
    const band=new THREE.Mesh(new THREE.TorusGeometry(1,.028,8,64),shellMaterial);
    band.rotation.set(...axes);
    shell.add(band);
  }
  const burst=new THREE.Group();
  const shockMaterial=new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.79,1,56),shockMaterial);
  ring.rotation.x=-Math.PI/2;
  const sparks=new THREE.BufferGeometry();
  const rays=[];
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const height=.2+.2*Math.sin(i*11);
    for(const r of [.67,1]){
      rays.push(Math.cos(angle)*r,height*r,Math.sin(angle)*r);
    }
  }
  sparks.setAttribute('position',new THREE.Float32BufferAttribute(rays,3));
  const streaks=new THREE.LineSegments(sparks,new THREE.LineBasicMaterial({color,transparent:true,depthWrite:false}));
  burst.add(ring,streaks);
  streaks.position.y=1.15;
  const strands=new THREE.BufferGeometry();
  const points=new THREE.BufferAttribute(new Float32Array(18),3);
  strands.setAttribute('position',points);
  const lines=new THREE.LineSegments(strands,new THREE.LineBasicMaterial({color,transparent:true,depthWrite:false}));
  lines.frustumCulled=false;
  const fogRing=new THREE.Mesh(new THREE.RingGeometry(fogRadius-.055,fogRadius,48),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.54,depthWrite:false,side:THREE.DoubleSide}));
  fogRing.rotation.x=-Math.PI/2;
  view.scene.add(shell,burst,lines,fogRing);
  return (sample)=>{
    const now=sample.practice;
    const cue=counterCue(sample);
    shell.visible=Boolean(cue&&cue.capture<1);
    burst.visible=Boolean(cue&&cue.burst!==null);
    const hand=view.akoRig?.hands[0];
    lines.visible=Boolean(cue?.squeeze&&hand);
    fogRing.visible=now.phase==='waiting';
    fogRing.position.set(now.actor.x,.035,now.actor.z);
    const enemy=now.retainedEnemy&&!now.following?now.retainedEnemy:now.enemy;
    const dummy=view.dummies.get(enemy.id);
    if(dummy){
      const strike=now.directAge!==null&&now.directAge<9;
      dummy.root.rotation.z=(burst.visible&&!now.retainedEnemy) ? .16*Math.sin((1-cue.burst)*Math.PI):0;
      dummy.root.rotation.x=strike ? .27*(1-now.directAge/9) : 0;
    }
    view.canvas.dataset.counterWrist=cue&&hand?[hand.x,hand.y,hand.z].map(v=>v.toFixed(3)).join(','):'';
    if(!cue)return;
    if(lines.visible){
      const dx=enemy.x-hand.x, dz=enemy.z-hand.z;
      const length=Math.hypot(dx,dz);
      const sideX=dz/length, sideZ=-dx/length;
      for(let i=0;i<3;i++){
        const spread=(i-1)*.30*(1-cue.capture);
        points.setXYZ(i*2,hand.x+dx*.08,hand.y,hand.z+dz*.08);
        points.setXYZ(i*2+1,enemy.x-dx*.26+sideX*spread,enemy.h*.50+spread,enemy.z-dz*.26+sideZ*spread);
      }
      points.needsUpdate=true;
      lines.material.opacity=.18+.54*cue.capture;
    }
    if(shell.visible){
      shell.position.set(enemy.x,enemy.h*.49,enemy.z);
      const radius=enemy.r+.74*(1-ease(cue.capture));
      shell.scale.set(radius,enemy.h*.54+.60*(1-cue.capture),radius);
      shell.rotation.y=cue.capture*.8;
    }
    if(burst.visible){
      burst.position.set(enemy.x,.08,enemy.z);
      burst.scale.setScalar(enemy.r*(1.0+1.15*ease(cue.burst)));
      shockMaterial.opacity=.82*(1-cue.burst);
      streaks.material.opacity=1-cue.burst;
    }
  };
}

function makeWalls(view,THREE) {
  // The exercise can extend past the original grid's last row at z=36.
  // Repeat one tile section without duplicating geometry or its materials.
  const extension=[];
  for(const surface of [...view.scene.children]){
    const grid=surface.isGridHelper||surface.type==='GridHelper';
    const floor=surface.geometry?.type==='PlaneGeometry'&&surface.geometry.parameters.width===60;
    if(!grid&&!floor)continue;
    const extra=surface.clone(false);
    extra.position.z+=grid?48:60;
    extra.visible=false;
    view.scene.add(extra);
    extension.push(extra);
  }
  const material=new THREE.MeshStandardMaterial({color:0x545d68});
  const walls=Array.from({length:4},()=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(1,1,2.4,12),material);
    view.scene.add(mesh);
    return mesh;
  });
  return (now)=>{
    for(const part of extension)part.visible=now.bounds.far>36;
    walls.forEach((mesh,i)=>{
      const wall=now.walls[i];
      mesh.visible=Boolean(wall);
      if(wall){
        mesh.position.set(wall.x,1.2,wall.z);
        mesh.scale.set(wall.r,1,wall.r);
      }
    });
  };
}

function makeDamageTint(rig) {
  const materials=new Map();
  rig.root.traverse(node=>{
    if(!node.isMesh)return;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(material?.color && !materials.has(material)){
        materials.set(material,{color:material.color.clone(),emissive:material.emissive?.clone()});
      }
    }
  });
  let tinted=false;
  return (flash)=>{
    if(flash===tinted)return;
    tinted=flash;
    for(const [material,original] of materials){
      if(flash){
        material.color.setHex(0xff543c);
        material.emissive?.setHex(0xef200b);
      }else{
        material.color.copy(original.color);
        if(original.emissive)material.emissive.copy(original.emissive);
      }
    }
  };
}

function counterCamera(view,sample){
  const now=sample?.practice;
  const reach=(now?.bounds.far??arena.far)-arena.far;
  const lift=now?.enemy.y??0;
  const stagingEye=[-9-reach*.32,13.2+reach*.43+lift*.92,-9-reach*.32];
  const stagingFocus=[.15,.85+lift*.42,6+reach*.43];
  const blend=now?.action==='success'?ease((sample.f+2)/10)*(1-ease((sample.f-sample.mode.end+15)/15)):0;
  if(blend>0){
    const {actor,enemy}=now;
    const gap=Math.hypot(actor.x-enemy.x,actor.z-enemy.z);
    const rearX=gap?(actor.x-enemy.x)/gap:0;
    const rearZ=gap?(actor.z-enemy.z)/gap:1;
    const distance=Math.max(9,Math.hypot(actor.x-enemy.x,actor.z-enemy.z)*1.15);
    const middle=[(actor.x+enemy.x)/2,1.35,(actor.z+enemy.z)/2];
    const eye=[middle[0]-distance*rearZ+2.2*rearX,5.4+distance*.12,middle[2]+distance*rearX+2.2*rearZ];
    view.camera.position.set(...stagingEye.map((v,i)=>v+(eye[i]-v)*blend));
    view.camera.lookAt(...stagingFocus.map((v,i)=>v+(middle[i]-v)*blend));
  }else{
    view.camera.position.set(...stagingEye);
    view.camera.lookAt(...stagingFocus);
  }
  view.camera.updateMatrixWorld();
  view.canvas.dataset.practiceCamera=blend>.8?'rear-counter':blend>0?'transition':'field';
}

function makeTopPainter(canvas) {
  const ctx = canvas.getContext('2d');
  let width=canvas.width,height=canvas.height,scale;
  let center=(arena.far+arena.near)/2;
  const screen=({x,z})=>[width/2-x*scale,height/2-(z-center)*scale];

  function line(from,to,color,weight=2){
    ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  function circle(point,r,fill,stroke){
    ctx.beginPath();ctx.arc(...point,r,0,2*Math.PI);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  }
  function text(value,point,color){
    ctx.fillStyle=color;ctx.font='700 18px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(value,...point);
  }
  function pawn(model,r,color,label,opacity=1,align=0){
    if(opacity<=0)return;
    const point=screen(model);
    ctx.save();ctx.globalAlpha=opacity;
    circle(point,r*scale,color,'#30343a');
    const forward=[-Math.sin(model.yaw),-Math.cos(model.yaw)];
    const head=point.map((v,i)=>v+forward[i]*(r*scale+11));
    line(point,head,'#34383f',2.4);
    circle(head,2.6,'#34383f');
    const labelAt=align?[point[0]+align*(r*scale+14+ctx.measureText(label).width/2),point[1]]
      :[point[0],point[1]+r*scale+17];
    text(label,labelAt,'#30343a');
    ctx.restore();
  }
  function fog(point,size,opacity){
    if(opacity<=0)return;
    const at=screen(point);
    const r=size*scale*.49;
    const gradient=ctx.createRadialGradient(...at,0,...at,r);
    gradient.addColorStop(0,'rgba(125,31,61,'+(.78*opacity)+')');
    gradient.addColorStop(.62,'rgba(169,52,77,'+(.54*opacity)+')');
    gradient.addColorStop(1,'rgba(169,52,77,0)');
    circle(at,r,gradient);
  }
  return (sample)=>{
    width=canvas.clientWidth||canvas.width;
    height=canvas.clientHeight||canvas.height;
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const now=sample.practice;
    const {left:arenaLeft,right:arenaRight,near,far}=now.bounds;
    center=(far+near)/2;
    scale=Math.min((width-82)/(arenaRight-arenaLeft),(height-49)/(far-near));
    const {actor,enemy,shot,projectile,action,actionFrame,hitAt,followHitAt}=now;
    ctx.fillStyle='#f8f9fa';ctx.fillRect(0,0,width,height);
    for(let z=Math.ceil(near/2)*2;z<=far;z+=2)
      line(screen({x:arenaLeft,z}),screen({x:arenaRight,z}),'#dadddf',1);
    for(let x=Math.ceil(arenaLeft/2)*2;x<=arenaRight;x+=2)
      line(screen({x,z:near}),screen({x,z:far}),'#dadddf',1);
    const [left,top]=screen({x:arenaRight,z:far});
    const [right,bottom]=screen({x:arenaLeft,z:near});
    ctx.strokeStyle='#bcc3cb';ctx.lineWidth=1.5;ctx.strokeRect(left,top,right-left,bottom-top);
    text('1칸 = 2m',[width-99,27],'#515961');
    if(shot){
      ctx.setLineDash([8,6]);
      const progress=threatProgress(now);
      line(screen(enemy),screen(shot.target),'#b16724',2+2*progress);
      ctx.setLineDash([]);
      circle(screen(enemy),(enemy.r+.40+.30*progress)*scale,'#efc08544','#b16724');
    }
    const staging=blinkStaging(sample);
    const heldMist=waitingFog(now);
    if(heldMist){
      fog(heldMist.point,heldMist.size,heldMist.opacity);
      circle(screen(actor),fogRadius*scale,null,'#a6193f');
    }
    for(const cloud of staging?.fog??[])fog(cloud.point,cloud.size,cloud.opacity);
    const latestHit=followHitAt??hitAt;
    const cue=counterCue(sample);
    const impact=screen(now.retainedEnemy&&!now.following?now.retainedEnemy:enemy);
    if(cue&&cue.capture<1){
      circle(impact,(enemy.r+.75*(1-cue.capture))*scale,'#b2184330','#a6193f');
      if(cue.squeeze){
        ctx.setLineDash([3,4]);
        line(screen(actor),impact,'#a6193f',2+cue.capture);
        ctx.setLineDash([]);
      }
    }
    if(cue&&cue.burst!==null){
      const radius=enemy.r*(1+1.15*ease(cue.burst))*scale;
      ctx.save();ctx.globalAlpha=1-cue.burst;
      circle(impact,radius,'#b2184340','#a6193f');
      for(let i=0;i<12;i++){
        const angle=i*Math.PI/6;
        const at=(distance)=>[impact[0]+Math.cos(angle)*distance,impact[1]+Math.sin(angle)*distance];
        line(at(radius*.77),at(radius*1.17),'#ad2044',2.4);
      }
      ctx.restore();
    }else if(action==='success'&&latestHit!==null&&actionFrame>=latestHit&&actionFrame<latestHit+8){
      circle(impact,(enemy.r+(actionFrame-latestHit)*.14)*scale,'#ac3e551e','#ac3e55');
    }
    const swing=sample.counter?.swing;
    if(swing){
      for(let i=1;i<swing.length;i++){
        line(screen(swing[i-1]),screen(swing[i]),sample.counter.active?'#9b2948':'#c98798',5);
      }
    }
    for(const wall of now.walls)circle(screen(wall),wall.r*scale,'#59616c','#30343a');
    if(now.directAge!==null&&now.directAge<9){
      const at={x:enemy.x+Math.sin(enemy.yaw)*(enemy.r+1.15),z:enemy.z+Math.cos(enemy.yaw)*(enemy.r+1.15)};
      circle(screen(at),1.08*scale,'#f0b96b50','#b16724');
    }
    const side=actor.x>enemy.x?-1:1;
    pawn(enemy,enemy.r,'#818c99',enemy.y>10?'공격자 · 공중':'공격자',1,-side);
    if(now.ally)pawn(now.ally,actorRadius,'#577b86','교대 캐릭터');
    pawn(actor,actorRadius,now.damageFlash?'#e91f27':'#b75267','아코',staging?.bodyOpacity??1,side);
    if(sample.counter?.projectile){
      const {launch,point}=sample.counter.projectile;
      line(screen(launch),screen(point),'#ad2044',2);
      circle(screen(point),.36*scale,'#ad2044','#80203a');
    }
    const flight=projectile??sample.blink?.projectile;
    if(flight){
      const point=screen(flight.center),origin=screen(flight.launch);
      line(point.map((n,i)=>n+(origin[i]-n)*.22),point,'#b96c28',3);
      circle(point,flight.radius*scale,'#efc085','#985522');
    }
  };
}

function outcomeText(now,mobile) {
  if(now.followHitAt!==null)return now.followKind==='ranged'?'원거리 후속 투사체가 적중했습니다.':'근거리 후속 공격이 적중했습니다.';
  if(now.followReleasedAt!==null)return '원거리 후속 투사체가 날아갑니다.';
  if(now.following)return now.followKind==='ranged'?'원거리 후속 공격 중입니다.':'근거리 후속 공격 중입니다.';
  if(now.allyActive&&now.action==='blink')return '교대 캐릭터를 조작합니다. 아코는 반격 대기를 이어갑니다.';
  if(now.phase==='pursuit')return '공격자가 이동해 마지막 유효 좌표를 확인합니다.';
  if(now.retainedEnemy&&now.hitAt===null&&now.action==='success')return '마지막 유효 좌표에서 반격합니다.';
  if(now.phase==='air')return '공중에서 회피하면 일반 회피가 나옵니다.';
  switch(now.outcome){
    case 'dodge': return now.enemyPhase==='miss'?'일반 회피로 투사체를 피했습니다.':'일반 회피를 사용했습니다.';
    case 'cancel': return '방향 입력으로 대기를 취소했습니다.';
    case 'expiryCancel': return '만료 연기를 취소했습니다.';
    case 'refresh': return '같은 A/B 상태로 반격 대기를 갱신했습니다.';
    case 'empty': return '회피는 1초마다 1회씩 최대 '+maxDodgeStacks+'회까지 회복됩니다.';
    case 'expiry': return '공격이 닿지 않아 만료 연기로 이어졌어요.';
    case 'success': return now.hitAt===null
      ? now.contactAt+'f에 공격을 받아냈습니다. '+({rear:'공격자 뒤',front:'공격자 앞',left:'공격자 측면',right:'공격자 측면',ground:'공격자 직하단',stay:'현재 위치'}[now.returnPath])+'에서 반격합니다.'
      : now.canFollow?(mobile?'자동 반격 적중. 공격 버튼으로 후속 공격을 연결하세요.':'자동 반격 적중. 좌클릭으로 후속 공격을 연결하세요.')
      :'자동 반격이 적중했습니다.';
    case 'contact': return '투사체가 아코에게 닿았어요.';
    default:
      if(now.shot)return mobile?'이동 없이 회피를 누르면 반격을 준비합니다.':'이동 키 없이 Shift 또는 우클릭으로 반격을 준비하세요.';
      if(now.projectile)return '투사체가 날아오고 있어요.';
      if(now.phase==='waiting')return '투사체가 닿으면 적 뒤로 이동해 자동으로 반격합니다.';
      return '적의 조준 예고를 보고 회피하세요.';
  }
}

function mount(root) {
  const life=new ControllerLife();
  const feedback=new AbortController();
  life.add(()=>feedback.abort());
  gateFeedback(root,feedback.signal,{
    locked:()=>root.dataset.ready!=='true',
    enabledKey:e=>directionKeys.has(e.code)||actions.has(e.code),
    button:'[data-practice-start],[data-practice-field],[data-input],.blink-touch-launch,[data-touch-action]',
    target:button=>button??root.querySelector('[data-practice-loading]')
  });
  const attempts=new AttemptStore();
  const field=root.querySelector('[data-practice-field]');
  let canvas3d=root.querySelector('[data-practice-3d]');
  const template=canvas3d.cloneNode(false);
  const canvasTop=root.querySelector('[data-practice-top]');
  const button3d=root.querySelector('[data-practice-view="3d"]');
  const buttonTop=root.querySelector('[data-practice-view="top"]');
  const buff=root.querySelector('[data-practice-buff]');
  const lock=root.querySelector('[data-practice-lock]');
  const phase=root.querySelector('[data-practice-phase]');
  const result=root.querySelector('[data-practice-result]');
  const clock=root.querySelector('[data-practice-clock]');
  const threat=root.querySelector('[data-practice-threat]');
  const loading=root.querySelector('[data-practice-loading]');
  const attackButton=root.querySelector('[data-input="attack"]');
  const swapButton=root.querySelector('[data-input="swap"]');
  const stacks=root.querySelector('[data-practice-stacks]');
  const modeSelect=root.querySelector('[data-practice-mode]');
  const scenarioSelect=root.querySelector('[data-practice-scenario]');
  const allyLegend=root.querySelector('[data-practice-ally-legend]');
  const drawTop=makeTopPainter(canvasTop);
  root.querySelector('.blink-practice-controls-title small').textContent='WASD';
  field.setAttribute('aria-label','전투 화면. WASD로 이동, Shift 또는 우클릭으로 회피, Space로 점프, 2로 교대합니다. 자동 반격 뒤 좌클릭으로 후속 공격을 연결합니다. PC에서는 화면을 클릭해 확대하고 Esc로 지면에 돌아갑니다. 3D에서 마우스로 시점 회전, 휠로 거리 조절, T로 적 고정, C로 시점을 복귀합니다.');
  for(const [action,hint] of Object.entries(actionHints)){
    const button=root.querySelector('[data-input="'+action+'"]');
    const key=button.querySelector('kbd')??button.appendChild(document.createElement('kbd'));
    key.textContent=hint;
  }
  root.querySelector('.blink-practice-tip').textContent='반격 대기 중 회피를 다시 누르면 갱신되고, 이동하면 취소됩니다. 자동 반격 뒤 좌클릭으로 후속 공격을 연결할 수 있습니다.';

  const controls=new PracticeInput(()=>touch?.takeDirection(),
    ()=>display==='3d'?view?.camera.matrixWorld.elements:null);
  const {keyboard,pointers,actions:pressed}=controls;
  const session=new PracticeSession(createPractice(),controls,attempts,practiceFps);
  let frameId=0, visible=false, dirty=true;
  let view, rendering, viewport, aimMarker, touch, review, film, display='loading', prefer3d=true;
  let running=false;
  const start=document.createElement('button');
  start.type='button';
  start.dataset.practiceStart='';
  start.textContent='시작';
  button3d.before(start);
  const inputs=[start,button3d,buttonTop,...root.querySelectorAll('[data-input]')];
  let orbit;

  function show(kind) {
    if(kind!=='loading'&&!available())return;
    display=kind;
    orbit?.sync(kind==='3d');
    root.dataset.renderer=kind;
    canvas3d.hidden=kind!=='3d';canvasTop.hidden=kind!=='top';
    loading.hidden=kind!=='loading';
    threat.hidden=kind==='loading';
    button3d.setAttribute('aria-pressed',String(kind!=='top'));
    buttonTop.setAttribute('aria-pressed',String(kind==='top'));
    dirty=true;
    wake();
  }

  function text(node,value) { if(node.textContent!==value)node.textContent=value; }

  function render() {
    if(!available())return;
    const sample=session.present();
    try{
      if(display==='3d'){
        aimMarker(sample.practice);
        view.paint(sample);
        view.enemyLabels.hidden=true;
      }else drawTop(sample);
      requireFrame(view);
    }catch{gate.invalidate();return;}
    const now=sample.practice;
    Object.assign(root.dataset,{phase:now.phase,result:now.outcome,frame:String(now.blinkFrame??now.actionFrame),
      actorX:now.actor.x.toFixed(3),actorZ:now.actor.z.toFixed(3),actorYaw:now.actor.yaw.toFixed(4),
      enemyX:now.enemy.x.toFixed(3),enemyZ:now.enemy.z.toFixed(3),enemyYaw:now.enemy.yaw.toFixed(4),
      contactFrame:String(now.contactAt??''),hitFrame:String(now.hitAt??''),projectile:String(Boolean(now.projectile)),
      simulationTick:String(now.tick),enemyPhase:now.enemyPhase,projectileAge:String(now.projectile?.age??''),
      damageFlash:String(now.damageFlash),damageActive:String(now.damageActive),
      stacks:String(now.dodgeStacks),refreshCount:String(now.refreshCount),branch:String(now.branch),
      airborne:String(now.airborne),allied:String(now.allyActive),scenario:now.scenario,arrival:now.returnPath??'',
      releaseFrame:String(now.followReleasedAt??''),followKind:now.followKind??'',
      attackCount:String(now.attackCount),following:String(now.following),
      followHitFrame:String(now.followHitAt??'')});
    const counterPhase=now.following?(now.followKind==='ranged'?'원거리 후속 공격':'근거리 후속 공격')
      :now.hitAt!==null?'혈액구 파열 · 반격':'왼손으로 포획';
    const branchName=now.branch===0?'A':'B';
    const branchPhase=now.phase==='waiting'||now.phase==='expiry';
    text(phase,now.action==='success'?counterPhase:phaseNames[now.phase]+(branchPhase?' · '+branchName:''));
    text(stacks,now.dodgeStacks+' / '+maxDodgeStacks);
    modeSelect.disabled=now.action==='success'||now.action==='return';
    swapButton.disabled=!now.canSwap;
    allyLegend.hidden=!now.allyActive;
    text(clock,now.action==='idle'?'—':now.phase==='waiting'?'남은 '+now.remaining+'f':now.actionFrame+'f');
    const notice=running?outcomeText(now,touch?.isOpen()):'시작하거나 이동·회피를 입력하면 전투가 진행됩니다.';
    text(result,notice);
    orbit?.paintHud(phase.textContent,clock.textContent,stacks.textContent,notice);
    touch?.paint({now,kind:display,canView3d:Boolean(view),result:notice});
    threat.dataset.state=now.enemyPhase;
    text(threat,enemyNames[now.enemyPhase]);
    attackButton.disabled=!now.canFollow;
    field.dataset.follow=String(now.canFollow);
    for(const chip of [buff,lock])chip.dataset.active=String(now.buff);
    review?.sync(now);
  }

  function available(){
    if(!gate.ready||!view)return false;
    try{requireFrame(view);return true;}catch{gate.invalidate();return false;}
  }
  function stop(){
    running=false;
    root.dataset.running='false';
    start.hidden=false;
    start.textContent=session.snapshot().tick?'재개':'시작';
    cancelAnimationFrame(frameId);
    frameId=0;
    session.suspend();
    clearKeys();
  }
  function begin(){
    if(!available()||!playable())return false;
    running=true;
    root.dataset.running='true';
    start.hidden=true;
    session.resume();
    dirty=true;
    wake();
    return true;
  }
  function lost(event){event.preventDefault();gate.invalidate();}
  const gate=preparation(life,root,{
    async prepare(current){
      const [{StoryboardView},THREE]=await Promise.all([
        import('../../ako-01a27a39/ako-visualization/storyboard-view.js?v=01a2253f'),
        import('../../ako-01a27a39/ako-visualization/assets/vendor/three.module.min.js'),
      ]);
      if(!current())return;
      let warming=true;
      let paintCounter,paintDamage,paintWalls;
      const candidate=rendering=new StoryboardView(canvas3d,{
        camera:counterCamera,
        fog(view,staging,state){
          const mist=state?.practice&&waitingFog(state.practice);
          return mist?{...staging,fog:[...staging?.fog??[],mist]}:staging;
        },
        beforeRender(view,scene,camera,sample){
          if(!sample?.practice||!paintCounter)return;
          const now=sample.practice;
          if(!warming&&!film?.open)orbit.apply(camera,now);
          if(scene.fog){
            const m=camera.matrixWorld.elements;
            const depth=p=>(m[12]-p.x)*m[8]+(m[13]-p.y)*m[9]+(m[14]-p.z)*m[10];
            const reach=Math.max(depth(now.actor),depth(now.enemy),now.ally?depth(now.ally):0);
            scene.fog.near=Math.max(18,reach-6);
            scene.fog.far=scene.fog.near+24;
          }
          paintCounter(sample);
          paintDamage(now.damageFlash);
          paintWalls(now);
        }
      });
      candidate.renderer.setPixelRatio(1);
      // The overview and an orbit on the long-range exercise can place the
      // opponent beyond the storyboard camera's 80 m clipping plane.
      candidate.camera.far=200;
      candidate.camera.updateProjectionMatrix();
      const resize=()=>{
        if(!current())return;
        const {clientWidth,clientHeight}=field;
        if(clientWidth&&clientHeight&&!film?.open){
          candidate.resize(clientWidth,clientHeight);
          candidate.camera.zoom=(touch?.isOpen()||orbit?.expanded())?Math.min(1,Math.max(.54,clientWidth/clientHeight)):1;
          candidate.camera.updateProjectionMatrix();
        }
        dirty=true;wake();
      };
      candidate.resize(160,90);
      canvas3d.addEventListener('webglcontextlost',lost);
      const prepared=await Promise.allSettled([bindScene(candidate,current,'practice',15),touch?.prepare(current)]);
      if(!current())return;
      for(const item of prepared)if(item.status==='rejected')throw item.reason;
      aimMarker=makeAimMarker(candidate,THREE);
      paintCounter=counterPainter3d(candidate,THREE);
      paintDamage=makeDamageTint(candidate.akoRig);
      paintWalls=makeWalls(candidate,THREE);
      // Isolated deterministic encounters warm both follow-ups. Never advance
      // the live world, its RNG, attempt history, or camera during preparation.
      for(const mode of ['melee','ranged']){
        const test=createPractice(()=>mode==='melee'?0:.9);
        test.setMode(mode);
        const seen=new Set();
        for(let i=0;i<310;i++){
          const state=test.snapshot();
          const cue=state.followHitAt!==null?'impact':state.followReleasedAt!==null?'release':
            state.following?'follow':state.hitAt!==null?'counter':state.phase;
          if(!seen.has(cue)&&(mode==='melee'||state.following)){
            seen.add(cue);
            await new Promise(resolve=>setTimeout(resolve,0));
            if(!current())return;
            aimMarker(state);
            candidate.paint(test.visualState(state));
            requireFrame(candidate);
          }
          if(state.phase==='return')break;
          test.advance({evade:i===97,attack:state.canFollow});
        }
      }
      warming=false;
      resize();
      const sample=session.present();
      aimMarker(sample.practice);
      candidate.paint(sample);
      candidate.enemyLabels.hidden=true;
      requireFrame(candidate);
      drawTop(sample);
      viewport=new ResizeObserver(resize);
      viewport.observe(field);
    },
    retire(){
      viewport?.disconnect();
      viewport=null;
      view=null;
      if(rendering){
        canvas3d.removeEventListener('webglcontextlost',lost);
        const replacement=template.cloneNode(false);
        canvas3d.replaceWith(replacement);
        canvas3d=replacement;
        rendering.dispose();
        rendering=null;
      }
    },
    display(state){
      const ready=state==='ready';
      if(!ready)root.dataset.readerGeneration=String(1+Number(root.dataset.readerGeneration||0));
      for(const input of inputs)input.disabled=!ready;
      touch?.setReady(ready,loadingText[state]);
      if(!ready){
        stop();
        film?.setReady(false,loadingText[state]);
        show('loading');
        text(loading,loadingText[state]);
        text(result,loadingText[state]);
        orbit?.paintHud(phase.textContent,clock.textContent,stacks.textContent,loadingText[state]);
        return;
      }
      view=rendering;
      show(prefer3d?'3d':'top');
      render();
      if(available())film?.setReady(true);
    },
  });

  function animated(now){
    return now.action!=='idle'||Boolean(now.shot||now.projectile)||now.moving||now.damageActive||now.airborne||now.allyActive||(now.directAge!==null&&now.directAge<10);
  }

  function playable(){return !life.disposed&&!document.hidden&&!film?.open&&(touch?touch.isOpen():visible||orbit?.expanded());}

  function wake(){
    if(gate.ready&&playable()&&display!=='loading'&&!frameId&&(running||dirty))frameId=requestAnimationFrame(update);
  }

  function update(time){
    frameId=0;
    if(!playable()||!available()){stop();return;}
    const before=session.snapshot();
    const steps=running?session.advance(time):0;
    const now=session.snapshot();
    if(steps)root.dataset.simulationTick=String(now.tick);
    if(dirty||(steps&&(animated(before)||animated(now)||(display==='3d'&&orbit.settling())||before.enemyPhase!==now.enemyPhase
      ||before.dodgeStacks!==now.dodgeStacks||before.outcome!==now.outcome))){
      render();dirty=false;
    }
    wake();
  }

  function clearKeys(){
    controls.clear();
    touch?.clearInput();
    orbit?.leave();
    orbit?.release();
    for(const button of root.querySelectorAll('[data-pressed]'))delete button.dataset.pressed;
    dirty=true;wake();
  }

  function command(key){
    if(!available()||!playable())return;
    if(key==='reset') { clearKeys();review.clear();session.reset();orbit.reset();orbit.sync(display==='3d');dirty=true; }
    else if(begin())pressed.add(key);
    wake();
  }

  life.add(inputRouter.bind('practice',event=>{
    if(!playable()||film?.open||event.defaultPrevented)return;
    if(event.ctrlKey||event.metaKey||event.altKey||event.target.closest?.('select,input,textarea,[contenteditable=true]'))return;
    if(!root.contains(event.target)){
      if(!visible||event.target!==document.body)return;
      const bounds=root.getBoundingClientRect();
      if(bounds.top>innerHeight/2||bounds.bottom<=innerHeight/2)return;
    }
    if(!available()||event.repeat){
      if(directionKeys.has(event.code)||actions.has(event.code))event.preventDefault();
      return;
    }
    if((event.code==='KeyT'||event.code==='KeyC')&&!event.repeat&&orbit.key(event.code)){
      event.preventDefault();event.stopPropagation();return;
    }
    const movement=directionKeys.get(event.code);
    const action=actions.get(event.code);
    if(display==='loading'||(!movement&&!action))return;
    // Space on a focused button retains its native keyboard action.
    if(event.code==='Space'&&event.target.closest?.('button,a,[role=button]'))return;
    event.preventDefault();event.stopPropagation();
    if(movement&&begin()){
      keyboard.set(event.code,movement);
      if(!event.repeat)controls.tap=movement;
      wake();
    }
    if(action&&!event.repeat)command(action);
  }));
  life.on(window,'keyup',event=>keyboard.delete(event.code),true);
  life.on(window,'blur',clearKeys);
  life.on(document,'reader:cancel-gesture',clearKeys);
  life.on(root,'pointercancel',clearKeys,true);
  life.on(document,'visibilitychange',()=>{
    syncVisibility();
  });
  life.on(root,'focusout',event=>{if(!root.contains(event.relatedTarget))clearKeys();});
  life.on(field,'pointerdown',event=>{
    if(event.target.closest('button')||!available())return;
    field.focus({preventScroll:true});
    if(event.button!==2||event.pointerType!=='mouse')return;
    event.preventDefault();
    command('evade');
  });
  life.on(field,'contextmenu',event=>event.preventDefault());
  // Camera capture consumes the first desktop click to expand the field.
  // It is still a fresh explicit start when the scene is ready.
  life.on(field,'click',event=>{
    if(event.button===0&&!event.target.closest('button')&&!touch&&!running)begin();
  },true);
  life.on(field,'click',event=>{if(event.button===0)command('attack');});
  life.on(start,'click',begin);
  life.on(button3d,'click',()=>{prefer3d=true;show('3d');});
  life.on(buttonTop,'click',()=>{prefer3d=false;show('top');});
  life.on(modeSelect,'change',()=>{
    session.setMode(modeSelect.value);
    dirty=true;wake();
  });
  life.on(scenarioSelect,'change',()=>{
    clearKeys();
    review.clear();
    orbit.reset();orbit.sync(display==='3d');
    session.reset(scenarioSelect.value);
  });

  for(const button of root.querySelectorAll('[data-input]')){
    const input=button.dataset.input;
    if(['forward','back','left','right'].includes(input)){
      life.on(button,'pointerdown',event=>{
        if(event.button!==0||!begin())return;
        event.preventDefault();event.stopPropagation();
        field.focus({preventScroll:true});
        button.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId,input);
        controls.tap=input;
        button.dataset.pressed='true';
        wake();
      });
      for(const end of ['pointerup','pointercancel','lostpointercapture']){
        life.on(button,end,event=>{
          pointers.delete(event.pointerId);
          if(![...pointers.values()].includes(input))delete button.dataset.pressed;
        });
      }
      life.on(button,'click',event=>{
        if(event.detail!==0||!begin())return;
        controls.tap=input;wake();
      });
    }else{
      // Pointer-down permits a simultaneous direction hold on the touch controls.
      life.on(button,'pointerdown',event=>{
        if(event.button!==0)return;
        event.preventDefault();event.stopPropagation();
        field.focus({preventScroll:true});
        if(!button.disabled)command(input);
      });
      life.on(button,'click',event=>{if(event.detail===0)command(input);});
    }
  }

  function syncVisibility(){
    if(document.hidden||(!visible&&!touch?.isOpen()&&!orbit?.expanded()&&!film?.open)){
      gate.pause();
    }else gate.resume();
  }
  life.observe(new IntersectionObserver(entries=>{
    visible=entries.at(-1).intersectionRatio>=.2;
    syncVisibility();
  },{threshold:[0,.2]}),root);
  life.on(window,'pagehide',event=>{if(event.persisted)gate.pause();});
  life.on(window,'pageshow',event=>{if(event.persisted)syncVisibility();});
  touch=mountTouchPractice({life,root,field,command,onInput:begin,
    onOpen(){
      clearKeys();
      if(begin())render();
    },
    onClose(){
      stop();
      syncVisibility();
      render();
    },
    showView(kind){
      prefer3d=kind==='3d';
      show(kind);
      render();
    },
  });
  orbit=mountCamera({life,root,field,clearInput:clearKeys,active:()=>display==='3d'&&Boolean(view)&&playable(),
    invalidate(){dirty=true;wake();}});
  let replayTop;
  film=replayDialog({life,
    can3d:()=>Boolean(view),initial3d:()=>display==='3d',
    block(){
      stop();
      document.dispatchEvent(new Event('ako:pause-blink-spec'));
    },
    paint(canvas,state,three){
      const sample=session.present(state);
      if(three&&view){
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(w&&h){
          if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
          if(canvas3d.width!==w||canvas3d.height!==h)view.resize(w,h);
          aimMarker(state);
          view.paint(sample);
          canvas.getContext('2d').drawImage(canvas3d,0,0,w,h);
        }
      }else{
        replayTop??=makeTopPainter(canvas);
        replayTop(sample);
      }
      if(state.damageActive)return '피격';
      if(state.outcome==='cancel')return '방향 입력 · 대기 취소';
      if(state.outcome==='expiryCancel')return '만료 연기 취소';
      if(state.action==='success'){
        const part=state.followHitAt!==null?'후속 적중':state.followReleasedAt!==null?'투사체 발사':state.following?'후속 공격':state.hitAt!==null?'반격 적중':state.retainedEnemy?'마지막 좌표 추적':'반격';
        return part+' · '+state.actionFrame+'f';
      }
      return phaseNames[state.phase]+(state.action==='idle'?'':' · '+state.actionFrame+'f')+(state.allyActive?' · 교대':'');
    },
    release(){
      clearKeys();
      if(view&&field.clientWidth&&field.clientHeight){
        view.resize(field.clientWidth,field.clientHeight);
        if(display==='3d')render();
      }
      session.suspend();dirty=true;syncVisibility();wake();
    },
  });
  review=mountReview(root,{life,log:attempts,replay:(r,fromHistory)=>{
    const ready=available();
    if(!ready&&!fromHistory)return;
    film.launch(r,ready);
    if(!ready)syncVisibility();
  }});
  life.add(gate.pause);
  Object.assign(root.dataset,{simulationTick:'0',attackCount:'0',frame:'0',scenario:scenarioSelect.value,phase:'idle'});
  review.sync(session.snapshot());
  gate.pause();
}

const prototype=document.getElementById('slide-blink-practice');
if(prototype)mount(prototype);
