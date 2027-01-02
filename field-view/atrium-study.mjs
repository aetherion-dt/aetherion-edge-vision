import {$,canvasPixels} from './film.mjs'
import {dialog} from './details.mjs'
import {lobbyRun,lobbyReading,entranceFrame} from './atrium.mjs'
import {label,press,button} from './display.mjs'
import {sight,clamp,CLEAR,BLOCK} from './sight.mjs'
import {changed} from './analysis.mjs'

const set=(el,str)=>{if(el.textContent!==str)el.textContent=str}
const distance=metres=>metres.toFixed(2)+' m'
const seconds=(n,t)=>n.toFixed(1)+t('seconds')
const reason={
  person:['다른 사람에 가림','Another pedestrian','人に隠れる'],
  object:['시설물에 가림','Fixture in the way','設備に隠れる'],
  out:['전방 시야 밖','Outside front view','前方の視野外'],
  clear:['시야 안','In view','視野内']
}
const positions=[
  ['로봇 탑재','On robot','ロボット搭載'],
  ['맞은편 상단','Far end','向かいの上部'],
  ['측면 상단','Side wall','側面の上部']
]

export function setupLobby(s,t){
  const bar=$('lobbyDesk')
  bar.hidden=!s.lobby
  if(!s.lobby)return
  const mount=$('lobbyAngle')
  mount.replaceChildren(...positions.map((item,j)=>new Option(t(item),j)))
  mount.value=s.lobby.station||0
  label(mount,t(['B 카메라 위치 · 모의','Simulated mount for B','仮想カメラBの位置']))
  const delay=s.lobby.delay
  set($('lobbyOpen'),t(['출발 비교','Departures','出発を比較'])+(delay?' +'+delay+t('seconds'):' ↗'))
}
export function updateLobby(s,world,state,conf,t){
  const d=$('lobbyDistance'),r=lobbyReading(world,state.selected)
  const caption=r?r.id+' ↔ R01':'R01'
  const current=r?distance(r.separation):'—'
  const base=state.dual&&!s.lobby.station&&!changed(conf[1])
  const detail=base&&r?t(reason[r.reason]):''
  if(!d.children.length){
    for(const tag of ['span','b','small'])d.append(document.createElement(tag))
  }
  set(d.children[0],caption);set(d.children[1],current);set(d.children[2],detail)
  d.dataset.seen=detail?r.reason:''
  label(d,caption+' · '+t(['모의 중심 거리','Simulated centre distance','仮想の中心間距離'])+' · '+current)
  $('lobbyAngle').disabled=!state.dual
}

const put=(parent,tag,cls='',txt='')=>{
  const el=document.createElement(tag)
  el.className=cls
  if(txt)el.textContent=txt
  parent.append(el)
  return el
}
function pen(c,col,size=1,dash=[]){
  c.lineWidth=size;c.strokeStyle=col;c.setLineDash(dash)
  c.lineJoin=c.lineCap='round'
}
function path(c,pts){
  c.beginPath()
  pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.stroke()
}
function dot(c,x,y,r,col,rim){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  if(rim){pen(c,rim,1.6);c.stroke()}
}
function round(c,x,y,w,h,r,color){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
}
const colors=dark=>({
  bg:dark?'#13232f':'#f1f5f6',grid:dark?'#253743':'#e1e9ea',
  line:dark?'#516672':'#c6d5d9',paper:dark?'#1d3341':'#fff',
  ink:dark?'#e9f2f7':'#1b3441',sub:dark?'#b6ccd9':'#526a78',
  slab:dark?'#728895':'#acbec8',other:dark?'#688299':'#9aaeb7',
  robot:dark?'#80bdff':'#276aba',person:dark?'#ffaa66':'#cd5413',
  field:dark?'#328fe849':'#79bafb55',active:dark?'#54e4bc':'#007b69'
})

// Horizontal section through the person's torso. Each cell uses the same
// occlusion function as the two camera panes, excluding the selected body.
function plan(canvas,run,k,palette){
  const r=entranceFrame(run,k)
  const w=canvas.clientWidth,h=canvas.clientHeight,c=canvasPixels(canvas,w,h)
  if(!c)return
  const p=palette,s=Math.min((h-9)/10,(w-10)/11.7)
  const X=x=>w/2+(x+1.86)*s,Y=z=>h/2+(z+5.07)*s,xy=a=>[X(a.x),Y(a.z)]
  c.fillStyle=p.bg;c.fillRect(0,0,w,h)
  c.save();c.beginPath();c.rect(X(-7.42),Y(-10.9),s*11.37,s*11.35);c.clip()
  pen(c,p.grid,.75)
  for(let i=-11;i<=5;i++){
    path(c,[[0,Y(i)],[w,Y(i)]]);path(c,[[X(i),0],[X(i),h]])
  }
  for(const z of [1.18,-.02,-1.89,-3.08,-5.18,-6.37])round(c,X(-7.1),Y(z-.48),2.73*s,.91*s,1,p.line)
  const inc=.14
  c.fillStyle=p.field
  for(let z=-10.4;z<.4;z+=inc){
    let left=null
    for(let x=-7.5;x<4.2;x+=inc){
      const seen=x<4&&sight(r.camera,x,z,r.target.h,r.id)===CLEAR
      if(seen&&left===null)left=x
      if(!seen&&left!==null){
        c.fillRect(X(left-inc/2),Y(z-inc/2),s*(x-left),s*inc+.14)
        left=null
      }
    }
  }
  for(const [,poly,kind] of run.scene.buildings){
    const [x,z]=poly[0],[a,b]=poly[2]
    const furniture=['table','chair','high','pier'].includes(kind)
    round(c,X(x),Y(z),Math.max(1,(a-x)*s),Math.max(1,(b-z)*s),1.8,furniture?p.slab:p.sub)
  }
  pen(c,p.person,1.3,[3,3]);path(c,run.rows.map(a=>xy(a.target)))
  pen(c,p.robot,1.1,[1,4]);path(c,run.rows.map(a=>xy(a.carrier)))
  for(const a of r.others)dot(c,...xy(a),Math.max(1.9,s*.19),p.other,p.paper)
  const [x,y]=xy(r.target),[a,b]=xy(r.carrier)
  pen(c,r.seen===CLEAR?p.active:p.person,1.8,r.seen===CLEAR?[]:[3,3])
  path(c,[[x,y],[a,b]])
  if(r.seen===BLOCK){
    const hit={}
    sight(r.camera,r.target.x,r.target.z,r.target.h,r.id,hit)
    if(hit.hit)dot(c,a+(x-a)*hit.f,b+(y-b)*hit.f,3.3,p.person,p.paper)
  }
  c.restore()
  const u=Math.max(4.4,s*.35)
  dot(c,x,y,u+3.7,p.person+'39');dot(c,x,y,u*.84,p.person,p.paper)
  round(c,a-u-1,b-u-1,2*u+2,2*u+2,3,p.paper);round(c,a-u,b-u,2*u,2*u,2.5,p.robot)
  pen(c,p.paper,1.6);path(c,[[a-u*.42,b],[a,b+u*.46],[a+u*.42,b]])
  if(w>212){
    c.textAlign='center';c.textBaseline='middle';c.font='bold 11px system-ui'
    const side=x<a?-1:1
    c.fillStyle=p.ink;c.fillText('P06',clamp(x+side*22,15,w-15),clamp(y-u-5,8,h-8))
    c.fillText('R01',clamp(a-side*23,15,w-15),clamp(b-u-5,8,h-8))
  }
}
function chart(canvas,runs,index,p,t){
  const w=canvas.clientWidth,h=canvas.clientHeight,c=canvasPixels(canvas,w,h)
  if(!c)return
  const rows=runs[0].rows,unit=t=>Math.round((t-rows[0].t)*10)
  const X=i=>34+(w-61)*i/(rows.length-1),Y=d=>8+(h-30)*(1-d/10)
  c.font='500 11px system-ui';c.fillStyle=p.sub;c.textBaseline='middle'
  for(const v of [0,5,10]){
    c.textAlign='right';c.fillText(v+' m',28,Y(v))
    pen(c,p.line,.8);path(c,[[34,Y(v)],[w-22,Y(v)]])
  }
  for(const i of [0,unit(6),unit(8),unit(10),rows.length-1]){
    c.textAlign='center';c.fillText(rows[i].t+t('seconds'),X(i),h-8)
  }
  for(const [j,r]of runs.entries()){
    const hue=j?p.active:p.person
    pen(c,hue,2.3,j?[]:[5,3])
    path(c,r.rows.map(({separation},i)=>[X(i),Y(separation)]))
    dot(c,X(unit(r.minimum.t)),Y(r.minimum.separation),3.5,hue,p.paper)
  }
  pen(c,p.sub,1.12);path(c,[[X(index),4],[X(index),h-19]])
  runs.forEach((r,j)=>dot(c,X(index),Y(r.rows[index].separation),4.7,j?p.active:p.person,p.paper))
}

export function lobbyStudy(scene,time,dark,t,back){
  const body=dialog(t(['로봇 출발을 늦추면 보행자와 얼마나 멀어질까요?','What if the robot starts later?','ロボットだけ出発を遅らせると？']))
  const root=put(body,'div','lpStudy'),tone=colors(dark)
  const base=lobbyRun(scene)
  const first=base.rows[0].t,last=base.rows.at(-1).t
  let delay=clamp(Math.round(scene.lobby.delay)||3,1,4),test
  let i=Math.round(10*(clamp(time,first,last)-first)),raf=0,playing=false,stamp=0,begin
  const controls=put(root,'div','lpControls')
  put(controls,'b','',t(['로봇 대기 시간','Delay the simulated robot','仮想ロボットの出発を遅らせる']))
  const bar=put(controls,'div','switch')
  const choices=[1,2,3,4].map(d=>{
    const option=put(bar,'button','',d+t('seconds'))
    option.onclick=()=>{delay=d;compare()}
    return option
  })
  const panels=put(root,'div','lpPanels')
  const cards=[0,1].map(j=>{
    const card=put(panels,'section','lpCard')
    const head=put(card,'div','lpStat')
    const title=put(head,'b')
    const closest=put(head,'strong')
    const when=put(head,'small')
    const map=put(card,'canvas','lpMap')
    const controls=put(card,'div','lpNow')
    const value=put(controls,'b'),state=put(controls,'small')
    value.dataset.label=t(['현재','Now','現在'])
    card.id=j?'lpLater':'lpStart'
    return {title,closest,when,map,value,state}
  })
  const key=put(root,'div','lpLegend')
  put(key,'span','lpWalker',t(['보행자 P06','P06 · pedestrian','歩行者 P06']))
  put(key,'span','lpBot',t(['로봇 R01','R01 · robot','ロボット R01']))
  put(key,'span','lpField',t(['로봇 시야','Robot view','ロボットの視野']))
  const graph=put(root,'canvas','lpGraph')
  label(graph,t(['시간에 따른 중심 간 거리','Centre distance over time','時間と中心間距離']))
  const timeline=put(root,'div','lpTime')
  const play=put(timeline,'button','play'),clock=put(timeline,'b')
  const slider=put(timeline,'input')
  slider.type='range';slider.min=0;slider.max=base.rows.length-1;slider.step=1
  slider.id='lpRange';label(slider,t('seek'))
  const markers=put(root,'div','lpKeys')
  const jump=(name,timing)=>{
    const el=put(markers,'button','',name)
    el.onclick=()=>seek(timing())
    return el
  }
  jump(t(['안내판 뒤','Behind sign','案内板の裏']),()=>7.8)
  jump(t(['다시 보임','Back in view','再び見える']),()=>base.enter.t)
  jump(t(['바로 출발 · 최소 거리','Closest · now','即時の最接近']),()=>base.minimum.t)
  jump(t(['대기 후 · 최소 거리','Closest · later','遅延の最接近']),()=>test.minimum.t)
  const story=put(root,'div','lpStory'),foot=put(root,'div','lpActions')
  const apply=(name,j)=>{
    const el=put(foot,'button',j?'go':'outline',name)
    el.onclick=()=>{$('info').close();back(j?delay:0,base.rows[i].t,'P06')}
  }
  apply(t(['바로 출발 · 3D','Start now · 3D','即時出発 · 3D']),0)
  apply(t(['대기 후 출발 · 3D','Start later · 3D','遅れて出発 · 3D']),1)
  const method=put(root,'details','lpDetail')
  put(method,'summary','',t(['비교 범위와 한계','Scope and limits','比較の範囲と限界']))
  put(method,'p','',t(['카네기멜런대 로비에서 관측한 보행 경로 6개(470개 위치)를 고정했습니다. 도면에는 P06이 기록된 3.5~12.9초를 표시합니다. 회색 점은 다른 보행자입니다.',
    'Six published pedestrian tracks provide 470 positions. The plots cover the 3.5–12.9 s interval with P06 labels. Other pedestrians appear in grey.',
    '公開された歩行経路6本、計470点を固定しました。P06の記録がある3.5〜12.9秒を表示し、他の歩行者は灰色で示します。']))
  put(method,'p','',t(['0.1초마다 바닥에서 두 중심 사이의 거리를 계산합니다. 로봇은 초속 0.65m로 직진합니다. 파란색은 P06의 몸통 높이를 기준으로 계산한 로봇 전방 시야입니다.',
    'Horizontal centre distances are sampled at 10 Hz. The virtual robot travels straight at 0.65 m/s. Blue shows its forward view at the torso height used for P06.',
    '床面上の中心間距離を0.1秒ごとに計算します。仮想ロボットは毎秒0.65mで直進します。青色はP06の胴体の高さで計算した前方視野です。']))
  put(method,'p','',t(['다른 보행자와의 비교는 전체 14.5초 중 각자의 기록이 있는 구간만 사용합니다. 정지 중인 로봇도 포함합니다. 사람의 반응·제동·측정 오차를 반영하지 않아 안전거리를 판단할 수 없습니다.',
    'All-track comparisons use available labels over the full 14.5 s, including time at rest. No human responses, braking or measurement errors are modelled. These distances cannot establish safe clearance.',
    '全員との比較には14.5秒内の記録がある時間だけを使い、停止中も含みます。人の反応、制動、測定誤差を含まないため安全な間隔は判断できません。']))
  function render(){
    const r=base.rows[i]
    set(clock,seconds(r.t,t));slider.value=i
    slider.setAttribute('aria-valuetext',seconds(r.t,t))
    root.dataset.at=r.t
    ;[base,test].forEach((run,j)=>{
      const row=run.rows[i],c=cards[j]
      plan(c.map,run,i,tone)
      set(c.value,distance(row.separation))
      set(c.state,t(reason[row.reason]));c.state.dataset.seen=row.reason
      label(c.map,c.title.textContent+' · '+c.value.textContent+' · '+c.state.textContent)
    })
    chart(graph,[base,test],i,tone,t)
  }
  function compare(){
    test=lobbyRun(scene,delay)
    root.dataset.delay=delay
    choices.forEach((q,j)=>press(q,j+1===delay))
    ;[base,test].forEach((run,j)=>{
      const card=cards[j]
      set(card.title,j?t(['{0}초 뒤 출발','Start {0} s later','{0}秒後に出発'],delay):t(['바로 출발','Start now','すぐ出発']))
      set(card.closest,distance(run.minimum.separation))
      set(card.when,t(['최소 거리 · {0}','Closest to P06 · {0}','P06と最接近 · {0}'],seconds(run.minimum.t,t)))
    })
    const near=test.nearest[0]
    set(story,near.id==='P06'?
      t(['출발을 {0}초 늦추면 P06과 가장 가까울 때의 거리가 {1} 늘어납니다. 보행자와 가상 로봇의 중심을 기준으로 비교합니다.',
        'Starting {0} s later adds {1} to the closest pass with P06. The model measures between centres.',
        '{0}秒遅らせるとP06との最小距離が{1}伸びます。仮想走行での中心間距離です。'],delay,distance(test.minimum.separation-base.minimum.separation)):
      t(['P06과의 거리는 늘지만, 로봇이 대기 중인 {0}에 다른 보행자 {1}이 {2}까지 다가옵니다.',
        'P06 passes farther away. While the robot waits, {1} comes within {2} at {0}. Check the other tracks as well.',
        'P06からは離れますが、出発を待つ{0}には{1}が{2}まで近づきます。他の経路も確認しましょう。'],seconds(near.t,t),near.id,distance(near.separation)))
    render()
  }
  function stop(){
    playing=false;cancelAnimationFrame(raf)
    button(play,'play');label(play,t('play'))
  }
  function seek(value){stop();i=clamp(Math.round((value-first)*10),0,base.rows.length-1);render()}
  function tick(now){
    if(!playing)return
    if(!stamp)stamp=now
    const n=Math.min(base.rows.length-1,begin+Math.floor((now-stamp)/100))
    if(n!==i){i=n;render()}
    if(i===base.rows.length-1)stop()
    else raf=requestAnimationFrame(tick)
  }
  play.onclick=()=>{
    if(playing){stop();return}
    if(i>=base.rows.length-1)i=0
    stamp=0;begin=i;playing=true
    button(play,'pause');label(play,t('pause'))
    render();raf=requestAnimationFrame(tick)
  }
  slider.oninput=()=>seek(first+Number(slider.value)/10)
  const drag=e=>{
    const box=graph.getBoundingClientRect()
    seek(first+(last-first)*clamp((e.clientX-box.left-34)/(box.width-61)))
  }
  graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);drag(e)}
  graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))drag(e)}
  const observer=new ResizeObserver(render)
  $('info').addEventListener('close',()=>{stop();observer.disconnect()},{once:true})
  stop();compare();observer.observe(root)
}
