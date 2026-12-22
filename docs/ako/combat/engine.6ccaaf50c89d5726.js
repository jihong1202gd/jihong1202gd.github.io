import {InputPort} from '/docs/ako/combat/input.d278efbf8d37204b.js';
import {due} from '/docs/ako/combat/clock.553928d9251ab394.js';
import {Timeline} from '/docs/ako/combat/timeline.216f4f8fd6cde16f.js';
import {Field} from '/docs/ako/combat/field.7ab2267c9d7de2b5.js';
import {advanceBody} from '/docs/ako/combat/space.a8dab8e00b4e75eb.js';
import {encodeReplay,resolveReplayPolicy,decisionTrace} from '/docs/ako/combat/recording.6b1c45428def12b3.js';

const arena={left:-10,right:10,near:-3.8,far:16.8};
const empty={x:0,z:0,yaw:0,pitch:0,commands:[]};
// Preserve the winning command even when an earlier request was rejected.
const inputEdge=({at,seq})=>({at,seq});
const freeze=value=>{
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

// Mode/skill rules are provided by the character. The engine never picks a
// forced rotation, infers a hit from an animation, or calculates damage.
export class CombatSession {
  constructor(catalog,options={},policy={}){
    this.catalog=freeze(catalog);
    this.options=freeze(structuredClone({auto:true,enemies:[{id:'A',z:4.2}],actor:{},...options,
      bounds:{...arena,...options.bounds}}));
    this.policy=policy;
    this.timeline=new Timeline(catalog,{...policy,leadFrames:options.leadFrames});
    this.reset();
  }
  reset(){
    this.tick=0;
    this.combatTick=0;
    this.view={yaw:0,pitch:0};
    this.timeline.reset();
    const c=this.catalog.practice;
    this.field=new Field({...this.options,practice:c});
    this.charges=c.maxDodgeStacks;
    this.rechargeAt=null;
    this.flashUntil=0;
    this.dash=null;
    this.jumpAt=null;
    this.paused=false;
    this.events=[];
    this.owner=this.options.owner??'ako';
    this.record=[];
    this.policy.reset?.(this);
  }
  suspend(){
    if(this.options.record&&!this.paused)this.record.push({control:'pause'});
    this.paused=true;
    this.timeline.clearInput();
  }
  resume(){
    if(this.options.record&&this.paused)this.record.push({control:'resume'});
    this.paused=false;
  }
  // Called only after a character policy accepts an actual change of owner.
  releaseInput(){this.timeline.clearInput()}
  snapshot(){
    return freeze({tick:this.tick-1,owner:this.owner,view:{...this.view},...this.field.snapshot(),
      ...this.policy.presentation?.(),combatTick:this.combatTick,action:this.timeline.current(this.tick-1),pending:this.timeline.pending,
      charges:this.charges,rechargeAt:this.rechargeAt,jumpAt:this.jumpAt,
      dash:this.dash&&{...this.dash},flashUntil:this.flashUntil,events:this.events.slice()});
  }
  #commit(){
    const state=this.snapshot();
    if(this.options.record){
      const packet=this.record.at(-1);
      const result=decisionTrace(state,packet);
      if(result!==undefined)packet.result=result;
    }
    return state;
  }
  step(packet={}){
    if(this.paused)return this.snapshot();
    const input={...empty,...this.view,...packet};
    if(!Number.isFinite(input.x)||!Number.isFinite(input.z)||!Number.isFinite(input.yaw)||!Number.isFinite(input.pitch)||!Array.isArray(input.commands))
      throw TypeError('Invalid input');
    if(this.options.record){
      const {x,z,yaw,pitch,commands}=input;
      this.record.push(structuredClone({x,z,yaw,pitch,commands}));
    }
    // Suspend before committing any part of a tick. Resume at this same boundary.
    if(input.commands.some(cmd=>cmd.type==='exit')){
      this.paused=true;
      this.releaseInput();
      this.events=[{type:'exit',tick:this.tick}];
      return this.#commit();
    }
    this.view={yaw:input.yaw,pitch:input.pitch};
    const t=this.tick,world=this.combatTick,c=this.catalog.practice, body=this.field.actor;
    const previous={...body};
    const length=Math.hypot(input.x,input.z);
    const x=input.x/Math.max(1,length),z=input.z/Math.max(1,length);
    this.events=[];
    const emit=e=>{
      const event={...e,tick:t};
      this.events.push(event);
      this.policy.onEvent?.(event,emit);
    };
    this.policy.beginFrame?.(t,emit,input);
    this.timeline.begin(t,emit);
    this.policy.afterBegin?.(t,emit,input);
    const wait=Math.round(c.dodgeRechargeMs*c.practiceFps/1000);
    const active=this.timeline.current(t);
    const frozen=active && active.frame<this.catalog.actions[active.id].end &&
      this.catalog.actions[active.id].flags?.includes('stop-world');
    if(!frozen && world===this.rechargeAt){
      this.charges++;
      this.rechargeAt=this.charges<c.maxDodgeStacks?world+wait:null;
      emit({type:'recharge',count:this.charges});
    }
    if(this.dash && t>=this.dash.at+c.ordinaryDodgeFrames)this.dash=null;
    if(this.jumpAt!==null && t>=this.jumpAt+c.jumpFrames){
      this.jumpAt=null;
      body.y=0;
      emit({type:'land'});
    }
    const intents=[];
    let interrupted=false,swapped=false;
    const isSwap=cmd=>/^party[123]$/.test(cmd.type);
    const commands=active?.id==='blink' && active.canSwap && input.commands.some(isSwap)
      ? [...input.commands.filter(isSwap),...input.commands.filter(cmd=>!isSwap(cmd))]
      : input.commands;
    for(const cmd of commands){
      if(interrupted||frozen)continue;
      if(cmd.type==='jump'){
        if(this.jumpAt===null&&!this.dash&&!active&&!intents.some(i=>this.timeline.acceptsFromIdle(i))){
          this.jumpAt=t;
          emit({type:'jump'});
        }else emit({type:'blocked',input:'jump',reason:'busy'});
      } else if(cmd.type==='evade'){
        const active=this.timeline.current(t);
        if(!this.charges || this.dash||this.catalog.actions[active?.id]?.flags?.includes('uncancellable')||this.policy.canEvade?.(active)===false){
          emit({type:'blocked',input:'evade'});continue;
        }
        this.charges--;
        this.rechargeAt??=world+wait;
        this.timeline.interrupt(t,'evade',emit);
        const dir=cmd.direction??{x,z};
        const moving=Math.hypot(dir.x,dir.z)>0;
        if(moving||this.jumpAt!==null){
          const yaw=moving?Math.atan2(dir.x,dir.z):body.yaw??0;
          this.dash={at:t,yaw,origin:{...body}};
          emit({type:'dodge',edge:inputEdge(cmd)});
        }else{
          this.policy.neutralDodge?.(t,emit);
          emit({type:'blink-request',edge:inputEdge(cmd)});
        }
        interrupted=true;
      } else if(isSwap(cmd)){
        const active=this.timeline.current(t);
        const open=!active||active.canSwap;
        emit({type:'swap-request',slot:Number(cmd.type.at(-1)),open});
        if(open&&this.policy.acceptSwap?.(cmd,active)){
          this.releaseInput();
          swapped=true;
          emit({type:'swap-accepted',edge:inputEdge(cmd)});
          interrupted=true;
        }
      } else if(!this.dash && this.jumpAt===null)intents.push(cmd);
      else emit({type:'blocked',input:cmd.type,reason:'air-or-dodge'});
    }
    this.timeline.step(t,this.owner,interrupted?[]:intents,emit);
    const playing=this.timeline.current(t);
    if(playing&&this.catalog.actions[playing.id].flags?.includes('stop-world')){
      this.policy.cinematic?.(t,playing,emit);
      this.tick++;
      return this.#commit();
    }
    if(this.jumpAt!==null)body.y=c.jumpHeight*Math.sin(Math.PI*(t-this.jumpAt)/c.jumpFrames);
    if(this.dash){
      const ease=v=>v*v*(3-2*v);
      const n=t-this.dash.at, frames=c.ordinaryDodgeFrames;
      const distance=1.35*(ease((n+1)/frames)-ease(n/frames));
      body.yaw=this.dash.yaw;
      advanceBody(body,Math.sin(body.yaw)*distance,Math.cos(body.yaw)*distance,this.field.enemies,this.field.bounds);
    }else if(length&&!swapped&&!this.timeline.current(t)){
      body.yaw=Math.atan2(x,z);
      advanceBody(body,x*c.walkStep,z*c.walkStep,this.field.enemies,this.field.bounds);
    }
    this.policy.beforeField?.(t,playing,emit);
    // A replacement character did not sweep through the gap between appearances.
    this.field.update(world,this.field.actor===body?previous:{...this.field.actor},this.dash,emit,this.policy.defense?.());
    this.policy.afterField?.(t,emit);
    if(this.events.some(e=>e.type==='hit'))this.flashUntil=world+c.hitFlashDuration;
    this.combatTick++;
    this.tick++;
    return this.#commit();
  }
  exportReplay(){
    if(!this.options.record)throw Error('Replay capture disabled');
    return encodeReplay(this.catalog,this.options,this.record,this.policy);
  }
}

export function replay(catalog,log,policy,observe=()=>{}){
  policy=resolveReplayPolicy(catalog,log,policy);
  const game=new CombatSession(catalog,{...log.options,record:false},policy);
  for(const packet of log.packets){
    if(packet.control==='pause'){game.suspend();continue}
    if(packet.control==='resume'){game.resume();continue}
    const state=game.step(packet);
    if(decisionTrace(state,packet)!==packet.result)
      throw Error('Replay decision mismatch at tick '+state.tick);
    observe(state);
  }
  return game.snapshot();
}

// Clock time is supplied by the host. Drain timestamped inputs at tick boundaries.
// Catch-up work is bounded per call. Outstanding ticks are never silently skipped.
export class PracticeDriver {
  constructor(session,port=new InputPort(session.catalog.tuning),maxSteps=6){
    if(!Number.isInteger(maxSteps)||maxSteps<1)throw RangeError('maxSteps');
    this.session=session;
    this.input=port;
    this.fps=session.catalog.practice.practiceFps;
    this.maxSteps=maxSteps;
    this.origin=null;
  }
  advance(ms,observe=()=>{}){
    if(!Number.isFinite(ms))throw RangeError('Time');
    if(this.session.paused)return 0;
    this.origin??=ms-this.session.tick*1000/this.fps;
    let n=0;
    while(n<this.maxSteps && !this.session.paused){
      const at=this.origin+this.session.tick*1000/this.fps;
      if(!due(at,ms))break;
      // Keep the original simulation tick and commit only once. A short
      // release that arrives one callback late must not follow a published heavy.
      if(!due(at+1000/this.fps,ms) && this.input.pendingHold?.(at))break;
      const state=this.session.step(this.input.drain(at));
      for(const event of state.events){
        if(event.type==='swap-accepted')this.input.releaseOwner(event.edge);
        if(event.type==='dodge'||event.type==='blink-request')this.input.cancelAttack(event.edge);
      }
      if(this.session.catalog.actions[state.action?.id]?.flags?.includes('stop-world'))this.input.cancelAttack();
      if(this.session.paused)this.input.suspend();
      observe(state);
      n++;
    }
    return n;
  }
  pause(){this.session.suspend();this.input.suspend();this.origin=null}
  resume(){this.input.resume(this.session.view);this.session.resume();this.origin=null}
  reset(){this.session.reset();this.input.reset();this.origin=null}
}
