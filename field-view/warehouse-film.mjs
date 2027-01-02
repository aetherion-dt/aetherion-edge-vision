import {BLOCK,CLEAR,clamp} from './sight.mjs'

export function tiles(film,i){
  if(!Number.isSafeInteger(i)||i<0)throw new RangeError('Invalid frame')
  const n=Math.floor(i/film.per),local=i%film.per
  const group=film.groups[n]
  if(!group||local>group[1].length)throw new RangeError('Outside recording')
  const {width,height,size}=film
  const stride=width/size
  const patch=group[1]
  const ops=[[0,0,width,height,0,0,width,height]]
  if(local){
    let src=stride*(height/size)
    for(let k=0;k<local-1;k++){
      for(let j=1;j<patch[k].length;j+=2)src+=patch[k][j]
    }
    const cells=patch[local-1]
    for(let j=0;j<cells.length;j+=2){
      let dst=cells[j],len=cells[j+1]
      if(!(len>0&&dst>=0&&len<=stride-dst%stride&&dst+len<=width*height/(size*size)))
        throw new Error('Broken block row')
      while(len>0) {
        const w=Math.min(stride-src%stride,len)
        ops.push([(src%stride)*size,Math.floor(src/stride)*size,w*size,size,
          (dst%stride)*size,Math.floor(dst/stride)*size,w*size,size])
        src+=w;dst+=w;len-=w
      }
    }
  }
  return {n,ops}
}

// The moving subjects and small drone occupy only part of a fixed camera.
// Every sampled frame is independently addressable from its own strip.
export function filmReader(film){
  const cache=new Map()
  const raw=document.createElement('canvas')
  raw.width=film.width;raw.height=film.height
  const ctx=raw.getContext('2d',{alpha:false})
  let serial=0,dead=false,frame=-1
  function load(n){
    if(n<0||n>=film.groups.length)return
    if(!cache.has(n)){
      const img=new Image()
      img.src='data:image/webp;base64,'+film.groups[n][0]
      cache.set(n,img.decode().then(()=>img).catch(()=>null))
    }
    return cache.get(n)
  }
  async function draw(i) {
    const request=++serial
    if(dead)return null
    if(frame===i)return raw
    const {n,ops}=tiles(film,i)
    for(const k of cache.keys())if(Math.abs(k-n)>1)cache.delete(k)
    const image=await load(n)
    if(dead||serial!==request)return null
    if(!image||image.naturalWidth!==film.width)throw new Error('Unreadable recording')
    for(const op of ops)ctx.drawImage(image,...op)
    load(n+1)
    frame=i
    return raw
  }
  return {draw,dispose(){dead=true;cache.clear();raw.width=1;raw.height=1}}
}

export function windowsOf(model){
  const {width:w,height:h}=model.data.film
  let x=w/2,y=h/2,k=1
  return model.rows.map(row=>{
    const {person:p,air:d}=row.survey
    if(p.uv){
      const [a,b]=p.uv
      const [u,v]=d.uv||p.uv
      const size=clamp(Math.max(.365,Math.abs(a-u)+.18,Math.abs(b-v)+.33),.365,1)
      const destX=clamp((a+u)*.5,size/2,1-size/2)*w
      const destY=clamp((b+v)*.5+.084,size/2,1-size/2)*h
      x+=(destX-x)*.47;y+=(destY-y)*.47
      k=Math.max(size,k*.88+size*.12)
      const needX=2*Math.max(Math.abs(a-x/w),Math.abs(u-x/w))+.10
      const needY=2*Math.max(Math.abs(b-y/h),Math.abs(v-y/h))+.12
      k=Math.min(1,Math.max(k,needX,needY))
    }
    return [clamp(x-w*k*.5,0,w*(1-k)),clamp(y-h*k*.5,0,h*(1-k)),w*k,h*k]
  })
}
function badge(c,x,y,tone,title,onLeft) {
  c.font='700 20px system-ui, sans-serif'
  const w=c.measureText(title).width+24,h=34
  const l=clamp(x+(onLeft?-w-19:19),6,c.canvas.width-w-6),t=clamp(y-31,7,c.canvas.height-h-7)
  c.fillStyle=tone
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.5
  c.beginPath();c.roundRect(l,t,w,h,9);c.fill();c.stroke()
  c.textBaseline='middle'
  c.fillStyle='#fff'
  c.fillText(title,l+12,t+h*.5)
}
export function videoImage(canvas,src,row,bounds,method,words) {
  const c=canvas.getContext('2d',{alpha:false})
  const W=canvas.width,H=canvas.height
  c.drawImage(src,...bounds,0,0,W,H)
  const [l,t,w,h]=bounds
  const ax=x=>(x-l)/w*W,ay=y=>(y-t)/h*H
  if(!row.p)return
  const {air,person}=row.survey
  const box=row[method]
  if(box){
    const [,x,y,r,b]=box
    const X=ax(x),Y=ay(y),L=ax(r)-X,F=ay(b)-Y
    c.beginPath();c.roundRect(X,Y,L,F,6)
    c.strokeStyle='rgba(9,35,45,.72)';c.lineWidth=5;c.stroke()
    c.strokeStyle='#8df8e2';c.lineWidth=2.6;c.stroke()
  }
  for(const [target,name,color] of [[air,'D','#2854bd'],[person,'P','#036c62']]){
    if(!target.uv)continue
    const x=ax(target.uv[0]*src.width),y=ay(target.uv[1]*src.height)
    const visible=target.status===CLEAR,blocked=target.status===BLOCK
    const tint=visible?color:'#a24811'
    c.save()
    c.beginPath();c.arc(x,y,13,0,2*Math.PI)
    if(!visible)c.setLineDash([6,4])
    c.lineWidth=6;c.strokeStyle='rgba(15,35,54,.58)';c.stroke()
    c.lineWidth=3;c.strokeStyle=visible?'#fff':'#ffb05f';c.stroke()
    c.restore()
    const left=person.uv&&air.uv?target.uv[0]<(name==='D'?person:air).uv[0]:x>W/2
    badge(c,x,y,tint,name+(blocked?' · '+words.blocked:''),left)
  }
}
export function stillImage(canvas,entry,label) {
  const image=new Image()
  image.src='data:image/webp;base64,'+entry.shot
  return image.decode().then(()=>{
    const c=canvas.getContext('2d',{alpha:false})
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
    c.drawImage(image,0,0)
    if(label&&entry.head){
      const x=entry.head[0]*.8,y=entry.head[1]*.8
      c.beginPath();c.arc(x,y,16,0,Math.PI*2)
      c.strokeStyle='#0f2a39';c.lineWidth=5;c.stroke()
      c.strokeStyle='#88ffe7';c.lineWidth=3;c.stroke()
      badge(c,x,y,'#036c62',label,x>400)
    }
  })
}
