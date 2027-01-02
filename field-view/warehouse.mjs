import {
  CLEAR, BLOCK, OUT, aim, clamp, direction, dist, optics, prism, project,
  rad, segmentHeight, sight, turn
} from './sight.mjs'

export const MISSING = -1, GROUNDED = -2
export const lanes = ['4','5','air']
export const chest = 1.06
export function tickNear(data,t) {
  let i=0,j=data.timeline.length-1
  while(j-i>1){
    const k=(i+j)>>>1
    if(data.timeline[k][0]<t)i=k
    else j=k
  }
  return t-data.timeline[i][0] <= data.timeline[j][0]-t?i:j
}
export function fitted(pose,w,h,left=0,top=0) {
  const [x,z,height,yaw,tilt,roll,f,u,v,k1,k2]=pose
  return {
    x,z,h:height,yaw,tilt,roll,aspect:w/h,range:42,
    fov:2*Math.atan(w/(2*f))/rad,
    intrinsics:[w,h,f,f,u-left,v-top,k1,k2,0,0,0]
  }
}
function body(a){
  return {x:a[0],z:a[1],h:a[2]}
}
const metric=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z,p.h-q.h)
export function occluders(blocks){
  return blocks.map(([kind,x,z,w,d,h],i)=>{
    const l=x-w*.5,r=x+w*.5,t=z-d*.5,b=z+d*.5
    return prism(h,[[l,t],[r,t],[r,b],[l,b]],kind,0,String(i))
  })
}
export function lineOfSight(c,p,h=p?.h) {
  if(!p)return {status:MISSING}
  if(!c)return {status:GROUNDED}
  const details={uv:[]}
  const status=sight(c,p.x,p.z,h,'',details)
  const end=status===BLOCK?{
    x:c.x+(p.x-c.x)*details.f,z:c.z+(p.z-c.z)*details.f,h:c.h+(h-c.h)*details.f
  }:null
  return {status,uv:status!==OUT?details.uv:null,end,hit:details.hit||null}
}
function readPositions(d,i) {
  const row=d.timeline[i],t=row[0]
  const sample={i,t,photo:d.film.start+i*d.film.stride,full:d.full[i],focus:d.focus[i]}
  if(row.length<8)return {...sample,p:null,d:null}
  const p=body(row.slice(2,5)),drone=body(row.slice(5,8))
  return {...sample,p,d:drone,at:row[1],distance:metric(p,drone)}
}
function observation(c,p) {
  return {
    head:lineOfSight(c,p),torso:lineOfSight(c,p,chest),foot:lineOfSight(c,p,.12)
  }
}
function geometry(row,cam,solids,last) {
  // The logs give translation only. The gimbal pose is a counterfactual:
  // command a turn towards the torso, cap angular speed, do not step over gaps.
  let air=null
  if(row.p&&row.d.h>.20){
    const yaw=aim(row.p.x-row.d.x,row.p.z-row.d.z)
    const tilt=Math.atan2(row.d.h-chest,dist(row.p,row.d))/rad
    const prev=last?.air
    const dt=prev?row.t-last.t:0
    air=optics({...row.d,fov:74,range:23,aspect:16/9,
      yaw:prev?prev.yaw+clamp(turn(prev.yaw,yaw),-dt*70,dt*70):yaw,
      tilt:prev?prev.tilt+clamp(tilt-prev.tilt,-dt*45,dt*45):tilt
    },solids)
  }
  row.air=air
  row.seen={4:observation(cam[4],row.p),5:observation(cam[5],row.p),air:observation(air,row.p)}
  row.survey={person:lineOfSight(cam[1],row.p),air:lineOfSight(cam[1],row.d)}
  row.turn=0;row.pace=0;row.path=0
  if(!last?.p||!row.p)return
  const dx=row.p.x-last.p.x,dz=row.p.z-last.p.z
  const speed=Math.hypot(dx,dz)/(row.t-last.t)
  row.pace=last.pace*.6+.4*speed
  row.path=last.path+Math.hypot(dx,dz)
  const wanted=speed<.17?last.turn:aim(dx,dz)
  row.turn=last.turn+clamp(turn(last.turn,wanted),-28,28)
}

export function analysis(rows){
  const stats={n:rows.length,matched:0,full:0,focus:0,either:0,
    fixed:0,second:0,pair:0,air:0,operating:0,both:0,peak:0}
  for(const r of rows){
    if(!r.p)continue
    stats.matched++
    if(r.full)stats.full++
    if(r.focus)stats.focus++
    if(r.focus||r.full)stats.either++
    const [a,b,f]=lanes.map(id=>r.seen[id].torso.status===CLEAR)
    stats.fixed+=+a
    stats.second+=+b
    stats.pair+=+(a||b)
    stats.air+=+f
    stats.operating+=+!!r.air
    stats.both+=+(a||f)
    stats.peak=Math.max(stats.peak,r.distance)
  }
  return stats
}
export function trial(data){
  const solids=occluders(data.blocks)
  const cameras={1:optics(fitted(data.pose,data.film.width,data.film.height,data.film.x),solids)}
  for(const [id,c] of Object.entries(data.cameras)){
    cameras[id]=optics(fitted(c.lens,c.width,c.height),solids)
  }
  const rows=data.timeline.map((_,i)=>readPositions(data,i))
  rows.forEach((row,i)=>geometry(row,cameras,solids,rows[i-1]))
  const stats=analysis(rows)
  const at=t=>rows[tickNear(data,t)]
  return {data,solids,rows,at,cameras,stats}
}

// Perspective wedges stop at the nearest obstruction, even below the
// perimeter of the floor model. This is a slice at the selected height.
export function slices(cam,solids,bounds,h=chest,step=.16) {
  const [l,t,r,b]=bounds
  const w=Math.floor((r-l)/step),d=Math.floor((b-t)/step)
  const raster=new Int8Array(w*d)
  if(cam){
    for(let z=0,k=0;z<d;z++){
      for(let i=0;i<w;i++,k++){
        raster[k]=sight(cam,l+(i+.5)*(r-l)/w,t+(z+.5)*(b-t)/d,h)
      }
    }
  }else raster.fill(GROUNDED)
  return {w,d,raster}
}
export function visibleCone(cam,solids,x,y,limit=9) {
  const [dx,dz,dy]=direction(cam,x,y)
  if(dy<-.001)limit=Math.min(limit,-cam.h/dy)
  const a=cam.x+limit*dx,b=cam.z+limit*dz,c=cam.h+limit*dy
  let t=1
  for(const wall of solids)t=Math.min(t,segmentHeight(cam,a,b,c,wall))
  return [cam.x+limit*t*dx,cam.h+limit*t*dy,cam.z+limit*t*dz]
}
export function projectionAt(c,p) {
  const xy=[]
  return p&&c&&project(c,p.x,p.z,p.h,xy)?xy:null
}
export function span(model,lo,hi) {
  const first=model.at(lo),end=model.at(hi)
  const seq=model.rows.slice(first.i,end.i+1)
  if(seq.some(x=>!x.p))return null
  return {walk:Math.max(...seq.map(x=>dist(x.p,first.p))),
    fly:metric(end.d,first.d),apart:Math.max(...seq.map(x=>x.distance))}
}
