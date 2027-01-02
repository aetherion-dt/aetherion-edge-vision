import {controlRects} from './label-room.mjs'
import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {crosswalkModel} from './crosswalk-model.mjs'
import {frameSurface,tag} from './crosswalk-stage.mjs'
import {Actors} from './actors.mjs'
import {Parts,V,disposeGroup} from './primitives.mjs'
import {BLOCK,clamp,direction,projection,rad} from './sight.mjs'
import {seeds} from './street-sensor.mjs'

const inks={R01:'#055e5c',P01:'#1e579b',C01:'#5a4a98'}
const pins={R01:'#69ffee',P01:'#90cbff',C01:'#e4c6ff'}
const vec=p=>V(p.x,p.h,p.z)

export function showStrip(canvas,video,f,id) {
  const {w,h,c}=frameSurface(canvas)
  if(!w||!h)return
  c.drawImage(video,0,0,w,h)
  const taken=[]
  for(const seed of seeds) {
    const obs=f.observations[seed.id]
    if(obs.state!=='observed')continue
    const x=w*obs.u/1280,y=h*obs.v/192
    const mw=Math.max(10,w*obs.w/1280),mh=Math.max(10,h*obs.h/192)
    const active=seed.id===id
    c.beginPath();c.roundRect(x-mw/2,y-mh/2,mw,mh,3)
    c.lineWidth=active?5:3;c.strokeStyle='#10202cc0';c.stroke()
    c.lineWidth=active?2.6:1.65;c.strokeStyle=pins[seed.id];c.stroke()
    if(w>599 || active&&h>=60)tag(c,x,y-mh/2,seed.id,inks[seed.id],w,h,active?18:8,0,taken)
  }
}

export function showCrop(canvas,video,hit,seed,previous) {
  const {w,h,c}=frameSurface(canvas)
  if(!w||!h)return
  c.fillStyle='#0c1e2b';c.fillRect(0,0,w,h)
  const blind=hit.state!=='observed'
  if(blind&&previous)hit=previous
  if(blind&&!previous) {
    c.strokeStyle='#ffc487';c.lineWidth=1.5
    const x=w/2,y=h/2
    c.setLineDash([2,4])
    c.beginPath();c.arc(x,y,h*.31,0,Math.PI*2);c.stroke()
    c.setLineDash([])
    c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.stroke()
    return
  }
  const scale=Math.min(w/(hit.w*1.5),h/(hit.h*1.72))
  const x=clamp(w/2-hit.u*scale,w-video.width*scale,0)
  const y=clamp(h/2-hit.v*scale,h-video.height*scale,0)
  c.drawImage(video,x,y,scale*video.width,scale*video.height)
  if(blind){
    c.lineWidth=2.5;c.strokeStyle='#ffbd6f'
    c.setLineDash([6,4]);c.strokeRect(2,2,w-4,h-4);c.setLineDash([])
    return
  }
  c.beginPath();c.roundRect(x+(hit.u-hit.w/2)*scale,y+(hit.v-hit.h/2)*scale,
    hit.w*scale,hit.h*scale,2)
  c.lineWidth=2;c.strokeStyle=pins[seed.id];c.stroke()
}

function viewCone() {
  const p=new T.BufferGeometry()
  p.setAttribute('position',new T.BufferAttribute(new Float32Array(12*3),3))
  const mat=new T.MeshBasicMaterial({color:0x46b7fc,transparent:true,
    depthWrite:false,opacity:.116,side:T.DoubleSide})
  const mesh=new T.Mesh(p,mat)
  mesh.frustumCulled=false
  return mesh
}
function updateCone(mesh,details,head,object) {
  const origin=vec(head),lens=projection(head)
  const range=object?origin.distanceTo(vec(object)):9.6
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
    const [a,b,h]=direction(lens,u,v)
    return origin.clone().addScaledVector(V(a,h,b),Math.max(4,Math.min(range*1.1,17)))
  })
  const attr=mesh.geometry.getAttribute('position')
  for(let j=0;j<4;j++){
    const target=corners[j]
    for(const [i,p] of [origin,target,corners[(j+1)%4]].entries())
      attr.setXYZ(3*j+i,p.x,p.y,p.z)
    details.link(0x7acefa,origin,target,.028)
    details.link(0x7acefa,target,corners[(j+1)%4],.023)
  }
  attr.needsUpdate=true
  details.post(0x334a63,origin.x,origin.y*.5,origin.z,.14,origin.y)
  details.ball(0x144b6c,origin.x,origin.y,origin.z,.46,.46,.46)
}

function fallback(ctx,w,h,f,head,dark) {
  ctx.fillStyle=dark?'#142d38':'#dbe7e7';ctx.fillRect(0,0,w,h)
  const plot=p=>[w*(p.z+4)/28,h*(.73-p.x/16)]
  const line=(a,b,color,lineWidth=1.6)=>{
    ctx.lineWidth=lineWidth;ctx.strokeStyle=color
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
  }
  for(const x of [0,8.5]) {
    const y=plot({x,z:1})[1]
    line([0,y],[w,y],dark?'#3b4a59':'#97aab1',h*.28)
    ctx.setLineDash([8,7]);line([0,y],[w,y],'#ecf4f6');ctx.setLineDash([])
  }
  const origin=plot(head)
  for(const delta of [-16,16]){
    const a=(head.yaw+delta)*rad
    line(origin,plot({x:head.x+14*Math.sin(a),z:head.z-14*Math.cos(a)}),'#4278ac')
  }
  for(const p of [...f.all,{...head,id:'B'}]){
    const [x,y]=plot(p)
    tag(ctx,x,y,p.id,inks[p.id]||'#145189',w,h,15)
    ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle=inks[p.id]||'#145189';ctx.fill()
  }
}

export function streamStage(s,canvas,ink,samples,dark,update) {
  let renderer
  try{renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true})}catch{}
  const world=new T.Scene()
  const camera=new T.PerspectiveCamera(38,1,.08,140)
  const controls=new OrbitControls(camera,canvas)
  Object.assign(controls,{enableDamping:false,minDistance:3,maxDistance:44,
    minPolarAngle:.06,maxPolarAngle:1.49,enablePan:true,rotateSpeed:.79,zoomSpeed:.94})
  let writing=false,reset=true,mode='overview'
  const changed=()=>{if(!writing)update()}
  controls.addEventListener('change',changed)
  const stage=new T.Group(),overhang=new T.Group()
  stage.add(overhang)
  const details=new Parts(stage,146),actors=new Actors(stage,'tallinn')
  const cone=viewCone()
  const sun=new T.DirectionalLight(0xfff2d4,2.1)
  world.background=new T.Color(dark?0x1e3950:0xe8f5f7)
  world.fog=new T.Fog(world.background,34,80)
  world.add(stage,cone,new T.HemisphereLight(0xeaf7ff,0x93a49c,2.01),sun,sun.target)
  sun.position.set(-11,24,17);sun.target.position.set(3,0,9)
  if(renderer) {
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65))
    sun.castShadow=true
    sun.shadow.mapSize.set(1024,1024)
    sun.shadow.normalBias=.018;sun.shadow.bias=-.0002
    Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.5,far:55})
    sun.shadow.camera.updateProjectionMatrix()
    crosswalkModel(s,stage,dark,overhang)
  }else canvas.hidden=true
  const outline=(p,r,color)=>{
    for(let j=0;j<24;j++){
      const a=Math.PI*j/12,b=a+Math.PI/19
      const q=t=>V(p.x+r*Math.cos(t),p.floor+.091,p.z+r*Math.sin(t))
      details.link(color,q(a),q(b),.055)
    }
  }
  function draw(f,id,lens,view,lastLabel){
    const {w,h,c}=frameSurface(ink)
    if(!w||!h)return
    const b=f.heads[id][lens].setup
    if(!renderer)return fallback(c,w,h,f,b,dark)
    writing=true
    const monitor=view==='head'
    if(mode!==view){mode=view;reset=true}
    if(canvas.dataset.bounds!==w+','+h){
      canvas.dataset.bounds=w+','+h
      renderer.setSize(w,h,false);reset=true
    }
    controls.enabled=!monitor
    const width=monitor?Math.min(h*16/9,w):w
    const height=monitor?width*9/16:h
    const left=(w-width)/2,top=(h-height)/2
    renderer.setViewport(left,top,width,height)
    camera.aspect=width/height
    if(monitor){
      camera.fov=2*Math.atan(Math.tan(b.fov*.5*rad)/camera.aspect)/rad
      camera.position.copy(vec(b))
      const [a,z,y]=direction(projection(b),0,0)
      camera.lookAt(camera.position.clone().add(V(a,y,z)))
    }else{
      camera.fov=37
      if(reset){
        controls.target.set(2.48,.25,9.25)
        const scale=Math.max(1.0,1.82/camera.aspect)
        camera.position.copy(controls.target).addScaledVector(V(-15.4,12.7,1.2),scale)
        controls.update();reset=false
      }
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    actors.update(f,'',()=>true,samples,f.t)
    cone.visible=!monitor
    overhang.visible=monitor
    details.begin()
    const target=f.all.find(p=>p.id===id)
    if(!monitor){
      updateCone(cone,details,b,target)
      if(target) {
        const result=f.visible[id]
        const p=vec(s.cameras[0]),q=vec(target)
        details.link(result.state===BLOCK?0xff7200:0x06c6ac,p,p.clone().lerp(q,result.edge),.043)
        outline(target,Math.max(.7,target.size[0]*.67),0x12bd9f)
      }else if(f.last[id])outline(f.last[id],.82,0xf79236)
    }
    details.flush()
    renderer.render(world,camera)
    const reserve=controlRects(ink,"#reset")
    const label=(p,text,ink,lift=26,shift=0)=>{
      const v=vec(p).project(camera)
      if(v.z>1||v.z< -1||Math.abs(v.x)>1||Math.abs(v.y)>1)return
      tag(c,left+(.5+v.x*.5)*width,top+(.5-v.y*.5)*height,text,ink,w,h,lift,shift,reserve)
    }
    if(!monitor){
      for(const p of f.all)label(p,p.id,inks[p.id],p.id==='C01'?16:25)
      label(b,'B','#165574',12,20)
      if(!target&&f.last[id])label(f.last[id],lastLabel,'#a54016',24)
    }else{
      c.fillStyle='#0d202c'
      for(const side of [0,w-left])c.fillRect(side,0,left,h)
      for(const y of [0,h-top])c.fillRect(0,y,w,top)
      c.strokeStyle='#effeffbd';c.lineWidth=1.5
      c.beginPath()
      for(const [x,y]of [[-1,0],[1,0],[0,-1],[0,1]]){
        c.moveTo(w/2+x*3,h/2+y*3);c.lineTo(w/2+x*11,h/2+y*11)
      }
      c.stroke()
      if(target&&f.heads[id][lens].mask===1)label(target,id,inks[id],30,47)
    }
    writing=false
  }
  return {
    draw,webgl:!!renderer,reset(){reset=true;update()},
    turn(a,b,q=1){
      if(!controls.enabled)return
      const p=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      p.theta+=a;p.phi=clamp(p.phi+b,.06,1.49);p.radius=clamp(p.radius*q,3,44)
      camera.position.setFromSpherical(p).add(controls.target);controls.update()
    },
    dispose(){
      controls.removeEventListener('change',changed);controls.dispose()
      disposeGroup(world);sun.shadow.dispose();renderer?.dispose();renderer?.forceContextLoss()
    }
  }
}
