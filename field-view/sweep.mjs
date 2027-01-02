import {dialog} from './details.mjs'
import {scan,visibilityRun,markAt,nearSample,recommend,reorient,CLEAR,BLOCK} from './survey.mjs'
import {clamp} from './sight.mjs'
import {format,press} from './display.mjs'
import {$} from './film.mjs'

const hues=['#803d20','#da7737','#f1bb74','#8fccc0','#349e92','#007165']
const rust='#ce6828',ink='#122d3d',teal='#007564',blue='#215bb4'
const text=(kind,value,cls='')=>{
  const n=document.createElement(kind)
  if(value)n.textContent=value
  if(cls)n.className=cls
  return n
}
function sketch(canvas,model,data,index,dual,at){
  const {scene:s,grid}=model
  const row=dual?data.both:data.a
  const o=grid.samples[index]
  const ctx=canvas.getContext('2d')
  const [l,t,r,b]=s.bounds,w=canvas.width,h=canvas.height
  const scale=Math.min((w-40)/(r-l),(h-40)/(b-t))
  const px=x=>w/2+(x-(r+l)*.5)*scale,py=z=>h/2+(z-(t+b)*.5)*scale
  const route=(points,color,width=0)=>{
    ctx.beginPath()
    for(const [x,z]of points)ctx.lineTo(px(x),py(z))
    if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
    else {ctx.fillStyle=color;ctx.fill()}
  }
  ctx.fillStyle='#f1f5f7';ctx.fillRect(0,0,w,h)
  ctx.save();ctx.beginPath();ctx.rect(px(l),py(t),scale*(r-l),scale*(b-t));ctx.clip()
  for(const [width,path]of s.roads)route(path,'#dde5ea',scale*width)
  for(const [,poly,,lower]of s.buildings)if(!lower||lower<1.05)route(poly,'#7a8997')
  for(const deck of s.decks||[])if(!deck.rail)route(deck.points,'#bbc8cf',Math.max(1,scale*deck.w))
  const x=grid.stepX*scale,z=grid.stepZ*scale
  grid.samples.forEach((p,i)=>{
    const f=row.seen[i]/data.n
    ctx.fillStyle=hues[f===0?0:f===1?5:1+Math.floor(f*4)]
    if(s.decks){
      ctx.beginPath();ctx.arc(px(p.x),py(p.z),Math.max(3.5,scale*1.65),0,2*Math.PI);ctx.fill()
    }else ctx.fillRect(px(p.x)-x/2,py(p.z)-z/2,x+.65,z+.65)
  })
  ctx.restore()
  for(const [i,c] of at.cameras.entries()){
    if(!c||i&&!dual)continue
    const x=px(c.x),y=py(c.z)
    if(x<12||y<12||x>w-12||y>h-12)continue
    ctx.fillStyle=i?blue:teal;ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill()
    ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke()
    ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(i?'B':'A',x,y+6.5)
  }
  const a=px(o.x),v=py(o.z)
  ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.beginPath();ctx.arc(a,v,15,0,Math.PI*2);ctx.stroke()
  ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke()
  ctx.fillStyle=ink;ctx.beginPath();ctx.arc(a,v,5.5,0,Math.PI*2);ctx.fill()
  return (u,v)=>[(u*w-w/2)/scale+(l+r)*.5,(v*h-h/2)/scale+(t+b)*.5]
}
function tape(canvas,data,index,at,dual) {
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  c.fillStyle='#eef3f6';c.fillRect(0,0,w,h)
  const n=data.n,size=(w-43)/n
  for(const i of [0,1]){
    c.globalAlpha=i&&!dual?.28:1
    c.fillStyle=ink;c.font='bold 22px system-ui';c.fillText(i?'B':'A',11,27+37*i)
    for(let k=0;k<n;k++){
      const mask=data.frames[k][index]
      const key=i?Math.floor(mask/3):mask%3
      c.fillStyle=key===CLEAR?(i?blue:teal):key===BLOCK?rust:'#c6d2d9'
      c.fillRect(37+k*size,6+37*i,size+.5,29)
    }
  }
  c.globalAlpha=1
  const x=37+(markAt(data,at)+.5)*size
  c.fillStyle='white';c.fillRect(x-4,1,8,h-2)
  c.fillStyle=ink;c.fillRect(x-2,1,4,h-2)
}
function cursor(samples,index,event){
  const dx=({ArrowLeft:-1,ArrowRight:1})[event.key]||0
  const dz=({ArrowDown:1,ArrowUp:-1})[event.key]||0
  if(!dx&&!dz)return index
  let result=index,min=Infinity
  const pos=samples[index]
  for(const [i,p] of samples.entries()){
    const x=p.x-pos.x,z=p.z-pos.z,u=x*dx+z*dz
    if(u<1e-5)continue
    const score=u+Math.abs(x*dz-z*dx)*3+Math.abs(p.floor-pos.floor)
    if(score<min){min=score;result=i}
  }
  event.preventDefault()
  return result
}

export function sweep(model,settings,at,dual,start,t,select){
  const el=dialog(t('sweep'))
  if(!model.grid.samples.length){el.append(text('p',t('noArea')));return}
  const msg=text('p',t(['모든 시점을 대조하고 있습니다.','Checking visibility across the replay.','全区間の視野を調べています。']))
  const bar=text('progress')
  bar.max=1;bar.setAttribute('aria-label',msg.textContent)
  el.append(msg,bar)
  const iter=scan(model,settings)
  function work(){
    if(!$('info').open||!bar.isConnected)return
    const deadline=performance.now()+11
    do{
      const step=iter.next()
      if(step.done){
        el.replaceChildren()
        layout(el,model,settings,at,dual,start,t,select,step.value)
        return
      }
      bar.value=step.value
    }while(performance.now()<deadline)
    setTimeout(work,0)
  }
  requestAnimationFrame(work)
}
function layout(el,model,settings,at,dual,start,t,select,data){
  const s=model.scene,grid=model.grid
  const duration=value=>value.toFixed(1)+t('seconds')
  const pct=v=>(100*v/data.count).toFixed(1)+'%'
  const initial=model.at(at,settings).byId.get(start)
  let index=recommend(data,grid,initial?[initial.x,initial.z]:s.focus)
  let time=at,aim,convert
  const box=text('div',null,'scan-wrap')
  const lead=text('div',null,'scan-lead'),tit=text('strong',t(s.decks?
    ['한 번도 안 보인 도로 표본','Road points never seen','一度も見えない道路上の点']:
    ['한 번도 안 보인 구역','Area never in view','一度も見えない範囲']))
  const both=text('button','A + B'),one=text('button',t('one'))
  const stat=text('b','A '+pct(data.a.never)+' → A+B '+pct(data.both.never))
  const switcher=text('div',null,'scan-switch')
  switcher.append(one,both)
  lead.append(tit,stat,switcher)
  const panel=text('section',null,'scan-panel')
  const canvas=text('canvas')
  canvas.width=880;canvas.height=480;canvas.tabIndex=0;canvas.id='timeMap'
  canvas.setAttribute('role','application')
  const hint=text('p',t(['평면의 한 곳을 누르거나 방향키로 옮겨 보세요.','Pick a point or use the arrow keys.','平面を押すか、矢印キーで移動できます。']))
  canvas.setAttribute('aria-label',hint.textContent)
  const key=text('div',null,'scan-key')
  key.append(text('span',t(['계속 안 보임','Never visible','常に死角'])),text('i'),text('span',t(['계속 보임','Always visible','常に見える'])))
  panel.append(canvas,key,hint)
  const body=text('section',null,'scan-read')
  const head=text('b'),gauge=text('div',null,'scan-values')
  head.setAttribute('aria-live','polite')
  const ribbon=text('canvas')
  ribbon.width=600;ribbon.height=78;ribbon.id='timeTape'
  ribbon.setAttribute('aria-hidden','true')
  const scrub=text('input')
  scrub.type='range';scrub.id='timePoint';scrub.min=0;scrub.max=data.n-1;scrub.step=1
  scrub.setAttribute('aria-label',t('seek'))
  const readout=text('div',null,'scan-time'),tick=text('b'),seen=text('span')
  readout.append(tick,seen)
  const note=text('div',null,'scan-action')
  const go=text('button',null,'go');go.id='spotReturn'
  const direct=text('button');direct.id='spotAim'
  body.append(head,gauge,ribbon,scrub,readout,go,note,direct)
  box.append(lead,panel,body)
  el.append(box)
  const method=text('p',t([
    '{0} 동안 바닥 위 1.05m의 {1}개 지점을 약 0.1초마다 계산했습니다. 색이 짙은 갈색일수록 오래 안 보입니다. 시간 막대의 주황색은 장애물 가림, 회색은 시야 밖입니다. 실제 영상 검출률과는 다릅니다.',
    'The model samples {1} points at a height of 1.05 m every ~0.1 s over {0}. Dark brown marks persistent gaps. On the strips, orange means blocked and grey means out of view. These are geometric estimates, not detections.',
    '{0}の間、床上1.05mの{1}点を約0.1秒ごとに計算しました。濃い茶色は長く見えない場所です。帯の橙は遮蔽、灰色は範囲外です。映像の検出率とは異なります。'
  ],duration(s.duration),data.count),'small-print')
  el.append(method)
  if(s.decks)el.append(text('p',t(['고가와 하부 도로가 겹친 곳은 도로 높이에 따라 결과가 다릅니다.','Overlapping roads are sampled separately at their own elevations.','重なる道路は高さ別に集計しています。']),'small-print'))
  function selectTime(j){
    time=(clamp(j,0,data.n-1)+.5)*data.dt
    scrub.value=j
    const point=grid.samples[index]
    const frame=model.at(time,settings)
    convert=sketch(canvas,model,data,index,dual,frame)
    tape(ribbon,data,index,time,dual)
    const id=['out','clear','block']
    const code=data.frames[j][index]
    tick.textContent=format(time)
    seen.textContent='A · '+t(id[code%3])+(dual?'   B · '+t(id[Math.floor(code/3)]):'')
    scrub.setAttribute('aria-valuetext',tick.textContent+' '+seen.textContent)
    aim=reorient(model,settings,point,time)
    const canAim=aim&&aim.base!==CLEAR&&aim.outcome===CLEAR
    direct.hidden=!canAim
    direct.textContent=t(['B를 여기로 돌려 보기','Aim B at this point','Bをここに向ける'])
    if(!aim)note.textContent=''
    else if(aim.base===CLEAR)note.textContent=t(['지금은 카메라 B에 보입니다.','Camera B can see this point now.','この時点ではBから見えます。'])
    else if(canAim)note.textContent=t(['현재 위치에서 B의 방향만 바꾸면 이 지점이 보입니다.','Turning B would bring this point into view.','Bの向きを変えるとここが見えます。'])
    else if(aim.outcome===BLOCK)note.textContent=t(['B를 돌려도 장애물이 가립니다. 다른 위치에서 비교해 보세요.','An obstacle still blocks B. Try moving the camera.','Bの向きを変えても遮られます。設置位置を変えてみましょう。'])
    else note.textContent=t(['B를 돌려도 현재 화각이나 거리에서 벗어납니다.','This point remains outside B’s reach after rotation.','Bを回しても画角か距離の範囲外です。'])
    go.textContent=t(['{0} 장면 보기','View at {0}','{0}の場面を見る'],format(time))
  }
  function choose(){
    press(one,!dual);press(both,dual)
    const result=visibilityRun(data,index,dual,at)
    const n=result.gap?.length||0
    head.textContent=t(['이 지점의 최장 사각 시간 {0}','Longest gap here · {0}','この点の最長死角時間 {0}'],duration(n*data.dt))
    gauge.replaceChildren()
    for(const [k,v]of [['clear',result.seen],['block',result.blocked],['out',result.lost]]){
      const a=text('span',t(k))
      a.append(text('b',duration(v)));gauge.append(a)
    }
    selectTime(markAt(data,result.t))
  }
  function move(ev){
    const rect=canvas.getBoundingClientRect()
    const [x,z]=convert((ev.clientX-rect.left)/rect.width,(ev.clientY-rect.top)/rect.height)
    index=nearSample(grid.samples,x,z)
    choose()
  }
  canvas.onclick=move
  canvas.onkeydown=e=>{const i=cursor(grid.samples,index,e);if(i!==index){index=i;choose()}}
  ribbon.onclick=e=>{const r=ribbon.getBoundingClientRect();selectTime(clamp(Math.floor(data.n*((e.clientX-r.left)*600/r.width-37)/563),0,data.n-1))}
  scrub.oninput=()=>selectTime(+scrub.value)
  one.onclick=()=>{dual=false;choose()}
  both.onclick=()=>{dual=true;choose()}
  const jump=turn=>{const point=grid.samples[index];$('info').close();select(point,time,turn||dual,turn?aim.options:null)}
  go.onclick=()=>jump(false)
  direct.onclick=()=>jump(true)
  choose()
}
