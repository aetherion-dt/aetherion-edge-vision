import {replay} from './analysis.mjs'
import {CLEAR,project,projection,rigAt,obstruction} from './sight.mjs'
import {storeys} from './storeys.mjs'

const visible=p=>p.seen.includes(CLEAR)

// Compare identical positions on each route. A camera rotation changes
// projection, but the line segment between the mount and target stays fixed.
export function audit(level,scene){
  const model=replay(scene)
  const sample=(k,settings={})=>{
    const {all,byId,t,cameras}=model.at(k/10,settings)
    for(const p of all)p.openB=!obstruction(cameras[1],p.x,p.z,p.h,p.id)
    return {all,byId,t}
  }
  const series=Array.from({length:Math.round(scene.duration*10)+1},(_,k)=>sample(k))
  const ids=scene.tracks.map(x=>x.id)
  const baseline=ids.map(()=>0)
  const path=[]
  let total=0,frames=0
  for(const {all}of series){
    for(const p of all){
      const index=ids.indexOf(p.id)
      if(visible(p)){baseline[index]++;total++}
      if(p.seen[0]!==CLEAR&&p.openB)path.push({index,p})
      frames++
    }
  }
  const base=scene.cameras[1]
  let best={hits:total,pan:0,tilt:0,loss:0,change:0,counts:baseline}
  for(let pan=-180;pan<180;pan+=5){
    for(let tilt=-15;tilt<=40;tilt+=5){
      const lens=projection(rigAt(base,0,null,{pan,tilt}))
      let loss=0,hits=total
      const counts=baseline.slice()
      for(const {index,p}of path){
        const change=Number(!!project(lens,p.x,p.z,p.h))-Number(p.seen[1]===CLEAR)
        if(change<0)loss++
        counts[index]+=change
        hits+=change
      }
      if(counts.some((n,i)=>n<baseline[i]))continue
      const change=Math.hypot(pan,tilt)
      if(hits>best.hits||hits===best.hits&&(loss<best.loss||loss===best.loss&&change<best.change))
        best={hits,pan,tilt,loss,change,counts}
    }
  }
  const alternative={1:{pan:best.pan,tilt:best.tilt}}
  const revised=series.map((_,k)=>sample(k,alternative))
  const results=ids.map((id,i)=>{
    const from=series.map(w=>visible(w.byId.get(id)))
    const to=revised.map(w=>visible(w.byId.get(id)))
    const gain=to.map((yes,k)=>yes&&!from[k])
    const loss=to.map((yes,k)=>!yes&&from[k])
    return {id,from,to,gain,loss,delta:best.counts[i]-baseline[i]}
  })
  const lead=results.slice().sort((a,b)=>b.delta-a.delta)[0]
  const gain=lead.gain.flatMap((yes,k)=>yes?[k]:[])
  const instant=gain[Math.floor((gain.length-1)/2)]??Math.round(10*scene.start)
  return {level,model,baseline,series,revised,results,frames,total,best,alternative,lead,instant}
}

export function building(data){
  const floors=storeys.map(level=>audit(level,level.key===2?data.campus:data.floors[level.key]))
  const byGain=floors.slice().sort((a,b)=>(b.best.hits-b.total)-(a.best.hits-a.total))
  return {floors,priority:byGain[0]}
}
