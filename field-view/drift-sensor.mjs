import {evaluateShift,unpackSheet,repeatScore,spread,yellowCandidates,laneFollower,lanePositions,laneAudit} from './drift-series.mjs'

function greyReader(){
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  return async function read(src,w,h){
    const img=new Image()
    img.src='data:image/png;base64,'+src
    await img.decode()
    if(img.naturalWidth!==w||img.naturalHeight!==h)throw new RangeError('Unexpected sensor size')
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h
    }
    c.drawImage(img,0,0)
    return c.getImageData(0,0,w,h).data
  }
}

export async function driftSensor(data,trace,progress,signal){
  const {frameCount,anchors,controls,held,vehicles}=data
  if(trace?.id!=='songdo'||frameCount!==101||anchors?.length!==84||controls!==32||held!==24||vehicles?.length!==28)
    throw new RangeError('Missing Songdo control set')
  const reference=trace.tracks.find(t=>t.id==='C22')
  if(!reference)throw new RangeError('Missing Songdo comparison')
  const rows=[],patches=[],contrast=[],repeated=[]
  const a=greyReader(),b=greyReader()
  const firstCar=controls+held
  for(let start=0;start<frameCount;start+=8){
    const slot=start/8,n=Math.min(8,frameCount-start)
    const [p,q]=await Promise.all([a(data.sheets[slot],600,n*350),b(data.signal[slot],1280,n*102)])
    if(signal.aborted)return
    const tiles=unpackSheet(p,n)
    for(let i=0;i<n;i++){
      const bytes=new Uint8Array(1280*102)
      for(let j=0,k=4*i*bytes.length;j<bytes.length;j++,k+=4)bytes[j]=q[k]
      contrast.push(bytes)
      patches.push(tiles[i])
      rows.push(evaluateShift(data,patches[0],tiles[i]))
    }
    progress(rows.length/frameCount)
    await new Promise(resolve=>setTimeout(resolve,0))
    if(signal.aborted)return
  }
  for(let i=controls;i<firstCar;i++)if(repeatScore(patches[0][i])>.96)repeated.push(i)
  function track(threshold){
    const next=laneFollower()
    const steps=contrast.map((frame,i)=>next(i,yellowCandidates(frame,1280,102,threshold)))
    const positions=lanePositions(data.H,rows,steps)
    return {threshold,positions,...laneAudit(positions,reference)}
  }
  return {rows,patches,contrast,repeated,firstCar,track,
    checks:spread(rows,controls,held),roofs:spread(rows,firstCar,vehicles.length)}
}

// A single video decoder serves overview and crops. A superseded request never
// paints a new overlay on an old frame.
export function droneFrames(source,ready,failed){
  const v=document.createElement('video')
  const controller=new AbortController()
  const cache=new Map()
  let dead=false,active=-1,desired=-1,src
  v.muted=true;v.playsInline=true;v.preload='auto'
  function error(){
    if(!dead)failed()
  }
  function pump(){
    if(dead||!Number.isFinite(v.duration)||active>=0||desired<0||cache.has(desired))return
    active=desired
    try{v.currentTime=active*.1+.015}catch{error()}
  }
  v.onloadeddata=pump
  v.onseeked=async()=>{
    const key=active
    if(dead||key<0)return
    try{
      if(Math.abs(v.currentTime-.1*key)>.042)throw Error('Unexpected image time')
      const frame=await createImageBitmap(v)
      if(dead){frame.close();return}
      if(frame.width!==1280||frame.height<720){frame.close();throw Error('Unexpected overview')}
      if(cache.size>=5){
        const old=cache.keys().next().value
        cache.get(old)?.close?.();cache.delete(old)
      }
      cache.set(key,frame)
      active=-1
      if(key===desired)ready(key,frame)
      pump()
    }catch{error()}
  }
  v.onerror=error
  async function boot(){
    try{
      const response=await fetch(source.startsWith('data:')?source:'data:video/mp4;base64,'+source,{signal:controller.signal})
      if(!response.ok)throw Error('Movie unavailable')
      const blob=await response.blob()
      if(dead)return
      src=URL.createObjectURL(blob)
      v.src=src
    }catch{error()}
  }
  boot()
  function dispose(){
    dead=true;controller.abort()
    v.onloadeddata=v.onseeked=v.onerror=null
    v.pause();v.removeAttribute('src');v.load()
    if(src)URL.revokeObjectURL(src)
    for(const q of cache.values())q.close?.()
    cache.clear()
  }
  return {dispose,read(k){
    if(dead)return
    desired=k
    if(cache.has(k))ready(k,cache.get(k))
    else pump()
  }}
}
