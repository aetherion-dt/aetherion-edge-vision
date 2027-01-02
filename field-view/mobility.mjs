import {aim,clamp,contains,segmentHeight,SIZE,rad} from './sight.mjs'
import {targetAngles} from './placement.mjs'

function dist2(p,a,b){
  const x=b[0]-a[0],z=b[1]-a[1]
  const f=clamp(((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1))
  return (p[0]-a[0]-x*f)**2+(p[1]-a[1]-z*f)**2
}
// Use a swept disc, including end caps, as a conservative obstacle test.
function free(s,a,b,r,base,top){
  if(a[0]+r<s.l&&b[0]+r<s.l||a[0]-r>s.r&&b[0]-r>s.r||
     a[1]+r<s.t&&b[1]+r<s.t||a[1]-r>s.b&&b[1]-r>s.b||
     base>s.top||top<s.base)return true
  const y=(Math.max(base,s.base)+Math.min(top,s.top))/2
  if(segmentHeight({x:a[0],z:a[1],h:y},b[0],b[1],y,s)<=1||
     contains(s.poly,b[0],b[1]))return false
  for(let i=0,j=s.poly.length-1;i<s.poly.length;j=i++){
    const p=s.poly[i],q=s.poly[j]
    if(Math.min(dist2(p,a,b),dist2(a,p,q),dist2(b,p,q))<r*r)return false
  }
  return true
}
const radius=k=>.5*Math.hypot(...SIZE[k].slice(0,2))+.08
function inset([l,t,r,b],p,a){
  return p[0]-a>=l&&p[0]+a<=r&&p[1]-a>=t&&p[1]+a<=b
}
// These are test trajectories. Road width does not identify a sidewalk.
export function exampleTracks(paths,solids,bounds,duration=12){
  const tracks=[],used=new Set()
  function add(id,kind,paths,speed){
    const r=radius(kind),k=duration*speed
    for(const path of paths.slice(0,48)){
      if(used.has(path)||path.len<2*r+4.5)continue
      const {a,b,len}=path,dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
      const length=Math.min(.78*len,len-2*r-.2,k)
      for(const offset of kind==='car'?[0]:[0,path.width*.32,-path.width*.32]){
        for(const start of [.5,.22,.78]){
          const mid=clamp(start*len,r+.09+.5*length,len-r-.09-.5*length)
          const at=d=>[a[0]+dx*d-dz*offset,a[1]+dz*d+dx*offset]
          const p=at(mid-.5*length),q=at(mid+.5*length)
          if(![p,q].every(v=>inset(bounds,v,r))||!solids.every(s=>free(s,p,q,r,0,SIZE[kind][2])))continue
          // Relative motion is linear. Its nearest point to the origin
          // checks separation over the whole interval, not just keyframes.
          if(tracks.some(t=>{
            const diff=(a,b)=>[a[0]-b[1],a[1]-b[2]]
            return dist2([0,0],diff(p,t.samples[0]),diff(q,t.samples.at(-1)))<(r+radius(t.kind))**2
          }))continue
          const n=Math.round(duration*10),yaw=aim(dx,dz)
          const samples=Array.from({length:n+1},(_,i)=>[i/10,...at(mid+(i/n-.5)*length),yaw])
          tracks.push({id,kind,origin:'simulation',samples})
          used.add(path)
          return true
        }
      }
    }
    return false
  }
  const major=paths.filter(q=>q.width>=5.6)
  const side=paths.filter(q=>q.width<5.6).concat(major)
  add('C01','car',major,7.3)
  add('P01','person',side,1.32)
  add('R01','robot',side,1.09)
  for(let i=2;i<=4&&tracks.length<5;i++){
    if(!add('C0'+i,'car',major,6.1)&&!add('P0'+i,'person',side,1.15))break
  }
  return tracks
}
export function drift(scene,solids){
  const [a]=scene.cameras
  const {x,z,h}=a
  const goal=[x+Math.sin(a.yaw*rad)*(h-1.05)/Math.tan(a.tilt*rad),
    z-Math.cos(a.yaw*rad)*(h-1.05)/Math.tan(a.tilt*rad)]
  if(!goal.every(Number.isFinite))return
  const {duration,bounds,span}=scene
  const base=[x,z],r=.79
  const total=Math.min(38,.18*span)
  // Keep the initial view at t=3 and look towards the same ground point.
  for(const sign of [1,-1]){
    for(let j=0;j<12;j++){
      const theta=(a.yaw+15*j)*rad
      const point=f=>[x+sign*Math.cos(theta)*total*f,z+sign*Math.sin(theta)*total*f]
      const p=point(-.25),q=point(.75)
      if(![p,q,base].every(pt=>inset(bounds,pt,r))||!solids.every(s=>free(s,p,q,r,h-.45,h+.45)))continue
      a.path=Array.from({length:13},(_,i)=>{
        const f=i/12,[x,z]=point(f-.25)
        const lens=targetAngles(x,z,h,{x:goal[0],z:goal[1],h:1.05})
        return [duration*f,x,z,h,lens.yaw,lens.tilt,a.fov]
      })
      return
    }
  }
}
