// The mount is registered to grid north. Camera rows map sensor right,
// down and forward axes into east, down and north. The scene uses east,
// south and height relative to the 480 m datum.
import {rad,wrap,turn,clamp} from './sight.mjs'

export function words(base64,signed=false){
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
  const out=new (signed?Int16Array:Uint16Array)(bytes.length/2)
  const view=new DataView(bytes.buffer)
  for(let i=0;i<out.length;i++)out[i]=view.getUint16(2*i,true)
  return out
}
export function framePixel(fit,frame,x,z,height){
  const {r,zoom}=frame
  const depth=r[6]*x-r[7]*height-r[8]*z
  if(depth<=.01)return
  const u=(r[0]*x-r[1]*height-r[2]*z)/depth
  const v=(r[3]*x-r[4]*height-r[5]*z)/depth
  if(Math.abs(u)>1||Math.abs(v)>.7)return
  const d=fit.focal[zoom-1]*(1+fit.radial[zoom-1]*(u*u+v*v))
  return [fit.center[0]+u*d,fit.center[1]+v*d,depth]
}
export function pixelRay(fit,frame,x,y){
  const k=fit.radial[frame.zoom-1],f=fit.focal[frame.zoom-1]
  const p=(x-fit.center[0])/f,q=(y-fit.center[1])/f
  let u=p,v=q
  for(let i=0;i<9;i++){
    const d=1+k*(u*u+v*v)
    u=p/d;v=q/d
  }
  const a=frame.r
  const e=a[0]*u+a[3]*v+a[6]
  const n=a[2]*u+a[5]*v+a[8]
  const h=-a[1]*u-a[4]*v-a[7]
  const length=Math.hypot(e,n,h)
  return {x:e/length,z:-n/length,h:h/length,
    yaw:wrap(Math.atan2(e,n)/rad),el:Math.atan2(h,Math.hypot(e,n))/rad}
}
export function lowerLimit(frame,x){
  if(!frame.mask)return 1080
  const u=x*290/1920
  for(let i=1;i<frame.mask.length;i++){
    const [a,b]=frame.mask[i-1],[c,d]=frame.mask[i]
    if(u<=c)return (b+(u-a)*(d-b)/(c-a))*1080/163
  }
  return 1080
}
export function angleSpan(model,frame){
  return turn(pixelRay(model.fit,frame,0,540).yaw,pixelRay(model.fit,frame,1920,540).yaw)
}
export function visibility(model,frame,raise=0){
  const {points}=model.terrain,base=model.origin[2]+raise
  const count={visible:0,cover:0,rim:0,out:0}
  const samples=points.map(([x,z,h,need],id)=>{
    const uv=framePixel(model.fit,frame,x,z,h-base)
    let key='out'
    if(uv&&uv[0]>=0&&uv[0]<1920&&uv[1]>=0&&uv[1]<1080)
      key=uv[1]>=lowerLimit(frame,uv[0])?'rim':need>raise?'cover':'visible'
    count[key]++
    return {x,z,h,id,key,uv}
  })
  count.inside=samples.length-count.out
  return {samples,count}
}
export function ridgeAngle(profile,yaw){
  const n=profile.length/2,a=wrap(yaw)/360*n
  const i=Math.floor(a)%n,j=(i+1)%n
  return (profile[i*2]+(profile[j*2]-profile[i*2])*(a%1))*.001
}
export function ridgeLine(model,profile,frame){
  const pitch=frame.yaw
  const n=profile.length/2
  const line=[]
  for(let i=-590;i<=590;i++){
    const yaw=wrap(pitch+i*.1)
    const v=ridgeAngle(profile,yaw)*rad
    const p=framePixel(model.fit,frame,Math.sin(yaw*rad)*Math.cos(v),
      -Math.cos(yaw*rad)*Math.cos(v),Math.sin(v))
    if(p&&p[0]>=-3&&p[0]<=1923)
      line.push([p[0],p[1],yaw,profile[2*(Math.round(yaw*n/360)%n)+1]])
  }
  return line
}
export function checkProjection(model,profile){
  const residual=[]
  for(const [id,points] of Object.entries(model.verification)){
    for(const [x,y] of points){
      const ray=pixelRay(model.fit,model.frames[Number(id)],x,y)
      residual.push(Math.abs(ridgeAngle(profile,ray.yaw)-ray.el))
    }
  }
  residual.sort((a,b)=>a-b)
  function at(f){
    const u=(residual.length-1)*f
    return residual[Math.floor(u)]+(u%1)*(residual[Math.ceil(u)]-residual[Math.floor(u)])
  }
  return {n:residual.length,images:Object.keys(model.verification).length,median:at(.5),p90:at(.9),max:residual.at(-1)}
}

export function nextPreset(model,frame,delta,zoom=frame.zoom,high=frame.tilt>0){
  const available=model.frames.filter(a=>a.zoom===zoom&&(a.tilt>0)===high&&a.id!==34)
  if(!delta)return available.sort((a,b)=>Math.abs(turn(frame.yaw,a.yaw))-Math.abs(turn(frame.yaw,b.yaw)))[0]
  const dist=a=>wrap(delta*turn(frame.yaw,a.yaw))||360
  return available.filter(a=>a.id!==frame.id).sort((a,b)=>dist(a)-dist(b))[0]
}
export function bestPhoto(model,id,zoom=1){
  const choices=model.frames.filter(a=>a.zoom===zoom&&a.tilt===0).map(frame=>{
    const p=visibility(model,frame).samples[id]
    const score=({visible:100,cover:60,rim:15,out:0})[p.key]
    const delta=p.uv?Math.abs(p.uv[0]-960)/960:2
    return {frame,score:score-delta,ok:p.key==='visible'}
  })
  return choices.sort((a,b)=>b.score-a.score)[0]
}
