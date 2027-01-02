// The flight is in an ENU frame. Local X is east, Z is south. All optical
// centres and sparse observations include the author's Entrance_II correction.
import {OUT,BLOCK,CLEAR,aim,clamp,contains,direction,optics,prism,project,rad,segmentHeight,sight,turn} from './sight.mjs'

const planar=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const ground=(d,x,z)=>d.plane[0]*x+d.plane[1]*z+d.plane[2]
export const activeKeys=['lift','ref','walk','robot']
export const rigB={x:-13,z:1.2,alt:4.25,yaw:140,tilt:20,fov:54}
export const timeAt=(d,i)=>i*d.stride*d.fps[1]/d.fps[0]
export const tickAt=(d,t)=>clamp(Math.round(t/timeAt(d,1)),0,d.path.length-1)
export function cameraA(d,i){
  const [x,z,h,yaw,tilt,roll]=d.path[i]
  return {x,z,h,yaw,tilt,roll,fov:2*Math.atan(d.lens[0]/(2*d.lens[2]))/rad,
    range:138,aspect:d.lens[0]/d.lens[1],intrinsics:d.lens}
}

export function toCrop(d,camera,x,z,h) {
  const uv=[]
  if(!project(camera,x,z,h,uv))return null
  const [u,v,w,t]=d.crop
  return [(uv[0]*d.lens[0]-u)/w,(uv[1]*d.lens[1]-v)/t]
}
function insideCrop(p){return p&&p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1}
function polygon(x,z,dx,dz,yaw){
  const a=yaw*rad,c=Math.cos(a),s=Math.sin(a)
  return [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>[x+u*dx*c-v*dz*s,z+u*dx*s+v*dz*c])
}
export const fixtures=[
  // Static masses fitted to the plaza. Scan-only vans do not block the film.
  ['stage',11.4,-12.4,15.6,6.2,21,5.45],
  ['stair',3.4,-12.27,1.33,5.97,21,2.35],
  ['truck',5.67,6.18,2.55,7.18,9,3.2],
  ['booth',1.93,16.11,2.84,4.73,9,2.82],
  ['tent',-2.38,-20.35,4.41,2.31,-18,2.78],
  ['van',3.91,11.27,1.79,3.64,-3,1.75],
  ['planter',-17.48,5.75,4.86,1.38,6,.91],
  ['planter',-18.8,-.78,3.94,1.34,6,.91]
]
export function architecture(d){
  const solids=fixtures.map(([id,x,z,w,l,angle,h])=>{
    const base=ground(d,x,z)
    return prism(base+h,polygon(x,z,w,l,angle),id,base)
  })
  for(const t of d.trees){
    const {x,z}=t,base=ground(d,x,z)
    const w=t.tag==='palm'?.39:.68
    solids.push(prism(base+4.6,polygon(x,z,w,w,0),'tree',base))
    if(t.tag==='palm')solids.push(prism(base+.85,polygon(x,z,1.35,1.26,7),'planter',base))
    for(const [lo,hi,poly] of t.layers)solids.push(prism(base+hi,poly,'tree',base+lo))
  }
  return solids
}
function cabInfo(d,i) {
  for(let n=0;n<d.vehicle.length;n++){
    const tr=d.vehicle[n],k=i-tr.i,p=tr.observed[k]
    if(!p)continue
    const [x,z,h,yaw,u,v,fit,leaf,gray]=p
    const ref=tr.observed[0]
    return {id:'F0'+(n+1),x,z,h,yaw,fit,leaf,gray,u,v,source:'roof',
      px:planar([u,v],ref.slice(4)),m:planar(p,ref),episode:n,
      history:tr.observed.slice(0,k+1)}
  }
  return null
}
function reference(d,i){
  const p=d.bin.samples[i],start=d.bin.samples[0]
  const [x,z,h,u,v,w,l]=p
  return {id:'S01',x,z,h,u,v,w,l,px:planar([u,v],start.slice(3)),m:planar(p,start),
    source:'reference',history:[p]}
}
function walker(d,i) {
  const k=i-d.person.i,p=d.person.observed[k]
  if(!p)return null
  const [x,z,h,yaw,l,t,r,b,confidence]=p,q=d.person.observed[0]
  const u=(l+r)/2,v=b
  return {id:'P01',x,z,h:h+.92,u,v,w:r-l,l:b-t,yaw,confidence,source:'person',
    m:planar(p,q),px:planar([u,v],[(q[4]+q[6])/2,q[7]]),history:d.person.observed.slice(0,k+1)}
}
export function route(d,i,x=-6.5,start=9,end=-9){
  const z=start+(end-start)*i/(d.path.length-1)
  return {id:'R01',x,z,h:ground(d,x,z)+.46,yaw:0,m:start-z,source:'plan'}
}
function bodies(d,lift) {
  if(!lift)return []
  const {x,z,yaw}=lift
  const floor=ground(d,x,z)
  const left=x-.45*Math.cos(yaw*rad),front=z-.45*Math.sin(yaw*rad)
  return [prism(floor+1.56,polygon(left,front,1.96,3.51,yaw),'lift',floor,lift.id),
    prism(floor+2.51,polygon(x,z,1.12,1.18,yaw),'lift',floor+1.56,lift.id)]
}
export function aimB(d,robot,yaw){
  const {x,z,alt,fov}=rigB
  const h=ground(d,x,z)+alt
  const face=aim(robot.x-x,robot.z-z)
  return {x,z,h,fov,aspect:16/9,range:35,yaw:yaw??face,
    tilt:Math.atan2(h-robot.h,Math.hypot(robot.x-x,robot.z-z))/rad}
}

export function visibility(camera,p) {
  const hit={}
  const code=sight(camera,p.x,p.z,p.h,p.id,hit)
  return {code,reason:code===BLOCK?hit.hit.kind:code===OUT?'outside':'clear'}
}

export function floorRay(d,camera,solids,point,clip=true){
  const [u,v,w,h]=d.crop
  const a=2*(u+point[0]*w)/d.lens[0]-1,b=2*(v+point[1]*h)/d.lens[1]-1
  const [dx,dz,dh]=direction(camera,a,b)
  const t=(ground(d,camera.x,camera.z)-camera.h)/(dh-d.plane[0]*dx-d.plane[1]*dz)
  if(!(t>0)||t>camera.range)return null
  let x=camera.x+t*dx,z=camera.z+t*dz,y=camera.h+t*dh,hit,ratio=1
  if(clip){
    for(const s of solids){
      const r=segmentHeight(camera,x,z,y,s,ratio)
      if(r<ratio){ratio=r;hit=s.kind}
    }
    x=camera.x+t*dx*ratio;z=camera.z+t*dz*ratio;y=camera.h+t*dh*ratio
  }
  const [l,n,r,s]=d.bounds
  if(clip&&(x<l||z<n||x>r||z>s))return null
  return {x,z,h:y,hit:hit||'ground'}
}

export function plaza(d){
  const height=(x,z)=>ground(d,x,z)
  const solids=architecture(d)
  const rows=[]
  const dt=timeAt(d,1)
  const backlog=[]
  let travel=0,yaw=rigB.yaw,tilt=rigB.tilt
  for(let i=0;i<d.path.length;i++){
    if(i)travel+=distance(d.path[i-1],d.path[i])
    const lift=cabInfo(d,i),walk=walker(d,i),ref=reference(d,i),robot=route(d,i)
    const scene=solids.concat(bodies(d,lift))
    const a=optics(cameraA(d,i),scene)
    // The first three samples stay at the start angle. A packet comes from
    // an earlier sighting, never from a future stop on the planned route.
    const cue=backlog[i-3]
    if(cue){
      yaw+=clamp(turn(yaw,cue.yaw),-30*dt,30*dt)
      tilt+=clamp(cue.tilt-tilt,-20*dt,20*dt)
    }
    const at=aimB(d,robot)
    const b=optics({...at,yaw,tilt},scene)
    const fix=optics({...at,yaw:rigB.yaw,tilt:rigB.tilt},scene)
    const whereA=visibility(a,robot),whereB=visibility(b,robot),whereFixed=visibility(fix,robot)
    backlog.push(whereA.code===CLEAR||whereB.code===CLEAR?at:null)
    const uv=toCrop(d,a,robot.x,robot.z,robot.h)
    rows.push({i,time:timeAt(d,i),travel,a,b,fix,scene,what:{lift,walk,ref,robot},whereA,whereB,whereFixed,uv:insideCrop(uv)?uv:null})
  }
  return {d,rows,solids,height}
}
export function duration(model,test){
  const n=model.rows.length
  return model.rows.reduce((s,row,k)=>s+(test(row)?k===0||k===n-1?.5:1:0),0)*timeAt(model.d,1)
}
export function assessment(model){
  const blind=row=>row.whereA.code!==CLEAR
  const lost=duration(model,blind)
  const fixed=duration(model,r=>blind(r)&&r.whereFixed.code!==CLEAR)
  const follow=duration(model,r=>blind(r)&&r.whereB.code!==CLEAR)
  return {lost,fixed,follow,first:model.rows.findIndex(blind)}
}


export function fieldGrid(model,step=.44) {
  const {d,solids}=model
  const [l,t,r,b]=d.bounds
  const w=Math.ceil((r-l)/step),h=Math.ceil((b-t)/step)
  const samples=[]
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=l+(r-l)*(i+.5)/w,z=t+(b-t)*(j+.5)/h
    const y=ground(d,x,z)+.46
    if(solids.some(obj=>obj.base<y&&obj.top>y&&x>obj.l&&x<obj.r&&z>obj.t&&z<obj.b&&contains(obj.poly,x,z)))continue
    samples.push({x,z,h:y,id:j*w+i})
  }
  return {w,h,samples}
}
export function fieldMask(grid,row,mode,values=new Uint8Array(grid.w*grid.h)){
  const {a,b,fix}=row
  const other=mode==='pan'?b:mode==='fixed'?fix:null
  for(const p of grid.samples){
    const seen=sight(a,p.x,p.z,p.h)===CLEAR
    const paired=other&&sight(other,p.x,p.z,p.h)===CLEAR
    values[p.id]=seen?paired?3:1:paired?2:4
  }
  return values
}
export function describe(model,key,index) {
  const {d,rows}=model,row=rows[index],p=row.what[key]
  const owner=p?.id??null
  const after=key==='lift'?d.vehicle[1].i:d.person.i
  const stop=key==='lift'?d.vehicle[0].observed.length:d.person.i+d.person.observed.length
  return {owner,row,p,after,stop}
}
