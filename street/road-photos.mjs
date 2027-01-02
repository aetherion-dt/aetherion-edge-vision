import {linkPhotos,project,base,world,decodeCloud,boxCorners} from './road-motion.mjs'

export function recordings(model){
  const cache=new Map()
  let rapid=new Map(),dead=false
  function attach(data){
    if(!dead)rapid=linkPhotos(model.source,data)
  }
  function latest(index,tick,forceKey=false){
    const shots=!forceKey&&rapid.get(index)
    const k=Math.min(17,Math.max(0,Math.round(tick/5)))
    const sample=shots?Math.max(0,Math.min(85,Math.round(tick))):5*k
    return {sample,k:Math.round(sample/5),row:shots||model.rigs[index],j:shots?sample:k,rate:shots?10:2}
  }
  function photo(index,tick,forceKey=false){
    if(dead)return
    const {j,k,sample,row,rate}=latest(index,tick,forceKey)
    const key=index+'/'+sample
    let ready=cache.get(key)
    if(!ready){
      const im=new Image()
      im.src='data:image/webp;base64,'+row.photos[j]
      ready=im.decode().then(()=>im).catch(()=>null)
      cache.set(key,ready)
      if(cache.size>22)cache.delete(cache.keys().next().value)
    }else{
      cache.delete(key);cache.set(key,ready)
    }
    return {k,rate,key,sample,ready,index,ms:row.stamps[j]}
  }
  return {attach,photo,latest,dispose(){dead=true;cache.clear();rapid.clear()}}
}

export function fitRect(w,h,imgW,imgH){
  const f=Math.min(w/imgW,h/imgH),width=f*imgW,height=f*imgH
  return {x:(w-width)/2,y:(h-height)/2,width,height}
}
function board(el){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return null
  const d=Math.min(2,devicePixelRatio||1)
  const c=el.getContext('2d')
  const W=Math.round(w*d),H=Math.round(h*d)
  if(el.width!==W||el.height!==H){el.width=W;el.height=H}
  c.setTransform(W/w,0,0,H/h,0,0)
  return {w,h,c}
}

// Carry each annotated corner through the world and through the pose of
// the exposure. Only submillisecond clock offsets are neglected here.
export function imageBounds(row,sample,rig){
  const vertices=[]
  for(const b of row.parts){
    for(const xyz of boxCorners(b)){
      const d=world(sample.row.rig,xyz)
      const p=d.map((x,j)=>x+sample.target.center[j]-row.center[j])
      const v2=project(rig,base(sample.rig,p))
      if(v2)vertices.push(v2)
    }
  }
  if(!vertices.length)return null
  const x=vertices.map(p=>p.u),y=vertices.map(p=>p.v)
  const u=Math.max(0,Math.min(...x)),v=Math.max(0,Math.min(...y))
  const r=Math.min(1,Math.max(...x)),b=Math.min(1,Math.max(...y))
  return r>u&&b>v?[u,v,r,b]:null
}
function bracket(c,rect,bounds,estimated,positive){
  const [l,t,r,b]=bounds
  const X=rect.x+rect.width*l,Y=rect.y+rect.height*t,W=(r-l)*rect.width,H=(b-t)*rect.height
  const length=Math.max(3,Math.min(16,W*.4,H*.33))
  if(W<2||H<2)return
  c.save()
  c.shadowColor='#112331ae';c.shadowBlur=2
  c.strokeStyle=positive?'#6ffff1':'#ffbd65';c.lineWidth=2.25;c.lineCap=c.lineJoin='round'
  if(estimated)c.setLineDash([4,3])
  c.beginPath()
  for(const i of [0,1])for(const j of [0,1]){
    const x=X+i*W,y=Y+j*H
    c.moveTo(x+length*(1-i*2),y);c.lineTo(x,y);c.lineTo(x,y+length*(1-j*2))
  }
  c.stroke()
  c.restore()
}
export function paintFrame(el,im,bounds=null,flag,success,dots){
  const scale=board(el)
  if(!scale)return
  const {w,h,c}=scale
  c.fillStyle='#0f1f2a';c.fillRect(0,0,w,h)
  if(!im)return
  const rect=fitRect(w,h,im.naturalWidth,im.naturalHeight)
  c.drawImage(im,rect.x,rect.y,rect.width,rect.height)
  if(dots?.length){
    c.fillStyle='#ffca54';c.globalAlpha=.85
    const stride=Math.max(1,Math.floor(dots.length/500))
    for(let n=0;n<dots.length;n+=stride){
      const q=dots[n]
      c.fillRect(rect.x+q.u*rect.width-.75,rect.y+q.v*rect.height-.75,1.5,1.5)
    }
    c.globalAlpha=1
  }
  if(bounds)bracket(c,rect,bounds,flag,success)
}
export function sampleHits(model,index,j,id){
  const row=model.samples[index].g.get(id)
  if(!row)return []
  const data=decodeCloud(model.source.frames[index])
  const points=[]
  for(let i=0;i<data.owners.length;i++){
    if(data.owners[i]!==row.key+1||!(data.masks[i]&(1<<j)))continue
    const p=project(model.rigs[j],data.xyz.subarray(i*3,i*3+3))
    if(p?.inside)points.push(p)
  }
  return points
}
export function wipe(el,im,percent){
  const scale=board(el)
  if(!scale)return
  const {w,h,c}=scale
  c.clearRect(0,0,w,h)
  if(!im)return
  const {x,y,width,height}=fitRect(w,h,im.naturalWidth,im.naturalHeight)
  c.fillStyle='#102330'
  c.fillRect(0,0,x,h);c.fillRect(w-x,0,x,h)
  c.fillRect(0,0,w,y);c.fillRect(0,h-y,w,y)
  c.save();c.beginPath();c.rect(x,y,width*percent*.01,height);c.clip()
  c.drawImage(im,x,y,width,height)
  c.restore()
  if(percent>0&&percent<100){
    c.fillStyle='white';c.fillRect(x+width*percent*.01-1,y,2,height)
  }
  return {x,y,width,height}
}

export function inspectImage(el,im,target,zoom=false){
  const scale=board(el)
  if(!scale)return
  const {w,h,c}=scale
  const iw=im.naturalWidth,ih=im.naturalHeight
  c.fillStyle='#102330';c.fillRect(0,0,w,h)
  const ref=target.reference||target.scope
  let x=0,y=0,width=iw,height=ih
  if(zoom&&ref){
    const span=Math.max((ref[2]-ref[0])*iw,(ref[3]-ref[1])*ih,42)
    const ratio=Math.min(1,Math.max(144,span*1.88)/Math.min(iw,ih))
    width=iw*ratio;height=ih*ratio
    x=Math.max(0,Math.min(iw-width,(ref[0]+ref[2])*iw*.5-width*.5))
    y=Math.max(0,Math.min(ih-height,(ref[1]+ref[3])*ih*.5-height*.5))
  }
  const dst=fitRect(w,h,width,height)
  c.save();c.beginPath();c.rect(dst.x,dst.y,dst.width,dst.height);c.clip()
  c.drawImage(im,x,y,width,height,dst.x,dst.y,dst.width,dst.height)
  const rect={x:dst.x-dst.width*x/width,y:dst.y-dst.height*y/height,
    width:dst.width*iw/width,height:dst.height*ih/height}
  function stroke(box,tint,size){
    const [l,b,r,a]=box
    c.strokeStyle=tint;c.lineWidth=size
    c.strokeRect(rect.x+l*rect.width,rect.y+b*rect.height,(r-l)*rect.width,(a-b)*rect.height)
  }
  if(target.scope&&!zoom){
    c.setLineDash([5,4]);stroke(target.scope,'#fffbdd',1.4);c.setLineDash([])
  }
  for(const box of target.boxes){
    if(box===target.link?.det)continue
    stroke(box.rect,'#ffcc84a1',1.1)
  }
  if(target.link){
    stroke(target.link.det.rect,'#1a2834c7',4)
    stroke(target.link.det.rect,'#ffc065',2.4)
  }
  if(target.reference)bracket(c,rect,target.reference,false,true)
  c.restore()
}


export function paintRegions(el,img,list){
  paintFrame(el,img)
  const scale=board(el)
  if(!scale||!img)return
  const {w,h,c}=scale
  const r=fitRect(w,h,img.naturalWidth,img.naturalHeight)
  c.save()
  for(const {rect}of list){
    const [l,t,rgt,b]=rect
    const x=r.x+l*r.width,y=r.y+t*r.height
    const a=(rgt-l)*r.width,d=(b-t)*r.height
    if(a<3||d<3)continue
    c.strokeStyle='#452f12a0';c.lineWidth=2.4;c.strokeRect(x,y,a,d)
    c.strokeStyle='#ffbd62';c.lineWidth=1.1;c.strokeRect(x,y,a,d)
  }
  c.restore()
}
