import {dialog} from './details.mjs'
import {$,getData} from './film.mjs'
import {button} from './display.mjs'
import {FlightStage} from './flight-stage.mjs'
import {flightReview} from './triangulate.mjs'
import {flightMedia,paintCamera} from './flight-media.mjs'

function add(parent,tag,cls,text){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  parent.append(el)
  return el
}
const press=(el,value)=>el.setAttribute('aria-pressed',Boolean(value))
const cm=x=>x==null?'—':(x*100).toFixed(1)+' cm'
function control(parent,text,fn,cls='',icon='',hint=''){
  const el=add(parent,'button',cls)
  button(el,icon,text)
  if(hint){el.title=hint;el.setAttribute('aria-label',hint)}
  el.onclick=fn
  return el
}
function source(parent,name,url){
  const a=add(parent,'a','',name)
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
}

export function flightStudy(t,dark){
  const say=(...words)=>t(words)
  const modal=$('info')
  const panel=add(dialog(say('두 카메라가 본 건 같은 드론일까요?','Did both cameras see the same drone?','2台のカメラに映ったのは同じドローン？')),'div','vStudy')
  const pending=add(panel,'p','vLead',say('네 대의 녹화 시각을 맞추고 있습니다.','Synchronizing four recordings…','4台の録画を同期しています。'))
  const task=new AbortController()
  const {signal}=task
  let world,observer,media,anim=0
  modal.addEventListener('close',()=>{
    task.abort();observer?.disconnect()
    cancelAnimationFrame(anim)
    media?.dispose();world?.dispose()
  },{once:true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)media?.pause()},{signal})
  Promise.all([getData('flight',signal),getData('flight-rgb',signal)]).then(([data,rgb])=>{
    if(!signal.aborted)setup(data,rgb)
  }).catch(error=>{
    if(signal.aborted)return
    console.error(error)
    panel.replaceChildren(pending)
    pending.textContent=say('기록을 열 수 없습니다. 창을 닫고 다시 시도해 주세요.','Could not read the recordings. Close this window and try again.','記録を読み込めません。閉じてからもう一度お試しください。')
  })

  function setup(data,rgb){
    const review=flightReview(data)
    const [first,last]=data.sync
    const state={mask:6,calibrated:true,reference:true,frustum:false}
    let current=1299,result=review.compare(6),large=-1
    const time=k=>(k/data.fps).toFixed(2)+' s'
    const top=add(panel,'div','vTop')
    const presets=[
      [6,say('2·3번','2 & 3','2・3番')],
      [15,say('4대 전체','All four','全4台')],
      [3,say('1·2번','1 & 2','1・2番')]]
    const choose=add(top,'div','vChoice')
    const modes=presets.map(([mask,name])=>control(choose,name,()=>setMask(mask)))
    const verdict=add(top,'p','vVerdict')
    const cameraName=i=>say('카메라 '+(i+1),'Camera '+(i+1),'カメラ'+(i+1))
    const lead=add(panel,'div','vSplit')
    const box=add(lead,'div','vBox')
    const canvas=add(box,'canvas','vWorld')
    canvas.setAttribute('aria-label',say('카메라에서 드론으로 향하는 시선과 추정 위치','Camera rays and drone positions','カメラの視線と推定位置'))
    const pins=Array.from({length:6},(_,i)=>add(box,'span','vPin',i<4?String(i+1):'D'+(i-3)))
    const tools=add(box,'div','vTools')
    const note=add(box,'div','vCaption',say('비톰 · 실내 비행 기록','Bytom · Indoor flight','ビトム・屋内飛行記録'))
    const trail=add(box,'div','vRef',say('✛  모션캡처','✛  Motion capture','✛  モーションキャプチャ'))
    const grid=add(lead,'div','vGrid')
    const feeds=data.cameras.map((_,i)=>{
      const el=control(grid,'',()=>enlarge(i),'vClip')
      const target=add(el,'canvas')
      target.width=640;target.height=360
      add(el,'span','vNo',String(i+1))
      const indicator=add(el,'span','vIcons')
      const zoom=add(el,'span','vZoom')
      return {el,target,indicator,zoom}
    })
    function enlarge(i){
      large=i===large?-1:i
      grid.classList.toggle('vLarge',large>=0)
      feeds.forEach(({el,zoom},j)=>{
        el.hidden=large>=0&&large!==j
        zoom.textContent=large>=0?'⤡':'⤢'
        el.title=large>=0?say('네 화면 보기','Show all feeds','4画面表示'):cameraName(j)+' · '+say('확대','Enlarge','拡大')
        el.setAttribute('aria-label',el.title)
        press(el,large>=0&&j===large)
      })
    }
    enlarge(-1)
    const playRow=add(panel,'div','vTime')
    const play=control(playRow,say('재생','Play','再生'),()=>media.play(),'vPlay','play')
    play.disabled=true
    const timer=add(playRow,'output','vClock',time(current))
    const rail=add(playRow,'div','vRail')
    const range=add(rail,'input','vRange')
    const band=add(rail,'canvas')
    band.width=906;band.height=18;band.setAttribute('aria-hidden','true')
    range.type='range';range.min=first;range.max=last;range.value=current;range.step=1
    range.setAttribute('aria-label',say('원본 영상 시각','Source recording time','録画時刻'))
    range.oninput=()=>media.seek(Number(range.value))
    const previous=control(playRow,'',()=>media.step(-1),'vJump','back',say('이전 화면','Previous frame','1コマ戻す'))
    const next=control(playRow,'',()=>media.step(1),'vJump','forward',say('다음 화면','Next frame','1コマ進める'))
    const cueRow=add(panel,'div','vCue')
    const chapters=[
      [first,say('처음','Start','開始')],
      [1255,say('2·3번에 두 대씩','Both in 2 & 3','2・3番に2機ずつ')],
      [1299,say('2·3번에 한 대씩','One in 2 & 3','2・3番に1機ずつ')]]
    const cues=chapters.map(([k,name])=>control(cueRow,time(k).slice(0,-2)+'  '+name,()=>media.seek(k),'vMark'))
    const display=add(cueRow,'span','vStream')
    const avail=add(panel,'div','vAvail')
    add(avail,'span','',say('두 기체 모두 추적','Both located','2機の位置を推定'))
    add(avail,'span','vUnavailable',say('한 대 이상 놓침','Missing a position','一部不明'))
    const total=add(avail,'output')
    const stats=add(panel,'div','vStats')
    const track=[0,1].map(j=>{
      const el=control(stats,'',()=>world.focus(location(j)),'vReading')
      add(el,'b','','D'+(j+1))
      const n=add(el,'span')
      const value=add(el,'strong')
      return {el,n,value}
    })
    const body=add(stats,'div','vSpread')
    const count=add(body,'span')
    const delta=add(body,'strong')
    const actions=add(panel,'div','vActions')
    const switches=[
      ['calibrated',say('위치 보정','Correct offset','位置補正')],
      ['reference',say('실측 지점','Show markers','実測点')],
      ['frustum',say('카메라 시야','Field of view','視野を表示')]]
    const toggles=switches.map(([key,text])=>control(actions,text,()=>{
      state[key]=!state[key]
      update()
    }))
    const hint=add(actions,'span','vTip',say('위치가 확인되면 D1 또는 D2를 눌러 확대하세요.','Select D1 or D2 for a close-up.','D1・D2を選ぶと拡大します。'))
    const missing=add(panel,'p','vMissing')
    missing.hidden=true
    const how=add(panel,'details','vMath')
    const label=add(how,'summary')
    const gap=add(how,'p')
    add(how,'p','',say(
      '같은 기체를 두 곳 이상에서 감지하면 시선이 가장 가까워지는 지점을 계산합니다. 한 곳에서만 잡히면 방향은 알 수 있지만 거리는 알 수 없습니다. 드론마다 네 영상의 감지 결과를 먼저 연결하고 선택한 카메라만 위치 계산에 씁니다.',
      'Two or more bearings locate a drone by the closest intersection. A single bearing has no depth. Assignments use detections from all four feeds. The selected subset affects only the 3D fit.',
      '同じ機体を2台以上で捉えたとき、視線が最も近づく点を求めます。1台だけでは距離が分かりません。4台の検出結果を先に対応付け、選択したカメラだけで位置を計算します。'))
    add(how,'p','',say(
      '첫 25초 동안 기체별로 추정 위치와 모션캡처 마커 중심의 차이를 구해 이후 구간에 적용했습니다. 3D 모델의 기울기는 마커 기록을 사용합니다. 실험실과 기체의 외형은 단순화했습니다. 같은 실험실에서 이어서 촬영한 기록이며 다른 장소의 성능을 보장하지 않습니다.',
      'The first 25 seconds set a constant offset per drone against its motion-capture marker centre. Model attitude comes from the markers. The room and aircraft shapes are illustrative. This is a later segment in the same lab, not a cross-site test.',
      '最初の25秒で機体ごとに推定位置とマーカー中心のずれを求め、後の区間に適用しました。姿勢はマーカーの記録を使用し、室内と機体の形は簡略化しました。同じ実験室で続けて撮影した結果です。'))
    add(how,'p','',say(
      '수치는 25.00~74.60초 전체에서 모션캡처와 대조한 거리입니다. 영상은 그중 47.80~53.80초를 잘라 확대했습니다. 주황색은 D1, 파란색은 D2입니다. 기체가 보여도 감지 결과와 연결되지 않으면 표시하지 않습니다.',
      'Distances use the full 25.00–74.60 s comparison. The synchronized video crops span 47.80–53.80 s. D1 is orange, D2 blue. A drone may be visible without a matched detection.',
      '距離は25.00〜74.60秒の記録と照合した結果です。映像は47.80〜53.80秒を切り出して拡大しました。D1はオレンジ、D2は青です。映っていても検出結果のない機体があります。'))
    const credits=add(how,'p','vSource')
    source(credits,'Rosner et al. Multimodal dataset for indoor 3D drone tracking. Sci Data 12, 257 (2025).','https://doi.org/10.1038/s41597-025-04521-y')
    source(credits,'DPJAIT · R01_D2','https://doi.org/10.5281/zenodo.14748573')
    source(credits,'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/')

    function location(j){
      const row=result.times[current][j]
      return state.calibrated?row.corrected:row.raw
    }
    function queue(){
      if(!anim&&!signal.aborted)anim=requestAnimationFrame(render)
    }
    function render(){
      anim=0
      if(!world||signal.aborted)return
      const places=world.draw(current,result,state)
      const w=canvas.clientWidth,h=canvas.clientHeight
      const taken=[]
      for(let i=0;i<pins.length;i++){
        const el=pins[i],point=places[i]
        if(!point||!point[2]||point[0]<10||point[1]<10||point[0]>w-9||point[1]>h-9){
          el.hidden=true;continue
        }
        el.hidden=false
        el.dataset.used=i<4?Boolean(state.mask&(1<<i)):(location(i-4)!=null)
        let [x,y]=point
        if(i>=4)y-=17
        if(taken.some(p=>Math.abs(x-p[0])<33&&Math.abs(y-p[1])<23))y+=y>h/2?-24:24
        y=Math.max(12,Math.min(h-12,y))
        taken.push([x,y])
        el.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
      }
    }
    world=new FlightStage(canvas,data,dark,queue)
    if(world.flat){
      note.textContent=say('비톰 · 평면도','Bytom · Plan','ビトム・平面図')
      toggles[2].hidden=true
      hint.hidden=true
    }else{
      control(tools,'',()=>world.zoom(1.32),'','plus',say('확대','Zoom in','拡大'))
      control(tools,'',()=>world.zoom(1/1.32),'','minus',say('축소','Zoom out','縮小'))
      control(tools,'',()=>world.reset(),'','reset',say('처음 시점','Reset view','視点を戻す'))
    }
    observer=new ResizeObserver(()=>{world.resize();queue()})
    observer.observe(canvas)
    world.resize()
    function setMask(mask){
      state.mask=mask
      result=review.compare(mask)
      update()
    }
    function interval(){
      const c=band.getContext('2d')
      const n=last-first+1
      let count=0
      c.clearRect(0,0,band.width,band.height)
      for(let k=first;k<=last;k++){
        const ok=result.times[k].every(p=>p.raw)
        if(ok)count++
        c.fillStyle=ok?(dark?'#5be1c1':'#007564'):'#e48832'
        c.fillRect(6*(k-first),3,6,12)
      }
      c.fillStyle=dark?'#ffffff':'#10273a'
      c.fillRect(6*(current-first)-2,0,10,18)
      total.textContent=say('둘 다 확인 ','Both ','両方を確認 ')+count+' / '+n+say('장',' frames','枚')
    }
    function update(){
      interval()
      const mask=state.mask
      const live=result.times[current]
      const raw=result.summary[0],post=result.summary[1],active=state.calibrated?post:raw
      const missingCount=raw.total-raw.n
      const answers=live.filter(row=>row.raw).length
      const present=live.map((q,j)=>q.raw?'D'+(j+1):'').filter(Boolean).join(' ')
      const lone=answers===0&&live.every(record=>record.rays.length===1)
      const more=state.mask===15
      const text=lone&&mask===6?say('2번과 3번은 서로 다른 드론을 감지했습니다. ‘4대 전체’를 선택해 보세요.','Each camera found a different drone. Try all four.','1機ずつ別の機体を検出しました。「全4台」を試してください。'):
        answers===0?say('두 드론 모두 거리를 알 수 없습니다.','Neither drone has enough views for depth.','どちらも距離を求められません。'):
        answers===1?say(present+'만 위치를 계산할 수 있습니다.',present+' is the only drone with a 3D fix.',present+'だけ位置を求められます。'):
        more&&review.compare(6).times[current].every(x=>!x.raw)?say('1·4번을 추가하면 두 드론의 위치가 모두 확인됩니다.','Cameras 1 and 4 restore both positions.','1・4番を加えると2機の位置が分かります。'):
          say('두 드론을 각각 두 곳 이상에서 감지했습니다.','Both drones have at least two views.','どちらの機体も2台以上で検出しました。')
      verdict.textContent=text
      verdict.dataset.gap=answers<2
      trail.hidden=!state.reference
      for(const [i,el]of modes.entries())press(el,mask===presets[i][0])
      for(const [i,el]of toggles.entries())press(el,state[switches[i][0]])
      for(const [i,el]of cues.entries())press(el,current===chapters[i][0])
      for(const [i,cam]of feeds.entries())cam.el.dataset.included=Boolean(mask&(1<<i))
      for(const [j,{el,n,value}] of track.entries()){
        const row=live[j],views=row.rays.length
        const error=state.calibrated?row.adjustedError:row.rawError
        const tag=views+say('대 감지',views===1?' view':' views','台で検出')
        n.textContent=tag
        value.textContent=error==null?say('거리 미상','No depth','距離不明'):say('오차 ','Error ','誤差 ')+cm(error)
        el.disabled=world.flat||!location(j)
        el.dataset.gap=error==null
      }
      count.textContent=say('오차 중앙값','Median error','誤差の中央値')
      delta.textContent=cm(active.median)
      delta.dataset.up=state.calibrated&&post.median>raw.median
      label.textContent=say('보정 전후 비교','Compare offsets','補正前後を比較')+'   ·   '+cm(raw.median)+' → '+cm(post.median)+'   ·   '+say('위치 미상 '+missingCount+'건',missingCount+' missing','位置不明 '+missingCount+'件')
      gap.textContent=say('총 '+raw.total+'건 중 '+raw.n+'건을 비교했습니다. 90%의 오차가 '+cm(raw.p90)+' 이내였고 보정 후에는 '+cm(post.p90)+' 이내였습니다.',
        'Matched '+raw.n+' of '+raw.total+' positions. The 90th percentile changes from '+cm(raw.p90)+' to '+cm(post.p90)+'.',
        raw.total+'件中'+raw.n+'件を照合しました。誤差の90パーセンタイルは'+cm(raw.p90)+'から'+cm(post.p90)+'に変化しました。')
      missing.hidden=post.median<=raw.median
      missing.textContent=say('1·2번만 쓸 때는 보정 후 오차가 오히려 커졌습니다. 위치 보정을 꺼서 비교해 보세요.','Correction increases error for this pair. Turn it off to compare.','この組み合わせでは補正後の誤差が大きくなります。補正を外して比較できます。')
      queue()
    }
    function frame(k,img){
      if(signal.aborted)return
      current=k
      for(const [i,cam] of feeds.entries()){
        const tags=paintCamera(cam.target,img,rgb.crops[i],i,review.paired[k].pair)
        cam.indicator.textContent=tags.map(x=>'D'+(x.j+1)).join(' · ')||'—'
      }
      panel.dataset.frame=k
      range.value=k
      timer.value=time(k)
      range.setAttribute('aria-valuetext',timer.value)
      previous.disabled=k===first;next.disabled=k===last
      play.disabled=false
      pending.hidden=true
      update()
    }
    function running(on,stills){
      const text=on?say('멈춤','Pause','一時停止'):say('재생','Play','再生')
      button(play,on?'pause':'play',text)
      press(play,on)
      display.textContent=stills?say('사진 6장','6 stills','静止画6枚'):say('실제 녹화 · 25 fps','Recorded · 25 fps','実写 · 25 fps')
      panel.dataset.media=stills?'stills':'video'
    }
    media=flightMedia(rgb,data,frame,running)
    media.seek(current)
  }
}
