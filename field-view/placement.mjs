import {aim,clamp,contains,optics,sight,CLEAR,rad} from './sight.mjs'
import {coverageSamples} from './analysis.mjs'

export function validPosition(s,solids,x,z,h) {
  const [l,t,r,b]=s.bounds
  return x>=l&&x<=r&&z>=t&&z<=b&&Number.isFinite(h)&&h>=.25&&h<=500&&
    (!s.base||s.base.some(path=>contains(path,x,z)))&&
    !solids.some(a=>a.l<=x&&a.r>=x&&a.t<=z&&a.b>=z&&a.base<=h&&a.top>=h&&contains(a.poly,x,z))
}
export function targetAngles(x,z,h,point) {
  const dx=point.x-x,dz=point.z-z
  return {yaw:aim(dx,dz),tilt:clamp(Math.atan2(h-point.h,Math.hypot(dx,dz))/rad,-38,89.5)}
}
function interpolate(a,b,f){
  return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,h:1.05}
}
// Local search on an independent coarse grid. The reported result is always
// recomputed on the full grid, with moving obstacles at the requested time.
export function propose(s,solids,paths){
  const [x,z]=s.focus,span=s.span
  const roads=paths.slice(0,12)
  const points=coverageSamples(s,solids,22).samples.map(p=>({...p,h:1.05}))
  const lanes=roads.flatMap(({a,b},i)=>Array.from({length:6},(_,j)=>({...interpolate(a,b,(j+.5)/6),weight:i===0?6:1.5})))
  const samples=points.concat(lanes)
  const busy=solids.length>320
  const look=roads.length?interpolate(roads[0].a,roads[0].b,.45):{x,z,h:1.05}
  const centre={x,z,h:1.05}
  function test(type,prev,ignore){
    let best=-Infinity,chosen=prev
    const flight=type==='drone'
    const height=flight?clamp(.48*span,12,380):clamp(span*.057,4.2,11)
    const bases=[]
    for(let i=0;i<(busy?12:28);i++){
      const a=i*2.399963
      const r=(.21+.246*(i%5)/4)*span
      bases.push({x:x+r*Math.cos(a),z:z+r*Math.sin(a)})
    }
    if(!flight)roads.forEach(({a,b})=>bases.push(interpolate(a,b,.05),interpolate(a,b,.95)))
    for(const p of bases){
      if(!validPosition(s,solids,p.x,p.z,height))continue
      const goals=[look,centre]
      if(!flight)for(const {a,b} of roads.slice(0,busy?1:4))goals.push(interpolate(a,b,.5))
      for(const q of goals){
        const rig={x:p.x,z:p.z,h:height,type,...targetAngles(p.x,p.z,height,q),fov:flight?78:79,range:span*1.35}
        const c=optics(rig,solids)
        let score=0
        for(let i=0;i<samples.length;i++){
          const pt=samples[i]
          if(sight(c,pt.x,pt.z,pt.h)===CLEAR)
            score+=(pt.weight||1)*(ignore?.[i]?.085:1)
        }
        if(score>best){
          best=score;chosen=rig
        }
      }
    }
    return chosen
  }
  const a=test('drone',s.cameras[0])
  const lens=optics(a,solids)
  const visible=samples.map(p=>sight(lens,p.x,p.z,p.h)===CLEAR)
  return [a,test('ptz',s.cameras[1],visible)]
}
