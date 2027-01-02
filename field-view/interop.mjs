import {replay,coverage} from './analysis.mjs'
import {readMap,captureFrame} from './open-city.mjs'

// The bridge has no network, DOM or renderer dependency. All views derive
// from the same local coordinate frame, trajectory clock and lens settings.
export function cameraStudy(map,reference){
  const scene=reference?{...reference,street:true}:readMap(JSON.stringify(map))
  if(reference&&(!['frick','tokyo','chicago','songdo','depot','tallinn'].includes(reference.id)||
     reference.origin.some((v,i)=>Math.abs(map.origin[i]-v)>1e-7)))throw new RangeError('Different study origins')
  const model=replay(scene)
  const duration=scene.duration
  return {
    duration,start:scene.start,selected:reference?.selected,recorded:!!reference,
    subjects:reference?.tracks.map(({id,kind,origin})=>({id,kind,origin})),
    nearest(id,t){
      const track=model.targets.get(id)
      if(!track?.samples.length||model.at(t,{}).byId.has(id))return t
      return track.samples.reduce((a,b)=>Math.abs(a[0]-t)<=Math.abs(b[0]-t)?a:b)[0]
    },
    moving:!!scene.cameras[0].path,
    speed:new Map(scene.tracks.map(tr=>{
      const a=tr.samples[0],b=tr.samples.at(-1)
      return [tr.id,Math.hypot(a[1]-b[1],a[2]-b[2])/duration]
    })),
    frame(t,pan=0,dual=true,tilt=0,zoom=1,servo=null){
      if(!Number.isFinite(t)||t<0||t>duration||!Number.isFinite(pan)||Math.abs(pan)>180||!Number.isFinite(tilt)||tilt< -45||tilt>60||!Number.isFinite(zoom)||zoom<1||zoom>4)
        throw new RangeError('Invalid camera parameters')
      const settings={0:{},1:{pan,tilt,zoom}}
      if(servo)settings[1].servo={...servo}
      const world=model.at(t,settings)
      const stats=coverage(model.grid,world.cameras)
      const packet=captureFrame(model,world,settings,stats,!!dual,true,map.attribution)
      if(world.motor)packet.motor=world.motor
      if(scene.decks)packet.road={decks:scene.decks,points:model.grid.samples,labels:stats.labels}
      for(const p of packet.tracks)this.speed.set(p.id,world.byId.get(p.id).velocity)
      return packet
    }
  }
}
