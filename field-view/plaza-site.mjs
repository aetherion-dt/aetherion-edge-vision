import * as T from 'three'
import {Parts,Surfaces,V} from './primitives.mjs'
import {fixtures} from './plaza.mjs'
import {rad} from './sight.mjs'

const graphite=0x283d4a,slate=0x455d68,alloy=0xb8c5c9,cream=0xfbf8ee
const rubber=0x25303c,glass=0x235267,red=0xbf4138,sun=0xffc04b
const seedOf=x=>{
  let n=x|0
  return ()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296
}

export function slope(d,width,length,x,z,y,material){
  const geo=new T.PlaneGeometry(width,length)
  geo.rotateX(-Math.PI*.5)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const u=x+p.getX(i),v=z+p.getZ(i)
    p.setXYZ(i,u,y+d.plane[0]*u+d.plane[1]*v+d.plane[2],v)
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo,material)
}
function ground(model,root,dark,ready) {
  const {d,height}=model
  const [x,z,r,b]=d.bounds
  const width=r-x,length=b-z
  const c=(r+x)*.5,f=(b+z)*.5
  const image=new T.TextureLoader().load('data:image/jpeg;base64,'+d.texture,ready)
  image.colorSpace=T.SRGBColorSpace
  image.anisotropy=4
  const tile=slope(d,width,length,c,f,0,new T.MeshStandardMaterial({
    map:image,roughness:.96,color:dark?0x829ba9:0xf7f9fb
  }))
  tile.receiveShadow=true;root.add(tile)
  // Paving seams add scale. The underlying colour comes from ground returns.
  const stone=new Surfaces()
  const ledge=(x,z)=>[x,height(x,z)+.005,z]
  for(let i=0;i<112;i++){
    const x0=x+i*width/112
    stone.quad(0x847f74,ledge(x0,z),ledge(x0+.011,z),ledge(x0+.011,b),ledge(x0,b))
  }
  for(let i=0;i<80;i++){
    const z0=z+i*length/80
    stone.quad(0x918f82,ledge(x,z0),ledge(x,z0+.012),ledge(r,z0+.012),ledge(r,z0))
  }
  const paving=stone.addTo(root,false)
  paving.material.transparent=true
  paving.material.opacity=.38
  paving.material.depthWrite=false
  const edge=new Surfaces()
  const ring=[[x,z],[x,b],[r,b],[r,z]]
  ring.forEach(([u,v],i)=>{
    const [w,t]=ring[(i+1)%4]
    const h=height(u,v),k=height(w,t)
    edge.quad(dark?0x1c3546:0x8298a2,[u,h,v],[w,k,t],[w,-1.48,t],[u,-1.48,v])
    edge.quad(dark?0x415969:0xb6ccd2,[u,h,v],[w,k,t],[w,k-.18,t],[u,h-.18,v])
  })
  edge.addTo(root,false)
}
function pocket(b,body,cx,base,cz,w,d,angle) {
  b.at(cx,base,cz,angle)
  b.soft(body,0,.34,0,w,.61,d)
  b.box(0x74593a,0,.649,0,w*.91,.055,d*.88)
  for(let i=-2;i<=2;i++){
    b.box(alloy,i*w/5,.35,d/2+.015,.021,.57,.02)
    b.box(alloy,i*w/5,.35,-d/2-.015,.021,.57,.02)
  }
  b.reset()
}

function palm(b,s,t,base,random){
  const {x,z,top}=t
  const crown=base+top-1.2
  pocket(b,0x9b9385,x,base,z,1.42,1.35,.14)
  b.post(0x79533b,x,(base+crown)/2,z,.287,crown-base)
  for(let i=0;i<10;i++)b.post(0x956c48,x,base+.84+i*(crown-base-.84)/10,z,.303,.067)
  for(let j=0;j<21;j++){
    const angle=j*2.398,r=1.17+random()*1.23
    const a=Math.sin(angle),c=Math.cos(angle)
    const height=.68+random()*.87
    const sag=r>1.7?.36+random()*.56:random()*.38-.74
    const offset=.06*random()
    const point=(u,w=0,y=0)=>[
      x+r*u*c-w*a,
      crown+Math.sin(Math.PI*u*.9)*height-u*sag+y+offset,
      z+r*u*a+w*c]
    const color=[0x689142,0x799a46,0x94ac54,0x48713d,0x4f8340][j%5]
    for(let i=0;i<13;i++){
      const u=i/13,v=(i+1)/13,w=.28*Math.sin(.18+u*Math.PI)
      s.quad(0x789c4e,point(u,-.032),point(v,-.026),point(v,.026),point(u,.032))
      for(const dir of [-1,1]){
        s.tri(color,point(u),point(v+.012),point(v+.038,w*dir,-.16))
      }
    }
  }
}

function woodland(b,s,t,base,random,style){
  const {x,z,top}=t
  const tint=style%3===0?[0x71a05a,0x588757,0x689555,0x89ad5f]:[0x6b913f,0x81a544,0x92b457,0x5a813e]
  b.post(0x69513a,x,base+2.38,z,.5,4.76)
  b.post(0x534a39,x,base+.14,z,.72,.26)
  const crown=V(x,base+3.73,z)
  for(let i=0;i<9;i++){
    const a=2.4*i,l=.62+random()*1.68
    const branch=V(x+l*Math.sin(a),base+4.37+random()*1.68,z+l*Math.cos(a))
    b.link(0x745943,crown,branch,.19)
  }
  const ball=new T.IcosahedronGeometry(1,0).attributes.position
  const clump=(col,u,h,v,r,g,w)=>{
    const vertex=i=>[u+ball.getX(i)*r,h+ball.getY(i)*g,v+ball.getZ(i)*w]
    for(let j=0;j<ball.count;j+=3)s.tri(col,vertex(j),vertex(j+1),vertex(j+2))
  }
  for(const [lo,hi,poly] of t.layers){
    const y=base+(hi+lo)*.5
    const tone=tint[Math.min(3,Math.floor((y-base)/top*3))]
    const ring=poly.map(([u,v])=>[x+(u-x)*.88,z+(v-z)*.88])
    s.extrusion(tone,tone,ring,base+lo+.13,base+hi-.12)
    for(let j=0;j<poly.length;j++){
      const a=poly[j],p=poly[(j+1)%poly.length]
      const n=Math.ceil(Math.hypot(a[0]-p[0],a[1]-p[1])/.86)
      for(let k=0;k<n;k++){
        const f=k/n
        const u=x+((1-f)*a[0]+f*p[0]-x)*.87
        const v=z+((1-f)*a[1]+f*p[1]-z)*.87
        const r=.63+random()*.52
        clump(tint[Math.floor(random()*4)],u,y+random()*.6-.35,v,r,r+.05,r*.94)
        clump(tint[Math.floor(random()*3)],u+.42,y+.46,v-.26,r*.66,.64,r*.7)
      }
    }
    if(hi===top)clump(tint[2],x,y,z,1.91,.75,1.86)
  }
}
function tyres(b,x0,z0,r,w=.21) {
  for(const side of [-1,1]){
    const a=V(x0*side,r,z0)
    const span=l=>V((x0+l)*side,r,z0)
    b.link(rubber,a,span(w),r*2,'tube')
    b.link(alloy,span(w),span(w+.032),r*1.23,'tube')
    b.link(slate,span(w+.03),span(w+.048),r*.67,'tube')
  }
}
function food(b) {
  b.box(graphite,0,.51,0,2.4,.42,6.96)
  tyres(b,.95,-2.33,.44,.28);tyres(b,.95,2.38,.44,.28)
  b.soft(0xbe3d35,0,1.78,-.8,2.51,2.34,5.42)
  b.box(0xf5e9d9,0,2.94,-.8,2.42,.06,5.25)
  b.box(red,0,3.055,-.14,1.47,.25,2.3)
  b.soft(0xa83031,0,1.44,2.52,2.4,1.96,2.02)
  b.box(glass,0,1.93,2.56,2.42,.67,1.96)
  b.soft(red,0,2.51,2.53,2.43,.28,2.03)
  b.box(slate,0,.79,3.55,1.58,.43,.073)
  for(const side of [-1,1]){
    b.box(cream,side*.98,.96,3.56,.39,.24,.072)
    b.box(graphite,1.26*side,1.89,-.89,.079,1.02,3.83)
    b.box(cream,1.49*side,1.36,-.89,.48,.105,3.88)
    b.box(red,1.61*side,2.47,-.89,.77,.084,4.07)
    b.box(cream,1.98*side,2.44,-.89,.05,.105,4.07)
  }
}

function booth(b,w,d,style) {
  b.box(cream,0,1.28,0,w,2.59,d)
  b.box(style,0,2.66,0,w+.1,.17,d+.12)
  for(let i=-1;i<=1;i++)b.box(0x568298,i*w/3,1.49,-d*.501,w*.262,1.13,.06)
  b.box(graphite,-w*.503,1.21,0,.08,2.28,d*.26)
}
function pavilion(b,w,d) {
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      b.box(graphite,i*w/4.1,2.59,side*(d/2-.17),.15,5.18,.15)
    }
  }
  b.box(0x162d3c,0,.17,0,w,.3,d)
  for(let i=-2;i<=2;i++){
    b.box(i===0?sun:graphite,i*w/5,1.57,-d*.416,w/5-.07,2.62,.4)
    b.box(i%2===0?sun:graphite,i*w/5,3.42,-.29,w/5-.08,1.33,d-.7)
    b.box(graphite,i*w/5,3.42,d*.443,w/5-.09,.88,.24)
  }
  b.box(0x293b49,0,4.21,0,w,.29,d)
  for(const side of [-1,1]){
    b.box(sun,0,5.32,side*d*.48,w,.11,.085)
    for(let i=-5;i<=5;i++)b.box(graphite,w*i/10.5,4.8,side*d*.48,.052,1.13,.052)
    b.box(alloy,0,4.91,side*d*.48,w,.033,.034)
  }
  b.box(graphite,0,1.02,1.55,w*.71,1.26,.57)
  b.box(0xffd481,0,1.69,1.55,w*.712,.085,.61)
  b.box(sun,0,2.69,0,w,.075,d)
}
function stairs(b) {
  for(let i=0;i<16;i++)b.box(graphite,0,.09+i*.17,2.81-i*.355,1.34,.13,.39)
  for(const side of [-.66,.66]){
    b.link(alloy,V(side,.93,2.91),V(side,3.67,-2.54),.094)
    for(let i=0;i<16;i+=3)b.post(alloy,side,.55+i*.17,2.81-i*.355,.06,.9)
  }
}
function bench(b,x,z,angle) {
  b.at(x,0,z,angle)
  b.box(0x93664c,0,.96,0,.84,.105,2.45)
  for(const side of [-1,1]){
    b.box(0xb58c6e,side*.81,.52,0,.32,.103,2.43)
    for(const end of [-.89,.89]){
      b.box(slate,side*.81,.29,end,.066,.56,.09)
      b.box(graphite,side*.247,.47,end,.064,.89,.091)
    }
  }
  b.reset()
}
function van(b){
  tyres(b,.67,-1.1,.33);tyres(b,.67,1.13,.33)
  b.soft(cream,0,.85,0,1.84,.97,3.62)
  b.soft(cream,0,1.46,.33,1.86,.54,2.94)
  b.box(glass,0,1.41,-.68,1.87,.53,1.06)
}
export function plazaSite(model,root,dark,ready){
  const {d,height}=model
  const set=new Parts(root),s=new Surfaces()
  ground(model,root,dark,ready)
  for(const [i,t]of d.trees.entries()){
    const r=seedOf(i*11867+733)
    if(t.tag==='palm')palm(set,s,t,height(t.x,t.z),r)
    else woodland(set,s,t,height(t.x,t.z),r,i)
  }
  for(const [id,x,z,w,l,yaw]of fixtures){
    set.at(x,height(x,z),z,yaw*rad)
    if(id==='truck')food(set)
    else if(id==='stage')pavilion(set,w,l)
    else if(id==='stair')stairs(set)
    else if(id==='van')van(set)
    else if(id==='booth'||id==='tent')booth(set,w,l,id==='booth'?0x527a94:0xbc5544)
    else{
      set.soft(0x76837f,0,.38,0,w,.7,l)
      for(let j=0;j<25;j++){
        set.ball(j%4?0xf6cc44:0xb99c23,(j%8-3.5)*w/9,.73+Math.sin(j)*.09,(Math.floor(j/8)-1)*.32,.44)
      }
    }
    set.reset()
  }
  for(let i=0;i<3;i++)bench(set,7.14+i*2.08,-6.41+i*.81,.37)
  for(const [x,z]of [[-2.6,10.36],[-.52,-7.23],[7.17,10.84]]){
    const base=height(x,z)
    set.soft(0xff862d,x,base+.493,z,.58,.944,.65)
    set.soft(0xffb438,x,base+.98,z,.62,.083,.73)
    set.box(0x763e29,x-.29,base+.8,z,.035,.06,.24)
  }
  set.flush()
  s.addTo(root)
}

export function forklift(b,lift,floor) {
  const {x,z,yaw}=lift
  const ink=0x263340
  b.at(x,floor,z,yaw*rad)
  b.soft(0xc23728,-.45,.69,.01,2.12,.63,3.34)
  b.soft(0xe7492d,-.76,1.14,.66,1.54,.59,1.96)
  b.soft(red,-.44,1.13,1.33,1.88,.72,.69)
  b.box(ink,-1.04,1.47,.82,.84,.057,.67)
  b.box(cream,-.94,1.51,.73,.35,.041,.41)
  b.box(glass,0,1.71,0,1.08,1.41,1.2)
  for(const i of [-1,1]){
    for(const j of [-1,1])b.box(ink,i*.53,1.76,j*.57,.064,1.4,.069)
    b.box(ink,i*.55,1.27,0,.071,.109,1.21)
  }
  b.soft(alloy,0,2.421,0,1.19,.097,1.24)
  for(let i=0;i<5;i++)b.box(0x466172,(i-2)*.18,2.48,-.09,.114,.04,.61)
  b.post(graphite,.51,2.57,.46,.046,.25)
  b.lampAt(0xffae29,.51,2.74,.46,.14,.153,.14)
  for(const i of [-1,1])for(const k of [-1.09,1.01]){
    const side=i*.93-.5
    const at=d=>V(side+i*d,.45,k)
    b.link(rubber,at(-.125),at(.28),.92,'tube')
    b.link(0x91a4aa,at(.27),at(.301),.55,'tube')
    b.link(ink,at(.297),at(.315),.22,'tube')
  }
  b.link(ink,V(-.79,1.74,1.1),V(-.79,1.33,-1.89),.27,'block',.36)
  b.link(alloy,V(-.81,1.38,.44),V(-.8,1.11,-1.74),.17)
  b.box(ink,-.67,1.13,-1.84,2.28,.18,.17)
  for(const i of [-1,1]){
    b.box(ink,-.67+.71*i,.77,-1.95,.161,1.43,.147)
    b.box(alloy,-.67+.71*i,.231,-2.53,.145,.068,1.17)
  }
  b.reset()
}

export function drone(b,p,time,size=1){
  const {x,z,h,yaw,tilt}=p
  const k=size
  b.at(x,h,z,yaw*rad)
  b.soft(cream,0,0,0,.35*k,.22*k,.54*k)
  b.box(graphite,0,0,.24*k,.294*k,.099*k,.145*k)
  b.box(0x21938c,0,.112*k,-.12*k,.28*k,.032*k,.08*k)
  for(const i of [-1,1])for(const j of [-1,1]){
    const a=V(.35*i*k,.026*k,.349*j*k)
    b.link(slate,V(0,0,0),a,.085*k)
    b.link(graphite,a,V(a.x,.11*k,a.z),.117*k)
    const phase=time*6+i*j
    const axis=V(.207*k*Math.cos(phase),0,.207*k*Math.sin(phase))
    b.link(rubber,V(a.x,.126*k,a.z).add(axis),V(a.x,.126*k,a.z).sub(axis),.032*k)
    b.lampAt(j<0?0xc1fdfa:0xff725f,a.x,.011*k,a.z,.072*k,.041*k,.072*k)
    b.link(graphite,a,V(a.x,.031*k-.295*k,a.z*.74),.037*k)
  }
  b.soft(slate,0,-.169*k,-.13*k,.244*k,.189*k,.195*k)
  b.link(glass,V(0,-.143*k,-.151*k),V(0,(-.144-Math.sin(tilt*rad)*.141)*k,-.28*k),.144*k)
  b.reset()
}
export function lidar(d){
  const {points,raw}=d.lidar,bytes=atob(raw)
  if(bytes.length!==points*9)throw new Error('Bad point count')
  const buf=new ArrayBuffer(bytes.length)
  const data=new DataView(buf)
  const pos=new Float32Array(3*points)
  const col=new Float32Array(3*points)
  for(let i=0;i<bytes.length;i++)data.setUint8(i,bytes.charCodeAt(i))
  const linear=Float32Array.from({length:256},(_,n)=>{
    const u=n/255
    return u<.04045?u/12.92:((u+.055)/1.055)**2.4
  })
  for(let k=0;k<points;k++){
    const i=k*9,n=3*k
    pos[n]=data.getInt16(i,true)/100
    pos[n+1]=data.getInt16(i+4,true)/100
    pos[n+2]=data.getInt16(i+2,true)/100
    for(let j=0;j<3;j++)col[n+j]=linear[data.getUint8(i+6+j)]
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('color',new T.BufferAttribute(col,3))
  return new T.Points(g,new T.PointsMaterial({vertexColors:true,size:.366,sizeAttenuation:true}))
}
