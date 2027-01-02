import {translate} from './copy.mjs'
import {BLOCK,CLEAR,clamp} from './sight.mjs'
import {seeds} from './street-sensor.mjs'
import {streamStage,showStrip,showCrop} from './stream-stage.mjs'
import {streamFrames,coverage,paintRail} from './stream-frames.mjs'
import {streamReport} from './stream-notes.mjs'
import {streamStyle} from './stream-style.mjs'

export function streamStudy(s,{lang='en',dark=false,close,audit,id}={}){
  if(!s.stream||document.getElementById('streamStudy'))return
  const t=translate(lang),w=(ko,en,ja)=>t([ko,en,ja])
  const host=document.createElement('div')
  host.id='streamStudy';host.lang=lang
  if(dark)host.dataset.dark='yes'
  const dom=host.attachShadow({mode:'open'})
  const $=key=>dom.getElementById(key)
  const write=(key,text)=>{if($(key).textContent!==text)$(key).textContent=text}
  const toggle=(key,y)=>$(key).setAttribute('aria-pressed',String(y))
  const listen=(key,fn)=>$(key).addEventListener('click',fn)
  const title=w('카메라가 움직이면 어디까지 따라갈까요?','Can a turning camera keep up?','旋回カメラはどこまで追える？')
  const names=[w('배송 로봇','Robot','配送ロボット'),w('보행자','Walker','歩行者'),w('승용차','Car','乗用車')]
  const sec=w('초',' s','秒')
  const fixed=w('고정','Fixed','固定'),pan=w('자동 회전','Auto pan','自動旋回')
  const gap=w('위치 미확인','No fix','位置不明')
  const label=w('분석 결과','Results','解析結果')
  const pending=w('재확인 중','Checking','再確認中')
  const states={observed:w('추적 중','Tracking','追跡中'),missing:gap,pending,
    ended:w('추적 종료','Track ended','追跡終了')}
  const feeds=seeds.map(({id},i)=>`<button id="select${id}" aria-pressed="false">
    <div class="crop"><canvas id="crop${id}" aria-hidden="true"></canvas></div>
    <div class="result"><strong>${names[i]} <span>· ${id}</span></strong><b id="hit${id}"></b></div>
    </button>`).join('')
  const queue=streamFrames(s),frames=queue.frames
  const max=queue.max
  const rail=(mode,name)=>`<div class="rail"><b>${name}</b><span><canvas id="${mode}Rail" width="${max+1}" height="6"></canvas><i class="thumb"></i></span><small id="${mode}Count"></small></div>`
  dom.innerHTML=`<style>${streamStyle}</style>
    <dialog aria-label="${title}">
     <header>
      <div><small id="eyebrow">TALLINN · ${w('실제 영상 재생','RECORDED VIDEO','実写の再生')} · 25 fps</small><h2>${title}</h2></div>
      <button id="leave" aria-label="${w('닫기','Close','閉じる')}">×</button>
      <button id="ret" hidden aria-label="${w('분석으로 돌아가기','Return to the camera','カメラへ戻る')}">←</button>
     </header>
     <div id="report" hidden></div>
     <div id="spinner" role="status">${w('첫 화면을 읽고 있습니다.','Reading the first image…','最初の画像を読み込んでいます。')}</div>
     <div id="work">
     <main>
      <div>
       <div class="bar"><b><strong>A</strong> · ${w('차량 카메라','Dashcam','車載カメラ')}</b>
         <span id="pulse"></span></div>
       <div id="feedFrame"><canvas id="frameImage" role="img" aria-label="${w('현재 영상에서 찾은 대상','Matches in this image','この画像で見つかった対象')}"></canvas></div>
      </div>
      <div class="pair">
       <section class="left">
        <div class="top">
         <div class="tabs">
           <button id="overview">3D</button>
           <button id="head">${w('B 시점','View B','B視点')}</button>
           <button id="still">${fixed}</button>
           <button id="follow">${pan}</button>
         </div>
         <span id="mask"></span>
        </div>
        <div id="stage">
         <canvas id="scene" tabindex="0" aria-label="${w('드래그로 회전하고 휠로 확대합니다.','Drag to orbit. Scroll to zoom.','ドラッグで回転、ホイールで拡大。')}"></canvas>
         <canvas id="ink" aria-hidden="true"></canvas>
         <button id="reset">${w('시점 복원','Reset','元に戻す')}</button>
        </div>
       </section>
       <section class="right">
        <div class="top">
         <h3>${w('가상 카메라 B로 따라갈 대상','Choose a target for virtual camera B','仮想カメラBで追う対象')}</h3>
         <button id="nextGap">${w('놓친 순간','Find gap','見失う瞬間')} ›</button>
        </div>
        <div id="picks">${feeds}</div>
        <p id="tips"></p>
       </section>
      </div>
      <div id="scrub">
       <div class="time"><small>${w('영상 시간','Clip time','映像時刻')}</small><output id="elapsed"></output></div>
       <div id="line">
        ${rail('still',fixed)}${rail('follow',pan)}
        <input type="range" min="0" max="${max}" value="0" step="1" id="stepRange" aria-label="${w('영상 위치','Seek','再生位置')}">
       </div>
       <div id="transport">
        <button id="back1" aria-label="${w('한 프레임 전','Previous frame','1コマ戻す')}">‹</button>
        <button id="run" class="primary" disabled></button>
        <button id="next1" aria-label="${w('한 프레임 뒤','Next frame','1コマ進む')}">›</button>
        <select id="speed" aria-label="${w('재생 속도','Playback speed','再生速度')}"><option value=".25">¼×</option><option value=".5" selected>½×</option><option value="1">1×</option></select>
       </div>
      </div>
     </main>
     <footer>
      <span id="hint" aria-live="polite"></span>
      <div class="row"><button id="audit">${w('가림 확대','Occlusions','遮蔽を拡大')}</button>
       <button id="results">${label}</button>
       <button id="city">${w('전체 장면','Full scene','全景')} ↗</button></div>
     </footer>
     </div>
    </dialog>`
  if(!audit)$('audit').hidden=true
  const dialog=dom.querySelector('dialog')
  const old=document.body.style.overflow
  document.body.append(host)
  document.body.style.overflow='hidden'
  dialog.showModal()
  const pick=v=>seeds.some(r=>r.id===v)?v:'R01'
  let active=pick(id),lens='follow',view='overview'
  let index=0,wanted=0,busy=false,dead=false,report=false,playing=false,stamp=0
  let raf=0,redraw=0,requestGap=false,repaint=true
  const schedule=()=>{
    if(redraw||dead||report||busy)return
    redraw=requestAnimationFrame(()=>{redraw=0;if(!dead&&!busy)show()})
  }
  const stage=streamStage(s,$('scene'),$('ink'),queue.samples,dark,schedule)
  if(!stage.webgl){
    for(const key of ['head','overview','reset'])$(key).hidden=true
    write('eyebrow',w('탈린 · 녹화 영상 · 평면도','TALLINN · REPLAY · PLAN','タリン・録画・平面図'))
  }
  const intro=w('추적을 시작하면 처음 표시한 세 대상을 따라갑니다. 대상 하나를 누르면 가상 카메라 B가 그쪽으로 돌아갑니다.',
    'Play to track three patches from the first frame. Select one to steer virtual camera B.',
    '再生すると最初に指定した3つの領域を追います。対象を選ぶと仮想カメラBの向きが変わります。')
  const keyText=w('가로 막대는 B의 시야입니다. 주황은 시야 밖이나 가림, 회색은 A에서 위치를 못 찾은 구간입니다.',
    'Bars show B. Orange means out of view or blocked. Grey means A has no position.',
    'バーはBの視野です。オレンジは視野外や遮蔽、灰色はAで位置を確認できない区間です。')
  const action=w('▶ 추적 시작','▶ Track','▶ 追跡開始')
  function controls(){
    write('run',playing?w('Ⅱ 일시 정지','Ⅱ Pause','Ⅱ 一時停止'):index===max?w('↻ 재시작','↻ Replay','↻ もう一度'):index?w('▶ 계속','▶ Play','▶ 再生'):action)
    $('back1').disabled=index===0
    $('next1').disabled=index===max
    $('results').disabled=!frames.length||busy
  }
  controls()
  write('hint',intro)
  const time=j=>((s.stream.start+j-s.crossing.first)/s.crossing.fps).toFixed(2)+sec
  function show(){
    const f=frames[index]
    if(dead||!f||report)return
    const reading=f.observations[active]
    const pair=f.heads[active],entry=pair[lens]
    const valid=entry.mask===CLEAR
    const status=entry.mask==null?gap:valid?w('시야 안','In view','視野内'):
      entry.mask===BLOCK?w('가려짐','Blocked','遮蔽'):w('시야 밖','Outside','視野外')
    write('mask',status)
    $('mask').toggleAttribute('data-gap',!valid)
    write('pulse',`#${f.k}  ·  ${w('분석','Read','解析')} ${frames.length} / ${max+1}`)
    showStrip($('frameImage'),queue.canvas,f,active)
    for(const r of seeds) {
      const key=r.id,obs=f.observations[key]
      toggle('select'+key,key===active)
      // A dashed border means a view of the *old* patch, never a new fix.
      let prior
      if(obs.state!=='observed')for(let j=index-1;j>=Math.max(0,index-25);j--){
        const old=frames[j].observations[key]
        if(old.state==='observed'){prior=old;break}
      }
      showCrop($('crop'+key),queue.canvas,obs,r,prior)
      write('hit'+key,obs.state==='observed'&&index===0?w('시작 위치','Initial patch','開始位置'):
        obs.reacquired?w('다시 확인','Found again','再確認'):prior&&obs.state==='missing'?
          w('미확인 · 직전 영역','Lost · last area','不明・直前の範囲'):states[obs.state])
      $('hit'+key).toggleAttribute('data-lost',obs.state!=='observed')
    }
    stage.draw(f,active,lens,view,w('마지막 위치','Last seen','最終位置'))
    toggle('still',lens==='still');toggle('follow',lens==='follow')
    toggle('overview',view==='overview');toggle('head',view==='head')
    $('reset').hidden=!stage.webgl||view==='head'
    const stats=coverage(frames,active,frames.length-1)
    for(const mode of ['still','follow']){
      if(repaint)paintRail($(mode+'Rail'),frames,active,mode)
      write(mode+'Count',stats[mode]+' / '+stats.seen)
    }
    repaint=false
    write('elapsed',time(index))
    $('line').style.setProperty('--frac',(index+.5)/(max+1)*100+'%')
    $('stepRange').value=String(index)
    $('stepRange').setAttribute('aria-valuetext',time(index))
    $('frameImage').dataset.frame=String(f.k)
    $('stage').dataset.lens=lens
    $('stage').dataset.target=active
    $('stage').dataset.current=reading.state
    $('stage').dataset.camera=String(entry.mask)
    $('stage').dataset.view=view
    const help=reading.state!=='observed'?
      w('A에서 위치를 놓쳤습니다. 확인 전까지 3D 모델을 숨기고 마지막 위치만 잠깐 남깁니다.',
        'No current fix from A. The model disappears. Its last position stays briefly.',
        'Aで現在位置を確認できません。3Dモデルを隠し、直前の位置だけを短時間残します。'):
      !valid?w('A에서 추적 중이지만 B의 화면에서는 보이지 않습니다.',
        'A has a fix. The object is not visible from B.','Aは追跡中ですがBからは見えません。'):
      lens==='follow'?w('카메라 B는 0.2초 뒤에 움직입니다. 회전 속도는 초당 최대 45°입니다.',
        'B turns after 0.2 s at up to 45°/s. Blue lines mark its field of view.',
        'Bは0.2秒後に毎秒最大45°で追います。青い線が視野です。'):
      w('카메라 B가 처음 방향을 유지합니다. 자동 회전으로 바꿔 시야를 비교해 보세요.',
        'B holds its first direction. Switch to Auto pan to compare.',
        'Bの向きは最初のままです。自動旋回と比較できます。')
    write('tips',help)
    controls()
  }
  function stop(){
    if(raf)cancelAnimationFrame(raf)
    raf=0;playing=false;stamp=0
    controls()
  }
  function onFrame(now){
    if(dead||!playing)return
    const dt=40/(+($('speed').value))
    if(!stamp)stamp=now
    if(!busy&&now-stamp>=dt){
      stamp=Math.max(stamp+dt,now-2*dt)
      seek(index+1)
    }
    if(playing)raf=requestAnimationFrame(onFrame)
  }
  function start(){
    if(index>=max||wanted>=max)seek(0)
    playing=true;stamp=0;controls()
    write('hint',keyText)
    raf=requestAnimationFrame(onFrame)
  }
  function findGap(){
    const fail=f=>f.heads[active][lens].mask!==CLEAR
    const gaps=frames.map((f,i)=>fail(f)&&(!i||!fail(frames[i-1]))?i:-1).filter(i=>i>=0)
    const dest=gaps.find(j=>j>index)??gaps[0]
    if(dest!=null){write('hint',keyText);return dest}
    write('hint',w('위치가 확인된 모든 프레임이 B의 시야에 들어왔습니다. 고정 모드와 비교해 보세요.',
      'B covered all estimated positions. Compare with Fixed.',
      '推定位置はすべてBの視野内です。固定と比較してみてください。'))
    return index
  }
  const visible=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  async function seek(j,gap=false){
    if(dead||report)return
    wanted=clamp(j,0,max)
    const scanning=gap
    requestGap=gap
    if(busy)return
    busy=true;controls()
    if(wanted>frames.length+4||gap){
      write('hint',w('현재 위치까지 영상을 순서대로 읽고 있습니다.','Reading frames in order…','映像を順番に読み込んでいます。'))
    }
    try{
      while(!dead){
        const t=performance.now()
        while(!dead&&frames.length<=wanted){
          await queue.advance()
          repaint=true
          if(dead)return
          if(performance.now()-t>13&&frames.length<=wanted){
            write('pulse',`${w('분석','Read','解析')} ${frames.length} / ${max+1}`)
            await visible()
            break
          }
        }
        if(dead)return
        if(frames.length<=wanted)continue
        if(requestGap){wanted=findGap();requestGap=false}
        const current=wanted
        await queue.paint(current)
        if(dead)return
        if(wanted!==current||requestGap)continue
        index=current
        $('spinner').hidden=true
        $('run').disabled=false
        show()
        if(index>=max)stop()
        if(!playing&&!scanning&&index>0&&$('hint').textContent!==keyText)write('hint',keyText)
        break
      }
    }catch(error){
      stop()
      $('spinner').hidden=false
      write('spinner',w('이 프레임을 열 수 없습니다. 창을 닫고 다시 열어 주세요.',
        'Could not read this frame. Close and reopen the viewer.',
        'フレームを読み込めません。画面を閉じてからもう一度開いてください。'))
      console.error(error)
    }finally{busy=false;controls()}
  }
  function jump(to){
    stop()
    seek(to)
  }
  function switchView(v){
    view=v;schedule()
  }
  listen('head',()=>switchView('head'))
  listen('overview',()=>switchView('overview'))
  listen('reset',()=>stage.reset())
  for(const key of ['still','follow'])listen(key,()=>{
    lens=key;write('hint',keyText);schedule()
  })
  for(const {id} of seeds)listen('select'+id,()=>{
    active=id;repaint=true;write('hint',keyText);schedule()
  })
  listen('run',()=>playing?stop():start())
  listen('back1',()=>jump(wanted-1))
  listen('next1',()=>jump(wanted+1))
  $('stepRange').addEventListener('input',()=>jump(Number($('stepRange').value)))
  listen('nextGap',()=>{stop();seek(max,true)})
  $('frameImage').addEventListener('click',e=>{
    const a=$('frameImage').getBoundingClientRect(),f=frames[index]
    if(!f)return
    const u=(e.clientX-a.x)*1280/a.width,v=(e.clientY-a.y)*192/a.height
    const nearest=seeds.map(({id})=>{
      const z=f.observations[id]
      return {id,d:z.state==='observed'?Math.hypot((u-z.u)/Math.max(z.w,48),(v-z.v)/Math.max(z.h,48)):Infinity}
    }).sort((a,b)=>a.d-b.d)[0]
    if(nearest?.d<=1.4)$('select'+nearest.id).click()
  })
  function changeReport(on){
    stop();report=on
    $('work').hidden=on
    $('report').hidden=!on
    $('leave').hidden=on
    $('ret').hidden=!on
    if(on)$('report').innerHTML=streamReport(w,frames,s,names)
    dialog.scrollTop=0
    $(on?'ret':'results').focus({preventScroll:true})
    if(!on)schedule()
  }
  listen('results',()=>changeReport(true))
  listen('ret',()=>changeReport(false))
  listen('city',()=>dialog.close('city'))
  listen('audit',()=>dialog.close('audit'))
  listen('leave',()=>dialog.close())
  dialog.addEventListener('cancel',e=>{
    if(report){e.preventDefault();changeReport(false)}
  })
  dialog.addEventListener('keydown',e=>{
    if(report||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
    if(e.target===$('scene')){
      const action={ArrowUp:[0,-.15],ArrowDown:[0,.15],ArrowRight:[-.19,0],ArrowLeft:[.19,0],
        '+':[0,0,.85],'-':[0,0,1.16]}[e.key]
      if(action){e.preventDefault();e.stopPropagation();stage.turn(...action);return}
    }
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();jump(wanted+(e.key==='ArrowRight'?1:-1))
    }
  })
  const visibility=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',visibility)
  const resize=new ResizeObserver(schedule)
  resize.observe($('stage'));resize.observe($('feedFrame'))
  dialog.addEventListener('close',()=>{
    dead=true;stop()
    resize.disconnect()
    document.removeEventListener('visibilitychange',visibility)
    if(redraw)cancelAnimationFrame(redraw)
    stage.dispose();queue.dispose()
    document.body.style.overflow=old
    host.remove()
    if(dialog.returnValue==='audit')audit?.(frames[index]?.t)
    else close?.(dialog.returnValue==='city'?frames[index]?.t:null,active)
  },{once:true})
  seek(0)
  return {close:()=>dialog.close()}
}
