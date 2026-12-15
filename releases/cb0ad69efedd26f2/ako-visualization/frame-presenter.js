
import { ImpactHistory } from './frame-source.js';

// One packet per integer sample. Fractional drawing is confined to the diagram,
// so it cannot replay contacts, spend resources or reselect a cut.
export class FramePresenter {
  #history=new ImpactHistory();
  #last;
  #ports;
  #trails=[];
  #impacts=[];
  constructor(ports){this.#ports=ports;}
  present(session,advance=false){
    const p=this.#ports;
    const inBetween=advance&&session.running&&this.#last?.route===session.route&&
      this.#last.time.cursorF===session.tick;
    const packet=inBetween?this.#last:session.sample();
    const {route,state,time}=packet;
    const motion=p.motion();
    if(!inBetween){
      this.#last=packet;
      this.#impacts=this.#history.collect(packet);
      const poseAt=state.prelude?local=>route.read(time.cursorF-state.f+local):route.read;
      motion?.paint(state,poseAt,this.#impacts);
      this.#trails=motion?.diagramTrails()??[];
    }
    const drawSample=advance&&session.running&&session.frame>time.cursorF?route.read(session.frame):state;
    const pose=motion?.diagramPose(drawSample!==state||inBetween?drawSample:null,drawSample.p.page);
    p.diagram.present(packet,{state:drawSample,pose,trails:this.#trails,impacts:this.#impacts,interpolating:inBetween});
    if(inBetween)return;
    p.hud(packet);
    p.storyboard(packet);
    p.specs(packet);
    p.timeline(packet);
  }
}
