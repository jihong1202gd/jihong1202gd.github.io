import {input} from '../../ako-01a27a39/ako-visualization/runtime/input.js';

export function connect(life,game,dialog,{send,start,stop,reset}){
  const slot=game.parentElement,launch=game.querySelector('.lab-launch'),stick=game.querySelector('.lab-stick');
  const contacts=new Map();
  let locked=false, running=false;
  const touch=()=>game.classList.contains('touch');
  const rotate=(x,y)=>touch()&&matchMedia('(orientation:portrait)').matches?[y,-x]:[x,y];
  function clear(){
    contacts.clear();stick.style.removeProperty('--dx');stick.style.removeProperty('--dy');
  }
  function close(){
    if(!running)return;
    running=false;clear();stop();locked=false;
    if(document.pointerLockElement===game)document.exitPointerLock();
    game.classList.remove('locked','playing');
    dialog.close();slot.append(game);launch.hidden=false;
    launch.focus({preventScroll:true});
  }
  life.on(game,'click',e=>{
    if(running||launch.disabled)return;
    running=true;
    const mobile=e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches;
    game.classList.toggle('touch',mobile);
    game.classList.add('playing');launch.hidden=true;
    game.querySelector('[data-reset]').textContent=mobile?'초기화':'초기화 · T';
    game.querySelector('[data-close]').textContent=mobile?'나가기':'나가기 · Esc';
    dialog.append(game);dialog.showModal();game.focus({preventScroll:true});
    if(!mobile)game.requestPointerLock?.()?.catch(()=>{});
    start();
  });
  life.on(dialog,'cancel',e=>{e.preventDefault();close()});
  life.on(dialog,'close',()=>{if(!dialog.open)close()});
  life.on(window,'blur',close);
  life.on(document,'pointerlockchange',()=>{
    if(!running)return;
    if(document.pointerLockElement===game){locked=true;game.classList.add('locked')}
    else if(locked)close();
  });
  function key(e){
    if(!running||e.ctrlKey||e.altKey||e.metaKey)return false;
    if(!/^(Key[WASDERT]|Digit[123]|Space|ShiftLeft|ShiftRight|Escape)$/.test(e.code))return false;
    e.preventDefault();
    if(!e.repeat){
      if(e.code==='Escape')close();
      else if(e.code==='KeyT'){clear();reset()}
      else send('key',e.code,true,e.timeStamp);
    }
    return true;
  }
  life.add(input.bind('combat',key));
  life.on(game,'keydown',e=>{if(!e.defaultPrevented)key(e)});
  life.on(document,'keyup',e=>{if(running)send('key',e.code,false,e.timeStamp)},true);
  life.on(game,'contextmenu',e=>e.preventDefault());
  function pointer(e,phase){
    if(!running)return;
    const id=e.pointerId,at=e.timeStamp;
    let p=contacts.get(id);
    if(phase==='down'){
      const b=locked?null:e.target.closest('button');
      if(b?.hasAttribute('data-close')){close();return}
      if(b?.hasAttribute('data-reset')){clear();reset();return}
      const name=b?.dataset.key;
      if(e.pointerType==='mouse'&&!name)return;
      p={key:name??'look',x:e.clientX,y:e.clientY};
      contacts.set(id,p);game.setPointerCapture(id);
    }
    if(!p)return;
    let x=0,z=0;
    if(p.key==='look'){
      const [dx,dy]=rotate(e.clientX-p.x,e.clientY-p.y);
      x=-dx*3.4/game.clientWidth;z=dy*3/game.clientHeight;
      p.x=e.clientX;p.y=e.clientY;
    }else if(p.key==='stick'){
      const r=stick.getBoundingClientRect();
      const [dx,dy]=rotate(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
      const scale=phase==='up'||phase==='cancel'?0:1/Math.max(1,r.width*.42,Math.hypot(dx,dy));
      x=-dx*scale;z=-dy*scale;
      stick.style.setProperty('--dx',-x*74+'%');stick.style.setProperty('--dy',-z*74+'%');
    }else if(phase==='move')return;
    send('touch',id,p.key,phase,at,x,z);
    if(phase==='up'||phase==='cancel')contacts.delete(id);
  }
  for(const phase of ['down','move','up','cancel'])life.on(game,'pointer'+phase,e=>pointer(e,phase));
  life.on(game,'lostpointercapture',e=>pointer(e,'cancel'));
  life.on(game,'mousedown',e=>{
    if(running&&!touch()&&(locked||!e.target.closest('button')))send('mouse',e.button,true,e.timeStamp);
  });
  life.on(window,'mouseup',e=>{if(running&&!touch())send('mouse',e.button,false,e.timeStamp)});
  life.on(game,'mousemove',e=>{
    if(running&&!touch()&&(locked||!e.target.closest('button')))send('look',-e.movementX*.003,e.movementY*.004,e.timeStamp);
  });
  return close;
}
