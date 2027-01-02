import {aim,clamp,direction,projection,rigAt} from './sight.mjs'

// This appearance model is specific to small dark vehicles on a bright road.
// It has no access to the subject positions in subsequent reference frames.
const radius=6
const cells=[]
let total=0,inner=0
for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
  const r=x*x+y*y
  if(r>radius*radius)continue
  const weight=Math.exp(-r/20)
  cells.push([x,y,weight,r<=6])
  total+=weight
  if(r<=6)inner++
}
export function luminance(pixels,gray){
  if(pixels.length!==gray.length*4)throw new RangeError('Pixel buffer size')
  for(let j=0,i=0;j<gray.length;j++,i+=4){
    gray[j]=(77*pixels[i]+150*pixels[i+1]+29*pixels[i+2]+128)>>8
  }
}
export function targetWindow(width,height,seed){
  let x=Math.round(seed[0]),y=Math.round(seed[1]),vx=0,vy=0,age=0
  const valid=(x,y)=>x>=radius&&x<width-radius&&y>=radius&&y<height-radius
  if(!Number.isInteger(width)||!Number.isInteger(height)||!valid(x,y))
    throw new RangeError('Seed outside image')
  const index=cells.map(([a,b])=>a+b*width)
  const signature=new Float64Array(cells.length)
  let lost=false,mean=0,sd=1
  function score(gray,u,v,update=false){
    const mid=v*width+u
    let s=0,s2=0,err=0,cross=0,core=0,shell=0
    for(let k=0;k<cells.length;k++){
      const value=gray[mid+index[k]],weight=cells[k][2]
      if(cells[k][3])core+=value;else shell+=value
      const q=signature[k]
      cross+=q*value*weight;err+=weight*(q-value)**2
      s+=value*weight;s2+=value*value*weight
      if(update)signature[k]=value
    }
    const m=s/total,sigma=Math.sqrt(Math.max(.01,s2/total-m*m))
    const contrast=shell/(cells.length-inner)-core/inner
    const cc=clamp((cross/total-mean*m)/(sigma*sd),-1,1)
    if(update){mean=m;sd=sigma}
    return {cc,contrast,err:Math.sqrt(err/total)}
  }
  return gray=>{
    if(lost)return null
    if(gray.length!==width*height)throw new RangeError('Frame size changed')
    if(age===0){
      const first=score(gray,x,y,true)
      if(first.contrast<16){lost=true;return {lost,reason:'contrast',...first}}
      age++
      return {x,y,cc:1,contrast:first.contrast,err:0}
    }
    const px=x+vx,py=y+vy,kx=Math.round(px),ky=Math.round(py)
    const range=age<=4?8:6
    let best=null,peak=-Infinity
    for(let j=ky-range;j<=ky+range;j++)for(let i=kx-range;i<=kx+range;i++){
      if(!valid(i,j))continue
      const q=score(gray,i,j)
      const penalty=((i-px)**2+(j-py)**2)*(age<=4?.002:.005)
      const rank=q.cc-.004*q.err-penalty+.015*q.contrast
      if(rank>peak){peak=rank;best={...q,x:i,y:j}}
    }
    if(!best||best.cc<.72||best.contrast<16||best.err>40){
      lost=true
      return {lost,reason:!best?'edge':best.contrast<16?'contrast':'appearance',
        cc:best?.cc??0,err:best?.err??0}
    }
    const ratio=age<=3?.7:.38
    vx=vx*(1-ratio)+ratio*(best.x-x)
    vy=vy*(1-ratio)+ratio*(best.y-y)
    x=best.x;y=best.y;age++
    score(gray,x,y,true)
    return best
  }
}

// Intersect the recorded camera ray with the assigned graded road surface.
// One height iteration is insufficient on a curved ramp. The top of the
// matched vehicle patch is assumed to be 1.07 m above the deck.
export function deckPoint(camera,road,u,v){
  const [a,b,h]=direction(camera,2*u-1,2*v-1)
  if(!road||h>=0||u<0||u>1||v<0||v>1)return null
  let floor=road.points[0][2],fit
  for(let iter=0;iter<7;iter++){
    const t=(floor+1.07-camera.h)/h
    if(t<=0||t>camera.range)return null
    const x=camera.x+t*a,z=camera.z+t*b
    let distance=Infinity,length=0
    for(let j=1;j<road.points.length;j++){
      const [rx,rz,rh]=road.points[j-1]
      const [sx,sz,sh]=road.points[j]
      const dx=sx-rx,dz=sz-rz
      const l=Math.hypot(dx,dz)
      if(l<1e-4)continue
      const s=clamp(((x-rx)*dx+(z-rz)*dz)/(l*l))
      const cx=rx+dx*s,cz=rz+dz*s
      const d=Math.hypot(x-cx,z-cz)
      if(d<distance){
        const offset=(dx*(z-cz)-dz*(x-cx))/l
        distance=d
        fit={cx,cz,dx:dx/l,dz:dz/l,offset,distance,height:rh+(sh-rh)*s,along:length+l*s}
      }
      length+=l
    }
    if(!fit)return null
    if(Math.abs(fit.height-floor)<.001)break
    floor=fit.height
  }
  return fit
}

export function imageTracks({width,height,camera,seeds}){
  const vehicles=seeds.map(({id,deck,point})=>({id,deck,match:targetWindow(width,height,point)}))
  let time=-Infinity
  return (gray,t)=>{
    if(!Number.isFinite(t)||t<=time)throw new RangeError('Expected increasing sample times')
    time=t
    const lens=projection(rigAt(camera,t,new Map()))
    const found={}
    for(const tr of vehicles){
      if(tr.reason)continue
      const point=tr.match(gray)
      if(!point||point.lost){
        tr.reason=point?.reason||'appearance'
        found[tr.id]=point
        continue
      }
      const fit=deckPoint(lens,tr.deck,point.x/width,point.y/height)
      if(!fit||fit.distance>tr.deck.w*.5+2.5){
        tr.reason='road'
        found[tr.id]={lost:true,reason:tr.reason}
        continue
      }
      const bound=Math.max(0,tr.deck.w/2-2.65)
      const lateral=clamp(fit.offset,-bound,bound)
      const previous=tr.lateral??lateral
      tr.lateral=previous*.63+lateral*.37
      const x=fit.cx-fit.dz*tr.lateral,z=fit.cz+fit.dx*tr.lateral
      const sample=[t,x,z,aim(fit.dx,fit.dz),fit.height]
      found[tr.id]={...point,sample,along:fit.along}
    }
    // Ambiguous shared peaks stop the affected tracks before either can
    // inherit a neighbour's patch. Reacquisition needs a new seed.
    const ambiguous=new Set()
    for(let j=1;j<vehicles.length;j++)for(let k=0;k<j;k++){
      const a=found[vehicles[j].id],b=found[vehicles[k].id]
      if(a?.sample&&b?.sample&&Math.hypot(a.x-b.x,a.y-b.y)<4){
        ambiguous.add(vehicles[j]);ambiguous.add(vehicles[k])
      }
    }
    for(const tr of ambiguous){
      tr.reason='overlap'
      found[tr.id]={lost:true,reason:tr.reason}
    }
    return found
  }
}
