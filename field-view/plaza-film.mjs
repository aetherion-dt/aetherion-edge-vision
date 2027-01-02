import {clamp} from './sight.mjs'

const ft='-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif'
const load=(d,i,map)=>{
  if(map.has(i))return map.get(i)
  const image=new Image()
  image.src='data:image/webp;base64,'+d.pictures[i]
  image.decoding='async'
  const entry=image.decode().then(()=>image)
  map.set(i,entry)
  return entry
}
export function filmCache(d){
  const map=new Map()
  return {
    async at(i){
      const entry=load(d,i,map)
      for(const n of map.keys())if(Math.abs(n-i)>5)map.delete(n)
      for(let j=i+1;j<=Math.min(d.path.length-1,i+3);j++)load(d,j,map).catch(()=>{})
      return entry
    },
    clear(){map.clear()}
  }
}
function focusPoint(p,d){
  if(!p||p.source==='plan')return null
  const [x,z,w,h]=d.crop
  const width=p.source==='roof'?135:p.w
  const height=p.source==='roof'?105:p.l
  return [(p.u-x)/w,(p.v-(p.source==='person'?p.l*.5:0)-z)/h,width/w,height/h]
}

function cross(ctx,w,h,cx,cy,width,height,text,tone,style,dpr){
  const x=cx-width/2,y=cy-height/2
  const l=Math.min(width*.32,12*dpr)
  ctx.save()
  ctx.shadowColor='#0c192d70';ctx.shadowBlur=3*dpr
  ctx.lineJoin='round';ctx.lineCap='round'
  ctx.strokeStyle=tone
  ctx.lineWidth=2*dpr
  if(style==='point'){
    ctx.beginPath()
    ctx.arc(cx,cy,7*dpr,0,Math.PI*2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx,cy,2.1*dpr,0,Math.PI*2)
    ctx.fillStyle=tone;ctx.fill()
  }else{
    for(const side of [1,-1])for(const edge of [1,-1]){
      const a=cx+side*width/2,b=cy+edge*height/2
      ctx.beginPath()
      ctx.moveTo(a-side*l,b)
      ctx.lineTo(a,b)
      ctx.lineTo(a,b-edge*l)
      ctx.stroke()
    }
  }
  if(text){
    ctx.shadowBlur=0
    ctx.font='700 '+(11.3*dpr)+'px '+ft
    const span=ctx.measureText(text).width+dpr*14
    const tx=clamp(cx-span/2,2*dpr,w-span-2*dpr)
    const ty=y>28*dpr?y-24*dpr:clamp(y+height+4*dpr,2*dpr,h-22*dpr)
    ctx.fillStyle='#0b2032ed'
    ctx.beginPath()
    ctx.roundRect(tx,ty,span,20*dpr,6*dpr)
    ctx.fill()
    ctx.textBaseline='middle'
    ctx.fillStyle=tone;ctx.fillText(text,tx+7*dpr,ty+10*dpr)
  }
  ctx.restore()
}

export function videoPane(canvas,d,place){
  const ctx=canvas.getContext('2d',{alpha:false})
  let draw,scale=1,x=0,y=0
  function paint(img,row,state){
    draw=()=>paint(img,row,state)
    const px=Math.min(devicePixelRatio||1,2.1)
    const w=Math.round(canvas.clientWidth*px),h=Math.round(canvas.clientHeight*px)
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const p=row.what[state.key]
    const focus=focusPoint(p,d)
    const opt=state.key==='lift'&&!p?[.662,.731]:state.key==='walk'&&!p?[.391,.394]:[.5,.5]
    const center=focus||opt
    scale=state.zoom?2.2:1
    x=clamp(.5-center[0]*scale,1-scale,0)
    y=clamp(.5-center[1]*scale,1-scale,0)
    const X=u=>w*(x+scale*u),Y=v=>h*(y+scale*v)
    ctx.drawImage(img,x*w,y*h,w*scale,h*scale)
    if(focus){
      const [u,v,a,b]=focus
      const width=Math.max(22*px,a*w*scale+px*9),height=Math.max(27*px,b*h*scale+px*10)
      cross(ctx,w,h,X(u),Y(v),width,height,p.id,p.source==='reference'?'#ffe294':'#a0ffdd','observed',px)
    }
    if(state.pointer){
      const [a,b]=state.pointer
      cross(ctx,w,h,X(a),Y(b),14*px,14*px,'','#ff95df','point',px)
    }
  }
  function pick(e){
    if(!draw)return
    const box=canvas.getBoundingClientRect()
    place([((e.clientX-box.x)/box.width-x)/scale,((e.clientY-box.y)/box.height-y)/scale])
  }
  canvas.addEventListener('click',pick)
  const watcher=new ResizeObserver(()=>draw?.())
  watcher.observe(canvas)
  return {paint,dispose(){watcher.disconnect();canvas.removeEventListener('click',pick)}}
}

export function graph(canvas,values,i,top,tone,start=0){
  const ctx=canvas.getContext('2d')
  const ratio=Math.min(2,devicePixelRatio||1)
  const width=canvas.width=canvas.clientWidth*ratio,height=canvas.height=canvas.clientHeight*ratio
  if(width<2||height<2)return
  const X=k=>ratio*4+(width-8*ratio)*(k-start)/(values.length-1)
  const Y=f=>height-4*ratio-f*(height-8*ratio)/Math.max(.001,top)
  const count=Math.min(i-start+1,values.length)
  for(const [n,t]of [[values.length,.19],[count,1]]){
    ctx.beginPath()
    ctx.strokeStyle=tone;ctx.lineWidth=ratio*1.7
    ctx.globalAlpha=t
    ctx.lineCap='round';ctx.lineJoin='round'
    let open=false
    for(let j=0;j<n;j++){
      const y=values[j]
      if(!Number.isFinite(y)){open=false;continue}
      if(open)ctx.lineTo(X(start+j),Y(y))
      else ctx.moveTo(X(start+j),Y(y))
      open=true
    }
    ctx.stroke()
  }
  ctx.globalAlpha=1
  if(Number.isFinite(values[i-start])){
    ctx.beginPath();ctx.fillStyle=tone
    ctx.arc(X(i),Y(values[i-start]),3*ratio,0,2*Math.PI)
    ctx.fill()
  }
}
