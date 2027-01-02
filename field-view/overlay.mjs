import {drape,groundAt} from './terrain.mjs'
import * as T from 'three'
import { Parts,V } from './primitives.mjs'
import { clamp, direction, lensRay, rad, CLEAR, BLOCK, SELF, sight, dist } from './sight.mjs'
import { measure, ghost, tickAt } from './analysis.mjs'
const tone={a:0x008d80,b:0x347ed8,both:0x31bcb0,out:0x46566d,block:0xee9042}
const css={a:[30,182,157,95],b:[75,140,246,123],both:[61,198,192,149],out:[62,84,104,51],block:[242,148,54,129]}

export class Marks {
  constructor(host,asLine=true,n=1024,alpha=1,dots=0) {
    const g=new T.BufferGeometry()
    this.coords=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
    this.colors=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',this.coords);g.setAttribute('color',this.colors)
    const style={vertexColors:true,transparent:true,opacity:alpha,depthWrite:false}
    this.mesh=dots?new T.Points(g,new T.PointsMaterial({...style,size:dots,sizeAttenuation:false})):
      asLine?new T.LineSegments(g,new T.LineBasicMaterial(style)):
      new T.Mesh(g,new T.MeshBasicMaterial({...style,side:T.DoubleSide}))
    this.mesh.renderOrder=dots?9:asLine?7:5
    this.mesh.frustumCulled=false;host.add(this.mesh);this.reset()
    this.tint=new T.Color()
  }
  reset(){this.count=0}
  at(col,x,z,h){
    if(this.count>=this.coords.count)return
    this.coords.setXYZ(this.count,x,h,z)
    this.tint.set(col);this.colors.setXYZ(this.count++,this.tint.r,this.tint.g,this.tint.b)
  }
  line(col,a,b) {this.at(col,...a);this.at(col,...b)}
  flush() {
    this.mesh.visible=this.count>0
    this.mesh.geometry.setDrawRange(0,this.count)
    for(const arr of [this.coords,this.colors]) {
      arr.clearUpdateRanges();arr.addUpdateRange(0,3*this.count);arr.needsUpdate=true
    }
  }
}
function patchOverlay(scene,grid) {
  const {w,h}=grid
  const [l,t,r,b]=scene.bounds
  const x=3*w,y=3*h
  const bytes=new Uint8Array(x*y*4)
  const tex=new T.DataTexture(bytes,x,y,T.RGBAFormat)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.colorSpace=T.SRGBColorSpace
  const surface=scene.terrain?drape(new T.PlaneGeometry(r-l,b-t,w,h),scene,scene.bounds):new T.PlaneGeometry(r-l,b-t)
  const mesh=new T.Mesh(surface,new T.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,side:T.DoubleSide
  }))
  mesh.rotation.x=-Math.PI/2
  mesh.position.set((l+r)*.5,scene.id==='campus'?.043:scene.id==='corner'?.025:.082,(t+b)*.5)
  mesh.renderOrder=3
  const paint=(counts,dual)=>{
    bytes.fill(0)
    for(let i=0;i<counts.labels.length;i++) {
      const key=measure(counts.labels[i],dual)
      const color=css[key],q=grid.samples[i].idx
      const u=q%w*3,v=Math.floor(q/w)*3
      for(let a=0;a<3;a++)for(let c=0;c<3;c++) {
        const k=((y-1-v-c)*x+u+a)*4
        bytes[k]=color[0];bytes[k+1]=color[1];bytes[k+2]=color[2]
        bytes[k+3]=(key==='block' && (u+a+v+c)%6<2)?191:color[3]
      }
    }
    tex.needsUpdate=true
  }
  return {mesh,paint}
}
export function cameraDirection(c) {
  const [x,z,h]=direction(c,0,0)
  const e=direction(c,0,-1)
  return {fwd:V(x,h,z),up:V(e[0],e[2],e[1]).addScaledVector(V(x,h,z),-(x*e[0]+z*e[1]+h*e[2])).normalize()}
}
function cameraBody(b,c,j,d,s) {
  const color=j?tone.b:tone.a
  const sz=Math.max(.22,d/91)
  if(c.owner)return
  b.at(c.x,c.h,c.z,c.yaw*rad)
  if(c.type==='flight'||c.type==='drone') {
    b.soft(0xf8ffff,0,0,0,sz*1.48,sz*.72,sz*1.84)
    b.ball(0x193543,0,-sz*.36,-sz*.64,sz*.67)
    for(const x of [-1,1])for(const z of [-1,1]) {
      b.link(0x365269,V(0,0,0),V(x*sz*1.35,sz*.12,z*sz*1.34),sz*.25)
      b.post(color,x*sz*1.35,sz*.2,z*sz*1.34,sz*.38,sz*.33)
      for(let k=0;k<2;k++)b.box(0x334959,x*sz*1.35,sz*.41,z*sz*1.34,sz*1.79,sz*.049,sz*.11,s*20+k*Math.PI/2)
    }
  }else{
    b.post(0x758793,0,-c.h*.5,0,sz*.4,c.h-.08)
    b.post(0x425c6a,0,-c.h+.14*sz,0,sz*1.82,sz*.27)
    b.soft(0xf0f6fa,0,.02*sz,0,1.4*sz,1.23*sz,1.54*sz)
    const f=V(0,-Math.sin(c.tilt*rad),-Math.cos(c.tilt*rad))
    b.link(0x244355,f.clone().multiplyScalar(sz*.41),f.clone().multiplyScalar(sz*1.05),sz*.84,'tube')
    b.link(color,f.clone().multiplyScalar(1.05*sz),f.clone().multiplyScalar(sz*1.13),sz*.62,'tube')
  }
  b.reset()
}

export class Overlay {
  constructor(root,model) {
    this.model=model
    this.ui=new T.Group();this.hardware=new T.Group();this.lidar=new T.Group()
    root.add(this.ui,this.hardware,this.lidar)
    this.cameras=new Parts(this.hardware,286)
    this.ink=new Parts(this.ui,624)
    this.lines=new Marks(this.ui,true,3600,.85)
    this.cone=new Marks(this.ui,false,2400,.082)
    this.trail=new Marks(this.ui,true,3600,.78)
    if(model.scene.decks)this.dots=new Marks(this.ui,true,model.grid.samples.length*2,.86,3.3)
    else {
      this.patch=patchOverlay(model.scene,model.grid)
      this.ui.add(this.patch.mesh)
    }
    const {cloud,returns}=model.scene
    if(cloud) {
      this.background=new Marks(this.lidar,true,cloud.length/3,.88,2.4)
      for(let j=0;j<cloud.length;j+=3)this.background.at(0x0e697f,cloud[j]/100,cloud[j+1]/100,cloud[j+2]/100)
      this.background.flush()
    }
    if(returns)this.dynamic=new Marks(this.lidar,true,1800,.998,4.2)
    this.last=null
  }
  draw(world,state,counts,trace,display) {
    const {scene:s,grid,targets}=this.model
    const {dual,selected,heat,cloud,route,reference,dark}=state
    const b=this.ink,d=state.detailScale??s.span,t=world.t,p=world.byId.get(selected)
    this.lidar.visible=!!cloud
    if(this.dynamic&&cloud) {
      const pts=s.returns[tickAt(s,t)]||[]
      this.dynamic.reset()
      for(let j=0;j<pts.length;j+=3)this.dynamic.at(0xff792f,pts[j]/100,pts[j+1]/100,pts[j+2]/100)
      this.dynamic.flush()
    }
    const changed=this.last!==counts || this.dual!==dual || this.dark!==dark
    if(heat && changed) {
      if(this.patch)this.patch.paint(counts,dual)
      if(this.dots){
        this.dots.reset()
        grid.samples.forEach((q,j)=>{
          const type=measure(counts.labels[j],dual)
          this.dots.at(type==='out'?0x425565:type==='a'?0x22caac:tone[type],q.x,q.z,q.floor+.22)
        });this.dots.flush()
      }
      this.last=counts;this.dual=dual;this.dark=dark
    }
    if(this.patch){
      this.patch.mesh.visible=heat
      this.patch.mesh.material.opacity=state.inspect?.13:s.crossing?d<20?.2:.62:s.depot?d<22?.29:.74:s.streetPlan?d<50?.34:.66:1
    }
    if(this.dots)this.dots.mesh.visible=heat
    this.cameras.begin();b.begin()
    this.lines.reset();this.cone.reset();this.trail.reset()
    for(let n=0;n<(dual?2:1);n++){
      const c=world.cameras[n]
      if(!c)continue
      cameraBody(this.cameras,c,n,d,t)
      if(heat&&!state.inspect&&(!s.streetPlan||d>45||n===1))this.fan(c,n,d)
      if(!state.inspect && p && display(p) && p.seen[n]!==SELF)this.connect(c,p,n,b,d,t)
    }
    this.cameras.flush()
    const track=targets.get(selected)
    if(track && route&&!state.inspect) {
      const span=s.id==='chicago'?7:s.id==='frick'?8:4.4
      const rows=trace.rows
      for(let i=1;i<rows.length;i++){
        const r=rows[i],a=rows[i-1].p,z=r.p
        if(!z || !a || r.t<t-span || r.t>t || (!reference && (!display(a)||!display(z))))continue
        if(dist(z,a)<.004)continue
        const up=s.id==='chicago'?.45:s.span*.0036
        const col=z.candidate?0xe9ac49:dark?0xe1ebf7:0x18394d
        const tail=V(a.x,a.floor+up,a.z),tip=V(z.x,z.floor+up,z.z)
        if(!z.candidate||i%2)b.link(col,tail,tip,Math.max(.026,d*.00265))
      }
    }
    if(p&&display(p)&&!state.inspect) {
      const radius=Math.max(p.size[0]*.76,p.size[1]*.68,d*.015)
      const h=p.floor+.035+d*.0012
      const delta=1+.037*Math.sin(t*5)
      const col=p.candidate?0xda8334:0xf06619
      const yaw=p.yaw*rad
      if(s.depot&&p.kind==='bus'){
        const ca=Math.cos(yaw),sa=Math.sin(yaw)
        const point=(x,z)=>{
          const u=p.x+x*ca-z*sa,v=p.z+z*ca+x*sa
          return V(u,groundAt(s,u,v)+.148,v)
        }
        for(const a of [-1,1])for(const b0 of [-1,1]){
          const u=a*(p.size[0]*.5+.42),v=b0*(p.size[1]*.5+.42)
          b.link(col,point(u,v),point(u-a*.86,v),.16)
          b.link(col,point(u,v),point(u,v-b0*2.1),.16)
        }
      }else for(let i=0;i<36;i++){
        const point=q=>V(p.x+Math.cos(q*Math.PI/18)*radius*delta,h,p.z+Math.sin(q*Math.PI/18)*radius*delta)
        b.link(col,point(i),point(i+1),Math.max(.026,d*.0025))
      }
      const px=p.x+Math.sin(yaw)*(radius+d*.011),pz=p.z-Math.cos(yaw)*(radius+d*.011)
      for(const k of [-1,1])b.link(col,V(px,h,pz),V(px-Math.sin(yaw+k*.7)*d*.012,h,pz+Math.cos(yaw+k*.7)*d*.012),d*.003)
    }
    const pred=ghost(track,t)
    if(pred && !p && track.linkWindow && reference){
      const a=track.samples.findLast(u=>u[0]<t)
      const start=V(a[1],a[4]+1,a[2]),end=V(pred.x,pred.floor+1,pred.z)
      for(let j=0;j<8;j+=2)b.link(0xf2bb65,start.clone().lerp(end,j/8),start.clone().lerp(end,(j+1)/8),d*.002)
      for(let i=0;i<30;i+=2) {
        const pt=k=>V(end.x+Math.cos(k*Math.PI/15)*d*.019,end.y,end.z+Math.sin(k*Math.PI/15)*d*.019)
        b.link(0xdb8c2e,pt(i),pt(i+1),d*.002)
      }
    }
    b.flush();this.lines.flush();this.cone.flush();this.trail.flush()
  }
  fan(c,i,span) {
    const color=i?0x236dee:0x008c81
    const src=[c.x,c.z,c.h],corners=[]
    for(const [x,y] of [[-1,1],[1,1],[1,-1],[-1,-1]])corners.push([x,y])
    const bounds=[]
    for(let e=0;e<4;e++) {
      const [x,y]=corners[e],[u,v]=corners[(e+1)%4]
      const steps=e%2?12:30
      for(let k=0;k<steps;k++) {
        const a=x+(u-x)*k/steps,b=y+(v-y)*k/steps
        const p=lensRay(c,a,b)
        if(k===0)this.lines.line(color,src,p)
        bounds.push(p)
      }
    }
    for(let j=0;j<bounds.length;j++) {
      const a=bounds[j],q=bounds[(j+1)%bounds.length]
      if(Math.hypot(a[0]-q[0],a[1]-q[1],a[2]-q[2])>span*.096)continue
      this.lines.line(color,a,q)
      this.cone.at(color,...src);this.cone.at(color,...a);this.cone.at(color,...q)
    }
  }
  connect(c,p,i,b,d,t) {
    const style=p.seen[i]
    if(style===SELF || style===0)return
    const detail={}
    sight(c,p.x,p.z,p.h,p.id,detail)
    const start=V(c.x,c.h,c.z),target=V(p.x,p.h,p.z)
    const cut=start.clone().lerp(target,clamp(detail.f??1))
    const col=style===BLOCK?0xe1772d:i?0x246cee:0x048476
    b.link(col,start,cut,Math.max(.019,d*.00175))
    if(style===BLOCK) {
      for(let j=0;j<10;j+=2)b.link(col,cut.clone().lerp(target,j/10),cut.clone().lerp(target,(j+1)/10),d*.0017)
      b.ball(0xff7f2a,cut.x,cut.y,cut.z,d*.017)
    }else{
      const pulse=start.clone().lerp(cut,(t*1.3)%1)
      b.ball(0xfffbd1,pulse.x,pulse.y,pulse.z,d*.0098)
    }
  }
}
