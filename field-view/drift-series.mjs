// Fixed-address patches use the original sensor scale. The overview video is 1/3 scale.
import {fitDrift,measureImageShift,patchDrift,warp} from './drift-fit.mjs'

const norm=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function repeatScore(a){
  if(a?.length!==2500)throw new RangeError('Expected one monochrome tile')
  // Can a second, non-central displacement explain the same reference feature?
  let peak=0
  for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
    if(x*x+y*y<9)continue
    let u=0,v=0,uu=0,uv=0,vv=0
    for(let r=612;r<1912;r+=50){
      let j=r+y*50+x
      for(let i=r;i<r+26;i++,j++){
        const a1=a[i],a2=a[j]
        u+=a1;v+=a2;uu+=a1*a1;vv+=a2*a2;uv+=a1*a2
      }
    }
    const n=676,base=(uu-u*u/n)*(vv-v*v/n)
    if(base>0)peak=Math.max(peak,(uv-u*v/n)/Math.sqrt(base))
  }
  return peak
}
export function unpackSheet(pixels,count){
  if(!Number.isInteger(count)||count<1||count>8||pixels.length!==count*600*350*4)
    throw new RangeError('Unexpected sensor sheet dimensions')
  const result=[]
  for(let k=0;k<count;k++){
    const tiles=[]
    for(let i=0;i<84;i++){
      const prev=k?result[k-1][i]:null
      const a=new Uint8Array(2500)
      const origin=(350*k+50*Math.floor(i/12))*600+50*(i%12)
      for(let r=0;r<50;r++){
        let j=(origin+r*600)*4
        const b=r*50
        for(let p=b;p<b+50;p++,j+=4)a[p]=pixels[j]+(prev?prev[p]:0)
      }
      tiles.push(a)
    }
    result.push(tiles)
  }
  return result
}
export function evaluateShift({anchors,H,controls},first,next){
  if(anchors.length!==first.length||first.length!==next.length)throw new RangeError('Missing sensor patches')
  // Vehicles and check points are intentionally absent from the camera estimate.
  const q=first.map((a,j)=>patchDrift(a,next[j]))
  const fit=fitDrift(q.slice(0,controls).map((sample,j)=>({p:anchors[j],q:sample})))
  const offsets=q.map((sample,j)=>measureImageShift(H,anchors[j],sample,fit))
  return {fit,offsets,q}
}
export function quantile(list,p=.5){
  const a=list.filter(Number.isFinite).sort((x,y)=>x-y)
  if(!a.length)return null
  const m=(a.length-1)*Math.min(1,Math.max(0,p))
  return a[Math.floor(m)]+(m%1)*(a[Math.ceil(m)]-a[Math.floor(m)])
}
export function spread(rows,i,n){
  // All accepted comparisons to frame zero, including ambiguous features.
  const a=rows.slice(1).flatMap(r=>r.offsets.slice(i,i+n)).filter(p=>p?.fixed)
  const summarize=key=>[.5,.9,.99,1].map(f=>quantile(a.map(p=>p[key]),f))
  return {pairs:a.length,possible:(rows.length-1)*n,raw:summarize('raw'),corrected:summarize('corrected')}
}

// An image-only probe in one fixed traffic lane. No access to trajectory labels.
// Components on the crop boundary cannot give an unbiased centre.
export function yellowCandidates(bytes,w,h,threshold=43){
  if(!Number.isFinite(threshold)||threshold<0||threshold>255||bytes.length!==w*h)throw new RangeError('Unexpected lane image size')
  const mask=new Uint8Array(w*h)
  let first=w*h,last=0
  for(let i=0;i<mask.length;i++){
    if(bytes[i]>threshold){
      mask[i]=1
      if(i<first)first=i
      last=i
    }
  }
  const out=[],stack=[]
  for(let i=first;i<=last;i++){
    if(!mask[i])continue
    let n=0,x0=w,y0=h,x1=0,y1=0
    stack.push(i);mask[i]=0
    while(stack.length){
      const k=stack.pop(),x=k%w,y=(k-x)/w
      n++
      if(x<x0)x0=x
      if(x>x1)x1=x
      if(y<y0)y0=y
      if(y>y1)y1=y
      for(let row=Math.max(0,y-1);row<=Math.min(h-1,y+1);row++){
        const stop=row*w+Math.min(w-1,x+1)
        for(let j=row*w+Math.max(0,x-1);j<=stop;j++){
          if(mask[j]){mask[j]=0;stack.push(j)}
        }
      }
    }
    const width=x1-x0+1,height=y1-y0+1
    if(n<66||width<13||width>45||height<6||height>24||x0===0||x1>=w-1||!y0||y1>=h-1)continue
    out.push({x:x0+width/2,y:y0+height/2,width,height,n})
  }
  return out
}
export function laneFollower(seed=[873,56]){
  let last=null,velocity=[0,0],prior=-1,frame=-1
  return function step(k,candidates){
    if(!Number.isInteger(k)||k!==frame+1)throw new RangeError('Expected contiguous image order')
    frame=k
    const dt=k-prior
    if(!last&&k>0||dt>3)return null
    const forecast=last?[last.x+dt*velocity[0],last.y+dt*velocity[1]]:seed
    let best=null,d=last?15+2*dt:18
    for(const p of candidates){
      const miss=Math.hypot(p.x-forecast[0],(p.y-forecast[1])*1.5)
      if(miss<d){best=p;d=miss}
    }
    if(!best)return null
    if(last){
      const alpha=prior===0?1:.55
      velocity=velocity.map((v,j)=>v*(1-alpha)+alpha*(j?(best.y-last.y):(best.x-last.x))/dt)
    }
    last=best;prior=k
    return best
  }
}
export function lanePositions(H,rows,hits){
  // Convert centres back into the original 4K plane before registering the frame.
  if(rows.length!==hits.length)throw new RangeError('Missing lane frames')
  return hits.map((hit,i)=>{
    if(!hit)return null
    const image=[3*hit.x,3*(266+hit.y)]
    const fit=rows[i].fit
    return {hit,image,end:warp(H,...image),fixed:fit?warp(H,...fit.apply(image)):null}
  })
}
export function laneAudit(positions,reference){
  const track=new Map(reference.samples.map(([t,x,z])=>[Math.round(10*t),[x,z]]))
  const base=positions[0],ref0=track.get(0)
  const points=positions.map((p,k)=>{
    const ref=track.get(k)
    if(!p?.fixed||!base?.fixed||!ref0||!ref)return null
    const distance=norm(p.fixed,base.fixed),published=norm(ref,ref0)
    const delta=norm(p.fixed.map((x,i)=>x-base.fixed[i]),ref.map((x,i)=>x-ref0[i]))
    return {k,distance,published,delta,ref}
  })
  const pairs=points.filter(Boolean)
  const errors=pairs.slice(1).map(p=>p.delta)
  return {points,count:pairs.length,reference:track.size,last:pairs.at(-1),median:quantile(errors),p90:quantile(errors,.9)}
}
