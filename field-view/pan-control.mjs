import {aim,bracket,clamp,CLEAR,resolveWorld,rigAt,turn,lerp} from './sight.mjs'

// A bounded virtual PTZ head, driven only by delayed line-of-sight observations.
// The optical centre is fixed. A measurement from interval k can first change
// the camera during interval k + delayTicks. The command holds on loss.
export function trackingAngles(scene,solids,settings){
  const {servo,...setup}=settings[1]
  const base=scene.cameras[1]
  const {id,rate,delay}=servo
  if(!base||base.owner||base.path||setup.follow||!scene.tracks.some(tr=>tr.id===id)||
    !Number.isFinite(rate)||rate<1||rate>180||!Number.isFinite(delay)||delay<0||delay>2)
    throw new RangeError('Invalid PTZ configuration')
  const n=Math.round(scene.duration*10)
  const dt=scene.duration/n
  const lag=Math.ceil(delay/dt-1e-7)
  const fixed={...settings,1:setup}
  const home=rigAt(base,0,new Map(),{...setup,pan:0,tilt:0})
  let pan=setup.pan||0,tilt=setup.tilt||0
  const path=[],sightings=[]
  for(let j=0;j<=n;j++){
    const at=j*dt
    const active={...setup,pan,tilt,driven:true}
    const world=resolveWorld(scene,at,{...fixed,1:active},solids)
    const p=world.byId.get(id)
    const use=!!p&&!p.candidate
    const noFrame=scene.clipTimes?.[j]===null
    const seen=use?p.seen.indexOf(CLEAR,noFrame?1:0):-1
    const camera=world.cameras[1]
    const from=seen<0?null:{
      pan:aim(p.x-camera.x,p.z-camera.z)-home.yaw,
      tilt:clamp(Math.atan2(camera.h-p.h,Math.hypot(camera.x-p.x,camera.z-p.z))*180/Math.PI,-38,89.5)-home.tilt,
      lens:seen
    }
    sightings.push(from)
    const command=sightings[j-lag]
    const dx=command?turn(pan,command.pan):0
    const dy=command?command.tilt-tilt:0
    const distance=Math.hypot(dx,dy)
    const fraction=distance<1e-6||j===n?0:Math.min(1,rate*dt/distance)
    // Pan is continuous so a short move across north never traverses the long arc.
    path.push([at,pan,tilt,command?.lens??-1,distance*fraction,seen])
    pan+=dx*fraction;tilt+=dy*fraction
  }
  return {path,dt,lag,delay:dt*lag,travel:path.reduce((a,v)=>a+v[4],0)}
}
export function motorAt(plan,time){
  const [a,b,q]=bracket(plan.path,time)
  return {pan:lerp(a[1],b[1],q),tilt:lerp(a[2],b[2],q),driven:true,
    relay:a[3],motion:a[4]/plan.dt}
}

export function trackingCache(scene,solids){
  const cache=new Map()
  return settings=>{
    if(!settings?.[1]?.servo)return null
    const key=JSON.stringify(settings)
    if(!cache.has(key)){
      if(cache.size>=4)cache.delete(cache.keys().next().value)
      cache.set(key,trackingAngles(scene,solids,settings))
    }
    return cache.get(key)
  }
}
export function fixedHead(settings){
  const lens={...settings}
  delete lens.servo
  delete lens.follow
  return lens
}
export function response(model,settings,id,rate,delay){
  const fixed=fixedHead(settings[1])
  const current={...settings,1:fixed}
  const alternative={...fixed,servo:{id,rate,delay}}
  const active={...settings,1:alternative}
  const before=model.trace(id,current),after=model.trace(id,active)
  const plan=model.motor(active)
  return {plan,before,after,alternative,fixed,difference:after.tally[2]-before.tally[2]}
}
