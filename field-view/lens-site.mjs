import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {Parts,disposeGroup,V} from './primitives.mjs'
import {Actors} from './actors.mjs'
import {drone} from './plaza-site.mjs'
import {frameCorners,sensors} from './lens-fusion.mjs'

// The aircraft height comes from the capture notes. The ground drawing is
// an overhead approximation traced in W, not a surveyed site. Do not infer
// a metric trajectory, camera extrinsics or a heading from this scene.
const span=96,depth=54
const x=u=>u/20-span/2,z=v=>v/20-depth/2
const mm=(u,v,h=0)=>V(x(u),h,z(v))
const point=([u,v],height=0)=>V(x(u*2.5),height,z(v*2.5))
const sensorColors={W:0x0c937c,Z:0x4974ee,T:0xe07b30}

function yard(group,dark){
  const b=new Parts(group)
  const road=dark?0x435361:0x87969e,grass=dark?0x35594e:0x9ec799
  const concrete=dark?0x66818b:0xd3dcdb,paint=dark?0x88999e:0xeff1e8
  b.soft(dark?0x213746:0xc6d4d8,0,-1.03,0,span+.6,1.75,depth+.6)
  b.box(grass,0,-.16,0,span,.23,depth)
  function polygon(pts,color,h=0){
    const edges=pts.map(p=>point(p))
    const shape=new T.Shape(edges.map(p=>new T.Vector2(p.x,-p.z)))
    const geometry=new T.ShapeGeometry(shape)
    geometry.rotateX(-Math.PI/2)
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
    mesh.position.y=h;mesh.receiveShadow=true
    group.add(mesh)
  }
  function stripe(a,c,width=.12,color=paint,height=.022){
    b.link(color,point(a,height),point(c,height),width,'block',width)
  }
  polygon([[244,0],[768,0],[768,277],[350,311],[270,284]],road)
  polygon([[0,0],[170,0],[127,107],[112,190],[140,432],[65,432],[49,223],[0,102]],concrete)
  polygon([[243,0],[247,0],[271,265],[337,256],[345,300],[274,297],[275,316],[134,332],
    [134,311],[246,299],[246,271],[264,265]],paint,.017)
  polygon([[565,248],[619,241],[663,432],[626,432],[596,298],[574,301]],concrete,.015)
  stripe([258,0],[267,263],.29,concrete)
  stripe([378,168],[732,127],.7,concrete)
  stripe([364,68],[384,163],.2,concrete)
  stripe([390,232],[396,306],.22,concrete)
  stripe([596,0],[659,274],.16,paint)
  for(const base of [32,125,172]){
    const start=base===32?389:391
    for(let j=start;j<=750;j+=21){
      if(j>=596&&j<=667)continue
      const y=base-(j-start)*.116
      stripe([j,y],[j+8,y+(base===125?34:38)],.091,paint)
    }
  }
  for(let j=368;j<567;j+=33)stripe([j,272-(j-368)*.09],[j+6,312-(j-368)*.1],.095)
  for(let j=54;j<135;j+=12)stripe([j,284],[j-1,312],.72)
  for(const [u,v]of [[381,183],[689,121],[338,24]]){
    const a=point([u,v])
    b.post(0x94abb0,a.x,3.6,a.z,.18,7.2)
    b.link(0xe5e9e8,V(a.x-.65,7.18,a.z),V(a.x+.65,7.18,a.z),.17)
    for(const s of [-1,1])b.soft(0xe9f0ed,a.x+s*.55,7.23,a.z,.34,.22,.52)
  }
  const trees=[[150,171,32],[197,30,24],[247,180,16],[355,41,15],[416,18,17],[458,150,17],
    [376,131,15],[377,188,18],[566,132,13],[608,130,15],[710,124,24],[727,145,19],[699,19,12],
    [668,298,16],[571,318,20],[511,323,19],[463,336,20],[412,343,21],[367,353,18],[326,343,26]]
  for(const [j,[u,v,r]]of trees.entries()){
    const a=point([u,v])
    const size=r/8
    b.post(0x966f4d,a.x,size*.62,a.z,.27,size*1.26)
    for(let i=0;i<4;i++){
      const alpha=j*1.64+i*1.63
      b.ball([0x4f9973,0x488767,0x549d77,0x65a674][(i+j)%4],
        a.x+Math.sin(alpha)*size*.44,size*(1.15+(i%2)*.28),a.z+Math.cos(alpha)*size*.42,
        size*1.13,size*1.32,size*1.08)
    }
  }
  b.flush()
}

function wire(color,path,opacity){
  const geometry=new T.BufferGeometry().setFromPoints(path)
  const mat=new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false})
  return new T.Line(geometry,mat)
}
function setBoundary(group,vertices,sensor,aircraft,aerial){
  const tone=sensorColors[sensor],b=new Parts(group)
  for(let i=0;i<4;i++){
    const p=vertices[i],q=vertices[(i+1)%4]
    b.link(tone,p,q,aerial?.36:.22)
    if(aerial)group.add(wire(tone,[aircraft,p],.89))
  }
  b.flush()
  const faces=new T.BufferGeometry()
  const corners=[]
  if(aerial)for(let j=0;j<4;j++)corners.push(aircraft,vertices[j],vertices[(j+1)%4])
  else corners.push(vertices[0],vertices[1],vertices[2],vertices[0],vertices[2],vertices[3])
  faces.setFromPoints(corners)
  group.add(new T.Mesh(faces,new T.MeshBasicMaterial({side:T.DoubleSide,color:tone,
    transparent:true,opacity:aerial?.086:.13,depthWrite:false})))
}

function becomeTrack(model,r,row){
  const a=row.W,person=!!row.kind
  const earlier=model.rows[Math.max(0,r.frame/2-4)].obs.W.find(q=>q.id===a.id)
  const dx=earlier?a.x-earlier.x:0,dz=earlier?a.y-earlier.y:0
  const yaw=person?Math.atan2(dx,-dz)*180/Math.PI:a.w>=a.h?89:-10
  return {id:a.id,x:x(a.x),z:z(a.y),floor:.04,h:person?1.7:1.5,
    kind:person?'person':'car',velocity:person?Math.min(1.3,Math.hypot(dx,dz)*.135):0,yaw}
}

function observed(model,row,state){
  const entries=row.tracks.map(q=>becomeTrack(model,row,q))
  const shades=new Map()
  for(const q of row.tracks){
    const style=q[state.lens]?q.kind?0xc16927:0xeeeae4:0x91a1ac
    shades.set(q.id,{tint:style,origin:'video',samples:[[0]]})
  }
  return {all:entries,shades}
}
function fallback(canvas,model,dark,pick){
  const ctx=canvas.getContext('2d')
  let state,row,ratio,dx,dy
  function repaint(){
    if(!state||!row)return
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
    if(!w||!h)return
    canvas.width=w*d;canvas.height=h*d
    ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle=dark?'#203941':'#d9e5e5';ctx.fillRect(0,0,w,h)
    ratio=Math.min((w-22)/1920,(h-20)/1080);dx=(w-1920*ratio)/2;dy=(h-1080*ratio)/2
    ctx.fillStyle=dark?'#47626f':'#728997';ctx.fillRect(dx,dy,1920*ratio,1080*ratio)
    ctx.beginPath()
    for(const p of frameCorners(model.data,model.transforms[state.method],state.lens))ctx.lineTo(dx+p.x*ratio,dy+p.y*ratio)
    ctx.closePath();ctx.strokeStyle='#004b46';ctx.lineWidth=2;ctx.stroke()
    ctx.fillStyle='#5aeace3d';ctx.fill()
    for(const p of row.tracks){
      const ox=dx+p.W.x*ratio,oy=dy+p.W.y*ratio
      ctx.fillStyle=p.id===state.focus?'#ff942c':p[state.lens]?'#fff':'#b2bcc5'
      if(p.kind){ctx.beginPath();ctx.arc(ox,oy,4,0,2*Math.PI);ctx.fill()}
      else ctx.fillRect(ox-p.W.w*ratio/2,oy-p.W.h*ratio/2,p.W.w*ratio,p.W.h*ratio)
      if(p.id===state.focus){ctx.beginPath();ctx.arc(ox,oy,11,0,2*Math.PI);ctx.strokeStyle='#feb14d';ctx.stroke()}
    }
  }
  const onClick=e=>{
    const r=canvas.getBoundingClientRect()
    const u=e.clientX-r.left,v=e.clientY-r.top
    const ranked=row.tracks.map(p=>[p.id,Math.hypot(dx+p.W.x*ratio-u,dy+p.W.y*ratio-v)]).sort((a,b)=>a[1]-b[1])
    if(ranked[0]?.[1]<22)pick(ranked[0][0])
  }
  canvas.addEventListener('click',onClick)
  const ob=new ResizeObserver(repaint);ob.observe(canvas)
  return {flat:true,show(r,s){row=r;state=s;repaint()},reset(){},zoom(){},
    destroy(){ob.disconnect();canvas.removeEventListener('click',onClick)}}
}

export function lensStage(canvas,model,dark,pick){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)return fallback(canvas,model,dark,pick)
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(1.8,devicePixelRatio))
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,1,.3,440)
  const orbit=new OrbitControls(camera,canvas)
  orbit.enableDamping=true;orbit.dampingFactor=.165;orbit.minDistance=13;orbit.maxDistance=246
  orbit.maxPolarAngle=Math.PI*.475;orbit.screenSpacePanning=false
  const light=new T.DirectionalLight(0xfff5de,dark?2.08:2.55)
  light.position.set(-29,62,-19);light.castShadow=true
  light.shadow.mapSize.set(1536,1536)
  Object.assign(light.shadow.camera,{top:55,bottom:-55,left:-59,right:59,near:2,far:144})
  light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.02;light.shadow.bias=-.00013
  scene.add(light,new T.HemisphereLight(0xedf9ff,0xc3d6d8,dark?1.65:2.12))
  yard(scene,dark)
  const aircraft=V(0,model.data.height,0)
  const actor=new Actors(scene,'lenses')
  const detail=new T.Group(),overlay=new T.Group()
  scene.add(detail,overlay)
  const lines=new Map()
  for(const sensor of sensors)for(const aerial of [false,true])for(const method of ['rigid','plane']){
    const group=new T.Group()
    const pts=frameCorners(model.data,model.transforms[method],sensor).map(p=>mm(p.x,p.y,.17))
    setBoundary(group,pts,sensor,aircraft,aerial)
    group.visible=false;scene.add(group);lines.set([sensor,aerial,method].join(),group)
  }
  const vehicle=new Parts(detail,60)
  const ring=new T.Mesh(new T.RingGeometry(1.88,2.16,64),new T.MeshBasicMaterial({color:0xff912f,
    side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.96}))
  ring.rotation.x=-Math.PI/2;scene.add(ring)
  const badges=new Parts(scene,152)
  let current,points,size=0,task=0,teardown=false,key='',view
  function schedule(){if(!teardown&&!task)task=requestAnimationFrame(render)}
  function render(){
    task=0
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!(w&&h)||!current||teardown)return
    if(size!==w*1e4+h){
      const initial=!size
      renderer.setSize(w,h,false);size=w*1e4+h
      camera.aspect=w/h;camera.updateProjectionMatrix()
      if(initial)reset()
    }
    orbit.update()
    renderer.render(scene,camera)
  }
  function reset(){
    const perspective=view==='air'
    orbit.target.set(0,perspective?20:0,0)
    const angle=(perspective?V(30,32,99):V(-9,66,42)).normalize()
    const right=V().crossVectors(camera.up,angle).normalize(),up=V().crossVectors(angle,right)
    const tan=Math.tan(camera.fov*Math.PI/360)
    const corners=[]
    for(const a of [-49,49])for(const c of [-28,28])for(const h of [-2,5])corners.push(V(a,h,c))
    if(perspective)for(const a of [-6,6])for(const c of [-6,6])corners.push(V(a,model.data.height+2,c))
    let distance=0
    for(const p of corners){
      p.sub(orbit.target)
      const span=Math.max(Math.abs(p.dot(up)),Math.abs(p.dot(right))/camera.aspect)
      distance=Math.max(distance,p.dot(angle)+1.055*span/tan)
    }
    camera.position.copy(orbit.target).addScaledVector(angle,distance)
    camera.lookAt(orbit.target);orbit.update();schedule()
  }
  function zoom(scale){
    const v=V().subVectors(camera.position,orbit.target)
    v.setLength(T.MathUtils.clamp(v.length()*scale,orbit.minDistance,orbit.maxDistance))
    camera.position.copy(orbit.target).add(v);orbit.update();schedule()
  }
  function show(row,s){
    const aerial=s.view==='air',meta=[s.lens,aerial,s.method].join()
    current=row
    if(meta!==key){
      lines.forEach((group,k)=>{group.visible=k===meta})
      detail.visible=aerial;key=meta
    }
    if(aerial){
      vehicle.begin()
      drone(vehicle,{x:0,z:0,h:model.data.height,yaw:0,tilt:90},row.frame/30,9)
      vehicle.flush()
    }
    const old=view;view=s.view
    if(old!==view)reset()
    const {all,shades}=observed(model,row,s)
    points=all
    actor.update({all},s.focus,()=>true,shades,row.frame/30)
    badges.begin()
    for(const p of row.tracks){
      if(!p[s.lens]||p.kind!==s.kind)continue
      const active=p.id===s.focus
      const h=active?4.95:p.kind?3.1:2.4
      badges.post(active?0xed8125:0x3d5463,x(p.W.x),h/2,z(p.W.y),active?.13:.08,h)
      badges.ball(active?0xff802b:sensorColors[s.lens],x(p.W.x),h,z(p.W.y),active?1.52:p.kind?1.18:.84)
    }
    badges.flush()
    const selected=all.find(p=>p.id===s.focus)
    ring.visible=!!selected
    if(selected)ring.position.set(selected.x,.21,selected.z)
    const trail=[s.focus,s.kind,row.frame,s.method,s.lens].join()
    if(overlay.name!==trail){
      overlay.name=trail;disposeGroup(overlay);scene.add(overlay)
      if(s.kind&&selected){
        const dots=[]
        for(let j=row.frame/2;j>=0;j--){
          const p=model.rows[j].obs.W.find(o=>o.id===s.focus)
          if(!p)break
          dots.push(mm(p.x,p.y,.25))
        }
        if(dots.length>1)overlay.add(wire(0xffaf47,dots,.96))
      }
    }
    schedule()
  }
  let start
  function down(e){start=e.isPrimary?[e.clientX,e.clientY]:undefined}
  function up(e){
    if(!e.isPrimary||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return
    const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top
    const hits=[]
    for(const p of points){
      const v=V(p.x,p.h/2,p.z).project(camera)
      if(v.z>1||v.z< -1)continue
      const d=Math.hypot((v.x+1)*r.width/2-mx,(1-v.y)*r.height/2-my)
      if(d<20)hits.push({id:p.id,d})
    }
    const first=hits.sort((a,b)=>a.d-b.d)[0]
    if(first)pick(first.id)
  }
  function keyboard(e){
    if(e.key==='+'||e.key==='=')zoom(.78)
    else if(e.key==='-')zoom(1.28)
    else if(e.key==='Home')reset()
    else return
    e.preventDefault()
  }
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up)
  canvas.addEventListener('keydown',keyboard);orbit.addEventListener('change',schedule)
  const observer=new ResizeObserver(schedule);observer.observe(canvas)
  return {show,reset,zoom,destroy(){
    teardown=true;observer.disconnect();cancelAnimationFrame(task)
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up)
    canvas.removeEventListener('keydown',keyboard);orbit.removeEventListener('change',schedule)
    orbit.dispose();light.shadow.dispose();disposeGroup(scene);renderer.dispose()
  }}
}
