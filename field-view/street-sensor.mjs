import {direction,geometry,optics,projection,sight,body} from './sight.mjs'
import {groundAt} from './terrain.mjs'
import {patchStream} from './stream-track.mjs'

// Only user-selected regions in the first frame, short local IDs, nominal
// object sizes and two lane centre lines. The head is outside the coat patch.
export const seeds=[
  {id:'R01',kind:'robot',u:1168,v:129,w:32,h:31,search:6,gate:.54,adapt:.08,
    lane:0,size:[.568,.713,.592],tint:0x14c0aa},
  {id:'P01',kind:'person',u:406,v:81,w:24,h:47,search:9,gate:.44,rgb:.77,adapt:.08,
    lane:0,size:[.46,.44,1.73],tint:0x2388ed},
  {id:'C01',kind:'car',u:511,v:98,w:156,h:52,search:19,gate:.54,
    lane:8.5,size:[1.83,4.62,1.49],tint:0xe1ebff}
]
export const sourceTime=k=>(k-275)/25

export function lanePoint(lens,model,region,hit) {
  const [a,b]=direction(lens,hit.u/640-1,(hit.v*1.5+414)/540-1)
  if(Math.abs(a)<1e-6)return null
  const x=region.lane,d=(x-lens.x)/a,z=lens.z+d*b
  if(d<=0||d>lens.range||!Number.isFinite(z))return null
  const floor=groundAt(model,x,z)
  return {id:region.id,kind:region.kind,x,z,h:floor+.58*region.size[2],
    floor,yaw:180,velocity:0,size:region.size}
}

// No archive of marks, body keypoints, fitted trajectories, second camera
// detections or future frames. The renderer can reuse the fixed street mesh.
export function streetSensor({cameras,buildings,terrain}) {
  const lens=projection(cameras[0]),fixed=geometry({buildings})
  const read=patchStream(1280,192,seeds)
  const memory=new Map()
  const samples=new Map(seeds.map(({id,tint,size})=>[id,
    {id,tint,dimensions:size,origin:'video',samples:[]}]))
  function consume(rgba,k) {
    if(!Number.isSafeInteger(k))throw new RangeError('Expected frame number')
    const observations=read(rgba,k)
    const all=[],last={},t=sourceTime(k)
    for(const r of seeds) {
      const id=r.id,hit=observations[id]
      const mark=memory.get(id)
      const p=hit.state==='observed'?lanePoint(lens,{terrain},r,hit):null
      if(p) {
        if(mark&&k===mark.k+1) {
          const estimate=mark.p.z+mark.speed
          p.z=.64*p.z+.36*estimate
          p.floor=groundAt({terrain},p.x,p.z)
          p.h=p.floor+p.size[2]*.58
          p.velocity=.72*mark.p.velocity+.28*Math.abs(p.z-mark.p.z)*25
        }
        const speed=mark&&k===mark.k+1 ? .62*mark.speed+.38*(p.z-mark.p.z):0
        memory.set(id,{p,k,speed})
        samples.get(id).samples.push([t,p.x,p.z,180,p.floor])
        all.push(p)
      }else if(mark&&k-mark.k<=25){
        last[id]={age:(k-mark.k)/25,...mark.p}
      }
    }
    const camera=optics(cameras[0],fixed.concat(all.map(body)))
    const visible={}
    for(const p of all) {
      const out={}
      const state=sight(camera,p.x,p.z,p.h,p.id,out)
      visible[p.id]={state,edge:out.f??1,owner:out.hit?.owner||''}
    }
    return {k,t,all,last,visible,observations}
  }
  return {consume,samples}
}

export function compareAfterTracking(frames,archive) {
  // Compare horizontal bearing in stream pixels at published reference ticks.
  // The seed, interpolated rows and frames with no reference stay excluded.
  const total=Object.fromEntries(seeds.map(({id})=>[id,{tested:0,errors:[]}]))
  const times=new Map(archive.crossing.frame.map((k,i)=>[k,i]))
  for(const f of frames.slice(1)){
    const marks=archive.marks[times.get(f.k)]
    if(!marks)continue
    for(const {id} of seeds) {
      const mark=marks[id]
      if(!mark)continue
      const q=total[id],hit=f.observations[id]
      q.tested++
      if(hit.state==='observed')q.errors.push(Math.abs(hit.u-(mark[0]+mark[2])*(2/3)))
    }
  }
  return Object.fromEntries(Object.entries(total).map(([id,{tested,errors:a}])=>{
    a.sort((x,y)=>x-y)
    const n=a.length
    const median=n?(a[n>>1]+a[(n-1)>>1])/2:null
    return [id,{tested,n,median,p90:n?a[Math.ceil(.90*n)-1]:null}]
  }))
}

import {aim,clamp,rad,turn} from './sight.mjs'

// Each selectable target is a separate replay of the same virtual head.
// Start aimed at its first observation. A missing frame issues no command.
// A new direction takes at least five image intervals to reach the head.
export function delayedHeads({cameras,buildings},{lag=5,degrees=45,fov=32}={}) {
  if(!Number.isSafeInteger(lag)||lag<1||lag>100||!Number.isFinite(degrees)||degrees<=0||
     degrees>360||!Number.isFinite(fov)||fov<=1||fov>=170)throw new RangeError('Lens configuration')
  const fixed=geometry({buildings})
  const base={...cameras[1],fov,aspect:16/9}
  const motors=new Map()
  const angleTo=p=>({
    yaw:aim(p.x-base.x,p.z-base.z),
    tilt:Math.atan2(base.h-p.h,Math.hypot(p.x-base.x,p.z-base.z))/rad
  })
  return f=>{
    const poses={}
    const shapes=fixed.concat(f.all.map(body))
    for(const {id} of seeds) {
      const p=f.all.find(v=>v.id===id)
      const goal=p?angleTo(p):null
      if(!motors.has(id)){
        const first=goal||{yaw:base.yaw,tilt:base.tilt}
        motors.set(id,{pose:{...first},still:{...first},history:[]})
      }
      const {pose,history,still}=motors.get(id)
      history.push(goal)
      const cmd=history.length>lag?history.shift():null
      if(cmd){
        const dx=turn(pose.yaw,cmd.yaw),dy=cmd.tilt-pose.tilt
        const q=clamp((degrees/25)/Math.max(.001,Math.hypot(dx,dy)))
        pose.yaw+=dx*q;pose.tilt+=dy*q
      }
      const compare=direction=>{
        const setup={...base,...direction}
        const mask=p?sight(optics(setup,shapes),p.x,p.z,p.h,id):null
        return {setup,mask}
      }
      poses[id]={follow:compare(pose),still:compare(still),hold:!cmd}
    }
    return poses
  }
}
