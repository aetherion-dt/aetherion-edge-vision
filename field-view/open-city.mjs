import {storeys} from './storeys.mjs'
import {onStage} from './watch.mjs'
import {exampleTracks,drift} from './mobility.mjs'
import {propose} from './placement.mjs'
import {lensRay,aim, contains, prism, clamp, dist, segmentHeight} from './sight.mjs'

function safe(ok) {if(!ok)throw new Error('Invalid map')}
function finite(n) {return Number.isFinite(n)&&Math.abs(n)<50000}
function pair(x){safe(Array.isArray(x)&&x.length===2&&x.every(finite));return x.slice()}
function distance([x,z],[a,b]) {return Math.hypot(x-a,z-b)}
const box=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function segments(roads,solids) {
  // Map centre lines may run below elevated roads. Fit examples to open sections.
  const rows=[]
  for(const [width,line] of roads){
    const [a,b]=line
    const len=distance(a,b)
    if(len<6)continue
    const c={x:a[0],z:a[1],h:1}
    if(solids.some(s=>segmentHeight(c,b[0],b[1],1,s)<1))continue
    rows.push({width,len,a,b})
  }
  return rows.sort((a,b)=>b.len-a.len)
}
export function readMap(raw) {
  safe(typeof raw==='string'&&raw.length<=2000000)
  const v=JSON.parse(raw)
  safe(v?.schema==='open-city.sight/1' && v.axes==='east,south,up' && v.unit==='m')
  const [lon,lat]=pair(v.origin)
  safe(Math.abs(lat)<=90&&Math.abs(lon)<=180)
  const bounds=v.bounds
  safe(Array.isArray(bounds)&&bounds.length===4&&bounds.every(finite))
  const [l,t,r,b]=bounds,span=r-l
  safe(span>=20&&span<=800&&Math.abs((b-t)-span)<.01)
  safe(Array.isArray(v.buildings)&&v.buildings.length<=1500&&Array.isArray(v.roads)&&v.roads.length<=2400)
  let vertices=0
  const buildings=v.buildings.map(row=>{
    safe(Array.isArray(row)&&row.length===4)
    const [h,p,k,low]=row
    safe(k==='building'&&Array.isArray(p)&&p.length>=3&&p.length<=1500&&finite(h)&&finite(low)&&h>low&&low>=-50&&h<2500)
    vertices+=p.length;safe(vertices<22000)
    return [h,p.map(pair),k,low]
  })
  const roads=v.roads.map(row=>{
    safe(Array.isArray(row)&&row.length===2&&finite(row[0])&&row[0]>0&&row[0]<=200&&Array.isArray(row[1])&&row[1].length===2)
    const path=row[1].map(pair)
    safe(path.every(([x,z])=>x>=l-.05&&x<=r+.05&&z>=t-.05&&z<=b+.05))
    return [row[0],path]
  })
  safe(buildings.length || roads.length)
  const solids=buildings.map(q=>prism(...q))
  const paths=segments(roads,solids)
  const x=(l+r)/2,z=(t+b)/2
  const duration=12
  const tracks=exampleTracks(paths,solids,bounds,duration)
  const goal=paths.length?box(paths[0].a,paths[0].b,.5):[x,z]
  const free=(x,z,y)=>!buildings.some(([h,p,,low])=>h>y&&low<=y&&contains(p,x,z))
  function choose(h,angle){
    const candidates=[]
    for(let j=0;j<48;j++){
      const a=angle+j*.57,range=(.34+.13*Math.sin(j*1.346))*span
      const px=x+range*Math.sin(a),pz=z+range*Math.cos(a)
      if(free(px,pz,h))candidates.push([px,pz,h])
    }
    if(candidates.length)return candidates[0]
    const roof=Math.max(h,...buildings.filter(v=>contains(v[1],x,z)).map(v=>v[0]))
    return [x,z,roof+1]
  }
  function rig(kind,pos) {
    const [x,z,h]=pos
    return {type:kind,x,z,h,yaw:aim(goal[0]-x,goal[1]-z),tilt:Math.atan2(h-1,distance([x,z],goal))*180/Math.PI,fov:61,range:span*1.3}
  }
  const primary=rig('drone',choose(span*.31,1.36)),second=rig('ptz',choose(7,-1.68))
  const selected=tracks[0]?.id||''
  const site={id:'custom',schema:'field-view/1',bounds,origin:[lon,lat],focus:[x,z],
    span,view:[-23,67],buildings,roads,selected,tracks,duration,start:3,moments:[0,6,11.8],
    cameras:[primary,second],osm:v.source!=='CityJSON'}
  site.cameras=propose(site,solids,paths)
  drift(site,solids)
  return site
}
// A local map snapshot can be displayed by a second viewer without a
// second visibility calculation. Dots denote excluded building interiors.
export function viewGrid(grid,stats){
  const {w,h,samples}=grid
  const mask=Array(w*h).fill('.')
  for(const [j,p]of samples.entries())mask[p.idx]=String(stats.labels[j])
  return {w,h,mask:mask.join('')}
}
export function footprint(c){
  const path=[]
  for(let side=0;side<4;side++)for(let i=0;i<12;i++){
    const u=i/6-1
    const [x,z,h]=lensRay(c,...[[u,-1],[1,u],[-u,1],[-1,-u]][side])
    path.push([x,z,h])
  }
  return path
}
export function captureFrame(model,world,settings,stats,dual,reference,source) {
  const {scene}=model
  return {
    schema:'field-snapshot/1',scene:scene.id,localTime:world.t,bounds:scene.bounds,
    city:scene.city,level:scene.level,storey:scene.level?storeys[scene.level-1]?.code:undefined,scope:scene.level?(scene.whole?'floor':'corridor'):undefined,
    axes:'east,south,up',unit:'m',origin:scene.origin||null,
    reference:reference,mode:dual?'A+B':'A',
    grid:{samples:stats.n,visibleA:stats.a,visibleB:stats.b,union:stats.both,surface:scene.decks?'deck':'floor',height:1.05},
    surface:scene.id==='custom'||scene.street&&!scene.decks?viewGrid(model.grid,stats):undefined,
    cameras:world.cameras.map((c,i)=>c&&({lens:c.type,position:[c.x,c.z,c.h],yaw:c.yaw,tilt:c.tilt,roll:c.roll||0,hfov:c.fov,range:c.range,
      enabled:!i||dual,outline:scene.id==='custom'||scene.street?footprint(c):undefined,adjustments:settings[i]||{}})),
    tracks:world.all.filter(p=>reference||onStage(p,dual))
      .map(p=>({id:p.id,kind:p.kind,origin:p.origin,yaw:p.yaw,position:[p.x,p.z,p.floor],
        ...(scene.crossing?{imageEvidence:scene.marks[Math.round(world.t*10)]?.[p.id]?'box':
          p.id==='R01'?'reviewed-edge':'trajectory-only'}:{}),
        tentative:p.candidate,visibility:p.seen.map(k=>['outside','in-view','blocked','host'][k])})),
    note:'Camera coverage is a local geometric simulation. A clear ray does not establish detection, identity or safety.',
    source
  }
}
