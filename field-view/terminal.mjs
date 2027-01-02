import * as T from 'three'
import {Parts,Surfaces} from './primitives.mjs'
import {crown} from './street-plan.mjs'
import {drape} from './terrain.mjs'

const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const middle=ring=>[0,1].map(k=>ring.reduce((v,p)=>v+p[k],0)/ring.length)
function relief(group,s,dark){
  const {x,z,w,h,rgb}=s.terrain,r=x+w-1,b=z+h-1
  const plane=drape(new T.PlaneGeometry(w-1,h-1,2*w-2,2*h-2),s,[x,z,r,b])
  const packed=atob(rgb)
  const colors=new Float32Array(packed.length)
  const tint=new T.Color()
  const paving=new T.Color(dark?0x253749:0x9aaab4)
  const turf=new T.Color(dark?0x324f4e:0x93ae83)
  for(let i=0;i<colors.length;i+=3){
    const R=packed.charCodeAt(i),G=packed.charCodeAt(i+1),B=packed.charCodeAt(i+2)
    const green=G>B+9&&R<G+13
    tint.setRGB(R/255,G/255,B/255,T.SRGBColorSpace)
    tint.lerp(green?turf:paving,dark?.87:.44)
    tint.toArray(colors,i)
  }
  plane.setAttribute('color',new T.BufferAttribute(colors,3))
  const ground=new T.Mesh(plane,new T.MeshStandardMaterial({vertexColors:true,roughness:1}))
  ground.rotation.x=-Math.PI/2
  ground.position.set((x+r)*.5,0,(z+b)*.5)
  ground.receiveShadow=true
  group.add(ground)
}

function finish(b,polygon,at,tall,dark,roof=false){
  const trim=dark?0x81a4bd:0x527083
  const sash=dark?0x4b7f8d:0x4e8292
  for(let i=0;i<4;i++){
    const a=polygon[i],p=polygon[(i+1)%4]
    const line=(l,r,width,y,h,tint)=>b.bar(tint,mix(a,p,l),mix(a,p,r),width,y,h)
    if(roof){
      line(0,1,.094,tall-.055,.085,trim)
      line(0,1,.12,at+.12,.21,0x266379)
      line(0,1,.07,at+.71,.03,trim)
      continue
    }
    line(0,1,.16,at+.32,.57,dark?0x63757a:0xada796)
    line(0,1,.09,tall-.24,.096,trim)
    for(let j=0;j<4;j++){
      const u=.058+j*.24
      if(i===3&&j===2){
        line(u,u+.176,.15,at+1.16,2.32,trim)
        line(u+.02,u+.16,.17,at+1.18,2.16,0x234154)
        line(u+.086,u+.093,.19,at+1.16,2.3,trim)
      }else{
        line(u,u+.15,.115,at+1.8,1.51,sash)
        line(u-.008,u+.158,.21,at+1.04,.085,trim)
        line(u+.071,u+.078,.136,at+1.8,1.55,trim)
      }
    }
  }
}

function boarding(b,skin,dark){
  const concrete=dark?0x718793:0xdad8cc
  const seat=dark?0xa99261:0xbe8851
  const steel=dark?0x97b0c1:0x596d76
  const west=[-23.06,5.72],east=[-15.15,4.35],end=[-17.93,-8.12]
  const pad=[west,east,end,[-25.37,-7.19]]
  skin.extrusion(steel,concrete,pad,.14,.356)
  skin.extrusion(steel,concrete,[[-28.63,-4.84],[-13.68,-7.39],[-14.36,-10.44],[-29.26,-7.94]],.15,.36)
  b.bar(0xe4b442,mix(east,end,.06),mix(east,end,.94),.19,.379,.035)
  b.bar(steel,mix(west,east,.02),mix(west,east,.98),.082,.371,.02)
  for(let j=0;j<5;j++)b.bar(0x94a3ac,mix(west,pad[3],j*.18),mix(east,end,j*.18),.022,.362,.008)
  for(const [x,z] of [[-25.8,-6.3],[-16.43,-8]]){
    b.at(x,.36,z,-.17)
    for(const a of [-.82,.82])b.box(steel,a,.26,0,.083,.52,.51)
    for(let n=0;n<3;n++){
      b.box(seat,0,.52,n*.155-.155,2.05,.074,.122)
      b.box(steel,0,.688+n*.134,-.24,2.04,.1,.054)
    }
    b.reset()
  }
  b.post(steel,-14.93,3.06,-6.8,.105,5.54)
  b.box(0x18668b,-14.93,3.2,-6.8,.17,.9,.78,-.18)
}

export function terminal(s,group,dark){
  const b=new Parts(group),skin=new Surfaces()
  const wall=dark?0x435669:0xcfd9df,top=dark?0x6e8896:0xf1f2ee
  const metal=dark?0x9fbdd2:0xa0afb3
  relief(group,s,dark)
  b.box(dark?0x203542:0xc1d0d2,0,-.51,0,s.span*7,.82,s.span*7)
  boarding(b,skin,dark)
  let count=0
  for(const item of s.buildings){
    const [high,poly,kind,low]=item
    const [x,z]=middle(poly)
    if(kind==='stem'){
      b.post(0x706350,x,(low+high)/2,z,.36,high-low)
    }else if(kind==='canopy')crown(b,skin,item,count++,dark)
    else if(kind==='column'){
      b.post(metal,x,(high+low)*.5,z,.233,high-low)
      b.box(dark?0x647686:0xb7ac97,x,.91,z,1.04,1.13,1.04,-.18)
      b.box(top,x,1.49,z,1.086,.064,1.086,-.18)
    }else{
      skin.extrusion(kind==='awning'?metal:wall,top,poly,low,high)
      if(!s.section)finish(b,poly,low,high,dark,kind==='awning')
    }
  }
  b.flush()
  skin.addTo(group)
}
