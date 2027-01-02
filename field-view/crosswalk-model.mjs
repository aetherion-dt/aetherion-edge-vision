import * as T from 'three'
import {Parts,Surfaces,V} from './primitives.mjs'
import {groundAt,drape} from './terrain.mjs'

// Local east / south frame. Draw road paint on the height mesh. The dated
// orthophoto is kept separate so parked cars cannot turn into live targets.
const extent=[-54,-43,74,53]
function asphalt(s,root,dark){
  const [l,t,r,b]=extent,w=r-l,h=b-t
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1536
  const c=canvas.getContext('2d',{alpha:false})
  c.scale(16,16);c.translate(-l,-t)
  c.fillStyle=dark?'#293c3e':'#a9c6af'
  c.fillRect(l,t,w,h)
  function path(pts){
    c.beginPath()
    for(const [x,z] of pts)c.lineTo(x,z)
  }
  function line(color,d,p,dash=[]){
    path(p);c.strokeStyle=color;c.lineWidth=d;c.setLineDash(dash);c.stroke()
  }
  function shape(color,p){
    path(p);c.closePath();c.fillStyle=color;c.fill()
  }
  const chalk=dark?'#b2c1bf':'#fcfbef'
  const curb=dark?'#758691':'#f4f1e3',sidewalk=dark?'#465460':'#cfcfc4'
  const road=dark?'#293843':'#808c92',tram=dark?'#364451':'#909a9e'
  const arterial=[[18.1,-44],[20.4,-17],[21.2,15],[23.8,53]]
  const crossing=[[-55,1.1],[-3,.11],[17,-.44],[37,-1.21],[74,-4.6]]
  for(const [p,d] of [[arterial,30.8],[crossing,22.6]]){
    line(sidewalk,d+6,p)
    line(curb,d+.47,p)
  }
  line(sidewalk,11,[[.01,-41],[-.6,-5],[-.42,17],[2.32,53]])
  line(sidewalk,6,[[-54,18.22],[-9,17.94],[-.1,16.42]])
  for(let i=-54;i<0;i+=2.8)line(dark?'#364951':'#bdc4bf',.052,[[i,14.35],[i+.3,21]])
  line(road,30.8,arterial)
  line(road,22.6,crossing)
  shape(road,[[2.7,11],[10.4,10.8],[7,18.9],[6.6,14.6],[5.7,12.5]])
  // Track bed and rails run across the other carriageway.
  line(tram,6.18,[[18.7,-44],[20.8,-12],[22.03,12],[24.3,53]])
  for(const offset of [-2.31,-.87,.88,2.31]){
    const lane=[[18.7+offset,-44],[20.8+offset,-12],[22.03+offset,12],[24.3+offset,53]]
    line(dark?'#203039':'#626d75',.14,lane)
    line(dark?'#6f828b':'#bec8cb',.056,lane)
  }
  const pathRed=dark?'#944e4d':'#ce7c78'
  for(const p of [[[3.52,-44],[4.83,-12.5],[5.94,11.3],[7.7,52]],[[4.8,-9.3],[19.4,-10.3]],[[26,-11],[36.76,-12]],[[5.85,10.48],[19,10.77]],[[25.1,10.4],[35,10.05]]]){
    line(pathRed,1.31,p)
    line(chalk,.101,p,[.4,.67])
  }
  for(const x of [9.65,12.85,16.5,25.63,28.79,32.2,35.3]){
    const bend=x<18?.057:.034
    line(chalk,.105,[[x-bend*43,-43],[x+bend*52,52]],[1.39,2.88])
  }
  for(const z of [-7.46,-4.32,-1.22,4.19,7.52]){
    line(chalk,.097,[[-54,z+1.8],[-2.9,z]],[1.47,2.29])
    line(chalk,.097,[[36,z-.94],[75,z-4.65]],[1.47,2.29])
  }
  for(const [x,z,x1,z1] of [[-55,.73,-2.7,-.04],[1.73,-.24,4.11,-.31]]){
    line(curb,1.46,[[x,z],[x1,z1]])
    line(sidewalk,1.13,[[x,z],[x1,z1]])
  }
  line(chalk,.31,[[-3.54,.95],[-2.56,11.18]])
  // The eleven central zebra bars and their two endpoints have been
  // digitised in the 2022 orthophoto, including the skew across the road.
  for(let j=0;j<11;j++){
    const p=[[-2.59+.095*j,.82+j],[1.29+.099*j,.72+j]]
    line(chalk,.51,p)
    line(chalk,.43,[[35.6+.046*j,j-1.68],[39.8+.046*j,j-2.04]])
  }
  for(let j=0;j<31;j++){
    const x=4.6+j
    const dz=j<11?-.067*j:-.74
    if(j!==9&&j!==21)line(chalk,.48,[[x,-12.95+dz],[x-.11,-16.84+dz]])
    if(j>=6&&j<30)line(chalk,.43,[[x+2,13.7+dz],[x+2.3,17.43+dz]])
  }
  // Lane arrows, dotted stop lines and kerb ramps.
  for(const x of [8.9,12.12,15.48,27.7,30.81,34.16]){
    const dir=x<18?1:-1,z=dir>0?-24:25
    line(chalk,.24,[[x,z-1.7*dir],[x,z+1.4*dir]])
    shape(chalk,[[x,z+2.33*dir],[x-.58,z+.21*dir],[x+.58,z+.21*dir]])
    line(chalk,.29,[[x-1.6,z+dir*5.34],[x+1.6,z+dir*5.27]])
  }
  for(const x of [-2.19,-.97,.21,1.49])line('#d4a66a',.32,[[x,11.4],[x+.62,11.36]])
  for(let z=24;z<=46;z+=1.48)line(dark?'#354352':'#b8bbb9',.038,[[-24,z],[4.5,z]])
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const strip=drape(new T.PlaneGeometry(w,h,w,h),s,extent)
  const mesh=new T.Mesh(strip,new T.MeshStandardMaterial({map,roughness:.95}))
  mesh.rotation.x=-Math.PI/2
  mesh.position.set((l+r)*.5,0,(t+b)*.5)
  mesh.receiveShadow=true
  root.add(mesh)
}
function signal(b,s,xy,h,base,id){
  const [x,z]=xy[0].map((v,i)=>(v+xy[6][i])/2)
  const g=groundAt(s,x,z)
  const radius=xy[0][0]-x
  const paint=0x506270
  b.post(paint,x,(base+h)/2,z,2*radius,h-base)
  b.post(0x273944,x,g+.213,z,2.25*radius,.426)
  for(const y of [.76,.93])b.post(0xd6ded9,x,g+y,z,2.12*radius,.074)
  if(h-g<3.78)return
  b.post(0x213443,x,h-.093,z,2.23*radius,.196)
  const front=id==='S1'||id==='S2'||id==='S3'
  b.at(x,h-.32,z,front?-Math.PI/2:0)
  b.link(paint,V(0,-.15,0),V(0,-.15,-.356),.09)
  b.link(paint,V(0,-.98,0),V(0,-.98,-.356),.09)
  b.soft(0x22313b,0,-.61,-.345,.416,1.19,.25)
  for(let j=0;j<3;j++){
    const y=-.247-.352*j
    b.link(0x142330,V(0,y,-.435),V(0,y,-.593),.305,'tube')
    b.link(0x3d4746,V(0,y,-.554),V(0,y,-.607),.242,'tube')
    if(front&&!j)b.lampAt(0xf6514a,0,y,-.619,.186,.196,.024)
    b.soft(0x293444,0,y+.142,-.536,.295,.055,.329)
  }
  b.soft(0x2e4050,0,g-h+1.59,-.163,.264,.387,.175)
  b.soft(0xe4b356,0,g-h+1.59,-.252,.215,.298,.055)
  b.reset()
}
function frontage(b,f,high,ring,base,dark){
  const white=dark?0x667b89:0xe5e4dc
  const rail=dark?0x34475d:0xa2b2b4
  f.extrusion(dark?0x435569:0xd7d7c9,white,ring,base,high)
  ring.forEach((a,i)=>{
    const q=ring[(i+1)%ring.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz)
    const mid=t=>[a[0]+t*dx,a[1]+t*dz]
    b.bar(rail,a,q,.25,high+.08,.19)
    if(len<1.45)return
    const n=Math.max(1,Math.floor(len/2.45))
    for(let y=base+2.8;y+.99<high;y+=3.3){
      b.bar(white,a,q,.23,y-1.24,.216)
      for(let j=0;j<n;j++){
        const l=mid((j+.2)/n),u=mid((j+.8)/n)
        b.bar(rail,l,u,.132,y,1.96)
        b.bar(dark&&j%5===2?0x9d866e:0x537085,mid((j+.234)/n),mid((j+.766)/n),.199,y,1.75)
        b.bar(white,l,u,.222,y+.26,.068)
      }
    }
  })
}
export function crosswalkModel(s,root,dark,overhang=null){
  const b=new Parts(root),f=new Surfaces()
  b.box(dark?0x172733:0xc4d5d5,7,-1.79,4,320,.3,320)
  asphalt(s,root,dark)
  for(const [hi,poly,kind,base,id] of s.buildings){
    if(kind==='pier')signal(b,s,poly,hi,base,id)
    if(kind==='building')frontage(b,f,hi,poly,base,dark)
  }
  const tree=dark?[0x31585d,0x356862,0x466d64]:[0x699876,0x8aad7a,0x5f916e]
  const upper=overhang?new Parts(overhang):b
  for(const [x,z,y,h] of s.crossing.trees){
    const top=s.section?Math.min(y+1.32,h):h-1.4
    const trunk=overhang?Math.min(top,y+1.32):top
    b.post(0x74675d,x,(trunk+y)*.5,z,.303,trunk-y)
    if(top>trunk)upper.post(0x74675d,x,(trunk+top)*.5,z,.303,top-trunk)
    if(s.section)continue
    const r=Math.min(3.6,(h-y)*.27)
    for(let j=0;j<7;j++){
      const a=j*2.39,d=r*(j===6?0:.51)
      const t=V(x+Math.cos(a)*d,h-r*(j===6?.93:1.34),z+Math.sin(a)*d)
      upper.link(0x695d53,V(x,y+(h-y)*.38,z),t,.122)
      upper.ball(tree[j%3],t.x,t.y,t.z,r*1.32,r*(1.6+j*.05),r*1.33)
    }
  }
  if(overhang)upper.flush()
  b.flush();f.addTo(root)
}
