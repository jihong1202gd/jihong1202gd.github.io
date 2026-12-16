import {StoryboardBuffer} from '../../ako-01a27a39/ako-visualization/runtime/storyboard-buffer.js';
import {planForRoute} from '../../ako-01a27a39/ako-visualization/runtime/route-plan.js';
import { portfolioCopy } from '../../ako-01a27a39/ako-visualization/pages-data.js?v=01a21ca5';
import { clamp, ease, blinkShotFrame } from '../../ako-01a27a39/ako-visualization/geometry.js?v=01a2253f';
import { catalog, FrameSource, repeatsPitchCuts, eventsFor, blinkChainPhase } from '../../ako-01a27a39/ako-visualization/frame-source.js';
import { PlaybackSession } from './playback-session.js';
import { FramePresenter } from '../../ako-01a27a39/ako-visualization/frame-presenter.js';
import { createDiagramPresenter } from '../../ako-01a27a39/ako-visualization/diagram-presenter.js';
import {createSurface} from './runtime/cycle-surface.js';

export function mountStoryboard(root,initialPage,shared,go,services={}) {
const source=services.source??new FrameSource(services.catalog??catalog);
const ui=new PlaybackSession(source);
const listeners=new AbortController();
const {signal}=listeners;
// Keep permanent controls attached while a renderer is suspended. Dispose
// removes them as a group, including the document's circuit-to-cycle link.
const listen=(node,type,handler,options={})=>node?.addEventListener(type,handler,{...options,signal});
let scene,disposed=false;
const prefix='visual-'+initialPage+'-';
const identify=(node,id)=>{
  node.dataset.akoRef=id;
  node.id=prefix+id;
  return node;
};
function asset(path){
  const contiRoot='assets/conti/';
  const portraitRoot='assets/portraits/';
  let file=path;
  if(path.startsWith(contiRoot)){
    const image=path.slice(contiRoot.length);
    const folder=image.startsWith('page-19-cut-')?'page-19/':'';
    file='../../cb0ad69efedd26f2/conti/'+folder+image;
  }else if(path.startsWith(portraitRoot)){
    file='../../ako-01a27a39/assets/ako-balance/images/'+path.slice(portraitRoot.length);
  }
  return new URL(file,import.meta.url).href;
}
const boardBuffer=new StoryboardBuffer(asset);
const roleSelector=selector=>selector.replace(/#([\w-]+)/g,'[data-ako-ref="$1"]');
const cycleKinds=[{id:'melee',title:'근거리'},{id:'ranged',title:'원거리'}];
let cycleKind=cycleKinds[0].id;


const $=id=>root.querySelector('[data-ako-ref="'+id+'"]');
const query=selector=>root.querySelector(roleSelector(selector));
const all=selector=>[...root.querySelectorAll(roleSelector(selector))];
const panel = $('diagramPanel'), canvas=$('diagram');
const motion=$('motion');

const diagramHome=panel.parentElement, diagramDialog=$('diagramDialog'), diagramZoom=$('diagramZoom');
let diagramOpener=diagramZoom;
const gameView=$('gameView'), motionZoom=$('motionZoom');
const imageDialog=$('imageDialog'), largeImage=$('largeImage');
const zoomPrevCut=$('zoomPrevCut'), zoomNextCut=$('zoomNextCut');
let active=false,animationFrame;
// Keep the active storyboard, HUD, and diagram on separate paint layers.
// Reserve no layers for suspended pages and restore any existing hints.
const hints=new Map();
function paintLayers(visible){
  if(visible){
    for(const layer of root.querySelectorAll('.conti-strip,.mobile-hud,.diagram-screen,.timeline-area,.spec-content')){
      if(hints.has(layer)||layer.style.willChange)continue;
      hints.set(layer,layer.style.willChange);
      layer.style.willChange='transform';
    }
  }else{
    for(const [node,old] of hints)if(node.style.willChange==='transform')node.style.willChange=old;
    hints.clear();
  }
}
const assign=(node,key,value)=>{if(node[key]!==value)node[key]=value;};
function attr(node,key,value){
  if(node.getAttribute(key)!==value)node.setAttribute(key,value);
}
const surface=createSurface(motion,initialPage,available=>{
  gameView.hidden=motionZoom.hidden=!available;
  motionFallback.hidden=available;
  resize();
},services.openScene);
surface.preview=()=>ui.sample();
const font=getComputedStyle(root).fontFamily;

const tabs=query('[role=tablist]'), track=query('.time-track'), timeLine=query('.time-line');
const modePanel=$('cycleViews')??panel;
const cutStrip=query('.conti-strip'), cutSequence=query('.cut-sequence'), cycleHits=query('#cycleHits'), cycleSteps=query('#cycleSteps'), cycleReplay=query('#cycleReplay');
const specs=$('specList'), specPreview=$('specPreview');
const branchNavigation=query('.branch-navigation');
const processHead=query('.process-head');
tabs.classList.add('replay-choices');
const sliders=[$('playerScrub'),$('scrub'),$('scrub3d')];

function make(tag,cls='',value=''){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(value)node.textContent=value;
  return node;
}
const blinkComparisonCopy={
  14:[
    {
      pose:'미간을 찌푸리고 아래를 내려다봅니다.',
      lines:[['선행','“더러운 손으로…”'],['성공','“저리 꺼져!!”'],['미피격','“…만지지 마.”']],
    },
    {
      pose:'어깨를 움츠리고 몸을 떱니다.',
      lines:[['선행','“꺄아악~!!”'],['성공','“여깄지롱~♡”'],['미피격','“…무서워요~”']],
    },
  ],
  16:[
    {title:'14-A 경멸 → 짜증',pose:'덫에 걸리지 않은 적을 보며 짜증을 드러냅니다.',
      lines:[['35f','“아… 왜 안 걸리냐고!”']]},
    {title:'14-B 두려움 → 안도',pose:'겁먹은 연기를 풀고 안도하는 모습을 보입니다.',
      lines:[['35f','“휴… 잘 버텼어요, 주인님!”']]},
  ],
};

function addBlinkComparison(page,wrapper){
  const waiting=page===14;
  let comparison=$('blinkComparison');
  if(!comparison){
    comparison=make('div','blink-comparison');
    identify(comparison,'blinkComparison');
    const copy=blinkComparisonCopy[page];
    const condition=waiting?'진입 시 A/B를 50:50으로 한 번 결정 · 성공 또는 만료까지 유지':
      '14쪽에서 정한 A/B를 이어받아 종결';
    comparison.append(make('p','blink-comparison-condition',condition));
    comparison.append(tabs);
    const cards=make('div','blink-comparison-branches');
    for(const branch of copy){
      const card=make('div','blink-comparison-branch');
      card.append(make('p','blink-comparison-pose',branch.pose));
      const lines=make('dl','blink-comparison-lines');
      for(const [label,quote] of branch.lines)lines.append(make('dt','',label),make('dd','',quote));
      card.append(lines);
      cards.append(card);
    }
    comparison.append(cards);
    wrapper.replaceChildren(comparison);
    const summary=query('.detail-spec');
    if(waiting){
      summary.append(branchNavigation);
      const control=make('label','blink-swap-toggle');
      const input=make('input');
      identify(input,'blinkSwapToggle');
      input.type='checkbox';
      listen(input,'change',()=>{
        const id=ui.mode.branch===0?'branchA':'branchB';
        setMode(input.checked?'swap'+id:id,false,false);
      });
      control.append(input,document.createTextNode('10f 교대'));
      $('blinkAttackControl').before(control);
    }else{
      const summaryLine=make('p','blink-expiry-summary',
        '15f 캔슬 · 15–35f 무기 재결합 → 70f 모션 전환 → 90f 전투 대기');
      summary.append(summaryLine);
    }
    identify(specPreview,'specPreview');
    $('specSummaryLabel').textContent=waiting?'대기 결과':'공통 복귀';
  }
  wrapper.hidden=false;
  $('intentLabel').textContent=waiting?'대기 감정선':'이어받은 감정선';
  tabs.setAttribute('aria-label','감정선 재생');
}

function selectBlinkBranch(id){
  const swap=ui.p.page===14&&ui.mode.swap!==undefined;
  setMode(swap?'swap'+id:id,true,false);
}

function updateBlinkComparison(){
  const comparison=$('blinkComparison');
  if(comparison)comparison.dataset.selected=ui.mode.branch===0?'A':'B';
  const toggle=$('blinkSwapToggle');
  if(toggle)toggle.checked=ui.mode.swap!==undefined;
}

function markBlinkOutcome(state){
  const outcome=state.blink?.success?15:state.f>=state.p.end?16:null;
  for(const option of branchNavigation.children){
    if(Number(option.dataset.destination)===outcome)option.setAttribute('aria-current','step');
    else option.removeAttribute('aria-current');
  }
}


const motionFallback=make('div','motion-fallback');
const motionNotice=make('p','','3D 동작 화면을 불러올 수 없습니다.');
motionNotice.setAttribute('role','status');
const fallbackDiagram=make('button','', '탑뷰 도표 확대');
fallbackDiagram.type='button';
fallbackDiagram.setAttribute('aria-haspopup','dialog');
fallbackDiagram.setAttribute('aria-controls',diagramDialog.id);
motionFallback.append(motionNotice,fallbackDiagram);
motionFallback.hidden=true;
$('motionStage').append(motionFallback);

let carryBranch=shared.blinkBranch;
let successLeadBranch=shared.blinkBranch;
const blinkAttackPath=$('blinkAttackPath');
const liberationDirection=[[{"label":"카메라","text":"정면에서 얼굴과 어깨를 담는 클로즈업"},{"label":"액션","text":"윙크하며 애교를 부리고, 눈 옆으로 작은 하트를 날림"}],[{"label":"카메라","text":"상반신과 촛대를 함께 담도록 빠르게 줌아웃"},{"label":"액션","text":"왼손으로 증폭기를 잡아채며 촛대 둘레에 핏빛 안개가 퍼짐"}],[{"label":"카메라","text":"턴을 따라 우측으로 이동하며 전신과 바닥을 담음"},{"label":"액션","text":"양손으로 촛대를 들고 턴. 쟁반의 피가 넘쳐 바닥에 고임"}],[{"label":"카메라","text":"후면 사선 전신 샷. 아우라를 담고 기본 시점으로 복귀"},{"label":"액션","text":"포효와 함께 핏빛 아우라를 펼치며 “피의 안개”로 전환"}]];
const diagram=createDiagramPresenter({canvas,panel,font,$,query,markBlinkOutcome,
  trace:(...args)=>surface.motionTrace(...args)});
const diagramCue=diagram.cue;
const presenter=new FramePresenter({motion:()=>surface.available?surface:null,diagram,
  hud:showHud,storyboard:showStoryboard,specs:showSpecs,timeline:showTimeline});

function cutFormat(page){
  return page===29?'cutscene':[30,31,32].includes(page)?'wide':'standard';
}

function cutFigure(cut,index,page,number,mirrored=false){
  const fig=make('figure');
  fig.dataset.cut=index;
  fig.hidden=true;
  if(cut.image){
    const button=make('button','image-button conti-image-field'), image=make('img');
    button.type='button';button.dataset.image=cut.image;
    button.setAttribute('aria-label',cut.title+' 콘티 확대');
    boardBuffer.bind(image,cut.image);
    image.alt=cut.alt??cut.title;
    image.classList.toggle('mirrored-cut',mirrored);
    const caption=cut.portrait?cut.alt:[14,16].includes(page)?page+'-'+(number===0?'A':'B'):'콘티 '+String(number+1).padStart(2,'0');
    const identifier=make('span','image-caption',caption);
    const originalCaption=page>=18&&page<=33
      ||[14,15,16].includes(page)&&cut.image.startsWith('assets/conti/page-'+page+'/');
    identifier.classList.toggle('source-caption-alpha',originalCaption);
    identifier.setAttribute('aria-hidden','true');
    const frame=make('span',cut.portrait?'conti-image-frame cycle-portrait':'conti-image-frame');
    frame.append(image,identifier);
    button.append(frame,make('span','zoom-badge','⌕ 확대'));
    button.addEventListener('click',()=>{
      pause();
      syncImageDialog();
      imageDialog.showModal();
    });
    fig.append(button);
  }else{
    const tile=make('div','rule-card');
    tile.append(make('strong','',cut.title));
    if(cut.mark)tile.append(make('span','',cut.mark));
    fig.append(tile);
  }
  return fig;
}

function cutButton(title,index){
  const button=make('button','process-seek',title);
  button.type='button';button.dataset.cutSeek=index;
  button.addEventListener('click',()=>seekCut(index));
  return button;
}

function addFigures(){
  cutStrip.replaceChildren();
  cutSequence.replaceChildren();
  cycleHits.replaceChildren();
  const {p}=ui;
  cutStrip.dataset.format=cutFormat(p.page);
  for(const key of ['sourcePage','sourceCut','attack'])delete cutStrip.dataset[key];
  $('contiLabel').textContent='콘티';
  cycleHits.hidden=p.move!=='cycle';
  query('.cycle-controls').hidden=p.move!=='cycle';
  if(p.move==='cycle')return;
  ui.route.pageCuts.forEach((cut,i)=>{
    cutSequence.append(cutButton(cut.title,i));
    cutStrip.append(cutFigure(cut,i,p.page,i));
  });
}

function planCycleNavigation(p,mode){
  const clips=ui.route.cycleClips, chapters=new Set(), attacks=new Set();
  cycleSteps.replaceChildren();
  cycleHits.replaceChildren();
  clips.forEach(({chapter,attack},index)=>{
    if(mode.full&&!chapters.has(chapter)){
      const button=cutButton(chapter===0?'산화 반주 → 아코 변주':chapter===4?'강화 일반 공격 1–5타':p.sections[chapter].title,index);
      button.dataset.chapter=chapter;
      cycleSteps.append(button);
      chapters.add(chapter);
    }
    if(attack!==undefined&&!attacks.has(attack)){
      const button=cutButton(attack+'타',index);
      button.dataset.attack=attack;
      button.setAttribute('aria-label','평타 '+attack+'타로 이동');
      cycleHits.append(button);
      attacks.add(attack);
    }
  });
  if(!mode.full){
    const episode=mode.list.at(-1);
    const recovery=episode.mode.soloEnd??episode.base.segments.find(s=>s.performance)?.start;
    const index=clips.findIndex(clip=>clip.frame>=episode.start+recovery);
    const count=attacks.size;
    cycleSteps.append(cutButton(count===1?'평타 1타':'평타 1–'+count+'타',0));
    if(index>0)cycleSteps.append(cutButton('복귀 연기',index));
  }
}

function planCutNavigation(){
  const {p,mode}=ui;
  delete cutStrip.dataset.activeCut;
  if(p.move==='cycle'){
    planCycleNavigation(p,mode);
    return;
  }
  [...cutSequence.children].forEach((button,i)=>{button.disabled=!ui.route.cutTargets[i];});
}

function showProcessHead(index){
  const {p,mode}=ui;
  const route=ui.route.cutTargets.map((target,cut)=>({...target,cut}))
    .filter(target=>target.mode===mode.id)
    .sort((a,b)=>a.frame-b.frame);
  const position=route.findIndex(target=>target.cut===index);
  const sequential=position>=0&&route.length>1&&route.every(
    (target,step)=>step===0||target.frame>route[step-1].frame
  );
  const show=![8,14,16].includes(p.page)&&sequential;
  processHead.hidden=!show;
  $('cutIndex').hidden=show;
  if(!show)return;
  const segment=ui.route.segments.findLast(segment=>segment.start<=route[position].frame);
  const kind=p.page===29?'컷씬':segment?.performance?'연기':'액션';
  processHead.querySelector('.process-no').textContent=position+1;
  processHead.querySelector('.process-kind').textContent=kind;
  processHead.setAttribute('aria-label',kind+' '+(position+1)+' / '+route.length);
}

function seekCut(index){
  if(!canRun())return;
  const prior=ui.mode;
  if(!ui.selectCut(index))return;
  if(prior!==ui.mode)syncMode(false);
  render();
}

function adjacentCut(direction,imagesOnly=false){
  const index=+cutStrip.dataset.activeCut;
  const clips=ui.p.move==='cycle'?ui.route.cycleClips:null;
  for(let i=index+direction;i>=0&&i<ui.route.cutTargets.length;i+=direction){
    if(!ui.route.cutTargets[i])continue;
    if(!imagesOnly||(clips?clips[i].step:ui.route.pageCuts[i]).image)return i;
  }
}

function moveCut(direction,imagesOnly=false){
  const index=adjacentCut(direction,imagesOnly);
  if(index!==undefined)seekCut(index);
}

function syncImageDialog(){
  const image=cutStrip.querySelector('figure.active img');
  if(!image){
    if(imageDialog.open)imageDialog.close();
    return;
  }
  const src=image.dataset.original??image.getAttribute('src');
  if(largeImage.getAttribute('src')!==src)largeImage.src=src;
  largeImage.alt=image.alt;
  largeImage.classList.toggle('mirrored-cut',image.classList.contains('mirrored-cut'));
  const focus=document.activeElement;
  zoomPrevCut.disabled=adjacentCut(-1,true)===undefined;
  zoomNextCut.disabled=adjacentCut(1,true)===undefined;
  if(focus===zoomPrevCut&&zoomPrevCut.disabled)zoomNextCut.focus();
  if(focus===zoomNextCut&&zoomNextCut.disabled)zoomPrevCut.focus();
}

function showCut(index){
  const {p,mode}=ui, clip=p.move==='cycle'?ui.route.cycleClips[index]:null;
  const step=clip?.step??ui.route.pageCuts?.[index];
  if(!step)return;
  const source=clip?.source??p;
  const repeated=repeatsPitchCuts(p,mode)&&index>=2;
  const sourceIndex=clip?.cut??(repeated?index-2:index);
  if(clip){
    cutStrip.dataset.format=cutFormat(source.page);
    cutStrip.dataset.sourcePage=source.page;
    cutStrip.dataset.sourceCut=sourceIndex;
    cutStrip.dataset.attack=clip.attack??'';
    cutStrip.replaceChildren(cutFigure(step,index,source.page,sourceIndex,clip.mirrored));
    for(const button of cycleHits.children){
      if(+button.dataset.attack===clip.attack)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
  }
  cutStrip.dataset.activeCut=index;
  for(const fig of cutStrip.children){
    const show=+fig.dataset.cut===index;
    fig.hidden=!show;fig.classList.toggle('active',show);
  }
  const stages=clip?cycleSteps:cutSequence;
  const activeStep=clip?
    [...stages.children].findLast(button=>+button.dataset.cutSeek<=index):stages.children[index];
  for(const button of stages.children){
    const active=button===activeStep;
    if(active)button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  }
  $('prevCut').disabled=!ui.route.cutTargets.slice(0,index).some(Boolean);
  $('nextCut').disabled=!ui.route.cutTargets.slice(index+1).some(Boolean);
  $('cutIndex').value=(index+1)+' / '+ui.route.cutTargets.length;
  showProcessHead(index);
  $('currentCut').textContent=step.title;
  const captions=portfolioCopy[source.page]?.cuts??[];
  const file=step.image?.split('/').at(-1);
  const byAsset=file?captions.find(c=>c.file===file):null;
  let caption=step.portrait?'':byAsset?.text??(clip?step.caption:undefined)??(captions.length===source.sections.length?captions[sourceIndex]?.text:'');
  const leftPitch=source.page===27&&sourceIndex<2&&(clip?clip.attack===4:repeated);
  if(caption&&(clip?.mirrored||leftPitch))caption=caption.replaceAll('오른손','왼손');
  const hasDirection=[29,30,31,32].includes(p.page);
  $('currentCutCopy').textContent=hasDirection?'':caption??'';
  $('currentCutCopy').hidden=hasDirection||!caption;
  if(hasDirection)showDirection(index,caption);
  if(imageDialog.open)syncImageDialog();
}

function intentSection(label,items,{cueLabels=false}={}){
  const section=make('section','intent-section');
  const body=make('div','intent-items');
  const classification=['전투 기획','캐릭터 기획','컷씬 연출','콘티 연출'].includes(label);
  if(label)section.append(make('h3',classification?'classification-label':'',label));
  else section.classList.add('intent-section-wide');
  section.append(body);
  for(const item of items){
    if(cueLabels&&item.label){
      const cue=make('div','intent-cue');
      cue.append(make('span','intent-cue-label',item.label),make('p','',item.text));
      body.append(cue);
    }else body.append(make('p','',item.text));
  }
  return section;
}

function showDirection(index,caption){
  const {p}=ui,wrapper=query('.intent-copy');
  const isCutscene=p.page===29;
  const last=p.page===32&&index===p.sections.length-1;
  const label=last?p.sections[index-1].title:p.sections[index].title;
  const text=last?portfolioCopy[p.page].cuts[index-1].text:caption;
  const items=isCutscene?liberationDirection[index]:text?[{label,text}]:[];
  wrapper.replaceChildren(...(items?.length?[intentSection(isCutscene?'컷씬 연출':'콘티 연출',items,{cueLabels:isCutscene})]:[]));
  wrapper.hidden=!wrapper.children.length;
}

function addIntent(){
  const wrapper=query('.intent-copy'), conditions=query('.spec-conditions');
  const groups=portfolioCopy[ui.p.page]?.groups??[];
  const intent=groups.filter(g=>g.label!=='조건');
  const page=ui.p.page;
  if(page===14||page===16){
    addBlinkComparison(page,wrapper);
    conditions.replaceChildren();conditions.hidden=true;
    return;
  }
  $('intentLabel').textContent=page===29?'컷씬 연출':page>=30&&page<=32?'콘티 연출':'기획 의도';
  wrapper.replaceChildren(...intent.map(g=>intentSection(
    ['기획 의도','이 페이지 읽는 법'].includes(g.label)?'':g.label,g.items
  )));
  wrapper.hidden=!wrapper.children.length;
  conditions.replaceChildren(...groups.filter(g=>g.label==='조건').map(g=>intentSection(g.label,
    g.items.map(item=>({...item,text:item.text.replace(/^(조건|연계 예시) /,'')})))));
  conditions.hidden=!conditions.children.length;
}

function blinkSuccessBranch(p,mode){
  const events=eventsFor(p,mode);
  const follow=events.find(event=>event.additional);
  if(!follow){
    const end=events.find(event=>event.kind==='phase').frame;
    return {title:'후속 입력 없음',result:`${end}f 고유 동작 종료 → 헛기침·자세 정돈·미소 → ${mode.end}f 복귀 완료`};
  }
  const next=events.findLast(event=>event.kind==='cancel').frame;
  const result=mode.follow==='melee'?`${follow.frame}f 올려 베기 별도 적중`:`${follow.frame}f 발사 → 비행 → 충돌 시 적중`;
  return { title:mode.follow==='melee'?'공격 입력 · 근거리':'공격 입력 · 원거리',
    result:`${result} · ${next}f 다음 연계 · ${mode.end}f 액션 종료` };
}
function buildBlinkSuccessRows(){
  const {p}=ui;
  const {frame,cancel}=p.attacks[0];
  const intent=$('intentLabel');
  intent.textContent='공통 고유 타격';
  const intentBody=query('.intent-copy');
  intentBody.replaceChildren(intentSection('',[{text:
    `0f 성공·재출현 → 혈액구 포획·압축 → ${frame}f 파열·고유 타격 1회 → ${cancel}f 후속 연계 가능` }]));
  intentBody.hidden=false;
  $('specSummaryLabel').textContent='후속 분기';
  specPreview.hidden=true;
  tabs.classList.add('blink-success-live-branches');
  tabs.setAttribute('aria-label','고유 타격 뒤 후속 분기');
  tabs.setAttribute('aria-orientation','vertical');
  specPreview.before(tabs);
  for(const mode of ui.modes){
    const button=$('mode-'+mode.id);
    const {title,result}=blinkSuccessBranch(p,mode);
    button.dataset.blinkBranch=mode.id;
    button.replaceChildren(make('strong','blink-success-choice',title),make('span','blink-success-outcome',result));
  }
  const detail=query('.spec-conditions');
  const link=make('a','balance-detail-link', '24f를 기준으로 계수를 정한 이유 ↗');
  link.href=new URL('../../ako-01a27a39/kizaki-ako-balance.html#p14',import.meta.url).href;
  link.target='_blank';
  link.rel='noopener';
  detail.replaceChildren(link);
  detail.hidden=false;
}

function blinkSuccessSpecs(p,mode){
  const {frame,cancel}=p.attacks[0];
  const events=eventsFor(p,mode);
  const follow=events.find(event=>event.additional);
  const next=events.findLast(event=>event.kind==='cancel');
  const phase=events.find(event=>event.kind==='phase'&&!event.additional);
  const common={label:'고유 타격',row:null,kind:'hit',values:[frame+'f에 혈액구가 압축·파열하며 한 번 타격합니다.']};
  const branch=mode.follow==='melee'?
    {label:'후속 판정',values:[follow.frame+'f에 올려 베기가 적중합니다. 고유 타격과 별도로 판정합니다.']}:
    mode.follow==='ranged'?
      {label:'후속 발사',values:[follow.frame+'f에 투사체가 발사됩니다. 비행 후 충돌하면 적중합니다.']}:
      {label:'수습 연기',values:[p.rows[0][2]]};
  const timing=follow?
    cancel+'f 반격 연결 · '+next.frame+'f 다음 연계 · '+mode.end+'f 액션 종료':
    cancel+'f 후속 연계 가능 · '+phase.frame+'f 미캔슬 시 고유 동작 종료 · '+mode.end+'f 복귀 완료';
  const intent=mode.follow?[{label:'연계 모션',row:null,kind:'motion',values:[
    '현재 전투 모드의 일반 공격 3타 모션을 사용합니다.']}]:[];
  return [common,{...branch,row:null,kind:'blink-follow'},{label:'연계·종료',row:null,kind:'frame',values:[timing]},...intent];
}

function specRows(){
  const {p,mode}=ui, out=[];
  if(p.move==='blinkSuccess')return blinkSuccessSpecs(p,mode);
  if(p.move==='cycle'){
    if(!mode)return out;
    const steps=mode.ranges.map((e,i)=>({
      label:e.label,values:[e.start+'f–'+e.end+'f'],row:null,kind:'cycle',step:i,
      start:e.start,end:e.end,
    }));
    if(mode.full){
      const leave=mode.ranges.at(-1).start;
      steps.unshift({label:'아코 출전',values:[(leave/60).toFixed(1)+'초 / 14초'],row:null,kind:'cycle-summary'});
      for(const mark of mode.resources){
        steps.push({label:mark.label,values:[mark.frame+'f · '+forteText(mark)],row:null,kind:'cycle-resource'});
      }
      const starts=ui.route.cycleClips.filter((clip,i,clips)=>clip.attack&&clip.attack!==clips[i-1]?.attack);
      const endOfBasics=mode.ranges.find(range=>range.start===starts[0].frame).end;
      starts.forEach(({attack,frame},i)=>{
        const end=starts[i+1]?.frame??endOfBasics;
        steps.push({label:'평타 '+attack+'타',values:[frame+'f–'+end+'f'],row:null,kind:'cycle',step:i,start:frame,end});
      });
      for(const item of mode.list.filter(({page})=>page>=30&&page<=32)){
        item.base.attacks.forEach((attack,i)=>{
          const number=1+2*(item.page-30)+i;
          const start=item.start+(i?item.base.attacks[i-1].cancel:0);
          const end=item.start+(i===item.base.attacks.length-1?item.duration:attack.cancel);
          steps.push({label:'강화 '+number+'타',values:[start+'f–'+end+'f'],row:null,kind:'cycle',step:number,start,end});
        });
      }
    }
    return steps;
  }
  for(const [rowIndex,row] of p.rows.entries()){
    const multiple=p.rows.length>1;
    if(multiple&&ui.mode?.soloEnd&&rowIndex>0)continue;
    if(multiple)out.push({label:row[0],heading:true,row:rowIndex});
    for(const [col,value] of row.entries()){
      const header=p.headers[col];
      if(header==='타수')continue;
      const label=header.startsWith('프레임')?'프레임':header.includes('유도')?'유도·이동':header.includes('판정')?'공격 판정':header;
      const kind=({'공격 판정':'hit','프레임':'frame','유도·이동':'aim','교대':'swap','캔슬':'cancel'})[label]??'';
      let text=value;
      if(ui.mode?.soloEnd&&kind==='frame'&&!multiple){
        const first=p.attacks[0];
        text='스왑·발사 '+first.frame+'f | 캔슬 '+first.cancel+'f | 액션 '+ui.mode.soloEnd+'f | 전체 '+ui.mode.end+'f';
      }
      const condensed=kind==='frame'?text.split(/(?<=f) (?=미입력|\d+f 연계 예시의)/):[text];
      if(kind==='hit'){
        const frames=p.attacks.slice(0,ui.mode?.n||p.attacks.length).map(a=>{
          if(a.count)return a.frame+'f 동시 '+a.count+'회';
          return (a.ticks??[]).map(frame=>{
            const hit=p.page===28&&p.events.find(event=>event.frame===frame&&event.kind==='hit');
            return hit?hit.label.replace(' · ',' '):frame+'f';
          }).join(' / ');
        });
        if(multiple){if(frames[rowIndex])condensed.push(frames[rowIndex]);}
        else if(frames.some(Boolean))condensed.push(frames.filter(Boolean).join(' · '));
      }
      out.push({label,row:multiple?rowIndex:null,values:condensed,kind});
    }
    if(!multiple&&p.events.some(e=>e.kind==='swap')){
      const events=eventsFor(p,ui.mode);
      const swaps=events.filter(e=>e.kind==='swap'), cancels=events.filter(e=>e.kind==='cancel');
      const both=p.attacks.length===2&&!ui.mode?.soloEnd;
      const swapCopy=both?[swaps.map(e=>e.frame+'f').join(' / ')+'부터 교대해도 해당 타격과 남은 동작이 이어집니다.']:swaps.map(e=>e.description);
      const shortCancel='부터 다음 공격으로 연계할 수 있습니다. 선입력과 연계 구간 입력을 받습니다. 회피는 프레임 제한 없이 가능합니다.';
      out.push({label:'교대',row:null,values:swapCopy,kind:'swap'});
      if(cancels.length)out.push({label:'캔슬',row:null,values:[cancels.map(e=>e.frame+'f').join(' / ')+shortCancel],kind:'cancel'});
    }
  }
  return out;
}
function addSpecs(){
  specs.replaceChildren();
  delete specPreview.dataset.signature;
  for(const row of specRows()){
    const el=make('div',row.heading?'row-label':'');
    if(row.row!==null)el.dataset.row=row.row;
    if(row.heading){
      el.append(make('dt','',row.label),make('dd'));
    }else{
      el.dataset.kind=row.kind;
      if(row.step!==undefined){el.dataset.start=row.start;el.dataset.end=row.end;}
      const value=make('dd');
      for(const datum of row.values)value.append(make('span','datum',datum));
      el.append(make('dt','',row.label),value);
    }
    specs.append(el);
  }
}
function addTabs(){
  tabs.replaceChildren();
  const cycle=ui.p.move==='cycle';
  const single=ui.p.page===29||ui.p.page===33;
  tabs.setAttribute('role',single?'group':'tablist');
  tabs.setAttribute('aria-label',single?'재생 초기화':cycle?'출전 사이클 전투 모드':'판정 재생 방식');
  modePanel.setAttribute('role',single?'group':'tabpanel');
  if(cycle){
    cycleReplay.replaceChildren(...[...ui.modes].sort((a,b)=>Number(b.full)-Number(a.full)).map(mode=>
      new Option(mode.full?mode.title:'평타 '+mode.title,mode.id)));
  }
  const options=cycle?cycleKinds:ui.p.page===14?ui.modes.filter(mode=>mode.swap===undefined):ui.modes;
  for(const {id,title} of options){
    const label=ui.p.page===16?blinkComparisonCopy[16][id==='branchA'?0:1].title:single?(ui.p.page===29?'컷씬':'교대 후 발동')+' 첫 프레임으로':title;
    const button=make('button',single?'mode-reset':'',label);
    identify(button,(cycle?'cycle-kind-':'mode-')+id);
    button.type='button';
    if(!single)button.setAttribute('role','tab');
    button.setAttribute('aria-controls',modePanel.id);
    button.addEventListener('click',()=>{
      if(cycle)setCycleKind(id);
      else if(ui.p.page===14||ui.p.page===16)selectBlinkBranch(id);
      else setMode(id,true);
    });
    tabs.append(button);
  }
  if(ui.p.page===15)buildBlinkSuccessRows();
}
function timelineEvents(){
  const {p,mode}=ui;
  const events=eventsFor(p,mode).filter(event=>p.move!=='cycle'||event.kind!=='phase').map(event=>{
    if(p.move==='beam'&&event.kind==='hit')return {...event,label:event.frame+'f · 빔 시작'};
    if(p.page===15&&event.additional)return {...event,additional:false};
    return event;
  });
  if(p.page===15&&ui.route.blinkContact!==null&&ui.route.blinkContact!==undefined){
    events.push({frame:ui.route.blinkContact,kind:'hit',label:ui.route.blinkContact+'f · 예시 접촉',
      description:'현재 탑뷰의 예시 접촉',additional:true});
    events.sort((a,b)=>a.frame-b.frame);
  }
  return events;
}

// This meter belongs to Ako even while the combat HUD shows a teammate.
const fortePanel=$('cycleForte');
const forteCause={start:'비전투 시작',intro:'변주 스킬 적중',skill:'공명 스킬 첫 적중',
  basic:'일반 공격 5타 마지막 적중',release:'공명 해방 발동',restore:'강화 일반 공격 종료'};
function forteText(mark){
  if(mark.key==='start')return '비전투 상태에서 '+mark.held+'칸으로 시작';
  const change=mark.reset?'전량 소비':mark.key==='restore'?'1칸 회복':'1칸 획득';
  return forteCause[mark.key]+' · '+change+' · '+mark.before+'칸 → '+mark.held+'칸';
}
function buildForte(){
  if(!fortePanel)return;
  fortePanel.hidden=!ui.mode.full;
  const steps=fortePanel.querySelector('.forte-steps');
  steps.replaceChildren();
  delete fortePanel.dataset.current;
  if(!ui.mode.full)return;
  for(const mark of ui.mode.resources){
    const button=make('button','forte-step');
    button.type='button';
    button.dataset.key=mark.key;
    button.dataset.frame=mark.frame;
    button.title=mark.frame+'f · '+forteText(mark);
    button.setAttribute('aria-label',button.title+' 시점으로 이동');
    const cells=make('span','forte-cells');
    cells.setAttribute('aria-hidden','true');
    for(let n=1;n<=4;n++)cells.append(make('i',n<=mark.held?'filled':''));
    button.append(make('span','forte-name',mark.label),cells,make('span','forte-total',mark.held+'칸'));
    button.addEventListener('click',()=>seek(mark.frame,'resource'));
    steps.append(button);
  }
}
function syncForte(state){
  const mark=state.forteEvent;
  if(!mark||!fortePanel||fortePanel.dataset.current===mark.key)return;
  fortePanel.dataset.current=mark.key;
  fortePanel.dataset.held=state.akoForte;
  $('forteResult').textContent=mark.frame+'f  ·  '+forteText(mark);
  for(const button of fortePanel.querySelectorAll('.forte-step')){
    if(button.dataset.key===mark.key)button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  }
}
function addForteMarkers(){
  // Use the existing 0f boundary and swap pin at the two shared positions.
  // The fifth hit and release can be only two frames apart. Their labels
  // extend in opposite directions and their stems stay on the real frames.
  for(const mark of ui.mode.resources){
    if(mark.key==='start'||mark.key==='restore')continue;
    const button=make('button','forte-mark');
    button.type='button';
    button.dataset.frame=mark.frame;
    button.dataset.key=mark.key;
    button.style.left=100*mark.frame/ui.mode.end+'%';
    button.title=forteText(mark);
    button.setAttribute('aria-label',mark.frame+'f · '+button.title);
    const action={intro:'변주 +1칸',skill:'공명 스킬 +1칸',basic:'일반 공격 +1칸',release:'공명 해방 전량 소비'};
    button.append(make('span','',mark.frame+'f · '+action[mark.key]));
    button.addEventListener('click',()=>seek(mark.frame,'resource'));
    timeLine.append(button);
  }
}
if(fortePanel){
  listen(document.querySelector('[data-open-rotation]'),'click',event=>{
    if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)setMode('rotation',false,false);
  });
}

function addBlinkFlight(){
  if(ui.p.page!==15)return;
  const stage=track.parentElement;
  stage.querySelector('.blink-source-flight')?.remove();
  const whole=$('storyboard');
  const {p,mode}=ui;
  const isRanged=mode.follow==='ranged';
  whole.dataset.blinkFlight=String(isRanged);
  if(!isRanged)return;
  const line=make('div','blink-source-flight');
  line.setAttribute('role','group');
  line.setAttribute('aria-label','원거리 투사체 시간축');
  line.append(make('span','blink-flight-title','투사체'),make('div','blink-flight-rail'));
  const stops=[{kind:'launch',frame:blinkShotFrame,label:'발사'}];
  if(ui.route.blinkContact!==null)stops.push({kind:'contact',frame:ui.route.blinkContact,label:'예시 접촉'});
  const duration=ui.route.blinkContact??mode.end;
  const span=make('div','blink-flight-span');
  span.style.left=100*blinkShotFrame/mode.end+'%';
  span.style.width=100*(duration-blinkShotFrame)/mode.end+'%';
  line.append(span);
  for(const {kind,frame,label} of stops){
    const link=make('button','blink-flight-stop',frame+'f · '+label);
    link.type='button';
    link.dataset.frame=String(frame);
    link.dataset.blinkFlightEvent=kind;
    link.style.left=100*frame/mode.end+'%';
    link.addEventListener('click',()=>seek(frame,kind==='contact'?'hit':'phase'));
    line.append(link);
  }
  line.append(make('span','blink-flight-cursor'));
  stage.append(line);
}
function addTimeline(){
  all('.time-track>.time-segment,.time-track>.time-boundaries').forEach(e=>e.remove());
  timeLine.replaceChildren();
  const {end,n}=ui.mode;
  for(const s of ui.route.segments){
    const segment=make('div','time-segment '+(s.performance?'segment-performance':'segment-action'));
    segment.style.flexBasis=(s.length/end*100)+'%';segment.style.flexShrink='0';
    const width=1668*s.length/end;
    if(width>=24)segment.append(make('span','',s.length+'f'));
    segment.title=s.start+'–'+(s.start+s.length)+'f';
    if(s.label){
      segment.dataset.sourcePage=s.sourcePage;
      segment.dataset.sourceEnd=s.sourceEnd;
      segment.dataset.cancel=String(s.cancel);
      segment.title=s.label+' · '+segment.title+(s.cancel?' · '+s.sourceEnd+'f 캔슬':'');
    }
    track.insertBefore(segment,timeLine);
  }
  const marks=make('div','time-boundaries');
  function addBoundary(f,label,cls){
    const b=make('button','time-boundary '+cls,label);b.type='button';b.dataset.frame=f;b.addEventListener('click',()=>seek(f));
    if(cls==='boundary-action-end')b.style.left=(f/end*100)+'%';
    marks.append(b);
  }
  addBoundary(0,ui.p.page===16?'0f = 14쪽 대기 만료 72f':'0f','boundary-start');
  const performance=ui.route.segments.find(s=>s.performance);
  query('.zone-performance').hidden=!performance;
  if(performance)addBoundary(performance.start,performance.start+'f','boundary-action-end');
  addBoundary(end,end+'f','boundary-full-end');
  track.insertBefore(marks,timeLine);
  addBlinkFlight();
  const events=timelineEvents();
  if(ui.p.page===8&&ui.mode.full)addForteMarkers();
  const jump=$('timelineJump');
  jump.replaceChildren(new Option('선택',''),...events.map((event,i)=>new Option(
    event.label.startsWith(event.frame+'f')?event.label:event.frame+'f · '+event.label,String(i)
  )));
  $('timelineJumpRow').hidden=!events.length;
  const icons=$('originalFramePins').content;
  for(const e of events.filter(event=>!event.additional)){
    const button=make('button','time-pin pin-'+e.kind);
    button.type='button';
    button.dataset.kind=e.kind;
    button.dataset.frame=e.frame;
    if(e.labelSide)button.dataset.labelSide=e.labelSide;
    button.style.left=(100*e.frame/end)+'%';
    button.title=e.description;
    button.setAttribute('aria-label',e.label);
    const icon=icons.querySelector('[data-pin-icon="'+e.kind+'"]');
    if(icon){
      button.classList.add('has-glyph');
      button.append(icon.cloneNode(true));
      const sameFrame=events.filter(other=>other.frame===e.frame&&!other.additional&&other.kind!=='phase');
      if(sameFrame.length===1){
        button.append(make('span','pin-frame',e.label));
      }else{
        const first=e===sameFrame[0];
        button.dataset.pair=first?'left':'right';
        if(first){
          const kinds=sameFrame.map(other=>other.label.split(' · ').at(-1));
          button.append(make('span','pin-frame',e.frame+'f · '+kinds.join('·')));
        }
      }
    }else{
      button.append(make('span','pin-frame',e.label));
    }
    button.addEventListener('click',()=>seek(e.frame,e.kind));
    timeLine.append(button);
  }
  fitFramePins();
}
function fitFramePins(){
  // The two cycle captions open to opposite sides of their pins.
  if(ui.p.page===8&&ui.mode.full)return;
  const lineBox=timeLine.getBoundingClientRect();
  const sideways=document.documentElement.classList.contains('paper-sideways');
  const start=sideways?'top':'left', end=sideways?'bottom':'right';
  const scale=(lineBox[end]-lineBox[start])/timeLine.clientWidth;
  const labels=[...timeLine.querySelectorAll('.has-glyph .pin-frame')];
  for(let i=1;i<labels.length;i++){
    const earlier=labels[i-1], later=labels[i];
    const separated=()=>earlier.getBoundingClientRect()[end]+2*scale<=later.getBoundingClientRect()[start];
    if(separated())continue;
    earlier.textContent=earlier.textContent.replace(' · ','·');
    later.textContent=later.textContent.replace(' · ','·');
    if(separated())continue;
    const shorter=earlier.textContent.length<later.textContent.length?earlier:later;
    const longer=shorter===earlier?later:earlier;
    shorter.textContent=shorter.parentNode.dataset.frame+'f';
    if(!separated())longer.textContent=longer.parentNode.dataset.frame+'f';
  }
}
function resizeMotion(){
  const enlarged=$('view3dDialog').open;
  const viewport=enlarged?$('view3dMount'):$('gameView');
  const w=viewport.clientWidth,h=viewport.clientHeight;
  if(w&&h)surface.resize(w,h);
  if(w)$('gameView').style.setProperty('--hud-scale',w/540);
}
function setPage(page,record=false,preferredMode,targetFrame,match){
  if(record){go(page);return;}
  scene=source.actions.scene(page,{stance:cycleKind,path:blinkAttackPath.value});
  const initialIndex=page===14||page===16?shared.blinkBranch:0;
  const defaultId=page===8?'rotation':(scene.modes[initialIndex]??scene.modes[0]).id;
  const initial=scene.modes.find(mode=>mode.id===preferredMode)?.id??defaultId;
  ui.selectMode(scene,initial,{lead:shared.blinkBranch,frame:targetFrame,match});
  $('blinkAttackControl').hidden=page!==14;
  $('blinkHostileLegend').hidden=![14,15,16].includes(page);
  $('intentView').scrollTop=0;
  diagram.setPage(page);
  $('storyboard').dataset.page=page;
  $('storyboard').dataset.part=page===8?'2':page<17?'3':'4';
  const displayPage=page>=18?page-1:page;
  query('.doc-header span').textContent=(page===8?'PART 02':page<17?'PART 03':'PART 04')+' · '+displayPage;
  query('.kicker').textContent=page===8?
    '한 번의 출전 사이클 · '+cycleKinds.find(kind=>kind.id===cycleKind).title+' 모드':
    page<17?'블러드 블링크':'액션 연속성 명세';
  query('.zone-action').textContent=page===14?'선행 구간':'액션 통제 구간';
  query('.zone-performance').textContent=page===14?'무적 연기 구간':'캐릭터 연기 구간';
  for(const swatch of ['.hit-swatch','.hit-dot'])query('.legend '+swatch).parentElement.hidden=page<17&&![8,15].includes(page)||page===29;
  if(branchNavigation){
    branchNavigation.replaceChildren();
    branchNavigation.hidden=false;
    const paths=page===14?[[15,'공격이 닿으면 성공 · 15쪽 →'],[16,'72f까지 닿지 않으면 만료 · 16쪽 →']]:[[14,'대기 연기']];
    for(const [destination,label] of paths){
      const button=make('button','expiry-link',label);
      button.type='button';
      button.dataset.destination=destination;
      if(destination===16)identify(button,'expiryLink');
      button.addEventListener('click',()=>{
        if(page===14){
          shared.blinkBranch=ui.mode.branch;
          shared.blinkFocusPage=destination;
        }
        setPage(destination,true);
      });
      branchNavigation.append(button);
    }
  }
  let frozen=$('frozenLegend');
  if(!frozen){frozen=make('span','','전투 시간 정지 · 무적');identify(frozen,'frozenLegend');query('.legend').append(frozen);}
  frozen.hidden=page!==29;
  query('.doc-footer span').textContent=displayPage+' / 32 · ACTION SPECIFICATION';
  query('h1').textContent=ui.p.title;
  $('storyboard').setAttribute('aria-label',ui.p.title);
  let bombLegend=$('bombLegend');
  if(!bombLegend){
    bombLegend=make('span');identify(bombLegend,'bombLegend');
    bombLegend.append(make('i','bomb-swatch'),document.createTextNode('혈액구'));
    query('.legend .hit-swatch').parentElement.before(bombLegend);
  }
  bombLegend.hidden=page!==28;
  const release=query('.legend .aim-line').parentElement;
  query('.legend .next-dot').parentElement.hidden=[12,13,15,16,29].includes(page);
  release.hidden=['outro','heading','blinkWait','blinkExpiry','liberation'].includes(ui.p.move)||page===32;
  surface.resetActors();
  if(page!==15&&page!==27)addFigures();
  addIntent();addTabs();
  syncMode(false);
  render();
}
function setCycleKind(kind){
  if(kind!==cycleKind){
    const match={route:ui.route,frame:ui.frame,running:false};
    cycleKind=kind;
    setPage(8,false,ui.mode.id,undefined,match);
  }
  $('cycle-kind-'+kind).focus({preventScroll:true});
}

function setMode(id,focus=false,seekSwap=true,targetFrame){
  if(disposed)return;
  ui.selectMode(scene,id,{lead:shared.blinkBranch,preview:seekSwap,frame:targetFrame});
  syncMode(focus);
  render();
}
function syncMode(focus){
  const id=ui.mode.id;
  if(ui.p.page===15)successLeadBranch=shared.blinkBranch;
  if(ui.mode.branch!==undefined){
    carryBranch=ui.mode.branch;
    if(focus&&ui.p.page===14)shared.blinkBranch=carryBranch;
  }
  const cycle=ui.p.move==='cycle';
  const selectedId=ui.p.page===14?id.replace(/^swap/,''):id;
  const selectedTab=cycle?'cycle-kind-'+cycleKind:'mode-'+selectedId;
  if(ui.p.page===14||ui.p.page===16)updateBlinkComparison();
  for(const button of tabs.children){
    const active=button.dataset.akoRef===selectedTab;
    if(button.getAttribute('role')==='tab'){
      button.setAttribute('aria-selected',String(active));
      button.tabIndex=active?0:-1;
    }
    if(focus&&active)button.focus({preventScroll:true});
  }
  modePanel.setAttribute('aria-labelledby',$(selectedTab).id);
  if(cycle)cycleReplay.value=id;
  syncPlaybackPreferences();
  for(const node of sliders){
    node.min=playbackStart();
    node.max=ui.mode.end;
  }
  if(ui.p.page===15||ui.p.page===27)addFigures();
  planCutNavigation();addSpecs();buildForte();addTimeline();
  $('specDialog').scrollTop=0;
}
function showHud({state,pilotId:pilot,resources}){
  if(ui.p.page===8&&ui.mode.full)syncForte(state);
  const {swapped,p}=state;
  const portr=$('hudSwapPortrait'), subject=({ako:'아코',sanhua:'산화',verina:'벨리나'})[pilot], standby=swapped?'아코':'산화';
  const member=swapped?'ako':'sanhua';
  if(portr.dataset.member!==member){
    portr.dataset.member=member;portr.alt='교대 대기 '+standby;
    portr.src=asset(swapped?'assets/portraits/ako-portrait.png':'assets/portraits/sanhua.webp');
  }
  const touch=clamp((state.swapAge+1)/8), show=state.swapAge>=0&&state.swapAge<7&&ui.p.move!=='outro';
  $('hudSwapSlot').style.setProperty('--touch-scale',1+.56*ease(touch));
  $('hudSwapSlot').style.setProperty('--touch-opacity',show?1-touch*touch:0);
  assign(gameView.dataset,'actor',pilot);
  const supportPortrait=$('supportPortrait');
  if(supportPortrait){
    const src=asset(pilot==='verina'?'assets/portraits/sanhua.webp':'assets/portraits/verina.webp');
    if(supportPortrait.getAttribute('src')!==src)supportPortrait.src=src;
    assign(supportPortrait,'alt',pilot==='verina'?'교대 대기 산화':'교대 대기 벨리나');
  }
  const hud=$('mobileHud');
  assign(hud,'hidden',p.move==='liberation'&&!state.done);
  const frozen=$('frozenLegend');assign(frozen,'hidden',p.move!=='liberation'||!!state.done);
  assign(hud.dataset,'skillActive',String(String(p.move==='beam'&&!swapped&&state.f<41)));
  assign(hud.dataset,'stance',String(String(p.page===20&&state.f>=20)));
  assign(hud.dataset,'forte',String(String(resources.display)));
  assign(hud.dataset,'akoForte',String(state.akoForte??''));
  attr(hud,'aria-label','조작 중 '+subject+' · 교대 대기 '+standby+', 벨리나');
}
function fitSpecPreview(){
  const rows=[...specPreview.children];
  for(const row of rows)row.hidden=false;
  if(ui.p.page===8&&ui.mode.full)return; // One horizontal row with two columns.
  if(!specPreview.clientWidth)return;
  // Mobile paper can rotate the sheet. Fit rows in the sheet's layout coordinates.
  const preview=getComputedStyle(specPreview);
  const capacity=parseFloat(preview.height)-parseFloat(preview.borderTopWidth)-parseFloat(preview.borderBottomWidth);
  const heights=rows.map(row=>parseFloat(getComputedStyle(row).height));
  let used=0;
  rows.forEach((row,index)=>{
    if(index&&used+heights[index]>capacity+.01)row.hidden=true;
    else used+=heights[index];
  });
}

document.fonts.ready.then(fitSpecPreview);

function showSpecPreview(rows,frame,cut){
  const precise=entry=>Number(entry.row.dataset.end)-Number(entry.row.dataset.start);
  const focused=rows.filter(entry=>entry.selected).sort((a,b)=>precise(a)-precise(b));
  const specific=focused.some(({row})=>row.dataset.kind==='cycle')?focused.slice(0,1):focused;
  const related=rows.filter(({row,selected})=>!selected&&['hit','aim','cycle-summary'].includes(row.dataset.kind));
  const keyRow=rows.find(({row})=>ui.p.page===29?
    row.querySelector('dt').textContent==='발동':row.dataset.kind==='hit');
  const beginning=frame===0||frame===Math.max(0,ui.mode.swap-6);
  const priority=beginning&&keyRow?[keyRow]:[];
  const ordered=[...new Set([...priority,...specific,...related,...rows.filter(entry=>!entry.selected)])].slice(0,3);
  const signature=ordered.map(({i,selected})=>i+':'+selected).join('|');
  if(signature!==specPreview.dataset.signature){
    specPreview.replaceChildren(...ordered.map(({row})=>row.cloneNode(true)));
    specPreview.dataset.signature=signature;
    fitSpecPreview();
  }
  specPreview.dataset.frame=frame;
  specPreview.dataset.cut=cut;
}

const blinkPhaseLabel={activation:'발동',mist:'안개화',waiting:'반격 대기',success:'성공',expiry:'만료'};

function showBlinkLeadCut(state){
  const cut=state.cut;
  const figure=cutStrip.querySelector('[data-blink-lead]');
  if(!figure||Number(figure.dataset.blinkLead)!==cut){
    figure?.remove();
    const lead=cutFigure(state.p.sections[cut],-1,14,cut);
    lead.dataset.blinkLead=cut;
    cutStrip.prepend(lead);
    for(const image of cutStrip.children){
      image.hidden=image!==lead;
      image.classList.toggle('active',image===lead);
    }
    cutStrip.dataset.activeCut=-1;
    cutStrip.dataset.sourcePage=14;
    cutStrip.dataset.sourceCut=cut;
    for(const button of cutSequence.children)button.removeAttribute('aria-current');
    processHead.hidden=true;
    $('cutIndex').hidden=false;
    $('cutIndex').value='대기 '+(cut===0?'A':'B');
    $('prevCut').disabled=true;
    $('nextCut').disabled=false;
    if(imageDialog.open)syncImageDialog();
  }
  $('currentCut').textContent=diagramCue(state);
  $('currentCutCopy').textContent='';
}

function finishBlinkLeadCut(){
  const figure=cutStrip.querySelector('[data-blink-lead]');
  if(!figure)return;
  figure.remove();
  for(const key of ['sourcePage','sourceCut','activeCut'])delete cutStrip.dataset[key];
}

function showStoryboard({state,cut,time:{cursorF:f},route:{mode}}){
  if(active)boardBuffer.move(cut);
  if(state.prelude)showBlinkLeadCut(state);
  else{
    if(ui.blinkChain)finishBlinkLeadCut();
    if(+cutStrip.dataset.activeCut!==cut||!cutStrip.querySelector('figure.active'))showCut(cut);
  }
  $('storyboard').dataset.frame=f;
  assign($('storyboard').dataset,'mode',mode.id);
  cutStrip.dataset.frame=f;
}
function showSpecs({state,cut,time:{cursorF:f},active,attackIndex,route:{mode,p}}){
  const visibleSpecs=[];
  for(const [i,row] of [...specs.children].entries()){
    const matchesAttack=row.dataset.row===undefined||+row.dataset.row===attackIndex;
    const kind=row.dataset.kind;
    const fallback=p.rows.length>1&&['cancel','swap'].includes(active)&&kind==='frame';
    const cycleMatch=f>=+row.dataset.start&&(f<+row.dataset.end||f===mode.end&&f===+row.dataset.end);
    const selected=kind==='cycle'?cycleMatch:matchesAttack&&(kind===active||fallback);
    if(selected)attr(row,'aria-current','step');
    else row.removeAttribute('aria-current');
    row.classList.toggle('active',selected);
    assign(row.dataset,'currentEvent',selected?active:'');
    assign(row,'hidden',kind==='cycle'?!cycleMatch:!matchesAttack);
    if(!row.hidden&&kind!=='cycle-resource'&&!row.classList.contains('row-label'))visibleSpecs.push({row,i,selected});
  }
  if(p.page!==15){
    if(state.prelude){
      const label=diagramCue(state);
      if(specPreview.dataset.signature!=='blink-lead '+label){
        const row=make('div');
        row.append(make('dt','','블러드 블링크 발동'),make('dd','',label));
        specPreview.replaceChildren(row);
        specPreview.dataset.signature='blink-lead '+label;
      }
    }else showSpecPreview(visibleSpecs,f,cut);
  }
  const openSpecs=$('specToggle');
  openSpecs.hidden=!specs.querySelector(':scope > div:not([hidden])')&&query('.spec-conditions').hidden;
}
function showTimeline({state,cut,time:{cursorF:f},route:{p,mode}}){
  const start=playbackStart();
  const elapsed=(Math.max(0,f)/mode.end*100)+'%';
  const played=((f-start)/(mode.end-start)*100)+'%';
  const clockText=String(f).padStart(2,'0')+' / '+mode.end+'f';
  const phase=state.prelude?blinkChainPhase(state):p.page===15?'success':'expiry';
  $('frameLabel').value=ui.blinkChain?blinkPhaseLabel[phase]+' '+(state.prelude?state.f+'f':clockText):clockText;
  $('frame3d').value=$('frameLabel').value;
  for(const slider of sliders){
    slider.value=f;
    if(ui.blinkChain)slider.setAttribute('aria-valuetext',$('frameLabel').value);
  }
  $('playerScrub').style.setProperty('--played',played);$('timeCursor').style.left=elapsed;
  all('.time-track>.time-segment').forEach((el,i)=>{
    const seg=ui.route.segments[i], on=f>=seg.start&&(f<seg.start+seg.length||i===ui.route.segments.length-1);
    el.classList.toggle('active',on);attr(el,'aria-current',on?'step':'false');
  });
  for(const marker of all('.timeline-area button[data-frame]'))marker.classList.toggle('active',+marker.dataset.frame===f);
  if(p.page===15&&mode.follow==='ranged'){
    query('.blink-flight-cursor').style.left=elapsed;
  }
  const jumps=p.page===15||p.page===8?timelineEvents():eventsFor(p,mode);
  const jumpIndex=jumps.findIndex(e=>e.frame===f&&(!ui.event||e.kind===ui.event));
  $('timelineJump').value=jumpIndex<0?'':String(jumpIndex);
  query('.spec-content').dataset.frame=f;
  query('.spec-content').dataset.cut=cut;
  $('intentView').dataset.cut=cut;
  track.dataset.frame=f;
  $('prev').disabled=f===start;$('next').disabled=f>=mode.end;
  updatePlaybackControls(f,mode.end);
}
const surfacePlayback = [
  [$('motionPlayback'),'동작 애니메이션'],
  [$('diagramPlayback'),'탑뷰'],
];
// A selection invalidates all input rights immediately. No click is buffered.
const controlIds=['play','play3d','motionPlayback','diagramPlayback','prev','next','reset','timelineJump'];
function lockControls(waiting){
  for(const id of controlIds){
    const el=$(id);if(!el)continue;
    if(id==='prev'||id==='next'){
      el.disabled=waiting||(id==='prev'?ui.tick<=ui.first:ui.tick>=ui.route.last);
    }else el.disabled=waiting;
  }
  for(const range of sliders)range.disabled=waiting;
  if(waiting){
    $('prevCut').disabled=$('nextCut').disabled=true;
    zoomPrevCut.disabled=zoomNextCut.disabled=true;
  }else if(cutStrip.dataset.activeCut!==undefined){
    const index=Number(cutStrip.dataset.activeCut);
    $('prevCut').disabled=!ui.route.cutTargets.slice(0,index).some(Boolean);
    $('nextCut').disabled=!ui.route.cutTargets.slice(index+1).some(Boolean);
    if(index===-1){$('prevCut').disabled=true;$('nextCut').disabled=false;}
    zoomPrevCut.disabled=adjacentCut(-1,true)===undefined;
    zoomNextCut.disabled=adjacentCut(1,true)===undefined;
  }
  for(const group of [cutSequence,cycleSteps,cycleHits,track]){
    if(group)group.inert=waiting;
  }
}
const stateText={offline:'연결 대기 중',recovering:'자료 복구 중',unavailable:'자료 확인 중',preparing:'화면 준비 중'};
surface.onState=state=>{
  root.dataset.preparation=state;
  const locked=state!=='ready';
  if(locked){ui.pause();stopClock();}
  gameView.setAttribute('aria-busy',String(locked));
  if(ui.route)updatePlaybackControls(ui.tick,ui.route.last);
};
function canRun(){return active&&!disposed&&!document.hidden&&surface.available&&surface.scope?.route===ui.route;}

function updatePlaybackControls(frame,end){
  const start=playbackStart();
  const namedEntry=[14,15,16].includes(ui.p.page)?'발동부터 재생':'재생';
  const waiting=surface.preparing;
  const playText=waiting?(stateText[surface.state]??'준비 중'):ui.running?'일시정지':frame===end?'다시 재생':frame>start?'계속 재생':namedEntry;
  const glyph=ui.running?'Ⅱ':'▶';
  // Put resume controls at the edge so a paused impact can still be inspected.
  const position=frame>start&&frame<end?'edge':'center';
  for(const [button,surface] of surfacePlayback){
    assign(button.dataset,'playing',String(ui.running&&!waiting));
    assign(button.dataset,'position',position);
    assign(button.querySelector('.surface-play-label'),'textContent',playText);
    attr(button,'aria-label',surface+' '+playText);
  }
  assign($('play'),'textContent',waiting?playText:glyph+' '+(ui.running?'일시정지':frame===start?namedEntry:'재생'));
  assign($('play'),'title',playText);
  attr($('play'),'aria-label','애니메이션 '+playText);
  assign($('play3d'),'textContent',waiting?playText:glyph+' '+playText);
  if(root.dataset.inputLock!==String(waiting)){
    root.dataset.inputLock=String(waiting);lockControls(waiting);
  }
  if(waiting){$('prev').disabled=$('next').disabled=true;}
}

const playbackStart=()=>ui.first;
const playbackFrame=()=>ui.tick;
function seek(value,event=null){
  if(!canRun()){for(const node of sliders)node.value=ui.tick;return;}
  ui.seek(value,event);render();
}
function pause(){
  // Freeze the sample the reader can see. Do not commit queued motion after pause.
  if(ui.running&&surface.asynchronous&&surface.receipt)ui.seek(surface.receipt.frame);
  else ui.pause();
  delete root.dataset.pendingPlaybackFrames;
  render();
}
function toggle(){
  if(!canRun())return;
  if(ui.running)return pause();
  ui.play(performance.now());render();
}
listen(cycleReplay,'change',()=>setMode(cycleReplay.value));
listen(blinkAttackPath,'change',()=>setPage(14,false,ui.mode.id,0));
listen(tabs,'keydown',e=>{
  const previous=tabs.getAttribute('aria-orientation')==='vertical'?'ArrowUp':'ArrowLeft';
  const following=previous==='ArrowUp'?'ArrowDown':'ArrowRight';
  if(tabs.getAttribute('role')!=='tablist'||![previous,following,'Home','End'].includes(e.key))return;
  e.preventDefault();
  const buttons=[...tabs.children];
  const i=buttons.findIndex(button=>button.getAttribute('aria-selected')==='true');
  const last=buttons.length-1;
  const next=e.key==='Home'?0:e.key==='End'?last:e.key===previous?(i+last)%(last+1):(i+1)%(last+1);
  buttons[next]?.click();
});
for(const control of ['play','play3d','motionPlayback','diagramPlayback'])listen($(control),'click',toggle);
listen($('timelineJump'),'change',event=>{
  if(event.target.value==='')return;
  const mark=timelineEvents()[Number(event.target.value)];
  if(mark)seek(mark.frame,mark.kind);
});
listen($('specToggle'),'click',()=>{
  pause();$('specDialog').showModal();
});
listen($('specDialog'),'close',()=>$('specToggle').focus({preventScroll:true}));
const readingGuideToggle=$('readingGuideToggle');
if(readingGuideToggle){
  const readingGuide=$('readingGuideDialog');
  listen(readingGuideToggle,'click',()=>{pause();readingGuide.showModal();});
  listen(readingGuide,'close',()=>readingGuideToggle.focus({preventScroll:true}));
}
listen($('prevCut'),'click',()=>moveCut(-1));
listen($('nextCut'),'click',()=>moveCut(1));
listen(zoomPrevCut,'click',()=>moveCut(-1,true));
listen(zoomNextCut,'click',()=>moveCut(1,true));
listen(imageDialog,'keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  moveCut(event.key==='ArrowLeft'?-1:1,true);
});
listen(imageDialog,'close',()=>{
  cutStrip.querySelector('figure.active .image-button')?.focus({preventScroll:true});
});
for(const nav of [cutSequence,cycleSteps,cycleHits])listen(nav,'keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  const direction=event.key==='ArrowLeft'?-1:1;
  if(ui.p.move==='cycle'){
    const next=direction<0?event.target.previousElementSibling:event.target.nextElementSibling;
    if(next){seekCut(+next.dataset.cutSeek);next.focus();}
  }else{
    moveCut(direction);
    cutSequence.querySelector('[aria-current="step"]')?.focus();
  }
});
listen($('reset'),'click',()=>seek(playbackStart()));
listen($('prev'),'click',()=>seek(playbackFrame()-1));
listen($('next'),'click',()=>seek(playbackFrame()+1));
for(const range of sliders){
  listen(range,'input',()=>seek(range.value));
  // A range input owns its drag while the common reader handles pan elsewhere.
  listen(range,'touchstart',event=>event.stopPropagation(),{passive:true});
}
function syncPlaybackPreferences(){
  ui.preferences(shared);
  $('speed').value=String(ui.speed);
  $('loop').checked=ui.loop;
}
listen($('speed'),'change',e=>{
  shared.speed=Number(e.target.value);
  syncPlaybackPreferences();
});
listen($('loop'),'change',e=>{
  shared.loop=e.target.checked;
  syncPlaybackPreferences();
});
for(const button of all('.dialog-close'))listen(button,'click',()=>button.closest('dialog').close());
function openDiagram(opener){
  diagramOpener=opener;
  diagramDialog.showModal();
  diagramDialog.append(panel);
}
listen(diagramZoom,'click',()=>openDiagram(diagramZoom));
listen(fallbackDiagram,'click',()=>openDiagram(fallbackDiagram));
listen(diagramDialog,'close',()=>{
  diagramHome.append(panel);
  diagramOpener.focus({preventScroll:true});
});
listen(motionZoom,'click',()=>{
  if(!surface.available)return;
  $('view3dDialog').showModal();$('view3dMount').append($('gameView'));resizeMotion();render();
});
listen($('view3dDialog'),'close',()=>{
  $('motionStage').prepend($('gameView'));$('gameView').style.removeProperty('--hud-scale');resizeMotion();render();
});
function resize(){
  if(!active)return;
  resizeMotion();
  fitFramePins();
  render();
}
listen(window,'resize',resize);
document.fonts.ready.then(resize);

function activate(reveal=false){
  if(disposed)return;
  const attempt=shared.blinkExercise;
  if(attempt?.page===initialPage){
    delete shared.blinkExercise;
    const branch=attempt.branch?'branchB':'branchA';
    shared.blinkBranch=attempt.branch;
    if(initialPage===14)blinkAttackPath.value=attempt.hit?'toward':'across';
    const choice=initialPage===15?(attempt.follow||'normal'):
      initialPage===14&&attempt.swap?'swap'+branch:branch;
    setPage(initialPage,false,choice);
  }
  if(ui.p.page===15&&shared.blinkBranch!==successLeadBranch)setMode(ui.mode.id,false,false);
  if(ui.p.page===16&&shared.blinkBranch!==carryBranch){
    carryBranch=shared.blinkBranch;
    setPage(16);
  }
  if(shared.blinkFocusPage===ui.p.page){
    const heading=query('h1');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    delete shared.blinkFocusPage;
  }
  syncPlaybackPreferences();
  if(active){
    // Mobile paper has no dimensions until the reader reveals the sheet.
    if(reveal)resize();
    return;
  }
  active=true;
  paintLayers(true);
  delete root.dataset.inputLock;
  boardBuffer.select(ui.route,ui.tick);
  surface.select(planForRoute(ui.p.page,ui.route));
  resize();
}
function suspend(){
  if(!active)return;
  active=false;
  paintLayers(false);
  root.dataset.preparation="idle";
  ui.pause();
  stopClock();
  boardBuffer.release();
  surface.release();
}
function stopClock(){
  if(animationFrame!==undefined)cancelAnimationFrame(animationFrame);
  animationFrame=undefined;
}
function render(advance=false){
  if(disposed)return;
  if(active&&surface.scope?.route!==ui.route){
    ui.pause();
    delete root.dataset.inputLock;
    boardBuffer.select(ui.route,ui.tick);
    surface.select(planForRoute(ui.p.page,ui.route));
  }
  try{presenter.present(ui,advance===true);}
  catch(error){
    if(!surface.available)throw error;
    ui.pause();stopClock();surface.invalidate(error);return;
  }
  if(!ui.running||!active||surface.preparing)stopClock();
  else if(animationFrame===undefined)animationFrame=requestAnimationFrame(clock);
}
function clock(now){
  animationFrame=undefined;
  if(!ui.running||!canRun())return;
  const displayed=surface.asynchronous?surface.receipt?.frame??null:ui.tick;
  // Schedule every 1x worker draw for the next paint, not for the start
  // of the previous paint. Allow half a 60 Hz tick for render and transfer.
  // The playback clock still requires a receipt for every integer frame.
  const target=surface.asynchronous&&ui.speed===1?performance.now()+1000/120:now;
  ui.advance(target,displayed);
  root.dataset.pendingPlaybackFrames=String(Math.round(ui.pendingFrames*100)/100);
  render(true);
}
setPage(initialPage);
function handlePlaybackKey(event){
  if(!active||disposed)return;
  event.preventDefault();
  if(!canRun()||event.repeat&&event.code==='Space')return;
  if(event.code==='Space')toggle();
  else seek(playbackFrame()+(event.key==='ArrowLeft'?-1:1));
}
return {
  activate,suspend,handlePlaybackKey,
  programCount:()=>surface.available?(surface.view?.renderer?.info?.programs?.length??surface.receipt?.programs??0):0,
  isPending:()=>surface.preparing,
  isProtected:()=>ui.running||Boolean(root.querySelector('dialog[open]')),
  reset(){if(!disposed)setPage(initialPage);},
  pause(){if(ui.running)pause();},
  dispose(){
    if(disposed)return;
    disposed=true;
    suspend();
    listeners.abort();
  }
};

}
