// Track numbers last only for the current shot. No biometric template is used.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dist=(a,b,ratio=1)=>Math.hypot((a[0]-b[0])*ratio,a[1]-b[1]);
const average=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
const mid=p=>average(average(p[11],p[12]),average(p[23],p[24]));
const safe=(p,k)=>p?.[k]?.length>=2 && p[k].slice(0,2).every(Number.isFinite);
const confidence=p=>p?.[3]??1;
const colour=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))/442;
const mix=(a,b,f)=>a.map((v,k)=>v+(b[k]-v)*f);
const anchors=[0,11,12,13,14,23,24,25,26];
const bodySize=(p,r)=>Math.max(.053,dist(p[11],p[23],r),dist(p[12],p[24],r));

// For the small number of simultaneous subjects, a bit mask gives the
// minimum total cost including unassigned detections, without a dependency.
export function assign(items,targets,score,penalty,put) {
 if(!items.length||!targets.length)return;
 const edges=items.map(a=>targets.map(b=>score(a,b)));
 const cache=new Map();
 function search(i,used) {
   if(i===items.length)return {cost:0};
   const key=used+'|'+i;
   if(cache.has(key))return cache.get(key);
   const rest=search(i+1,used);
   let best={cost:penalty+rest.cost,index:-1,rest};
   for(let j=0;j<targets.length;j++){
     const e=edges[i][j];
     if(!(e<penalty)||(used&(1<<j)))continue;
     const branch=search(i+1,used|(1<<j));
     if(e+branch.cost<best.cost)best={cost:e+branch.cost,index:j,rest:branch};
   }
   cache.set(key,best);return best;
 }
 let cur=search(0,0);
 for(let i=0;i<items.length;i++){
   if(cur.index>=0)put(items[i],targets[cur.index]);
   cur=cur.rest;
 }
}
function shapeError(p,q,r) {
 let total=0,weight=0;
 for(const i of anchors){
  const k=Math.min(confidence(p.p[i]),confidence(q.p[i]));
  if(k<.32)continue;
  const point=actor=>[0,1].map(j=>(actor.p[i][j]-actor.m[j])/actor.span);
  total+=k*Math.min(1.4,dist(point(p),point(q),r));weight+=k;
 }
 return weight>1?total/weight:1;
}
export function observations(input,r) {
 const output=[];
 for(const item of input) {
   const p=item.p;
   if(!anchors.every(k=>safe(p,k)))continue;
   const sample={...item,span:bodySize(p,r),m:mid(p),shirt:item.shirt??[110,110,110]};
   const duplicate=output.some(a=>dist(a.m,sample.m,r)<.12*sample.span &&
    Math.abs(Math.log(a.span/sample.span))<.22 && shapeError(a,sample,r)<.16 &&
    colour(a.shirt,sample.shirt)<.095);
   if(!duplicate)output.push(sample);
 }
 return output;
}
function score(p,track,time,r) {
 const dt=time-track.t;
 const predicted=track.m.map((x,k)=>x+track.velocity[k]*Math.min(.48,dt));
 const size=Math.max(.076,(track.span+p.span)/2);
 const position=dist(predicted,p.m,r)/size, prior=dist(track.m,p.m,r)/size;
 const appearance=colour(track.shirt,p.shirt);
 const change=Math.abs(Math.log(p.span/track.span));
 if(change>.95 || prior>1.14+dt*4) return Infinity;
 if(dt>.34 && (appearance>.27||change>.51||position>1.65))return Infinity;
 const nearby=Math.min(position,.2+prior);
 return nearby/(1+dt*1.24)+.42*change+1.36*appearance+.27*shapeError(track,p,r)+.26*dt;
}
export class TrackSet {
 constructor(){this.active=[];this.next=1;this.time=-1;}
 reset(){this.active=[];this.time=-1;}
 update(input,t,r=1) {
   if(t<=this.time)this.reset();
   this.time=t;
   const poses=observations(input,r);
   const live=this.active.filter(a=>t-a.t<(a.crossing?.91:.55));
   assign(poses,live,(p,q)=>score(p,q,t,r),1.43,(p,a)=>{p.previous=a;});
   const loose=live.filter(a=>!poses.some(p=>p.previous===a));
   for(const p of poses) {
     const a=p.previous, dt=a?t-a.t:0;
     const crossing=poses.some(q=>p!==q && dist(p.m,q.m,r)<Math.max(p.span,q.span)*1.36);
     p.id=a?.id??this.next++;
     p.rejoined=!!a&&dt>.18;
     p.t=t;p.crown=a?.crown;
     p.crossing=crossing;
     p.velocity=p.m.map((v,j)=>{
       if(!a)return 0;
       const measured=clamp((v-a.m[j])/Math.max(.016,dt),-2.5,2.5);
       if(p.rejoined)return measured*.45;
       const gain=crossing?.27:.48;
       return a.velocity[j]+gain*(measured-a.velocity[j]);
     });
     if(a){
       p.shirt=mix(a.shirt,p.shirt,crossing?.012:.15).map(Math.round);
       p.span=p.span*.45+a.span*.55;
     }
   }
   this.active=poses.concat(loose).slice(0,9);
   return poses;
 }
 finish(poses) {
   for(const p of poses)delete p.previous;
 }
}

function wristScore(hand,slot,r) {
 const {p,k}=slot, wrist=p.p[15+k], old=p.previous?.hands?.[k];
 const trust=confidence(wrist);
 if(trust<.19)return Infinity;
 const expected=dist(hand[0],wrist,r)/p.span;
 const hints=[[4,21+k],[8,19+k],[20,17+k]].filter(([,j])=>confidence(p.p[j])>.43);
 const tip=hints.length?hints.reduce((s,[i,j])=>s+dist(hand[i],p.p[j],r)/p.span,0)/hints.length:expected;
 const flow=old && !p.rejoined?dist(old[0],hand[0],r)/p.span:0;
 return expected+.26*tip+.07*Math.min(flow,1)+.15*(1-trust);
}
export function fitHands(persons,hands,r) {
 const slots=persons.flatMap(p=>[0,1].map(k=>({p,k})));
 const candidates=[];
 for(const hand of hands) {
   if(!hand||hand.length!==21||!hand.every(pt=>pt.every(Number.isFinite)))continue;
   if(candidates.some(a=>[0,5,9,17].every(j=>dist(a[j],hand[j],r)<.012)))continue;
   candidates.push(hand);
 }
 assign(candidates,slots,(a,b)=>wristScore(a,b,r),.57,(a,b)=>{
   const margin=slots.filter(other=>other!==b).map(q=>wristScore(a,q,r)-wristScore(a,b,r));
   // A close pair of wrists is not enough evidence to assign fingers.
   if(margin.some(x=>x<.04))return;
   b.p.hands[b.k]=a;
 });
 for(const p of persons) {
   const a=p.previous;
   p.inferred=[false,false];
   p.lastDirect=[0,1].map(k=>{
    if(p.hands[k])return p.t;
    const last=a?.lastDirect?.[k],hand=a?.hands?.[k],wrist=p.p[15+k];
    if(hand && Number.isFinite(last)&&p.t-last<=.14 &&
        confidence(wrist)>.62 && dist(wrist,a.p[15+k],r)<.54*p.span &&
        !slots.some(slot=>(slot.p!==p||slot.k!==k)&&dist(wrist,slot.p.p[slot.k+15],r)<.24*p.span)){
       p.hands[k]=hand.map(v=>[v[0]+wrist[0]-a.p[15+k][0],v[1]+wrist[1]-a.p[15+k][1],v[2]]);
       p.inferred[k]=true;
    }
    return last;
   });
 }
}
export function linkShots(clip,boundaries=[]) {
 const tracker=new TrackSet();
 const frames=clip.frames.map((frame,j)=>{
   if(boundaries.some(t=>frame.t>=t&&clip.frames[j-1]?.t<t))tracker.reset();
   const rows=tracker.update(frame.people,frame.t,clip.width/clip.height);
   const people=rows.map(({id,rejoined,crossing,p,xyz,local,shirt,hands,face,crown,skull})=>
     ({id,rejoined,crossing,p,xyz,local,shirt,hands,face,crown,skull}));
   tracker.finish(rows);
   return {...frame,people};
 });
 return {...clip,frames};
}

// Count missing samples strictly between the last observation and a relink.
// Elapsed time between the two detections includes one extra sample interval.
export function longestRejoin(frames, rate, track=null) {
  if (!(rate > 0) || !Number.isFinite(rate)) return null;
  const last = new Map();
  let gap = null;
  frames.forEach(({people,t},i)=>{
    for (const person of people) {
      if(track!==null&&person.id!==track)continue;
      const prior = last.get(person.id);
      if (person.rejoined && prior != null && i > prior + 1) {
        const count = i - prior - 1;
        if (!gap || count > gap.count) {
          gap = {id:person.id, count, duration:count/rate, from:frames[prior+1].t, until:t};
        }
      }
      last.set(person.id,i);
    }
  });
  return gap;
}

// A file can be reviewed in both directions. Remove single-frame extra
// tracks and use nearby observations to distinguish re-entry from a cut.
// This pass never creates joints for a missing body.
export function reviewRecording(frames,aspect) {
 const seen=new Map(),shots=[];
 let start=0;
 for(const [i,f] of frames.entries()){
   if(f.cut)start=i;
   const shot=shots[start]??={length:0};
   shot.length++;
   shots[i]=shot;
   for(const p of f.people){
     const list=seen.get(p.id)??[];
     list.push({at:i,pose:p});seen.set(p.id,list);
   }
 }
 const reject=new Set();
 for(const samples of seen.values())for(const [j,{at,pose}] of samples.entries()){
   // Ignore an isolated reversal of the torso axis between two consistent
   // neighbours. A missing observation has no interpolated replacement.
   const prev=samples[j-1],next=samples[j+1];
   if(prev?.at!==at-1||next?.at!==at+1||frames[at].cut||frames[at+1].cut)continue;
   const axis=({p})=>{
     const [x,y]=average(p[11],p[12]),[u,v]=average(p[23],p[24]);
     const dx=aspect*(x-u),dy=y-v,m=Math.hypot(dx,dy)||1;
     return [dx/m,dy/m];
   };
   const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
   const l=axis(prev.pose),m=axis(pose),r=axis(next.pose);
   if(dot(l,r)>.77&&dot(l,m)<-.6&&dot(r,m)<-.6)reject.add(pose);
 }
 let tracks=[],next=1;
 return frames.map((f,i)=>{
   if(f.cut)tracks=[];
   const allowSingle=f.people.length===1&&(!f.regions||shots[i].length<4);
   const input=f.people.filter(p=>!reject.has(p)&&(allowSingle||seen.get(p.id).length>1));
   const fresh=observations(input.map(p=>({...p,shirt:p.observed??p.shirt})),aspect);
   const memory=tracks.filter(a=>f.t-a.t<=1.85);
   const used=new Set();
   const cost=(p,q)=>{
     const dt=f.t-q.t;
     const size=(q.span+p.span)*.5;
     const distance=dist(p.m,q.m,aspect)/size;
     const tint=colour(p.shirt,q.shirt);
     const scale=Math.abs(Math.log(p.span/q.span));
     if(dt>.52){
       // A long gap needs a second continuing track and distinct colours.
       const partner=memory.find(other=>other!==q&&f.t-other.t<.23&&colour(other.shirt,q.shirt)>.125);
       if(q.hits<3||!partner||fresh.length!==2||tint>.092||scale>.48||distance>1.65)return Infinity;
       return .75+distance*.27+tint*2+scale*.25;
     }
     if(distance>1.28+dt*3.5||scale>1.02)return Infinity;
     const forecast=q.m.map((v,j)=>v+Math.min(.22,dt)*q.velocity[j]);
     const travel=Math.min(distance+.22,dist(p.m,forecast,aspect)/size);
     return travel*.66+Math.min(.47,tint*3.62)+.21*scale+.12*shapeError(p,q,aspect)+.33*dt;
   };
   assign(fresh,memory,cost,1.41,(p,q)=>{p.prev=q;used.add(q)});
   const current=fresh.map(p=>{
     const q=p.prev,dt=q?f.t-q.t:0;
     const velocity=p.m.map((v,j)=>q&&dt>0&&dt<.26?
       q.velocity[j]*.62+.38*clamp((v-q.m[j])/dt,-2,2):0);
     const shirt=q?mix(q.shirt,p.shirt,colour(q.shirt,p.shirt)>.14?.02:.17).map(Math.round):p.shirt;
     const id=q?.id??next++;
     const state={...p,velocity,id,shirt,t:f.t,hits:(q?.hits??0)+1,prior:p.id};
     delete state.prev;
     p.id=id;p.shirt=shirt;p.rejoined=!!q&&dt>.17;
     if(!q||q.prior!==state.prior){
       p.hands=p.hands.map((h,j)=>p.inferred?.[j]?null:h);
       p.inferred=[false,false];
     }
     delete p.prev;
     return state;
   });
   tracks=current.concat(memory.filter(q=>!used.has(q))).slice(0,8);
   const people=fresh.map(({m,span,observed,...p})=>p);
   return {...f,people};
 });
}
