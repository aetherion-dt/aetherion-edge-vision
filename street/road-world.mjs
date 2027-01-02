import * as T from 'three'
import {cameraMotion,orbitPose} from './road-orbit.mjs'
import {exposureWindow} from './road-window.mjs'
import {artRenderer} from './road-art.mjs'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {V,disposeGroup} from './primitives.mjs'
import {traffic} from './road-actors.mjs'
import {roadSection,three,terrain} from './road-section.mjs'
import {reconstructed,laserSample,sliceLayer} from './road-cloud.mjs'
import {direction,world,base,location,hasReturn} from './road-motion.mjs'
import {contacts,wireScan} from './road-shadow.mjs'
import {flatStreet} from './road-plan.mjs'

function lineNode(scene,color,width=1,opacity=1,n=512){
  const g=new T.BufferGeometry()
  const p=new T.BufferAttribute(new Float32Array(6*n),3)
  p.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',p)
  const m=new T.LineBasicMaterial({color,linewidth:width,transparent:true,opacity,depthWrite:false})
  const obj=new T.LineSegments(g,m);obj.frustumCulled=false;obj.renderOrder=5;scene.add(obj)
  return (points=[],tint=color)=>{
    let k=0
    for(const v of points)p.setXYZ(k++,v.x,v.y,v.z)
    p.needsUpdate=true;g.setDrawRange(0,k)
    m.color.setHex(tint)
  }
}
function traces(scene,model,dark){
  const group=new T.Group();scene.add(group)
  const caution=0xf49348,highlight=dark?0x64ffec:0x007c79
  const previous=lineNode(group,highlight,1,.92),ray=lineNode(group,highlight,1,.65)
  const pulse=new T.Mesh(new T.RingGeometry(.86,1,80),new T.MeshBasicMaterial({
    color:highlight,transparent:true,opacity:.83,side:T.DoubleSide,depthWrite:false}))
  pulse.rotation.x=-Math.PI*.5;pulse.renderOrder=6;group.add(pulse)
  const arrow=new T.Mesh(new T.ConeGeometry(.142,.315,3),
    new T.MeshBasicMaterial({color:highlight,transparent:true,opacity:.93,depthWrite:false}))
  group.add(arrow)
  const sweep=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x3ce3d2,opacity:.113,
    depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true}))
  const attr=new T.BufferAttribute(new Float32Array(9),3)
  sweep.geometry.setAttribute('position',attr);sweep.frustumCulled=false;sweep.renderOrder=4;group.add(sweep)
  const check=new T.Group();group.add(check)
  const hot=0xff8c1a
  const dot=new T.Mesh(new T.SphereGeometry(.11,20,14),new T.MeshBasicMaterial({color:hot}))
  const rim=new T.Mesh(new T.SphereGeometry(.145,20,14),new T.MeshBasicMaterial({color:0x412007,side:T.BackSide}))
  const rayLine=new T.Mesh(new T.CylinderGeometry(.023,.023,1,9),
    new T.MeshBasicMaterial({color:hot,transparent:true,opacity:.94,depthWrite:false}))
  check.add(dot,rim,rayLine)
  const floor=v=>V(-v[1],terrain(v[0],v[1])+.062,-v[0])
  return (f,opts)=>{
    group.visible=!opts.match&&!opts.ride
    if(!group.visible)return
    const t=f.target,rig=f.rig,c=model.rigs[opts.cam]
    const present=opts.observation?!!opts.observation.link:hasReturn(f.row.g.get(t.id),opts.cam)
    const contact=opts.observation?.value
    check.visible=contact?.state==='ok'
    if(check.visible){
      const start=three(world(rig,c.o)),end=three(world(rig,contact.local))
      dot.position.copy(end);rim.position.copy(end)
      const size=Math.max(1,Math.min(2.4,start.distanceTo(end)/15))
      dot.scale.setScalar(size);rim.scale.setScalar(size)
      rayLine.position.copy(start).lerp(end,.5)
      rayLine.scale.set(size,start.distanceTo(end),size)
      rayLine.quaternion.setFromUnitVectors(V(0,1,0),end.clone().sub(start).normalize())
    }
    const tint=present?highlight:caution
    const p=floor(t.center)
    pulse.position.copy(p);pulse.material.color.setHex(tint)
    const radius=Math.max(.62,Math.min(2.66,t.dimensions[0]*.58))
    pulse.scale.set(Math.min(radius,Math.max(.88,t.dimensions[1]*.76)),radius,1)
    pulse.rotation.set(-Math.PI*.5,t.yaw,0,'YXZ')
    arrow.position.copy(p);arrow.position.y=terrain(...t.center)+Math.max(2.165,t.high-t.low+.56)
    arrow.rotation.z=Math.PI;arrow.material.color.setHex(tint)
    const path=model.paths.get(t.id)
    let pos=p
    const pts=[]
    for(let i=Math.floor(f.tick/5);i>=0;i--){
      if(!path[i])break
      const next=floor(path[i].center)
      pts.push(pos,next)
      pos=next
    }
    previous(pts,tint)
    const eye=world(rig,c.o)
    const apex=floor(eye)
    const corner=side=>{
      const dir=direction(c,side,.5)
      const length=11/Math.hypot(dir[0],dir[1])
      return floor(world(rig,c.o.map((v,i)=>v+length*dir[i])))
    }
    const a=corner(0),b=corner(1)
    sweep.visible=!opts.heat
    if(sweep.visible){
      for(const [i,x]of [apex,a,b].entries())attr.setXYZ(i,x.x,x.y,x.z)
      attr.needsUpdate=true
    }
    ray(opts.heat?[]:[apex,a,apex,b],dark?0x7ee1d8:0x09848e)
  }
}

function calibrated(cam,f,rig,aspect,cover=false,pivot){
  const pos=three(world(f.rig,rig.o))
  const axis=index=>{
    const v=rig.orient.map(q=>q[index])
    return three(world(f.rig,rig.o.map((a,i)=>a+v[i]))).sub(pos)
  }
  const u=axis(0),v=axis(1),d=axis(2)
  cam.position.copy(pos)
  cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u,v.negate(),d.negate()))
  const n=cam.near,h=rig.h,w=rig.w
  const rect=exposureWindow(w,h,aspect,cover,pivot)
  const x=rig.cx-rect.x,y=rig.cy-rect.y
  cam.projectionMatrix.makePerspective(-n*x/rig.fx,n*(rect.width-x)/rig.fx,
    n*y/rig.fy,-n*(rect.height-y)/rig.fy,n,cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld(true)
}
export function driveWorld(canvas,model,dark,{move,controlsChanged,fail,motion}={}){
  const cfg={alpha:false,antialias:true,powerPreference:'high-performance'}
  const gl=canvas.getContext('webgl2',cfg)
  if(!gl)return flatStreet(canvas,model,dark,{move})
  const renderer=new T.WebGLRenderer({...cfg,canvas,context:gl})
  const ratio=Math.min(1.9,Math.max(1,window.devicePixelRatio||1))
  renderer.setPixelRatio(ratio)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.054,245)
  const controls=new OrbitControls(cam,canvas)
  controls.enableDamping=false
  controls.minDistance=1.82;controls.maxDistance=151
  controls.minPolarAngle=.004;controls.maxPolarAngle=1.518
  controls.target.set(0,.74,0)
  controls.screenSpacePanning=false
  const sun=new T.DirectionalLight(0xfff5eb,dark?1.82:2.24)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.normalBias=.018;sun.shadow.bias=-.00014
  Object.assign(sun.shadow.camera,{left:-19,right:19,bottom:-19,top:19,near:.25,far:66})
  sun.shadow.camera.updateProjectionMatrix()
  const hemi=new T.HemisphereLight(0xf1f9ff,0xbad1e0,dark?1.25:1.78)
  const rim=new T.DirectionalLight(0xcae6ff,.62);rim.position.set(6,3,-9)
  scene.add(sun,sun.target,hemi,rim)
  const plan=new T.Group(),color=new T.Group(),sample=new T.Group(),mask=new T.Group(),mobile=new T.Group()
  scene.add(plan,color,sample,mask,mobile)
  const baseMap=roadSection(plan,dark)
  const pose=traffic(mobile,model,dark),trails=traces(scene,model,dark)
  const visibility=sliceLayer(mask,model.source)
  const lidar=laserSample(sample,model,dark)
  const shadow=contacts(scene),sweep=wireScan(sample)
  let inks=null
  let autoOffset=1,adjusted=false
  let displaying=false,dead=false,frame,state,anchor,control=false,loaded=false,drawJob
  function ask(){
    if(!dead&&!drawJob)drawJob=requestAnimationFrame(()=>{drawJob=0;draw()})
  }
  let path=null
  function rideLens(bias){
    const r=state.cinema?(state.radius??10.36):10.15
    const h=(state.cinema?(state.high??2.38):5.28)+1.16*bias
    return {r,h}
  }
  function changeAspect(bias){
    const from=rideLens(path.bias),to=rideLens(bias)
    const span=({r,h},b)=>Math.hypot(r,h)*(1+.65*b)
    // Keep the azimuth and any manual zoom across a change in orientation.
    path.radius*=span(to,bias)/span(from,path.bias)
    path.polar=Math.min(1.56,path.polar+Math.atan2(to.h,to.r)-Math.atan2(from.h,from.r))
    path.crest=.662+.384*bias
    path.bias=bias
    const {p}=subject(frame)
    controls.target.add(p.clone().sub(anchor))
    anchor=p
  }
  function stepCamera(mode,seconds){
    if(!mode){path=null;return}
    if(!frame||dead||state.match||displaying)return
    const centre=controls.target
    if(!path){
      const v=cam.position.clone().sub(centre)
      const radius=v.length()
      path={mode,azimuth:Math.atan2(v.x,v.z),polar:Math.atan2(v.y,Math.hypot(v.x,v.z)),
        crest:.662+.384*portraitBias(),radius,bias:portraitBias()}
    }
    if(path.bias!==portraitBias())changeAspect(portraitBias())
    const {x,y,z,step}=orbitPose(path,seconds)
    adjusted=true
    control=false
    cam.position.set(x,y,z).add(centre)
    controls.update()
    control=true
    canvas.dataset.yaw=(step*180/Math.PI).toFixed(3)
  }
  const spin=cameraMotion(canvas,{steer:stepCamera,describe:motion,draw})
  const roadBehind=model.source.surfaces.some(s=>s.id==='avenue')?38:13
  const mesh=reconstructed(color,model.source,dark,ask)
  mesh.ready.then(()=>{if(!dead){loaded=true;canvas.dataset.surface='ready';ask()}})
    .catch(()=>{if(!dead){canvas.dataset.surface='failed';fail?.()}})
  function pin(p){
    const a=p.clone().project(cam)
    return {x:(a.x+1)*.5,y:(1-a.y)*.5,inside:Math.abs(a.x)<1&&Math.abs(a.y)<1&&Math.abs(a.z)<1}
  }
  function draw(){
    if(displaying||dead||!frame||!canvas.isConnected)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    displaying=true
    try{
      if(canvas.width!==Math.floor(ratio*w)||canvas.height!==Math.floor(ratio*h)){
        renderer.setSize(w,h,false)
      }
      const {match,skin,cam:j}=state
      const receiver=model.rigs[j]
      const stylize=state.art
      const darkScan=skin==='points'
      const background=darkScan?0x0d2132:dark?0x152b38:skin==='model'?0xe5edf4:0xdae4e8
      if(!scene.background)scene.background=new T.Color()
      scene.background.setHex(background)
      if(!scene.fog)scene.fog=new T.Fog(background,12,46)
      scene.fog.color.copy(scene.background)
      const ride=state.ride&&state.focus==='ride'
      const reach=match?0:ride?cam.position.distanceTo(three(location(frame.rig))):Math.max(cam.position.distanceTo(three(frame.target.at)),
        state.focus==='actor'?0:cam.position.distanceTo(three(location(frame.rig))))
      scene.fog.near=Math.max(darkScan?36:skin==='model'?14:25,reach-3)
      scene.fog.far=scene.fog.near+(darkScan?45:skin==='model'?30:37)
      scene.environmentIntensity=.65
      if(match)calibrated(cam,frame,receiver,w/h,!!stylize,state.pivot)
      else{
        cam.aspect=w/h
        cam.fov=state.cinema&&ride?(state.fov||48):state.ride&&state.focus==='ride'?(w<h?56:47):42
        cam.updateProjectionMatrix()
        controls.update()
        cam.updateMatrixWorld(true)
      }
      // Blend out the edges of the measured road strip in the follow view.
      if(ride&&!darkScan&&!match){
        const dz=cam.getWorldDirection(V()).z
        const limit=((dz>0?roadBehind:-87)-cam.position.z)/dz
        if(Math.abs(dz)>.28&&limit>reach){
          scene.fog.far=Math.max(reach+6,Math.min(scene.fog.far,limit))
          scene.fog.near=Math.max(reach+1,Math.min(scene.fog.near,scene.fog.far*.60))
        }
      }
      if(color.visible){
        const cutaway=!match&&state.orbit==='circle'
        const focus=cutaway?three(world(frame.rig,[1.21,0,.9])):match||state.ride?null:three(frame.target.at)
        mesh.arrange(cam,canvas.height,focus,state.survey,scene.fog,!!stylize,cutaway)
      }
      // A cutaway on the viewer side keeps buildings from eclipsing the street.
      baseMap.fronts.visible=cam.position.x<9.35&&cam.position.x> -23
      if(!match)mobile.visible=!darkScan
      if(stylize){
        if(!inks)inks=artRenderer(renderer)
        inks.render(scene,cam,canvas.width,canvas.height,state,frame,mobile)
      }else renderer.render(scene,cam)
      canvas.dataset.art=state.art||'clear'
      canvas.dataset.radius=cam.position.distanceTo(controls.target).toFixed(3)
      const a=frame.target
      const point=pin(three(a.center).setY(ride?a.high+.13:Math.max(a.high+.54,terrain(...a.center)+2.25)))
      const ego=pin(three(world(frame.rig,[1.2,0,1.79])))
      const ground=pin(three(a.center).setY(terrain(...a.center)+.04))
      canvas.dataset.frame=String(frame.k)
      canvas.dataset.view=state.focus
      canvas.dataset.heading=String(Math.round((state.turn||0)*180))
      canvas.dataset.patch=String(!!state.survey&&color.visible)
      canvas.dataset.render='3d'
      move?.({point,ego,ground,loaded,pin,frame})
    }finally{displaying=false}
  }
  function portraitBias(){
    return Math.min(1,Math.max(0,canvas.clientHeight/Math.max(1,canvas.clientWidth)-1))
  }
  function subject(frame){
    if(state.focus==='ride'){
      const eye=three(world(frame.rig,[1.21,0,.74]))
      const dir=frame.rig.yaw+(state.turn||0)*Math.PI
      const p=eye.clone().addScaledVector(V(-Math.sin(dir),0,-Math.cos(dir)),state.cinema?(state.lead??2.83):2.21)
      if(state.cinema){
        p.y+=state.lift??.28
        p.addScaledVector(V(Math.cos(dir),0,-Math.sin(dir)),state.side??.57)
      }
      p.x+=.96*portraitBias()
      return {p,eye,t:p,length:0,dir}
    }
    const t=three(frame.target.at)
    const eye=three(world(frame.rig,[1.24,0,.9]))
    const length=eye.distanceTo(t)
    const factor=state.focus==='actor'?1:state.focus==='car' ? .05 :
      state.focus==='top' ? .5:.5+.14*Math.tanh((t.z-eye.z)/9)
    const p=eye.clone().lerp(t,factor)
    p.y=state.focus==='top' ? .06 : Math.max(.48,Math.min(1.25,p.y))
    return {p,length,eye,t}
  }
  function cameraScale(offset,p,eye,target){
    if(state.focus==='ride')return 1+.65*portraitBias()
    if(state.focus==='actor')return .79
    if(state.focus==='car')return 1
    const back=offset.clone().normalize(),side=V(0,1,0).cross(back).normalize()
    const up=back.clone().cross(side)
    const span=Math.tan(42*Math.PI/360)
    const aspect=Math.max(.64,canvas.clientWidth/Math.max(1,canvas.clientHeight))
    let required=offset.length()
    // Fit in projection space. A road user behind the rig is nearer to the
    // orbit camera, and needs more margin than one at the same range ahead.
    for(const point of [target,eye]){
      const isCar=point===eye
      const radius=isCar?2.25:Math.min(2.1,frame.target.dimensions[0]/2)
      for(const fore of [-radius,radius])for(const h of [-.8,isCar?1:1.68]){
        const d=point.clone().sub(p).add(V(0,h,fore))
        const x=(Math.abs(side.dot(d))+(isCar?1:.58))/(span*aspect*.76)
        const v=up.dot(d)
        const y=Math.abs(v)/(span*(v>0?.77:.73))
        required=Math.max(required,d.dot(back)+Math.max(x,y))
      }
    }
    return required/offset.length()
  }
  const steer=()=>{
    if(!displaying&&control&&!state?.match){adjusted=true;ask();controlsChanged?.()}
  }
  controls.addEventListener('change',steer)
  function place(reset,leaveMatch){
    const {p,eye,t,dir}=subject(frame)
    const top=state.focus==='top'
    const side=state.focus==='actor'
    const ride=state.focus==='ride'
    const {r,h}=rideLens(portraitBias())
    const offset=ride?V(r*Math.sin(dir),h,r*Math.cos(dir)):top?V(0,17.5,.105):side?V(-4.63,2.98,4.3):V(.77,6.03,8.64)
    const scale=cameraScale(offset,p,eye,t)
    if(reset||!anchor||leaveMatch||(ride&&!adjusted)){
      adjusted=false
      controls.target.copy(p)
      cam.up.set(0,1,0)
      cam.position.copy(p).addScaledVector(offset,scale)
      controls.update()
    }else{
      const shift=p.clone().sub(anchor)
      cam.position.add(shift);controls.target.add(shift)
      if(!adjusted&&scale!==autoOffset)cam.position.sub(controls.target).multiplyScalar(scale/autoOffset).add(controls.target)
    }
    anchor=p;autoOffset=scale
  }
  function update(s,f,reset=false){
    if(dead)return
    const last=state
    control=false;frame=f;state=s
    const match=state.match,points=state.skin==='points'
    controls.enabled=!match
    canvas.style.touchAction=match&&!state.art?'auto':'none'
    const switching=last?.focus!==s.focus
    if(!match)place(reset||switching,!!last?.match)
    spin.set(match?'':s.orbit||'',reset||switching)
    plan.visible=s.skin==='model'
    color.visible=s.skin==='color'
    sample.visible=points
    mask.visible=!!s.heat
    mobile.visible=!points
    renderer.shadowMap.enabled=plan.visible
    const center=three(location(f.rig))
    sun.target.position.copy(center);sun.position.copy(center).add(V(-11,22,-13))
    const stats=visibility(f,s.indices)
    if(points){lidar(f,s.indices);sweep(f)}
    shadow(f,s)
    pose(f,f.target.id,!match)
    trails(f,s)
    control=true
    draw()
    return stats
  }
  function zoom(q){
    if(dead||state?.match)return
    spin.stop()
    adjusted=true
    const arm=cam.position.clone().sub(controls.target)
    arm.setLength(Math.max(controls.minDistance,Math.min(controls.maxDistance,arm.length/q)))
    cam.position.copy(controls.target).add(arm)
    controls.update();draw()
  }
  const ro=new ResizeObserver(()=>{
    if(dead)return
    if(frame&&!state.match&&!adjusted){
      control=false
      place(true,false)
      control=true
    }
    ask()
  })
  ro.observe(canvas)
  function dispose(){
    if(dead)return
    dead=true;ro.disconnect();cancelAnimationFrame(drawJob)
    spin.dispose()
    controls.removeEventListener('change',steer);controls.dispose()
    inks?.dispose();mesh.dispose();disposeGroup(scene)
    sun.shadow.dispose?.()
    renderer.dispose()
    renderer.forceContextLoss?.()
  }
  return {update,zoom,draw,dispose,spin,ready:mesh.ready,three:true}
}
