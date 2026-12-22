import {stomp} from '/docs/ako/combat/intro.d8bc198751345127.js';
import {advanceBody} from '/docs/ako/combat/space.a8dab8e00b4e75eb.js';
import {facing} from '/docs/ako/combat/strike.d84e23367bef8f75.js';
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
const delta=(t,start,end)=>ease((t-start)/(end-start))-ease((t-1-start)/(end-start));
export function moveAttack(run,frame,field){
  const {body,target,spec:{movement:m}}=run;
  if(m.kind==='stomp')return stomp(run,frame,field);
  if(m.kind==='outro')return;
  if(target && (frame===0 || frame<=(m.trackUntil??run.spec.projectile?.launch??m.advanceStart)))
    body.yaw=facing(body,target);
  if(frame===m.advanceStart){
    run.advance=m.lockRadius && (!target||Math.hypot(target.x-body.x,target.z-body.z)>m.lockRadius)?0:m.advance;
    run.heading=body.yaw;
  }
  const move=(amount,yaw)=>{
    if(amount)advanceBody(body,amount*Math.sin(yaw),amount*Math.cos(yaw),field.enemies,field.bounds);
  };
  if(run.advance)move(run.advance*delta(frame,m.advanceStart,m.advanceEnd),run.heading);
  if(m.kind==='beam'){
    const up=m.recoilFullAt-m.recoilFrom,hold=m.recoilFadeAt-m.recoilFullAt,down=m.recoilEnd-m.recoilFadeAt;
    const impulse=f=>{
      const n=Math.max(0,Math.min(f,m.recoilEnd)-m.recoilFrom),fade=Math.max(0,n-up-hold);
      const area=n<up?n*n/(2*up):n-up/2-fade*fade/(2*down);
      return area/(up/2+hold+down/2);
    };
    move(-m.recoil*(impulse(frame)-impulse(frame-1)),body.yaw);
    body.y=m.lift*ease(frame/m.liftBy)*(1-ease((frame-m.recoilFullAt)/(m.recoilEnd-m.recoilFullAt)));
  }
  if(m.kind==='boulder')move(-m.retreat*delta(frame,0,m.advanceStart),body.yaw);
  if(m.kind==='blinkWait')move(-m.retreat*delta(frame,0,m.retreatEnd),body.yaw);
  if(m.liftFrames)body.y=frame>=m.liftFrames?0:m.lift*Math.sin(Math.PI*frame/m.liftFrames);
  if(m.kind==='bomb'){
    body.y=(.8+.4*ease(frame/12))*(1-ease((frame-61)/11));
    if(frame===m.recoilFrom)run.recoilYaw=body.yaw;
    move(-m.recoil*delta(frame,m.recoilFrom,m.recoilEnd),run.recoilYaw);
  }
}
