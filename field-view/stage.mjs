import {atriumBackdrop} from './atrium-model.mjs'
import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {V,disposeGroup} from './primitives.mjs'
import {environment} from './environment.mjs'
import {Actors} from './actors.mjs'
import {Overlay,cameraDirection} from './overlay.mjs'
import {clamp,rad,dist,contains} from './sight.mjs'
import {ghost} from './analysis.mjs'
import {onStage} from './watch.mjs'

const point=new T.Vector3()
export class Stage {
  constructor(canvas,viewport,queue,onPick) {
    this.canvas=canvas;this.viewport=viewport;this.queue=queue;this.onPick=onPick
    this.pinData=[]
    const options={antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false}
    const context=canvas.getContext('webgl2',options)
    if(!context){this.flat=canvas.getContext('2d');this.map=true}
    else {
      const r=this.renderer=new T.WebGLRenderer({canvas,...options,context})
      r.autoClear=false;r.setClearColor(0,0)
      r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
      r.shadowMap.autoUpdate=false
      r.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<760?1.6:1.75))
      this.lens=new T.PerspectiveCamera()
    }
    this.events()
    this.resizer=new ResizeObserver(()=>this.measure())
    this.resizer.observe(viewport);this.resizer.observe(canvas.parentElement)
    this.measure()
  }
  events() {
    const el=this.viewport
    let start=null,down=new Set()
    el.addEventListener('pointerdown',e=>{
      down.add(e.pointerId)
      start=down.size===1&&e.button===0?[e.clientX,e.clientY]:null
    })
    el.addEventListener('pointercancel',e=>{down.delete(e.pointerId);start=null})
    el.addEventListener('pointerleave',e=>{if(!el.hasPointerCapture(e.pointerId)){down.delete(e.pointerId);start=null}})
    el.addEventListener('pointerup',e=>{
      down.delete(e.pointerId)
      if(start && Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<6){
        const b=el.getBoundingClientRect()
        this.pick(e.clientX-b.left,e.clientY-b.top)
      }
      start=null
    })
    el.addEventListener('contextmenu',e=>e.preventDefault())
    el.addEventListener('keydown',e=>{
      if(!this.model)return
      const k=e.key
      if(this.placing&&(k==='Enter'||k===' ')){
        e.preventDefault();e.stopPropagation();this.placing(...this.floorPoint(this.rect.w/2,this.rect.h/2));return
      }
      if(k==='+'||k==='=')this.zoom(1.26)
      else if(k==='-')this.zoom(1/1.26)
      else if(k==='Home'||k==='0')this.reset()
      else if(k.startsWith('Arrow')&&this.orbit&&!this.map) {
        const phi=({ArrowUp:-.11,ArrowDown:.11})[k]||0
        const theta=({ArrowLeft:.15,ArrowRight:-.15})[k]||0
        const sphere=new T.Spherical().setFromVector3(this.cam.position.clone().sub(this.orbit.target))
        sphere.theta+=theta;sphere.phi=clamp(sphere.phi+phi,.06,1.48)
        this.cam.position.setFromSpherical(sphere).add(this.orbit.target);this.orbit.update()
      }else return
      e.preventDefault();this.queue()
    })
  }
  clear() {
    this.orbit?.dispose()
    if(this.scene){this.lamp?.shadow?.dispose();disposeGroup(this.scene)}
    this.scene=null
  }
  sceneFor(model,dark) {
    const old=this.model===model && this.orbit ?
      [this.cam.position.clone(),this.orbit.target.clone(),this.map,this.flatZoom] : null
    this.clear()
    if(!old){this.follow=false;this.dragging=false}
    this.model=model;this.dark=dark
    this.floorMin=0
    const s=model.scene
    const d=s.span, [x,z]=s.focus
    if(this.flat){this.map=true;this.flatZoom=1;return}
    this.map=false;this.flatZoom=1
    this.scene=new T.Scene()
    this.scene.background=new T.Color(dark?0x152430:0xdae5e8)
    this.scene.fog=new T.Fog(dark?0x152430:0xdae5e8,d*1.65,d*3.2)
    this.scene.add(new T.HemisphereLight(dark?0xd5eeff:0xf4fbff,dark?0x6984a8:0xc9c4b8,dark?1.29:1.91))
    const lamp=this.lamp=new T.DirectionalLight(dark?0xd9edff:0xfff3d9,dark?1.48:2.06)
    lamp.position.set(x-d*.42,d*1.12,z+d*.32)
    lamp.target.position.set(x,0,z)
    lamp.castShadow=true
    const limit=d*.78
    Object.assign(lamp.shadow.camera,{left:-limit,right:limit,bottom:-limit,top:limit,near:d*.025,far:d*3.7})
    lamp.shadow.mapSize.set(1024,1024)
    lamp.shadow.normalBias=d*.00052;lamp.shadow.bias=-.00028
    this.scene.add(lamp,lamp.target)
    this.city=new T.Group();this.people=new T.Group();this.scene.add(this.city,this.people)
    environment(s,this.city,dark)
    this.backdrop=null
    if(s.lobby){
      this.backdrop=new T.Group()
      atriumBackdrop(this.backdrop,dark)
      this.scene.add(this.backdrop)
    }
    this.section=null
    this.tallest=0
    // The overview can cut tall buildings. Camera feeds always render the
    // original model, whose solids also drive all line-of-sight tests.
    if(s.id==='custom'||s.streetPlan||s.depot){
      this.tallest=Math.max(0,...s.buildings.map(row=>row[0]))
      const cut=clamp(s.span*.055,2.6,13)
      if(this.tallest>cut){
        this.section=new T.Group()
        const buildings=s.buildings.filter(row=>row[3]<cut).map(([h,p,k,y])=>[Math.min(h,cut),p,k,y])
        environment({...s,buildings,section:cut},this.section,dark)
        this.scene.add(this.section)
        this.section.visible=false
      }
    }
    if(!old)this.cut=!!this.section&&!s.depot
    this.actors=new Actors(this.people,s.id)
    this.show=new Overlay(this.scene,model)
    this.cam=new T.PerspectiveCamera(41,1,d*.002,d*8)
    this.plan=new T.OrthographicCamera(-d,d,d,-d,.01,d*8)
    this.plan.position.set(x,d*2.95,z);this.plan.up.set(0,0,-1);this.plan.lookAt(x,0,z)
    this.orbit=new OrbitControls(this.cam,this.viewport)
    Object.assign(this.orbit,{enableDamping:true,dampingFactor:.145,minDistance:s.crossing?1.15:s.streetPlan||s.depot?2.4:d*.155,maxDistance:d*3.35,
      rotateSpeed:.82,minPolarAngle:.046,maxPolarAngle:1.48,screenSpacePanning:false,zoomSpeed:1.04})
    this.orbit.addEventListener('change',()=>this.queue())
    this.orbit.addEventListener('start',()=>{this.dragging=true;this.follow=false})
    this.orbit.addEventListener('end',()=>{this.dragging=false;this.queue()})
    this.setPreset()
    if(old){
      this.cam.position.copy(old[0]);this.orbit.target.copy(old[1]);this.orbit.update()
      this.map=old[2];this.flatZoom=old[3];this.untouched=false
    }
    this.orbit.enabled=!this.map;this.viewport.classList.toggle("plan",this.map)
    this.lastShadow=-100
    this.measure()
  }
  measure() {
    const b=this.canvas.parentElement.getBoundingClientRect()
    if(!b.width||!b.height)return
    const w=Math.round(b.width),h=Math.round(b.height)
    if(w!==this.w || h!==this.h) {
      if(this.renderer)this.renderer.setSize(w,h,false)
      else{this.canvas.width=w;this.canvas.height=h}
      this.w=w;this.h=h
    }
    this.panelRect=(el)=>{
      const b=this.canvas.parentElement.getBoundingClientRect(),m=el.getBoundingClientRect()
      return {x:Math.round(m.left-b.left),y:Math.round(b.bottom-m.bottom),w:Math.round(m.width),h:Math.round(m.height)}
    }
    this.rect=this.panelRect(this.viewport)
    if(this.model&&this.orbit) {
      const {w,h}=this.rect
      if(!w||!h)return
      this.cam.aspect=w/h;this.cam.updateProjectionMatrix()
      this.updatePlan()
      if(this.untouched)this.setPreset()
    }
    this.queue()
  }
  surveyPoint(probe){
    this.probe=probe
    if(this.plan&&this.model)this.updatePlan()
  }
  flatScale(){
    const {w,h}=this.rect
    const s=this.model.scene
    if(!this.probe&&!this.placing&&!s.whole&&s.id!=='custom')return Math.min(w,h*1.3)*this.flatZoom/s.span
    const [x,z]=s.focus
    const [l,t,r,b]=s.bounds
    return Math.min(w*.39/Math.max(x-l,r-x),h*.34/Math.max(z-t,b-z))*this.flatZoom
  }
  updatePlan() {
    const {w,h}=this.rect
    const aspect=w/h
    const span=this.model.scene.span
    const scene=this.model.scene
    const [l,t,r,b]=scene.bounds
    const extent=(this.placing||this.probe||scene.whole||scene.id==='custom'?
      Math.max(Math.max(scene.focus[1]-t,b-scene.focus[1])*1.36,
        Math.max(scene.focus[0]-l,r-scene.focus[0])*1.22/aspect):Math.max(span*.49,span*.54/aspect))/this.flatZoom
    Object.assign(this.plan,{left:-extent*aspect,right:extent*aspect,top:extent,bottom:-extent})
    this.plan.updateProjectionMatrix()
  }
  setPreset() {
    if(!this.cam)return
    const s=this.model.scene
    const [x,z]=s.focus
    const aimY=s.id==='chicago'?9.5:s.id==='corner'?.79:s.id==='campus'?.86:s.id==='frick'?2.5:1.7
    let [az,el]=s.view
    const full=this.section&&!this.cut
    if(this.section&&!s.depot)el=full?48:58
    const point=V(x,full&&!s.depot?this.tallest*.38:aimY,z)
    const radius=(this.section&&!s.depot?(full?Math.hypot(s.span,this.tallest)*1.73:s.span*1.5):
      s.span*(s.id==='corner'?1.14:1.08))*clamp(1.16/this.cam.aspect,1,1.63)
    this.orbit.maxDistance=Math.max(s.span*3.35,radius*1.23)
    this.cam.far=Math.max(radius*4,s.span*8)
    this.cam.updateProjectionMatrix()
    const v=V(Math.sin(rad*az)*Math.cos(rad*el),Math.sin(rad*el),Math.cos(rad*az)*Math.cos(rad*el))
    this.orbit.target.copy(point)
    this.cam.position.copy(point).addScaledVector(v,radius)
    this.cam.lookAt(point);this.orbit.update();this.orbit.saveState()
    this.untouched=true
  }
  reset() {
    this.follow=false;this.flatZoom=1
    if(!this.flat){
      this.orbit.reset();this.setPreset();this.updatePlan()
    }
    this.queue()
  }
  mode(top){
    if(this.plan)this.updatePlan()
    this.map=top||!!this.flat
    if(this.map)this.follow=false
    if(this.orbit)this.orbit.enabled=!this.map
    this.viewport.classList.toggle('plan',this.map)
    this.queue()
  }
  zoom(s) {
    this.untouched=false
    if(this.map){
      this.flatZoom=clamp(this.flatZoom*s,.58,3.3)
      if(this.plan)this.updatePlan()
    }else {
      const rel=this.cam.position.clone().sub(this.orbit.target)
      rel.setLength(clamp(rel.length()/s,this.orbit.minDistance,this.orbit.maxDistance))
      this.cam.position.copy(this.orbit.target).add(rel);this.orbit.update()
    }
    this.queue()
  }
  focus(p) {
    if(!p || this.flat)return
    this.mode(false)
    this.untouched=false;this.follow=true
    const d=this.model.scene.streetPlan?V(.75,.7,1).normalize():this.cam.position.clone().sub(this.orbit.target).normalize()
    this.orbit.target.set(p.x,p.h,p.z)
    this.cam.position.copy(this.orbit.target).addScaledVector(d,Math.max(p.size[2]*3.6,this.model.scene.streetPlan||this.model.scene.depot?Math.max(p.size[1]*2.25,8):this.model.scene.span*.36))
    this.orbit.update();this.queue()
  }
  station(){
    if(this.flat)return
    this.mode(false)
    this.untouched=false;this.follow=false
    this.orbit.target.set(-22.55,1.9,-4.04)
    const offset=V(-20.1,9.84,19.7).multiplyScalar(clamp(1.14/this.cam.aspect,1,1.42))
    this.cam.position.copy(this.orbit.target).add(offset)
    this.orbit.update()
    this.queue()
  }
  sidewalk(){
    if(this.flat)return
    this.mode(false)
    this.untouched=false
    this.follow=false
    this.orbit.target.set(28.78,1.19,-65.12)
    const offset=V(-12.8,10.9,-6.9).multiplyScalar(clamp(1.28/this.cam.aspect,1,1.52))
    this.cam.position.copy(this.orbit.target).add(offset)
    this.orbit.update()
    this.queue()
  }
  inspect(p,c){
    if(!p||this.flat)return
    this.mode(false)
    this.follow=true;this.untouched=false
    this.orbit.target.set(p.x,p.h,p.z)
    const dir=V(c.x-p.x,0,c.z-p.z).normalize()
    const distance=Math.max(3.72,3.24/this.cam.aspect)
    this.cam.position.copy(this.orbit.target).addScaledVector(dir,distance)
    this.cam.position.y+=.76
    this.orbit.update()
    this.queue()
  }
  floorPoint(x,y) {
    const {w,h}=this.rect
    if(this.flat){
      const s=this.model.scene,k=this.flatScale()
      return [s.focus[0]+(x-w/2)/k,s.focus[1]+(y-h/2)/k]
    }
    const pt=V(2*x/w-1,1-2*y/h,0).unproject(this.plan)
    return [pt.x,pt.z]
  }
  pick(x,y) {
    if(this.placing&&this.map){
      this.placing(...this.floorPoint(x,y))
      return
    }
    let best=null,delta=25
    for(const p of this.pinData){
      const r=Math.hypot(p.x-x,p.y-y)
      if(r<delta){delta=r;best=p}
    }
    if(best)this.onPick(best.id)
  }
  pin(x,z,h,view) {
    const {w,h:height}=this.rect
    point.set(x,h,z).project(view)
    return {x:(point.x+1)*w*.5,y:(1-point.y)*height*.5,z:point.z,inside:Math.abs(point.x)<=1&&Math.abs(point.y)<=1&&Math.abs(point.z)<=1}
  }
  monitor(cam,rect) {
    const r=this.renderer
    const d=cameraDirection(cam)
    const camera=this.lens
    camera.position.set(cam.x,cam.h,cam.z)
    camera.up.copy(d.up);camera.lookAt(camera.position.clone().add(d.fwd))
    const aspect=cam.aspect||16/9
    // Fit the recorded frustum without extending it beyond the lens.
    const w=Math.min(rect.w,rect.h*aspect),h=w/aspect
    const x=rect.x+(rect.w-w)/2,y=rect.y+(rect.h-h)/2
    camera.aspect=aspect
    camera.fov=2*Math.atan(cam.tx/aspect)/rad
    camera.near=Math.max(.05,cam.owner?.34:.068);camera.far=cam.range
    camera.updateProjectionMatrix()
    r.setViewport(x,y,w,h)
    r.setScissor(rect.x,rect.y,rect.w,rect.h)
    this.filmMap=[w/rect.w,h/rect.h]
    r.clear(true,true,false);r.render(this.scene,camera)
    return camera
  }
  update() {
    if(!this.orbit || this.map)return false
    if(this.dragging)this.untouched=false
    return this.orbit.update()
  }
  draw(world,state,counts,trace,panels) {
    const {selected,reference,dual}=state
    const display=p=>reference||onStage(p,dual)
    this.pinData=[]
    if(this.flat)return this.fallback(world,state,counts,display)
    const r=this.renderer,{x,y,w,h}=this.rect
    const showMain=w>=2&&h>=2
    const cam=this.map?this.plan:this.cam
    const p=world.byId.get(selected)
    if(this.follow&&p&&display(p)&&!this.map) {
      const delta=V(p.x,p.h,p.z).sub(this.orbit.target)
      this.cam.position.add(delta);this.orbit.target.add(delta)
    }
    this.actors.update(world,selected,display,this.model.targets,world.t,1,!reference)
    state.detailScale=(state.inspect||this.model.scene.depot||this.model.scene.crossing||this.model.scene.streetPlan)&&!this.map?Math.min(this.orbit.getDistance()*.62,this.model.scene.span):undefined
    this.show.draw(world,state,counts,trace,display)
    if(this.backdrop)this.backdrop.visible=false
    this.show.ui.visible=true;this.show.hardware.visible=true
    if(this.section){
      this.city.visible=!this.cut
      this.section.visible=this.cut
    }
    const d=this.model.scene.span
    const near=this.section&&!this.map?Math.max(d*2,this.orbit.getDistance()+d*.77):d*(this.map?3.5:1.65)
    this.scene.fog.near=near
    this.scene.fog.far=near+d*(this.map?2.5:1.55)
    r.setScissorTest(false);r.clear(true,true,false);r.setScissorTest(true)
    if(showMain){r.setViewport(x,y,w,h);r.setScissor(x,y,w,h)}
    if(this.lastShadow<0 || Math.abs(this.lastShadow-world.t)>.19) {
      r.shadowMap.needsUpdate=true;this.lastShadow=world.t
    }
    if(showMain)r.render(this.scene,cam)
    const out={cameras:[],sources:[],objects:[],probes:[]}
    if(state.memory)out.last=this.pin(state.memory.x,state.memory.z,state.memory.h,cam)
    if(state.probe)out.probe=this.pin(state.probe.x,state.probe.z,state.probe.floor+1.05,cam)
    for(const q of world.all){
      if(!display(q))continue
      const anchor=this.pin(q.x,q.z,q.h,cam)
      if(anchor.inside) {
        this.pinData.push({...anchor,id:q.id})
        out.objects.push({...anchor,id:q.id})
      }
      if(selected===q.id)out.focus=this.pin(q.x,q.z,q.floor+q.size[2],cam)
    }
    const tr=this.model.targets.get(selected)
    if(!p&&reference&&tr?.linkWindow){
      const q=ghost(tr,world.t)
      if(q)out.estimate=this.pin(q.x,q.z,q.h,cam)
    }
    this.show.ui.visible=false;this.show.hardware.visible=false;this.show.lidar.visible=false
    if(this.section){
      this.city.visible=true
      this.section.visible=false
    }
    this.scene.fog.near=this.model.scene.span*2.2
    this.scene.fog.far=this.model.scene.span*5.4
    for(let j=0;j<2;j++){
      const c=world.cameras[j]
      if(!c)continue
      out.cameras[j]=this.pin(c.x,c.z,c.h,cam)
      const el=panels[j]
      if(!el)continue
      const rect=this.panelRect(el)
      if(rect.w<2||rect.h<2)continue
      if(this.backdrop)this.backdrop.visible=!!c.owner&&c.h<3.2
      const virtual=this.monitor(c,rect)
      if(state.probe){
        const q=state.probe
        const clear=(j?Math.floor(q.mask/3):q.mask%3)===1
        if(clear){
          point.set(q.x,q.floor+1.05,q.z).project(virtual)
          out.probes[j]=[(point.x*this.filmMap[0]+1)*.5,(1-point.y*this.filmMap[1])*.5,point.z]
        }
      }
      if(p&&display(p)) {
        point.set(p.x,p.h,p.z).project(virtual)
        out.sources[j]=[(point.x*this.filmMap[0]+1)*.5,(1-point.y*this.filmMap[1])*.5,point.z]
      }
    }
    r.setScissorTest(false)
    return out
  }
  fallback(world,state,counts,display) {
    const ctx=this.flat,s=this.model.scene,{x,y,w,h}=this.rect
    const top=this.h-y-h
    ctx.clearRect(0,0,this.w,this.h);ctx.save();ctx.translate(x,top)
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
    ctx.fillStyle=this.dark?'#172634':'#dae5e7';ctx.fillRect(0,0,w,h)
    const [cx,cz]=s.focus
    const k=this.flatScale()
    const pt=(x,z)=>[(x-cx)*k+w/2,(z-cz)*k+h/2]
    const route=(path,fill,stroke,width=1)=>{
      ctx.beginPath()
      path.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...pt(...p)))
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    }
    for(const [d,p] of s.roads||[])route(p,null,'#abbac4',d*k)
    for(const d of s.decks||[])route(d.points,null,'#97aab4',d.w*k)
    for(const [v,p,kind,low] of s.buildings)if(!low)route(p,'#647989','#4a6875')
    if(state.heat)this.model.grid.samples.forEach((p,i)=>{
      const key=counts.labels[i]
      ctx.fillStyle=key%3===1?'#12a98b93':state.dual&&Math.floor(key/3)===1?'#477bff87':key%3===2||state.dual&&Math.floor(key/3)===2?'#e2923496':'#2231461a'
      ctx.fillRect(...pt(p.x,p.z),this.model.grid.stepX*k+1,this.model.grid.stepZ*k+1)
    })
    const out={cameras:[],sources:[],objects:[]}
    const pin=(p)=>{const [x,y]=pt(p.x,p.z);return {x,y,inside:x>=0&&x<=w&&y>=0&&y<=h}}
    if(state.memory)out.last=pin(state.memory)
    if(state.probe)out.probe=pin(state.probe)
    world.cameras.forEach((c,i)=>{if(c)out.cameras[i]=pin(c)})
    for(const p of world.all)if(display(p)) {
      const mark=pin(p);this.pinData.push({...mark,id:p.id})
      if(mark.inside)out.objects.push({...mark,id:p.id})
      const sel=p.id===state.selected
      if(sel)out.focus=mark
      ctx.beginPath();ctx.arc(mark.x,mark.y,sel?7:4,0,2*Math.PI);ctx.fillStyle=sel?'#ff7329':'#172d40';ctx.fill()
    }
    ctx.restore()
    return out
  }
}
