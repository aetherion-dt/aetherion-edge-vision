import * as T from 'three'
import {V} from './primitives.mjs'
import {BLOCK,CLEAR} from './sight.mjs'
import {slices,visibleCone,chest} from './warehouse.mjs'

export function floorLayer(group,model,dark) {
  const {bounds}=model.data
  const [l,t,r,b]=bounds
  const stored=new Map()
  for(const tag of ['4','5'])stored.set(tag,slices(model.cameras[tag],model.solids,bounds))
  const {w,d}=stored.get('4'),pixels=new Uint8Array(w*d*4)
  const texture=new T.DataTexture(pixels,w,d)
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=T.NearestFilter
  const geometry=new T.PlaneGeometry(r-l,b-t)
  geometry.rotateX(-Math.PI/2)
  const p=new T.Mesh(geometry,new T.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false
  }))
  p.position.set((l+r)*.5,.027,(b+t)*.5)
  group.add(p)
  let previous=null
  return (cam,id,show)=>{
    p.visible=show&&!!cam
    if(!p.visible||cam===previous)return
    previous=cam
    const a=stored.get(id)||slices(cam,model.solids,bounds)
    for(let j=0;j<w*d;j++){
      const code=a.raster[j]
      const k=((d-Math.floor(j/w)-1)*w+j%w)*4
      const c=code===BLOCK?0xf06b38:code===CLEAR?0x1bb1a2:0x314668
      pixels[k]=c>>16;pixels[k+1]=c>>8;pixels[k+2]=c
      pixels[k+3]=code===BLOCK?(dark?183:159):code===CLEAR?(dark?88:68):24
    }
    texture.needsUpdate=true
  }
}

export function links(group,model) {
  const teal=0x0f9386,rust=0xd85117
  const path=new T.BufferGeometry(),n=48
  const pos=new T.BufferAttribute(new Float32Array((n+1)*3),3)
  path.setAttribute('position',pos)
  path.setIndex(Array.from({length:n},(_,i)=>[0,1+i,1+(i+1)%n]).flat())
  const cone=new T.Mesh(path,new T.MeshBasicMaterial({
    color:0x318ba4,transparent:true,opacity:.068,side:T.DoubleSide,depthWrite:false
  }))
  cone.frustumCulled=false
  cone.renderOrder=1
  group.add(cone)
  const cut=new T.Mesh(new T.SphereGeometry(.098,15,9),new T.MeshBasicMaterial({color:0xff6629}))
  group.add(cut)
  function line(tone,segments,dashed=false){
    const a=new T.BufferAttribute(new Float32Array(segments*6),3)
    const g=new T.BufferGeometry()
    g.setAttribute('position',a)
    const q=dashed?new T.LineDashedMaterial({color:tone,dashSize:.127,gapSize:.083}):new T.LineBasicMaterial({color:tone})
    const line=new T.LineSegments(g,q)
    line.frustumCulled=false
    group.add(line)
    return (values,color)=>{
      if(color)q.color.setHex(color)
      let i=0
      for(const xyz of values)a.setXYZ(i++,...xyz)
      g.setDrawRange(0,values.length)
      line.visible=i>0
      a.needsUpdate=true
      if(dashed&&i>0)line.computeLineDistances()
    }
  }
  const rays=line(0x5985a4,4),continuation=line(rust,1,true)
  const trail=line(0x285dcc,32),floor=line(0x67849e,1,true)
  const beam=new T.Mesh(new T.CylinderGeometry(.028,.028,1,9),new T.MeshBasicMaterial({color:teal}))
  group.add(beam)
  const up=V(0,1,0)
  const v=({x,h,z})=>[x,h,z]
  return (row,cam,id,show)=>{
    const result=row.seen[id].torso
    const d=row.d
    cut.visible=show&&!!result.end
    cone.visible=show&&!!cam
    beam.visible=show&&(result.status===BLOCK||result.status===CLEAR)
    const history=[]
    if(show&&d)for(let i=row.i;i>Math.max(0,row.i-26);i--){
      const a=model.rows[i].d,b=model.rows[i-1].d
      if(!a||!b)break
      history.push(v(a),v(b))
    }
    trail(history)
    floor(show&&d?[v(d),[d.x,.024,d.z]]:[])
    if(beam.visible){
      const end=result.end||{...row.p,h:chest}
      const delta=V(end.x-cam.x,end.h-cam.h,end.z-cam.z)
      beam.scale.y=delta.length()
      beam.position.set(cam.x,cam.h,cam.z).addScaledVector(delta,.5)
      beam.quaternion.setFromUnitVectors(up,delta.normalize())
      beam.material.color.setHex(result.end?rust:teal)
    }
    if(cut.visible){
      cut.position.set(...v(result.end))
      continuation([v(result.end),[row.p.x,chest,row.p.z]])
    }else continuation([])
    if(cone.visible){
      const a=v(cam),r=[]
      pos.setXYZ(0,...a)
      for(let j=0;j<n;j++){
        const side=Math.floor(4*j/n),u=(4*j/n-side)*2-1
        const x=[u,1,-u,-1][side],y=[-1,u,1,-u][side]
        const target=visibleCone(cam,model.solids,x,y,cam===row.air?3.5:5.8)
        pos.setXYZ(j+1,...target)
        if(j%(n/4)===0)r.push(a,target)
      }
      pos.needsUpdate=true
      rays(r)
    }else rays([])
  }
}
