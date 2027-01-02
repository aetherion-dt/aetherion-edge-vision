import {base,world,cases} from './road-motion.mjs'
import {estimateTracks,exposures} from './road-lift.mjs'
import {aggregate,compareGround} from './road-score.mjs'

const range=20,gate=1.5
export const methods=['record','camera','fusion']

// One-way data boundary. Calibration and image detections are copied
// explicitly. Reference boxes, assisted crops, depth-annotated render points
// and foreground cut-outs cannot influence the association filter.
export function predict(model,results,lidar){
  const cameras=model.rigs.map(({index,id,o,w,h,fx,fy,cx,cy,orient})=>
    ({index,id,o,w,h,fx,fy,cx,cy,orient}))
  const frames=results.frames.map(({full,tiles})=>({full,tiles}))
  const captures=exposures(cameras,model.source.poses,frames,results.side,{tiles:true,lidar})
  return {captures,tracks:estimateTracks(captures)}
}

function compare(model,pass){
  const samples=[]
  for(const t of pass.tracks){
    if(!t.key)continue
    const ref=model.at(t.tick,cases[0].id)
    samples.push(compareGround(t,ref,range,gate))
  }
  const score=aggregate(samples)
  const ids=new Map()
  for(const t of pass.tracks){
    const when=Math.floor(t.tick/5)
    const pairs=samples[when].pairs
    const mapping=new Map(pairs.map(p=>[p.est.id,p.ref.id]))
    for(const a of t.subjects){
      if(!ids.has(a.id))ids.set(a.id,[])
      ids.get(a.id)[t.tick]=a.center
    }
    t.mapping=mapping
  }
  return {...pass,samples,score,ids}
}

export function replayTracks(model,results){
  const runs=new Map()
  let active=null
  function run(key){
    if(!methods.includes(key)||key==='record')return null
    if(!runs.has(key))runs.set(key,compare(model,predict(model,results,key==='fusion')))
    return runs.get(key)
  }
  function use(key){
    active=run(key)
  }
  function overlay(tick,camera){
    const shot=active?.captures[tick]
    return shot?.views.find(v=>v.j===camera)?.list||[]
  }
  function display(ref){
    if(!active)return ref
    const index=Math.floor(ref.tick)
    const moment=active.tracks[index],k=Math.floor(index/5)
    const sample=active.samples[k]
    const subjects=[]
    const dt=(ref.tick-index)*.1
    for(const t of moment.subjects){
      const center=t.center.map((x,i)=>x+dt*t.v[i])
      const position=base(ref.rig,center)
      const distance=Math.hypot(position[0],position[1])
      if(distance>range)continue
      subjects.push({...t,position,distance,center,at:center,linked:moment.mapping.get(t.id)})
    }
    const pair=sample.pairs.find(p=>p.ref.id===ref.target.id)
    const match=subjects.find(t=>t.id===pair?.est.id)
    const visible=sample.labels.some(t=>t.id===ref.target.id)
    const status=match?'linked':visible?'miss':'outside'
    // No link means no pin and no substitute actor. Keep the camera
    // centred on the vehicle when the follow target disappears.
    const pos=world(ref.rig,[1.22,0,1])
    const target=match||{id:'',center:pos,at:pos,dimensions:[1,1,1],high:1,low:0,missing:true}
    const reading={k,status,sample,pair,history:match?active.ids.get(match.id):null}
    const most=match&&!match.age?match.row.j:ref.most
    return {...ref,subjects,target,most,reading}
  }
  return {display,run,use,overlay,range,gate}
}
