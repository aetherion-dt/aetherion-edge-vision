import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {Parts,V,disposeGroup} from './primitives.mjs'
import {projection,direction,clamp} from './sight.mjs'

const colours=[0xe87528,0x006ed4]
const night=[0xffad54,0x60cafa]
const point=([x,z,h])=>V(x,h,z)
const low=-.12

// The backdrop is schematic. Camera centres and ray directions use the
// published calibration and share the coordinate frame of the marker data.
function hall(root,dark){
  const b=new Parts(root)
  const timber=dark?[0x334857,0x394e5e,0x364b59,0x344855]:[0xe5d9bf,0xe8dfca,0xe1d5bb,0xeadfc6]
  const trim=dark?0x1a303f:0x536475
  const wall=dark?0x45596a:0xe9eff3
  const joint=dark?0x547083:0xb3a88f
  b.box(trim,0,low-.133,0,11.87,.22,7.91)
  for(let i=0;i<39;i++){
    const z=(i-19)*.2
    b.box(timber[(13*i+Math.floor(i/4))%4],0,low-.016,z,11.74,.032,.198)
    for(let j=-2;j<2;j++)b.box(joint,3*j+(i*.91)%2.9,low+.002,z,.009,.006,.185)
  }
  for(let i=-5;i<=5;i++)for(let j=-3;j<=3;j++){
    b.box(joint,i,low+.007,j,.122,.006,.016)
    b.box(joint,i,low+.007,j,.016,.006,.122)
  }
  for(const d of [-1,1]){
    b.box(trim,5.87*d,.005,0,.07,.27,7.82)
    b.box(trim,0,.005,3.88*d,11.76,.27,.07)
    b.box(0xb39661,4.6*d,low+.008,0,.026,.004,5.42)
    b.box(0xb39661,0,low+.008,2.72*d,9.22,.004,.026)
  }
  b.flush()
  const interior=new T.Group()
  root.add(interior)
  const back=new Parts(interior)
  back.box(wall,0,1.69,-3.96,11.84,3.64,.118)
  for(let i=-2;i<=2;i++){
    const x=i*2.18
    back.box(trim,x,1.93,-3.868,1.67,2.3,.066)
    back.box(dark?0x1a3246:0xadc5d4,x,1.94,-3.827,1.56,2.18,.04)
    back.box(wall,x,1.94,-3.8,.047,2.2,.04)
    back.box(wall,x,2.33,-3.8,1.57,.048,.04)
    back.box(wall,x,.47,-3.79,1.28,.32,.12)
    for(let j=0;j<10;j++)back.box(joint,x-.55+j*.12,.47,-3.72,.017,.31,.01)
    back.box(wall,x,.8,-3.76,1.82,.06,.29)
    for(const h of [1.29,2.48]){
      back.box(trim,x-.977,h,-3.83,.24,.24,.03)
      back.box(0xf4f8fa,x-.977,h,-3.805,.14,.14,.02)
      back.box(trim,x-.995,h+.02,-3.79,.07,.07,.025)
    }
  }
  for(let j=0;j<2;j++)back.box(trim,0,3.33+j*.15,-3.69,11.86,.04,.04)
  for(let j=-15;j<=15;j++){
    const x=j*.37
    back.link(trim,V(x-.185,3.34,-3.69),V(x+.185,3.47,-3.69),.019)
  }
  back.flush()
  return interior
}
function copter(index){
  const rig=new T.Group()
  const part=new Parts(rig),hue=colours[index],graphite=0x112737
  part.soft(hue,0,-.019,0,.207,.105,.303)
  part.soft(graphite,0,.015,.01,.16,.057,.192)
  part.post(0xc2ccd5,0,.079,0,.017,.09)
  part.ball(0xf6faff,0,.124,0,.036)
  const hubs=[]
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=side*.175,z=end*.165
    part.link(graphite,V(0,-.02,0),V(x,0,z),.035)
    part.post(hue,x,0,z,.06,.069)
    part.post(graphite,x,.041,z,.028,.023)
    part.lampAt(end<0?0x82ffe7:0xff7055,x,-.036,z,.044,.013,.041)
    const hub=new T.Group()
    const wing=new Parts(hub)
    wing.soft(0x223e55,0,0,0,.027,.011,.253)
    wing.post(0xd2e3ef,0,.009,0,.028,.021)
    wing.flush()
    hub.position.set(x,.051,z)
    hub.add(new T.Mesh(new T.CylinderGeometry(.126,.126,.004,28),new T.MeshBasicMaterial({
      color:0x9dbcd2,opacity:.28,transparent:true,depthWrite:false})))
    rig.add(hub)
    hubs.push(hub)
  }
  for(const side of [-1,1]){
    for(const end of [-1,1])part.link(graphite,V(side*.045,-.044,end*.078),V(side*.122,-.157,end*.097),.012)
    part.link(graphite,V(side*.122,-.157,-.132),V(side*.122,-.157,.132),.015)
  }
  part.soft(graphite,0,-.11,-.05,.097,.068,.079)
  part.ball(0x69cbd8,0,-.115,-.09,.048)
  part.flush()
  return {rig,hubs}
}
function cameraRig(root,c,index){
  const lens=projection(c)
  const body=new T.Group(),g=new Parts(body)
  const from=V(c.x,c.h,c.z)
  const forward=point(direction(lens,0,0))
  g.soft(0x14263c,0,0,0,.24,.194,.29)
  g.box(0xa7bfca,0,.084,-.002,.26,.029,.28)
  g.ball(0x0a968c,0,.001,-.149,.119,.119,.082)
  g.lampAt(0xb7fff3,.081,.05,-.161,.017,.017,.018)
  g.flush()
  body.position.copy(from)
  body.quaternion.setFromUnitVectors(V(0,0,-1),forward)
  root.add(body)
  const foot=new Parts(root)
  foot.post(0x273b50,c.x,(c.h+low)/2,c.z,.042,c.h-low)
  foot.post(0x44576b,c.x,low+.013,c.z,.265,.035)
  foot.flush()
  const points=[]
  for(const [u,v]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const ray=point(direction(lens,u,v))
    points.push(from.clone().addScaledVector(ray,2.4/ray.dot(forward)))
  }
  const cone=[]
  for(let i=0;i<4;i++)cone.push(...from.toArray(),...points[i].toArray(),...points[(i+1)%4].toArray())
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(cone,3))
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color:0x26b49b,side:T.DoubleSide,opacity:.105,transparent:true,depthWrite:false}))
  root.add(mesh)
  return {mesh,from,index}
}

export class FlightStage {
  constructor(canvas,data,dark,refresh){
    this.canvas=canvas;this.data=data;this.dark=dark;this.refresh=refresh
    const ctx=canvas.getContext('webgl2',{antialias:true})
    if(!ctx){this.flat=canvas.getContext('2d');return}
    const r=this.renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true})
    r.setPixelRatio(Math.min(devicePixelRatio,1.65))
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
    const root=this.scene=new T.Scene()
    root.background=new T.Color(dark?0x152736:0xdbe6ec)
    const camera=this.camera=new T.PerspectiveCamera(37,1,.035,91)
    const orbit=this.orbit=new OrbitControls(camera,canvas)
    Object.assign(orbit,{enableDamping:true,dampingFactor:.14,minDistance:1.1,maxDistance:34,
      maxPolarAngle:1.53,minPolarAngle:.045,rotateSpeed:.86,zoomSpeed:1.05})
    orbit.addEventListener('change',refresh)
    orbit.addEventListener('start',()=>{this.automatic=false})
    root.add(new T.HemisphereLight(0xeaf4ff,0x868999,dark?1.4:1.75))
    const light=this.sun=new T.DirectionalLight(0xfff8eb,2.1)
    light.position.set(-4,10,4)
    light.castShadow=true;light.shadow.mapSize.set(1024,1024)
    Object.assign(light.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:27})
    light.shadow.normalBias=.004;light.shadow.bias=-.0003;root.add(light)
    this.back=hall(root,dark)
    this.rigs=data.cameras.map((c,j)=>cameraRig(root,c,j))
    this.models=[copter(0),copter(1)]
    this.models[0].rig.scale.setScalar(.74)
    for(const {rig} of this.models)root.add(rig)
    this.lines=new Parts(root,210)
    this.lines.material.dispose()
    this.lines.material=new T.MeshBasicMaterial()
    this.reset()
  }
  reset(){
    if(this.flat)return
    this.automatic=true
    this.orbit.target.set(0,.67,0)
    const s=clamp(1.55/this.camera.aspect,1,2.1)
    this.camera.position.set(1.7*s,8.45*s,12.1*s)
    this.orbit.update()
    this.refresh()
  }
  zoom(factor){
    if(this.flat)return
    this.automatic=false
    const delta=this.camera.position.clone().sub(this.orbit.target)
    delta.setLength(clamp(delta.length()/factor,1.1,34))
    this.camera.position.copy(this.orbit.target).add(delta)
    this.orbit.update();this.refresh()
  }
  focus(p){
    if(!p||this.flat)return
    this.automatic=false
    this.orbit.target.copy(point(p))
    this.camera.position.copy(this.orbit.target).add(V(.9,1.12,1.97))
    this.orbit.update();this.refresh()
  }
  pin(p){
    const q=p.clone().project(this.camera)
    return [(1+q.x)*.5*this.width,(1-q.y)*.5*this.height,q.z<1&&q.z>=-1]
  }
  resize(){
    const w=this.width=this.canvas.clientWidth,h=this.height=this.canvas.clientHeight
    if(!w||!h)return
    if(this.flat){this.canvas.width=w*2;this.canvas.height=h*2;return}
    this.renderer.setSize(w,h,false)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    if(this.automatic)this.reset()
  }
  draw(index,review,state){
    const positions=review.times[index]
    if(!this.width||!this.height)return []
    if(this.flat)return this.plan(positions,state)
    this.orbit.update()
    this.back.visible=this.camera.position.z>-.4
    const b=this.lines
    b.begin()
    const stroke=clamp(this.camera.position.distanceTo(this.orbit.target)*.87/this.height,.01,.066)
    const pins=[]
    for(const {from,index:j,mesh} of this.rigs){
      mesh.visible=state.frustum&&!!(state.mask&(1<<j))
      pins.push(this.pin(from.clone().add(V(0,.22,0))))
    }
    for(let j=0;j<2;j++){
      const row=positions[j],live=state.calibrated?row.corrected:row.raw
      const target=point(row.ref)
      if(state.reference){
        for(const axis of [V(.077,0,0),V(0,.077,0),V(0,0,.077)]){
          b.link(0x0e9274,target.clone().sub(axis),target.clone().add(axis),.022)
        }
      }
      for(const ray of row.rays){
        const a=point(ray.origin),dir=point(ray.dir)
        // A lone bearing has no depth. It extends across the laboratory.
        const depth=row.raw?point(row.raw).sub(a).dot(dir):9
        const end=a.clone().addScaledVector(dir,depth)
        const shade=(this.dark?night:colours)[j]
        if(row.raw)b.link(shade,a,end,stroke)
        else for(let i=0;i<24;i++){
          b.link(shade,a.clone().lerp(end,i/24),a.clone().lerp(end,(i+.62)/24),stroke*1.12)
        }
        if(row.raw){
          b.ball(shade,end.x,end.y,end.z,.04)
          const joint=point(row.raw)
          b.link(0x67778b,end,joint,.009)
        }
      }
      const {rig,hubs}=this.models[j]
      rig.visible=!!live
      if(live){
        rig.position.copy(point(live))
        rig.quaternion.fromArray(this.data.axes[index][j]).normalize()
        for(let i=0;i<hubs.length;i++)hubs[i].rotation.y=(i%3?1:-1)*(index*.89)
        if(state.reference)b.link(0x0f9b80,target,rig.position,.013)
        if(state.calibrated)b.link(0x687d97,point(row.raw),rig.position,.009)
        for(let k=Math.max(index-34,this.data.sync[0]+1);k<=index;k++){
          const a=review.times[k-1][j],d=review.times[k][j]
          const u=state.calibrated?a.corrected:a.raw,v=state.calibrated?d.corrected:d.raw
          if(u&&v)b.link((this.dark?night:colours)[j],point(u),point(v),.018)
        }
      }
      pins.push(live?this.pin(point(live).add(V(0,.23,0))):state.reference?this.pin(target):null)
    }
    b.flush()
    for(const item of b.bins.values())item.castShadow=false
    this.renderer.render(this.scene,this.camera)
    return pins
  }
  plan(positions,state){
    const c=this.flat,w=this.width,h=this.height,s=Math.min(w/12.6,h/8.5)
    const pin=([x,z])=>[w*.5+x*s,h*.5+z*s,true]
    c.setTransform(2,0,0,2,0,0);c.fillStyle=this.dark?'#243444':'#dbe7ef';c.fillRect(0,0,w,h)
    c.fillStyle=this.dark?'#354e5f':'#f1ece2';c.fillRect(w/2-5.9*s,h/2-3.86*s,11.8*s,7.72*s)
    const pins=this.data.cameras.map(q=>pin([q.x,q.z]))
    for(let j=0;j<2;j++){
      const item=positions[j],q=state.calibrated?item.corrected:item.raw
      c.strokeStyle=c.fillStyle=j?'#006ed4':'#d96110'
      for(const r of item.rays){
        const end=q||r.dir.map((d,k)=>r.origin[k]+9*d)
        c.beginPath();c.moveTo(...pin(r.origin));c.lineTo(...pin(end));c.stroke()
      }
      pins.push(q?pin(q):state.reference?pin(item.ref):null)
      if(q){c.beginPath();c.arc(...pin(q).slice(0,2),6,0,7);c.fill()}
      if(state.reference){const [x,y]=pin(item.ref);c.strokeStyle='#068273';c.strokeRect(x-5,y-5,10,10)}
    }
    return pins
  }
  dispose(){
    this.orbit?.dispose()
    if(this.scene)disposeGroup(this.scene)
    this.sun?.shadow?.dispose()
    this.renderer?.dispose()
    this.renderer?.forceContextLoss()
  }
}
