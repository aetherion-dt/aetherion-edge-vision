import {changed,tickAt} from './analysis.mjs'
import {depotCamera} from './transit.mjs'
import {relation} from './watch.mjs'

// An unobstructed ray and a recorded image are different evidence. In
// particular, a simulated actor must never trigger a switch to real footage.
export function recording(s,i,config,failed=false){
  return !failed&&!changed(config?.[i])&&!!(s.clip?.[i?'B':'A']||(i===0||s.depot)&&s.movie)
}
export function evidence(s,i,k,p,recorded,filmOnly=false){
  if(!p||p.candidate||p.seen[i]!==1)return null
  if(!recorded)return filmOnly?null:'model'
  if(p.origin==='simulation'||(!s.movie&&!s.clip?.[i?'B':'A']?.[k]))return null
  const id=p.id
  if(s.depot){
    const lens=depotCamera(s,i)
    if(!s.depot.marks[lens][k]?.[id])return null
    return lens===1&&id==='P01'?'mapped':'film'
  }
  if(s.id==='corner'){
    const row=s.timeline[k]
    if(!i)return id==='P03'&&row?.edge.length?'partial':null
    const point=row?.fixed[id]
    if(!point)return null
    if(point[4])return 'film'
    return point[0]>=0&&point[0]<1280&&point[1]>=0&&point[1]<720?'mapped':null
  }
  if(s.clipTimes&&s.clipTimes[k]==null)return null
  if(!s.marks?.[k]?.[id])return null
  return s.clipTimes||s.walkCrop?'mapped':'film'
}
const rank={film:4,partial:3,mapped:2,model:1}
const score=key=>rank[key]||0

// A loss switches immediately. When both feeds cover the target, prefer a
// stronger observation only after a continuous run. Decisions are causal.
export function step(previous,options,t,hold=.4,areas=null){
  const current=previous?.eye??-1
  let preferred=score(options[0])>=score(options[1])?0:1
  const detail=areas&&options[0]==='film'&&options[1]==='film'&&Math.max(...areas)>2.25*Math.min(...areas)
  if(detail)preferred=areas[1]>areas[0]?1:0
  const available=options[preferred]
  const keep=options[current]
  if(!available)return {eye:-1}
  if(!keep)return {eye:preferred,source:available}
  if(current===preferred||!detail&&score(keep)>=score(available))return {eye:current,source:keep}
  const since=previous.wait===preferred?previous.since:t
  if(t-since>=hold-1e-7)return {eye:preferred,source:available,detail:!!detail}
  return {eye:current,source:keep,wait:preferred,since}
}
const view=entry=>entry.eye===0?'A':entry.eye===1?'B':entry.reason

// The bus roof uses the same 960 × 540 tile resolution and landmark in
// each view. Exclude a two-pixel edge band to avoid truncated boxes.
export function roofAreas(s,id,k){
  if(!s.depot||id!=='B01')return null
  const sizes=[0,depotCamera(s,1)].map(lens=>{
    const box=s.depot.marks[lens][k]?.[id]
    if(!box)return 0
    const [x,y,X,Y]=box
    return x>=2&&y>=2&&X<=958&&Y<=538&&x<X&&y<Y?(X-x)*(Y-y):0
  })
  return sizes.every(x=>x>0)?sizes:null
}
export function handoff(s,trace,config,{filmOnly=false,failed=false}={}){
  const real=[0,1].map(i=>recording(s,i,config,failed))
  const decide=(prev,p,t)=>{
    const k=tickAt(s,t)
    const choices=real.map((flag,i)=>evidence(s,i,k,p,flag,filmOnly))
    const areas=roofAreas(s,p?.id,k)
    const next=step(prev,choices,t,.4,areas)
    if(next.eye===-1){
      const visibility=relation(p,true)
      const virtual=filmOnly&&real.some((known,i)=>!known&&evidence(s,i,k,p,false))
      next.reason=virtual?'modelOnly':['A','B','AB'].includes(visibility)?'unmarked':visibility
    }
    return {...next,t,areas}
  }
  const frames=[],segments=[],totals={film:0,mapped:0,partial:0,model:0,blank:0}
  let transfers=0
  for(const {p,t}of trace.rows){
    const previous=frames.at(-1),item=decide(previous,p,t)
    frames.push(item)
    if(previous){
      totals[previous.source||'blank']+=t-previous.t
      if(previous.eye>=0&&item.eye>=0&&previous.eye!==item.eye)transfers++
    }
    const last=segments.at(-1),type=view(item)
    if(last&&last.type===type&&last.source===item.source)continue
    segments.push({type,t,eye:item.eye,source:item.source})
  }
  // Playback can be between samples. Check the actual ray and the frame
  // being displayed again, without looking ahead to the next decision.
  const at=(t,p)=>{
    const index=Math.min(frames.length-1,Math.floor(t/trace.step+1e-7))
    const node=frames[index]
    return decide(Math.abs(node?.t-t)<1e-7?frames[index-1]:node,p,t)
  }
  return {at,frames,segments,totals,transfers,real}
}
