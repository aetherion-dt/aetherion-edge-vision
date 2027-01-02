import {CLEAR,obstruction,project,projection,rigAt,turn,clamp} from './sight.mjs'
import {targetAngles} from './placement.mjs'

// Evaluate one alternative orientation for a fixed camera mount. Direction
// changes projection but not obstruction along a ray from that same mount.
function unblocked(c,p){
  const dx=c.x-p.x,dz=c.z-p.z,dy=c.h-p.h
  return dx*dx+dz*dz+dy*dy<=c.range*c.range&&!obstruction(c,p.x,p.z,p.h,p.id)
}
function visible(c,list){
  let sum=0
  for(const p of list)if(project(c,p.x,p.z,p.h))sum+=p.weight
  return sum
}
const byArea=(a,b)=>b.cells-a.cells||b.time-a.time||a.move-b.move
const byTime=(a,b)=>b.time-a.time||b.cells-a.cells||a.move-b.move
const unique=list=>[...new Set(list)]
export function advice(model,world,settings,stats,trace){
  const rig=model.scene.cameras[1]
  const from=world.cameras[1],current=settings[1]||{}
  if(!from||rig.path||rig.owner||!stats.n)return null
  const mount={...current,pan:0,tilt:0}
  delete mount.follow
  delete mount.servo
  const lens=(options)=>rigAt(rig,world.t,world.byId,options)
  const home=lens(mount)
  const before={cells:stats.both,time:trace.tally[2],rig:from,move:0,options:current}
  const extra=[],path=[]
  for(const [i,point]of model.grid.samples.entries()){
    if(stats.labels[i]%3===CLEAR)continue
    const q={x:point.x,z:point.z,h:point.floor+1.05,weight:1}
    if(unblocked(from,q))extra.push(q)
  }
  // Re-evaluate dynamic obstacles at the instant of each reference sample.
  // Missing positions and unconfirmed links have no optimization weight.
  for(const [i,{t,p}] of trace.rows.entries()){
    if(!p||p.candidate||p.seen[0]===CLEAR)continue
    const c=model.at(t,settings).cameras[1]
    if(c&&unblocked(c,p))path.push({...p,weight:!i||i===trace.rows.length-1?.5:1})
  }
  const pool=new Map()
  const step=Math.max(1,Math.ceil(extra.length/1000))
  const rough=step===1?extra:extra.filter((p,i)=>i%step===Math.floor(step/2))
  function add(pan,tilt){
    pan=Math.round(turn(0,pan));tilt=clamp(Math.round(tilt),-45,60)
    const key=pan*128+tilt
    if(pool.has(key))return
    const options={...mount,pan,tilt}
    const rig=projection(lens(options))
    const move=Math.hypot(turn(from.yaw,rig.yaw),rig.tilt-from.tilt)
    const time=trace.tally[0]+visible(rig,path)*trace.step
    pool.set(key,{cells:stats.a+visible(rig,rough)*step,time,rig,options,move})
  }
  add(current.pan||0,current.tilt||0)
  for(let pan=-180;pan<180;pan+=15)
    for(let tilt=-45;tilt<=60;tilt+=10)add(pan,tilt)
  for(let j=0;j<path.length;j+=Math.ceil(path.length/24)){
    const aim=targetAngles(from.x,from.z,from.h,path[j])
    add(aim.yaw-home.yaw,aim.tilt-home.tilt)
  }
  const top=n=>unique([byArea,byTime].flatMap(sort=>[...pool.values()].sort(sort).slice(0,n)))
  for(const scale of [4,1]){
    for(const {options} of top(4)){
      for(const i of [-2,-1,0,1,2])for(const j of [-2,-1,0,1,2])
        add(options.pan+i*scale,options.tilt+j*scale)
    }
  }
  const finalists=top(24)
  // Re-score against every eligible sample, including road-deck heights.
  if(step!==1)for(const a of finalists)a.cells=stats.a+visible(a.rig,extra)
  const all=[before,...finalists]
  const area=all.sort(byArea)[0],route=all.sort(byTime)[0]
  return {before,area,route,n:stats.n,evaluated:pool.size,available:trace.available}
}
