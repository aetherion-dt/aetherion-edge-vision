// Read the labelled positions only after inference finishes. A
// match is geometric agreement in a sample, not an identity decision.
import {couple,distance} from './road-lift.mjs'

export function family(t){
  if(t.type==='car')return 'car'
  if(t.type==='motorcycle')return 'moto'
  if(['bicycle','cycle'].includes(t.type))return 'bike'
  if(t.type==='person')return 'person'
  return null
}
const horizontal=(p,q)=>Math.hypot(p[0]-q.x,p[1]-q.y)
export function compareGround(sample,reference,radius=20,gate=1.5){
  if(!sample.key||sample.tick!==reference.tick)throw new RangeError('A common sample time is required')
  const allowed=t=>family(t)&&horizontal(t.center,sample.rig)<=radius
  const labels=reference.subjects.filter(allowed)
  const proposed=sample.subjects.filter(t=>!t.age&&allowed(t))
  const map=couple(labels,proposed,(a,b)=>{
    if(family(a)!==family(b))return Infinity
    const gap=distance(a.center,b.center)
    return gap<=gate?gap:Infinity
  },gate*(labels.length+1))
  const pairs=map.flatMap((j,i)=>j<0?[]:[{
    ref:labels[i],est:proposed[j],error:distance(labels[i].center,proposed[j].center)
  }])
  return {labels,proposed,pairs,
    unmatched:proposed.filter((_,i)=>!map.includes(i)),
    missing:labels.filter((_,i)=>map[i]<0)}
}
export function aggregate(samples){
  const rows=samples.flatMap(s=>s.pairs)
  const gaps=rows.map(q=>q.error).sort((a,b)=>a-b)
  const n=gaps.length
  const total=k=>samples.reduce((sum,t)=>sum+t[k].length,0)
  const jumps=continuity(samples)
  return {matches:n,...jumps,labels:total('labels'),proposed:total('proposed'),
    unknown:total('unmatched'),missing:total('missing'),
    median:n ? .5*(gaps[(n-1)>>1]+gaps[n>>1]):null,upper:n?gaps[Math.ceil(n*.9)-1]:null}
}


export function continuity(samples,id){
  let switches=0,links=0
  let previous=new Map()
  for(const frame of samples){
    const matched=new Map()
    for(const {ref,est}of frame.pairs){
      if(id&&ref.id!==id)continue
      if(previous.has(ref.id)){
        links++
        if(est.id!==previous.get(ref.id))switches++
      }
      matched.set(ref.id,est.id)
    }
    previous=matched
  }
  return {switches,links}
}
