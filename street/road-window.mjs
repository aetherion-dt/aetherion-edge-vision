// Express an image crop in source pixels. A letterbox has a negative
// origin. The shader and the photographic layer both use the same pivot.
export function exposureWindow(w,h,aspect,cover=false,[u,v]=[.5,.5]){
  const limit=cover?Math.min:Math.max
  const width=limit(w,h*aspect),height=limit(h,w/aspect)
  return {width,height,x:(w-width)*u,y:(h-height)*v}
}

export function moveWindow(view,aspect,dx,dy,w,h){
  const rangeX=h*aspect-w,rangeY=w/aspect-h
  const move=(q,d,span)=>span>1?Math.max(0,Math.min(1,q-d/span)):.5
  return [move(view[0],dx,rangeX),move(view[1],dy,rangeY)]
}

export function panImage(canvas,active,aspect,pivot,apply){
  let hold
  canvas.addEventListener('pointerdown',e=>{
    if(!active()||!e.isPrimary||e.button!==0)return
    hold={id:e.pointerId,x:e.clientX,y:e.clientY,start:pivot()}
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(!hold||e.pointerId!==hold.id||!active())return
    apply(moveWindow(hold.start,aspect(),e.clientX-hold.x,e.clientY-hold.y,canvas.clientWidth,canvas.clientHeight))
  })
  canvas.addEventListener('lostpointercapture',()=>{hold=undefined})
  canvas.addEventListener('dblclick',()=>{if(active())apply([.5,.5])})
}
