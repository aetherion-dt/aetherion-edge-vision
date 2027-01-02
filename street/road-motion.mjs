// ROS vehicle coordinates are forward, left, up in metres. The world origin
// and axes are those of the capture rig at the start of the excerpt.
export const cases=[
  {id:'bicycle:3',key:'cycle',start:10},
  {id:'portable:1',key:'scoot',start:20},
  {id:'person:2',key:'walk',start:60},
  {id:'motorcycle:1',key:'moto',start:60},
  {id:'car:6',key:'park',start:79},
  {id:'car:1',key:'tail',start:4}
]
export const frameCount=18,lastTick=85
export const minReturns=10
export function buffer64(value,count){
  const raw=atob(value)
  if(count!=null&&raw.length!==count)throw new RangeError('Unexpected observation size')
  const a=new Uint8Array(raw.length)
  for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i)
  return a
}
export function decodeCloud(f){
  const b=buffer64(f.points,12*f.sample)
  const signed=new Int16Array(b.buffer)
  const n=f.sample
  const xyz=new Float32Array(n*3),rgb=new Uint8Array(n*3),owners=new Uint8Array(n)
  const intensity=new Uint8Array(n),masks=new Uint8Array(n)
  for(let k=0;k<n;k++){
    const a=3*k,u=k*6,v=k*12
    for(let i=0;i<3;i++){
      xyz[a+i]=signed[u+i]*.01
      rgb[a+i]=b[v+9+i]
    }
    owners[k]=b[v+7];intensity[k]=b[v+6];masks[k]=b[v+8]
  }
  return {xyz,rgb,intensity,owners,masks}
}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function basis(x,y,z,w){
  return [
    [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
    [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
    [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]
  ]
}
export function pose(q){
  const r=basis(q[3],q[4],q[5],q[6])
  return {x:q[0],y:q[1],z:q[2],yaw:Math.atan2(r[1][0],r[0][0]),r}
}
export function world(r,p){
  return [dot(r.r[0],p)+r.x,dot(r.r[1],p)+r.y,dot(r.r[2],p)+r.z]
}
export function base(r,p){
  const dx=p[0]-r.x,dy=p[1]-r.y,dz=p[2]-r.z
  return [0,1,2].map(i=>r.r[0][i]*dx+r.r[1][i]*dy+r.r[2][i]*dz)
}
const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const mix=(a,b,t)=>a+(b-a)*t
export function location(r){
  return [r.x,r.y,r.z]
}
export function samplePose(list,tick){
  const j=Math.floor(tick),a=list[j],b=list[j+1]
  if(!b||j===tick)return pose(a)
  const sign=a.slice(3).reduce((s,v,k)=>s+v*b[k+3],0)<0?-1:1
  const v=a.map((x,i)=>mix(x,b[i]*(i<3?1:sign),tick-j))
  const length=Math.hypot(...v.slice(3))
  for(let i=3;i<7;i++)v[i]/=length
  return pose(v)
}
export function cameraRig(source,index){
  const [w,h]=source.dimensions
  const [fx,fy,cx,cy]=source.K
  const matrix=source.matrix
  const axis=matrix.map(v=>v[2])
  const o=matrix.map(v=>v[3]),orient=matrix.map(v=>v.slice(0,3))
  const rig={...source,o,orient,w,h,fx,fy,cx,cy,index,heading:Math.atan2(axis[1],axis[0])}
  return rig
}
export function project(c,p){
  const x=p[0]-c.o[0],y=p[1]-c.o[1],z=p[2]-c.o[2]
  const dir=k=>c.orient[0][k]*x+c.orient[1][k]*y+c.orient[2][k]*z
  const d=dir(2)
  if(d<=.06)return null
  const u=(c.fx*dir(0)/d+c.cx)/c.w,v=(c.fy*dir(1)/d+c.cy)/c.h
  return {u,v,d,inside:u>=0&&u<=1&&v>=0&&v<=1}
}
export function direction(c,u,v){
  const ray=[(u*c.w-c.cx)/c.fx,(v*c.h-c.cy)/c.fy,1]
  return c.orient.map(row=>dot(row,ray))
}
export function interval(tick){
  const t=Math.min(lastTick,Math.max(0,tick))
  return {k:Math.round(t/5),tick:t,sample:Math.round(t)}
}
export function boxCorners(box){
  const [x,y,z,l,w,h,qx,qy,qz,qw]=box.slice(2)
  const r=basis(qx,qy,qz,qw)
  return Array.from({length:8},(_,i)=>{
    const p=[i&4?l/2:-l/2,i&2?w/2:-w/2,i&1?h/2:-h/2]
    return [dot(r[0],p)+x,dot(r[1],p)+y,dot(r[2],p)+z]
  })
}
function grouped(data,index){
  const f=data.frames[index],rig=pose(data.poses[index*5])
  const source=new Map()
  for(const box of f.boxes){
    const key=box[1]
    if(!source.has(key))source.set(key,[])
    source.get(key).push(box)
  }
  const g=new Map()
  for(const [key,parts] of source){
    const id=data.tracks[key]
    const chassis=parts.find(b=>b[0]===key)||parts[0]
    const local=chassis.slice(2,5)
    const a=world(rig,local)
    const r=basis(...chassis.slice(8))
    const heading=r.map(q=>q[0])
    const yaw=Math.atan2(dot(rig.r[1],heading),dot(rig.r[0],heading))
    const bottom=Math.min(...parts.map(p=>p[4]-p[7]*.5))
    const top=Math.max(...parts.map(p=>p[4]+p[7]*.5))
    const focus=world(rig,[local[0],local[1],(bottom+top)*.5])
    const cl=id.split(':')[0]
    const type=cl==='bicycle'&&parts.length>1?'cycle':cl==='portable'&&parts.length>1?'scoot':cl
    g.set(id,{id,key,type,parts,local,center:a,yaw,low:a[2]+bottom-local[2],
      high:a[2]+top-local[2],at:focus,dimensions:chassis.slice(5,8),count:0,seen:new Uint32Array(8)})
  }
  const b=buffer64(f.points,12*f.sample)
  const table=[]
  for(const cur of g.values())table[cur.key+1]=cur
  for(let j=0;j<b.length;j+=12){
    const tr=table[b[j+7]]
    if(!tr)continue
    tr.count++
    const mask=b[j+8]
    for(let i=0;i<8;i++)if(mask&(1<<i))tr.seen[i]++
  }
  return {index,rig,g}
}
export function blendTarget(a,b,t){
  if(!a||!b){const s=t<.5?a:b;return s?{...s}:null}
  const blend=(p,q)=>p.map((x,i)=>mix(x,q[i],t))
  return {...(t<.5?a:b),center:blend(a.center,b.center),at:blend(a.at,b.at),
    yaw:a.yaw+diff(a.yaw,b.yaw)*t,low:mix(a.low,b.low,t),high:mix(a.high,b.high,t)}
}
export function hasReturn(subject,camera){
  return !!subject&&subject.seen[camera]>=minReturns
}
export function chooseRig(row,cams,candidates,last){
  if(!row)return candidates[0]
  let pick=candidates[0],top=-Infinity
  for(const j of candidates){
    const c=cams[j]
    const p=project(c,row.local)
    const margin=p?.inside?Math.min(p.u,1-p.u,p.v,1-p.v):0
    // Prefer surfaces supported by multiple samples over a nominal field of view.
    const count=row.seen[j]
    const quality=(count>=minReturns?4:0)+Math.min(count/Math.max(1,row.count),1)*1.4+margin*2.6+(j===last ? .42 : 0)+(p?.inside ? .5 : 0)
    if(quality>top){top=quality;pick=j}
  }
  return pick
}
export function measure(series,id,indices){
  const hits=series.map(f=>{
    const t=f.g.get(id)
    return !t?null:indices.some(j=>hasReturn(t,j))
  })
  return {hits,n:hits.filter(Boolean).length,observed:hits.filter(q=>q!==null).length}
}
export function driveModel(data){
  if(data?.id!=='aura'||data.schema!==1||data.frames.length!==18||data.poses.length!==86||data.cameras.length!==8)
    throw new RangeError('Unrecognised surround capture')
  const rigs=data.cameras.map(cameraRig)
  const first=rigs.findIndex(q=>q.id==='right_forward'),second=rigs.findIndex(q=>q.id==='right_rearward')
  const all=rigs.map(r=>r.index),pair=[first,second]
  const samples=data.frames.map((_,k)=>grouped(data,k))
  const ids=[...new Set(samples.flatMap(f=>[...f.g.keys()]))]
  const paths=new Map(ids.map(id=>[id,samples.map(f=>f.g.get(id))]))
  for(const item of cases)if(paths.get(item.id)?.some(t=>!t)||!paths.has(item.id))
    throw new RangeError('Missing illustrated subject')
  const sequences=new Map()
  function cameraPath(id,indices){
    const name=id+' '+indices.join(',')
    if(!sequences.has(name)){
      const preferred=[]
      for(const frame of samples)preferred.push(chooseRig(frame.g.get(id),rigs,indices,preferred.at(-1)))
      sequences.set(name,preferred)
    }
    return sequences.get(name)
  }
  function at(value,id,indices=all){
    const {k,tick,sample}=interval(value)
    const left=Math.floor(tick/5),frac=tick/5-left
    const rig=samplePose(data.poses,tick)
    const subjects=[]
    for(const [i,list]of paths){
      const t=blendTarget(list[left],list[left+1],frac)
      if(!t)continue
      t.position=base(rig,t.center)
      t.distance=Math.hypot(t.position[0],t.position[1])
      subjects.push(t)
    }
    const s=samples[k],target=subjects.find(t=>t.id===id)
    const ci=cameraPath(id,indices)[k]
    return {k,tick,sample,rig,subjects,target,most:ci,row:s}
  }
  function stats(id,indices){
    return measure(samples,id,indices)
  }
  function distanceAt(id,k){
    const a=paths.get(id)?.[k]?.local
    return a?Math.hypot(a[0],a[1]):null
  }
  return {source:data,rigs,ids,samples,paths,at,cameraPath,pair,first,second,all,stats,distanceAt}
}
export function linkPhotos(data,more){
  if(more?.id!=='aura-flow'||more.schema!==1||more.scene!==data.scene||more.cameras?.length!==2)
    throw new RangeError('Unexpected camera strip')
  const sets=new Map()
  for(const c of more.cameras){
    const j=data.cameras.findIndex(r=>r.id===c.id)
    if(j<0||!['right_forward','right_rearward'].includes(c.id)||sets.has(j)||c.photos.length!==68||c.stamps.length!==68)
      throw new RangeError('Unexpected side camera')
    const photos=[],stamps=[]
    for(let i=0,u=0,v=0;i<=85;i++){
      const row=i%5?c:data.cameras[j]
      const n=i%5?u++:v++
      const at=row.stamps[n]
      if(!Number.isFinite(at)||Math.abs(at-i*100)>2)throw new RangeError('Missing exposure')
      photos.push(row.photos[n]);stamps.push(at)
    }
    sets.set(j,{photos,stamps})
  }
  return sets
}


export function sectionBits(s,index){
  const buf=buffer64(s.maps[index])
  if(buf.length%5)throw new RangeError('Truncated section')
  const n=s.w*s.h,table=new Uint8Array(n*3)
  let pos=0
  for(let i=0;i<buf.length;i+=5){
    const count=buf[i]+buf[i+1]*256,stop=pos+count
    const f=buf[i+2],a=buf[i+3],b=buf[i+4]
    if(!count||stop>n||(a&b)||((a|b)&~f))throw new RangeError('Invalid depth classes')
    for(;pos<stop;pos++){
      table[3*pos]=f;table[3*pos+1]=a;table[3*pos+2]=b
    }
  }
  if(pos!==n)throw new RangeError('Incomplete section')
  return table
}
export function maskSection(s,table,indices){
  const use=indices.reduce((mask,i)=>mask|(1<<i),0)
  const counts=[0,0,0,0,0],grid=new Uint8Array(s.w*s.h)
  if(!use||use>255||table.length!==grid.length*3)throw new RangeError('Invalid camera selection')
  for(let i=0;i<grid.length;i++){
    const j=3*i
    const x=s.x0+(i%s.w+.5)*s.step,y=s.y0-(Math.floor(i/s.w)+.5)*s.step
    // Outside all frusta, nearer surface, unresolved, supported ray, ego body.
    const key=x>=-1.2&&x<=3.66&&Math.abs(y)<.99?4:
      !(table[j]&use)?0:(table[j+1]&use)?3:(table[j+2]&use)?1:2
    grid[i]=key;counts[key]++
  }
  return {grid,counts,area:counts.map(v=>v*s.step*s.step)}
}
