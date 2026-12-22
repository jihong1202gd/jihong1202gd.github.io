import { clamp, ease, mix } from '/docs/ako/geometry.e1a73757a156aaaa.js';

const clear = { bodyOpacity:1, fog:[] };

function cloud(point, kind, opacity, size, phase) {
  return {point,kind,opacity,size,phase};
}

function arrival(at, age) {
  return cloud(at,'arrival',.92*(1-ease(age/17)),mix(1.72,2.76,ease(age/14)),clamp(age/16));
}

// Presentation only. The actor, collision, and attack frames come from frameState.
export function blinkStaging(state) {
  const {p, f, actor, blink} = state;
  if(p.move !== 'blinkWait' && p.move !== 'blinkSuccess')return null;
  if(blink?.success){
    const age=f-blink.contact;
    if(age>=19)return clear;
    return {
      bodyOpacity:mix(.23,1,ease(age/9)),
      fog:[
        cloud(blink.from,'departure',.98*(1-ease(age/19)),mix(2.20,3.10,ease(age/15)),clamp(age/17)),
        arrival(blink.to,age),
      ],
    };
  }
  if(p.move === 'blinkSuccess'){
    if(f>=17)return clear;
    return {bodyOpacity:mix(.23,1,ease(f/9)),fog:[arrival(actor,f)]};
  }
  if(f<10||f>=44)return clear;
  const reveal=ease((f-30)/13);
  const swelling=ease((f-10)/11);
  return {
    bodyOpacity:f<30?0:mix(.23,1,reveal),
    fog:[cloud(actor,'mist',mix(.82,.97,swelling)*(1-ease((f-30)/14)),mix(2.10,2.95,swelling),clamp((f-10)/31))],
  };
}

