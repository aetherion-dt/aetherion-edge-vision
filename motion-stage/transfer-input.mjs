// Local measurements in a calibrated Y-down frame. The optional work area
// expresses a transport task with arbitrary horizontal orientation.
import {stations} from './transfer-model.mjs';

const row=(a,n,limit=10000)=>Array.isArray(a)&&a.length===n&&
  a.every(x=>Number.isFinite(x)&&Math.abs(x)<=limit);
const goodPoint=p=>row(p,3);
const range=(v,low,high)=>Number.isFinite(v)&&v>=low&&v<=high;
function reject(reason){throw new TypeError(reason)}
const vector=v=>{
  const size=Math.hypot(...v);
  if(!range(size,.98,1.02))reject('badPose');
  return v.map(q=>q/size);
};

function areaOf(area,profile){
 if(area===undefined){
   if(!['transfer','return'].includes(profile))reject('badArea');
   return {...stations[profile],custom:true,hand:'both'};
 }
 if(!goodPoint(area?.start)||!goodPoint(area?.end))reject('badArea');
 const {start,end,hand='both',rise=55}=area;
 const span=Math.hypot(start[0]-end[0],start[2]-end[2]);
 const {horizontal=Math.min(139,Math.floor(.42*span)),approach=126,flat=Math.min(43,rise-10)}=area;
 if(!range(span,180,1500)||Math.abs(start[1]-end[1])>400||
    !range(horizontal,45,.47*span)||!range(rise,25,200)||!range(approach,50,360)||
    !range(flat,10,rise-5)||!['left','right','both'].includes(hand)||
    (area.returnsToStart!=null&&typeof area.returnsToStart!=='boolean'))reject('badArea');
 return {start,end,custom:true,hand,rise,horizontal,flat,approach,returnsToStart:!!area.returnsToStart};
}

export function readTransfer(text,profile='transfer'){
 if(typeof text!=='string'||text.length>8*1024*1024)reject('badTrack');
 let input;
 try{input=JSON.parse(text)}catch{reject('badTrack')}
 if(input?.fps!==30||!row(input.cal,3)||!range(input.cal[0],80,4000)||
    !range(input.cal[1],0,960)||!range(input.cal[2],0,600)||
    !Array.isArray(input.frames)||!range(input.frames.length,30,900))reject('badTrack');
 const first=input.first??0;
 if(!Number.isInteger(first)||!range(first,0,1e8))reject('badTrack');
 const area=areaOf(input.workArea,profile);
 const frames=input.frames.map(item=>{
   if(!row(item?.head,7,20))reject('badPose');
   const head=item.head.slice(0,3).concat(vector(item.head.slice(3)));
   const {hands,surfaces}=item;
   if(!Array.isArray(hands)||hands.length!==2||!hands.every(h=>
     h===null||Array.isArray(h)&&h.length===21&&h.every(goodPoint)))reject('badJoints');
   if(!Array.isArray(surfaces)||surfaces.length>64||!surfaces.every(p=>
     row(p,5,2e6)&&goodPoint(p.slice(0,3))&&Number.isInteger(p[3])&&
     range(p[3],0,960*600)&&range(p[4],0,10000)))reject('badSurface');
   return {head,hands,surfaces};
 });
 // Exclude filenames, supplied labels, identities and inferred events.
 return {area,record:{cal:input.cal,frames,first,fps:30}};
}

export function checkMovie(video,count){
 if(video.videoWidth!==960||video.videoHeight!==600||!Number.isFinite(video.duration)||
    Math.abs(video.duration*30-count)>.51)reject('badLength');
}

// Locate a continuous observed interval without consulting inferred samples.
export function windowFor(report,c,hand=0){
 if(!c)return null;
 const stop=c.drop??c.arrival??report.rows.length;
 const mid=(c.lift+stop)/2;
 let best=null;
 for(let i=c.lift+1;i+8<stop;i++){
   if(best!=null&&Math.abs(i+4-mid)>=Math.abs(best+4-mid))continue;
   const visible=report.rows.slice(i-1,i+9).every(r=>
     r.observed&&r.hands[hand]&&!r.repaired[hand]&&r.hands[1-hand]&&!r.repaired[1-hand]);
   if(visible)best=i;
 }
 return best;
}
