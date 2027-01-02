import {$} from './film.mjs'
import {format,label,press} from './display.mjs'
import {viewSteps,adjacent,inView,lastVisible,relation} from './watch.mjs'
import {clamp} from './sight.mjs'

const summary={
  A:['A만','A only','Aのみ'],B:['B만','B only','Bのみ'],AB:['A와 B','A + B','AとB'],
  host:['카메라 탑재','Camera carrier','カメラ搭載'],
  block:['가림','Blocked','遮蔽'],out:['시야 밖','Outside','範囲外'],
  gap:['기록 없음','No sample','記録なし'],candidate:['확인 전','Unconfirmed','未確定']
}
const names={
  person:['사람','People','人'],vehicle:['차량','Vehicles','車両'],robot:['로봇','Robots','ロボット']
}
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
export function watchStrip(state,choose,seek){
  let previousTrace,mode,points=[],current,groups
  for(const type of Object.keys(names)){
    const e=$('count-'+type)
    e.onclick=()=>{
      const list=groups.lanes[type]
      if(!list.length)return
      const i=list.indexOf(state.selected)
      choose(list[(i+1)%list.length],false)
    }
  }
  const jump=dir=>{
    const step=adjacent(points,current,dir)
    if(step)seek(step.t)
  }
  $('lastTurn').onclick=()=>jump(-1)
  $('nextTurn').onclick=()=>jump(1)
  return function update(world,trace,t){
    const active=!state.reference
    press('watch',active)
    $('desk').classList.toggle('view-only',active)
    $('events').hidden=active
    $('turns').hidden=!active
    $('inSight').hidden=!active||!!state.probe
    if(!active){
      state.memory=null
      return
    }
    if(previousTrace!==trace||mode!==state.dual){
      previousTrace=trace;mode=state.dual;points=viewSteps(trace,mode)
    }
    current=world.t
    const selected=world.byId.get(state.selected)
    state.memory=lastVisible(trace,mode,current,selected)
    groups=inView(world.all,mode)
    for(const [key,list]of Object.entries(groups.lanes)){
      const el=$('count-'+key)
      el.disabled=!list.length
      set(el.firstElementChild,t(names[key]))
      set(el.lastElementChild,String(list.length))
      press(el,list.includes(state.selected))
      label(el,t(names[key])+' · '+list.length+' · '+t(['눌러서 순서대로 선택','Select in turn','押して順番に選ぶ']))
    }
    const type=relation(selected,mode)
    const exact=points.findLast(p=>p.t<=current+1e-7)
    const prev=adjacent(points,current,-1),next=adjacent(points,current,1)
    const note=state.memory?t(['마지막 위치','Last in view','最後の視野内'])+' '+format(state.memory.at):
      next?t(['다음','Next','次'])+'  '+format(next.t)+' · '+t(summary[next.type]):
      exact?t(['구간 시작','From','開始'])+' '+format(exact.t):'—'
    set($('turnNow'),(state.selected||'–')+' · '+t(summary[type]))
    set($('turnHint'),note)
    $('lastTurn').disabled=!prev;$('nextTurn').disabled=!next
    $('turns').dataset.type=type
    $('inSight').dataset.sim=String(groups.simulated)
    $('inSight').dataset.total=String(groups.visible.length)
  }
}
export function placeMemory(pin,state,t){
  const tag=$('lastPoint')
  const w=$('viewport').clientWidth,h=$('viewport').clientHeight
  tag.hidden=!pin?.inside||!state.memory||state.inspect||pin.x<10||pin.x>w-10||pin.y<53||pin.y>h-33
  if(tag.hidden)return
  const {id,at}=state.memory
  set(tag.firstElementChild,t(['마지막 위치','Last position','直前の位置'])+' · '+id)
  set(tag.lastElementChild,format(at))
  tag.style.transform='translate('+pin.x+'px,'+pin.y+'px)'
  // Leave room for both the vertical controls and the detached follow button.
  const gutter=h<260?86:55
  const x=clamp(pin.x-62,3,w-124-gutter)-pin.x
  tag.style.setProperty('--label-x',x+'px')
  tag.classList.toggle('below',pin.y<101)
}
