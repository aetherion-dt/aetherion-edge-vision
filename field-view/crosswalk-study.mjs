import {streamStudy} from './stream-study.mjs'
import {translate} from './copy.mjs'
import {BLOCK,clamp} from './sight.mjs'
import {automaticGaps,auditClock,trackerStats,crossingFrames,sourceCrop} from './crosswalk.mjs'
import {crossingStage,paintedImage} from './crosswalk-stage.mjs'
import {methods,filmCredit,landCredit} from './crosswalk-notes.mjs'
import {crossingStyle} from './crosswalk-style.mjs'

export function crossingStudy(s,{lang='en',dark=false,at,close,startStream=false,id}={}){
  if(!s.crossing||document.getElementById('crossingStudy'))return
  const openStream=()=>streamStudy(s,{lang,dark,close,id,audit:time=>crossingStudy(s,{lang,dark,at:time,close})})
  if(startStream&&s.stream)return openStream()
  const t=translate(lang),w=(ko,en,ja)=>t([ko,en,ja])
  const host=document.createElement('div')
  host.id='crossingStudy';host.lang=lang
  if(dark)host.dataset.dark='yes'
  const dom=host.attachShadow({mode:'open'})
  const $=id=>dom.getElementById(id)
  const text=(id,val)=>{if($(id).textContent!==val)$(id).textContent=val}
  const on=(id,fn)=>$(id).addEventListener('click',fn)
  const press=(id,value)=>$(id).setAttribute('aria-pressed',String(value))
  const sec=w('초',' s','秒')
  const gaps=automaticGaps(s)
  const fps=s.crossing.fps
  const stats=trackerStats(s)
  const world=crossingFrames(s)
  const counts=gaps.map(g=>{
    let blocked=0
    for(let i=g.start;i<=g.end;i++)if(world(i).a.status===BLOCK)blocked++
    return blocked
  })
  const cases=[w('횡단보도','Crosswalk','横断歩道'),w('신호등 기둥','Signal pole','信号柱'),w('지나가는 사람','Pedestrian','歩行者')]
  const times=[auditClock(s,10),...gaps.map(g=>g.mid)]
  const stageWords=[w('항공사진 2022','Aerial 2022','航空写真 2022'),w('신호등 기둥','Signal pole','信号柱'),w('보행자 P06','Person P06','歩行者 P06')]
  const labels=[w('대응 없음','No match','対応なし'),w('자동차','Car','車'),w('트럭','Truck','トラック'),w('이륜차','Motorbike','二輪車')]
  const playLabel=w('재생','Play','再生'),pauseLabel=w('정지','Pause','停止')
  const action=w('비교한 시각으로 이동','Use this moment','この時刻に移動')
  const modeLabel=w('가림 구간 확대','Inspect tracking gaps','遮蔽を拡大')
  const pos=Number.isFinite(at)?clamp(at,0,s.duration):s.start
  const tick=auditClock(s,pos)
  const limit=stats.frames-1
  const state={tick,playing:false,mode:'track',view:'side'}
  const tab=(id,label)=>`<button id="${id}" aria-pressed="false">${label}</button>`
  const displayTime=i=>(i/fps).toFixed(2)+sec
  const menu=times.map((i,k)=>`<button class="case" id="case${k}" aria-pressed="false">
    <span>${displayTime(i)}</span><b>${cases[k]}</b><strong>${k?(gaps[k-1].frames/fps).toFixed(2)+sec:''}</strong>
  </button>`).join('')
  dom.innerHTML=`<style>${crossingStyle}</style><dialog aria-label="${modeLabel}">
   <div id="methods" hidden>${methods(w,stats,gaps,counts,world)}</div>
   <div id="work">
    <header>
     <div><div class="cap">Tallinn · R01 · 25 fps</div><h2>${w('배송 로봇이 두 번 가려진 순간','Two interruptions at the crossing','配送ロボットが2回隠れた瞬間')}</h2></div>
     <div class="tools"><button id="direct" ${s.stream?'':'hidden'}>${w('직접 추적','Run tracker','映像で追跡')} ›</button>
     <button id="exit" aria-label="${w('닫기','Close','閉じる')}">×</button></div>
    </header>
    <main>
     <nav class="steps" aria-label="${w('주요 장면','Key moments','見どころ')}">${menu}</nav>
     <div class="pair">
      <article>
       <div class="tags">
        <h3 class="label"><b>A</b>${w('차량 촬영','Recorded','車載映像')}</h3>
        <div class="mix">${tab('track',w('로봇 추적','Robot track','追跡'))}${tab('compare',w('일반 모델','Detector','汎用検出'))}${tab('raw',w('영상만','Video','映像のみ'))}</div>
       </div>
       <div class="view"><canvas id="footage" role="img" aria-label="${w('실제 영상 확대','Close-up of the recording','映像の拡大')}"></canvas></div>
       <div class="summary"><strong id="status"></strong><small id="why"></small></div>
      </article>
      <article class="model">
       <div class="tags">
        <h3 class="label"><b>B</b>${w('시야 모의','Model','視野計算')}</h3>
        <div id="modes">${tab('side','3D')+tab('rig',w('B 시점','View B','B視点'))+tab('map',w('항공사진','Aerial','航空写真'))}</div>
       </div>
       <div class="view">
        <canvas id="orbit" tabindex="0" aria-label="${w('드래그 또는 방향키로 회전','Drag or use the arrow keys to rotate','ドラッグまたは矢印キーで回転')}"></canvas>
        <canvas id="sketch" aria-hidden="true"></canvas>
        <button id="reset">${w('시점 복원','Reset','元に戻す')}</button>
       </div>
       <div class="summary">
        <div class="meter">
         <b id="markA"></b><span><i id="green"></i></span><b id="markB"></b><span><i id="blue"></i></span>
         <small>${w('가시점 비율','Points visible','可視点の割合')}</small>
        </div>
        <small id="meaning"></small>
       </div>
      </article>
     </div>
     <section class="playback">
      <div class="controlRow">
       <div class="clock number"><b id="clock"></b><span id="end">/ ${s.duration.toFixed(1)}${sec}</span></div>
       <span id="readout" class="sub"></span>
       <div class="transport">
        <button id="prev" aria-label="${w('한 프레임 뒤로','Previous frame','1コマ戻る')}">‹</button>
        <button id="play"></button>
        <button id="next" aria-label="${w('한 프레임 앞으로','Next frame','1コマ進む')}">›</button>
        <select id="rate" aria-label="${w('재생 속도','Speed','再生速度')}"><option value="0.25">¼×</option><option value="0.5" selected>½×</option><option value="1">1×</option></select>
       </div>
      </div>
      <div class="track">
       <span class="sub">${w('자동 추적','Tracking','自動追跡')}</span>
       <div id="scrub">
        <div id="band">${gaps.map(g=>`<i style="left:${100*g.start/stats.frames}%;width:${100*g.frames/stats.frames}%"></i>`).join('')}</div>
        <input id="frame" type="range" min="0" max="${limit}" step="1" aria-label="${w('경과 시간','Elapsed time','経過時間')}">
       </div>
       <span class="small"><i class="key"></i>${w('추적 끊김','Track lost','追跡中断')}</span>
      </div>
     </section>
    </main>
    <footer>
      <small>${filmCredit} · ${w('확대·흐림 처리','Cropped & blurred','拡大・ぼかし')}<br>${landCredit}</small>
      <div class="tools"><button class="footLink" id="method">${w('분석 근거','How it works','分析方法')}</button>
        <button id="apply">${action} ↗</button></div>
    </footer>
   </div>
  </dialog>`
  const dialog=dom.querySelector('dialog')
  document.body.append(host)
  dialog.showModal()
  const oldOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  const cache=new Map()
  let released=false,raf=0,clock=0,startTime=0,initial=0
  const request=()=>{
    if(!released&&!raf)raf=requestAnimationFrame(draw)
  }
  const stage=crossingStage(s,$('orbit'),$('sketch'),dark,request)
  if(!stage.webgl){
    state.view='map'
    $('side').disabled=$('rig').disabled=true
  }
  function bitmap(n){
    const data=s.crossing.crops.tiles[n]
    if(!data)return null
    if(!cache.has(n)){
      const img=new Image()
      img.onload=()=>{if(Math.floor(state.tick/6)===n)request()}
      img.onerror=()=>{if(!released)text('status',w('영상을 불러오지 못했습니다','Image unavailable','画像を読み込めません'))}
      img.src='data:image/webp;base64,'+data
      cache.set(n,img)
    }
    const im=cache.get(n)
    return im.complete&&im.naturalWidth?im:null
  }
  function renderFeed(f){
    const tile=f.crop.tile
    const img=bitmap(tile)
    for(const k of [-1,1,2,3])bitmap(tile+k)
    for(const [n,p] of cache)if(Math.abs(n-tile)>6){p.onload=null;p.onerror=null;cache.delete(n)}
    const base=f.baseline[0],category=labels[base?.[0]||0]
    const desc=state.mode==='compare'?category:f.tracked?'R01':w('범위 추정','Estimated','推定範囲')
    paintedImage($('footage'),s,f,img,state.mode,desc)
    if(!img){
      delete $('footage').dataset.source
      text('status',w('영상 불러오는 중','Reading frame','読み込み中'))
      text('why','')
      return
    }
    $('footage').dataset.source=f.source
    const gap=gaps.find(g=>g.start<=f.i&&f.i<=g.end)
    $('status').dataset.lost=String(!f.tracked&&state.mode==='track')
    const loss=gap?w('자동 추적 끊김','Automatic track lost','自動追跡が中断')+' · '+(gap.frames/fps).toFixed(2)+sec:null
    if(state.mode==='compare'){
      text('status','YOLO26n · '+category)
      text('why',w('기본 분류에 배송 로봇이 없습니다.','The model has no delivery robot class.','配送ロボットの分類がありません。'))
    }else if(state.mode==='track'){
      text('status',loss||w('영상에서 로봇을 찾았습니다','Robot found in the frame','ロボットを検出しました'))
      text('why',gap?w('점선은 남은 윤곽으로 따로 추정한 범위입니다.','Dashed box estimated separately from visible edges.','点線は残った輪郭から別途推定した範囲です。'):
        w('실선은 영상에서 외형이 일치한 범위입니다.','Solid box matched by appearance.','実線は映像から外観が一致した範囲です。'))
    }else{
      text('status',w('촬영 영상 확대','Recorded detail','撮影映像を拡大'))
      text('why',w('얼굴 등 일부를 흐리게 처리했습니다.','Faces and some details are blurred.','顔など一部をぼかしています。'))
    }
  }
  function draw(){
    raf=0
    if(released||$('work').hidden)return
    const i=state.tick,f=world(i)
    f.crop=sourceCrop(s,i)
    renderFeed(f)
    stage.draw(f,n=>stageWords[n])
    for(const id of ['track','raw','compare'])press(id,id===state.mode)
    for(const id of ['side','map','rig'])press(id,id===state.view)
    $('reset').hidden=state.view!=='side'
    const perc=q=>Math.round(100*q.open/q.cells.length)+'%'
    text('markA','A '+perc(f.a));text('markB','B '+perc(f.b))
    $('green').style.width=perc(f.a);$('blue').style.width=perc(f.b)
    const note=state.view==='map'?w('항공사진은 다른 날 촬영했습니다. 점은 영상 속 추정 위치입니다.','Different date. Dots show the video estimates.','航空写真は別日のものです。点は映像からの推定位置です。'):
      state.view==='rig'?w('가상 B에서 로봇을 향해 확대했습니다.','Virtual B, aimed and zoomed in on the robot.','仮想Bからロボットを拡大しています。'):
      f.a.status!==BLOCK?w('A에서 로봇 중심까지 시야가 열려 있습니다.','A has a clear ray to the robot centre.','Aからロボットの中心が見えます。'):
      f.a.owner==='S1'?w('기둥이 로봇 중심을 가립니다. 가상 B에서는 보입니다.','A is blocked by the pole. Virtual B sees the centre.','柱で中心が隠れます。仮想Bからは見えます。'):
      w('P06이 로봇 중심을 가립니다. 가상 B에서는 보입니다.','P06 blocks A. Virtual B sees the centre.','P06で中心が隠れます。仮想Bからは見えます。')
    text('meaning',note)
    for(let j=0;j<3;j++)press('case'+j,j===0?i<=times[0]+90:j===1?i>times[0]+90&&i<485:i>=485)
    $('frame').value=i
    $('frame').setAttribute('aria-valuetext',displayTime(i))
    text('clock',displayTime(i))
    text('readout',w('원본 프레임','Source frame','元フレーム')+' '+f.source+' · '+w('원본 시각','Source time','元映像')+' '+displayTime(f.source))
    $('prev').disabled=i===0;$('next').disabled=i===limit
    text('play',state.playing?'Ⅱ '+pauseLabel:'▶ '+playLabel)
    press('play',state.playing)
  }
  function stop(){
    if(clock)cancelAnimationFrame(clock)
    clock=0;state.playing=false
    request()
  }
  function jump(i){stop();state.tick=clamp(Math.round(i),0,limit);request()}
  function frame(now){
    if(released||!state.playing)return
    state.tick=Math.min(limit,initial+Math.floor((now-startTime)*fps*Number($('rate').value)/1000))
    if(state.tick===limit){stop();return}
    request()
    clock=requestAnimationFrame(frame)
  }
  function start(){
    if(state.playing)return stop()
    state.playing=true
    if(state.tick===limit)state.tick=0
    startTime=performance.now();initial=state.tick
    clock=requestAnimationFrame(frame)
  }
  function chooseCase(i){
    jump(times[i])
    stage.reset()
  }
  for(let i=0;i<times.length;i++)on('case'+i,()=>chooseCase(i))
  for(const id of ['raw','track','compare'])on(id,()=>{state.mode=id;request()})
  for(const id of ['side','rig','map'])on(id,()=>{state.view=id;stage.change(id)})
  on('prev',()=>jump(state.tick-1));on('next',()=>jump(state.tick+1))
  on('reset',()=>stage.reset())
  on('play',start)
  $('rate').onchange=()=>{initial=state.tick;startTime=performance.now()}
  $('frame').oninput=e=>jump(Number(e.target.value))
  $('orbit').onkeydown=e=>{
    const cmd={ArrowLeft:[.17,0],ArrowRight:[-.17,0],ArrowUp:[0,-.15],ArrowDown:[0,.15],
      '+':[0,0,.84],'=':[0,0,.84],'-':[0,0,1.17]}[e.key]
    if(cmd){e.preventDefault();e.stopPropagation();stage.turn(...cmd)}
  }
  const view=show=>{
    stop()
    $('work').hidden=show;$('methods').hidden=!show
    dialog.scrollTop=0
    $(show?'back':'method').focus({preventScroll:true})
    request()
  }
  on('method',()=>view(true))
  on('back',()=>view(false))
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if($('work').hidden||e.target.matches('input,select,canvas'))return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(state.tick+(e.key==='ArrowLeft'?-1:1))}
  }
  dialog.addEventListener('cancel',e=>{if($('work').hidden){e.preventDefault();view(false)}})
  on('direct',()=>dialog.close('stream'))
  on('exit',()=>dialog.close())
  on('apply',()=>dialog.close('apply'))
  const resize=new ResizeObserver(request)
  resize.observe($('orbit').parentElement);resize.observe($('footage').parentElement)
  const visibility=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',visibility)
  dialog.addEventListener('close',()=>{
    released=true;stop()
    if(raf)cancelAnimationFrame(raf)
    document.removeEventListener('visibilitychange',visibility)
    resize.disconnect()
    for(const img of cache.values())img.onload=img.onerror=null
    cache.clear();stage.dispose()
    document.body.style.overflow=oldOverflow
    host.remove()
    if(dialog.returnValue==='stream'){openStream();return}
    close?.(dialog.returnValue==='apply'?state.tick/fps:null)
  },{once:true})
  request()
  return {close:()=>dialog.close()}
}
