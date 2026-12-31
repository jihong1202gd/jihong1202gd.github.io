// Only fetches owned by this pool count toward the limit. Browser hints and GPU work are separate.
export class TransferPool {
  constructor({load,refresh,limit,online,emit,protectedKey=()=>false,clock=Date.now,random=Math.random}) {
    Object.assign(this,{load,refresh,limit,online,emit,protectedKey,clock,random});
    this.jobs=new Map(); this.live=new Set(); this.blocked=new Map();
    this.yielded=new Set(); this.serial=0;
  }
  request(key,url,spec,{signal,priority=0}={}) {
    if(signal?.aborted)return Promise.reject(signal.reason);
    let j=this.jobs.get(key);
    if(!j){
      j={key,url,spec,order:++this.serial,users:new Set(),failures:0,corrupt:0};
      this.jobs.set(key,j);this.emit('queue',j);
    }
    const result=new Promise((ok,fail)=>{
      const u={ok,fail,priority,signal};
      u.cancel=()=>{
        if(!j.users.delete(u))return;
        fail(signal.reason);this.emit('release',j);
        if(!j.users.size){
          clearTimeout(j.timer);this.jobs.delete(key);j.controller?.abort();
        }
        this.rank(j);this.pump();
      };
      j.users.add(u);signal?.addEventListener('abort',u.cancel,{once:true});
      this.rank(j);
    });
    this.pump();return result;
  }
  rank(j){
    const old=j.rank;
    j.rank=Math.min(...Array.from(j.users,u=>u.priority));j.priority=j.rank<2?'high':'low';
    if(old>j.rank)this.emit('promote',j);
  }
  pump(){
    if(!this.online())return;
    const sorted=Array.from(this.jobs.values()).filter(j=>!j.timer&&!this.live.has(j)&&!this.blocked.has(j.key))
      .sort((a,b)=>a.rank-b.rank||a.order-b.order);
    for(const j of sorted){
      if(j.rank===2&&Array.from(this.jobs.values()).some(x=>x.rank<2&&!x.timer&&!this.blocked.has(x.key)))break;
      if(this.live.size>=this.limit()){
        if(j.rank<2&&!Array.from(this.live).some(x=>x.yielding)){
          const last=Array.from(this.live).filter(x=>x.rank===2&&!this.protectedKey(x,j)&&!x.received&&!x.controller.signal.aborted&&!this.yielded.has(x.key)).sort((a,b)=>b.order-a.order)[0];
          if(last){this.yielded.add(last.key);last.yielding=true;this.emit('yield',last);last.controller.abort();}
          else if(!j.reserved){j.reserved=true;this.emit('reserve',j);}
        }
        break;
      }
      this.live.add(j);j.received=false;j.controller=new AbortController();this.emit('start',j);void this.run(j);
    }
  }
  finish(j,blob){
    this.jobs.delete(j.key);this.emit('complete',j);
    for(const u of j.users){
      u.signal?.removeEventListener('abort',u.cancel);
      if(!u.signal?.aborted)u.ok(blob);
    }
    j.users.clear();
  }
  wake(){
    if(this.online()){this.blocked.clear();this.pump();}
  }
  async run(j){
    try{
      const blob=await this.load(j);
      if(this.jobs.get(j.key)===j&&!j.yielding)this.finish(j,blob);
    }catch(e){
      if(this.jobs.get(j.key)!==j||j.yielding)return;
      if([401,403,404,410,415].includes(e.status)||(e.code==='integrity'&&++j.corrupt>=2)){
        this.blocked.set(j.key,true);this.emit('quarantine',j);
        if(!j.checked){j.checked=true;void this.refresh(j).catch(()=>{});}
        return;
      }
      const base=[900,1800,3600][j.failures++]??30000;
      const ms=Math.max(e.retryAfterMs||0,Math.ceil(base*(1+this.random()*.15)));
      this.emit('retry',j,ms);
      const until=this.clock()+ms;
      const resume=()=>{
        if(this.jobs.get(j.key)!==j)return;
        const left=until-this.clock();
        if(left>0)j.timer=setTimeout(resume,Math.min(left,2147483647));
        else{j.timer=null;this.pump();}
      };resume();
    }finally{
      if(j.yielding){j.yielding=false;this.emit('requeue',j);}
      this.live.delete(j);this.pump();
    }
  }
}
