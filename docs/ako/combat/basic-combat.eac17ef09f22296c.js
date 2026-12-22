import {ContactLedger} from '/docs/ako/combat/timeline.216f4f8fd6cde16f.js';
import {Flights} from '/docs/ako/combat/flights.d92833fb265428f9.js';
import {Resources} from '/docs/ako/combat/resources.7d02ca56077a6443.js';
import {DodgeBranch} from '/docs/ako/combat/dodge-branch.cc9d3bd8f9b1b44d.js';
import {volumeAt,touches,rockAt,rockPath,clawPaths} from '/docs/ako/combat/attack-volumes.331372549456ee45.js';
import {offset,facing} from '/docs/ako/combat/strike.d84e23367bef8f75.js';
import {moveAttack} from '/docs/ako/combat/attack-movement.d12a114049c91a85.js';

import {Party,party} from '/docs/ako/combat/party.a10157b699cd6618.js';
import {land} from '/docs/ako/combat/intro.d8bc198751345127.js';
export {party};
const supported=id=>['heavy','skill','liberation','counter.melee','counter.ranged'].includes(id)||/^(melee|ranged|enhanced)\.[1-5]$/.test(id);
function entryPoint(field){
  const a={...field.actor,yaw:field.actor.yaw??0};
  for(const radius of [1.2,2.4,3.6]){
    for(let i=0;i<12;i++){
      const angle=(i-5)*Math.PI/6;
      const p=offset(a,Math.sin(angle)*radius,0,Math.cos(angle)*radius);
      const {left,right,near,far}=field.bounds;
      if(p.x<left+a.r||p.x>right-a.r||p.z<near+a.r||p.z>far-a.r)continue;
      if(field.enemies.every(e=>Math.hypot(e.x-p.x,e.z-p.z)>=a.r+e.r))return {...a,...p,y:0};
    }
  }
}
function targetFor(field,id){
  if(id!==undefined)return field.enemies.find(e=>e.id===id);
  const a=field.actor;
  const dist=e=>Math.hypot(e.x-a.x,e.z-a.z);
  return field.enemies.reduce((best,e)=>!best||dist(e)<dist(best)?e:best,null);
}
function connect(run,index,target,emit){
  const {execution,id,owner,spec,ledger}=run;
  if(!ledger.contact(index,target.id))return false;
  emit({type:'strike',owner,id,execution,index,target:target.id,kind:spec.contacts[index].kind==='launch'?'projectile':spec.contacts[index].kind});
  if(spec.resources?.firstHit&&ledger.award('firstHit'))emit({type:'first-hit',id,execution,owner,grant:spec.resources.firstHit});
  return true;
}
export function basicPolicy(catalog){
  let session,stance,run,swap,residual,flights,previous,meter,dodge,team;
  function pose(r){
    if(!r)return null;
    const {motion,next,effects}=r.spec;
    const linked=motion.linked&&session.timeline.pending?.id===next&&r===run;
    const clip=linked?motion.linked:motion.primary;
    const map=motion.recoveryMap;
    const frame=map&&r.frame>=map[0][0]?map[0][1]+(r.frame-map[0][0])*(map[1][1]-map[0][1])/(map[1][0]-map[0][0]):r.frame;
    return {id:r.id,owner:r.owner,execution:r.execution,frame:r.frame,
      clip:clip.id,clipFrame:clip.offset+frame,effects,volume:r.volume,claws:clawPaths(r),rock:r.lifting,target:r.target?.id};
  }
  function update(run,a,emit){
    run.frame=a.frame;
    moveAttack(run,a.frame,session.field);
    run.volume=volumeAt(run);
    const p=run.spec.projectile;
    if(p?.trajectory==='cycloid'&&a.frame>=p.liftFrom&&a.frame<=p.launch){
      run.rock=rockPath(run,session.field);
      run.lifting=a.frame<p.launch?rockAt(run.rock,p,a.frame):null;
    }
    if(p?.launch===a.frame)flights.fire(run,session.combatTick,session.field.bounds,emit);
    if(run.spec.resources?.switchModeAt===a.frame){
      stance=stance==='melee'?'ranged':'melee';
      emit({type:'stance',stance,id:a.id,owner:a.owner,execution:a.execution});
    }
  }
  function hit(run,emit){
    const {id,spec,volume,frame,execution,owner}=run;
    if(spec.projectile)return;
    const sustained=volume?.type==='capsule';
    spec.contacts.forEach(({at,shape,emission},index)=>{
      if(emission ? !sustained||index!==volume.index : at!==frame)return;
      const end=emission?(spec.contacts[index+1]?.at??emission[1])-1:at;
      session.field.enemies.forEach((enemy,i)=>{
        if(touches(run,shape,previous[i],enemy)&&connect(run,index,enemy,emit))
          run.landed.add(index);
      });
      if(frame===end&&!run.landed.has(index))emit({type:'strike-miss',owner,id,execution,index});
    });
  }
  function select(cmd,active){
    if(cmd.type!=='attack')return ['skill','liberation','heavy'].includes(cmd.type)?cmd.type:null;
    const enhanced=meter.enhanced&&active?.id!=='enhanced.5';
    if(active?.id==='blink.success'||(!active&&dodge.success))
      return enhanced?'enhanced.3':'counter.'+stance;
    const family=enhanced?'enhanced':stance;
    const next=catalog.actions[active?.id]?.next;
    return next?.startsWith(family+'.')?next:family+'.1';
  }
  function createRun(a,inherit,body=session.field.actor){
    const {field}=session;
    body.yaw??=session.view.yaw;
    return {id:a.id,execution:a.execution,owner:a.owner,body,spec:catalog.actions[a.id],
      target:inherit??targetFor(field,session.options.targetId),ledger:new ContactLedger(),landed:new Set()};
  }
  function startOutro(t,emit){
    if(!team.waiting||residual||flights.active)return;
    const {swapId,body}=team.takeOutro();
    const a=session.timeline.detached('outro',t,'ako',swapId,emit);
    body.y=0;
    residual=createRun(a,null,body);
    residual.action=a;
    update(residual,a,emit);
  }
  function requiredEnd(spec){
    // Blink waiting contains no attack. Intro, in contrast, still owes its landing.
    if(spec.id==='blink')return 0;
    return spec.movement.landAt??spec.actionEnd;
  }
  return {
    replayId:'ako-party-v1',
    reset(s){
      session=s;stance=s.options.stance??'melee';
      if(!['melee','ranged'].includes(stance)||!party.includes(s.owner))throw RangeError('Unknown stance or owner');
      run=residual=swap=previous=null;flights=new Flights();
      meter=new Resources(catalog,s.options.resources);dodge=new DodgeBranch(s);
      team=new Party(s,meter);
    },
    resolve:select,
    reselect:(cmd,a)=>cmd.type==='attack'?select(cmd,a):cmd.id,
    eligible:id=>session.owner==='ako'&&supported(id)&&meter.ready(id),
    onEvent(e,emit){
      if(e.type==='finish'&&e.id==='intro'&&run?.execution===e.execution)land(run,session.field);
      meter.receive(e,emit);
      if(['owner','start','dodge','jump'].includes(e.type))dodge.success=false;
    },
    defense:()=>dodge.defense(run),
    neutralDodge(t,emit){session.timeline.start('blink',t,session.owner,emit)},
    cinematic(t,a){
      if(a.frame===0){
        session.field.actor.y=0;
        run=createRun(a);
      }
      run.frame=a.frame;
    },
    canEvade:()=>session.owner==='ako',
    acceptSwap(cmd){
      const owner=party[Number(cmd.type.at(-1))-1];
      if(!owner||owner===session.owner||session.dash||session.jumpAt!==null||owner==='ako'&&(residual||team.waiting))return false;
      const point=entryPoint(session.field);
      if(!point)return false;
      swap=team.request(owner,point);
      if(owner==='ako'&&swap.ready){
        swap.target=targetFor(session.field,session.options.targetId);
        if(swap.target)swap.approach=facing(session.field.actor,swap.target);
      }
      return true;
    },
    beginFrame(t,emit){
      meter.begin(t,session.combatTick,emit);

      if(residual){
        const a=residual.action;
        const frame=t-a.started;
        if(frame>=requiredEnd(residual.spec)){
          if(residual.id==='intro')land(residual,session.field);
          if(frame===residual.spec.movement.recoilEnd)moveAttack(residual,frame,session.field);
          emit({type:'finish',...a,frame,reason:'residual-end'});
          residual=null;
        }else{
          residual.action={...a,frame,phase:frame<residual.spec.actionEnd?'action':'performance',canCancel:false,canSwap:false};
          const grant=residual.spec.resources?.atFrame;
          if(grant?.frame===frame)emit({type:'resource-due',...residual.action,grant});
          session.timeline.signals(residual.action,emit);
        }
      }
      startOutro(t,emit);
    },
    afterBegin(t,emit,input){dodge.begin(t,emit,input)},
    beforeField(t,a,emit){
      const field=session.field;
      let inherit;
      if(run&&run.execution!==a?.execution){
        // Movement ending precisely at a cancel point is still owed to the old action.
        if(a&&run.frame+1===run.spec.movement.recoilEnd)moveAttack(run,run.frame+1,field);
        if(a&&(run.spec.next===a.id||run.id==='blink.success'))inherit=run.target;
        if(!session.dash&&session.jumpAt===null)run.body.y=0;
        run=null;
      }
      if(a){
        if(!run){
          run=createRun(a,inherit);
        }
        update(run,a,emit);
      }
      if(residual&&residual.frame!==residual.action.frame)update(residual,residual.action,emit);
      if(swap){
        const old=session.timeline.detach(t);
        // A final approach on the swap tick may have shifted the outgoing body.
        swap.point=entryPoint(field)??swap.point;
        if(old&&old.frame<requiredEnd(run.spec)){
          residual=run;
          residual.action={...old,canCancel:false,canSwap:false};
        }else if(old)emit({type:'finish',...old,reason:'swap'});
        run=null;
        const entry=team.commit(swap,t,emit);
        if(entry.intro){
          session.timeline.start('intro',t,'ako',emit);
          const a=session.timeline.current(t);
          run=createRun(a,swap.target);
          run.approach=swap.approach;
          update(run,a,emit);
        }
        swap=null;
        startOutro(t,emit);
      }
      const swing=r=>r&&!r.spec.projectile&&(r.volume||r.spec.contacts.some(c=>c.at===r.frame));
      if(flights.active||swing(run)||swing(residual))previous=field.enemies.map(e=>({...e}));
    },
    afterField(t,emit){
      if(dodge.after(t,run,emit)){
        const a=session.timeline.current(t);
        run=a?createRun(a,dodge.attacker):null;
        if(run)update(run,a,emit);
      }
      if(run)hit(run,emit);
      if(residual)hit(residual,emit);
      if(flights.active)flights.step(session.combatTick,session.field.enemies,previous,connect,emit);
    },
    presentation(){
      return {combat:{stance,party:team.snapshot(residual),resources:meter.snapshot(),cameraOwner:session.owner,motion:pose(run),outgoing:pose(residual),projectiles:flights.snapshot(),
        residual:residual&&{...residual.action,body:{...residual.body}}}};
    }
  };
}
