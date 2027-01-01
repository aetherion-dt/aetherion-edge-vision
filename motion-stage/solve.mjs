import {framing} from './framing.mjs';
export const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(n,min));
export const median=seq=>{
  const a=seq.filter(Number.isFinite).sort((x,y)=>x-y);
  return a.length?(a[a.length>>1]+a[(a.length-1)>>1])*.5:0;
};
const len2=(a,b,r=1)=>Math.hypot(r*(b[0]-a[0]),b[1]-a[1]);
const norm=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const mix=(a,b,t=.5)=>a.map((v,i)=>v+t*(b[i]-v));
export const project=(p,f,r)=>[.5+p[0]*f/(-p[2]*r),.5-p[1]*f/(-p[2])];
const cast=(p,d,f,r)=>[(p[0]-.5)*r*d/f,(.5-p[1])*d/f,-d,p[3]??1];
const sections=[[11,12],[11,23],[12,24],[11,13],[12,14],[23,25],[24,26],[25,27],[26,28],[23,24]];
function camera(person,f,r,prev,amount) {
  const {p,local}=person;
  // Estimate root depth from the median projected length of visible bones.
  // The original image bearings constrain x and y even when depth is noisy.
  const ratios=[];
  for(const [a,b] of sections){
    const visible=Math.min(p[a][3],p[b][3]);
    const image=len2(p[a],p[b],r), real=len2(local[a],local[b]);
    if(visible>.45&&image>.022&&real>.055)
      ratios.push(f*real/image-(local[a][2]+local[b][2])*.5);
  }
  let d=clamp(median(ratios)||prev?.d||2,.6,14);
  if(prev) d=prev.d+(d-prev.d)*(.12+.35*amount);
  return {xyz:p.map((v,i)=>cast(v,Math.max(.35,d+local[i][2]),f,r)),d};
}
const chains=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20]];
export {chains};
function solvedHands(source,xyz,f,r){
  return source.hands.map((q,i)=>{
    if(!q)return null;
    const wrist=xyz[i+15],scale=-wrist[2]*r/f;
    const raw=q.map(a=>[(a[0]-q[0][0])*scale,-(a[1]-q[0][1])*scale/r,-(a[2]-q[0][2])*scale]);
    const k=clamp(.091/Math.max(.02,norm(raw[0],raw[9])),.44,1.75);
    return raw.map(a=>a.map((v,j)=>wrist[j]+v*k));
  });
}
function interpPerson(a,b,u,smooth=false) {
  const m=(x,y)=>x&&y?mix(x,y,u):u<.5?x:y;
  const result={...b,inferred:[0,1].map(i=>!!(b.inferred?.[i]||(!smooth&&a.inferred?.[i]))),xyz:b.xyz.map((p,j)=>mix(a.xyz[j],p,u)),
    skull:m(a.skull,b.skull),face:m(a.face,b.face),
    fingers:b.fingers.map((h,k)=>{
      if(a.fingers[k]&&h)return h.map((v,j)=>mix(a.fingers[k][j],v,u));
      return smooth?h:(u<.5?a.fingers[k]:h);
    })};
  if(!smooth)result.p=b.p.map((v,j)=>mix(a.p[j],v,u));
  else if(!b.face)result.face=null;
  return result;
}
export function jointAngle(p,q,r) {
  const a=norm(p,q),b=norm(q,r),c=norm(p,r);
  if(a*b<.0001)return 0;
  return Math.acos(clamp((a*a+b*b-c*c)/(2*a*b),-1,1))*180/Math.PI;
}
export function metrics(x){
 const p=x.xyz,base=mix(p[23],p[24]),neck=mix(p[11],p[12]),high=Math.max(.001,norm(base,neck));
 const bend=Math.acos(clamp((neck[1]-base[1])/high,-1,1))*180/Math.PI;
 const arm=[0,1].map(i=>jointAngle(p[11+i],p[13+i],p[15+i]));
 return {bend,arm,base,neck,recognised:[11,12,13,14,15,16,23,24,25,26,27,28].filter(i=>p[i][3]>.5).length};
}
export class Reconstruction{
 constructor(header,amount=.4){this.f=header.focal||1.42;this.r=header.width/header.height;this.amount=amount;this.cache=new Map()}
 step(frame){
   const {f,r}=this;
   const people=frame.people.map(person=>{
     const last=this.cache.get(person.id),dt=last?frame.t-last.t:1;
     const prev=dt>0&&dt<.23?last:null;
     const u=this.amount?1-Math.exp(-dt/(.008+.085*this.amount)):1;
     const g=person.xyz?{xyz:person.xyz,skull:person.skull,d:-person.xyz[23][2]}:camera(person,f,r,prev,1-this.amount);
     const fingers=person.fingers??solvedHands(person,g.xyz,f,r);
     let refined=false;
     if(person.ego)for(let j=0;j<2;j++){
       const k=person.ego[j];if(!k)continue;
       const wr=g.xyz[j+15];
       fingers[j]=k.map(v=>v.map((x,z)=>x+wr[z]));refined=true;
     }
     let a={...g,refined,cropped:person.cropped,inferred:person.inferred,rejoined:person.rejoined,id:person.id,shirt:person.shirt,crown:person.crown,p:person.p,face:person.face,fingers,t:frame.t};
     if(prev){
       const speed=norm(a.xyz[11],prev.xyz[11])/dt;
       const weight=clamp(u+Math.min(1,speed/4)*(1-u));
       a=interpPerson(prev,a,weight,true);
     }
     this.cache.set(a.id,a);return a;
   });
   for(const [k,x] of this.cache)if(frame.t-x.t>.7)this.cache.delete(k);
   return {t:frame.t,people};
 }
}
export function makeClip(data,smooth){
  const camera=new Reconstruction(data,smooth);
  const frames=data.frames.map(v=>camera.step(v));
  const y=[],x=[],z=[],whole=[];
  const heights=[],chest=[];
  for(const frame of frames)for(const actor of frame.people){
    const p=actor.xyz;
    const m=metrics(actor);x.push(m.base[0]);z.push(m.base[2]);chest.push(m.neck[1]);
    if(p[27][3]>.42||p[28][3]>.42){
      const ankle=Math.min(p[27][1],p[28][1]);
      y.push(ankle-.075);heights.push(p[0][1]-ankle+.22);whole.push(actor.id);
    }
  }
  const upper=whole.length<frames.length*.26;
  const origin=[median(x),upper?median(chest)-.29:median(y)+.85,median(z)];
  const ground=upper?origin[1]-.68:median(y);
  const ids=[...new Set(frames.flatMap(f=>f.people.map(x=>x.id)))];
  const typicalHeight=clamp(median(heights),1.4,2.1);
  const radius=Math.max(upper?.56:typicalHeight*.60,...x.map(a=>Math.min(2.5,Math.abs(a-origin[0]))*.70+.35));
  const inspection=data.source==='exchange'?framing(frames,data.rate,[5.3])
    :data.source==='own'?framing(frames,data.rate,data.frames.filter(f=>f.cut).map(f=>f.t))
    :data.body==='gem'?framing(frames,data.rate,[]):null;
  return {frames,inspection,origin,ground,radius,upper,ids,aspect:camera.r,focal:camera.f,rate:data.rate,seconds:data.seconds};
}
// Restrict inspection to one track without filtering the source or export.
export function inspectTrack(clip,id){
  if(id==null||!clip.ids.includes(id))return clip;
  const frames=clip.frames.map(f=>({t:f.t,people:f.people.filter(a=>a.id===id)}));
  const starts=frames.filter((f,i)=>f.people.length&&!frames[i-1]?.people.length).map(f=>f.t);
  const first=frames.find(f=>f.people.length).people[0];
  const {neck,base}=metrics(first);
  return {...clip,frames,starts,selected:id,ids:[id],origin:mix(base,neck),paired:clip.paired,
    inspection:framing(frames,clip.rate,[])};
}

export function readAt(rows,t) {
  if(!rows.length)return {people:[],t};
  let lo=0,hi=rows.length-1;
  if(t<=rows[0].t)return rows[0];
  if(t>=rows[hi].t)return rows[hi];
  while(hi-lo>1){const mid=(lo+hi)>>1;if(rows[mid].t<=t)lo=mid;else hi=mid}
  const a=rows[lo],b=rows[hi],u=(t-a.t)/(b.t-a.t);
  return {t,people:(u<.5?a.people:b.people).map(p=>{
    const x=a.people.find(e=>e.id===p.id),y=b.people.find(e=>e.id===p.id);
    return x&&y&&b.t-a.t<.24?interpPerson(x,y,u):p;
  })};
}
export const skeleton=[[7,2,0,5,8],[11,12,24,23,11],[11,13,15],[12,14,16],[23,25,27,29,31,27],[24,26,28,30,32,28]];

// Pick the middle of the longest interval at the maximum observed count.
export function groupMoment(frames){
  let count=0,start=0,longest=0,time=0;
  for(const [i,frame] of frames.entries()){
    const n=frame.people.length;
    if(n>count){count=n;longest=0;start=i}
    if(n!==count||n===0){start=i+1;continue}
    const length=i-start+1;
    if(length>longest){
      longest=length;time=frames[start+Math.floor(length/2)].t;
    }
  }
  return {count,time};
}
