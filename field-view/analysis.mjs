import {groundAt} from './terrain.mjs'
import {aim, bracket, clamp, CLEAR, contains, geometry, lerp, OUT, resolveWorld, SELF, sight, trackAt} from './sight.mjs'

import {trackingCache,motorAt} from './pan-control.mjs'

export const MISSING=4
export const tickAt=(s,t)=>Math.round(t/(s.id==='chicago'?.1001:.1))
export const anyView=(p,dual)=>!!p&&(p.seen[0]===CLEAR || (dual&&p.seen[1]===CLEAR))
export const changed=conf=>!!conf && !!(conf.position || conf.pan || conf.tilt || conf.alt || conf.follow || conf.servo || conf.zoom && Math.abs(conf.zoom-1)>.001)

export function coverageSamples(scene,solids=geometry(scene),resolution=97) {
  const [l,t,r,b]=scene.bounds
  const w=resolution,h=Math.max(8,Math.round(resolution*(b-t)/(r-l)))
  const stepX=(r-l)/w,stepZ=(b-t)/h
  const samples=[]
  if(scene.decks) {
    for(const deck of scene.decks) {
      if(deck.rail)continue
      for(let i=1;i<deck.points.length;i++) {
        const p=deck.points[i-1],q=deck.points[i]
        const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/3)
        for(let k=0;k<n;k++) {
          const f=(k+.5)/n
          const x=lerp(p[0],q[0],f),z=lerp(p[1],q[1],f)
          if(x<l || z<t || x>r || z>b)continue
          samples.push({x,z,floor:lerp(p[2],q[2],f),idx:samples.length,deck:deck.id})
        }
      }
    }
  } else {
    for(let z=0;z<h;z++)for(let x=0;x<w;x++) {
      const px=l+(x+.5)*stepX,pz=t+(z+.5)*stepZ
      if(scene.base && !scene.base.some(poly=>contains(poly,px,pz)))continue
      const floor=groundAt(scene,px,pz)
      if(solids.some(q=>q.base<floor+1 && px>=q.l&&px<=q.r&&pz>=q.t&&pz<=q.b&&contains(q.poly,px,pz)))continue
      samples.push({x:px,z:pz,floor,idx:x+z*w})
    }
  }
  return {w,h,stepX,stepZ,samples}
}
// A site sample always stays in the denominator, including outside the lens.
// Its height is independent of actor size. Actor labels use their own centre heights.
export function coverage(grid,cameras,height=1.05) {
  const [a,b]=cameras
  const counts=[0,0,0,0,0,0,0,0,0]
  const labels=new Uint8Array(grid.samples.length)
  let i=0
  for(const p of grid.samples) {
    const h=height+p.floor
    const left=a?sight(a,p.x,p.z,h):OUT,right=b?sight(b,p.x,p.z,h):OUT
    const key=left+3*right
    counts[key]++;labels[i++]=key
  }
  const n=labels.length,aCount=counts[1]+counts[4]+counts[7],bCount=counts[3]+counts[4]+counts[5]
  const extra=bCount-counts[4],both=aCount+extra
  return {labels,n,a:aCount,b:bCount,overlap:counts[4],extra,both,blindA:n-aCount,blindBoth:n-both,counts}
}
export function measure(mask,dual) {
  const primary=mask%3,another=Math.floor(mask/3)
  if(primary===CLEAR)return dual&&another===CLEAR?'both':'a'
  if(dual&&another===CLEAR)return 'b'
  return (primary===2 || dual&&another===2)?'block':'out'
}
export function replay(s) {
  const solids=geometry(s), grid=coverageSamples(s,solids)
  const targets=new Map(s.tracks.map(t=>[t.id,t]))
  const motor=trackingCache(s,solids)
  const at=(t,conf)=>{
    const plan=motor(conf)
    if(!plan)return resolveWorld(s,t,conf,solids)
    const movement=motorAt(plan,t)
    const world=resolveWorld(s,t,{...conf,1:{...conf[1],...movement}},solids)
    world.motor=movement
    return world
  }
  const trace=(id,conf)=>{
    const n=s.id==='chicago'?120:Math.round(s.duration*10),step=s.duration/n
    const rows=[],tally=[0,0,0]
    let periods=0,missing=0
    for(let j=0;j<=n;j++) {
      const t=j*step
      const p=at(t,conf).byId.get(id)
      const seen=p?p.seen:[MISSING,MISSING]
      const weight=j===0 || j===n?.5:1
      if(!p || p.candidate)missing+=weight
      else {
        periods+=weight
        if(seen[0]===CLEAR)tally[0]+=weight
        if(seen[1]===CLEAR)tally[1]+=weight
        if(seen.includes(CLEAR))tally[2]+=weight
      }
      rows.push({t,seen,p})
    }
    return {rows,step,tally:tally.map(v=>v*step),available:periods*step,missing:missing*step}
  }
  return {scene:s,solids,grid,targets,at,trace,motor}
}
export function lastReturn(trace,at,dual) {
  const rows=trace.rows
  let j=Math.min(rows.length-1,Math.floor(at/trace.step+1e-5))
  for(;j>=0;j--) {
    const {p,t}=rows[j]
    if(p && !p.candidate && anyView(p,dual))return {p,t}
  }
  return null
}
// A forecast is computed only from the previous two observed samples.
// The preview is excluded from coverage, associations and the exported track.
export function ghost(tr,t,limit=1.65) {
  if(!tr || !tr.samples.length)return null
  const [a]=bracket(tr.samples,t)
  const j=tr.samples.indexOf(a)
  if(j<1 || t-a[0]<=0 || t-a[0]>limit || (tr.doubt!=null && a[0]>=tr.doubt))return null
  const b=tr.samples[Math.max(0,j-4)]
  if(a[0]-b[0]>.65 || b[0]>=a[0])return null
  const k=(t-a[0])/(a[0]-b[0])
  return {...trackAt(tr,a[0]),x:a[1]+(a[1]-b[1])*k,z:a[2]+(a[2]-b[2])*k,age:t-a[0],forecast:true}
}
export function roadPosition(tr,t) {
  const p=trackAt(tr,t)
  if(!p || !tr.samples.length)return null
  const [a,b]=bracket(tr.samples,t)
  return [p.x,p.z,p.floor,aim(b[1]-a[1],b[2]-a[2])]
}
export function fitFrame(cam,width,height) {
  const ratio=cam.aspect||16/9
  const w=Math.min(width,height*ratio), h=w/ratio
  return {w,h,x:(width-w)/2,y:(height-h)/2}
}
export function insideChoice(s,id,t) {
  if(s.id==='corner' && id==='P03') {
    const frame=s.timeline[clamp(tickAt(s,t),0,s.timeline.length-1)]
    return {edge:frame.edge.length>0,station:frame.fixed.P03.slice(4).map(Boolean)}
  }
  if(s.id==='chicago' && id==='C01')return {measured:!!s.marks[tickAt(s,t)]?.[id]}
  return null
}
export {SELF}
