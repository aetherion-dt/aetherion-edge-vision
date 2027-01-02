import * as T from 'three'
import {Parts,Surfaces,V} from './primitives.mjs'

const mix=(a,b,t)=>a.map((u,i)=>u+(b[i]-u)*t)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mean=points=>[0,1].map(j=>points.reduce((s,x)=>s+x[j],0)/points.length)

export function crown(b,skin,row,i,dark){
  const [high,poly,,low]=row
  const mid=mean(poly)
  const olive=i%2===0
  const shades=dark
    ?olive?[0x386e59,0x528765,0x33735b]:[0x395d56,0x4a7360,0x3b6655]
    :olive?[0x7da55e,0x9fbf67,0x789854]:[0x548478,0x79a063,0x628960]
  const upper=poly.map(p=>mix(mid,p,.7))
  const inner=poly.map(p=>mix(mid,p,.48))
  const h=(high+low)/2
  const v=(a,y)=>[a[0],y,a[1]]
  for(let j=0;j<poly.length;j++){
    const k=(j+1)%poly.length
    const tint=shades[j%3]
    skin.quad(tint,v(inner[j],low),v(poly[j],h),v(poly[k],h),v(inner[k],low))
    skin.quad(shades[(j+2)%3],v(poly[j],h),v(upper[j],high+.34),v(upper[k],high+.34),v(poly[k],h))
    skin.tri(shades[(j+1)%3],v(upper[j],high+.34),v(mid,high+.81),v(upper[k],high+.34))
    const [x,z]=mix(mid,poly[j],.62)
    if(j%3===0)b.link(0x715f46,V(mid[0],low-.84,mid[1]),V(x,h+.19,z),.13)
    b.ball(shades[(j+1)%3],x,h+.38+.11*(j%4),z,1.7,1.78,1.6)
  }
  skin.roof(shades[0],inner,low)
}
function amenity(b,type,a,c,width,y){
  const grey=0x788996
  if(type==='hedge')b.bar(0x537457,a,c,width,y/2,y)
  if(type==='fence'){
    const n=Math.ceil(distance(a,c)/1.45)
    const ratio=1/n
    for(let i=0;i<n;i++){
      const p=mix(a,c,i*ratio)
      b.post(grey,p[0],y/2,p[1],.055,y)
    }
    b.bar(grey,a,c,width,y,.062)
    b.bar(0x89a5ae,a,c,.058,y*.5,.062)
    b.bar(0xa2b0af,a,c,.16,.09,.17)
  }
  if(type==='light'){
    b.post(grey,a[0],y/2,a[1],width,y)
    b.post(0x506572,a[0],.27,a[1],.24,.54)
    b.link(grey,V(a[0],y-.24,a[1]),V(a[0]+.79,y+.09,a[1]+.76),.1)
    b.soft(0xd8dedf,a[0]+.85,y+.1,a[1]+.85,.56,.12,.56)
    b.lampAt(0xffefb7,a[0]+.85,y+.04,a[1]+.85,.45,.04,.45)
  }
}

// Local metres, shared by the study and the map. The flat road markings come
// from the first frame. Tree heights are hypotheses, not range measurements.
export function streetPlan(group,scene,dark,altitude=0){
  if(!scene.streetPlan)return
  const root=new T.Group()
  root.position.y=altitude
  group.add(root)
  const b=new Parts(root),skin=new Surfaces()
  const paint=dark?
    {side:0x546577,pave:0x313f50,red:0x844e49,mark:0x9cacc2,stripe:0xe7edf5,yellow:0xfecc56}:
    {side:0xbdc9c8,pave:0x63727f,red:0xba6660,mark:0xd5dcde,stripe:0xf8f7ee,yellow:0xffc561}
  for(const [i,[key,ring]]of scene.streetPlan.area.entries()){
    skin.roof(paint[key],ring,.015+i*.0019)
  }
  for(const [kind,width,path,dash,high]of scene.streetPlan.rails){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],q=path[i],length=distance(a,q)
      if(high>0){amenity(b,kind,a,q,width,high);continue}
      if(!dash.length)b.bar(paint[kind],a,q,width,.048,.012)
      else for(let k=0;k<length;k+=dash[0]+dash[1]){
        b.bar(paint[kind],mix(a,q,k/length),mix(a,q,Math.min(1,(k+dash[0])/length)),width,.048,.012)
      }
    }
  }
  let i=0
  for(const row of scene.buildings){
    if(row[2]==='canopy')crown(b,skin,row,i++,dark)
    if(row[2]==='stem'){
      const [x,z]=mean(row[1])
      b.post(0x7d624c,x,row[0]*.5,z,.23,row[0])
      b.post(0x53744a,x,.045,z,1.3,.078)
    }
  }
  skin.addTo(root);b.flush()
}
