import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {V,disposeGroup} from './primitives.mjs'
import {canvasPixels} from './film.mjs'
import {rad,angle,clamp,lerp,wrap} from './sight.mjs'
import {words,pixelRay} from './sion.mjs'

const white='#f3fffe',ink='#112735',aqua='#46f5cc',orange='#ff9948',gold='#ffee75'
const color={visible:aqua,cover:orange,rim:'#c3d0d6',out:'#8399b6'}
const dir=(yaw,length,h)=>V(Math.sin(yaw*rad)*length,h,-Math.cos(yaw*rad)*length)
const normal=V(),side=V()

function mesh(group,geometry,material){
  const object=new T.Mesh(geometry,material)
  object.receiveShadow=true
  group.add(object)
  return object
}
function attributes(xyz,uv){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  return g
}
// Vertices are stored in centimetres for the ground and 4 cm units for
// solids. UVs on sloping roofs use the same orthoimage as the ground.
function district(group,g,map,dark){
  const {origin,terrain}=g
  const base=new T.PlaneGeometry(1000,1000,250,250)
  base.rotateX(-Math.PI/2)
  const heights=words(terrain.floor,true)
  for(let i=0;i<heights.length;i++)base.attributes.position.setY(i,heights[i]/100)
  base.computeVertexNormals()
  const paper=new T.MeshLambertMaterial({map,color:dark?0x809db8:0xeaf0f8})
  mesh(group,base,paper).position.set(500-origin[0],0,500-origin[1])
  const xyz=words(terrain.xyz,true),indices=words(terrain.tri)
  const p=i=>V(xyz[i*3]/25,xyz[i*3+2]/25,xyz[i*3+1]/25)
  const roof=[],wall=[],uv=[]
  for(let i=0;i<indices.length;i+=3){
    const a=p(indices[i]),b=p(indices[i+1]),c=p(indices[i+2])
    normal.subVectors(b,a).cross(side.subVectors(c,a)).normalize()
    if(Math.abs(normal.y)<.28){
      for(const v of [a,b,c])wall.push(v.x,v.y,v.z)
    }else for(const v of [a,b,c]){
      roof.push(v.x,v.y,v.z)
      uv.push((v.x+origin[0])/1000,1-(v.z+origin[1])/1000)
    }
  }
  const top=mesh(group,attributes(roof,uv),new T.MeshLambertMaterial({
    side:T.DoubleSide,map,color:dark?0xb0c5e2:0xffffff
  }))
  const sides=mesh(group,attributes(wall),new T.MeshLambertMaterial({
    side:T.DoubleSide,color:dark?0x6789a3:0xe6edf0
  }))
  sides.castShadow=top.castShadow=true
  const edge=new T.LineSegments(new T.EdgesGeometry(sides.geometry,34),
    new T.LineBasicMaterial({color:dark?0xe9f6ff:0x233c4a,opacity:.18,transparent:true}))
  group.add(edge)
}
function mountains(group,{relief},dark){
  const {arc,r}=relief
  const h=words(relief.heights)
  const xyz=[],colors=[],indices=[]
  const stops=(dark?[0x233e44,0x346065,0x416575,0x7592a8,0xc7e6f5]:
    [0x627e66,0x607d58,0x8ba385,0xb1b8aa,0xeef2f0]).map(h=>new T.Color(h))
  for(let i=0;i<arc;i++){
    for(let j=0;j<r.length;j++){
      const id=i*r.length+j
      const height=h[id]/5
      const v=dir(i*360/arc,r[j],height-480)
      const k=clamp((height-500)/660,0,3.999)
      const c=stops[Math.floor(k)].clone().lerp(stops[Math.ceil(k)],k%1)
      xyz.push(v.x,v.y,v.z)
      colors.push(c.r,c.g,c.b)
      if(j>0&&height>0){
        const next=(id+r.length)%h.length
        if(h[id-1]&&h[next]&&h[next-1])indices.push(id-1,next-1,id,id,next-1,next)
      }
    }
  }
  const geo=attributes(xyz)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mesh(group,geo,mat)
  const lines=[]
  for(let i=0;i<indices.length;i+=3){
    const tr=indices.slice(i,i+3).map(n=>V(xyz[n*3],xyz[n*3+1],xyz[n*3+2]))
    const lo=Math.min(...tr.map(v=>v.y)),hi=Math.max(...tr.map(v=>v.y))
    for(let y=Math.ceil((lo+480)/100)*100-480;y<=hi;y+=100){
      const border=[]
      for(let k=0;k<3;k++){
        const a=tr[k],b=tr[(k+1)%3]
        if((a.y>y)!==(b.y>y))border.push(a.clone().lerp(b,(y-a.y)/(b.y-a.y)))
      }
      if(border.length===2)for(const p of border)lines.push(p.x,p.y+3,p.z)
    }
  }
  const isolines=new T.BufferGeometry()
  isolines.setAttribute('position',new T.Float32BufferAttribute(lines,3))
  group.add(new T.LineSegments(isolines,new T.LineBasicMaterial({color:dark?0xd6fff0:0x0c3640,opacity:.24,transparent:true})))
}

export function badge(c,text,x,y,fill=ink,txt=white){
  c.save()
  c.font='650 11px system-ui, sans-serif'
  const w=c.measureText(text).width+14
  c.fillStyle=fill
  c.beginPath();c.roundRect(x-w/2,y-10,w,20,5);c.fill()
  c.fillStyle=txt;c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,x,y+.4)
  c.restore()
}
export function dot(c,x,y,tint,chosen=false,d=3){
  c.save()
  c.strokeStyle=ink;c.fillStyle=tint
  if(chosen){
    c.beginPath();c.arc(x,y,d+5.2,0,Math.PI*2)
    c.strokeStyle=ink;c.lineWidth=3.5;c.stroke()
    c.strokeStyle=white;c.lineWidth=2;c.stroke()
  }
  c.beginPath();c.arc(x,y,chosen?d+1.2:d,0,Math.PI*2)
  c.lineWidth=1.4;c.strokeStyle=ink;c.fill();c.stroke()
  c.restore()
}
function path(c,vertices,colour,thickness,fill=false){
  if(!vertices.length||vertices.some(v=>!v))return
  c.beginPath()
  vertices.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  if(fill){c.closePath();c.fillStyle=colour;c.fill()}
  else{c.strokeStyle=colour;c.lineWidth=thickness;c.stroke()}
}
export function nearest(hits,x,y,limit=18){
  let best
  for(const h of hits){
    const d=Math.hypot(h.x-x,h.y-y)
    if(d<limit){best=h;limit=d}
  }
  return best?.id
}
export function pointColor(key){return color[key]}

export class SionStage{
  constructor(view,overlay,g,heights,dark,pick){
    Object.assign(this,{view,overlay,g,heights,dark,pick})
    const context=view.getContext('webgl2',{alpha:false,antialias:true})
    const world=this.world=new T.Scene()
    this.ground=new T.Group();this.fold=new T.Group()
    this.camera=new T.PerspectiveCamera(38,1,.5,92000)
    this.sky=new T.Color(dark?0x1c384c:0xd9edf6)
    if(context){
      const renderer=this.renderer=new T.WebGLRenderer({canvas:view,context,antialias:true})
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75))
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFShadowMap
      renderer.shadowMap.autoUpdate=false
      const light=new T.DirectionalLight(0xfff4db,2.18)
      light.position.set(-340,510,400)
      light.castShadow=true
      Object.assign(light.shadow.camera,{left:-690,right:690,top:640,bottom:-530,near:15,far:1730})
      light.shadow.camera.updateProjectionMatrix()
      light.shadow.mapSize.set(1536,1536)
      light.shadow.normalBias=.23;light.shadow.bias=-.00024
      this.light=light
      world.add(light,new T.HemisphereLight(0xe7f5ff,0xb1bcc6,1.93),this.ground,this.fold)
      world.background=this.sky
      const map=new T.TextureLoader().load(g.terrain.ground,()=>{this.invalidate()})
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy())
      district(this.ground,g,map,dark)
      renderer.shadowMap.needsUpdate=true
    }else{
      this.tile=new Image()
      this.tile.onload=()=>this.invalidate()
      this.tile.src=g.terrain.ground
    }
    const orbit=this.orbit=new OrbitControls(this.camera,overlay)
    orbit.maxPolarAngle=1.505;orbit.enableDamping=false
    orbit.screenSpacePanning=false
    orbit.addEventListener('change',()=>this.invalidate())
    orbit.addEventListener('start',()=>{this.auto=false})
    overlay.onpointerdown=e=>{this.start=[e.clientX,e.clientY]}
    overlay.onpointerup=e=>{
      const start=this.start
      this.start=null
      if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return
      const rect=overlay.getBoundingClientRect()
      const x=e.clientX-rect.left,y=e.clientY-rect.top
      const id=nearest(this.hits||[],x,y,this.state?.high?36:18)
      if(id!==undefined)this.pick(id)
    }
    this.motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
    this.auto=true
  }
  update(state,reset=false){
    const last=this.state
    this.state=state
    const change=last?.frame.id!==state.frame.id||state.high!==last.high
    const high=state.high
    if(high&&change){
      const ranges=state.ridge.map(p=>p[3]).sort((a,b)=>a-b)
      this.distance=clamp(ranges[Math.floor(ranges.length*.76)]*1.14,2550,21800)
    }
    if(!last||high!==last.high){
      if(high&&!this.fold.children.length&&this.renderer)mountains(this.fold,this.g,this.dark)
      this.ground.visible=!high
      this.fold.visible=high
      this.world.fog=new T.Fog(this.sky,high?Math.max(2400,this.distance*1.1):665,high?Math.max(11000,this.distance*3.2):1480)
      this.orbit.minDistance=high?800:65
      this.orbit.maxDistance=high?42000:1150
      if(this.renderer){
        this.light.castShadow=!high
        this.renderer.shadowMap.needsUpdate=!high
      }
    }
    if(high&&change)this.world.fog=new T.Fog(this.sky,Math.max(2400,this.distance*1.15),Math.max(10500,this.distance*2.7))
    if(reset||change){
      if(last&&high===last.high&&this.motion&&this.auto&&!reset){
        this.slide={start:performance.now(),prev:this.bearing}
      }else this.slide=null
      this.bearing=state.frame.yaw
      this.auto=true
      if(!this.slide)this.home(this.bearing)
    }
    this.invalidate()
  }
  home(yaw,top=false){
    const high=this.state.high
    const d=this.distance||10000
    const focus=dir(yaw,high?d*.43:188,high?d*.063:15)
    this.orbit.target.copy(focus)
    const p=dir(top?180:yaw+(high?124:125),top?2:high?d*.85:421,top?(high?d*1.62:629):high?d*.66:338)
    this.camera.position.copy(focus).add(p)
    this.orbit.update()
  }
  zoom(k){
    this.auto=false
    this.camera.position.sub(this.orbit.target).multiplyScalar(k).add(this.orbit.target)
    this.orbit.update()
    this.invalidate()
  }
  reset(top=false){
    this.slide=null;this.auto=!top;this.home(this.bearing,top);this.invalidate()
  }
  invalidate(){
    if(this.pending||this.dead)return
    this.pending=requestAnimationFrame(()=>{
      this.pending=0
      if(!this.state||this.dead)return
      if(this.slide&&this.auto){
        const p=clamp((performance.now()-this.slide.start)/460)
        this.home(angle(this.slide.prev,this.bearing,p*p*(3-2*p)))
        if(p===1)this.slide=null
      }
      this.draw()
    })
  }
  draw(){
    const {view,overlay,renderer,world,camera,g,state}=this
    const w=overlay.clientWidth,h=overlay.clientHeight
    const c=canvasPixels(overlay,w,h)
    if(!c)return
    const {frame,high,samples,selected,raise,ridge,span}=state
    camera.aspect=w/h;camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.hits=[]
    const put=v=>{
      const a=v.project(camera)
      return a.z>1||a.z< -1?null:[(1+a.x)*w/2,(1-a.y)*h/2]
    }
    if(renderer){
      if(this.width!==w||this.height!==h){
        this.width=w;this.height=h;renderer.setSize(w,h,false)
      }
      renderer.render(world,camera)
    }else{
      c.fillStyle='#314854';c.fillRect(0,0,w,h)
      const anchor=put(V(0,0,0)),u=put(V(1,0,0)),v=put(V(0,0,1))
      if(anchor&&u&&v&&this.tile.naturalWidth&&!high){
        c.save()
        c.transform(u[0]-anchor[0],u[1]-anchor[1],v[0]-anchor[0],v[1]-anchor[1],anchor[0],anchor[1])
        c.globalAlpha=.75
        c.drawImage(this.tile,-g.origin[0],-g.origin[1],1000,1000);c.restore()
      }
    }
    const base=g.origin[2]+raise
    const start=put(V(0,base,0))
    const end=(u,v,d)=>{
      const ray=pixelRay(g.fit,frame,u,v)
      return put(V(ray.x*d,base+ray.h*d,ray.z*d))
    }
    const distance=high?this.distance:410
    const fov=[start]
    for(let i=0;i<=32;i++)fov.push(end(i*60,540,distance))
    path(c,fov,'rgba(44,228,218,.17)',0,true)
    path(c,fov.slice(1),'#81fff4b0',1)
    for(const p of [fov[1],fov.at(-1)]){
      path(c,[start,p],'#083944aa',2.8)
      path(c,[start,p],'#7df7e6',1.35)
    }
    c.setLineDash([3,5]);path(c,[start,end(960,540,distance)],'#ffffffcc',1.25);c.setLineDash([])
    let aim,txt,tint
    if(high){
      const contour=[]
      for(let i=0;i<ridge.length;i++){
        const [u,v,yaw,r]=ridge[i]
        const ray=pixelRay(g.fit,frame,u,v)
        const xy=put(dir(yaw,r,base+r*Math.tan(ray.el*rad)))
        contour.push(xy)
        if(xy){
          this.hits.push({x:xy[0],y:xy[1],id:i})
          if(selected===i){aim=xy;txt=(r/1000).toFixed(1)+' km';tint=gold}
        }
      }
      for(let i=1;i<contour.length;i++){
        if(Math.abs(ridge[i][3]-ridge[i-1][3])>450)continue
        path(c,[contour[i-1],contour[i]],gold,2.5)
      }
      path(c,[start,aim],gold,1.7)
    }else{
      const target=samples[selected]
      const block=target.key==='cover'
      aim=put(V(target.x,target.h,target.z));tint=color[target.key]
      const [, , , ,t,level]=g.terrain.points[selected]
      const hit=put(V(target.x*t,level,target.z*t))
      path(c,[start,aim],'#0d2a3eb3',4)
      if(block){
        c.setLineDash([5,3]);path(c,[hit,aim],orange,2.5);c.setLineDash([])
        path(c,[start,hit],white,2)
        if(hit)dot(c,...hit,orange,false,4)
      }else path(c,[start,aim],tint,2.4)
      txt='R'+String(selected+1).padStart(3,'0')
      for(const p of samples){
        if(p.key==='out'&&p.id!==selected)continue
        const xy=put(V(p.x,p.h,p.z))
        if(!xy)continue
        this.hits.push({x:xy[0],y:xy[1],id:p.id})
        if(p.id!==selected)dot(c,...xy,color[p.key],false,3.6)
      }
    }
    if(aim){
      dot(c,...aim,tint,true,5)
      badge(c,txt,aim[0],aim[1]-26,ink,tint)
    }
    if(start){
      dot(c,...start,white,true,5.4)
      badge(c,'PTZ',start[0],start[1]+26)
    }
    const az=this.orbit.getAzimuthalAngle()
    c.save();c.translate(w-25,25)
    c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fillStyle='#102733cf';c.fill()
    c.rotate(az)
    path(c,[[0,-13],[4,4],[0,1],[-4,4]],'#f5fdff',1,true)
    c.restore()
    c.save();c.fillStyle='#0d2337bd';c.fillRect(0,h-20,w,20)
    c.font='600 10px system-ui';c.textBaseline='middle';c.fillStyle=white
    c.textAlign='left';c.fillText('©swisstopo',10,h-10)
    c.textAlign='right'
    c.fillText(wrap(frame.yaw).toFixed(1)+'°  ·  FOV '+span.toFixed(1)+'°',w-9,h-10)
    c.restore()
    this.overlay.dataset.ready='true'
  }
  dispose(){
    this.dead=true
    cancelAnimationFrame(this.pending)
    this.tile&&(this.tile.onload=null)
    this.overlay.onpointerup=this.overlay.onpointerdown=null
    this.orbit.dispose()
    this.light?.shadow.dispose()
    disposeGroup(this.world)
    this.renderer?.dispose();this.renderer?.forceContextLoss()
  }
}
