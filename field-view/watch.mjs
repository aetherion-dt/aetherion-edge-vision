// Classify the current field of view. The same rules apply to native
// samples and to the public snapshot representation used in the city.
const clear=x=>x===1||x==='in-view'
const own=x=>x===3||x==='host'
export function relation(p,dual=true){
  if(!p)return 'gap'
  if(p.candidate||p.tentative)return 'candidate'
  const [a,b]=p.seen??p.visibility
  if(clear(a))return dual&&clear(b)?'AB':'A'
  if(dual&&clear(b))return 'B'
  if(own(a)||dual&&own(b))return 'host'
  if(a===2||a==='blocked'||dual&&(b===2||b==='blocked'))return 'block'
  return 'out'
}
const rays=key=>key==='A'||key==='AB'||key==='B'
export function onStage(p,dual){
  const key=relation(p,dual)
  return rays(key)||key==='host'
}
export function inView(rows,dual){
  const lanes={person:[],vehicle:[],robot:[]}
  const visible=[]
  let simulated=0
  for(const p of rows){
    if(!rays(relation(p,dual)))continue
    const category=p.kind==='person'?'person':p.kind==='robot'?'robot':'vehicle'
    lanes[category].push(p.id)
    visible.push(p.id)
    if(p.origin==='simulation')simulated++
  }
  return {lanes,visible,simulated}
}

// Segment the sampled trace only. In particular, don't merge a gap or
// an uncertain association with the two clear segments on its sides.
export function viewSteps(trace,dual){
  const points=[]
  for(const sample of trace.rows){
    const type=relation(sample.p,dual)
    if(!points.length||points.at(-1).type!==type)points.push({type,t:sample.t})
  }
  return points
}
export function adjacent(points,t,direction){
  const j=points.findLastIndex(p=>p.t<=t+1e-7)
  if(j===-1)return direction>0?points[0]:null
  if(direction<0&&t-points[j].t>.075)return points[j]
  return points[j+direction]??null
}
export function lastVisible(trace,dual,now,actual,limit=2){
  if(onStage(actual,dual)||!trace.rows.length)return null
  for(let j=Math.min(trace.rows.length-1,Math.floor(now/trace.step+1e-7));j>=0;j--){
    const {t,p}=trace.rows[j],age=now-t
    if(age>limit+1e-7)break
    // Never use a future sample or show an estimated position as current.
    if(age<.00001||!rays(relation(p,dual)))continue
    return {id:p.id,x:p.x,z:p.z,h:p.floor+.13,at:t,age}
  }
  return null
}
