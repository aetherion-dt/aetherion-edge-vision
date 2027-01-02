// Turn image detections into provisional ground contacts. The only model
// inputs are camera calibration, vehicle poses, full views, fixed tiles and
// optional surface observations. Projected reference boxes are not inputs.
import {direction,world,pose} from './road-motion.mjs'
import {merge} from './road-observe.mjs'

const sq=x=>x*x
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const typical=[
  [.63,.58,1.72],[1.91,.62,1.12],[4.42,1.82,1.53],
  [2.27,.89,1.32],[10,2.53,3.17],[6.6,2.41,2.85]
]
const groupFor=['person','bike','car','moto','car','car']
const width=r=>r[2]-r[0],height=r=>r[3]-r[1],mid=r=>(r[0]+r[2])*.5
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))

function backProject(cam,rect,category){
  const [l,top,r,bottom]=rect
  const u=(l+r)*.5
  const lower=direction(cam,u,bottom)
  if(!(lower[2]<-.017)||cam.o[2]<.4)return null
  const depth=-cam.o[2]/lower[2]
  const full=bottom<.988
  const topZ=direction(cam,u,top)[2]
  const heightOnPlane=cam.o[2]+topZ*depth
  const sensed=height(rect)*cam.h*depth/cam.fy
  const h=typical[category][2]
  if(!Number.isFinite(depth)||depth>45)return null
  if(full&&top>.005&&(heightOnPlane<h*.41||heightOnPlane>h*1.82||sensed<.15))return null
  if(!full&&l<.01&&r>.99)return null
  const pos=lower.map((v,i)=>cam.o[i]+v*depth)
  // A flat road biases pavement users outwards. A plausible object-height
  // prior tempers that bias when head and feet both fit in the image.
  if(full&&top>.012&&category===0){
    const elev=ray=>ray[2]/Math.hypot(ray[0],ray[1])
    const d=h/(elev(direction(cam,u,top))-elev(lower))
    const z=cam.o[2]+d*elev(lower)
    const weight=Math.min(.85,Math.max(0,(bottom-.31)*5))
    const level=clamp(z,.07,.54)*weight
    for(let i=0;i<2;i++)pos[i]-=level*lower[i]/(-lower[2])
  }
  if(category===2||category>=4){
    for(let i=0;i<2;i++)pos[i]-=.11*lower[i]/(-lower[2])
    // A near edge of the vehicle contacts the ground in the image. A
    // half-extent along the sight line approximates its plan centre.
    const [length,w]=typical[category],hypot=Math.hypot(lower[0],lower[1])
    pos[0]+=lower[0]/hypot*length*.45
    pos[1]+=lower[1]/hypot*w*.45
  }
  pos[2]=h*.5
  const aspect=Math.abs(Math.log(Math.max(.1,heightOnPlane/h)))
  return {pos,weight:(full ? 1 : .49)*(l<.008||r>.992 ? .62 : 1)*Math.exp(-aspect*.57)}
}

function lift(cam,det,lidar){
  const {rect,category,observation,score}=det
  if(!typical[category]||score<.26)return null
  const ground=backProject(cam,rect,category)
  let point,weight,count=0,mass=0
  if(lidar&&observation){
    const [x,y,z,n,share]=observation
    point=[x/100,y/100,z/100]
    count=n;mass=share
    if(category===2||category>=4){
      const [l,w]=typical[category]
      const dx=point[0]-cam.o[0],dy=point[1]-cam.o[1]
      const a=Math.hypot(dx,dy)
      point[0]+=clamp(dx/Math.max(.5,a)*2,-1,1)*l*.414
      point[1]+=clamp(dy/Math.max(.5,a)*1.55,-1,1)*w*.48
    }
    weight=.72+.12*Math.min(1,n/70)+.16*share
  }else if(ground){
    point=ground.pos
    weight=ground.weight*.715
  }else return null
  if(Math.hypot(point[0],point[1])>34||Math.abs(point[1])<.94&&point[0]>-1.02&&point[0]<3.56)return null
  const merit=weight*(.31+score*.69)
  return {point,count,mass,rect,category,score,j:cam.index,merit,group:groupFor[category],rider:false}
}

// Match a rider with a visible bicycle only when both geometry and image
// layout agree. A bicycle can be cut off at the lower image edge.
function attachRiders(rows,all,cam){
  const pairs=[]
  for(const person of rows.filter(q=>q.group==='person')){
    const a=person.rect
    for(const b of all){
      if(b.category!==1&&b.category!==3)continue
      const bike=rows.find(t=>t.rect===b.rect)
      const u=b.rect
      const dx=Math.abs(mid(a)-mid(u))
      if(dx>Math.max(width(a),width(u))*.58||a[1]>=u[1]||u[1]<a[1]+height(a)*.25||
        a[3]<u[1]-height(u)*.09||u[3]<a[3]-.13*height(a))continue
      const same= Math.min(a[2],u[2])-Math.max(a[0],u[0])
      if(same<Math.min(width(a),width(u))*.28)continue
      const gap=bike?distance(bike.point,person.point):.3
      if(gap>(bike?.count&&person.count ? .86 : 1.55))continue
      const merit=b.score+.45*person.score-.26*gap-.31*dx/width(u)
      if(merit>.26)pairs.push({person,b,bike,merit})
    }
  }
  const used=new Set()
  for(const {person,b,bike}of pairs.sort((a,b)=>b.merit-a.merit)){
    if(used.has(b)||used.has(person))continue
    used.add(person);used.add(b)
    person.group=groupFor[b.category]
    person.category=b.category;person.rider=true;person.device=b.rect
    person.score=Math.min(person.score,b.score)
    person.merit*=.78+b.score*.3
    if(bike){
      if((bike.count&&!person.count)||bike.merit>person.merit*1.6){
        person.point=bike.point
        person.count=bike.count
        person.mass=bike.mass
      }
      used.add(bike)
    }
    if(!person.count){
      // Feet can be high on pedals. Use the lower wheel to constrain
      // depth while estimating the bearing from the upper body.
      const r=person.rect,lower=Math.max(r[3],b.rect[3])
      const ray=direction(cam,mid(r),lower)
      if(ray[2]<-.035&&lower<.986&&b.rect[3]>r[3]-.025){
        const dist=-cam.o[2]/ray[2]
        const dx=dist*ray[0],dy=dist*ray[1]
        const wheel=Math.min(.64,.075*Math.hypot(dx,dy))
        person.point=[cam.o[0]+dx+wheel*Math.sign(dx),cam.o[1]+dy,.76]
        person.merit=Math.max(person.merit,.64*person.score)
      }
    }
  }
  return rows.filter(o=>o.rider||!used.has(o))
}

function proximity(a,b){
  if(a.group==='car'||b.group==='car')return a.group===b.group?2.3:0
  if(a.group!==b.group){
    if(a.rider||b.rider)return .72
    if(a.group==='person'||b.group==='person')return 0
    return .67
  }
  return a.group==='person' ? .54 : a.rider||b.rider ? .85 : .46
}
function unify(dets,rig){
  const merged=[]
  for(const t of dets.sort((a,b)=>b.merit-a.merit)){
    let best,dist=Infinity
    for(const a of merged){
      const radius=proximity(a,t)
      const gap=distance(t.point,a.point)
      if(!radius||gap>=radius||gap>=dist)continue
      if(a.views.some(v=>v.j===t.j&&v.group===t.group)&&gap>radius*.5)continue
      best=a;dist=gap
    }
    if(!best){
      merged.push({...t,views:[t]})
      continue
    }
    best.views.push(t)
    if(t.rider&&!best.rider&&best.group!=='car'){
      best.group=t.group;best.category=t.category;best.rider=true
    }
  }
  for(const a of merged){
    // Avoid giving several overlapping crops of the same camera a vote.
    const views=[...new Set(a.views.map(v=>v.j))].map(j=>a.views.find(t=>t.j===j))
    const sum=views.reduce((v,p)=>v+sq(p.merit),0)
    a.point=a.point.map((_,i)=>views.reduce((v,p)=>v+p.point[i]*sq(p.merit),0)/sum)
    a.source=views.some(v=>v.count>0)?'lidar':'image'
    a.place=world(rig,a.point)
    a.merit=Math.min(1,a.merit+(views.length-1)*.08)
  }
  return merged
}

export function exposures(cams,poses,frames,side,options={}){
  const byCam=new Map((side||[]).map(q=>[q.id,q.boxes]))
  const {lidar=true,tiles=false,intermediate=true}=options
  return poses.map((p,i)=>{
    const rig=pose(p),key=i%5===0,frame=key?frames[i/5]:null
    const views=[]
    for(const c of cams){
      const j=c.index
      const boxes=key?frame.full[j]:intermediate?byCam.get(c.id)?.[i]:null
      if(!boxes)continue
      const list=merge(key&&tiles?boxes.concat(frame.tiles[j]):boxes)
      const rows=list.map(t=>lift(c,t,lidar)).filter(Boolean)
      views.push({j,list,rows:attachRiders(rows,list,c)})
    }
    const clusters=unify(views.flatMap(v=>v.rows),rig)
    return {tick:i,key,rig,views,clusters}
  })
}


// Rectangular shortest augmenting paths. Dummy columns cost one missed
// assignment. Impossible pairs never edge out a dummy. Returns row -> column.
export function couple(rows,cols,cost,missing=1){
  const n=rows.length,m=cols.length,width=m+n
  if(!n||!m)return rows.map(()=>-1)
  const c=rows.map(r=>cols.map(q=>cost(r,q)))
  const u=new Float64Array(n+1),v=new Float64Array(width+1)
  const prev=new Int32Array(width+1),p=new Int32Array(width+1)
  for(let i=1;i<=n;i++){
    const dist=new Float64Array(width+1).fill(Infinity)
    const seen=new Uint8Array(width+1)
    p[0]=i
    let j=0
    do{
      seen[j]=1
      const cur=p[j]
      let best=Infinity,next=0
      for(let k=1;k<=width;k++){
        if(seen[k])continue
        const d=(k>m?missing:c[cur-1][k-1])-u[cur]-v[k]
        if(d<dist[k]){dist[k]=d;prev[k]=j}
        if(dist[k]<best){best=dist[k];next=k}
      }
      for(let k=0;k<=width;k++){
        if(seen[k]){u[p[k]]+=best;v[k]-=best}
        else dist[k]-=best
      }
      j=next
    }while(p[j])
    do{
      const k=prev[j];p[j]=p[k];j=k
    }while(j)
  }
  const matches=rows.map(()=>-1)
  for(let j=1;j<=m;j++)if(p[j]&&c[p[j]-1][j-1]<missing)matches[p[j]-1]=j-1
  return matches
}

function propagate(prev,tick){
  const dt=(tick-prev.last)*.1
  return prev.center.map((x,i)=>x+prev.v[i]*dt)
}
function travelCost(prev,d,tick){
  const dt=(tick-prev.last)*.1
  const car=d.group==='car'
  if(car!==(prev.group==='car'))return Infinity
  const gap=distance(propagate(prev,tick),d.place)
  const fast=car||d.rider||prev.rider
  const noise=(car?1.25:prev.rider?.56:.42)+(d.source==='image'?.77:.23)
  const speed=prev.count<3?(car?14:fast?6.9:3.3):(car?6.8:fast?4:2.1)
  const gate=noise+dt*speed
  if(gap>gate)return Infinity
  const classCost=d.group===prev.group?0:(prev.rider||d.rider?.13:.38)
  const confirmation=prev.confirmed?.06:0
  return .78*gap/gate+classCost+.09*(1-d.merit)+.036*dt-confirmation
}
function start(d,tick,id){
  const vehicle=d.group==='car'
  const yaw=(vehicle||d.rider?0:d.group==='bike'?-Math.PI/2:0)
  const locked=d.source==='lidar'&&d.merit>.5
  return {key:id,id:'estimate-'+id,source:d.source,row:d,center:d.place.slice(),v:[0,0,0],
    first:tick,last:tick,count:1,group:d.group,rider:d.rider,yaw,
    confirmed:locked||d.merit>.52&&d.views.length>1,
    anchor:{at:d.place,tick},measured:d.source==='lidar'?tick:null,length:0}
}
function refine(prev,d,tick){
  const fused=d.source==='lidar'
  const hasDepth=prev.measured!=null&&tick-prev.measured<5
  const vehicle=d.group==='car'
  const observationGap=tick-prev.last
  const prediction=propagate(prev,tick)
  const inertia=fused?.83:hasDepth?.18:observationGap>2?.68:.47
  const gain=clamp(inertia*(.67+.48*d.merit),.13,.94)
  const center=prediction.map((m,i)=>m+gain*(d.place[i]-m))
  const dt=(tick-prev.anchor.tick)*.1
  const v=prev.v.slice()
  const horizon=fused&&prev.measured!==null?.28:.36
  const anchor=dt>=horizon?{tick,at:center}:prev.anchor
  const rider=d.rider||prev.rider&&prev.last-prev.first>=1
  let yaw=prev.yaw
  if(dt>=horizon||prev.count<4&&dt>=.18){
    const limit=vehicle?15:rider?8:3.6
    const weight=prev.count<=3?.79:fused?.52:.41
    for(let i=0;i<2;i++){
      const raw=clamp((center[i]-prev.anchor.at[i])/dt,-limit,limit)
      v[i]+=weight*(raw-v[i])
    }
    if(Math.hypot(v[0],v[1])>(vehicle?2.9:rider?.98:.7)){
      const angle=Math.atan2(v[1],v[0])
      const dYaw=delta(yaw,angle)
      yaw+=rider||vehicle?clamp(dYaw,-.33,.33)*.57:dYaw*.66
    }
  }
  return {...prev,center,v,anchor,yaw,row:d,last:tick,source:d.source,rider,
    measured:fused?tick:prev.measured,
    count:prev.count+1,group:rider&&d.group==='person'?prev.group:d.group,
    confirmed:prev.confirmed||d.merit>.26&&observationGap<=5,
    length:prev.length+distance(center,prev.center)}
}
function drawPoint(track,tick){
  const group=track.group
  const type=group==='bike'?track.rider?'cycle':'bicycle':group==='moto'?'motorcycle':group
  const dimensions=typical[group==='car'?2:group==='bike'?1:group==='moto'?3:0]
  const height=type==='cycle'?1.73:dimensions[2]
  const center=propagate(track,tick);center[2]=height*.5
  return {...track,center,at:center,type,dimensions,low:0,high:height,age:tick-track.last}
}

export function estimateTracks(input){
  // Forward-only. Seeking reconstructs a previously computed prefix. No
  // backward smoothing or ground-truth position is used to bridge dropouts.
  let tracks=[],anchors=[],last=-1,id=0
  return input.map(row=>{
    const {tick,key,clusters}=row
    if(tick<=last||!Number.isInteger(tick))throw new RangeError('Time must increase')
    last=tick
    const newRows=clusters.filter(d=>d.merit>.19)
    // The slower all-around pass keeps its own association history. A
    // side-only frame can refine display between passes, not rewrite it.
    const active=(key?anchors:tracks).filter(t=>tick-t.last<=10)
    const plan=couple(active,newRows,(t,o)=>travelCost(t,o,tick))
    const taken=new Set(plan)
    tracks=active.map((t,i)=>plan[i]<0?t:refine(t,newRows[plan[i]],tick))
    for(let j=0;j<newRows.length;j++){
      if(key&&!taken.has(j))tracks.push(start(newRows[j],tick,++id))
    }
    if(key)anchors=tracks
    const shown=tracks.filter(t=>{
      if(tick===t.last)return t.confirmed||t.row.source==='lidar'&&t.row.merit>.31
      return !key&&t.confirmed&&tick-t.last<5
    }).map(t=>drawPoint(t,tick))
    return {tick,subjects:shown,rig:row.rig,key,inputs:row.views.length}
  })
}
