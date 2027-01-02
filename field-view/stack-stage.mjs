import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {Parts,Surfaces,disposeGroup,V} from './primitives.mjs'
import {Actors} from './actors.mjs'
import {clamp,lensRay} from './sight.mjs'
import {measure} from './analysis.mjs'

const tint={a:0x139882,b:0x3a78d4,both:0x6357bc,block:0xe28a3f,out:0xb2c1c6}
const middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
function shell(s,dark,lit=false){
  const root=new T.Group(),wall=new Surfaces(),b=new Parts(root)
  const edge=dark?0x849aaa:0xffffff
  for(const poly of s.base)wall.extrusion(lit?0x118576:dark?0x53677b:0x87a0ae,dark?0x415567:0xe3eaee,poly,lit?-1.12:-.54,.00)
  for(const {id,outline} of s.rooms){
    const colors=dark?[0x435b69,0x46596c,0x465566]:[0xd7e3e9,0xdbe5e6,0xe9ecec]
    wall.roof(lit?(dark?0x417379:0xb9e6dc):colors[id%3],outline,.025)
  }
  for(const [,poly,kind,low]of s.buildings){
    if(low>0)continue
    const h=kind==='pillar'?1.72:1.05
    wall.extrusion(dark?0x738a9f:0xabc1cc,dark&&lit?0xaedadb:edge,poly,0,h)
  }
  for(const [p,q]of s.doors){
    b.bar(0x3e917e,p,q,.32,.055,.06)
    for(const [x,z]of [p,q])b.box(0x6392a1,x,.58,z,.12,1.16,.12)
  }
  for(const win of s.windows){
    const [a,x,y,z]=win
    const p=middle(a,x),q=middle(y,z)
    const long=Math.hypot(p[0]-q[0],p[1]-q[1])>.32
    b.bar(0x57acb9,long?p:middle(a,z),long?q:middle(x,y),.31,1.08,.09)
  }
  b.flush();wall.addTo(root)
  return root
}
function route(s,parent){
  const b=new Parts(parent),[x,z,X,Z]=s.bounds
  const ring=[[x,z],[X,z],[X,Z],[x,Z]]
  ring.forEach((p,j)=>b.bar(0x388c85,p,ring[(j+1)%4],.105,.053,.03))
  for(const tr of s.tracks){
    const q=tr.samples
    for(let i=0;i<q.length;i+=3){
      const a=q[i],p=q[Math.min(i+2,q.length-1)]
      if(a===p||Math.hypot(a[1]-p[1],a[2]-p[2])<.001)continue
      b.bar(tr.kind==='person'?0xb26639:0x354c81,a.slice(1,3),p.slice(1,3),.087,.108,.034)
    }
  }
  b.flush()
}
function heat(row,parent){
  const {w,h,samples}=row.model.grid
  const [x,z,X,Z]=row.model.scene.bounds
  const cells=new Uint8Array(w*h*4)
  const raster=new T.DataTexture(cells,w,h)
  raster.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(X-x,Z-z),
    new T.MeshBasicMaterial({map:raster,transparent:true,depthWrite:false}))
  mesh.rotation.x=-Math.PI/2
  mesh.position.set((x+X)/2,.084,(z+Z)/2)
  parent.add(mesh)
  return ({labels})=>{
    for(let i=0;i<samples.length;i++){
      const id=samples[i].idx
      const k=4*((h-1-Math.floor(id/w))*w+id%w)
      const what=measure(labels[i],true)
      const color=tint[what]
      cells[k]=color>>16;cells[k+1]=(color>>8)&255;cells[k+2]=color&255
      cells[k+3]=what==='out'?0:what==='block'?100:146
    }
    raster.needsUpdate=true
  }
}
function beam(parent){
  const b=new Parts(parent,200)
  return (cameras,p)=>{
    b.begin()
    for(const [i,c]of cameras.entries()){
      const color=i?tint.b:tint.a
      b.post(0x5e7487,c.x,c.h/2,c.z,.09,c.h)
      b.ball(0xf3f8fe,c.x,c.h,c.z,.51)
      b.ball(color,c.x+c.sa*.17,c.h-.08,c.z-c.ca*.17,.39)
      const center=V(c.x,c.h,c.z)
      for(const d of [-1,1]){
        const [x,z,y]=lensRay(c,d,.12)
        b.link(color,center,V(x,y,z),.04)
      }
      if(p?.seen[i]===1)b.link(0xffbe4c,center,V(p.x,p.h,p.z),.045)
    }
    if(p){
      let last
      for(let i=0;i<=30;i++){
        const a=i*Math.PI/15,pt=V(p.x+Math.cos(a)*.62,.16,p.z+Math.sin(a)*.62)
        if(last)b.link(0xff852c,last,pt,.095)
        last=pt
      }
    }
    b.flush()
  }
}
function flatView(canvas,dark){
  const ctx=canvas.getContext('2d')
  function paint(row,world,stats){
    const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2
    const [x,z,X,Z]=row.model.scene.bounds
    const k=Math.min(w/(X-x),h/(Z-z))*.87
    ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.translate(-(x+X)/2,-(z+Z)/2)
    ctx.fillStyle=dark?'#384d5a':'#e8f1f3';ctx.fillRect(x,z,X-x,Z-z)
    const grid=row.model.grid
    grid.samples.forEach((q,j)=>{
      const key=measure(stats.labels[j],true)
      if(key==='out')return
      ctx.fillStyle='#'+tint[key].toString(16).padStart(6,'0')+'87'
      ctx.fillRect(q.x-grid.stepX*.5,q.z-grid.stepZ*.5,grid.stepX+.025,grid.stepZ+.025)
    })
    ctx.fillStyle=dark?'#adc3d6':'#6c8392'
    ctx.save();ctx.beginPath();ctx.rect(x,z,X-x,Z-z);ctx.clip()
    for(const [,poly,,low]of row.model.scene.buildings)if(!low){
      ctx.beginPath()
      for(const p of poly)ctx.lineTo(...p)
      ctx.closePath();ctx.fill()
    }
    ctx.restore()
    const dot=(x,y,text,color)=>{
      ctx.beginPath();ctx.arc(x,y,.51,0,Math.PI*2)
      ctx.fillStyle=color;ctx.fill();ctx.textAlign='center';ctx.fillStyle='white'
      ctx.font='bold .48px sans-serif';ctx.fillText(text,x,y+.17)
    }
    world.cameras.forEach((c,i)=>dot(c.x,c.z,i?'B':'A',i?'#2167bc':'#12816a'))
    for(const p of world.all)dot(p.x,p.z,p.id,row.lead.id===p.id?'#bb4e19':'#21394e')
  }
  return {flat:true,paint,resize(){},dispose(){},reset(){}}
}


export function stackStage(canvas,study,dark,anchor,choose){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)return flatView(canvas,dark)
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.85))
  renderer.setClearColor(0,0)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.1,550)
  const orbit=new OrbitControls(camera,canvas)
  orbit.minPolarAngle=.08;orbit.maxPolarAngle=Math.PI*.486
  orbit.enableDamping=true;orbit.dampingFactor=.2
  orbit.enablePan=true;orbit.panSpeed=.62
  orbit.minDistance=6;orbit.maxDistance=260
  const light=new T.DirectionalLight(0xfff6e3,dark?1.37:1.94)
  light.position.set(-31,52,26)
  const rim=new T.DirectionalLight(0xb3dafe,.62)
  rim.position.set(22,31,-32)
  scene.add(new T.HemisphereLight(0xf2faff,0xa5bed5,dark?1.33:1.62),light,rim)
  const home=V(-4,23,-2)
  const selected=V(),destination=V()
  const ray=new T.Raycaster()
  const refs=[]
  const floors=study.floors.map(row=>{
    const group=new T.Group()
    const s=row.model.scene
    const body=shell(s,dark),highlight=shell(s,dark,true),detail=new T.Group()
    const border=new Parts(group)
    for(const path of s.base)path.forEach((p,j)=>border.bar(0x108e85,p,path[(j+1)%path.length],.35,.046,.13))
    border.flush()
    group.traverse(o=>{if(o.isMesh)o.userData.emphasis=true})
    body.traverse(o=>{if(o.isMesh){refs.push(o);o.userData.floor=row}})
    highlight.traverse(o=>{if(o.isMesh){refs.push(o);o.userData.floor=row}})
    group.add(body,highlight,detail)
    route(s,detail)
    const show=heat(row,detail),lines=beam(detail)
    scene.add(group)
    return {row,group,body,highlight,detail,show,lines}
  })
  const people=new T.Group()
  scene.add(people)
  const figures=new Actors(people,'campus')
  const animation=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let last=-1,current,plane,world,job,blending,closed=false,pointer,dirty=0
  function schedule(){
    if(!job&&!closed)job=requestAnimationFrame(frame)
  }
  function render(){
    if(!current||!world||!canvas.clientWidth)return
    renderer.render(scene,camera)
    const pin=(key,x,y,z)=>{
      const v=V(x,y,z).project(camera)
      anchor(key,(v.x+1)*.5,(1-v.y)*.5,v.z>1||v.z< -1)
    }
    const y=plane.group.position.y
    if(last==='detail'){
      for(const [j,c]of world.cameras.entries())pin(j?'B':'A',c.x,c.h+.36+y,c.z)
      const p=world.byId.get(current.lead.id)
      if(p)pin('target',p.x,p.h+.88+y,p.z)
    }else{
      for(const item of floors){
        const y=item.group.position.y
        const path=item.row.model.scene.base.flat()
        const points=path.map(([x,z])=>V(x,y+.65,z).project(camera))
        const h=points.map(v=>v.y)
        const left=Math.min(...points.map(v=>v.x))
        const mid=.5*(Math.min(...h)+Math.max(...h))
        anchor(item.row.level.code,(left+1)*.5,(1-mid)*.5,last==='real'&&current!==item.row)
      }
    }
  }
  function frame(now){
    job=null
    if(blending){
      const q=clamp((now-blending.start)/520,0,1),u=1-(1-q)**3
      orbit.target.lerpVectors(blending.from,selected,u)
      camera.position.lerpVectors(blending.eye,destination,u)
      if(q===1)blending=null
    }
    if(orbit.update()||dirty||blending){render();dirty=0}
    if(blending)schedule()
  }
  function refresh(){
    dirty=1;schedule()
  }
  function homePosition(ease){
    if(!plane)return
    const [x,z,X,Z]=current.model.scene.bounds
    const all=last!=='detail'
    if(all)selected.copy(last==='real'?V(-3,1.7,-3):home)
    else selected.set((x+X)/2,.48,(z+Z)/2)
    const vector=(all?V(-.76,last==='real'?1.12:.88,1.38):V(.36,1.63,1.14)).normalize()
    const right=V(0,1,0).cross(vector).normalize(),up=vector.clone().cross(right)
    const padX=Math.max(.62,1-100/canvas.clientWidth)
    const padY=Math.max(.55,1-76/canvas.clientHeight)
    const fit=Math.tan(camera.fov*Math.PI/360)
    let radius=0
    function include(point){
      const v=point.sub(selected)
      const distance=v.dot(vector)+Math.max(
        Math.abs(v.dot(right))/(camera.aspect*padX),Math.abs(v.dot(up))/padY)/fit
      radius=Math.max(radius,distance)
    }
    if(all)for(const item of floors){
      for(const [u,v]of item.row.model.scene.base.flat()){
        include(V(u,item.group.position.y+1,v))
        include(V(u,item.group.position.y-.65,v))
      }
    }
    else{
      for(const [u,v]of [[x,z],[X,z],[X,Z],[x,Z]])include(V(u,.2,v))
      for(const c of current.model.scene.cameras)include(V(c.x,c.h+1.3,c.z))
    }
    destination.copy(vector).multiplyScalar(radius*.965).add(selected)
    blending=null
    if(ease&&animation){
      blending={start:performance.now(),from:orbit.target.clone(),eye:camera.position.clone()}
    }else{
      orbit.target.copy(selected);camera.position.copy(destination)
      orbit.update()
    }
    refresh()
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    camera.aspect=w/h;camera.updateProjectionMatrix()
    renderer.setSize(w,h,false)
    homePosition(false)
  }
  const resizeMonitor=new ResizeObserver(resize)
  resizeMonitor.observe(canvas)
  const origin=e=>{pointer=[e.clientX,e.clientY]}
  const pick=e=>{
    if(last==='detail'||!pointer||Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>5)return
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
    const hit=ray.intersectObjects(refs.filter(obj=>obj.parent.visible),false)[0]
    if(hit)choose(hit.object.userData.floor)
  }
  canvas.addEventListener('pointerdown',origin)
  canvas.addEventListener('click',pick)
  orbit.addEventListener('start',()=>{blending=null})
  orbit.addEventListener('change',refresh)
  resize()
  function paint(row,w,stats,mode){
    const update=row!==current||mode!==last
    const previous=last
    world=w
    if(update){
      current=row;last=mode
      for(const item of floors){
        const active=item.row===row
        const all=mode!=='detail',exploded=mode==='stack'
        const key=item.row.level.key
        if(active)plane=item
        item.group.visible=all||active
        item.group.position.y=!all?0:exploded?16*(key-1):item.row.level.elevation
        item.detail.visible=active
        item.highlight.visible=active&&all
        item.body.visible=!item.highlight.visible
        item.group.children.forEach(o=>{if(o.userData.emphasis)o.visible=active&&all})
        item.body.traverse(o=>{
          if(!o.isMesh)return
          const mat=o.material
          const translucent=exploded&&!active
          mat.transparent=translucent
          mat.opacity=translucent&&key>row.level.key?.19:translucent?.78:1
          mat.depthWrite=!translucent
          mat.needsUpdate=true
        })
      }
      if(previous!==mode||mode==='detail')homePosition(previous===mode)
    }
    people.position.y=plane.group.position.y
    plane.show(stats)
    plane.lines(world.cameras,world.byId.get(row.lead.id))
    figures.update(world,row.lead.id,()=>true,row.model.targets,world.t,mode==='detail'?1:1.25)
    refresh()
  }
  return {paint,resize,reset:()=>homePosition(true),
    zoom(scale){
      blending=null
      const v=camera.position.clone().sub(orbit.target)
      const dist=clamp(v.length()*scale,orbit.minDistance,orbit.maxDistance)
      camera.position.copy(orbit.target).add(v.setLength(dist))
      orbit.update();refresh()
    },
    dispose(){
      closed=true
      cancelAnimationFrame(job);resizeMonitor.disconnect();orbit.dispose()
      canvas.removeEventListener('pointerdown',origin)
      canvas.removeEventListener('click',pick)
      disposeGroup(scene);renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}
