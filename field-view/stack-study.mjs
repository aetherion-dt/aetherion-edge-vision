import {building} from './floor-audit.mjs'
import {coverage} from './analysis.mjs'
import {css} from './stack-style.mjs'
import {stackStage} from './stack-stage.mjs'
import {storeyName} from './storeys.mjs'
import {translate} from './copy.mjs'

const hosts=new WeakMap()
const percent=(n,total)=>(n*100/total).toFixed(1)+'%'
const sign=n=>n>0?'+'+n:String(n).replace('-','−')
const duration=flags=>flags.reduce((n,ok,k)=>n+(ok?(k===0||k===flags.length-1?.05:.1):0),0)
function strip(bar,flags){
  const width=(flags.length-1)
  let start=-1
  bar.replaceChildren()
  for(let k=0;k<=flags.length;k++){
    if(flags[k]&&start<0)start=k
    if(flags[k]||start<0)continue
    const left=Math.max(start-.5,0)
    const mark=document.createElement('i')
    mark.style.left=100*left/width+'%'
    mark.style.width=100*(Math.min(k-.5,width)-left)/width+'%'
    bar.append(mark)
    start=-1
  }
  bar.append(document.createElement('b'))
}

export function stackStudy(data,{lang='en',dark=false,level=4,apply,close}={}){
  if(hosts.has(document))return
  const t=translate(lang)
  const w=(ko,en,ja,...args)=>t([ko,en,ja],...args)
  const s=val=>Number(val.toFixed(2))+w('초',' s','秒')
  const study=building(data)
  const host=document.createElement('div')
  host.id='buildingStudy'
  host.lang=lang
  if(dark)host.dataset.dark='yes'
  const view=host.attachShadow({mode:'open'})
  const $=id=>view.getElementById(id)
  const title=w('어느 층부터 카메라 각도를 바꿀까요?','Which camera would you adjust first?','どのカメラから調整する？')
  const section=w('탈린공대 BIM · 모의 경로가 보이는 비율의 변화','TalTech BIM · Change in simulated route coverage','タリン工科大学 BIM · 模擬経路の可視率の変化')
  const before=w('조정 전','Before','調整前'),after=w('조정 후','After','調整後')
  view.innerHTML=`<style>${css}</style>
   <dialog id="stackStudy" aria-labelledby="stackTitle">
    <header>
     <div><small>${section}</small><h1 id="stackTitle">${title}</h1></div>
     <button id="exit" aria-label="${w('닫기','Close','閉じる')}">×</button>
    </header>
    <div id="floors"></div>
    <div class="main">
     <section class="viewport">
      <canvas id="space" role="img" aria-label="${w('층별 카메라 시야','Camera visibility by level','階ごとのカメラの視野')}"></canvas>
      <div id="pins"></div>
      <div class="top">
       <div class="selectors" id="modes">
        <button id="stack">${w('층 분리','Exploded','階別')}</button>
        <button id="real">${w('실제 층 높이','IFC levels','実際の階高')}</button>
        <button id="detail">${w('복도 확대','Corridor','廊下を拡大')}</button>
       </div>
       <small id="elevation"></small>
      </div>
      <div class="controls" id="tools">
       <button id="plus" aria-label="${w('확대','Zoom in','拡大')}">+</button>
       <button id="minus" aria-label="${w('축소','Zoom out','縮小')}">−</button>
       <button id="reset" aria-label="${w('시점 복원','Reset view','視点を戻す')}">↺</button>
      </div>
      <div class="caption"><small id="roomCount"></small><small><i></i>A<i></i>B<i></i>${w('가림','Blocked','遮蔽')}</small></div>
     </section>
     <aside>
      <div class="head"><span id="phase"></span>
       <div class="switch"><button id="before">${before}</button><button id="after">${after}</button></div>
      </div>
      <div class="summary">
       <div id="pathTime"></div>
       <div class="focus"><span id="now"></span><i>→</i><span id="alt"></span></div>
       <p id="angle"></p>
      </div>
      <div class="chart">
       <div class="line"><span>${before}</span><div class="lane" id="first"></div></div>
       <div class="line"><span>${after}</span><div class="lane new" id="second"></div></div>
       <div class="time">
        <button id="play"></button>
        <input id="scrub" type="range" step="1" min="0" max="140" aria-label="${w('재생 시각','Replay time','再生時刻')}">
        <strong id="clock"></strong>
       </div>
      </div>
      <div class="stats">
       <div class="metric"><span>${w('4개 경로에서 보인 비율','Visible route samples','4経路の可視率')}</span><strong id="ratio"></strong></div>
       <div class="metric"><span>${w('현재 복도 가시 범위','Corridor area now','現在の廊下の可視範囲')}</span><strong id="area"></strong></div>
      </div>
      <p class="note" id="trade"></p>
      <button id="open" ${apply?'':'hidden'}>${w('이 시점의 카메라 보기','Open this camera view','この時点のカメラを見る')} →</button>
     </aside>
    </div>
    <footer><small>${w('14초 · 초당 10회 · 층별 카메라와 경로는 독립적인 모의 실험입니다.',
     '14 s · 10 Hz · Each floor has independent simulated cameras and paths.',
     '14秒 · 10 Hz · カメラと経路は各階で独立した模擬設定です。')}</small>
     <small><a href="https://doi.org/10.5281/zenodo.15782433" target="_blank" rel="noopener noreferrer">SmartlivingEPC · Veliskaki et al.</a> ·
     <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></small>
    </footer>
   </dialog>`
  hosts.set(document,host)
  document.body.append(host)
  const modal=$('stackStudy')
  const previous=document.documentElement.style.overflow
  document.documentElement.style.overflow='hidden'
  modal.showModal()
  $('exit').blur()
  let row,k,mode='stack',revised=true,job=0,play=false,last=0,offset=0,chosen=null
  const pins=new Map()
  const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
  const pressed=(id,flag)=>$(id).setAttribute('aria-pressed',String(flag))
  function pin(id,x,y,behind){
    const el=pins.get(id),inner=mode==='detail',target=['A','B','target'].includes(id)
    el.hidden=inner!==target||behind||x<.01||x>.985||y<.085||y>.982
    if(!el.hidden){
      el.style.left=clampTo(target?x:x-.05,.072,.913)*100+'%'
      el.style.top=clampTo(y,target?.245:.188,.903)*100+'%'
    }
  }
  function clampTo(a,l,r){return Math.min(r,Math.max(l,a))}
  const stage=stackStage($('space'),study,dark,pin,r=>{if(r===row)setMode('detail');else select(r)})
  if(stage.flat){$('tools').hidden=$('modes').hidden=true;mode='detail'}
  function chip(id,item){
    const el=document.createElement(item?'button':'span')
    el.className='pin'
    el.dataset.id=id
    el.textContent=id
    if(item)el.onclick=()=>select(item)
    pins.set(id,el)
    $('pins').append(el)
    el.hidden=true
  }
  for(const item of study.floors){
    const {level,best,total,frames}=item
    const btn=document.createElement('button')
    const label=storeyName(level.key,t)
    const diff=(100*(best.hits-total)/frames).toFixed(1)
    btn.id='level'+level.key
    btn.innerHTML=`<strong>${label}<i>${sign(level.elevation)} m</i></strong><small>+${diff} %p</small>`
    btn.title=w('{0} · 경로가 보이는 비율의 변화','{0} · change in visible samples','{0} · 経路の可視率の変化',label)
    btn.onclick=()=>select(item)
    $('floors').append(btn)
    chip(level.code,item)
  }
  for(const id of ['A','B','target'])chip(id)

  function setMode(key){
    mode=key
    for(const id of ['stack','real','detail'])pressed(id,key===id)
    for(const el of pins.values())el.hidden=true
    render()
  }
  function select(item){
    stop()
    row=item;k=row.instant
    modal.dataset.level=row.level.key
    $('scrub').max=row.series.length-1
    for(const f of study.floors){
      pressed('level'+f.level.key,f===row)
      pins.get(f.level.code).classList.toggle('hot',f===row)
    }
    pins.get('target').textContent=row.lead.id
    const {level,lead,best,total,frames}=row
    const original=s(duration(lead.from)),next=s(duration(lead.to))
    set('pathTime',w('보행자 {0}가 보이는 시간','Time {0} is in view','歩行者{0}が見える時間',lead.id))
    set('now',original);set('alt',next)
    set('angle',w('B 카메라 · {0} {1}° · 아래로 {2}°','Camera B · {0} {1}° · down {2}°','カメラB · {0}に{1}° · 下に{2}°',
      best.pan>0?w('오른쪽','right','右'):w('왼쪽','left','左'),Math.abs(best.pan),best.tilt))
    set('elevation',storeyName(level.key,t)+' · '+sign(level.elevation)+' m')
    const site=row.model.scene
    set('roomCount',w('방 {0}개 · 출입구 {1}곳','{0} rooms · {1} doors','{0}室 · 開口{1}か所',site.rooms.length,site.doors.length))
    set('ratio',percent(total,frames)+' → '+percent(best.hits,frames))
    $('ratio').title=total+' → '+best.hits+' / '+frames
    strip($('first'),lead.from);strip($('second'),lead.to)
    setMode(mode)
  }
  function render(){
    const now=k/10
    const pair=[row.model.at(now,{}),row.model.at(now,row.alternative)]
    const [a,b]=pair.map(p=>coverage(row.model.grid,p.cameras))
    const id=Number(revised)
    const state=pair[id]
    const p=state.byId.get(row.lead.id)
    const cameras=p.seen.map((x,i)=>x===1?(i?'B':'A'):'').filter(Boolean)
    modal.dataset.view=mode
    modal.dataset.tick=k
    modal.dataset.after=String(revised)
    set('phase',row.lead.id+' · '+(cameras.join(' + ')||w('시야 밖','Unseen','死角')))
    $('phase').style.color=cameras.length?'var(--sea)':'var(--orange)'
    pressed('before',!revised);pressed('after',revised)
    const fraction=k/(row.series.length-1)
    $('scrub').value=String(k)
    $('scrub').setAttribute('aria-valuetext',s(now))
    modal.style.setProperty('--pos',(100*fraction)+'%')
    set('clock',now.toFixed(1)+w('초',' s','秒'))
    const diff=b.both-a.both
    set('area',percent(a.both,a.n)+' → '+percent(b.both,b.n))
    $('area').classList.toggle('negative',diff<0)
    $('area').title=a.both+' → '+b.both+' / '+a.n
    set('trade',diff<0?w(
      '보행자는 더 오래 보이지만 지금 복도에서 보이는 지점은 {0}곳 줄어듭니다. 각도를 바꿔 비교해 보세요.',
      'The path stays visible longer, but {0} fewer corridor samples are visible now. Compare both angles.',
      '経路が見える時間は延びますが、今の廊下で見える地点は{0}か所減ります。調整前後を比較してください。',-diff):w(
      'B의 각도만 바꿔 보행자 3명과 로봇 1대의 위치를 총 {0}번 비교했습니다.',
      'Only B rotates. Route coverage compares {0} positions along three simulated walks and one robot trip.',
      'Aを固定し、Bの向きだけを変えます。歩行者3人とロボット1台の{0}地点を比較しています。',row.frames))
    stage.paint(row,state,id?b:a,mode)
  }
  function tick(now){
    if(!play)return
    if(last)offset+=Math.min(300,now-last)
    last=now
    if(offset>=100){
      const steps=Math.floor(offset/100)
      offset-=100*steps
      k=Math.min(k+steps,row.series.length-1);render()
      if(k===row.series.length-1){stop();return}
    }
    job=requestAnimationFrame(tick)
  }
  function toggle(){
    if(play){stop();return}
    if(k===row.series.length-1){k=0;render()}
    last=offset=0;play=true
    set('play','Ⅱ');$('play').setAttribute('aria-label',w('일시 정지','Pause','一時停止'))
    job=requestAnimationFrame(tick)
  }
  function stop(){
    cancelAnimationFrame(job)
    play=false
    set('play','▶');$('play').setAttribute('aria-label',w('재생','Play','再生'))
  }
  $('play').onclick=toggle
  $('exit').onclick=()=>modal.close()
  $('scrub').oninput=e=>{stop();k=+e.currentTarget.value;render()}
  $('before').onclick=()=>{revised=false;render()}
  $('after').onclick=()=>{revised=true;render()}
  for(const id of ['detail','stack','real'])$(id).onclick=()=>setMode(id)
  $('reset').onclick=()=>stage.reset()
  $('plus').onclick=()=>stage.zoom(.78)
  $('minus').onclick=()=>stage.zoom(1.28)
  $('open').onclick=()=>{
    chosen={level:row.level.key,at:k/10,focus:row.lead.id,pan:revised?row.best.pan:0,tilt:revised?row.best.tilt:0}
    modal.close()
  }
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return
    const rect=modal.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom)modal.close()
  })
  modal.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
  })
  document.addEventListener('visibilitychange',stop)
  modal.addEventListener('close',()=>{
    document.removeEventListener('visibilitychange',stop)
    stop();stage.dispose()
    host.remove();hosts.delete(document)
    document.documentElement.style.overflow=previous
    close?.()
    if(chosen)apply?.(chosen)
  },{once:true})
  select(study.floors.find(f=>f.level.key===level)||study.priority)
  modal.scrollTop=0
  return modal
}
