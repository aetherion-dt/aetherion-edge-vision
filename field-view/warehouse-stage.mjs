import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {V,disposeGroup} from './primitives.mjs'
import {clamp,BLOCK,CLEAR} from './sight.mjs'
import {architecture,entities,visualCamera,hall} from './warehouse-room.mjs'
import {floorLayer,links} from './warehouse-overlay.mjs'
import {eyePass} from './warehouse-eye.mjs'
import {slices} from './warehouse.mjs'

function planFallback(canvas,model,dark,pins) {
  const c=canvas.getContext('2d'),{data}=model
  const [x,z,r,b]=data.bounds
  let frame,settings,k=1
  function draw(){
    if(!frame)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    canvas.width=w*2;canvas.height=h*2
    c.scale(2,2)
    const unit=Math.min(w/(r-x),h/(b-z))*.96*k
    const X=n=>w*.5+(n-(x+r)*.5)*unit,Y=n=>h*.5+(n-(z+b)*.5)*unit
    c.fillStyle=dark?'#273d48':'#d5e1e6';c.fillRect(X(x),Y(z),(r-x)*unit,(b-z)*unit)
    const cam=settings.id==='air'?frame.air:model.cameras[settings.id]
    if(cam&&settings.heat){
      const grid=slices(cam,model.solids,data.bounds,chestHeight,.18)
      const dx=(r-x)/grid.w,dz=(b-z)/grid.d
      for(let i=0;i<grid.raster.length;i++){
        c.fillStyle=grid.raster[i]===CLEAR?'#37af9f62':grid.raster[i]===BLOCK?'#f875427f':'#274b721b'
        c.fillRect(X(x+i%grid.w*dx),Y(z+Math.floor(i/grid.w)*dz),dx*unit+.6,dz*unit+.6)
      }
    }
    for(const [,u,v,w,d]of data.blocks){
      c.fillStyle=dark?'#a8bfcb':'#688098'
      c.fillRect(X(u-w*.5),Y(v-d*.5),Math.max(2,w*unit),Math.max(2,d*unit))
    }
    const a=[]
    if(cam&&frame.p) {
      const q=frame.seen[settings.id].torso
      const end=q.end||frame.p
      c.strokeStyle=q.end?'#e26021':'#198975'
      c.lineWidth=2;c.beginPath();c.moveTo(X(cam.x),Y(cam.z));c.lineTo(X(end.x),Y(end.z));c.stroke()
    }
    for(const [key,p] of [['P',frame.p],['D',frame.d]])if(p){
      const px=X(p.x),py=Y(p.z)
      c.fillStyle=key==='P'?'#06786a':'#225ac5';c.beginPath();c.arc(px,py,6,0,Math.PI*2);c.fill()
      a.push([key,px,py])
    }
    pins(a)
  }
  const observer=new ResizeObserver(draw)
  observer.observe(canvas)
  const chestHeight=1.06
  canvas.dataset.render='plan'
  return {flat:true,paint(row,options){frame=row;settings=options;draw()},reset(){k=1;draw()},
    zoom(f){k=clamp(k*f,.75,2.6);draw()},dispose(){observer.disconnect()}}
}
const v=({x,h,z})=>V(x,h,z)
export function warehouseStage(canvas,model,dark,pins) {
  const ctx=canvas.getContext('webgl2',{antialias:true,alpha:true})
  if(!ctx)return planFallback(canvas,model,dark,pins)
  const renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8))
  renderer.setClearColor(dark?0x172d39:0xe7eff2,1)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const world=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.051,110)
  const orbit=new OrbitControls(cam,canvas)
  orbit.minDistance=2.2;orbit.maxDistance=46
  orbit.minPolarAngle=.002;orbit.maxPolarAngle=1.522
  orbit.enableDamping=false;orbit.screenSpacePanning=false
  const key=new T.DirectionalLight(0xfff2d9,dark?1.49:2.16)
  key.position.set(-7,13,4)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:38})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.011;key.shadow.bias=-.00014
  key.shadow.mapSize.set(1536,1536)
  const rim=new T.DirectionalLight(0xd3e6ff,dark?1.14:.71)
  rim.position.set(7,6,-8)
  const visuals=new T.Group(),moving=new T.Group(),display=new T.Group()
  const rig=new T.Group(),shell=new T.Group()
  world.add(new T.HemisphereLight(0xf0faff,0xcfdde6,dark?1.21:1.67),key,rim,visuals,moving,display,rig,shell)
  hall(shell,dark)
  shell.traverse(x=>{x.castShadow=false})
  const eye=eyePass(renderer,dark)
  architecture(visuals,model,dark)
  for(const id of ['4','5'])visualCamera(rig,model.cameras[id])
  const actors=entities(moving)
  const mask=floorLayer(display,model,dark),drawLinks=links(display,model)
  let width=0,height=0,dead=false,job=0,dirty=true,current,state,zoom=1,kind='site',view
  function request(){
    if(!dead&&!job)job=requestAnimationFrame(paint)
  }
  const observer=new ResizeObserver(()=>{dirty=true;request()})
  observer.observe(canvas);orbit.addEventListener('change',request)
  const original=new T.Color(dark?0x1b3441:0xc4d9e3)
  function fit(viewType,subject=false){
    const center=current?.p
    const top=viewType==='plan'
    const aspect=(canvas.clientWidth||480)/(canvas.clientHeight||270)
    const ratio=Math.max(1,1.72/aspect)
    // Keep the same scene scale while orbiting. Dolly only for an explicit
    // zoom or reset, independently of azimuth.
    if(subject&&center){
      orbit.target.set(center.x,.91,center.z)
      cam.position.set(center.x+3.48,6.53,center.z+5.83)
    }else{
      orbit.target.set(0,.43,0)
      cam.position.copy(top?V(.003,18.57,.042):V(4.37,13.65,14.37))
    }
    if(ratio>1)cam.position.sub(orbit.target).multiplyScalar(ratio).add(orbit.target)
    orbit.update()
    request()
  }
  function paint(){
    job=0
    if(dead||!current)return
    if(dirty){
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      if(w!==width||h!==height){
        width=w;height=h
        cam.aspect=w/h;cam.updateProjectionMatrix()
        renderer.setSize(w,h,false)
      }
      dirty=false
    }
    const local=kind==='eye'&&view
    canvas.dataset.render=local?'lens':'3d'
    display.visible=rig.visible=!local
    shell.visible=!!local
    if(local){
      world.background=original
      eye.draw(world,view,width/height,zoom,current.seen[state.id].torso.uv)
      pins([])
    }else{
      world.background=null
      cam.updateMatrixWorld()
      const projected=[]
      for(const [key,p,h]of [['P',current.p,.185],['D',current.d,.178],['C',state.id==='air'?null:view,.37]]) {
        if(!p)continue
        const a=v(p);a.y+=h;a.project(cam)
        if(Math.abs(a.x)>.968||Math.abs(a.y)>.981||Math.abs(a.z)>1)continue
        projected.push([key,width*(1+a.x)/2,height*(1-a.y)/2])
      }
      renderer.render(world,cam);pins(projected)
    }
    canvas.dataset.frame=String(current.i)
  }
  function reset(close=false){
    zoom=close?1.89:1
    fit(kind,close)
  }
  function move(scale){
    if(kind==='eye'&&view)zoom=clamp(zoom*scale,1,3)
    else{
      const delta=cam.position.clone().sub(orbit.target)
      const size=clamp(delta.length()/scale,orbit.minDistance,orbit.maxDistance)
      cam.position.copy(orbit.target).add(delta.setLength(size));orbit.update()
    }
    request()
  }
  function update(row,options) {
    const first=!current
    current=row;state=options
    const next=options.mode
    const changed=kind!==next
    kind=next
    view=state.id==='air'?row.air:model.cameras[state.id]
    orbit.enabled=kind==='site'
    canvas.style.touchAction=orbit.enabled?'none':'pan-y'
    if(first||changed)reset(false)
    actors(row,kind==='eye'&&view?state.id:'site')
    mask(view,state.id,state.heat&&kind!=='eye')
    drawLinks(row,view,state.id,kind!=='eye')
    request()
  }
  // Render both side cameras from the logged position closest to each
  // exposure. The main playback frame and user's orbit remain unchanged.
  function still(target,id,entry){
    const [x,z,h,dx,dz,dh]=entry.track
    const row={...model.rows[entry.k],p:{x,z,h},d:{x:dx,z:dz,h:dh}}
    const w=target.width,hpx=target.height
    const size=renderer.getSize(new T.Vector2()),dpr=renderer.getPixelRatio()
    try{
      actors(row,id)
      display.visible=rig.visible=false
      shell.visible=true
      world.background=original
      renderer.setDrawingBufferSize(w,hpx,1)
      eye.draw(world,model.cameras[id],w/hpx,1,null)
      target.getContext('2d').drawImage(canvas,0,0)
    }finally{
      renderer.setDrawingBufferSize(size.x,size.y,dpr)
      actors(current,kind==='eye'&&view?state.id:'site')
      if(job)cancelAnimationFrame(job)
      paint()
    }
  }
  return {paint:update,reset,still,zoom:move,flat:false,dispose(){
    dead=true
    cancelAnimationFrame(job)
    orbit.removeEventListener('change',request)
    observer.disconnect();orbit.dispose();key.shadow.dispose()
    eye.dispose();disposeGroup(world);renderer.dispose();renderer.forceContextLoss()
  }}
}
