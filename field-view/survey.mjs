import {BLOCK,CLEAR,OUT,clamp,turn,rigAt,sight} from './sight.mjs'
import {coverage} from './analysis.mjs'
import {targetAngles} from './placement.mjs'

// Each interval owns the sample at its midpoint. Its full weight is dt.
// This is a survey of fixed points, independent of recorded target availability.
export const visible=(label,dual)=>label%3===CLEAR||dual&&Math.floor(label/3)===CLEAR
export const blocked=(label,dual)=>!visible(label,dual)&&(label%3===BLOCK||dual&&Math.floor(label/3)===BLOCK)

function row(count) {
  return {seen:new Uint16Array(count),occluded:new Uint16Array(count),never:0,sometimes:0,always:0}
}
function add(row,n,index,code,dual,last){
  if(visible(code,dual))row.seen[index]++
  else if(blocked(code,dual))row.occluded[index]++
  if(last) {
    const val=row.seen[index]
    if(!val)row.never++
    else if(val===n)row.always++
    else row.sometimes++
  }
}
export function* scan(model,settings) {
  const {scene,grid}=model
  const count=grid.samples.length
  const n=Math.max(1,Math.min(300,Math.round(scene.duration*10)))
  const dt=scene.duration/n,a=row(count),both=row(count)
  const frames=[]
  for(let j=0;j<n;j++){
    const t=(j+.5)*dt
    const {cameras}=model.at(t,settings)
    const {labels}=coverage(grid,cameras)
    frames.push(labels)
    const last=j===n-1
    for(let k=0;k<count;k++){
      add(a,n,k,labels[k],false,last)
      add(both,n,k,labels[k],true,last)
    }
    yield (j+1)/n
  }
  return {a,both,n,frames,dt,count}
}
export function intervals(data,index,dual) {
  const gaps=[]
  let open=null
  for(let j=0;j<data.n;j++) {
    const mask=data.frames[j][index]
    if(visible(mask,dual)) {open=null;continue}
    if(!open){open={first:j,last:j,length:0,occluded:0};gaps.push(open)}
    open.last=j
    open.length++
    if(blocked(mask,dual))open.occluded++
  }
  return gaps.sort((a,b)=>b.length-a.length||a.first-b.first)
}
export const inGap=(gap,dt)=>(Math.floor((gap.first+gap.last)/2)+.5)*dt
export function nearSample(samples,x,z,elevation) {
  let best=-1,distance=Infinity
  for(let j=0;j<samples.length;j++){
    const p=samples[j]
    const ds=(p.x-x)**2+(p.z-z)**2+(elevation==null?0:(p.floor-elevation)**2)
    if(ds<distance){best=j;distance=ds}
  }
  return best
}
// Prioritise sites where camera B recovers only part of the time missed by A.
// Ties favour points near the chosen object or the centre of the study.
export function recommend(data,grid,focus) {
  let best=-1,score=-Infinity
  const {a,both,n}=data
  for(let i=0;i<grid.samples.length;i++) {
    const p=grid.samples[i],gain=both.seen[i]-a.seen[i]
    const remains=n-both.seen[i]
    const d=Math.hypot(p.x-focus[0],p.z-focus[1])
    const partial=Math.min(remains,gain)
    const s=(partial>0?2:gain>0?1:0)*n+partial+.2*gain+.1*both.occluded[i]+.5/(d+1)
    if(s>score){score=s;best=i}
  }
  return best
}
export function reorient(model,settings,point,time) {
  const cam=model.scene.cameras[1]
  if(!cam||cam.path||cam.owner)return null
  const world=model.at(time,settings)
  const options={...settings[1],pan:0,tilt:0}
  delete options.follow
  delete options.servo
  const home=rigAt(cam,time,world.byId,options)
  const target={...point,h:point.floor+1.05}
  const aim=targetAngles(home.x,home.z,home.h,target)
  options.pan=Math.round(turn(home.yaw,aim.yaw))
  options.tilt=clamp(Math.round(aim.tilt-home.tilt),-45,60)
  // Verify the outcome against the same moving objects and the clamped lens.
  const b=model.at(time,{...settings,1:options}).cameras[1]
  const info={}
  const outcome=sight(b,target.x,target.z,target.h,'',info)
  return {options,outcome,occluder:info.hit?.kind,
    base:sight(world.cameras[1],target.x,target.z,target.h)}
}
export function visibilityRun(data,index,dual,at) {
  const gap=intervals(data,index,dual)[0]
  const t=gap?inGap(gap,data.dt):at
  const row=dual?data.both:data.a
  return {gap,t,seen:row.seen[index]*data.dt,blocked:row.occluded[index]*data.dt,
    lost:(data.n-row.seen[index]-row.occluded[index])*data.dt}
}
export const markAt=(data,t)=>clamp(Math.floor(t/data.dt),0,data.n-1)
export {CLEAR,BLOCK,OUT}
