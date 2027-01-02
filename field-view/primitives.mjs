import * as T from 'three'
import { RoundedBoxGeometry } from '../motion-stage/assets/vendor/RoundedBoxGeometry.js'

export const V=(x,y,z)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
const identity=new T.Quaternion()
const temp=new T.Matrix4(),origin=V(0,0,0),size=V(1,1,1)
const rotate=new T.Quaternion()
const tint=new T.Color()

// Reuse a small set of meshes across architecture, furniture and moving objects.
export class Parts {
  constructor(group,capacity=0) {
    this.group=group
    this.capacity=capacity
    this.bins=new Map()
    this.material=new T.MeshStandardMaterial({roughness:.78,metalness:.055})
    this.lamp=new T.MeshBasicMaterial()
    this.base=null
    this.counts={}
  }
  begin() {
    this.base=null
    for(const m of this.bins.values())m.count=0
  }
  at(x,y,z,heading) {
    this.base=new T.Matrix4().makeRotationY(-heading).setPosition(x,y,z)
  }
  reset(){this.base=null}
  create(key,n) {
    const geometry={
      block:()=>new T.BoxGeometry(),
      soft:()=>new RoundedBoxGeometry(1,1,1,1,.16),
      pipe:()=>new T.CylinderGeometry(.5,.5,1,12),
      tube:()=>new T.CylinderGeometry(.5,.5,1,20),
      sphere:()=>new T.SphereGeometry(.5,12,9),
      light:()=>new T.BoxGeometry(),
      contact:()=>new T.CylinderGeometry(.5,.5,1,16),
    }[key]()
    const mesh=new T.InstancedMesh(geometry,key==='light'?this.lamp:this.material,n)
    mesh.frustumCulled=false
    if(key==='contact')mesh.material=new T.MeshBasicMaterial({transparent:true,opacity:.23,depthWrite:false})
    mesh.castShadow=key!=='light'&&key!=='contact';mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(this.capacity?T.DynamicDrawUsage:T.StaticDrawUsage)
    mesh.count=0;this.group.add(mesh)
    return mesh
  }
  emit(key,color,x,y,z,w,h,d,q) {
    if(!(h>0&&d>0&&w>0))return
    temp.compose(origin.set(x,y,z),q||identity,size.set(w,h,d))
    if(this.base)temp.premultiply(this.base)
    let bin=this.bins.get(key)
    if(this.capacity) {
      if(!bin) {bin=this.create(key,this.capacity);this.bins.set(key,bin)}
      if(bin.count>=bin.instanceMatrix.count)throw new Error('Instance buffer is full')
      bin.setColorAt(bin.count,tint.set(color));bin.setMatrixAt(bin.count++,temp)
    } else {
      if(!bin) {bin=[];this.bins.set(key,bin)}
      bin.push([color,temp.clone()])
    }
  }
  box(color,x,y,z,w,h,d,yaw=0) {
    this.emit('block',color,x,y,z,w,h,d,yaw?rotate.setFromAxisAngle(up,-yaw):identity)
  }
  soft(color,x,y,z,w,h,d){this.emit('soft',color,x,y,z,w,h,d)}
  lampAt(color,x,y,z,w,h,d){this.emit('light',color,x,y,z,w,h,d)}
  ball(color,x,y,z,w,h=w,d=w){this.emit('sphere',color,x,y,z,w,h,d)}
  post(color,x,y,z,width,h){this.emit('tube',color,x,y,z,width,h,width)}
  link(color,a,b,width,style='pipe',depth=width) {
    const delta=V(b.x-a.x,b.y-a.y,b.z-a.z)
    const h=delta.length()
    if(h<1e-5)return
    this.emit(style,color,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,h,depth,
      rotate.setFromUnitVectors(up,delta.normalize()))
  }
  bar(color,a,b,width,y,h) {
    const dx=b[0]-a[0],dz=b[1]-a[1]
    this.box(color,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz),h,width,Math.atan2(dz,dx))
  }
  flush() {
    for(const [key,bin] of this.bins) {
      let m=bin
      if(!this.capacity) {
        m=this.create(key,bin.length)
        for(const [col,matrix] of bin) {
          m.setColorAt(m.count,tint.set(col))
          m.setMatrixAt(m.count++,matrix)
        }
      }
      m.visible=m.count>0
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
    if(!this.capacity)this.bins.clear()
  }
}

export class Surfaces {
  constructor(){this.xyz=[];this.rgb=[]}
  tri(c,a,b,d) {
    this.xyz.push(...a,...b,...d)
    const {r,g,b:v}=tint.set(c)
    this.rgb.push(r,g,v,r,g,v,r,g,v)
  }
  quad(c,a,b,d,e){this.tri(c,a,b,d);this.tri(c,a,d,e)}
  roof(c,ring,y) {
    if(ring.length<3)return
    const shape=ring.map(p=>new T.Vector2(p[0],p[1]))
    const vertices=ring.map(p=>[p[0],y,p[1]])
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(shape,[]))
      this.tri(c,vertices[k],vertices[j],vertices[i])
  }
  edge(c,a,b,h0,h1) {
    this.quad(c,[a[0],h0,a[1]],[b[0],h0,b[1]],[b[0],h1,b[1]],[a[0],h1,a[1]])
  }
  extrusion(c,top,p,b,h) {
    this.roof(top,p,h)
    if(b>.1)this.roof(c,p,b)
    p.forEach((u,i)=>this.edge(c,u,p[(i+1)%p.length],b,h))
  }
  addTo(group,shadow=true) {
    if(!this.xyz.length)return
    const m=new T.BufferGeometry()
    m.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    m.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    m.computeVertexNormals()
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82,metalness:.025})
    const obj=new T.Mesh(m,mat)
    obj.castShadow=shadow;obj.receiveShadow=true;group.add(obj);return obj
  }
}

export function disposeGroup(root) {
  const mats=new Set(),geo=new Set()
  root.traverse(m=>{
    if(m.geometry)geo.add(m.geometry)
    if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>mats.add(x))
    if(m.isInstancedMesh)m.dispose()
  })
  root.removeFromParent()
  for(const m of geo)m.dispose()
  for(const m of mats){m.map?.dispose();m.dispose()}
  root.clear()
}
