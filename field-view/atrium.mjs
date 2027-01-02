import {dist,resolveWorld,geometry,trackAt,clamp,CLEAR,BLOCK,OUT,sight} from './sight.mjs'

// Delay the simulated carrier, not the video, the annotations or the clock.
// The same original samples are used even when changing the delay repeatedly.
export function lobbyView(source,station=0,pause=0){
  const lobby=source.lobby
  if(!lobby||![0,1,2].includes(station))throw new RangeError('Unknown camera mount')
  const delay=Number.isFinite(pause)?clamp(Math.round(pause*10),0,40)/10:0
  const original=lobby.route||source.tracks.find(p=>p.id==='R01')
  const camera=lobby.onboard||source.cameras[1]
  const shift=Math.round(delay*10)
  const samples=original.samples.map((row,j)=>[row[0],...original.samples[Math.max(0,j-shift)].slice(1)])
  const tracks=source.tracks.map(tr=>tr.id===original.id?{...original,samples}:tr)
  return {...source,tracks,cameras:[source.cameras[0],station?lobby.angles[station-1]:camera],
    lobby:{...lobby,route:original,onboard:camera,station,delay}}
}

export function lobbyReading(world,key='P06'){
  const target=world.byId.get(key),carrier=world.byId.get('R01')
  if(!target||!carrier||target===carrier)return null
  const c=world.cameras[1],info={}
  const seen=sight(c,target.x,target.z,target.h,target.id,info)
  const reason=seen===OUT?'out':seen===CLEAR?'clear':info.hit?.kind==='person'?'person':'object'
  return {id:key,t:world.t,separation:dist(carrier,target),seen,reason,hit:info.hit?.kind,
    visibleAbove:target.seen[0]===CLEAR,target,carrier,camera:c}
}

// Report minima only at times with a pedestrian label. Never continue an
// unobserved path or use a missing observation as a zero-distance event.
export function lobbyRun(source,delay=0){
  const scene=lobbyView(source,0,delay),solids=geometry(scene)
  const rows=[],best=new Map()
  const masks={above:0,blocked:0,onboard:0,both:0}
  let total=0
  for(let n=0;n<=Math.round(scene.duration*10);n++){
    const t=n/10
    const world=resolveWorld(scene,t,{},solids)
    const reading=lobbyReading(world)
    for(const p of world.all){
      if(p.kind!=='person')continue
      total++
      const d=dist(world.byId.get('R01'),p)
      if(!best.has(p.id)||d<best.get(p.id).separation)best.set(p.id,{id:p.id,t,separation:d})
    }
    if(!reading)continue
    if(reading.visibleAbove)masks.above++
    if(reading.seen===CLEAR)masks.onboard++
    if(reading.seen===BLOCK)masks.blocked++
    if(reading.visibleAbove&&reading.seen===CLEAR)masks.both++
    rows.push(reading)
  }
  const nearest=Array.from(best.values()).sort((a,b)=>a.separation-b.separation)
  const minimum=best.get('P06')
  const approach=rows.filter(r=>r.t<minimum.t&&r.seen===CLEAR)
  const before=approach.at(-1)
  const prior=before&&rows.findLast(r=>r.t<before.t&&r.seen!==CLEAR)
  const enter=before&&approach.find(r=>!prior||r.t>prior.t)
  return {scene,rows,minimum,nearest,enter,total,masks,delay:scene.lobby.delay}
}

export function entranceFrame(run,k){
  const row=run.rows[clamp(k,0,run.rows.length-1)]
  const others=[]
  for(const tr of run.scene.tracks)if(tr.kind==='person'&&tr.id!==row.id){
    const p=trackAt(tr,row.t)
    if(p)others.push(p)
  }
  return {...row,others}
}
