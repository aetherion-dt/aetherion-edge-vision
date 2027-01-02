// Horizontal axes follow Open City: metres east and south. Heights point up.
// Camera yaw increases clockwise from north; tilt increases toward the floor.
export const rad = Math.PI / 180
export const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi,x))
export const wrap = angle => ((angle % 360) + 360) % 360
export const turn = (a,b) => wrap(b-a+180)-180
export const lerp = (a,b,t) => a+(b-a)*t
export const angle = (a,b,t) => wrap(a+turn(a,b)*t)
export const aim = (x,z) => wrap(Math.atan2(x,-z)/rad)
export const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
export const SIZE = {
  bike:[.8,2.05,1.52],person:[.46,.37,1.72], robot:[.59,.77,.75], car:[1.86,4.52,1.52],
  bus:[2.45,10.8,3.12], truck:[2.48,7.55,3.05]
}
export const OUT=0, CLEAR=1, BLOCK=2, SELF=3
const eps=1e-7
export function contains(poly,x,z) {
  let inside=false
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[i],b=poly[j]
    if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside
  }
  return inside
}
export function prism(top,poly,kind='wall',base=0,owner='') {
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for (const [x,z] of poly) {
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
  }
  const rect=poly.length===4 && poly.every(([x,z])=>(x===l||x===r)&&(z===b||z===t))
  return {top,base,poly,kind,owner,l,t,r,b,rect}
}
export function segmentHeight(c,x,z,y,s,max=1) {
  const dx=x-c.x,dz=z-c.z,dy=y-c.h
  let near=eps,far=max-eps,p,q
  if (Math.abs(dx)<eps) { if(c.x<s.l || c.x>s.r)return Infinity }
  else {
    p=(s.l-c.x)/dx; q=(s.r-c.x)/dx
    near=Math.max(near,Math.min(p,q));far=Math.min(far,Math.max(p,q))
    if(near>far)return Infinity
  }
  if (Math.abs(dz)<eps) { if(c.z<s.t || c.z>s.b)return Infinity }
  else {
    p=(s.t-c.z)/dz; q=(s.b-c.z)/dz
    near=Math.max(near,Math.min(p,q));far=Math.min(far,Math.max(p,q))
    if(near>far)return Infinity
  }
  if (Math.abs(dy)<eps) { if(c.h<s.base || c.h>s.top)return Infinity }
  else {
    p=(s.base-c.h)/dy;q=(s.top-c.h)/dy
    near=Math.max(near,Math.min(p,q));far=Math.min(far,Math.max(p,q))
    if(near>far)return Infinity
  }
  const poly=s.poly
  if(s.rect || contains(poly,c.x+dx*near,c.z+dz*near))return near
  // Height-clipped segment may enter a non-convex footprint more than once.
  let best=Infinity
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[j],b=poly[i],ex=b[0]-a[0],ez=b[1]-a[1]
    const denom=dx*ez-dz*ex
    if(Math.abs(denom)<eps)continue
    const ax=a[0]-c.x,az=a[1]-c.z
    const f=(ax*ez-az*ex)/denom
    if(f<near-eps || f>far+eps || f>=best)continue
    const u=(ax*dz-az*dx)/denom
    if(u>=-eps && u<=1+eps)best=f
  }
  return best
}
const BIN_COUNT=256
function bucket(dx,dz) {
  return Math.floor((Math.atan2(dz,dx)/Math.PI*.5+.5)*BIN_COUNT)&(BIN_COUNT-1)
}
function indexRays(c,solids) {
  const fan=Array.from({length:BIN_COUNT},()=>[])
  for(const s of solids) {
    if((s.owner && s.owner===c.owner) ||
      Math.hypot(Math.max(s.l-c.x,c.x-s.r,0), Math.max(s.t-c.z,c.z-s.b,0))>c.range)continue
    let near=0,far=BIN_COUNT-1
    if(c.x<s.l || c.x>s.r || c.z<s.t || c.z>s.b) {
      const mid=bucket((s.l+s.r)/2-c.x,(s.t+s.b)/2-c.z)
      near=mid;far=mid
      for(const dx of [s.l-c.x,s.r-c.x])for(const dz of [s.t-c.z,s.b-c.z]) {
        const i=bucket(dx,dz)
        const a=mid + ((i-mid+384)%256) - 128
        near=Math.min(near,a);far=Math.max(far,a)
      }
      near--;far++
    }
    for(let j=near;j<=far;j++)fan[j&255].push(s)
  }
  return fan
}
export function projection(camera){
  const a=camera.yaw*rad, b=camera.tilt*rad, r=(camera.roll||0)*rad
  const tx=Math.tan(camera.fov*rad/2),ty=tx/(camera.aspect||16/9)
  const c={...camera,sa:Math.sin(a),ca:Math.cos(a),sb:Math.sin(b),cb:Math.cos(b),
    sr:Math.sin(r),cr:Math.cos(r),tx,ty,near:camera.near??.055}
  return c
}
export function optics(camera,solids=[]) {
  const c=projection(camera)
  c.index=indexRays(c,solids)
  return c
}
// Brown–Conrady distortion applies to the recorded cameras only. Simulated
// views use the same centred pinhole in the renderer and in visibility tests.
function distort(u,v,K,out) {
  const d=u*u+v*v
  const scale=1+d*(K[6]+d*(K[7]+d*K[10]))
  out[0]=u*scale+2*K[8]*u*v+K[9]*(d+2*u*u)
  out[1]=v*scale+K[8]*(d+2*v*v)+2*K[9]*u*v
}
const scratch=[0,0]
export function project(c,x,z,h,uv) {
  const dx=x-c.x,dz=z-c.z,dh=c.h-h
  const f=dx*c.sa-dz*c.ca, side=dx*c.ca+dz*c.sa
  const depth=f*c.cb+dh*c.sb,down=dh*c.cb-f*c.sb
  if(depth<c.near || dx*dx+dz*dz+dh*dh>c.range*c.range+eps)return false
  let u=(side*c.cr-down*c.sr)/depth
  let v=(side*c.sr+down*c.cr)/depth
  const K=c.intrinsics
  if(K){
    // The radial polynomial has no physical meaning far beyond the sensor.
    if(Math.abs(u)>(c.fringe?.[0]??1.7*c.tx) || Math.abs(v)>(c.fringe?.[1]??1.7*c.ty))return false
    distort(u,v,K,scratch)
    // A linear survey projection can include nonzero horizontal skew.
    u=(scratch[0]*K[2]+(K[11]||0)*scratch[1]+K[4])/K[0]
    v=(scratch[1]*K[3]+K[5])/K[1]
  }else{
    u=.5+u*.5/c.tx;v=.5+v*.5/c.ty
  }
  if(uv){uv[0]=u;uv[1]=v;uv[2]=depth}
  return u>=-eps&&v>=-eps&&u<=1+eps&&v<=1+eps
}
export function direction(c,u,v) {
  const K=c.intrinsics
  let a=c.tx*u,b=c.ty*v
  if(K){
    const y=(K[1]*(.5+.5*v)-K[5])/K[3]
    const x=(K[0]*(.5+.5*u)-K[4]-(K[11]||0)*y)/K[2]
    a=x;b=y
    for(let j=0;j<(c.fringe?24:9);j++){
      distort(a,b,K,scratch)
      a+=x-scratch[0];b+=y-scratch[1]
    }
  }
  const right=a*c.cr+b*c.sr,down=b*c.cr-a*c.sr
  const out=c.cb-down*c.sb
  const x=out*c.sa+right*c.ca,z=-out*c.ca+right*c.sa,h=-c.sb-down*c.cb
  const n=Math.hypot(x,z,h)
  return [x/n,z/n,h/n]
}
export function obstruction(c,x,z,h,ignore='',out=null) {
  const cells=c.index[bucket(x-c.x,z-c.z)]
  let hit=null,edge=1
  for (const s of cells) {
    if (ignore && s.owner===ignore)continue
    const d=segmentHeight(c,x,z,h,s,edge)
    if(d<edge){hit=s;edge=d}
  }
  if(out) {out.f=edge;out.hit=hit}
  return hit
}
export function sight(c,x,z,h,id='',detail) {
  if(id && c.owner===id)return SELF
  if(!project(c,x,z,h,detail?.uv))return OUT
  return obstruction(c,x,z,h,id,detail)?BLOCK:CLEAR
}
export function lensRay(c,u,v,floor=0) {
  const [dx,dz,dy]=direction(c,u,v)
  let d=c.range
  if(dy<0 && c.h>floor)d=Math.min(d,(floor-c.h)/dy)
  const a={}
  obstruction(c,c.x+d*dx,c.z+d*dz,c.h+d*dy,'',a)
  d*=a.f
  return [c.x+d*dx,c.z+d*dz,c.h+d*dy,a.hit?.kind]
}
export function bracket(rows,t) {
  let lo=0,hi=rows.length-1
  if(t<=rows[lo][0])return [rows[lo],rows[lo],0]
  if(t>=rows[hi][0])return [rows[hi],rows[hi],0]
  while(lo+1<hi) {
    const i=(lo+hi)>>1
    if(rows[i][0]<=t)lo=i
    else hi=i
  }
  const a=rows[lo],b=rows[hi]
  return [a,b,clamp((t-a[0])/(b[0]-a[0]))]
}
export function trackAt(tr,t) {
  const rows=tr.samples
  if(!rows.length || t<rows[0][0]-eps || t>rows.at(-1)[0]+eps)return null
  const [a,b,w]=bracket(rows,t),gap=b[0]-a[0]
  if(gap>(tr.gapLimit??.29)&&w>eps&&w<1-eps)return null
  const first=(w>=1-eps?b:a)
  const x=lerp(a[1],b[1],w),z=lerp(a[2],b[2],w),floor=lerp(a[4]||0,b[4]||0,w)
  let velocity=gap>eps?Math.hypot(b[1]-a[1],b[2]-a[2])/gap:0
  if(gap>(tr.gapLimit??.29))velocity=0
  const size=tr.dimensions||SIZE[tr.kind]
  return {id:tr.id,kind:tr.kind,x,z,floor,yaw:angle(a[3],b[3],w),h:floor+size[2]*.58,
    size,velocity,t:first[0],candidate:tr.doubt!==undefined&&t>=tr.doubt-eps,origin:tr.origin}
}
export function rigAt(rig,t,byId,options={}) {
  const c={...rig}
  if(options.position||options.follow||options.pan||options.tilt||options.alt||(options.zoom&&options.zoom!==1))delete c.intrinsics
  if(c.path) {
    const [a,b,w]=bracket(c.path,t)
    ;['x','z','h','yaw','tilt','fov','roll'].forEach((key,j)=>{
      c[key]=j===3?angle(a[j+1],b[j+1],w):lerp(a[j+1]||0,b[j+1]||0,w)
    })
  }
  if(c.owner) {
    const p=byId.get(c.owner)
    if(!p)return null
    // A time-varying, calibrated optical centre already includes the
    // mount offset and the chassis heading in world coordinates.
    if(!c.registered){
      c.x=p.x;c.z=p.z;c.h+=p.floor;c.yaw+=p.yaw
    }
  }
  if(options.position){
    Object.assign(c,options.position)
    delete c.owner
  }
  c.h=clamp(c.h+(options.alt||0),.25,500)
  const follow=options.follow && byId.get(options.follow)
  if(follow && follow.id!==c.owner) {
    c.yaw=aim(follow.x-c.x,follow.z-c.z)
    c.tilt=Math.atan2(c.h-follow.h,dist(c,follow))/rad
  }
  c.yaw=wrap(c.yaw+(options.pan||0))
  c.tilt=clamp(c.tilt+(options.tilt||0),-38,89.5)
  c.fov=clamp(2*Math.atan(Math.tan(c.fov*rad/2)/(options.zoom||1))/rad,4,142)
  return c
}
export function body(p) {
  const a=p.yaw*rad,c=Math.cos(a),s=Math.sin(a),[w,d,h]=p.size
  const poly=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(
    ([x,z])=>[p.x+c*w*x-s*d*z,p.z+s*w*x+c*d*z])
  return prism(p.floor+h,poly,p.kind,p.floor,p.id)
}
export function roadBody(a,b,w,h,id) {
  const x=b[0]-a[0],z=b[1]-a[1],d=Math.hypot(x,z)
  if(d<.01)return
  const u=-z*w/(2*d),v=x*w/(2*d)
  const top=(a[2]+b[2])/2
  return prism(top,[[a[0]+u,a[1]+v],[a[0]-u,a[1]-v],
    [b[0]-u,b[1]-v],[b[0]+u,b[1]+v]],'deck',top-h,'L'+id)
}
export function geometry(s) {
  const solids=s.buildings.map(v=>prism(...v))
  for(const deck of s.decks||[])for(let i=1;i<deck.points.length;i++) {
    const shape=roadBody(deck.points[i-1],deck.points[i],deck.w,1.34,deck.id)
    if(shape && shape.top>2.1)solids.push(shape)
  }
  return solids
}
// These two recordings are the sole evidence for their image tracks.
// Retain a box for its nearest video tick. Smooth only across consecutive
// boxes, never across a missing detection, even a one-frame gap.
export function imageTrackAt(s,tr,t){
  const k=Math.round(t*10)
  if(!s.marks[k]?.[tr.id])return null
  const neighbour=t*10<k?k-1:k+1
  if(!s.marks[neighbour]?.[tr.id]){
    const p=trackAt(tr,k/10)
    return p&&{...p,velocity:0}
  }
  return trackAt(tr,t)
}
export function resolveWorld(s,t,settings={},solids=geometry(s)) {
  const all=[]
  for(const tr of s.tracks) {
    if(settings.noTest && tr.origin==='simulation' && (s.id==='tokyo'||s.id==='songdo'))continue
    const image=tr.origin==='video'&&s.marks&&(s.id==='tokyo'||s.id==='parking')
    const q=image?imageTrackAt(s,tr,t):trackAt(tr,t)
    if(q)all.push(q)
  }
  const byId=new Map(all.map(p=>[p.id,p]))
  const objects=solids.concat(all.filter(p=>s.humanScreen||p.kind!=='person').map(body))
  const cameras=s.cameras.map((r,j)=>{
    const lens=rigAt(r,t,byId,settings[j])
    return lens?optics(lens,objects):null
  })
  for(const p of all)p.seen=cameras.map(c=>c?sight(c,p.x,p.z,p.h,p.id):OUT)
  return {all,byId,cameras,t}
}
