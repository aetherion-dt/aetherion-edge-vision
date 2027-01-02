import {dialog} from './details.mjs'
import {$} from './film.mjs'
import {response} from './pan-control.mjs'
import {CLEAR,clamp} from './sight.mjs'

function add(parent,tag,cls,label){
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(label)n.textContent=label
  parent.append(n)
  return n
}
function dial(container,label,lo,hi,step,initial,unit,redraw){
  const row=add(container,'label','mDial')
  add(row,'span','',label)
  const line=add(row,'input')
  line.type='range';line.min=lo;line.max=hi;line.step=step;line.value=initial
  const display=add(row,'output')
  function draw(){
    display.textContent=Number(line.value)+unit
    line.setAttribute('aria-valuetext',display.textContent)
  }
  line.setAttribute('aria-label',label)
  line.oninput=()=>{draw();redraw()}
  draw()
  return line
}
const bare=(v)=>v.toFixed(2).replace(/0$/,'')+' s'
function chart(canvas,report,time){
  const W=canvas.width=1200,H=canvas.height=330
  const ctx=canvas.getContext('2d')
  const {plan,before,after}=report,n=plan.path.length-1
  const dx=W/n
  const current=clamp(Math.round(time/plan.dt),0,n)
  ctx.fillStyle='#102939';ctx.fillRect(0,0,W,H)
  for(let j=0;j<=n;j++){
    const x=Math.max(0,(j-.5)*dx),w=(j===0||j===n)?dx/2:dx
    for(const [i,tr]of [before,after].entries()){
      const p=tr.rows[j].p
      const y=i?86:16
      ctx.fillStyle=(!p||p.candidate)?'#142332':p.seen[1]===CLEAR?'#5bb4ff':p.seen[0]===CLEAR?'#46ccb0':'#e6874b'
      ctx.fillRect(x,y,Math.ceil(w)+.12,53)
      if(!p||p.candidate){
        ctx.fillStyle='#7d909e';ctx.fillRect(x,y+24,Math.ceil(w),4)
      }
    }
  }
  const pan=plan.path.map(row=>row[1]-plan.path[0][1])
  const peak=Math.max(6,...pan.map(Math.abs))
  const point=k=>[k*dx,234-65*pan[k]/peak]
  ctx.strokeStyle='#426273';ctx.lineWidth=2
  for(let j=0;j<=4;j++){
    ctx.beginPath();ctx.moveTo(j*W/4,9);ctx.lineTo(j*W/4,H-5);ctx.stroke()
  }
  ctx.beginPath();ctx.moveTo(0,234);ctx.lineTo(W,234);ctx.stroke()
  ctx.beginPath()
  for(let j=0;j<=n;j++)ctx.lineTo(...point(j))
  ctx.lineWidth=5;ctx.strokeStyle='#a1c6fc';ctx.stroke()
  const x=time/plan.dt*dx
  ctx.strokeStyle='#fff4bd';ctx.beginPath();ctx.lineWidth=4
  ctx.moveTo(x,2);ctx.lineTo(x,H-2);ctx.stroke()
  ctx.fillStyle='#fff5cc';ctx.beginPath();ctx.arc(...point(current),9,0,Math.PI*2);ctx.fill()
}

export function motorStudy(model,settings,selected,time,t,apply){
  const d=dialog(t('rotation'))
  const say=(...words)=>t(words)
  const root=add(d,'section','mStudy')
  const start=settings[1]||{}
  const rig=start.servo
  add(root,'strong','mQuestion',selected+' · '+say(
    'B가 대상을 따라 회전하면 사각 시간이 줄어들까요?',
    'Will a turning B reduce missed time?',
    'Bが追従すると見失う時間は短くなる？'))
  add(root,'p','mLead',say(
    '같은 위치와 배율에서 B를 고정할 때와 돌릴 때를 비교합니다. 두 카메라 중 하나가 대상을 볼 때만 방향을 갱신합니다.',
    'Compare B fixed and turning at the same position and zoom. It updates its aim only on a view from A or B.',
    'Bの位置と倍率を揃えて固定と追従を比べます。AかBの視野に対象が入った時だけ向きを更新します。'))
  const stats=add(root,'div','mStats')
  const summaries=[
    say('고정 · 놓친 시간','Fixed · missed','固定・見失い'),
    say('자동 · 놓친 시간','Auto · missed','自動・見失い'),
    say('B 회전량','B travel','Bの回転量')
  ].map(word=>{
    const card=add(stats,'div')
    add(card,'small','',word)
    return add(card,'strong')
  })
  const board=add(root,'div','mGraph')
  const keys=add(board,'div','mKeys')
  add(keys,'span','',say('고정','Fixed','固定'))
  add(keys,'span','',say('자동','Auto','追従'))
  add(keys,'span','',say('회전각','Pan','水平角'))
  const plot=add(board,'canvas')
  let clock=time
  const at=add(root,'div','mTime')
  const seek=add(at,'input');seek.type='range';seek.min=0;seek.step=.001;seek.max=model.scene.duration
  seek.setAttribute('aria-label',say('비교 시각','Comparison time','比較時刻'))
  const watch=add(at,'output')
  watch.setAttribute('aria-live','off')
  const legend=add(root,'div','mLegend')
  for(const [code,s] of [
    ['b',say('B가 봄','B sees','Bの視野')],
    ['a',say('A만 봄','A only','Aのみ')],
    ['gap',say('둘 다 놓침','Neither','両方とも不可')],
    ['void',say('판정 제외','Excluded','対象外')]
  ])add(legend,'span',code,s)
  const motion=add(root,'div','mMotion')
  const controls=add(root,'div','mKnobs')
  let result,queued
  const focus=dial(controls,say('B 확대','Zoom B','Bの倍率'),1,4,.01,start.zoom??2,'×',redraw)
  const rate=dial(controls,say('회전 속도','Speed cap','回転速度'),1,180,1,rig?.rate??45,'°/s',redraw)
  const delay=dial(controls,say('반응 지연','Response lag','応答遅延'),0,2000,100,(rig?.delay??.3)*1000,' ms',redraw)
  const note=add(root,'p','mLead')
  note.setAttribute('role','status')
  const buttons=add(root,'div','mActions')
  const fixed=add(buttons,'button','',say('B 고정','Fix B','Bを固定'))
  const auto=add(buttons,'button','go',say('자동 회전으로 보기','Watch with auto pan','自動旋回で見る'))
  const skip=add(buttons,'button','',say('차이 나는 순간','First difference','差が出る時刻'))
  buttons.prepend(skip)
  function updateTime(){
    seek.value=clock
    watch.textContent=bare(clock)
    seek.setAttribute('aria-valuetext',bare(clock))
    chart(plot,result,clock)
    const {path,dt}=result.plan
    const j=clamp(Math.floor(clock/dt+1e-7),0,path.length-1)
    const row=path[j],yaw=Math.round(row[1]-path[0][1])
    motion.textContent=(row[3]<0?say('방향 유지','Holding','向きを保持'):say('입력 ','Cue ','入力 ')+(row[3]?'B':'A'))+
      '  ·  '+say('처음 각도에서 ','Pan change ','開始時から ')+(yaw>0?'+':'')+yaw+'°  ·  '+bare(result.after.available)+
      say(' 비교',' evaluated',' を比較')
  }
  function compute(){
    queued=0
    result=response(model,{...settings,1:{...start,zoom:+focus.value}},selected,+rate.value,+delay.value/1000)
    const {before,after,plan,difference}=result
    summaries[0].textContent=bare(Math.max(0,before.available-before.tally[2]))
    summaries[1].textContent=bare(Math.max(0,after.available-after.tally[2]))
    summaries[2].textContent=Math.round(plan.travel)+'°'
    summaries[1].dataset.delta=difference>.001?'plus':difference<-.001?'minus':'same'
    const index=before.rows.findIndex((v,i)=>v.p&&!v.p.candidate&&
      (v.p.seen.includes(CLEAR)!==after.rows[i].p?.seen.includes(CLEAR)))
    const first=index!==-1?index:before.rows.findIndex((v,i)=>v.p&&!v.p.candidate&&
      (v.p.seen[1]===CLEAR)!==(after.rows[i].p?.seen[1]===CLEAR))
    skip.disabled=first<0
    skip.onclick=()=>jump(first*plan.dt)
    const info=after.available<=0?say('비교할 확정 경로가 없습니다.','No confirmed path to evaluate.','比較できる確定軌跡がありません。'):
      Math.abs(difference)<.001?say('두 대가 모두 놓친 시간은 같습니다.','The combined missed time is unchanged.','両方が見失う時間は変わりません。'):
      difference>0?say('두 대가 모두 놓친 시간이 '+bare(difference)+' 줄었습니다.','Combined missed time fell by '+bare(difference)+'.','両方が見失う時間が '+bare(difference)+' 短縮されました。'):
      say('두 대가 모두 놓친 시간이 '+bare(-difference)+' 늘었습니다.','Combined missed time grew by '+bare(-difference)+'.','両方が見失う時間が '+bare(-difference)+' 増えました。')
    note.textContent=info+' '+say('위치 기록을 이용한 시야 모의실험입니다. 회전 속도와 지연은 가정값입니다.','Geometric replay from tracks. Speed and lag are assumptions.','位置記録に基づく視野の試算です。速度と遅延は仮定値です。')
    plot.setAttribute('aria-label',note.textContent)
    updateTime()
  }
  function redraw(){
    if(!queued)queued=requestAnimationFrame(compute)
  }
  function jump(value){clock=clamp(value,0,model.scene.duration);updateTime()}
  seek.oninput=()=>jump(+seek.value)
  plot.onclick=e=>{
    const b=plot.getBoundingClientRect()
    jump((e.clientX-b.left)*model.scene.duration/b.width)
  }
  function use(moving){
    if(queued){cancelAnimationFrame(queued);compute()}
    $('info').close()
    apply(moving?result.alternative:result.fixed,clock)
  }
  auto.onclick=()=>use(true)
  fixed.onclick=()=>use(false)
  compute()
}
