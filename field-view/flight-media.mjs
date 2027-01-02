import {clamp} from './sight.mjs'

// Keep every camera and its measurements on one exposure. Each video frame
// contains all four crops. No interpolation of boxes across detection gaps.
export function flightMedia(rgb,data,onFrame,onState){
  const [first,last]=data.sync,fps=data.fps
  const video=document.createElement('video')
  const shots=new Map(rgb.stills.map(([k,src])=>{
    const img=new Image()
    img.src=src
    return [k,img]
  }))
  const fallback=[...shots.keys()]
  let live=false,closed=false,ready=false,stills=false
  let clock=0,delay=0,goal=first,cursor=first,generation=0,handle=0
  const capable=!!video.requestVideoFrameCallback
  const source=URL.createObjectURL(new Blob([Uint8Array.from(atob(rgb.mp4),ch=>ch.charCodeAt(0))],{type:'video/mp4'}))
  video.muted=true
  video.playsInline=true
  video.preload='auto'
  const notify=()=>onState(live,stills)
  function stop(){
    if(capable)video.cancelVideoFrameCallback(handle)
    cancelAnimationFrame(clock)
    clearTimeout(delay)
    video.pause();live=false
  }
  function pause(){
    stop()
    notify()
  }
  function paint(k,img){
    if(closed)return
    cursor=k
    onFrame(k,img)
  }
  function nearest(k){
    return fallback.reduce((a,b)=>Math.abs(k-a)<=Math.abs(k-b)?a:b)
  }
  async function useShot(k){
    const img=shots.get(k),g=generation
    try{await img.decode()}catch{return}
    if(!closed&&g===generation&&stills)paint(k,img)
  }
  function useFallback(){
    if(closed||stills)return
    stop();ready=false;stills=true
    clearTimeout(guard)
    notify();seek(goal)
  }
  function seek(k){
    if(closed)return
    stop();generation++
    goal=clamp(Math.round(k),first,last)
    notify()
    if(stills){
      goal=nearest(goal)
      useShot(goal)
      return
    }
    if(!ready)return
    // Request the inside of a frame interval, not the preceding boundary.
    video.currentTime=(goal-first+.15)/fps
  }
  function motion(){
    if(closed||!live)return
    if(stills){
      const k=fallback.find(x=>x>cursor)
      if(!k){pause();return}
      delay=window.setTimeout(async()=>{
        if(closed||!live)return
        await useShot(k)
        motion()
      },(k-cursor)/fps*1000)
      return
    }
    const advance=(_,meta)=>{
      if(!live||closed)return
      const k=first+(meta?Math.round(meta.mediaTime*fps):Math.floor(video.currentTime*fps))
      if(!video.seeking&&video.readyState>=2&&cursor!==k)paint(clamp(k,first,last),video)
      motion()
    }
    if(capable)handle=video.requestVideoFrameCallback(advance)
    else clock=requestAnimationFrame(advance)
  }
  function play(){
    if(closed||!ready&&!stills)return
    if(live){pause();return}
    live=true;notify()
    const g=++generation
    if(stills){
      if(cursor===last)useShot(first).then(motion)
      else motion()
      return
    }
    if(cursor===last)video.currentTime=0
    video.play().catch(()=>{
      if(!closed&&live&&g===generation)pause()
    })
    motion()
  }
  video.onloadeddata=()=>{
    if(closed||stills||ready)return
    ready=true
    seek(goal)
  }
  video.onseeked=()=>{
    if(!closed&&!stills&&!video.seeking&&video.readyState>=2){
      const k=clamp(Math.floor(video.currentTime*fps)+first,first,last)
      if(!live&&k!==goal)return
      clearTimeout(guard)
      paint(k,video)
    }
  }
  video.onended=()=>{
    if(!closed&&!stills&&live){
      if(cursor!==last)paint(last,video)
      pause()
    }
  }
  video.onerror=useFallback
  const guard=window.setTimeout(useFallback,6000)
  video.src=source
  return {seek,play,pause,
    step(delta){
      if(stills)seek(fallback[clamp(fallback.indexOf(cursor)+delta,0,fallback.length-1)])
      else seek(cursor+delta)
    },
    dispose(){
      closed=true
      clearTimeout(guard)
      stop()
      video.onerror=video.onloadeddata=video.onseeked=video.onended=null
      video.removeAttribute('src');video.load()
      URL.revokeObjectURL(source)
    }}
}

const colours=['#ffc477','#60dfff']
export function paintCamera(canvas,source,crop,i,pair){
  const [left,top,w,h]=crop
  const ctx=canvas.getContext('2d')
  ctx.drawImage(source,i%2*640,Math.floor(i/2)*360,640,360,0,0,640,360)
  const tags=[]
  for(let j=0;j<2;j++){
    const box=pair[j]?.rays.find(r=>r.camera===i)?.box
    if(!box)continue
    const [x,y,bw,bh]=box
    const u=(x-left)/w*640,v=(y-top)/h*360
    const width=bw*640/w,height=bh*360/h
    ctx.lineJoin='round'
    ctx.strokeStyle='#10212c'
    ctx.lineWidth=6;ctx.strokeRect(u-3,v-3,width+6,height+6)
    ctx.strokeStyle=colours[j];ctx.lineWidth=3.5;ctx.strokeRect(u-3,v-3,width+6,height+6)
    tags.push({j,x:clamp(u-3,0,584),y:v<52?v+height+6:v-44})
  }
  for(const [i,a]of tags.entries()){
    if(i>0&&Math.abs(a.y-tags[0].y)<42&&Math.abs(a.x-tags[0].x)<58)a.x=clamp(a.x+59,0,584)
    ctx.fillStyle=colours[a.j]
    ctx.beginPath();ctx.roundRect(a.x,a.y,56,39,5);ctx.fill()
    ctx.fillStyle='#0e2431';ctx.font='bold 28px system-ui';ctx.textBaseline='middle'
    ctx.fillText('D'+(a.j+1),a.x+8,a.y+19.5)
  }
  return tags
}
