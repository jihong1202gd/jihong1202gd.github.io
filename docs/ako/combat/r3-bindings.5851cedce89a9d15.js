import {partyFrame} from '/docs/ako/combat/party-view.44cf5cf17b2cddc2.js';

// Inject the current reader's instances. Never import a case-specific release path.
export function planForCombat(catalog,motionPlan){
  const byName=new Map([...motionPlan.forScope('all')].map(([slot,id])=>[id,slot]));
  const clips=new Set(['idle-near','idle-far-acting']),pages=new Set();
  for(const spec of Object.values(catalog.actions)){
    if(!spec.motion)continue;
    pages.add(spec.internal);
    for(const clip of Object.values(spec.motion))if(clip.id)clips.add(clip.id);
  }
  const slots=[...clips].map(id=>{
    if(!byName.has(id))throw Error('Missing R3 motion '+id);
    return byName.get(id);
  });
  return {slots,effectPages:[...pages],swap:true};
}

// One preparation per active generation. The existing reader owns byte retries,
// decoded resources and their lifetime. This adapter only leases an instance.
export async function prepareCombat(catalog,{characters,effectResources:fx}){
  const scope=planForCombat(catalog,characters.plan);
  const ids=characters.plan.forScope(scope);
  const slots=new Map([...ids].map(([slot,id])=>[id,slot]));
  const effects=fx.catalog.forPage(scope);
  const [actor,forms,melee,studio,...items]=await Promise.all([
    characters.prepare(scope),fx.forms(),fx.melee(scope.effectPages.find(p=>p>=21&&p<=25)),
    fx.studio(scope.effectPages.find(p=>p===20)),
    ...effects.map(({type,id})=>type==='model'?fx.model(id):fx.texture(id))
  ]);
  if([forms,melee,studio,...items].some(item=>item==null))throw Error('Incomplete combat assets');
  return {scope,create(){
    const avatar=actor.create();
    let release;
    try{
      for(const a of Object.values(catalog.actions)){
        if(!a.motion||!scope.effectPages.includes(a.internal))continue;
        for(const [kind,clip] of Object.entries(a.motion)){
          if(!clip.id)continue;
          const last=clip.offset+(kind==='linked'?a.cancel:a.motion.recoveryMap?.at(-1)[1]??a.end);
          if(last>Math.round(avatar.player.clips.get(slots.get(clip.id)).duration*60))
            throw Error('Truncated pose '+clip.id);
        }
      }
      release=fx.retain(forms,melee,studio,...items);
    }catch(e){avatar.dispose();throw e}
    const assets=new Map(effects.map(({id},i)=>[id,items[i]]));
    let disposed=false;
    return {
      avatar,assets,forms,melee,studio,scope,slots,party:null,
      sample(state){
        if(disposed)throw Error('Closed combat instance');
        this.party=partyFrame(state);
        const {motion,outgoing,stance}=state.combat;
        const pose=motion??outgoing;
        avatar.root.visible=state.owner==='ako'||!!outgoing;
        if(!avatar.root.visible)return;
        const slot=slots.get(pose?.clip??(stance==='melee'?'idle-near':'idle-far-acting'));
        const time=pose?pose.clipFrame/60:(state.tick/60)%avatar.player.clips.get(slot).duration;
        avatar.player.sample(slot,time);
      },
      dispose(){
        if(disposed)return;
        disposed=true;
        try{avatar.dispose()}finally{release()}
      }
    };
  }};
}
