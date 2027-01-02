// Height samples are centimetres at one-metre spacing in local east/south coordinates.
export function groundAt(scene,x,z){
  const field=scene.terrain
  if(!field)return 0
  const {cm,w,h}=field
  const u=Math.max(0,Math.min(x-field.x,w-1))
  const v=Math.max(0,Math.min(z-field.z,h-1))
  const a=Math.min(w-2,Math.floor(u)),b=Math.min(h-2,Math.floor(v)),i=b*w+a
  const t=u-a,s=v-b
  const near=cm[i]*(1-t)+cm[i+1]*t
  const far=cm[i+w]*(1-t)+cm[i+w+1]*t
  return .01*(near+(far-near)*s)
}

// Keep the satellite and field overlays on the same relief. The mesh is
// rotated -90° about X by both renderers, so local Z is the height.
export function drape(plane,scene,bounds,offset=0){
  if(!scene?.terrain)return plane
  const [l,t,r,b]=bounds,a=plane.attributes.position
  for(let i=0;i<a.count;i++){
    const x=a.getX(i)+(l+r)*.5,z=(t+b)*.5-a.getY(i)
    a.setZ(i,groundAt(scene,x,z)+offset)
  }
  a.needsUpdate=true
  plane.computeVertexNormals()
  return plane
}
