import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {Actors} from './actors.mjs'
import {Parts,disposeGroup,V} from './primitives.mjs'
import {direction,clamp,rad,CLEAR} from './sight.mjs'
import {fieldGrid,fieldMask,floorRay} from './plaza.mjs'
import {plazaSite,slope,lidar,drone,forklift} from './plaza-site.mjs'

const point=p=>V(p.x,p.h,p.z)
const tones=[0,0x198779,0x2774ee,0x574dc6,0xee7639]
const tracks=new Map([['P01',{samples:[],tint:0x0f8290}],['R01',{samples:[],tint:0x4166e9}]])
const yawLine=(p,dir,span)=>V(p.x+dir[0]*span,p.h+dir[2]*span,p.z+dir[1]*span)
const corners=[[0,0],[1,0],[1,1],[0,1]]
const ndc=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[u*2-1,v*2-1])

function planeOverlay(model,root){
  const grid=fieldGrid(model)
  const values=new Uint8Array(grid.w*grid.h)
  const pixels=new Uint8Array(values.length*4)
  const map=new T.DataTexture(pixels,grid.w,grid.h)
  map.colorSpace=T.SRGBColorSpace
  const d=model.d,[x,z,r,b]=d.bounds
  const mesh=slope(d,r-x,b-z,(r+x)/2,(b+z)/2,.048,new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false
  }))
  root.add(mesh)
  return (row,mode,active)=>{
    mesh.visible=active
    if(!active)return
    fieldMask(grid,row,mode,values)
    for(const {id}of grid.samples){
      const k=4*((grid.h-1-Math.floor(id/grid.w))*grid.w+id%grid.w)
      const n=values[id],tone=tones[n]
      pixels[k]=tone>>16;pixels[k+1]=tone>>8;pixels[k+2]=tone
      pixels[k+3]=n===4?153:n===1?70:146
    }
    map.needsUpdate=true
  }
}
function cone(parent,color,opacity) {
  const geo=new T.BufferGeometry()
  const vertices=new T.BufferAttribute(new Float32Array(3*5),3)
  geo.setAttribute('position',vertices)
  geo.setIndex([0,1,2,0,2,3,0,3,4,0,4,1])
  const shape=new T.Mesh(geo,new T.MeshBasicMaterial({
    color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false
  }))
  shape.renderOrder=1;shape.frustumCulled=false
  parent.add(shape)
  return (c,tips)=>{
    shape.visible=!!c
    if(!c)return
    vertices.setXYZ(0,c.x,c.h,c.z)
    tips.forEach((p,i)=>vertices.setXYZ(i+1,p.x,p.y,p.z))
    vertices.needsUpdate=true
  }
}

function routePath(root,points,tone,radius,fade){
  const group=new T.Group(),b=new Parts(group)
  for(let i=1;i<points.length;i++)b.link(tone,points[i-1],points[i],radius)
  b.flush()
  group.traverse(m=>{
    if(m.isMesh){
      m.castShadow=false
      if(fade){
        m.material.transparent=true
        m.material.opacity=fade
        m.material.depthWrite=false
      }
    }
  })
  root.add(group)
}
function robotPath(model,root) {
  const b=new Parts(root)
  for(let i=0;i<model.rows.length-1;i+=4){
    const [u,v]=[model.rows[i].what.robot,model.rows[i+2].what.robot]
    b.link(0x405ce0,V(u.x,u.h-.367,u.z),V(v.x,v.h-.367,v.z),.099)
  }
  b.flush()
}
function motionSet(model,root){
  const actors=new Actors(root,'plaza')
  const b=new Parts(root,452)
  const guide=new Parts(root,288)
  guide.material=new T.MeshBasicMaterial()
  const beamA=cone(root,0x61e2d2,.085)
  const beamB=cone(root,0x6baaff,.16)
  return (row,state)=>{
    const wide=state.view==='path'
    const {d,height}=model,{a,what}=row
    const {lift,walk,robot}=what,p=what[state.key]
    const pins=[]
    const alt=state.key==='robot'&&state.mode!=='off'?(state.mode==='pan'?row.b:row.fix):null
    const real=state.key==='robot'?row.whereA.code===CLEAR:true
    const accent=state.key==='robot'?0x4d54ed:state.key==='ref'?0xf1732e:0x12a393
    const all=[]
    if(walk)all.push({...walk,kind:'person',velocity:.87,floor:walk.h-.92})
    if(state.key==='robot')all.push({...robot,kind:'robot',velocity:1.28,floor:robot.h-.46})
    actors.update({all},null,()=>true,tracks,row.time)
    guide.begin();b.begin()
    if(lift)forklift(b,lift,height(lift.x,lift.z))
    if(alt){
      const {x,z,h,yaw,tilt}=alt
      b.post(0x31485e,x,h/2,z,.124,h)
      b.post(0xc7dde9,x,h-.3,z,.38,.49)
      b.ball(0x3273dc,x,h,z,.414)
      const front=direction(alt,0,0)
      b.link(0x202d44,point(alt),yawLine(alt,front,.31),.235)
      const tips=ndc.map(([u,v])=>yawLine(alt,direction(alt,u,v),5))
      beamB(alt,tips)
      for(const tip of tips)guide.link(0x377df8,point(alt),tip,.028)
      const can=(state.mode==='pan'?row.whereB:row.whereFixed).code===CLEAR
      if(can)guide.link(0x346bf8,point(alt),point(robot),.045)
      if(!wide)pins.push(['B',point(alt)])
    }else beamB(null)
    if(wide){
      const loc=point(a)
      drone(b,a,row.time,5.75)
      const ends=corners.map(q=>point(floorRay(d,a,row.scene,q,false)))
      const tips=ends.map(p=>loc.clone().lerp(p,.54))
      beamA(a,tips)
      for(let i=0;i<ends.length;i++){
        guide.link(0x27988e,loc,tips[i],.165)
        guide.link(0x27988e,tips[i],tips[(i+1)%4],.175)
        for(let j=0;j<10;j+=2){
          const m=tips[i].clone().lerp(ends[i],j/10)
          const n=tips[i].clone().lerp(ends[i],(j+.74)/10)
          guide.link(0x74acae,m,n,.118)
        }
      }
      pins.push(['A',loc])
      for(let j=3;j<=row.i;j+=3){
        guide.link(0x007d75,point(model.rows[j-3].a),point(model.rows[j].a),.405)
      }
    }else beamA(null)
    if(p){
      const floor=height(p.x,p.z),marker=V(p.x,p.h,p.z)
      const ringSize=state.key==='lift'?2.76:state.key==='walk'?.77:1.03
      const r=wide?1.76:ringSize
      const width=wide?.36:.068
      if(wide||state.key==='robot'||state.beam){
        const end=marker.clone()
        if(real)guide.link(0x0b9e90,point(a),end,wide?.162:.051)
        else if(state.key==='robot'){
          // Stop the measured camera ray at the first obstruction.
          const ray=directionForRobot(model,row)
          if(ray){
            guide.link(0x0f9c88,point(a),ray,wide?.15:.055)
            guide.ball(0xef753d,ray.x,ray.y,ray.z,wide?1.16:.46)
            for(let i=0;i<8;i+=2)guide.link(0xe87938,ray.clone().lerp(end,i/8),ray.clone().lerp(end,(i+1)/8),wide?.14:.064)
          }
        }
      }
      const ring=u=>V(p.x+r*Math.cos(u*Math.PI/16),floor+.137,p.z+r*Math.sin(u*Math.PI/16))
      for(let k=0;k<32;k++)guide.link(accent,ring(k),ring(k+1),width)
      if(p.history?.length>1)for(let k=1;k<p.history.length;k++){
        const q=i=>V(p.history[i][0],height(p.history[i][0],p.history[i][1])+.162,p.history[i][1])
        guide.link(accent,q(k-1),q(k),.102)
      }
      if(walk&&state.key==='walk')marker.y+=.87
      pins.push([p.id,marker])
    }
    if(state.pin){
      const at=point(state.pin)
      guide.ball(0xc34c92,at.x,at.y,at.z,.39)
      guide.link(0x9c3a80,point(a),at,.033)
      pins.push(['+',at])
    }
    b.flush();guide.flush()
    return pins
  }
}
function directionForRobot(model,row) {
  if(!row.uv)return null
  const loc=floorRay(model.d,row.a,row.scene,row.uv)
  return loc?.hit&&loc.hit!=='ground'?point(loc):null
}


function flatStage(canvas,model,dark,publish){
  const ctx=canvas.getContext('2d')
  const {d}=model
  const grid=fieldGrid(model,.62)
  let k=1,current,view
  const draw=()=>{
    if(!current||!ctx)return
    const width=canvas.clientWidth, h=canvas.clientHeight
    const ratio=Math.min(2,devicePixelRatio||1)
    const {a,b,fix,what}=current
    const scale=Math.min(width/44,h/40)*k
    canvas.width=width*ratio;canvas.height=h*ratio
    const cx=width/2+scale,cz=h/2+scale*2
    ctx.setTransform(scale*ratio,0,0,scale*ratio,cx*ratio,cz*ratio)
    ctx.fillStyle=dark?'#233844':'#e2e9e7';ctx.fillRect(-22,-22,42,40)
    if(view.heat||view.key==='robot'){
      const values=fieldMask(grid,current,view.mode)
      ctx.globalAlpha=.54
      for(const p of grid.samples){
        ctx.fillStyle='#'+tones[values[p.id]].toString(16).padStart(6,'0')
        ctx.fillRect(p.x-.31,p.z-.31,.61,.61)
      }
      ctx.globalAlpha=1
    }
    for(const s of current.scene){
      ctx.fillStyle=s.kind==='tree'?'#779965':'#687d86'
      ctx.beginPath()
      for(const [x,z]of s.poly)ctx.lineTo(x,z)
      ctx.closePath();ctx.fill()
    }
    const pins=[]
    for(const p of Object.values(what)){
      if(!p||p.id==='R01'&&view.key!=='robot')continue
      const tone=p.id==='R01'?'#3c54cc':'#be4d23'
      ctx.strokeStyle=tone;ctx.fillStyle=tone;ctx.beginPath()
      for(const [x,z] of p.history||[])ctx.lineTo(x,z)
      ctx.lineWidth=.21;ctx.stroke()
      ctx.beginPath();ctx.arc(p.x,p.z,.5,0,Math.PI*2);ctx.fill()
      if(p===what[view.key]){
        pins.push([p.id,cx+p.x*scale,cz+p.z*scale])
        const from=view.key==='robot'&&view.mode!=='off'?(view.mode==='pan'?b:fix):a
        ctx.save();ctx.beginPath();ctx.rect(-22,-22,42,40);ctx.clip()
        ctx.beginPath();ctx.moveTo(from.x,from.z);ctx.lineTo(p.x,p.z);ctx.strokeStyle='#097b77';ctx.stroke()
        ctx.restore()
      }
    }
    publish(pins)
  }
  const resize=new ResizeObserver(draw)
  resize.observe(canvas)
  return {flat:true,paint(r,state){current=r;view=state;draw()},reset(){k=1;draw()},
    zoom(f){k=clamp(k/f,.8,2);draw()},dispose(){resize.disconnect()}}
}

export function plazaStage(canvas,model,dark,publish){
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true})
  if(!context)return flatStage(canvas,model,dark,publish)
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8))
  renderer.setClearColor(0,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.08,525)
  const orbit=new OrbitControls(camera,canvas)
  orbit.enableDamping=false
  orbit.minDistance=4.5;orbit.maxDistance=248;orbit.zoomSpeed=1.02
  orbit.minPolarAngle=.036;orbit.maxPolarAngle=Math.PI*.488
  orbit.screenSpacePanning=false
  const key=new T.DirectionalLight(0xfff7dd,dark?1.62:2.04)
  key.position.set(-32,52,24);key.castShadow=true
  const sh=key.shadow
  sh.mapSize.set(1536,1536)
  Object.assign(sh.camera,{top:30,bottom:-30,right:30,left:-30,near:10,far:124})
  sh.camera.updateProjectionMatrix()
  sh.bias=-.00019;sh.normalBias=.019;sh.radius=2.4
  const fill=new T.DirectionalLight(0xc7e3ff,dark?1:.43)
  fill.position.set(18,15,-24)
  scene.add(new T.HemisphereLight(0xf0fcff,0xcdd4eb,dark?1.18:1.51),key,fill)
  const base=new T.Group(),movement=new T.Group(),path=new T.Group(),plan=new T.Group()
  scene.add(base,movement,path,plan)
  let job=0,dead=false,dirty=true,active,pins=[],width=0,height=0,scan
  const pending=V()
  function schedule(){
    if(dead||job)return
    job=requestAnimationFrame(draw)
  }
  function draw(){
    job=0
    if(dead||!active)return
    if(dirty){
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      if(width!==w||height!==h){
        width=w;height=h
        camera.aspect=w/h;camera.updateProjectionMatrix()
        renderer.setSize(w,h,false)
      }
      dirty=false
    }
    camera.updateMatrixWorld()
    const at=[]
    for(const [id,p]of pins){
      pending.copy(p).project(camera)
      if(Math.abs(pending.x)>.97||Math.abs(pending.y)>.96||Math.abs(pending.z)>1)continue
      at.push([id,(.5+.5*pending.x)*width,(.5-.5*pending.y)*height])
    }
    publish(at)
    renderer.render(scene,camera)
  }
  plazaSite(model,base,dark,schedule)
  const gates=planeOverlay(model,base)
  const emit=motionSet(model,movement)
  robotPath(model,plan)
  routePath(path,model.rows.map(r=>point(r.a)),dark?0xb3ddd0:0x90b3ae,.29,.73)
  const bg=new T.GridHelper(170,34,dark?0x56748a:0x9aafb6,dark?0x476676:0xaec2c9)
  bg.position.y=-1.67
  bg.material.transparent=true;bg.material.opacity=.43
  scene.add(bg)
  function reset(){
    const view=active?.view
    if(view==='path'){
      orbit.target.set(-17,13,8)
      camera.position.set(57,59,82)
    }else if(view==='laser'){
      orbit.target.set(-2,2,-1.8)
      camera.position.set(-22,34,32)
    }else if(active.key==='walk'){
      orbit.target.set(-1,.94,-13.34)
      camera.position.set(-11,15.8,-.72)
    }else if(active.key==='ref'){
      orbit.target.set(-.6,1.13,-6.36)
      camera.position.set(-12.52,14.5,4.14)
    }else if(active.key==='robot'){
      orbit.target.set(-5.24,.89,.61)
      camera.position.set(-11.8,35.8,27.2)
    }else{
      orbit.target.set(.5,1.18,3.91)
      camera.position.set(-13.91,11.22,.12)
    }
    orbit.update()
    schedule()
  }
  function zoom(f){
    const v=camera.position.clone().sub(orbit.target)
    v.setLength(clamp(v.length()*f,orbit.minDistance,orbit.maxDistance))
    camera.position.copy(orbit.target).add(v)
    orbit.update();schedule()
  }
  function keyboard(event){
    const keys=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Home','-','=','+']
    if(!keys.includes(event.key))return
    event.preventDefault()
    if(event.key==='Home')return reset()
    if(!event.key.startsWith('Arrow'))return zoom(event.key==='-'?1.23:.82)
    const view=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target))
    view.theta+=event.key==='ArrowLeft'?.14:event.key==='ArrowRight'?-.14:0
    view.phi+=event.key==='ArrowUp'?-.12:event.key==='ArrowDown'?.12:0
    camera.position.copy(orbit.target).add(V().setFromSpherical(view))
    orbit.update();schedule()
  }
  canvas.addEventListener('keydown',keyboard)
  orbit.addEventListener('change',schedule)
  const watcher=new ResizeObserver(()=>{dirty=true;schedule()})
  watcher.observe(canvas)
  return {
    paint(row,state){
      const restore=!active||active.view!==state.view||active.key!==state.key&&state.view==='site'
      active={view:state.view,key:state.key}
      const survey=state.view==='laser'
      if(survey&&!scan){scan=lidar(model.d);scene.add(scan)}
      base.visible=!survey
      plan.visible=!survey&&state.key==='robot'
      movement.visible=!survey
      path.visible=state.view==='path'
      if(scan)scan.visible=survey
      gates(row,state.mode,!survey&&(state.heat||state.key==='robot'))
      pins=survey?[]:emit(row,state)
      if(restore)reset()
      schedule()
    },
    zoom,reset,
    dispose(){
      dead=true
      cancelAnimationFrame(job);watcher.disconnect()
      orbit.removeEventListener('change',schedule)
      orbit.dispose();canvas.removeEventListener('keydown',keyboard)
      key.shadow.dispose()
      disposeGroup(scene);renderer.dispose()
    }
  }
}
