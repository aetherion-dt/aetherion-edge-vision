import {clamp} from './sight.mjs'

// Always draw the exact numbered image. A joint label exists for many more
// frames than the packaged picture samples; never reuse the last picture.
export function lensFilm(canvas,model,pick){
  const ctx=canvas.getContext('2d',{alpha:false})
  const images=new Map(),data=model.data
  let state,row,label,teardown=false,points=[],seq=0
  function load(frame,lens){
    const key=lens+frame
    const src=data.frames[lens][frame]
    if(!src)return Promise.reject(new RangeError('No image for this frame'))
    if(!images.has(key)){
      const image=new Image()
      image.src='data:image/webp;base64,'+src
      images.set(key,image.decode().then(()=>image))
    }
    return images.get(key)
  }
  function draw(img){
    const {lens:key,focus,inspect}=state
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||teardown)return
    const ratio=Math.min(2,devicePixelRatio||1)
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.fillStyle='#152433';ctx.fillRect(0,0,w,h)
    const [W,H]=data.dimensions[key]
    const target=row.tracks.find(p=>p.id===focus)
    const match=target?.[key]
    const box=match?.source||match
    let sw=W,sh=H,ox=0,oy=0
    if(inspect&&box){
      const extent=state.kind?Math.max(box.h*5,H*.22):Math.max(box.h*4,H*.36)
      sh=Math.min(H,extent);sw=Math.min(W,sh*w/h)
      ox=clamp(box.x-sw/2,0,W-sw);oy=clamp(box.y-sh/2,0,H-sh)
    }
    const scale=Math.min(w/sw,h/sh)
    const dw=sw*scale,dh=sh*scale,l=(w-dw)/2,t=(h-dh)/2
    const u=a=>(a-ox)*scale+l,v=b=>(b-oy)*scale+t
    ctx.drawImage(img,ox*img.width/W,oy*img.height/H,sw*img.width/W,sh*img.height/H,l,t,dw,dh)
    ctx.save();ctx.beginPath();ctx.rect(l,t,dw,dh);ctx.clip()
    points=[]
    function outline(q,mode){
      const cx=u(q.x),cy=v(q.y),a=Math.max(5,q.w*scale),b=Math.max(7,q.h*scale)
      if(cx+a/2<l||cy+b/2<t||cx-a/2>l+dw||cy-b/2>t+dh)return
      ctx.lineJoin='round'
      ctx.lineWidth=mode===1?4.5:2.5;ctx.strokeStyle='#071f28aa';ctx.setLineDash([])
      ctx.strokeRect(cx-a/2,cy-b/2,a,b)
      ctx.lineWidth=mode===1?2.8:1.25
      if(mode===2)ctx.setLineDash([3,2])
      ctx.strokeStyle=mode===1?'#ffd576':mode===2?'#ff8054':q.kind?'#74f9f1':'#e0fff8'
      ctx.strokeRect(cx-a/2,cy-b/2,a,b);ctx.setLineDash([])
      if(mode===1){
        const tx=clamp(cx-21,l+3,l+dw-45)
        const ty=cy-b/2>t+24?cy-b/2-24:clamp(cy+b/2+3,t+4,t+dh-22)
        ctx.fillStyle='#ffda82';ctx.fillRect(tx,ty,42,20)
        ctx.fillStyle='#12262e';ctx.font='bold 12px system-ui,sans-serif'
        ctx.textAlign='center';ctx.fillText(focus,tx+21,ty+14)
      }
    }
    for(const tr of row.tracks){
      const p=tr[key]?.source||tr[key]
      if(!p)continue
      points.push({x:u(p.x),y:v(p.y),id:tr.id})
      if(tr.id!==focus&&tr.kind===state.kind&&!inspect)outline(p,0)
    }
    for(const r of row.loose)if(r.key===key&&r.kind===state.kind)outline(r.source,2)
    if(box)outline(box,1)
    ctx.restore()
    canvas.dataset.frame=String(row.frame)
    canvas.dataset.lens=key
    canvas.setAttribute('aria-label',label)
  }
  let last
  async function show(r,s,text){
    const request=++seq
    const image=await load(r.frame,s.lens)
    if(teardown||request!==seq)return false
    state={...s};row=r;label=text;last=image
    draw(image)
    return true
  }
  function tap(e){
    const a=canvas.getBoundingClientRect(),x=e.clientX-a.left,y=e.clientY-a.top
    const closest=points.map(p=>[Math.hypot(x-p.x,y-p.y),p.id]).sort((a,b)=>a[0]-b[0])[0]
    if(closest?.[0]<=26)pick(closest[1])
  }
  const ob=new ResizeObserver(()=>{if(last)draw(last)})
  canvas.addEventListener('click',tap);ob.observe(canvas)
  return {show,warm:f=>load(f,'T'),destroy(){
    teardown=true;seq++;last=null;images.clear();canvas.removeEventListener('click',tap);ob.disconnect()
  }}
}
