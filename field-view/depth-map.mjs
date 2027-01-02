import {clamp,rad} from './sight.mjs'

// Each cell represents a 4 × 4 block of the aligned 640 × 480 depth image.
// Zero is unavailable, not a return at the camera.
export const columns=160,rows=120
const scale=.05
export function decodeDepth(encoded){
  const raw=atob(encoded)
  if(raw.length!==columns*rows)throw new Error('Unexpected depth frame size')
  return Uint8Array.from(raw,ch=>ch.charCodeAt(0))
}
export function surface(depth,K,index){
  const value=depth[index]
  if(!value||value>240)return null
  const z=value*scale
  return [((index%columns)*4+1.5-K[4])*z/K[2],(Math.floor(index/columns)*4+1.5-K[5])*z/K[3],z]
}
export const sampleIndex=(u,v)=>clamp(Math.floor(u*columns),0,columns-1)+columns*clamp(Math.floor(v*rows),0,rows-1)
export const originOf=i=>[(i%columns+.5)/columns,(Math.floor(i/columns)+.5)/rows]
export function closestPair(frames,at){
  return frames.reduce((best,v,j)=>Math.abs(v.t-at)<Math.abs(frames[best].t-at)?j:best,0)
}

const stops=[
  [0,15,31,46],[1,255,181,78],[50,250,188,94],[85,53,208,170],
  [130,38,154,197],[190,70,103,190],[240,98,87,158]
]
export const colours=Array.from({length:256},(_,d)=>{
  if(!d||d>240)return stops[0].slice(1)
  const index=stops.findIndex(v=>v[0]>=d),a=stops[index-1],b=stops[index]
  return b.slice(1).map((v,i)=>Math.round(a[i+1]+(v-a[i+1])*(d-a[0])/(b[0]-a[0])))
})

// Coordinates are metres right, down and forward in the reference camera.
// Rendering adjacent points never fills a hole in the source depth array.
export function projectSamples(depth,K,yaw,pitch,zoom,centre=4){
  const f=K[2]/K[0]*zoom,g=K[3]/K[1]*zoom
  const a=yaw*rad,b=pitch*rad
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
  const uvz=new Float32Array(depth.length*3)
  for(let i=0;i<depth.length;i++){
    if(!depth[i]||depth[i]>240)continue
    const [x,y,z]=surface(depth,K,i)
    const dx=ca*x-sa*(z-centre),along=sa*x+ca*(z-centre)
    const dy=cb*y-sb*along,Z=centre+sb*y+cb*along
    if(Z<.2)continue
    uvz[i*3]=f*dx/Z+(K[4]+.5)/K[0]
    uvz[i*3+1]=g*dy/Z+(K[5]+.5)/K[1]
    uvz[i*3+2]=Z
  }
  return uvz
}
export function raster(uvz,depth,width,height,tile,rgba,pick,zbuffer){
  zbuffer.fill(Infinity)
  tile.fill(0xff281d11)
  pick.fill(-1)
  for(let i=0;i<depth.length;i++){
    const z=uvz[i*3+2]
    if(!z)continue
    const x=Math.floor(uvz[i*3]*width),y=Math.floor(uvz[i*3+1]*height)
    const size=clamp(Math.round(width/columns*.56*(depth[i]*scale/z)),1,6)
    if(x<0||x>=width||y<0||y>=height)continue
    const [r,g,b]=colours[depth[i]]
    for(let dy=-size;dy<=size;dy++){
      const v=y+dy
      if(v<0||v>=height)continue
      for(let dx=-size;dx<=size;dx++){
        if(x+dx<0||x+dx>=width||(Math.abs(dx)===size&&Math.abs(dy)===size))continue
        const p=v*width+x+dx
        if(z>=zbuffer[p])continue
        zbuffer[p]=z;pick[p]=i
        rgba[p*4]=r;rgba[p*4+1]=g;rgba[p*4+2]=b;rgba[p*4+3]=255
      }
    }
  }
}
