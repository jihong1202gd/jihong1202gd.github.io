import {facing,offset} from '/docs/ako/combat/strike.d84e23367bef8f75.js';

function behind(field,e){
  const b=field.actor,bounds=field.bounds;
  const a=facing(b,e),r=b.r+e.r+.15;
  for(const angle of [0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3]){
    const p=offset({...e,yaw:a+angle},0,-e.y,r);
    if(p.x-b.r<bounds.left||p.x+b.r>bounds.right||p.z-b.r<bounds.near||p.z+b.r>bounds.far)continue;
    if(field.enemies.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=q.r+b.r)){
      Object.assign(b,p);break;
    }
  }
  b.yaw=facing(b,e);
}

export class DodgeBranch {
  constructor(session){this.s=session;this.clear()}
  clear(){this.attacker=null;this.success=false}
  begin(t,emit,input){
    const {timeline}=this.s;
    const a=timeline.current(t);
    if(a?.id==='blink'&&(input.x||input.z)&&!input.commands.some(c=>c.type.startsWith('party')&&a.canSwap))
      timeline.interrupt(t,'direction',emit);
    if(this.s.events.some(e=>e.id==='blink'&&e.reason==='end'))
      timeline.start('blink.expiry',t,'ako',emit);
  }
  defense(run){
    if(run?.id==='blink.success')return {invulnerable:run.frame<18};
    if(run?.id!=='blink')return;
    const [lo,hi]=run.spec.window;
    if(run.frame>=lo&&run.frame<hi)return {fog:this.s.catalog.practice.fogRadius};
  }
  after(t,run,emit){
    const s=this.s;
    if(s.events.some(e=>e.type==='evade-contact'))this.success=true;
    if(s.events.some(e=>e.type==='hit')){
      this.clear();
      if(run?.id==='blink'){s.timeline.interrupt(t,'hit',emit);return true}
    }
    const hit=s.events.find(e=>e.type==='mist-contact');
    if(hit&&run?.id==='blink'){
      this.attacker=s.field.enemies.find(e=>e.id===hit.owner);
      const {actor}=s.field;
      actor.y=0;
      behind(s.field,this.attacker);
      s.timeline.start('blink.success',t,'ako',emit);
      emit({type:'blink-success',target:hit.owner,owner:'ako'});
      return true;
    }
    return false;
  }
}
