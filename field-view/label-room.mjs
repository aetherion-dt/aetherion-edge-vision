// A label can approach the edge of the map from any direction. Move it
// just far enough to clear a control or a higher-priority label. Searching
// the edges also handles the floating follow button on narrow screens.
export function clearPosition(preferred,box,size,reserved){
  const [w,h]=box,[width,height]=size
  if(width>w-6||height>h-6)return null
  const clip=(v,limit)=>Math.min(Math.max(v,3),limit-3)
  const ox=clip(preferred[0],w-width),oy=clip(preferred[1],h-height)
  const fits=(x,y)=>reserved.every(([l,t,r,b])=>x+width<=l||x>=r||y+height<=t||y>=b)
  if(fits(ox,oy))return [ox,oy]
  const xs=new Set([ox]),ys=new Set([oy])
  for(const [l,t,r,b] of reserved){
    xs.add(clip(l-width,w-width));xs.add(clip(r,w-width))
    ys.add(clip(t-height,h-height));ys.add(clip(b,h-height))
  }
  let cost=Infinity,best=null
  for(const y of ys)for(const x of xs){
    const d=(x-ox)**2+(y-oy)**2
    if(d<cost&&fits(x,y)){cost=d;best=[x,y]}
  }
  return best
}

export function controlRects(origin,selectors){
  const rect=origin.getBoundingClientRect(),reserved=[]
  for(const m of origin.parentNode.querySelectorAll(selectors)){
    if(m.hidden)continue
    const r=m.getBoundingClientRect()
    if(r.width>0&&r.height>0)reserved.push([r.left-rect.left-4,r.top-rect.top-5,r.right-rect.left+4,r.bottom-rect.top+5])
  }
  return reserved
}
