// A budget limits the number of crops reviewed for pose, not detection.
// After the selected box, optionally rank recent poses ahead of larger boxes.
import {clamp} from './sight.mjs'

export function poseSamples(scene){
  return Object.fromEntries(scene.tracks.filter(p=>p.kind==='person'&&p.poses).map(p=>[p.id,p.poses]))
}
export const fieldWidth=960
export const windows={all:960,zone:338}
export const midpoint=box=>(box[0]+box[2])*.5
export const heightOf=box=>box[3]-box[1]

export function area(x,mode){
  const width=windows[mode]??windows.all
  const left=clamp(x-width/2,0,fieldWidth-width)
  return {left,right:left+width,width}
}
export function personBoxes(scene,k){
  const row=scene.marks[k]||{}
  return Object.entries(row).filter(([id])=>id.startsWith('P')).map(([id,box])=>({
    id,box,x:midpoint(box),y:(box[1]+box[3])/2,height:heightOf(box)
  }))
}
export function cropList(scene,k,{id,budget,mode,x},previous){
  const all=personBoxes(scene,k)
  const zone=area(x,mode)
  const inside=all.filter(v=>v.x>=zone.left&&v.x<zone.right)
  inside.sort((p,q)=>Number(q.id===id)-Number(p.id===id)||
    (previous ? Number(previous.has(q.id))-Number(previous.has(p.id)) : 0)||q.height-p.height||
    q.box[4]-p.box[4]||(p.id<q.id?-1:1))
  const requested=inside.slice(0,Math.max(0,budget))
  return {all,zone,inside,requested,focus:all.find(v=>v.id===id)}
}
export function review(scene,k,settings,results,previous){
  const crop=cropList(scene,k,settings,previous)
  const requested=new Set(crop.requested.map(o=>o.id))
  const ready=new Set(crop.requested.filter(o=>results[o.id]?.[k]).map(o=>o.id))
  const {id}=settings
  const status=statusAt(scene,k,id,results,requested)
  const body=status==='body'?results[id][k]:null
  const usable=body?.body.slice(0,12).filter(Boolean).length??0
  return {...crop,requested,ready,status,body,usable}
}
export function budgetSummary(scene,settings,results){
  const frames=[]
  let links=0
  for(let i=0;i<scene.marks.length;i++){
    const prior=frames[i-1]?.ready
    const frame=review(scene,i,settings,results,settings.continuity?prior:undefined)
    for(const id of frame.ready)if(prior?.has(id))links++
    frames.push(frame)
  }
  const sum=key=>frames.reduce((n,f)=>n+key(f),0)
  return {frames,links,full:sum(f=>f.all.length),asked:sum(f=>f.requested.size),zone:sum(f=>f.inside.length),
    poses:sum(f=>f.ready.size),observations:sum(f=>Number(!!f.focus)),shown:sum(f=>Number(f.status==='body'))}
}
export function closestEvidence(scene,results,id,k,poseOnly=false){
  const has=i=>poseOnly?results[id]?.[i]:scene.marks[i]?.[id]
  for(let d=0;d<scene.marks.length;d++){
    if(has(k+d))return k+d
    if(has(k-d))return k-d
  }
  return null
}


export function overlapFraction(a,b){
  const w=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))
  const h=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
  return w*h/Math.max(.001,(a[2]-a[0])*(a[3]-a[1]))
}
export function overlap(crop){
  if(!crop.focus)return
  const candidates=crop.all.filter(p=>p!==crop.focus).map(p=>({
    id:p.id,share:overlapFraction(crop.focus.box,p.box)
  })).sort((a,b)=>b.share-a.share)
  return candidates[0]?.share>.1?candidates[0]:null
}
export function statusAt(scene,k,id,results,choice){
  if(!scene.marks[k]?.[id])return 'missing'
  if(!choice.has(id))return 'outside'
  if(!results[id])return 'short'
  return results[id][k]?'body':'uncertain'
}
