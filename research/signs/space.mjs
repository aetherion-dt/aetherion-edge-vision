import * as T from '../../three.module.min.js'
import {bindOrbit} from '../../industry-range.mjs'
import {clamp,projection} from './model.mjs'

const point=(...xyz)=>new T.Vector3(...xyz)
const size=(p,n)=>p.clone().multiplyScalar(n)
const ink=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.76,...extra})
const flat=(color,extra)=>new T.MeshBasicMaterial({color,...extra})
const faces=[0,1,2,0,2,3]
function removeAll(group){
 const done=new Set()
 group.traverse(child=>{
  if(child.geometry&&!done.has(child.geometry)){child.geometry.dispose();done.add(child.geometry)}
  for(const material of [child.material].flat().filter(Boolean))if(!done.has(material)){
   material.map?.dispose()
   material.uniforms?.photo?.value.dispose()
   material.dispose()
   done.add(material)
  }
 })
 group.clear()
}
function mesh(root,geo,mat,position){
 const obj=new T.Mesh(geo,mat)
 obj.position.copy(position)
 root.add(obj)
 return obj
}
const box=(root,p,dx,dy,dz,m)=>mesh(root,new T.BoxGeometry(dx,dy,dz),m,p)
function edge(root,start,end,radius,m){
 const direction=end.clone().sub(start)
 const seg=mesh(root,new T.CylinderGeometry(radius,radius,direction.length(),10),m,start.clone().lerp(end,.5))
 seg.quaternion.setFromUnitVectors(point(0,1,0),direction.normalize())
 return seg
}
function stroke(root,v,m){
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(v),m))
}
function panelImage(photo,w,h,info){
 const tex=new T.Texture(photo)
 tex.colorSpace=T.SRGBColorSpace
 tex.needsUpdate=true
 const {f,left,right}=info
 // Projective texture: interpolate the 3D position, then divide by depth.
 // The original image is never used as a stretched rectangular map.
 return new T.ShaderMaterial({
  uniforms:{
   photo:{value:tex},bounds:{value:new T.Vector2(left/w,right/w)},
   focal:{value:new T.Vector2(f/w,f/h)}
  },side:T.DoubleSide,
  vertexShader:[
   'varying vec3 place;',
   'void main(){place=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'
  ].join('\n'),
  fragmentShader:[
   'varying vec3 place;',
   'uniform sampler2D photo;',
   'uniform vec2 bounds, focal;',
   'void main(){',
   ' vec2 uv=vec2(0.5)+place.xy*focal/(-place.z);',
   ' vec3 result=texture2D(photo,uv).rgb;',
   ' if(uv.x>=bounds.x && uv.x<=bounds.y){',
   '  float band=step(0.5,fract((uv.x+uv.y)*48.0));',
   '  result=mix(result,vec3(1.0,.22,.025),.30+band*.22);',
   ' }',
   ' gl_FragColor=vec4(result,1.);',
   ' #include <colorspace_fragment>',
   '}'
  ].join('\n')
 })
}

export function sightLines(canvas,disable){
 let renderer
 try{
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
  if(!context)return null
  renderer=new T.WebGLRenderer({canvas,context,antialias:true})
 }catch{return null}
 const scene=new T.Scene()
 const main=new T.Group()
 scene.add(main)
 const sun=new T.DirectionalLight(0xfff7e9,2.25)
 sun.position.set(-1.4,2.8,2.3)
 scene.add(new T.HemisphereLight(0xedf9ff,0xa6bdc8,1.85),sun)
 const camera=new T.PerspectiveCamera(36,1,.01,22)
 const signal=new AbortController()
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disable()},{once:true})
 let angle=1.03,pitch=.32,zoom=1,shiftX=0,shiftY=0,W,H,queued=0,focus=point(0,0,-.55),radius=.69
 function draw(){
  queued=0
  if(!canvas.clientWidth||!canvas.clientHeight)return
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w!==W||h!==H){
   W=w;H=h;renderer.setPixelRatio(Math.min(2,devicePixelRatio||1))
   renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const d=radius*zoom/Math.sin(T.MathUtils.degToRad(camera.fov*.5))*Math.max(1,1/camera.aspect)
  const at=focus.clone().add(point(Math.cos(angle)*shiftX,shiftY,-Math.sin(angle)*shiftX))
  camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(d).add(at)
  camera.lookAt(at)
  renderer.render(scene,camera)
 }
 function change(){if(!queued)queued=requestAnimationFrame(draw)}
 function reset(){angle=1.03;pitch=.32;zoom=1;shiftX=shiftY=0;change()}
 function rotate(dx,dy){angle-=dx*.009;pitch=clamp(pitch+dy*.008,.02,1.52);change()}
 function scale(f){zoom=clamp(zoom*f,.37,2.1);change()}
 bindOrbit(canvas,signal.signal,{
  reset,rotate,zoom:scale,pan(dx,dy){
   shiftX=clamp(shiftX-dx*.002*zoom,-.85,.85)
   shiftY=clamp(shiftY+dy*.002*zoom,-.6,.6)
   change()
  }
 })
 new ResizeObserver(change).observe(canvas)
 let memo,mutable
 function rebuild(image,w,h,quad,info,dark){
  removeAll(main)
  const points=projection(quad,w,h).map(v=>point(...v))
  focus=point(0,0,-.54)
  radius=w>h?.63:.755
  scene.background=new T.Color(dark?0x132633:0xe4eff3)
  const floor=Math.min(-.34,Math.min(...points.map(p=>p.y))-.1)
  const grid=new T.GridHelper(6,60,dark?0x3d6174:0x9cb5c4,dark?0x2b4153:0xcbdde6)
  grid.position.y=floor
  main.add(grid)
  const shade=ink(0x203946),accent=flat(0x00dfbd),metal=ink(0x426174)
  const lens=point(0,0,0)
  box(main,point(0,0,.073),.143,.090,.074,shade)
  box(main,point(.026,.049,.072),.042,.013,.03,metal)
  box(main,point(0,.004,.112),.11,.063,.004,flat(0x068e88))
  edge(main,point(0,0,.05),lens,.037,metal)
  edge(main,point(0,0,.002),point(0,0,-.003),.029,accent)
  edge(main,point(0,-.042,.075),point(0,floor,.075),.008,metal)
  for(let i=0;i<3;i++){
   const theta=Math.PI*2*i/3
   edge(main,point(0,floor*.53,.075),point(Math.cos(theta)*.09,floor,.075+Math.sin(theta)*.09),.005,shade)
  }
  const surface=new T.BufferGeometry().setFromPoints(points)
  surface.setIndex(faces)
  const picture=panelImage(image,w,h,info)
  mesh(main,surface,picture,point())
  const strokeMaterial=new T.LineBasicMaterial({color:dark?0x8be9dd:0x047e73,transparent:true,opacity:.62})
  for(let i=0;i<4;i++){
   const p=points[i],q=points[(i+1)%4]
   edge(main,p,q,.0085,shade)
   mesh(main,new T.SphereGeometry(.012,14,10),accent,p)
   stroke(main,[lens,p],strokeMaterial)
  }
  for(let s of [.15,.85]){
   const p=points[3].clone().lerp(points[2],s)
   edge(main,p,point(p.x,floor,p.z),.011,shade)
  }
  const footprint=points.map(p=>point(p.x,floor+.001,p.z))
  edge(main,footprint[2],footprint[3],.01,metal)
  const shadeBand=new T.Group()
  main.add(shadeBand)
  mutable={picture,points,shadeBand,floor,origin:lens}
 }
 function show(image,w,h,quad,info,dark){
  if(!memo||memo.img!==image||memo.quad!==quad||memo.dark!==dark){
   rebuild(image,w,h,quad,info,dark)
   memo={img:image,quad,dark}
  }
  const {picture,points,shadeBand,floor,origin}=mutable
  const {left,right,center,depth,f}=info
  picture.uniforms.bounds.value.set(left/w,right/w)
  removeAll(shadeBand)
  const rust=ink(0xe26731),white=flat(0xffefcb),rim=ink(0x853d24)
  const x=(center-w*.5)/f*depth
  const high=Math.max(.22,depth*h*.5/f+.016)
  box(shadeBand,point(x,(high+floor)*.5,-depth),.072,high-floor,.008,rust)
  box(shadeBand,point(x,high,-depth),.078,.009,.016,rim)
  box(shadeBand,point(x,floor+.006,-depth),.102,.012,.063,rim)
  for(let i=0;i<2;i++)box(shadeBand,point(x,high-.025-i*.022,-depth),.073,.01,.009,white)
  const ok=new T.LineBasicMaterial({color:dark?0x00f4ca:0x008c79})
  const stop=new T.LineBasicMaterial({color:dark?0xffbc68:0xd95b18})
  const blocked=new T.LineDashedMaterial({color:dark?0xffab84:0xb64b0d,dashSize:.018,gapSize:.012})
  for(let k=0;k<=10;k++){
   const p=points[0].clone().lerp(points[3],.50).lerp(points[1].clone().lerp(points[2],.50),k/10)
   const co=size(p,depth/-p.z)
   if(Math.abs(co.x-x)>.036){
    stroke(shadeBand,[origin,p],ok)
   }else{
    stroke(shadeBand,[origin,co],stop)
    const line=new T.Line(new T.BufferGeometry().setFromPoints([co,p]),blocked)
    line.computeLineDistances()
    shadeBand.add(line)
   }
  }
  change()
 }
 function action(key){
  if(key==='home')reset()
  if(key==='top'){angle=.01;pitch=1.5;zoom=1;shiftX=shiftY=0;change()}
  if(key==='plus')scale(.82)
  if(key==='minus')scale(1/.82)
  if(key==='left')rotate(-36,0)
  if(key==='right')rotate(36,0)
 }
 return {show,action}
}
