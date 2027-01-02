import * as T from 'three'
import {Parts,V} from './primitives.mjs'

export const caseColor=0x057f80
export const three=p=>V(-p[1],p[2],-p[0])
const centre=[[-28,-.04],[-15,-.04],[-8,-.025],[0,-.012],[6,-.025],[12,-.038],[20,-.061],[28,-.059],[36,-.046],[44,-.06],[52,-.081],[59,-.12],[66,-.135],[76,-.125],[90,-.1],[99,-.11]]
const edge=[[-30,.61],[-12,.4],[-10.25,.32],[-8,.22],[-5.5,.14],[-4.52,.1],[-4.43,.005],[-3,-.02],[-1,-.007],[1.8,.012],[2,.09],[4.8,.03],[5,-.02],[10,-.13],[20,-.28],[35,-.48]]
function interp(t,a){
  if(t<=a[0][0])return a[0][1]
  for(let i=1;i<a.length;i++){
    const [x,y]=a[i]
    if(t<=x){
      const [u,v]=a[i-1]
      return v+(y-v)*(t-u)/(x-u)
    }
  }
  return a.at(-1)[1]
}
export function terrain(x,y){
  return interp(x,centre)+interp(y,edge)-(y< -4.48&&x<6?Math.min(.115,Math.max(0,(6-x)*.022)):0)
}
export function bikeEdge(x){
  return interp(x,[[-17,-2.12],[4,-2.03],[11,-1.7],[31,-1.73],[48,-1.88],[53,-1.64],[63,-1.16],[96,-1.24]])
}
const grove=[
 [17.9,-5.5,7],[27.5,-6,5.6],[37.9,-6,6.8],[57.4,-6,7.4],[67.5,-5.9,7],[77.1,-6.1,6.1],[87.5,-5.9,7.2],
 [17.7,3.3,5.5],[27.6,3.2,5.2],[37.9,3.2,5.5],[47.4,3.2,6.2],[57.7,3.3,6.1],[67.5,3.3,6.7],[77.5,3.3,5.8],[87.5,3.5,5.8]
]
function strip(group,color,lo,hi,start=-19,end=94,h=.0,base=false){
  const rows=Math.ceil((end-start)*1.5),points=[],indices=[]
  for(let i=0;i<=rows;i++){
    const x=start+(end-start)*i/rows
    for(const y of [lo,hi]){
      const u=typeof y==='function'?y(x):y
      points.push(-u,terrain(x,u)+h,-x)
    }
    if(i<rows){
      const a=2*i
      indices.push(a,a+2,a+1,a+2,a+3,a+1)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.93,
    polygonOffset:!base,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const object=new T.Mesh(geometry,material)
  object.receiveShadow=true
  group.add(object)
  return object
}

export function roadSection(group,dark){
  const curb=dark?0x586472:0xcbd4db
  const asphalt=dark?0x2a3543:0xbac6cf
  const lane=dark?0x344757:0xcdd8df
  const walk=dark?0x394959:0xe4eaee
  const median=dark?0x264244:0xbbd2d0
  const rail=dark?0x6c7d86:0x8e9fac
  const ink=dark?0xa3b6c8:0xfafcff
  const fill=new T.Group()
  group.add(fill)
  const concrete=dark?0x243341:0xd7e1e6
  for(const [a,b,c] of [[-33,-4.52,walk],[-4.52,-4.43,curb],[-4.43,bikeEdge,lane],[bikeEdge,1.8,asphalt],[1.8,2,curb],
    [2,4.8,median],[4.8,5,curb],[5,11.7,median],[11.7,12.7,curb],[12.7,15.3,median],[15.3,20.7,asphalt],[20.7,32,walk]]){
    strip(fill,c,a,b,-22,98,-.01,true)
  }
  strip(fill,ink,x=>bikeEdge(x)-.08,x=>bikeEdge(x)+.08,10.9,97,.008)
  for(let x=-15;x<8;x+=1.1)strip(fill,ink,s=>bikeEdge(s)-.067,s=>bikeEdge(s)+.067,x,x+.58,.01)
  strip(fill,ink,-2.03,1.85,3.9,4.32,.015)
  const p=new Parts(group)
  for(const z of [6.12,7.54,9.07,10.49])strip(fill,rail,z-.06,z+.06,-19,93,.022)
  for(const x of [1.4,8.18])for(const y of [-5.22,2.94]){
    p.post(rail,-y,1.493,-x,.088,3.2)
    p.soft(dark?0x8294a3:0x7e909c,-y,2.926,-x,.19,.51,.205)
  }
  for(const x of [[15,39],[54,68]]){
    const l=x[1]-x[0]
    p.soft(median,6,.37,-x[0]-l*.5,2.56,.62,l)
    p.soft(dark?0x36544e:0xb1cdc8,3.27,.292,-x[0]-l*.5,2.08,.52,l)
  }
  for(const [x,y,h]of grove){
    const color=dark?0x345051:0xbbcfd3
    p.post(rail,-y,1.69,-x,.17,3.55)
    for(let j=0;j<4;j++){
      const angle=j*2.184+x
      p.ball(j===0?median:color,-y+.65*Math.cos(angle),h*.614+.25*j,-x+.52*Math.sin(angle),
        2.04,h*(j===1?.521:.397),2.16)
    }
  }
  for(const [u,v]of [[-19,1],[8,17]]){
    p.box(rail,-1.96,.57,-(u+v)*.5,.087,.08,v-u)
    p.box(rail,-1.96,.88,-(u+v)*.5,.103,.09,v-u)
    for(let i=u;i<v;i+=1.4)p.post(rail,-1.96,.45,-i,.08,.89)
  }
  // Rounded bike symbols in the measured lane.
  for(const x of [8,45,71]){
    const y=(-4.45+bikeEdge(x))*.5
    const h=terrain(x,y)+.035
    for(const e of [-.5,.5]){
      for(let j=0;j<14;j++){
        const pt=b=>V(-y+.154*Math.sin(b),h,-x+e+.21*Math.cos(b))
        p.link(ink,pt(j*Math.PI/7),pt((j+1)*Math.PI/7),.037)
      }
    }
    p.box(ink,-y,h,-x,.043,.024,.8)
    p.box(ink,-y,h,-x-.32,.46,.02,.073)
  }
  p.flush()
  const fronts=new T.Group(),b=new Parts(fronts)
  group.add(fronts)
  for(const sign of [1,-1]){
    const start=sign>0?1.5:-5,end=sign>0?91:59
    const sections=sign>0?5:4
    for(let j=0;j<sections;j++){
      const length=(end-start)/sections
      const x=start+length*(j+.5)
      const side=sign>0?10.33+x*.012:-(25.28-x*.012)
      const h=sign>0?[11.3,13.5,11.8,10.6,12.7][j]:14.8
      b.box(concrete,side+sign*3.55,h*.48,-x,7.1,h,length-.12)
      for(let level=0;level<h-1.32;level+=3.08){
        b.box(walk,side-sign*.057,level+.43,-x,.17,.194,length-.16)
        for(let a=0;a<6;a++){
          const z=length*(a-2.5)/6-x
          b.box(curb,side-sign*.042,level+2,-z-2*x,.09,1.68,1.12)
        }
      }
    }
  }
  b.flush()
  fronts.traverse(a=>{a.castShadow=false})
  return {fronts}
}
