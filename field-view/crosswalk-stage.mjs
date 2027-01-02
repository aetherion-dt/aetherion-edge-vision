import {clearPosition} from './label-room.mjs'
import * as T from 'three'
import {OrbitControls} from '../motion-stage/assets/vendor/OrbitControls.js'
import {crosswalkModel} from './crosswalk-model.mjs'
import {Actors} from './actors.mjs'
import {V,Parts,disposeGroup} from './primitives.mjs'
import {BLOCK,clamp} from './sight.mjs'

export function frameSurface(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const dpr=Math.min(2,devicePixelRatio||1)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  const c=canvas.getContext('2d')
  c.setTransform(dpr,0,0,dpr,0,0)
  c.clearRect(0,0,w,h)
  return {c,w,h,dpr}
}
const point=p=>V(p.x,p.h,p.z)
export function tag(c,x,y,text,color,w,h,lift=25,shift=0,reserved){
  c.font='700 12px system-ui, sans-serif'
  const len=c.measureText(text).width+16
  let X=clamp(x+shift-len/2,6,w-len-6)
  let Y=clamp(y-lift-19,5,h-29)
  if(!Number.isFinite(x+y)||x<-15||x>w+15||y<0||y>h+15)return
  if(reserved){
    const pos=clearPosition([X,Y],[w,h],[len,22],reserved)
    if(!pos)return
    X=pos[0];Y=pos[1];reserved.push([X-5,Y-5,X+len+5,Y+27])
  }
  c.beginPath();c.moveTo(x,y);c.lineTo(X+len/2,Y+10)
  c.strokeStyle=color;c.lineWidth=1.6;c.stroke()
  c.beginPath();c.roundRect(X,Y,len,22,6);c.fillStyle=color;c.fill()
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff'
  c.fillText(text,X+len/2,Y+11)
}
function focus(c,x,y,r,clr){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  c.strokeStyle='#0f1a2ca6';c.lineWidth=4.5;c.stroke()
  c.strokeStyle=clr;c.lineWidth=2.5;c.stroke()
}

export function paintedImage(canvas,s,f,img,mode,written){
  const {c,w,h}=frameSurface(canvas)
  const {width,height,left,top,u,v}=f.crop
  const scale=Math.min(w/width,h/height),dx=(w-width*scale)/2,dy=(h-height*scale)/2
  c.fillStyle='#0e202c';c.fillRect(0,0,w,h)
  if(!img)return
  c.imageSmoothingQuality='high'
  c.drawImage(img,u,v,width,height,dx,dy,width*scale,height*scale)
  const q=mode==='compare'?f.baseline[0]?.slice(2):mode==='raw'?null:f.image
  if(!q)return
  const [x,y,b,a]=q
  const l=dx+(x-left)*scale,t=dy+(y-top)*scale,r=(b-x)*scale,d=(a-y)*scale
  const lost=!f.tracked&&mode==='track'
  if(lost)c.setLineDash([5,5])
  c.lineWidth=5;c.strokeStyle='#0d1e32b3';c.strokeRect(l-3,t-3,r+6,d+6)
  c.lineWidth=2.4;c.strokeStyle=lost?'#ffb664':mode==='compare'?'#ecccfb':'#63f3d3'
  c.strokeRect(l-3,t-3,r+6,d+6);c.setLineDash([])
  tag(c,l+r*.5,t-3,written,lost?'#a74009':mode==='compare'?'#754095':'#036e61',w,h,16)
}

function mapView(c,w,h,img,f,s,words){
  const width=51,depth=36
  const scale=Math.min(w/width,h/depth),x=v=>w*.5+scale*(v-5),z=v=>h*.5+scale*(v-4.5)
  c.fillStyle='#122733';c.fillRect(0,0,w,h)
  if(img)c.drawImage(img,x(-31),z(-40),76*scale,76*scale)
  c.fillStyle='#0a1f3366';c.fillRect(0,0,w,h)
  const p=f.target
  const line=(a,b,stroke,size=2)=>{
    c.beginPath();c.moveTo(x(a.x),z(a.z));c.lineTo(x(b.x),z(b.z))
    c.lineWidth=size;c.strokeStyle=stroke;c.stroke()
  }
  const route=s.tracks[0].samples
  c.lineCap='round'
  c.beginPath()
  for(const [,u,v] of route)c.lineTo(x(u),z(v))
  c.lineWidth=3;c.strokeStyle='#fff6be';c.stroke()
  for(const q of f.all)if(q!==p){
    c.save()
    c.translate(x(q.x),z(q.z));c.rotate(q.yaw*Math.PI/180)
    const a=Math.max(3,q.size[0]*scale),b=Math.max(3,q.size[1]*scale)
    c.fillStyle=q.kind==='person'?'#ffb950':'#d2ecf8'
    c.strokeStyle='#153644';c.lineWidth=1.25
    c.beginPath();c.roundRect(-a/2,-b/2,a,b,1.5)
    c.fill();c.stroke();c.restore()
  }
  for(const i of [0,1]){
    const cam=f.cameras[i],o=i?f.b:f.a
    const start='#60edd3'
    const color=i?'#80baff':start
    const cut={x:cam.x+(p.x-cam.x)*o.fraction,z:cam.z+(p.z-cam.z)*o.fraction}
    line(cam,cut,color,2.6)
    if(o.status===BLOCK){
      c.setLineDash([4,4]);line(cut,p,'#ff8746',3);c.setLineDash([])
      focus(c,x(cut.x),z(cut.z),4.5,'#ff9759')
    }
    tag(c,x(cam.x),z(cam.z),i?'B':'A',i?'#1f58a7':'#04786b',w,h,20)
  }
  tag(c,x(p.x),z(p.z),'R01','#102f43',w,h,29)
  focus(c,x(p.x),z(p.z),6,'#ffe385')
  c.fillStyle='#102632ed';c.beginPath();c.roundRect(7,7,92,24,6);c.fill()
  c.fillStyle='white';c.font='bold 11px system-ui';c.textAlign='left';c.textBaseline='middle'
  c.fillText(words(0),15,19)
  const length=5*scale
  c.fillStyle='#fff';c.fillRect(w-12-length,h-14,length,2)
  c.textAlign='right';c.fillText('5 m',w-12,h-25)
}

export function crossingStage(s,canvas,ink,dark,update){
  let r,mode='side',dirty=true,dead=false
  let active=false
  const photo=new Image()
  photo.onload=()=>{if(!dead)update()}
  photo.src='data:image/jpeg;base64,'+s.crossing.aerial
  try{r=new T.WebGLRenderer({canvas,antialias:true,alpha:false})}catch{}
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(36,1,.035,230)
  const orbit=new OrbitControls(cam,canvas)
  Object.assign(orbit,{enableDamping:false,minDistance:1.65,maxDistance:42,
    minPolarAngle:.075,maxPolarAngle:1.5,enablePan:false,rotateSpeed:.8,zoomSpeed:.94})
  const changed=()=>{if(!active&&!dead)update()}
  orbit.addEventListener('change',changed)
  const sun=new T.DirectionalLight(0xfff0d9,2.15)
  const hemi=new T.HemisphereLight(0xeaf7ff,0x92a5a2,1.98)
  scene.background=new T.Color(dark?0x162f42:0xdde9ed)
  scene.fog=new T.Fog(scene.background,23,71)
  scene.add(hemi,sun,sun.target)
  const fixed=new T.Group()
  const activeScene=new T.Group()
  scene.add(fixed,activeScene)
  if(r){
    r.setPixelRatio(Math.min(devicePixelRatio||1,1.85))
    r.shadowMap.enabled=true
    r.shadowMap.type=T.PCFShadowMap
    sun.castShadow=true
    sun.shadow.mapSize.set(1024,1024)
    sun.shadow.normalBias=.016;sun.shadow.bias=-.00013
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.8,far:47})
    sun.shadow.camera.updateProjectionMatrix()
    crosswalkModel(s,fixed,dark)
  }
  const humans=new Actors(activeScene,'tallinn')
  const trackMap=new Map(s.tracks.map(tr=>[tr.id,tr]))
  const annotation=new Parts(activeScene,76)
  function location(v,w,h){
    const pt=v.clone().project(cam)
    return [w*(.5+.5*pt.x),h*(.5-.5*pt.y)]
  }
  function draw(f,words){
    const {c,w,h}=frameSurface(ink)
    if(w<1||h<1)return
    canvas.hidden=mode==='map'||!r
    orbit.enabled=!!r&&mode==='side'
    if(!r||mode==='map')return mapView(c,w,h,photo.complete&&photo.naturalWidth?photo:null,f,s,words)
    active=true
    const target=point(f.target)
    const cameraB=point(f.cameras[1]),cameraA=point(f.cameras[0])
    if(w!==Number(canvas.dataset.w)||h!==Number(canvas.dataset.h)){
      r.setSize(w,h,false);canvas.dataset.w=w;canvas.dataset.h=h
    }
    cam.aspect=w/h
    if(mode==='rig'){
      cam.position.copy(cameraB)
      cam.fov=clamp(Math.atan2(1.52,cameraB.distanceTo(target))*360/Math.PI,6,33)
      cam.lookAt(target)
    }else{
      cam.fov=35.6
      const aim=target.clone().add(V(-1.24,.38,-1.04))
      if(dirty)cam.position.copy(aim).addScaledVector(V(6.12,4.64,-6.0),clamp(1.24/cam.aspect,1,1.39))
      else cam.position.add(aim.clone().sub(orbit.target))
      orbit.target.copy(aim);orbit.update()
      dirty=false
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    sun.target.position.copy(target);sun.position.copy(target).add(V(-9,19,3))
    humans.update(f,'R01',()=>true,trackMap,f.t)
    annotation.begin()
    const stop=cameraA.clone().lerp(target,f.a.fraction)
    if(mode==='side'){
      annotation.link(0x31e5d6,cameraA,stop,.034)
      if(f.a.status===BLOCK){
        annotation.ball(0xff713e,stop.x,stop.y,stop.z,.135)
        for(let q=0;q<1;q+=.116)annotation.link(0xff9966,
          stop.clone().lerp(target,q),stop.clone().lerp(target,Math.min(1,q+.064)),.044)
      }
      annotation.link(0x5e9cff,cameraB,target,.026)
    }
    annotation.flush()
    r.render(scene,cam)
    const [x,y]=location(target,w,h)
    const edge=location(target.clone().add(V(0,.39,0)),w,h)
    const span=clamp(Math.hypot(edge[0]-x,edge[1]-y)*1.82,8,h*.25)
    focus(c,x,y,span,'#ffcf77')
    if(mode==='side'){
      if(f.a.status===BLOCK){
        const [u,v]=location(stop,w,h)
        tag(c,u,v,words(f.a.owner==='S1'?1:2),'#a34212',w,h,clamp(h*.36,52,106),f.a.owner==='P06'?22:0)
        focus(c,u,v,5.8,'#ff8442')
      }
      tag(c,x,y-span*.68,'R01','#17374c',w,h,17,f.a.owner==='P06'?-31:0)
      for(const [source,color,text]of [[cameraA,'#006c67','A'],[cameraB,'#1c5cac','B']]){
        const pt=target.clone().lerp(source,.12)
        const [px,py]=location(pt,w,h)
        const v=[px-x,py-y],d=Math.hypot(...v)
        if(d<1)continue
        const q=Math.min(Math.abs(((v[0]<0?17:w-17)-x)/(v[0]||.01)),
          Math.abs(((v[1]<0?24:h-21)-y)/(v[1]||.01)))
        const X=clamp(x+q*v[0],20,w-20),Y=clamp(y+q*v[1],26,h-18)
        if(Math.hypot(X-x,Y-y)>span+25)tag(c,X,Y,text,color,w,h,-8)
      }
    }
    active=false
  }
  function reset(){
    dirty=true;update()
  }
  function turn(a,n,scale=1){
    if(!orbit.enabled)return
    const q=new T.Spherical().setFromVector3(cam.position.clone().sub(orbit.target))
    q.theta+=a;q.phi=clamp(q.phi+n,.075,1.5);q.radius=clamp(q.radius*scale,1.65,42)
    cam.position.setFromSpherical(q).add(orbit.target);orbit.update()
  }
  return {
    webgl:!!r,draw,reset,turn,
    change(v){mode=v;dirty=true;update()},
    dispose(){
      dead=true
      photo.onload=null;orbit.removeEventListener('change',changed);orbit.dispose()
      disposeGroup(scene);sun.shadow.dispose()
      r?.dispose();r?.forceContextLoss()
    }
  }
}
