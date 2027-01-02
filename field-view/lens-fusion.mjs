// Coordinates in this module are native sensor pixels. W is the reference;
// mapping between image planes is independent of the illustrative 3D scale.
export const sensors=['W','Z','T']
export const methodNames=['rigid','plane']
const identity=[1,0,0,0,1,0,0,0,1]
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
export function projectPixel(H,p){
  const k=H[6]*p.x+H[7]*p.y+H[8]
  if(Math.abs(k)<1e-9)throw new RangeError('Unbounded image point')
  return {x:(H[0]*p.x+H[1]*p.y+H[2])/k,y:(H[3]*p.x+H[4]*p.y+H[5])/k}
}
function mean(values){return values.reduce((a,b)=>a+b,0)/values.length}
function center(points){return {x:mean(points.map(p=>p.x)),y:mean(points.map(p=>p.y))}}
function similarity(pairs){
  const a=center(pairs.map(q=>q[0])),b=center(pairs.map(q=>q[1]))
  let d=0,s=0,t=0
  for(const [p,q]of pairs){
    const x=p.x-a.x,y=p.y-a.y,u=q.x-b.x,v=q.y-b.y
    d+=x*x+y*y;s+=x*u+y*v;t+=x*v-y*u
  }
  if(d<1e-10)throw new RangeError('A baseline is required')
  s/=d;t/=d
  return [s,-t,b.x-s*a.x+t*a.y,t,s,b.y-t*a.x-s*a.y,0,0,1]
}
function fitSimilarity(pairs){
  // A partially cropped car can bias its box centre. Choose the pair
  // with the lowest median error, then refit with robust inliers only.
  let seed,score=Infinity
  for(let i=0;i<pairs.length;i++)for(let j=i+1;j<pairs.length;j++){
    if(distance(pairs[i][0],pairs[j][0])<1)continue
    const h=similarity([pairs[i],pairs[j]])
    const errors=pairs.map(([p,q])=>distance(projectPixel(h,p),q)).sort((a,b)=>a-b)
    const e=errors[errors.length>>1]
    if(e<score){score=e;seed=h}
  }
  if(!seed)throw new RangeError('No independent correspondences')
  const inliers=pairs.filter(([p,q])=>distance(projectPixel(seed,p),q)<=Math.max(2.5,score*2.8))
  return similarity(inliers)
}

// Linear least squares in units of 1000 px. Fit the eight coefficients of
// a free homography to the same opening-frame car pairs as the similarity.
function fitPlane(pairs){
  const rows=Array.from({length:8},()=>new Float64Array(9))
  function add(a){
    for(let i=0;i<8;i++)for(let j=0;j<=8;j++)rows[i][j]+=a[i]*a[j]
  }
  for(const [p,q]of pairs){
    const x=p.x/1000,y=p.y/1000,u=q.x/1000,v=q.y/1000
    add([x,y,1,0,0,0,-x*u,-y*u,u])
    add([0,0,0,x,y,1,-x*v,-y*v,v])
  }
  for(let i=0;i<8;i++){
    let k=i
    for(let j=i+1;j<8;j++)if(Math.abs(rows[j][i])>Math.abs(rows[k][i]))k=j
    const pivot=rows[k][i]
    if(Math.abs(pivot)<1e-12)throw new RangeError('Collinear calibration points')
    ;[rows[i],rows[k]]=[rows[k],rows[i]]
    for(let j=i;j<=8;j++)rows[i][j]/=pivot
    for(let j=0;j<8;j++)if(i!==j){
      const scale=rows[j][i]
      for(let m=i;m<=8;m++)rows[j][m]-=scale*rows[i][m]
    }
  }
  const [a,b,c,d,e,f,g,h]=rows.map(row=>row[8])
  return [a,b,c*1000,d,e,f*1000,g/1000,h/1000,1]
}

function boxes(rows,key){
  return rows.map(([kind,a,b,c,d],i)=>({key,i,kind,
    x:(a+c)/200,y:(b+d)/200,w:(c-a)/100,h:(d-b)/100}))
}
function onPlane(rows,H){
  return rows.map(r=>({...r,source:r,...projectPixel(H,r)}))
}
export function calibration(data,method='rigid'){
  if(!methodNames.includes(method))throw new RangeError('Unknown fit')
  const seed=data.placements[0].map((a,i)=>boxes(a,sensors[i]).filter(o=>o.kind===0))
  const H={W:identity}
  for(let i=1;i<=2;i++){
    const k=sensors[i]
    const observations=seed[i].map((b,j)=>[b,seed[0][data.anchors[k][j]]])
    H[k]=(method==='plane'?fitPlane:fitSimilarity)(observations)
  }
  return H
}
export function frameCorners(data,H,key){
  const [w,h]=data.dimensions[key]
  return [[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>projectPixel(H[key],{x,y}))
}

// Minimum-distance, maximum-cardinality one-to-one associations.
// Each left observation gets its own unmatched option. A valid edge is
// always cheaper than losing an entire match. A class mismatch is forbidden.
export function pairRows(left,right,gate){
  if(!(gate>0)||!Number.isFinite(gate))throw new RangeError('Positive distance gate required')
  const n=left.length,m=right.length
  if(!n||!m)return []
  const cost=(n+1)*gate
  const rows=left.map((a,i)=>{
    const d=new Float64Array(n+m).fill(cost*3)
    for(let j=0;j<m;j++)if(a.kind===right[j].kind){
      const r=distance(a,right[j])
      if(r<=gate)d[j]=r
    }
    d[m+i]=cost
    return d
  })
  const u=new Float64Array(n+1),v=new Float64Array(n+m+1)
  const p=new Int32Array(n+m+1),path=new Int32Array(n+m+1)
  const dist=new Float64Array(n+m+1),used=new Uint8Array(n+m+1)
  for(let i=1;i<=n;i++){
    let j0=0
    p[0]=i;dist.fill(Infinity);used.fill(0)
    do{
      used[j0]=1
      const i0=p[j0]
      let delta=Infinity,j1=-1
      for(let j=1;j<=m+n;j++)if(!used[j]){
        const reduced=rows[i0-1][j-1]-u[i0]-v[j]
        if(reduced<dist[j]){dist[j]=reduced;path[j]=j0}
        if(dist[j]<delta){delta=dist[j];j1=j}
      }
      for(let j=0;j<=m+n;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta}else dist[j]-=delta
      j0=j1
    }while(p[j0]!==0)
    do{
      const j1=path[j0];p[j0]=p[j1];j0=j1
    }while(j0!==0)
  }
  const pairs=[]
  for(let j=1;j<=m;j++){
    if(!p[j])continue
    const a=p[j]-1,b=j-1
    if(rows[a][b]<=gate)pairs.push([a,b,rows[a][b]])
  }
  return pairs
}

function associate(wide,obs,transforms,gate){
  const tracks=wide.map(q=>({id:q.id,kind:q.kind,W:q}))
  const loose=[]
  for(const key of ['Z','T']){
    const mapped=onPlane(obs[key],transforms[key])
    const used=new Set()
    for(const [a,b,d]of pairRows(mapped,wide,gate)){
      tracks[b][key]={...mapped[a],distance:d}
      used.add(a)
    }
    for(let i=0;i<mapped.length;i++)if(!used.has(i))loose.push(mapped[i])
  }
  return {tracks,loose}
}
export function totals(row,kind){
  const filter=x=>x.kind===kind
  const [w,z,t]=sensors.map(s=>row.obs[s].filter(filter).length)
  const loose=row.loose.filter(filter).length
  return {w,z,t,raw:w+z+t,duplicates:z+t-loose,loose}
}
export function sequence(data){
  const transforms=Object.fromEntries(methodNames.map(k=>[k,calibration(data,k)]))
  const rows=[],serial=[0,0]
  for(const [j,items] of data.placements.entries()){
    const obs=Object.fromEntries(sensors.map((key,i)=>[key,boxes(items[i],key)]))
    const prev=rows.at(-1)?.obs.W||[]
    // Identity lasts only while consecutive reference observations agree.
    // There is no appearance embedding and no relinking after a gap.
    for(const [a,b] of pairRows(obs.W,prev,10))obs.W[a].id=prev[b].id
    for(const q of obs.W)if(!q.id)q.id=(q.kind?'P':'C')+String(++serial[q.kind]).padStart(2,'0')
    rows.push({obs,frame:2*j})
  }
  const cache=new Map()
  function read(frame,method='rigid',gate=12){
    const key=method+':'+gate
    if(!transforms[method])throw new RangeError('Unknown calibration')
    if(frame<0||frame%2!==0||frame>=2*rows.length)throw new RangeError('No common frame')
    if(!cache.has(key)){
      if(cache.size>=4)cache.delete(cache.keys().next().value)
      cache.set(key,new Map())
    }
    const store=cache.get(key)
    if(!store.has(frame)){
      const row=rows[frame/2]
      store.set(frame,{...row,...associate(row.obs.W,row.obs,transforms[method],gate)})
    }
    return store.get(frame)
  }
  return {data,transforms,read,rows}
}

export function agreement(model,method,gate=12){
  // The calibration frame is not evaluated.
  const result=[{total:0,hits:0},{total:0,hits:0}]
  for(let f=2;f<2*model.rows.length;f+=2){
    const row=model.read(f,method,gate)
    for(const c of [0,1]){
      const q=totals(row,c)
      result[c].total+=q.z+q.t
      result[c].hits+=q.duplicates
    }
  }
  return result
}
