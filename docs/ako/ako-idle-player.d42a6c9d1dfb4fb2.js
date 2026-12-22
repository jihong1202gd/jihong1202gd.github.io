import { ControllerLife,IdleSession,VisibleLease,preparation,prepareImage,loadingText } from '/docs/ako/combat/reader-preparation.2526b402c4d0f7d5.js';
// Enhance the existing six storyboard entries. The static sheet remains the print fallback.
const labels=[['기본 대기','색적','안도'],['기본 대기','먼지떨이','옷매무새 정돈']];
const durations=[[60,120,120],[60,60,120]];
const fps=60, hold=5*fps;

function laneController(lane,side,sourceVfx){
  const name=side?'원거리':'근거리';
  const id=side?'range':'near';
  const lengths=durations[side];
  const session=new IdleSession(lengths,hold,fps);
  const life=new ControllerLife();
  const {start,end:total}=session;
  const sources=[...lane.querySelectorAll('.p3r3-info-row')];
  const board=document.createElement('div');
  board.setAttribute('role','group');
  board.className='idle-compare';
  board.dataset.idleSide=id;
  board.setAttribute('aria-label',name+' 대기 연기');
  board.innerHTML=`
    <div class="idle-steps" role="group" aria-label="${name} 대기 단계"></div>
    <div class="idle-evidence">
      <div class="idle-view">
        <div class="idle-bar"><span class="p3r3-axis-label">대기 애니메이션</span>
          <button type="button" class="idle-expand" aria-haspopup="dialog" aria-label="${name} 대기 애니메이션 확대">⌕ 확대</button>
        </div>
        <div class="idle-playfield">
          <button class="idle-canvas" type="button"><canvas width="410" height="180"></canvas></button>
          <div class="idle-controls">
            <button type="button" class="idle-toggle" disabled>준비 중</button>
            <input type="range" min="0" max="${total-1}" step="1" value="0" aria-label="${name} 대기 재생 위치">
            <output></output>
          </div>
        </div>
      </div>
      <div class="idle-view">
        <div class="idle-bar"><span class="p3r3-axis-label">콘티</span><strong></strong>
          <button class="idle-expand" type="button" aria-haspopup="dialog" aria-label="${name} 콘티 확대">⌕ 확대</button>
        </div>
        <button type="button" class="idle-cut" aria-haspopup="dialog"><img alt=""></button>
      </div>
    </div>`;
  const pick=selector=>board.querySelector(selector);
  const buttons=sources.map((row,i)=>{
    const button=document.createElement('button');
    button.type='button';button.className='idle-step';
    const key=Array.from(row.querySelector('.p3r3-key-cell').childNodes,node=>node.textContent).join(' ').replace(/\s+/g,' ');
    const explanation=row.querySelector('.p3r3-explain-cell').textContent.replace(/^특수 연출 [0-9]+\s*·[^.]+\.\s*/,'');
    button.innerHTML='<span><b></b><small></small></span><strong></strong><span></span>';
    button.querySelector('b').textContent=labels[side][i];
    button.querySelector('small').textContent=lengths[i]+'f';
    button.querySelector('strong').textContent=key;
    button.lastElementChild.textContent=explanation;
    life.on(button,'click',()=>seek(start[i]));
    pick('.idle-steps').append(button);
    return button;
  });
  const head=lane.querySelector('.p3r3-lane-main');
  const length=head.querySelector('b');
  const caption=document.createElement('span');caption.className='idle-vfx';
  caption.textContent=sourceVfx.textContent+'  ·  특수 연출 '+length.textContent;
  head.append(caption);
  lane.append(board);
  lane.classList.add('idle-enhanced');
  const playfield=pick('.idle-playfield'),canvas=pick('canvas'),toggle=pick('.idle-toggle');
  const screen=pick('.idle-canvas'),cut=pick('.idle-cut'),image=pick('.idle-cut img');
  const scrub=pick('input'),counter=pick('output');
  const [zoom,zoomCut]=board.querySelectorAll('.idle-expand');
  const modal=document.createElement('dialog');
  modal.className='part3-player idle-dialog';
  modal.setAttribute('aria-label',name+' 대기 애니메이션');
  modal.innerHTML='<header><strong></strong><button type="button">닫기</button></header>';
  document.body.append(modal);
  const title=modal.querySelector('strong');
  let view,step=-1,request=0;
  function paint(){
    const {position:pos,stage:current,frame}=session.sample();
    if(view){
      try{view.paint(current,frame);}
      catch{gate.invalidate();return;}
    }
    if(step!==current){
      step=current;
      board.dataset.stage=step;
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===step)));
      const original=sources[step].querySelector('button');
      const text=original.dataset.profileCaption;
      image.src=original.dataset.profileImage;
      image.alt=text;
      cut.setAttribute('aria-label',text+' 확대 보기');
      pick('.idle-bar strong').textContent=labels[side][step]+' '+lengths[step]+'f';
      title.textContent=name+' · '+labels[side][step];
    }
    board.dataset.frame=frame;
    board.dataset.position=pos;
    counter.value=(frame+1)+' / '+lengths[step]+'f';
    scrub.value=pos;
    scrub.setAttribute('aria-valuetext',labels[side][step]+' '+counter.value);

  }
  function seek(f){if(!gate.ready)return;session.seek(f,performance.now());paint();}
  function tick(time){
    if(!gate.ready||!session.playing)return;
    if(session.advance(time))paint();
    request=requestAnimationFrame(tick);
  }
  function play(on){
    const running=Boolean(on&&gate.ready&&view?.current());
    session.play(running,performance.now());
    cancelAnimationFrame(request);
    board.dataset.playing=String(running);
    if(view)toggle.textContent=running?'Ⅱ 정지':'▶ 재생';
    screen.setAttribute('aria-label',name+' 대기 애니메이션 '+(running?'일시정지':'재생'));
    if(running)request=requestAnimationFrame(tick);
  }
  const gate=preparation(life,board,{
    async prepare(current){
      const [{createIdleView}]=await Promise.all([
        import('/docs/ako/ako-idle-render.02949afd860ac4fe.js'),
        ...sources.map(row=>prepareImage(row.querySelector('img'))),
      ]);
      if(!current())return;
      const candidate=await createIdleView(canvas,id,()=>{if(current())gate.invalidate();});
      if(!current()){candidate.dispose();return;}
      view=candidate;
      const {stage,frame}=session.sample();
      candidate.paint(stage,frame);
    },
    retire(){view?.dispose();view=null;},
    display(state){
      const ready=state==='ready';
      for(const control of [...buttons,screen,toggle,scrub,zoom,zoomCut,cut])control.disabled=!ready;
      play(false);
      if(!ready)toggle.textContent=loadingText[state];
      else paint();
    },
  });
  function flip(){
    if(gate.ready)play(!session.playing);
  }
  life.on(toggle,'click',flip);life.on(screen,'click',flip);
  life.on(scrub,'input',()=>{if(gate.ready){play(false);seek(scrub.value);}else scrub.value=session.position;});
  life.on(zoom,'click',()=>{
    if(!gate.ready)return;
    play(false);modal.append(playfield);modal.showModal();lease.sync();paint();
  });
  life.on(modal.querySelector('button'),'click',()=>modal.close());
  life.on(modal,'close',()=>{zoom.parentNode.after(playfield);lease.sync();paint();zoom.focus({preventScroll:true});});
  life.on(modal,'keydown',event=>{
    if(event.code==='Space'&&event.target===modal){event.preventDefault();if(!event.repeat)flip();}
  });
  function openCut(){
    if(!gate.ready)return;
    play(false);
    const original=sources[step].querySelector('button');
    const lightbox=document.getElementById('profile-stigma-lightbox-v2');
    if(lightbox)life.on(lightbox,'close',()=>cut.focus({preventScroll:true}),{once:true});
    original.click();
  }
  life.on(zoomCut,'click',openCut);life.on(cut,'click',openCut);
  life.add(()=>modal.remove());
  const lease=new VisibleLease(life,board,{
    protectedView:()=>modal.open,
    resume:gate.resume,pause:gate.pause,release:()=>{},
  });
  life.observe(new ResizeObserver(()=>{
    if((lease.visible||modal.open)&&canvas.clientWidth&&view)paint();
  }),screen);
  paint();gate.pause();
}

const slide=document.querySelector('#slide-10.p3r3-p11');
if(slide){
  const refs=slide.querySelectorAll('.p3r3-spec-strip span');
  slide.querySelectorAll('.p3r3-lane').forEach((lane,index)=>laneController(lane,index,refs[index+2]));
  slide.classList.add('idle-live');
}
