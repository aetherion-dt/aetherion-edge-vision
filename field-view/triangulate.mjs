import {projection,direction} from './sight.mjs'

// All positions are [east, south, up] in metres. A centre pixel defines a
// bearing but no distance. The fit minimises squared orthogonal ray distances.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const difference=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]

export function pixelRay(c,box,camera,index){
  const [w,h]=c.intrinsics
  const u=box[4],v=box[5]
  return {origin:[c.x,c.z,c.h],dir:direction(c,2*u/w-1,2*v/h-1),box,camera,index}
}
export function crossView(rays){
  const n=rays.length
  if(n<2)return null
  let a=n,b=0,c=0,d=n,e=0,f=n,u=0,v=0,w=0
  for(const {origin,dir} of rays){
    const [x,y,z]=dir
    const k=dot(origin,dir)
    a-=x*x;b-=x*y;c-=x*z;d-=y*y;e-=y*z;f-=z*z
    u+=origin[0]-x*k;v+=origin[1]-y*k;w+=origin[2]-z*k
  }
  const aa=d*f-e*e,ab=c*e-b*f,ac=b*e-c*d
  const dd=a*f-c*c,de=c*b-a*e,ff=a*d-b*b
  const det=a*aa+b*ab+c*ac
  if(det<1e-5*n*n*n)return null
  const point=[(aa*u+ab*v+ac*w)/det,(ab*u+dd*v+de*w)/det,(ac*u+de*v+ff*w)/det]
  let err=0
  for(const r of rays){
    const move=difference(point,r.origin),depth=dot(move,r.dir)
    if(depth<=0)return null
    err+=Math.max(0,dot(move,move)-depth*depth)
  }
  return {point,residual:Math.sqrt(err/n),rays}
}

// The two subjects have independent image detections. A track cannot share a
// detection with its neighbour. No marker positions are supplied to this pass.
function hypotheses(groups){
  const current=[],all=[]
  function visit(j){
    if(j===groups.length){
      const c=crossView(current)
      if(!c||c.residual>.31)return
      const [x,z,h]=c.point
      if(Math.abs(x)>5.4||Math.abs(z)>3.7||h<-.45||h>3.5)return
      all.push({...c,rays:current.slice()})
      return
    }
    visit(j+1)
    for(const ray of groups[j]){
      current.push(ray)
      visit(j+1)
      current.pop()
    }
  }
  visit(0)
  return all
}
function score(h,prev){
  if(!h)return 0
  const d=prev?length(h.point,prev):0
  if(d>.67)return -Infinity
  return h.rays.length*1.8-h.residual*6-d*4.3
}
function assign(all,prev){
  const A=all.map(h=>score(h,prev?.[0]))
  const B=all.map(h=>score(h,prev?.[1]))
  let best=0,pair=[null,null]
  for(let i=-1;i<all.length;i++){
    const a=all[i]||null,sa=a?A[i]:0
    if(sa<0)continue
    for(let j=-1;j<all.length;j++){
      const b=all[j]||null,sb=b?B[j]:0
      if(sb<0||sa+sb<=best)continue
      if(a&&b&&(length(a.point,b.point)<.3||a.rays.some(r=>b.rays.includes(r))))continue
      best=sa+sb
      pair=[a,b]
    }
  }
  if(!prev&&pair.every(Boolean))pair.sort((a,b)=>a.point[0]-b.point[0])
  return pair
}

export function pairDetections(cameras,detections){
  const lenses=cameras.map(projection)
  let prev
  return detections.map(frame=>{
    const groups=frame.map((boxes,j)=>boxes.map((b,i)=>pixelRay(lenses[j],b,j,i)))
    const pair=assign(hypotheses(groups),prev)
    prev=pair.map((q,j)=>q?.point||prev?.[j])
    return {groups,pair}
  })
}


function quantile(sorted,f){
  if(!sorted.length)return null
  const v=f*(sorted.length-1)
  return sorted[Math.floor(v)]*(1-v%1)+sorted[Math.ceil(v)]*(v%1)
}
const median=values=>quantile(values.sort((a,b)=>a-b),.5)
export function measurement(data,k,index){
  return data.markers[k][index].map(v=>v/10000)
}

// Freeze a per-track translation using only the beginning of the recording.
// Corrects both centre-definition differences and other systematic offsets.
export function trainingOffsets(data,estimates){
  return [0,1].map(j=>{
    const residuals=[]
    for(let i=0;i<data.calibrationEnd;i++){
      const p=estimates[i][j]?.point
      if(p)residuals.push(difference(p,measurement(data,i,j)))
    }
    return residuals.length<20?null:[0,1,2].map(k=>median(residuals.map(v=>v[k])))
  })
}

export function flightReview(data){
  const paired=pairDetections(data.cameras,data.detections)
  const references=data.markers.map((_,i)=>[measurement(data,i,0),measurement(data,i,1)])
  const memo=new Map()
  // Keep detection assignment fixed across comparisons. Only the rays used
  // by the location fit change when the viewer switches the cameras.
  function compare(mask){
    if(memo.has(mask))return memo.get(mask)
    const observations=paired.map(frame=>frame.pair.map(subject=>{
      if(!subject)return null
      return crossView(subject.rays.filter(r=>mask&(1<<r.camera)))
    }))
    const offsets=trainingOffsets(data,observations)
    const scores=[[],[]]
    const counts=[0,0,0,0,0]
    const times=observations.map((obs,k)=>obs.map((fit,j)=>{
      const ref=references[k][j],record=paired[k].pair[j]
      const rays=record?.rays.filter(r=>mask&(1<<r.camera))||[]
      const corrected=fit&&offsets[j]?difference(fit.point,offsets[j]):null
      const rawError=fit?length(fit.point,ref):null,adjustedError=corrected?length(corrected,ref):null
      if(k>=data.calibrationEnd){
        counts[rays.length]++
        if(fit&&corrected)scores[j].push([rawError,adjustedError])
      }
      return {rays,ref,raw:fit?.point,corrected,rawError,adjustedError}
    }))
    function stats(rows,total){
      return [0,1].map(j=>{
        const xs=rows.map(x=>x[j]).sort((a,b)=>a-b)
        return {n:xs.length,total,median:quantile(xs,.5),p90:quantile(xs,.9),worst:xs.at(-1)??null}
      })
    }
    const total=times.length-data.calibrationEnd
    const entry={times,offsets,counts,summary:stats(scores.flat(),2*total),subjects:scores.map(x=>stats(x,total))}
    memo.set(mask,entry)
    return entry
  }
  return {paired,compare}
}
