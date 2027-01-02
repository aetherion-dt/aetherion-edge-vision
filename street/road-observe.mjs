import {boxCorners,project,frameCount} from './road-motion.mjs'

export const labels=['person','bicycle','car','motorcycle','bus','truck']
export const minScore=.25,minOverlap=.25
const identity=id=>id.split(':')[0]
const name=id=>['bicyclist','portable-rider'].includes(identity(id))?'person':identity(id)
const constrain=x=>Math.max(0,Math.min(1,x))
const area=([x,y,u,v])=>Math.max(u-x,0)*Math.max(v-y,0)
export function overlap(a,b){
  const common=area([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])])
  return common/Math.max(1e-9,area(a)+area(b)-common)
}
export function referenceRect(cam,box){
  const points=boxCorners(box).map(p=>project(cam,p))
  if(points.some(p=>!p))return null
  const u=points.map(p=>p.u),v=points.map(p=>p.v)
  const r=[Math.min(...u),Math.min(...v),Math.max(...u),Math.max(...v)].map(constrain)
  return area(r)>.00001?r:null
}
// An annotation is used only for this independent, second-stage agreement
// check. A return is expected on a surface, not at the box centre.
export function surfaceMargin(box,point){
  const vs=boxCorners(box)
  const delta=point.map((v,i)=>v-box[2+i])
  let squared=0
  for(const i of [4,2,1]){
    const axis=vs[i].map((x,j)=>x-vs[0][j]),length=Math.hypot(...axis)
    if(!(length>0))throw new RangeError('Invalid reference extent')
    const along=delta.reduce((v,x,j)=>v+x*axis[j],0)/length
    squared+=Math.max(0,Math.abs(along)-length*.5)**2
  }
  return Math.sqrt(squared)
}
export function support(result){
  const data=result?.link?.det?.observation
  if(!data)return {state:result?.link?'thin':'miss'}
  const [x,y,z,count,mass]=data
  const local=[x/100,y/100,z/100]
  const gap=surfaceMargin(result.link.ref.box,local)
  return {state:gap<=.35?'ok':'conflict',local,count,mass,gap}
}
function projected(data,cam,k){
  const list=[]
  for(const b of data.frames[k].boxes){
    const id=data.tracks[b[0]],category=labels.indexOf(name(id))
    if(category<0)continue
    const rect=referenceRect(cam,b)
    if(rect)list.push({id,category,rect,box:b,base:b.slice(2,5)})
  }
  return list
}
export function merge(regions,gate=minScore){
  const list=[]
  for(const b of regions.slice().sort((a,b)=>b[1]-a[1])){
    const [category,score]=b,rect=b.slice(2,6)
    if(score<gate||area(rect)<=.00004)continue
    if(list.some(q=>q.category===category&&overlap(q.rect,rect)>.49))continue
    list.push({category,score,rect,observation:b.length>6?b.slice(6):null})
  }
  return list
}
// Sort all eligible pairs by overlap. No detection or reference is used twice
// in a single image. Score thresholds can be changed without rerunning a net.
export function assign(references,detections,gate=minOverlap){
  const pairs=[]
  for(const ref of references){
    for(const det of detections){
      if(ref.category!==det.category)continue
      const iou=overlap(ref.rect,det.rect)
      if(iou>=gate)pairs.push({ref,det,iou})
    }
  }
  const linked=new Map(),spent=new Set()
  for(const p of pairs.sort((a,b)=>b.iou-a.iou||b.det.score-a.det.score)){
    if(spent.has(p.det)||linked.has(p.ref.id))continue
    spent.add(p.det)
    linked.set(p.ref.id,p)
  }
  return linked
}

export function imageAudit(m,data,{score=minScore,gate=minOverlap}={}){
  if(data?.id!=='aura-vision'||data.scene!==m.source.scene||data.schema!==1||
     data.frames?.length!==frameCount||data.classes?.join()!==labels.join()||
     data.targets?.length!==6||data.targets.some(id=>!m.source.tracks.includes(id)))
    throw new RangeError('Incompatible road detections')
  const cameras=data.frames.map((r,k)=>m.rigs.map((cam,j)=>projected(m.source,cam,k)))
  function method(k,j,variant,ix){
    const f=data.frames[k],focus=f.scopes[ix]
    if(variant===0)return f.small[j]
    const plain=f.full[j]
    if(variant===2&&focus?.[0]===j)return plain.concat(focus[2])
    if(variant===3)return plain.concat(f.tiles[j])
    return plain
  }
  const cached=new Map()
  function evaluate(k,j,variant,ix){
    const l=variant===2&&data.frames[k].scopes[ix]?.[0]!==j?1:variant
    const id=[k,j,l,l===2?ix:''].join('/')
    if(cached.has(id))return cached.get(id)
    const boxes=merge(method(k,j,l,ix),score)
    const refs=cameras[k][j],paired=assign(refs,boxes,gate)
    const value={refs,boxes,paired}
    cached.set(id,value)
    return value
  }
  const results=new Map()
  function series(ix,variant){
    const key=ix+'-'+variant
    if(results.has(key))return results.get(key)
    const id=data.targets[ix]
    const hits=[],groups=[]
    let calls=0,single=0
    for(let k=0;k<data.frames.length;k++){
      const scope=variant===2?data.frames[k].scopes[ix]:null
      calls+=variant===3?40:scope?9:8
      const targets=m.rigs.map((cam,j)=>{
        const {refs,boxes,paired}=evaluate(k,j,variant,ix)
        const ref=refs.find(r=>r.id===id)
        const link=paired.get(id)
        return {j,reference:ref?.rect,center:ref?.base,boxes,link,scope:scope?.[0]===j?scope[1]:null}
      })
      single+=targets.filter(t=>t.link).length
      const pick=targets.filter(q=>q.link).sort((a,b)=>b.link.det.score-a.link.det.score||b.link.iou-a.link.iou)[0]
      hits.push(!!pick)
      groups.push({targets,pick,scope})
    }
    const summary={id,hits,groups,n:hits.filter(Boolean).length,single,calls,observed:hits.length}
    results.set(key,summary)
    return summary
  }
  return {series,score,gate,targets:data.targets}
}
