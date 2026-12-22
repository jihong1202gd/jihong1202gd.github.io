import {offset,facing} from '/docs/ako/combat/strike.d84e23367bef8f75.js';
const ease=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u)};
const free=(p,r,field)=>{
  const {left,right,near,far}=field.bounds;
  return p.x>=left+r&&p.x<=right-r&&p.z>=near+r&&p.z<=far-r&&
    field.enemies.every(e=>Math.hypot(e.x-p.x,e.z-p.z)>=e.r+r-1e-9);
};

// At 25f lock the contact point. Turning never reads a future enemy position.
export function stomp(run,f,field){
  const {target,body,spec}=run;
  if(!target)return;
  const impact=spec.contacts[0].at;
  if(f<=impact){
    run.safe??={x:body.x,y:0,z:body.z};
    run.approach??=facing(body,target);
    const group=field.enemies.reduce((pt,e)=>({x:pt.x+e.x-target.x,z:pt.z+e.z-target.z}),{x:0,z:0});
    const yaw=Math.hypot(group.x,group.z)<1e-7?run.approach:Math.atan2(group.x,group.z);
    run.anchor={x:target.x,y:target.y,z:target.z,yaw};
    run.top=target.y+target.h;
    Object.assign(body,run.anchor,{y:run.top+1-ease(f/impact)});
    return;
  }
  const {turnAt,landAt}=spec.movement;
  if(f>=landAt){if(f===landAt)land(run,field);return}
  const u=ease((f-turnAt)/(landAt-turnAt));
  const p=landingPoint(run,field);
  body.x=run.anchor.x+(p.x-run.anchor.x)*u;
  body.z=run.anchor.z+(p.z-run.anchor.z)*u;
  body.y=run.top*(1-u);
}

function landingPoint(run,field){
  const {anchor,body,spec}=run;
  // Try the prescribed retreat first. Near a wall or a large monster use
  // the closest available direction, then extend beyond its capsule.
  for(const d of [spec.movement.retreat,Math.max(spec.movement.retreat,run.target.r+body.r+.05),2.8,4,6]){
    for(let i=0;i<24;i++){
      const yaw=anchor.yaw+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12;
      const p=offset({...anchor,y:0,yaw},0,0,-d);
      if(free(p,body.r,field))return p;
    }
  }
  if(free(run.safe,body.r,field))return run.safe;
  // The previous pilot's location may have filled since the swap.
  const {left,right,near,far}=field.bounds;
  for(let z=near+body.r;z<=far-body.r;z+=body.r){
    for(let x=left+body.r;x<=right-body.r;x+=body.r){
      if(free({x,z},body.r,field))return {x,y:0,z};
    }
  }
  throw RangeError('No safe intro landing');
}

// A cancel before landing (including E at 31f) must never start inside the target.
export function land(run,field){
  if(!run.anchor||run.landedIntro)return;
  const p=landingPoint(run,field);
  Object.assign(run.body,p,{yaw:facing(p,run.anchor)});
  run.landedIntro=true;
}
