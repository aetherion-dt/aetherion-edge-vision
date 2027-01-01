import data from './observations.json' with {type:'json'}
export const clips=data.clips
export const revision=data.source
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const mean=(v)=>v.reduce((s,n)=>s+n,0)/v.length
export const views=['track','switch','block']
export const samples=Object.values(clips).flatMap(c=>c.frames.slice(1))
export const sources=Object.keys(clips)
export function landing(view){
 return view==='switch'?{view,clip:'9928',frame:4}:view==='block'?{view,clip:'2428',frame:8}:{view:'track',clip:'2426',frame:12}
}
export function read(q){
 let view=views.includes(q.get('view'))?q.get('view'):q.get('clip')==='9928'?'switch':'track'
 let profile=landing(view)
 const clip=sources.includes(q.get('clip'))?q.get('clip'):profile.clip
 if(view==='switch'&&clip!=='9928')view='track'
 const n=q.get('n')
 const frame=n===null?-1:clips[clip].frames.findIndex(row=>String(row.n)===n)
 const param=(k,d,lo,hi)=>q.has(k)&&/^\d+$/.test(q.get(k))?clamp(+q.get(k),lo,hi):d
 return {view,clip,frame:frame<0?profile.frame:frame,offset:param('x',50,0,100),depth:param('z',44,20,65),threshold:param('alert',25,10,75)}
}
export function query(state){
 const {view,clip,frame,offset,depth,threshold}=state
 return {view,clip,n:clips[clip].frames[frame].n,...view==='block'?{x:offset,z:depth}:{},...view==='switch'?{alert:threshold}:{}}
}
export function area(vertices){
 if(vertices.length<3)return 0
 return Math.abs(vertices.reduce((a,[x,y],i)=>{
  const [u,v]=vertices[(i+1)%vertices.length]
  return a+x*v-y*u
 },0))*.5
}
function halfPlane(poly,edge,side){
 const q=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length]
  const inside=side*(a[0]-edge)>=0,next=side*(b[0]-edge)>=0
  if(inside)q.push(a)
  if(inside!==next){
    const t=(edge-a[0])/(b[0]-a[0])
    q.push([edge,a[1]+(b[1]-a[1])*t])
  }
 }
 return q
}
export function band(poly,low,high){return halfPlane(halfPlane(poly,low,1),high,-1)}
export const focal=(w,h)=>Math.max(w,h)*.5/Math.tan(Math.PI*32.5/180)
export function sight(quad,width,height,x,z){
 // A strip of fixed normalized width perpendicular to the optical axis.
 // Position is defined in screen coordinates. Depth is a fraction of mean panel depth.
 const f=focal(width,height),depth=z/100,span=.072*f/depth
 const center=x*width/100
 const left=center-span*.5,right=center+span*.5
 const region=band(quad,left,right)
 const percent=clamp(100*(1-area(region)/area(quad)),0,100)
 return{left,right,f,depth,span,center,region,percent}
}
const sub=(a,b)=>a.map((n,k)=>n-b[k])
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
export function projection(quad,width,height){
 // The 3D panel is assumed to be a parallelogram. Its diagonals share a midpoint.
 // The image of that point determines relative depths for all four corners.
 const [a,b,c,d]=quad
 const r=sub(c,a),s=sub(d,b),t=sub(b,a)
 const p=cross(t,s)/cross(r,s),u=cross(t,r)/cross(r,s)
 const ratios=[2*(1-p),2*(1-u),2*p,2*u],f=focal(width,height)
 return quad.map(([px,py],i)=>{
  const depth=ratios[i]
  return [(px-width/2)*depth/f,(height/2-py)*depth/f,-depth]
 })
}
export function table(){
 const rows=[['clip','source_frame','seed','fixed_iou_pct','near_iou_pct','guarded_iou_pct','mean_corner_error_px','patch_change_pct','use_housing','inliers','checked_features','sha256_source_jpeg']]
 for(const [id,c]of Object.entries(clips))c.frames.forEach((r,i)=>{
  rows.push([id,r.n,+!i,i?r.fixed:'',i?r.nearIou:'',i?r.iou:'',i?r.drift:'',r.delta??'',+r.exterior,...(r.support||['','']),r.sha256])
 })
 return rows.map(r=>r.join(',')).join('\r\n')+'\r\n'
}

// Offline review only. The two patches used for delta come from guarded tracks.
export const overlapFloor=80
export function review(rows,index,threshold){
 if(index===0)return 'baseline'
 const r=rows[index]
 const valid=v=>Number.isFinite(v)&&v>=0&&v<=100
 if(![r.delta,r.iou,r.nearIou,rows[index-1].iou].every(valid)||
    Math.min(rows[index-1].iou,r.iou)<overlapFloor)return 'hold'
 const drift=r.nearIou<overlapFloor
 return r.delta>=threshold?(drift?'both':'candidate'):(drift?'drift':'quiet')
}
export function nextReview(states,index,type){
 for(let step=1;step<=states.length;step++){
  const i=(index+step)%states.length
  if(states[i]===type||(type==='candidate'&&states[i]==='both'))return i
 }
 return -1
}
