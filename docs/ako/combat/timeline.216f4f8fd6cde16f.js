import {IntentSlot} from '/docs/ako/combat/input.d278efbf8d37204b.js';

// Generic timeline. The injected character controller resolves action IDs and spatial hit policy.
export class Timeline {
  #slot=new IntentSlot();
  #current=null;
  #serial=0;
  #paidFor=null;
  constructor(catalog,{leadFrames=catalog.tuning.leadFrames,resolve=()=>null,eligible=()=>true,reselect=null}={}){
    if(!Number.isInteger(leadFrames)||leadFrames<0)throw new RangeError('leadFrames');
    this.catalog=catalog;
    this.lead=leadFrames;
    this.resolve=resolve;
    this.eligible=eligible;
    this.reselect=reselect;
  }
  current(tick){
    const a=this.#current;
    if(!a)return null;
    const frame=tick-a.started;
    const spec=this.catalog.actions[a.id];
    if(frame>=spec.end)return null;
    return {...a,frame,phase:frame<spec.actionEnd?'action':'performance',
      canSwap:spec.swap!==null&&frame>=spec.swap,
      canCancel:spec.cancel!==null&&frame>=spec.cancel};
  }
  get pending(){return this.#slot.value}
  clearInput(){this.#slot.clear()}
  reset(){this.clearInput();this.#current=null;this.#serial=0;this.#paidFor=null}
  interrupt(tick,reason,emit){
    const current=this.current(tick)??this.#current;
    if(current)emit({type:'finish',...current,frame:tick-current.started,reason});
    this.#current=null;
    this.clearInput();
  }
  detached(id,tick,owner,swapId,emit){
    const action={id,execution:++this.#serial,started:tick,owner,swapId};
    emit({type:'start',...action});
    return {...action,frame:0,phase:'action',canCancel:false,canSwap:false};
  }
  start(id,tick,owner,emit){
    if(!Object.hasOwn(this.catalog.actions,id))throw new RangeError('Unknown action '+id);
    if(this.#current)this.interrupt(tick,'replace',emit);
    this.#current={id,execution:++this.#serial,started:tick,owner};
    emit({type:'start',...this.#current});
  }
  // A due grant belongs to the outgoing execution, even if interrupted.
  begin(tick,emit){
    const a=this.current(tick);
    if(!a){
      if(this.#current)this.interrupt(tick,'end',emit);
      return;
    }
    const grant=this.catalog.actions[a.id].resources?.atFrame;
    if(grant?.frame===a.frame&&a.execution!==this.#paidFor){
      this.#paidFor=a.execution;
      emit({type:'resource-due',...a,grant});
    }
  }
  acceptsFromIdle(cmd){
    const id=this.resolve(cmd,null);
    return !!id&&this.eligible(id,cmd,null);
  }
  step(tick,owner,commands,emit){
    this.begin(tick,emit);
    const old=this.current(tick);
    const spec=old&&this.catalog.actions[old.id];
    // At an exact cancel/end tie, resolve a queued transition before recovery.
    const tie=old && old.frame===spec.cancel && old.frame===spec.actionEnd;
    const a=old;
    const chain=a&&(a.phase==='action'||tie)?a:null;
    const canStart=!a||a.canCancel;
    const queueFrom=spec?.reservation?.[0]??((spec?.cancel??0)-this.lead);
    const queueUntil=spec?.reservation?.[1]??spec?.cancel;
    const canQueue=a&&spec.cancel!==null&&a.frame>=queueFrom&&a.frame<queueUntil;
    for(const cmd of commands){
      if(!canStart&&!canQueue){emit({type:'blocked',input:cmd.type,reason:'window'});continue}
      const id=this.resolve(cmd,chain);
      if(!id){emit({type:'intent',input:cmd.type,seq:cmd.seq});continue}
      if(!this.eligible(id,cmd,chain)){emit({type:'blocked',input:cmd.type,reason:'condition'});continue}
      this.#slot.put({...cmd,id},a?.execution??0);
    }
    if(canStart){
      const next=this.#slot.take(a?.execution??0);
      if(next&&this.reselect)next.id=this.reselect(next,chain);
      if(next && this.eligible(next.id,next,chain))this.start(next.id,tick,owner,emit);
      else if(next)emit({type:'blocked',input:next.type,reason:'expired'});
    }
    const current=this.current(tick);
    if(!current)return;
    this.signals(current,emit);
  }
  // Transfer the existing execution without restarting or copying its input.
  detach(tick){
    const outgoing=this.current(tick);
    this.#current=null;
    this.clearInput();
    return outgoing;
  }
  signals(current,emit){
    const definition=this.catalog.actions[current.id];
    const {frame}=current;
    if(frame===definition.actionEnd)emit({type:'recovery',...current});
    definition.contacts.forEach((event,index)=>{
      if(event.at===frame)emit({type:'opportunity',...current,index,event});
    });
    for(const event of definition.events??[]){
      if(event.at===frame)emit({...current,type:event.kind,event});
    }
  }
}

// Lifetime is one execution including any projectiles still in flight.
export class ContactLedger {
  #targets=new Map();
  #awards=new Set();
  contact(index,id){
    if(!this.#targets.has(index))this.#targets.set(index,new Set());
    const targets=this.#targets.get(index);
    if(targets.has(id))return false;
    targets.add(id);
    return true;
  }
  award(kind){
    if(this.#awards.has(kind))return false;
    this.#awards.add(kind);
    return true;
  }
}

// Only original factory callbacks are eligible for automatic restoration.
// A shallow copy can still carry the word "default" after a callback changes.
const defaults=new WeakMap();
export function isDefaultPolicy(policy,catalog){
  const known=defaults.get(policy);
  return known?.catalog===catalog && known?.resolve===policy.resolve &&
    known?.eligible===policy.eligible && policy.replayId==='default' &&
    Object.getPrototypeOf(policy)===Object.prototype && Reflect.ownKeys(policy).length===3;
}

// Opt-in, data-only rule selector. Resolves an ID, never launches a visual clip.
// The host supplies mode, costs and counters in subsequent stages.
export function actionPolicy(catalog,selectFamily=()=> 'melee',eligible=()=>true){
  const replayId=arguments.length===1?'default':'custom';
  const policy={replayId,eligible,resolve({type},current){
    if(type==='attack'){
      const family=selectFamily();
      const before=current&&catalog.actions[current.id];
      if(before?.branches?.[family])return before.branches[family];
      const next=before?.next;
      return next?.startsWith(family+'.')?next:family+'.1';
    }
    return ['heavy','skill','liberation'].includes(type)?type:null;
  }};
  if(replayId==='default')defaults.set(policy,{catalog,resolve:policy.resolve,eligible});
  return policy;
}
