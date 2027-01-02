import {body,clamp,geometry,optics,rigAt,trackAt,sight,dist,CLEAR,BLOCK,OUT} from './sight.mjs'

// Image ticks for this audit are the original 25 Hz. The common city view
// uses the nearest original image at each 10 Hz tick. No missing detection
// is filled into the image channel in either view.
export function auditClock(s,t){
  return clamp(Math.round(t*s.crossing.fps),0,s.crossing.robot.length-1)
}
export function sourceAt(s,i){
  return s.crossing.first+i
}
export function automaticGaps(s){
  const r=s.crossing.robot
  const result=[]
  for(let i=0;i<r.length;){
    if(r[i][4]){i++;continue}
    const start=i
    while(i<r.length&&!r[i][4])i++
    result.push({start,end:i-1,frames:i-start,mid:Math.floor((start+i-1)/2)})
  }
  return result
}
export function trackerStats(s){
  const {robot,control,first,detectors}=s.crossing
  const errors=control.map(([k,x,y])=>{
    const v=robot[k-first]
    return Math.hypot((v[0]+v[2])/2-x,v[3]-y)
  }).sort((a,b)=>a-b)
  const percentile=p=>{
    const i=(errors.length-1)*p,a=Math.floor(i)
    return errors[a]+(errors[Math.ceil(i)]-errors[a])*(i-a)
  }
  return {
    frames:robot.length,checks:control.length,median:percentile(.5),p90:percentile(.9),
    accepted:robot.filter(row=>row[4]).length,
    byClass:detectors.map(rows=>[0,1,2,3].map(id=>rows.filter(row=>(row?.[0]||0)===id).length))
  }
}
// A geometric centre ray tests the same target point as the city display.
// The second indicator samples a vertical rectangle at the robot's centre.
// This is a visibility proxy, never a foreground mask or detector score.
export function silhouette(camera,target){
  const detail={}
  const status=sight(camera,target.x,target.z,target.h,target.id,detail)
  const dx=camera.x-target.x,dz=camera.z-target.z
  const norm=Math.max(.001,dist(camera,target))
  const yaw=target.yaw*Math.PI/180
  const [w,d,h]=target.size
  const width=(Math.abs(dx*Math.sin(yaw)-dz*Math.cos(yaw))*w+
    Math.abs(dz*Math.sin(yaw)+dx*Math.cos(yaw))*d)/norm
  let open=0,occluded=0,beyond=0
  const cells=[]
  for(let j=0;j<7;j++)for(let i=0;i<11;i++){
    const offset=(i-5)*width/11
    const v=sight(camera,target.x-dz*offset/norm,target.z+dx*offset/norm,
      target.floor+h*(6.5-j)/7,target.id)
    if(v===CLEAR)open++
    if(v===BLOCK)occluded++
    if(v===OUT)beyond++
    cells.push(v)
  }
  return {cells,open,occluded,beyond,status,owner:detail.hit?.owner||'',fraction:detail.f??1}
}
export function crossingFrames(s){
  const staticWorld=geometry(s)
  const {fps,robot,detectors}=s.crossing
  const records=new Map()
  return i=>{
    i=clamp(Math.round(i),0,robot.length-1)
    if(records.has(i))return records.get(i)
    const t=i/fps,v=robot[i]
    const all=s.tracks.map(tr=>trackAt(tr,t)).filter(Boolean)
    const byId=new Map(all.map(p=>[p.id,p]))
    const target=byId.get('R01')
    target.x=v[6];target.z=v[7];target.floor=v[8];target.h=v[8]+target.size[2]*.58
    const objects=staticWorld.concat(all.map(body))
    const cameras=s.cameras.map(c=>optics(rigAt(c,t,byId),objects))
    const [a,b]=cameras.map(c=>silhouette(c,target))
    // Don't retain a full angular acceleration structure per video frame.
    for(const camera of cameras)delete camera.index
    const frame={i,t,source:sourceAt(s,i),all,byId,cameras,target,a,b,
      image:v.slice(0,4),tracked:!!v[4],shift:v[9],baseline:detectors.map(det=>det[i])}
    records.set(i,frame)
    return frame
  }
}
export function sourceCrop(s,i){
  const {crops}=s.crossing
  const {width,height,top}=crops
  return {left:crops.left[i],top,width,height,tile:Math.floor(i/6),
    u:i%3*width,v:Math.floor(i%6/3)*height}
}
