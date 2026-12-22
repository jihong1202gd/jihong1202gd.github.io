import {advanceBody,makeBody,contact,shareHeight} from '/docs/ako/combat/space.a8dab8e00b4e75eb.js';

// One deterministic, telegraphed shot at a time per enemy. Each shot locks
// direction at the warning, then travels independently of its owner's pose.
export class Field {
  constructor({practice,bounds,enemies,actor,auto=true}){
    this.config=practice;
    this.bounds=bounds;
    this.actor=makeBody('actor',{r:practice.actorRadius,...actor,floorY:0});
    this.enemies=enemies.map(e=>makeBody(e.id,{r:.45,...e}));
    const all=[this.actor,...this.enemies];
    if(new Set(all.map(e=>e.id)).size!==all.length)throw Error('Duplicate body ID');
    for(const [i,b] of all.entries()){
      if(b.x-b.r<bounds.left||b.x+b.r>bounds.right||b.z-b.r<bounds.near||b.z+b.r>bounds.far)
        throw RangeError('Body outside arena');
      if(all.slice(i+1).some(q=>Math.hypot(q.x-b.x,q.z-b.z)<b.r+q.r-1e-9 && shareHeight(b,q)))
        throw RangeError('Overlapping starting positions');
    }
    this.auto=auto;
    this.timeline=new Map(this.enemies.map(e=>[e.id,{next:practice.openingDelay}]));
    this.shots=[];
    this.serial=0;
  }
  update(tick,previous,dash,emit,defense){
    const c=this.config;
    for(const e of this.enemies){
      const clock=this.timeline.get(e.id);
      if(e.vx||e.vz)advanceBody(e,e.vx??0,e.vz??0,[this.actor,...this.enemies],this.bounds);
      if(!this.auto || e.auto===false)continue;
      if(tick===clock.next){
        const yaw=Math.atan2(this.actor.x-e.x,this.actor.z-e.z);
        clock.aim={x:Math.sin(yaw),z:Math.cos(yaw)};
        clock.release=tick+c.windup;
        emit({type:'warning',owner:e.id,release:clock.release});
      }
      if(tick===clock.release){
        const {x,z}=clock.aim;
        const shot={id:++this.serial,owner:e.id,x:e.x+(e.r+.35)*x,z:e.z+(e.r+.35)*z,
          y:e.y+1.18,r:.43,vx:x*c.projectileSpeed,vz:z*c.projectileSpeed,born:tick};
        this.shots.push(shot);
        clock.next=null;
        clock.release=null;
        clock.aim=null;
        emit({type:'launch',owner:e.id,shot:shot.id});
      }
    }
    // A dodge replaces horizontal movement only. The undodged capsule follows
    // the same jump arc (including its landing) over this tick's sweep.
    const from=dash && {...dash.origin,y:previous.y};
    const to=dash && {...dash.origin,y:this.actor.y};
    this.shots=this.shots.filter(shot=>{
      const before={...shot};
      if(shot.born!==tick){shot.x+=shot.vx;shot.z+=shot.vz}
      const resolve=type=>{
        emit({type,owner:shot.owner,shot:shot.id});
        this.timeline.get(shot.owner).next=tick+c.attackPause;
        return false;
      };
      // Same order as Part 3: expire before both real and undodged contacts.
      const b=this.bounds;
      if(tick-shot.born>100 || shot.x<b.left-shot.r || shot.x>b.right+shot.r ||
         shot.z<b.near-shot.r || shot.z>b.far+shot.r)return resolve('miss');
      // A shot that already crossed an invulnerable body cannot hit it again
      // when recovery begins. While the same dash lasts it can still reach
      // the original footprint, e.g. when dodging toward the projectile.
      if(shot.passedDuring!==undefined && shot.passedDuring!==dash?.at)return resolve('miss');
      if(defense?.fog){
        const mist=b=>({...b,r:defense.fog});
        if(contact(before,shot,mist(shot.born===tick?this.actor:previous),mist(this.actor)))
          return resolve('mist-contact');
      }
      if(dash && contact(before,shot,shot.born===tick?to:from,to))return resolve('evade-contact');
      if(contact(before,shot,shot.born===tick?this.actor:previous,this.actor)){
        if(defense?.invulnerable)return resolve('miss');
        if(!dash)return resolve('hit');
        shot.passedDuring=dash.at;
      }
      return true;
    });
  }
  snapshot(){
    return {actor:{...this.actor},enemies:this.enemies.map(e=>({...e})),
      shots:this.shots.map(s=>({...s})),telegraphs:Array.from(this.timeline,([id,c])=>({id,...c,aim:c.aim&&{...c.aim}}))};
  }
}
