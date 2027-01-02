import {$} from './film.mjs'
import {format,press,label} from './display.mjs'
import {handoff} from './handoff.mjs'
import {adjacent} from './watch.mjs'

const names={
  film:['촬영 영상','Footage','実写'],
  partial:['일부만 검출','Partial view','一部を検出'],
  mapped:['영상에 투영','Projected','映像に投影'],
  model:['모의 화면','Simulated','模擬映像'],
  host:['카메라 탑재','Camera carrier','カメラ搭載'],
  block:['가려짐','Blocked','遮蔽'],out:['시야 밖','Out of view','視野外'],
  unmarked:['확인할 영상 없음','No image evidence','画像の根拠なし'],
  modelOnly:['모의 시야에만 보임','Simulated view only','模擬視野のみ'],
  gap:['기록 없음','No sample','記録なし'],candidate:['동일 대상인지 미확인','Match unknown','同一性未確認']
}
const set=(id,s)=>{const el=$(id);if(el.textContent!==s)el.textContent=s}
function timeline(plan){
  const width=plan.frames.at(-1).t
  const chart=$('cutBand')
  chart.replaceChildren()
  plan.segments.forEach(({t,eye,source},j)=>{
    const next=plan.segments[j+1]?.t??width
    const mark=document.createElement('i')
    mark.style.width=100*(next-t)/width+'%'
    mark.dataset.eye=eye
    if(source==='model')mark.className='predicted'
    chart.append(mark)
  })
}
const nextOf=(segments,now)=>adjacent(segments,now,1)
export function director(state,seek,refresh){
  let last,plan,filters,current
  const board=$('board')
  const cancel=()=>{
    delete board.dataset.screen
    $('cutScreen').hidden=$('cutCard').hidden=true
    last=plan=undefined
  }
  $('cutCard').title=''
  $('filmOnly').onclick=()=>{
    state.filmOnly=!state.filmOnly
    refresh()
  }
  $('cutForward').onclick=()=>{
    const next=plan&&nextOf(plan.segments,current)
    if(next)seek(next.t)
  }
  const describe=t=>{
    set('relay',t(['자동 전환','Auto','自動切替']))
    label($('relay'),t(['선택한 대상이 보이는 카메라로 전환','Switch to a camera that sees the selection','対象が見えるカメラに切り替える']))
    set('shortTour',t(['안내','Tour','ガイド']))
    set('shortStop',t(['중지','Stop','停止']))
    set('filmOnly',t(['촬영만','Film only','実写のみ']))
    label($('filmOnly'),t(['모의 화면을 제외합니다. 영상에 투영한 위치는 따로 표시합니다.','Exclude simulated feeds. Projected marks on footage are labeled.','模擬映像を除外。投影した位置は区別して表示します。']))
    set('autoGuide',t(['대상이 보이는 화면으로 전환합니다. 사선은 모의 화면, 회색은 표시할 화면이 없는 구간입니다.',
      'Switch to a view of the selected subject. Stripes indicate simulation. Gray means no view.',
      '対象が見える画面に切り替えます。斜線は模擬映像、灰色は表示できない区間です。']))
  }
  function update(scene,world,trace,conf,t,failed,expanded){
    if(!state.auto||expanded){
      if(plan)cancel()
      return
    }
    const flags=Number(state.filmOnly)+Number(failed)*2
    if(last!==trace||flags!==filters){
      plan=handoff(scene,trace,conf,{filmOnly:state.filmOnly,failed})
      timeline(plan)
      last=trace;filters=flags
    }
    current=world.t
    const row=plan.at(current,world.byId.get(state.selected))
    const {eye,reason,source,areas}=row
    for(const [i,id]of ['seeA','seeB'].entries()){
      if($(id).dataset.state==='clear'&&!plan.real[i]){
        const name=i?'B':'A'
        set(id,name+' · '+t(['모의 시야 안','Sim. view','模擬視野内']))
      }
    }
    const key=eye<0?'':eye?'B':'A'
    board.dataset.screen=key||'empty'
    $('cutScreen').hidden=eye>=0
    $('cutCard').hidden=false
    $('filmOnly').hidden=!(scene.movie||scene.clip)
    press('filmOnly',state.filmOnly)
    const status=t(names[source||reason])
    set('cutReason',key?key+' · '+status:state.selected+' · —')
    if(!key){
      set('cutCause',status)
      set('cutTrack',state.selected||'—')
    }
    const next=nextOf(plan.segments,current)
    const duration=t(['초',' s','秒'])
    const info=areas&&plan.real.every(Boolean)&&eye>=0?
      t(['지붕 표시 면적 · {0} {1}배','Roof area · {0} {1}×','屋根の枠面積 · {0} {1}倍'],areas[1]>areas[0]?'B':'A',(Math.max(...areas)/Math.min(...areas)).toFixed(1)):
      plan.totals.blank>.01?t(['화면 없음 {0}','No view {0}','映像なし {0}'],plan.totals.blank.toFixed(1)+duration):
      t(['카메라 전환 {0}회','Switches · {0}','切替 {0}回'],plan.transfers)
    set('cutMetric',info)
    $('cutCard').title=scene.depot&&state.selected==='B01'?t([
      '두 원본을 같은 해상도에서 비교합니다. 지붕을 둘러싼 사각형이 잘리지 않고 2.25배보다 큰 상태가 0.4초 이어지면 전환합니다.',
      'Both clips use the same resolution. Switch after the unclipped roof box exceeds 2.25× the other area for 0.4 s.',
      '同じ解像度で、屋根の枠全体が映り、面積がもう一方の2.25倍を超えた状態が0.4秒続くと切り替えます。'
    ]):t(['색은 카메라, 사선은 모의 화면입니다.','Color identifies the camera. Stripes indicate simulation.','色はカメラ、斜線は模擬映像です。'])
    const dest=next&&(next.eye<0?'—':next.eye?'B':'A')
    set('cutForward',next?t(['다음 {0} · {1} →','Next {0} · {1} →','次 {0} · {1} →'],dest,format(next.t)):t(['마지막 구간','Last interval','最終区間']))
    $('cutForward').disabled=!next
    $('cutHead').style.left=100*current/scene.duration+'%'
  }
  return {update,describe,cancel}
}
