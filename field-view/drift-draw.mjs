const main='#5dffe2',warning='#ffba65',selected='#ffdc65'
const bound=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))

function setup(node){
  const {width:w,height:h}=node.getBoundingClientRect()
  if(!w||!h)return null
  const d=Math.min(2,devicePixelRatio||1)
  const W=Math.round(w*d),H=Math.round(h*d)
  if(node.width!==W||node.height!==H){node.width=W;node.height=H}
  const c=node.getContext('2d')
  c.setTransform(W/w,0,0,H/h,0,0)
  c.clearRect(0,0,w,h)
  c.lineCap=c.lineJoin='round'
  return {c,w,h}
}

function line(c,a,b,color,width=1){
  c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function dot(c,x,y,r,color,border='#082233',stroke=1.4){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle=color;c.fill()
  c.lineWidth=stroke;c.strokeStyle=border;c.stroke()
}
function badge(c,x,y,text,w,h,r,color=selected){
  c.font='750 12px system-ui';c.textAlign='center';c.textBaseline='middle'
  const bw=Math.ceil(c.measureText(text).width)+18
  const left=x>w*.57
  const xx=bound(left?x-r-bw-20:x+r+20,5,w-bw-5)
  const yy=bound(y<h*.38?y+r+7:y-r-27,6,h-28)
  const end=[left?xx+bw-6:xx+6,yy+11]
  const v=Math.atan2(end[1]-y,end[0]-x)
  line(c,[x+r*Math.cos(v),y+r*Math.sin(v)],end,color,1.6)
  c.fillStyle=color;c.beginPath();c.roundRect(xx,yy,bw,22,5);c.fill()
  c.fillStyle='#162b34';c.fillText(text,xx+bw*.5,yy+11)
}

export function overview(canvas,image,data,trend,{k,mode,index,track,label}){
  const display=setup(canvas)
  if(!display)return []
  const {c,w,h}=display
  c.drawImage(image,0,0,1280,720,0,0,w,h)
  const pos=p=>[p[0]*w/3840,p[1]*h/2160]
  const picks=[]
  c.fillStyle='#0419283d';c.fillRect(0,0,w,h)
  if(mode==='drive'){
    const {positions}=track
    const p=positions[k]
    const y0=h*266/720,dh=h*102/720
    c.drawImage(image,0,266,1280,102,0,y0,w,dh)
    for(const y of [y0,y0+dh])line(c,[0,y],[w,y],'#efffff80')
    for(let j=1;j<=k;j++){
      if(!positions[j]||!positions[j-1])continue
      const a=pos(positions[j-1].image),b=pos(positions[j].image)
      line(c,a,b,'#0e283d8e',4)
      line(c,a,b,main,2)
    }
    for(let j=0;j<=k;j+=10){
      const p=positions[j]
      if(p)dot(c,...pos(p.image),2.7,main)
    }
    if(p){
      const [x,y]=pos(p.image),r=Math.max(10,p.hit.width*w/2560+5)
      c.strokeStyle=selected;c.lineWidth=2.5;c.beginPath()
      c.roundRect(x-r,y-r*.78,r*2,r*1.56,4);c.stroke()
      badge(c,x,y,label,w,h,r)
    }
    return picks
  }
  const from=mode==='checks'?data.controls:trend.firstCar
  const end=mode==='checks'?trend.firstCar:data.anchors.length
  const row=trend.rows[k]
  for(let i=from;i<end;i++){
    const obs=row?.offsets[i]
    const [x,y]=pos(obs?.image||data.anchors[i])
    picks.push({x,y,i})
    if(i===index)continue
    const color=trend.repeated.includes(i)?warning:main
    dot(c,x,y,w>560?3.8:2.65,obs?color:'#121d2980',obs?'#082233':'#ebeeff',1.2)
  }
  const q=picks.find(v=>v.i===index)
  if(q){
    const {x,y}=q,r=bound(w*.026,11,22)
    const col=row?.offsets[index]?selected:'#dce8f0'
    c.save()
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.clip()
    c.drawImage(image,0,0,1280,720,0,0,w,h)
    c.restore()
    c.shadowColor='#071b26';c.shadowBlur=4
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=2.4;c.stroke()
    c.shadowBlur=0
    dot(c,x,y,2.1,col,'#0a252e',.7);badge(c,x,y,label,w,h,r,col)
  }
  return picks
}

function sample(a,x,y){
  const ix=Math.floor(x),iy=Math.floor(y)
  if(ix<0||iy<0||ix>=49||iy>=49)return null
  const p=ix+iy*50,u=x-ix,v=y-iy
  return (1-v)*((1-u)*a[p]+u*a[p+1])+v*((1-u)*a[p+50]+u*a[p+51])
}
function lookup(fit,x,y){
  let u=x,v=y
  for(let k=0;k<3;k++){
    const q=fit.apply([u,v])
    u+=x-q[0];v+=y-q[1]
  }
  return [u,v]
}

// The same local crop is used in both columns. Only the road estimate
// determines the warp. The measured shift of the subject never does.
export function change(node,index,initial,current,p,fit){
  const side=34
  if(node.width!==side){node.width=side;node.height=side}
  const c=node.getContext('2d')
  const q=c.createImageData(side,side)
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const px=i+8,py=j+8,offset=4*(j*side+i)
    let v=current[index][50*py+px]
    if(fit){
      const [x,y]=lookup(fit,p[0]+px-25,p[1]+py-25)
      v=sample(current[index],x-p[0]+25,y-p[1]+25)
    }
    if(v==null)continue
    q.data[offset]=initial[index][50*py+px]
    q.data[offset+1]=q.data[offset+2]=v
    q.data[offset+3]=255
  }
  c.putImageData(q,0,0)
}
export function checkLane(a,b,image,track,response,k,referenceBox){
  for(const [i,node] of [a,b].entries()){
    const w=54,h=54
    if(node.width!==w){node.width=w;node.height=h}
    const c=node.getContext('2d')
    const obs=track.positions[k]
    c.clearRect(0,0,w,h)
    if(!obs)continue
    const {x,y}=obs.hit
    const xx=Math.round(x)-w/2,yy=Math.round(y)-h/2
    if(i===1){
      c.drawImage(image,xx,266+yy,w,h,0,0,w,h)
      if(referenceBox){
        const [u,v,r,s]=referenceBox.map(p=>4*p/3)
        c.strokeStyle='#88fffd';c.lineWidth=1.2
        c.strokeRect(u-xx,v-266-yy,r-u,s-v)
      }
    }else{
      const pixels=c.createImageData(w,h)
      for(let j=0;j<h;j++)for(let l=0;l<w;l++){
        const u=xx+l,v=yy+j
        if(u<0||v<0||u>=1280||v>=102)continue
        const val=response[u+v*1280],on=val>track.threshold
        const ptr=4*(l+j*w)
        pixels.data[ptr]=on?255:20+val
        pixels.data[ptr+1]=on?216:44+val
        pixels.data[ptr+2]=on?85:64+val
        pixels.data[ptr+3]=255
      }
      c.putImageData(pixels,0,0)
    }
  }
}

export function comparison(node,k,lines,limit,unit,dark){
  const screen=setup(node)
  if(!screen)return
  const {c,w,h}=screen,left=38,top=10,end=w-9,bottom=h-20
  const ink=dark?'#c8dee2':'#506775',grid=dark?'#39525c':'#d8e4ea'
  const colors=dark?['#ffa46a','#54e5c1']:['#c95316','#007565']
  function mapX(j){return left+(end-left)*j/100}
  function mapY(x){return bottom-(bottom-top)*x/limit}
  c.font='500 11px system-ui';c.textBaseline='middle';c.fillStyle=ink
  c.textAlign='right'
  for(const q of [0,limit/2,limit]){
    const y=mapY(q)
    line(c,[left,y],[end,y],grid)
    c.fillText(String(q),left-7,y)
  }
  c.textAlign='left';c.fillText(unit,2,bottom+11)
  c.textAlign='center'
  for(const j of [0,25,50,75,100])c.fillText((j/10)+'s',mapX(j)-(j===100?3:0),bottom+11)
  for(const i of [1,0]){
    const data=lines[i]
    c.beginPath()
    for(let j=0;j<data.length;j++){
      const y=data[j]
      if(y==null)continue
      const x=mapX(j)
      if(!j||data[j-1]==null)c.moveTo(x,mapY(y))
      else c.lineTo(x,mapY(y))
    }
    c.setLineDash(i===0?[4,4]:[])
    c.lineWidth=i===0?2:2.6;c.strokeStyle=colors[i];c.stroke()
    c.setLineDash([])
  }
  const x=mapX(k)
  line(c,[x,5],[x,bottom+3],ink,1.4)
  for(const i of [1,0]){
    const v=lines[i][k]
    if(v!=null)dot(c,x,mapY(v),i?4.8:2.8,colors[i],i?(dark?'#16252d':'white'):colors[i])
  }
}
