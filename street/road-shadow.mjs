import * as T from 'three'
import {V} from './primitives.mjs'
import {world} from './road-motion.mjs'
import {three,terrain} from './road-section.mjs'

export function contacts(scene){
  const n=96,bytes=new Uint8Array(n*n*4)
  // Local contact shadows keep the schematic silhouettes readable on photographic surfaces.
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=Math.abs((i+.5)*2/n-1),y=Math.abs((j+.5)*2/n-1),d=x**3+y**3
    const p=(j*n+i)*4
    bytes.set([9,23,35,Math.round(135*Math.max(0,1-d)**2)],p)
  }
  const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat,T.UnsignedByteType)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const mat=new T.MeshBasicMaterial({map:tex,depthWrite:false,transparent:true,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const m=new T.InstancedMesh(g,mat,140)
  m.frustumCulled=false;m.renderOrder=3;scene.add(m)
  const pose=new T.Matrix4()
  function add(x,y,yaw,w,l){
    pose.makeRotationY(yaw)
    pose.scale(V(w,1,l));pose.setPosition(-y,terrain(x,y)+.026,-x)
    m.setMatrixAt(m.count++,pose)
  }
  return (frame,state)=>{
    m.visible=state.skin!=='points'
    if(!m.visible)return
    m.count=0
    if(!state.match){
      const [x,y]=world(frame.rig,[1.21,0,0])
      add(x,y,frame.rig.yaw,2.56,5.78)
    }
    for(const a of frame.subjects){
      if(a.distance>42)continue
      add(a.center[0],a.center[1],a.yaw,Math.max(.53,a.dimensions[1]*1.3),Math.max(.32,a.dimensions[0]*1.22))
    }
    m.instanceMatrix.needsUpdate=true
  }
}
export function wireScan(group){
  const frame=new T.Group()
  const grid=new T.GridHelper(60,60,0x799dad,0x557185)
  grid.position.y=-.327
  grid.material.transparent=true;grid.material.opacity=.27
  grid.material.depthWrite=false
  group.add(frame,grid)
  const box=new T.BoxGeometry(1,1,1)
  const edges=new T.EdgesGeometry(box);box.dispose()
  const segments=[0xf1f8ff,0xffbd6f,0xffbd6f].map(color=>{
    const lines=new T.LineSegments(edges,new T.LineBasicMaterial({color,transparent:true,opacity:.76}))
    frame.add(lines)
    return lines
  })
  return f=>{
    const {rig}=f.row
    frame.position.copy(three([rig.x,rig.y,rig.z]))
    frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
      V(rig.r[1][1],-rig.r[2][1],rig.r[0][1]),
      V(-rig.r[1][2],rig.r[2][2],-rig.r[0][2]),
      V(rig.r[1][0],-rig.r[2][0],rig.r[0][0])))
    grid.position.x=-Math.round(rig.y)
    grid.position.z=-Math.round(rig.x)
    segments[0].position.set(0,.755,-1.21)
    segments[0].scale.set(1.91,1.506,4.82)
    const parts=f.row.g.get(f.target.id).parts
    for(let j=0;j<2;j++){
      const l=segments[j+1],p=parts[j]
      l.visible=!!p
      if(!p)continue
      l.position.set(-p[3],p[4],-p[2]);l.scale.set(p[6],p[7],p[5])
      l.quaternion.set(-p[9],p[10],-p[8],p[11]).normalize()
    }
  }
}
