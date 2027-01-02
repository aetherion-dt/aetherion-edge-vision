// Sub-pixel registration of small monochrome patches at fixed pixel addresses.
// The reference patches and coordinates need only the first exposure.
const side=50, centre=25, extent=13
const minCorr=.77
function match(a,b,x,y) {
  let u=0,v=0,uu=0,uv=0,vv=0
  const k=(centre-extent)*side+centre-extent
  for(let r=k;r<k+26*side;r+=2*side){
    let j=r+y*side+x
    for(let i=r;i<r+26;i+=2,j+=2){
      const p=a[i],q=b[j]
      u+=p;v+=q;uu+=p*p;vv+=q*q;uv+=p*q
    }
  }
  const count=169
  const up=uu-u*u/count,down=vv-v*v/count
  if(up<5000||down<5000)return -1
  return (uv-u*v/count)/Math.sqrt(up*down)
}
function subpixel(A,B,x,y) {
  const start=(centre-extent)*side+centre-extent
  for(let n=0;n<7;n++){
    let sx=0,sy=0,sxx=0,syy=0,sxy=0,se=0,sxe=0,sye=0
    const l=Math.floor(x),t=Math.floor(y),dx=x-l,dy=y-t
    if(l<-11||l>10||t<-11||t>10)break
    const aa=(1-dx)*(1-dy),ab=dx*(1-dy),ba=(1-dx)*dy,bb=dx*dy
    for(let r=start;r<start+side*26;r+=side){
      let j=r+t*side+l
      for(let i=r;i<r+26;i++,j++){
        const q=B[j]*aa+B[j+1]*ab+B[j+side]*ba+B[j+side+1]*bb
        const e=A[i]-q
        const gx=.5*(A[i+1]-A[i-1]),gy=.5*(A[i+side]-A[i-side])
        sx+=gx;sy+=gy;se+=e
        sxx+=gx*gx;syy+=gy*gy;sxy+=gx*gy
        sxe+=gx*e;sye+=gy*e
      }
    }
    sxx-=sx*sx/676;syy-=sy*sy/676;sxy-=sx*sy/676
    sxe-=sx*se/676;sye-=sy*se/676
    const det=sxx*syy-sxy*sxy
    if(det<1e-5||det/(sxx+syy)<550)break
    const hx=(sxe*syy-sye*sxy)/det,hy=(sye*sxx-sxe*sxy)/det
    if(Math.max(Math.abs(hx),Math.abs(hy))>1.13)break
    const u=x+hx,v=y+hy
    if(Math.abs(u)>10.75||Math.abs(v)>10.75)break
    x=u;y=v
    if(hx*hx+hy*hy<.0001)break
  }
  return [x,y]
}
export function patchDrift(a,b){
  if(!a||!b||a.length!==side*side||b.length!==side*side)throw new RangeError('Expected two 50 pixel tiles')
  let score=-1,x=0,y=0
  for(let j=-10;j<=10;j+=2){
    for(let i=-10;i<=10;i+=2){
      const q=match(a,b,i,j)
      if(q>score){score=q;x=i;y=j}
    }
  }
  const u=x,v=y
  for(let j=Math.max(-10,v-1);j<=Math.min(10,v+1);j++)
    for(let i=Math.max(-10,u-1);i<=Math.min(10,u+1);i++){
      const q=match(a,b,i,j)
      if(q>score){score=q;x=i;y=j}
    }
  if(score<minCorr)return null
  const [dx,dy]=subpixel(a,b,x,y)
  return {dx,dy,score}
}

export function warp(H,x,y){
  const d=H[6]*x+H[7]*y+H[8]
  return [(H[0]*x+H[1]*y+H[2])/d,(H[3]*x+H[4]*y+H[5])/d]
}
const distance=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
function local(p){return [(p[0]-1920)/1920,(p[1]-1080)/1920]}
function convert(H,p){
  const [u,v]=warp(H,...local(p))
  return [1920*(u+1),1080+1920*v]
}
function solve(eqs,w){
  const a=Array.from({length:8},()=>new Float64Array(9))
  for(let k=0;k<eqs.length;k++){
    const weight=w[k]
    if(weight<=0)continue
    const {x,y,u,v}=eqs[k]
    for(const row of [[x,y,1,0,0,0,-x*u,-y*u,u],[0,0,0,x,y,1,-x*v,-y*v,v]]){
      for(let i=0;i<8;i++){
        const mult=weight*row[i]
        if(mult)for(let j=0;j<9;j++)a[i][j]+=mult*row[j]
      }
    }
  }
  const H=new Float64Array(9)
  H[8]=1
  for(let i=0;i<8;i++) {
    let r=i
    for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[r][i]))r=j
    if(Math.abs(a[r][i])<1e-8)return null
    const row=a[r]
    a[r]=a[i];a[i]=row
    for(let j=i+1;j<8;j++){
      const c=a[j][i]/row[i]
      for(let k=i;k<9;k++)a[j][k]-=c*row[k]
    }
  }
  for(let j=7;j>=0;j--){
    let val=a[j][8]
    for(let k=j+1;k<=7;k++)val-=a[j][k]*H[k]
    H[j]=val/a[j][j]
  }
  return H
}

export function fitDrift(pairs){
  const used=pairs.filter(q=>q.q&&q.q.score>=minCorr)
  if(used.length<10)return null
  const eqs=used.map(({p,q})=>{
    const uv=[p[0]+q.dx,p[1]+q.dy]
    const [x,y]=local(uv),[u,v]=local(p)
    return {x,y,u,v,p,uv}
  })
  const quality=used.map(({q})=>Math.max(.1,(q.score-.71)/.29)**2)
  let weights=quality,H
  for(const limit of [3.8,2.1,1.45,1.2,.95]){
    H=solve(eqs,weights)
    if(!H)return null
    weights=eqs.map(({p,uv},i)=>{
      const d=distance(convert(H,uv),p)/limit
      return d>=1?0:quality[i]*(1-d*d)**2
    })
  }
  H=solve(eqs,weights)
  const n=weights.filter(x=>x>0).length
  if(!H||n<10)return null
  for(const p of [[0,0],[3840,0],[3840,2160],[0,2160]]){
    if(distance(convert(H,p),p)>17)return null
  }
  return {H,n,apply:p=>convert(H,p)}
}

export function registerFrame(calibration,initial,current){
  if(calibration.length!==initial.length||initial.length!==current.length)
    throw new RangeError('Frame does not match calibration')
  const rows=initial.map((ref,i)=>({p:calibration[i],q:patchDrift(ref,current[i])}))
  return {rows,fit:fitDrift(rows)}
}
export function measureImageShift(H,localPoint,shift,fit){
  if(!shift)return null
  const {dx,dy}=shift
  const image=[localPoint[0]+dx,localPoint[1]+dy]
  const start=warp(H,...localPoint),end=warp(H,...image)
  const fixed=fit?warp(H,...fit.apply(image)):null
  return {image,start,end,fixed,raw:distance(start,end),corrected:fixed?distance(start,fixed):null}
}
