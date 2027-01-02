// Causal patch tracker for small, short-lived objects in a fixed roadside view.
// A support window can be smaller than the object's box. The model keeps its
// seed or updates it slowly on strong matches. It sees no later landmarks.
export function patchStream(width,height,regions) {
  const integer=x=>Number.isSafeInteger(x)&&x>0
  if(!integer(width)||!integer(height)||!Array.isArray(regions)||regions.length<1)
    throw new RangeError('Frame or region count')
  const ids=new Set()
  const targets=regions.map(region=>{
    const {id,u,v,w,h,search=7,gate=.58,rgb=.18,adapt=0}=region
    if(!id||ids.has(id)||![u,v,w,h,search,gate,rgb,adapt].every(Number.isFinite)||
       w<7||h<7||u-w/2<0||v-h/2<0||u+w/2>=width||v+h/2>=height||
       gate<=0||gate>1||search<1||search>48||rgb<0||rgb>1||adapt<0||adapt>.2)
      throw new RangeError('Bad region')
    ids.add(id)
    return {id,u,v,w,h,search,gate,rgb,adapt,scale:1,sx:1,dx:0,dy:0,
      missed:0,retry:0,active:true,templates:null}
  })
  const luma=new Uint8Array(width*height)
  function grid(t,sx,sy) {
    const ary=[]
    const nx=t.w>90?13:7,ny=7
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++) {
      const x=Math.round(t.w*.484*sx*i/nx)
      const y=Math.round(t.h*.484*sy*j/ny)
      ary.push(x+y*width)
    }
    return Int32Array.from(ary)
  }
  let time=-Infinity,count=0
  function seed(t,buf,rate=1) {
    const o=grid(t,t.sx,t.scale)
    const colors=new Float32Array(o.length*3)
    const g=new Float32Array(o.length)
    const origin=Math.round(t.u)+width*Math.round(t.v)
    let mean=0,sq=0
    for(let k=0;k<o.length;k++){
      const q=origin+o[k]
      g[k]=rate===1?luma[q]:(1-rate)*t.templates.raw[k]+rate*luma[q]
      mean+=g[k];sq+=g[k]*g[k]
      for(let c=0;c<3;c++) {
        const v=buf[4*q+c]
        colors[3*k+c]=rate===1?v:(1-rate)*t.templates.colors[3*k+c]+rate*v
      }
    }
    const raw=g.slice()
    mean/=g.length
    const norm=Math.sqrt(Math.max(1,sq-mean*mean*g.length))
    for(let i=0;i<g.length;i++)g[i]=(g[i]-mean)/norm
    t.templates={g,colors,raw}
    if(rate===1&&norm/Math.sqrt(g.length)<6)t.active=false
  }
  function search(t,buf) {
    const {g,colors}=t.templates
    const long=t.w>90
    const gap=t.missed
    const pu=t.u+t.dx,pv=t.v+t.dy
    const rx=Math.max(4,Math.ceil(t.search*(count===1?1.45:.72)))+Math.min(11,gap)
    const ry=Math.min(8,3+Math.round((gap+t.search)/4))
    let best=null
    for(const factor of [.94,1,1.0625]){
      const sx=Math.max(.69,Math.min(1.34,t.sx*factor))
      const sy=long?1+(.3*(sx-1)):Math.max(.78,sx)
      const offset=grid(t,sx,sy)
      const marginX=Math.ceil(t.w*.5*sx)
      const marginY=Math.ceil(t.h*.5*sy)
      const left=Math.max(marginX,Math.round(pu)-rx)
      const right=Math.min(width-1-marginX,Math.round(pu)+rx)
      const top=Math.max(marginY,Math.round(pv)-ry)
      const bottom=Math.min(height-1-marginY,Math.round(pv)+ry)
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++) {
        const idx=x+width*y
        let s=0,q=0,c=0,d=0
        for(let i=0;i<offset.length;i++) {
          const p=idx+offset[i],v=luma[p]
          s+=v;q+=v*v;c+=v*g[i]
          const k=p*4,m=i*3
          d+=Math.abs(buf[k]-colors[m])+Math.abs(buf[k+1]-colors[m+1])+Math.abs(buf[k+2]-colors[m+2])
        }
        const cc=c/Math.sqrt(Math.max(1,q-s*s/offset.length))
        const color=Math.max(-1,1-d/(3*offset.length*74))
        const fit=cc*(1-t.rgb)+t.rgb*color
        const penalty=Math.min(.65,((x-pu)/rx)**2+(y-pv)**2/(ry*ry))*(count===1 ? .015 : .12)
        const rank=fit-penalty-(factor===1?0:.019)
        if(!best||rank>best.rank)best={u:x,v:y,sx,sy,fit,rank}
      }
    }
    return best
  }
  return (pixels,stamp)=>{
    if(pixels.length!==width*height*4||!Number.isFinite(stamp)||stamp<=time)
      throw new RangeError('Expected RGBA frame with increasing capture time')
    time=stamp
    for(let i=0;i<luma.length;i++){
      const p=4*i
      luma[i]=(pixels[p]*77+pixels[p+1]*150+pixels[p+2]*29+128)>>8
    }
    const report={}
    for(const t of targets) {
      if(!count)seed(t,pixels)
      if(!t.active){report[t.id]={state:'ended'};continue}
      const best=!count?{u:t.u,v:t.v,sx:1,sy:1,fit:1}:search(t,pixels)
      if(!best||best.fit<t.gate+(t.missed ? .04 : 0)) {
        t.missed++
        t.retry=0
        t.u+=t.dx;t.v+=t.dy;t.dx*=.975;t.dy*=.8
        if(!best||t.missed>36)t.active=false
        report[t.id]={state:t.active?'missing':'ended',fit:best?.fit}
        continue
      }
      const alpha=t.missed ? .15 : count<3 ? .85 : .44
      t.dx+=alpha*(best.u-t.u-t.dx)
      t.dy+=alpha*(best.v-t.v-t.dy)
      Object.assign(t,{sx:best.sx,scale:best.sy,u:best.u,v:best.v})
      if(t.missed&&++t.retry<3){
        report[t.id]={state:'pending',fit:best.fit}
        continue
      }
      if(count&&!t.missed&&t.adapt&&best.fit>Math.max(.72,t.gate+.14))seed(t,pixels,t.adapt)
      report[t.id]={state:'observed',u:t.u,v:t.v,w:t.w*t.sx,h:t.h*t.scale,
        fit:Math.min(1,best.fit),reacquired:t.missed>0}
      t.missed=0;t.retry=0
    }
    count++
    return report
  }
}
