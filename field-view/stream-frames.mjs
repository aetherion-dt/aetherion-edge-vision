import {delayedHeads,streetSensor} from './street-sensor.mjs'

// Decode up to six fixed, full-width strips together. No moving crop or
// reference coordinate is needed to recover the next camera frame.
export function streamFrames(s){
  const {w,h,per,start,end,strips}=s.stream
  if(w!==1280||h!==192||start!==680||end!==865||per!==6||strips.length!==31)
    throw new RangeError('Unexpected Tallinn frame set')
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
  const cache=new Map(),frames=[]
  const sensor=streetSensor(s),heads=delayedHeads(s)
  let dead=false,current=-1
  function decode(slot){
    if(slot>=strips.length||slot<0||dead)return
    if(!cache.has(slot)) {
      const image=new Image()
      image.src='data:image/webp;base64,'+strips[slot]
      const ready=image.decode().then(()=>{
        if(image.naturalWidth!==w||image.naturalHeight!==h*per)return null
        return image
      }).catch(()=>null)
      cache.set(slot,ready)
    }
    return cache.get(slot)
  }
  async function paint(j) {
    if(!Number.isSafeInteger(j)||j<0||j>end-start)throw new RangeError('Outside stream')
    if(j===current||dead)return
    const n=Math.floor(j/per)
    const img=await decode(n)
    if(dead)return
    if(!img)throw new Error('Cannot decode street image')
    if(j%per===0||j!==current+1) {
      decode(n+1);decode(n+2)
      for(const k of cache.keys())if(k<n-2||k>n+2)cache.delete(k)
    }
    c.drawImage(img,0,j%per*h,w,h,0,0,w,h)
    current=j
  }
  // One consumer drains the stream in order, including frames passed by a
  // time jump. Going backwards reads only previously computed results.
  async function advance() {
    const j=frames.length
    await paint(j)
    if(dead)return null
    const t0=performance.now()
    const pixels=c.getImageData(0,0,w,h).data
    const f=sensor.consume(pixels,start+j)
    f.heads=heads(f)
    f.ms=performance.now()-t0
    frames.push(f)
    return f
  }
  return {frames,advance,canvas,paint,samples:sensor.samples,max:end-start,
    dispose(){dead=true;cache.clear();canvas.width=canvas.height=1}}
}

export function coverage(frames,id,until){
  let still=0,follow=0,seen=0
  for(let j=0;j<=until;j++){
    const pair=frames[j].heads[id]
    if(pair.still.mask!=null)seen++
    if(pair.still.mask===1)still++
    if(pair.follow.mask===1)follow++
  }
  return {seen,still,follow}
}

export function paintRail(canvas,frames,id,mode){
  const n=canvas.width,h=canvas.height
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,n,h)
  for(let j=0;j<frames.length;j++){
    const value=frames[j].heads[id][mode].mask
    ctx.fillStyle=value==null?'#8998a5':value===1?(mode==='still'?'#487cb5':'#0b9881'):'#e37b39'
    ctx.fillRect(j,0,1,h)
  }
}
