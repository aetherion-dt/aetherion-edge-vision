import {base,maskSection,sectionBits} from './road-motion.mjs'

// The analytical plan remains available when no browser 3D context can be created.
export function flatStreet(canvas,model,dark,{move}){
  const ctx=canvas.getContext('2d')
  const s=model.source.section
  const mini=document.createElement('canvas')
  mini.width=s.w;mini.height=s.h
  const c=mini.getContext('2d')
  const tints=['#70829440','#fc7b55c0','#8893a574','#22baa16b','#00000000']
  let f,state,scale=1
  function draw(){
    if(!f)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    canvas.width=w*2;canvas.height=h*2
    ctx.scale(2,2)
    const px=Math.min(w/22,h/19)*scale
    const mid=f.target.position?f.target.position[0]*.39:0
    const x=v=>w*.5-v*px,y=v=>h*.5-(v-mid)*px
    ctx.fillStyle=dark?'#23394b':'#dde5ed';ctx.fillRect(0,0,w,h)
    ctx.fillStyle=dark?'#49596f':'#b9cbd7'
    ctx.fillRect(x(2),0,px*6.5,h)
    ctx.fillStyle=dark?'#96acc0':'#fff'
    ctx.fillRect(x(-1.8),0,2,h)
    if(state.heat){
      ctx.save();ctx.translate(x(s.y0),y(s.x0));ctx.rotate(-Math.PI/2)
      ctx.drawImage(mini,0,0,s.step*s.w*px,s.step*s.h*px)
      ctx.restore()
    }
    function item(X,Y,l,d,col,yaw=0){
      ctx.save();ctx.translate(x(Y),y(X));ctx.rotate(-yaw)
      ctx.fillStyle=col;ctx.strokeStyle=dark?'#304a66':'#788fa5'
      ctx.beginPath();ctx.roundRect(-px*d/2,-px*l/2,px*d,px*l,px*.18);ctx.fill();ctx.stroke()
      ctx.restore()
    }
    item(1.21,0,4.82,1.91,'#fff')
    for(const t of f.subjects)item(t.position[0],t.position[1],t.dimensions[0],t.dimensions[1],
      t.id===f.target.id?'#20b5a7':dark?'#a4bad4':'#70839b',t.yaw-f.rig.yaw)
    const pin=q=>{
      const p=base(f.rig,[-q.z,-q.x,q.y])
      const tx=x(p[1])/w,ty=y(p[0])/h
      return {x:tx,y:ty,inside:tx>0&&tx<1&&ty>0&&ty<1}
    }
    const point=pin({x:-f.target.at[1],y:f.target.at[2],z:-f.target.at[0]})
    canvas.dataset.render='plan';canvas.dataset.frame=f.k
    move?.({point,ground:point,pin,loaded:true,frame:f,ego:{x:.5,y:y(0)/h,inside:true}})
  }
  function update(next,frame,reset=false){
    f=frame;state=next
    if(reset)scale=1
    const result=maskSection(s,sectionBits(s,f.k),state.indices)
    c.clearRect(0,0,s.w,s.h)
    result.grid.forEach((id,i)=>{c.fillStyle=tints[id];c.fillRect(i%s.w,Math.floor(i/s.w),1,1)})
    draw()
    return result
  }
  const ro=new ResizeObserver(draw)
  ro.observe(canvas)
  return {update,draw,zoom(q){scale=Math.min(3,Math.max(.3,scale*q));draw()},
    dispose(){ro.disconnect()},ready:Promise.resolve(),three:false}
}
