import {bindMotion} from './road-orbit.mjs'
import {artStudy} from './road-studio.mjs'
import {translate} from './copy.mjs'
import {roadShell} from './road-shell.mjs'
import {roadCopy} from './road-notes.mjs'
import {driveModel,cases,hasReturn,project,lastTick} from './road-motion.mjs'
import {driveWorld} from './road-world.mjs'
import {rideText,rideHUD} from './road-ride.mjs'
import {detectionStudy,scanWords} from './road-scan.mjs'
import {methods,replayTracks} from './road-playback.mjs'
import {reportCopy,reportSheet} from './road-report.mjs'
import {recordings,inspectImage,paintFrame,paintRegions,imageBounds,wipe,sampleHits} from './road-photos.mjs'

export {roadTitle} from './road-notes.mjs'
const skins=['model','color','points']
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const sec=i=>(i*.1).toFixed(1)+' s'
const stamp=i=>'00:0'+(i*.1).toFixed(1)
const clear=el=>{if(el?.open)el.close()}

export function roadStudy(data,{lang='en',dark=false,close,topic,skin,start,art,before,cut,artEye,flow,vision,engine,ride=false,tracking='record',heat=false,match=false}={}){
  if(document.getElementById('roadStudy'))return
  const t=translate(lang),w=(ko,en,ja)=>t([ko,en,ja])
  const L=roadCopy(w),m=driveModel(data)
  const root=document.createElement('div'),dom=root.attachShadow({mode:'open'})
  root.id='roadStudy'
  root.lang=lang
  if(dark)root.dataset.dark='true'
  dom.innerHTML=roadShell(w,L,m)
  const $=id=>dom.getElementById(id)
  const change=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
  const on=(id,ev,fn)=>$(id).addEventListener(fn?ev:'click',fn||ev)
  const press=(id,b)=>$(id).setAttribute('aria-pressed',String(!!b))
  const app=$('drive')
  const panel=$('glass')
  const films=recordings(m)
  const S=scanWords(w),R=rideText(w)
  const T=reportCopy(w)
  const estimating=()=>!!(cabin&&trace&&method!=='record'&&state.skin!=='points')
  let method=methods.includes(tracking)?tracking:'record',trace=null
  let cabin=(!!ride||method!=='record')&&!match&&!heat,radar=true,turnFrame=0,heading=0
  const updateMap=rideHUD(dom,m,focusOn,w)
  let analysis,check,inspecting=false,closeup=true
  let variant=Number.isInteger(engine)&&engine>=0&&engine<4?engine:2
  const choices=[[m.first],m.pair,m.all]
  const controller=new AbortController()
  let ix=Math.max(0,cases.findIndex(s=>s.key===topic))
  let id=cases[ix].id
  let tick=Number.isFinite(start)?clamp(start,0,lastTick):cases[ix].start
  let policy=ix<2?1:2,fixed=-1
  let state={skin:skins.includes(skin)?skin:'model',heat,match:match&&!heat,focus:heat?'top':'both',cam:m.first,indices:choices[policy]}
  let studio,frame,stage,ro,lastPhoto,needed,dead=false,matrixVersion=0
  let playing=false,anim=0,previous=0,aspectChanged=0
  let showPoints=false,override='',marked=-1,dotKey='',footprint,dots
  const selected=()=>L.labels[ix]
  if(cabin){state.ride=true;state.focus='ride';state.turn=0}
  const indices=()=>fixed>=0?[fixed]:inspecting?m.all:choices[policy]
  const stable=()=>inspecting||showPoints||state.skin==='points'||state.heat
  const shotTime=()=>stable()?Math.round(tick/5)*5:Math.round(tick)
  const focusCamera=()=>fixed>=0?fixed:check?.camera??frame.most
  const pointCount=(n)=>w(n+'점',n+' pts',n+'点')
  function move({point,frame:f}){
    if(dead||studio?.opened||!frame||!f)return
    const tag=$('tag'),target=frame.target
    const use=f.reading?!target.age:inspecting?!!state.observation?.link:hasReturn(f.row.g.get(id),state.cam)
    const inDash=cabin&&(point.y<.18&&point.x<.32||point.y>.73&&(point.x<.36||point.x>.74))
    tag.hidden=state.match||!!target.missing||!point.inside||point.y<.025||inDash
    if(tag.hidden)return
    change('what',f.reading?selected()+' · #'+target.key:inspecting&&ix===1?S.rider:selected())
    change('dist',f.reading&&target.age?T.carry:target.distance.toFixed(1)+' m')
    tag.title=L.distance
    tag.classList.toggle('low',!use)
    const pad=tag.offsetWidth*.5+8
    const right=panel.clientWidth-pad-43
    tag.style.left=clamp(point.x*panel.clientWidth,pad,Math.max(pad,right))+'px'
    tag.style.top=clamp(point.y*panel.clientHeight-15,tag.offsetHeight+9,panel.clientHeight-60)+'px'
  }
  function presentation(){
    const {skin,focus,heat,match}=state
    for(const id of skins){
      press(id,skin===id)
      $(id).disabled=!stage.three&&(id!=='model')
    }
    const shortcuts=[w('단색 3D','Solid','単色3D'),w('촬영 배경','Photo','実写'),L.skins[2]]
    skins.forEach((key,i)=>{
      $(key).dataset.short=shortcuts[i]
      $(key).setAttribute('aria-label',L.skins[i])
    })
    $('heat').dataset.short=w('사각지대','Gaps','死角')
    $('compare').dataset.short=match?w('자유 시점','Orbit','3Dに戻る'):w('원본 비교','Compare','実写比較')
    press('heat',heat)
    press('compare',match)
    press('actor',focus==='actor')
    press('top',focus==='top')
    press('audit',inspecting);press('optics',!inspecting&&!cabin)
    press('ride',cabin)
    press('survey',state.survey);press('mapButton',radar)
    state.ride=cabin
    app.dataset.ride=String(cabin)
    const active=estimating()
    app.dataset.trace=String(active)
    app.dataset.tracking=active?method:'record'
    $('sourceControl').hidden=!trace||!cabin
    methods.forEach((key,i)=>press('from-'+key,active?key===method:i===0))
    if(trace)trace.use(active?method:'record')
    change('mapMode',active?T.nears:R.altitude)
    app.dataset.radar=String(radar)
    $('trip').hidden=!cabin
    $('nearby').hidden=!cabin||!radar
    $('heat').hidden=$('compare').hidden=cabin
    $('turn').hidden=$('mapButton').hidden=!cabin
    $('ride').hidden=!stage.three
    $('openArt').hidden=!stage.three||override===L.empty
    $('survey').hidden=!cabin||state.skin!=='color'||!data.surfaces[0].patch
    $('sourcesKey').hidden=!cabin||!state.survey||state.skin!=='color'
    change('survey',state.survey?R.off:R.ground)
    change('turn',heading?R.forward:R.rear)
    $('audit').hidden=!analysis
    $('tasks').hidden=!stage.three&&!analysis
    $('views').hidden=inspecting||cabin
    $('runs').hidden=!inspecting
    $('auditNotes').hidden=!analysis
    if(cabin&&state.focus==='ride')$('reset').title=R.title
    else $('reset').title=L.reset
    press('dots',inspecting?closeup:showPoints)
    $('dots').textContent=inspecting?(closeup?S.full:S.zoom):showPoints?L.noDots:L.overlay
    $('dots').title=inspecting?$('dots').textContent:L.proof
    $('compare').disabled=!stage.three
    $('compare').setAttribute('aria-label',match?L.order:L.align)
    $('compare').title=match?L.order:L.align
    $('compare').querySelector('span').textContent=match?L.order:L.align
    $('split').hidden=$('divider').hidden=!match
    $('tools').hidden=match
    $('top').hidden=$('actor').hidden=!stage.three
    $('kind').hidden=match||heat||(cabin&&state.survey&&state.skin==='color')
    $('key').hidden=!heat
    change('endLabel',L.skins[skins.indexOf(skin)])
    $('subject').value=ix
    change('roadTitle',cabin?R.t:inspecting?S.questions[ix]:L.questions[ix])
    app.dataset.audit=String(inspecting)
    app.dataset.variant=String(variant)
    app.dataset.zoom=String(closeup)
    $('method').querySelector('span').textContent=inspecting?S.notes:L.setup
    $('method').setAttribute('aria-label',inspecting?S.notes:L.setup)
    $('method').title=inspecting?S.notes:L.setup
    $('time').step=stable()?5:1
    app.dataset.subject=cases[ix].key
    app.dataset.skin=skin;app.dataset.focus=focus;app.dataset.match=String(match)
    app.dataset.heat=String(heat)
    app.dataset.fixed=String(fixed)
    app.dataset.policy=fixed<0?policy:'fixed'
    for(const [i,set]of choices.entries()){
      const active=policy===i&&fixed<0
      const result=m.stats(id,set)
      const name='policy'+i
      press(name,active)
      change('total'+i,String(result.n));change('den'+i,'/'+result.observed)
      $(name).setAttribute('aria-label',L.options[i]+' · '+result.n+' / '+result.observed)
      const bars=$('bar'+i).children
      for(const [j,v]of result.hits.entries()){
        bars[j].classList.toggle('ok',v)
        bars[j].title=sec(j*5)+' · '+(v?L.matched:L.few)
      }
    }
    if(inspecting){
      for(let i=0;i<4;i++){
        const row=analysis.series(ix,i)
        press('engine'+i,i===variant)
        change('score'+i,String(row.n))
        const bars=$('level'+i).children
        for(const [j,val] of row.hits.entries()){
          bars[j].classList.toggle('ok',val)
          bars[j].title=sec(j*5)+' · '+(val?S.aligned:S.missing)
        }
      }
    }
    marked=-1
  }
  function evidence(s,k){
    const name=s<0?L.followCam:L.fixCam
    const n=frame.row.g.get(id).seen[k]
    const bound=project(m.rigs[k],frame.row.g.get(id).local)
    const supported=hasReturn(frame.row.g.get(id),k)
    const stateTitle=supported?L.matched:n===0&&!bound?.inside?L.off:L.few
    $('status').classList.toggle('low',!supported)
    change('status',stateTitle)
    change('pointsAt',sec(frame.k*5)+' · '+pointCount(n))
    $('pointsAt').title=L.stance
    change('cameraName',name)
    $('selectCam').title=L.choose
    return supported
  }
  function nextStep(){
    // Jump between actual exposure pairs and preserve the instant when sets change.
    const prior=choices[0]
    const a=m.stats(id,prior).hits
    const b=m.stats(id,m.pair).hits
    const c=m.stats(id,m.all).hits
    const k=frame.k
    if(fixed>=0)return [L.followCam,()=>selectPolicy(2)]
    if(policy===0&&!a[k]&&b[k])return [L.switch,()=>selectPolicy(1)]
    if(policy<2&&!(policy===0?a:b)[k]&&c[k])return [L.widen,()=>selectPolicy(2)]
    if(ix<2){
      const j=b.findIndex((v,i)=>v&&!a[i])
      if(j>=0&&Math.abs(k-j)>0)return [L.move,()=>{if(policy===2)policy=1;presentation();seek(5*j)}]
      if(j===k&&policy===1)return [w('같은 시각, 앞쪽만','Front right only','同じ時刻で右前方だけ'),()=>selectPolicy(0)]
    }
    const gap=m.stats(id,indices()).hits.findIndex((v,i)=>i>k&&!v)
    if(gap!==-1)return [w('확인이 어려운 순간','See a gap','確認が難しい瞬間'),()=>seek(5*gap)]
    const closest=Array.from({length:18},(_,i)=>m.distanceAt(id,i))
    const nearest=closest.indexOf(Math.min(...closest))
    if(Math.abs(k-nearest)>=2)return [w('가장 가까운 순간','Closest sample','最接近した時点'),()=>seek(5*nearest)]
    return [L.nextStory,()=>selectSubject((ix+1)%cases.length)]
  }
  function auditJump(){
    if(fixed>=0)return [L.followCam,()=>{fixed=-1;presentation();render()}]
    const k=frame.k
    const scores=[0,1,2,3].map(j=>analysis.series(ix,j))
    if(!scores[variant].hits[k]){
      const alternative=[2,3,1,0].find(j=>scores[j].hits[k])
      if(alternative!=null)return [S.types[alternative]+w(' 비교',' · Compare','で再確認'),()=>chooseEngine(alternative)]
    }
    for(let n=1;n<=18;n++){
      const j=(k+n)%18
      if(!scores[1].hits[j]&&(scores[2].hits[j]||scores[3].hits[j])){
        const action=w('기본 방식이 놓친 순간','Check a missed match','標準での見逃し')
        return [action,()=>{variant=1;presentation();seek(j*5)}]
      }
    }
    const gap=scores[variant].hits.findIndex((v,j)=>!v&&j>k)
    if(gap>=0)return [w('놓친 순간 보기','See a miss','見逃しを確認'),()=>seek(gap*5)]
    return [L.nextStory,()=>selectSubject((ix+1)%cases.length)]
  }
  function explainAudit(){
    const {t,value,msg,link}=state.observation
    change('cameraName',fixed>=0?L.fixCam:L.followCam)
    change('status',msg)
    app.dataset.reading=value.state
    app.dataset.link=String(!!link)
    $('status').classList.toggle('low',value.state!=='ok')
    const score=link?link.det.score.toFixed(2)+' · IoU '+link.iou.toFixed(2):t.reference?sec(frame.sample):L.off
    change('pointsAt',score)
    $('pointsAt').title=w('모델 점수 · 두 사각형의 겹침 비율','Score · Intersection over union','スコア・枠の重なり')
    $('dots').disabled=!t.reference&&!t.scope
    const cue=state.match?w('왼쪽은 촬영 영상, 오른쪽은 공개 3D 기록입니다.','Recording on the left, 3D reference on the right.','左が撮影映像、右が3D参照記録です。'):check.why(state.cam,fixed)
    change('cue',override||cue)
    change('kind',stage.three?S.reference:L.fallback)
    change('legend',fixed<0?check.legend:w(
      '선택한 카메라를 고정했습니다. 횟수는 8대 전체에서 비교한 결과입니다.',
      'This view is locked. Counts still cover all eight cameras.',
      'このカメラは固定中です。集計は8台全体の結果です。'))
    change('meta',S.traits[variant]+' · '+check.caption+' · FZI-AURA · CC BY-SA 4.0')
    change('gridNote',check.legend)
    const [text,action]=auditJump()
    $('jump').onclick=()=>{pause();action()}
    change('jump',text+' →')
    if(marked!==frame.k){
      for(let i=0;i<4;i++){
        const bars=$('level'+i).children
        for(let j=0;j<bars.length;j++)bars[j].classList.toggle('here',j===frame.k)
      }
      marked=frame.k
    }
  }
  function explain(){
    if(inspecting){explainAudit();return}
    $('dots').disabled=false
    if(frame.reading){
      const {k,status,sample,pair}=frame.reading
      const time=(k*.5).toFixed(1)+T.sec
      const total=sample.pairs.length+'/'+sample.labels.length
      const value=frame.target.age?T.carry:status==='linked'?pair.error.toFixed(2)+' m':
        ix===1?T.unscored:status==='outside'?T.outside:T.miss
      const result=status==='linked'&&!frame.target.age?w('오차 ','Error ','誤差 ')+value:value
      app.dataset.outcome=status
      app.dataset.estimates=String(frame.subjects.length)
      app.dataset.matched=String(sample.pairs.length)
      change('kind',time+' · '+result+' · '+T.found+' '+total)
      change('gridNote',T.note)
      return
    }
    delete app.dataset.outcome
    delete app.dataset.estimates
    delete app.dataset.matched
    change('gridNote',L.guide)
    const k=frame.k,ind=indices()
    const positive=evidence(fixed,state.cam)
    const other=m.all.some(j=>hasReturn(frame.row.g.get(id),j)&&!ind.includes(j))
    const issue=other?L.switchNote:L.probe
    const hint=!positive?issue:ix===0&&k<3?L.ask:L.reasonAt[ix]
    const scene=state.heat?L.plane:state.match?w('가운데 선을 움직여 같은 시각의 영상과 3D를 비교하세요.','Drag the divider to compare the same instant.','中央の線を動かして同じ時刻の映像と3Dを比較します。'):hint
    change('cue',override||scene)
    const [text,action]=nextStep()
    $('jump').onclick=()=>{pause();action()}
    change('jump',text+' →')
    const origin=m.source.frames[k].scans.toLocaleString(lang)
    const value=state.skin==='points'?L.points+' · '+origin:
      state.skin==='model'?w('설명용 모형','Illustrative model','説明用モデル'):w('사진 투영 · 라이다','Photo projection · LiDAR','写真投影・LiDAR')
    const tag=frame.k*5===frame.sample?L.key:L.blend
    change('kind',stage.three?value+' · '+tag:L.fallback)
    const meta=state.heat?w('시야 확보 추정','Likely clear','見通しあり')+' '+footprint.area[3].toFixed(1)+' m² · '+
      L.block+' '+footprint.area[1].toFixed(1)+' m² · '+L.unknown+' '+footprint.area[2].toFixed(1)+' m² · '+L.uncovered+' '+footprint.area[0].toFixed(1)+' m²':
      L.recordedOnly+' · FZI-AURA · CC BY-SA 4.0'
    change('meta',meta)
    change('legend',L.legend)
    if(marked!==frame.k){
      for(let i=0;i<3;i++){
        const spans=$('bar'+i).children
        for(let k=0;k<spans.length;k++)spans[k].classList.toggle('here',k===frame.k)
      }
      marked=frame.k
    }
  }
  function wipePhoto(){
    if(!state.match||!lastPhoto||lastPhoto.request.key!==needed)return
    const ratio=Number($('wipe').value)
    const rect=wipe($('split'),lastPhoto.img,ratio)
    if(!rect)return
    const grip=$('grip')
    grip.style.left=clamp(rect.x+rect.width*ratio*.01,20,panel.clientWidth-20)+'px'
    $('wipe').style.left=rect.x+'px'
    $('wipe').style.width=rect.width+'px'
    $('wipe').setAttribute('aria-valuetext',L.recorded+' '+ratio+'%')
  }
  function paint(){
    if(!lastPhoto||!frame||dead)return
    const {request,img}=lastPhoto
    if(request.key!==needed)return
    const j=request.index
    const c=m.rigs[j]
    const sample=m.at(request.sample,id,[j])
    const row=sample.row.g.get(id)
    const bounds=imageBounds(row,sample,c)
    if(showPoints){
      const lookup=id+'-'+request.key
      if(lookup!==dotKey){
        dots=sampleHits(m,request.k,j,id)
        dotKey=lookup
      }
    }
    if(frame.reading)paintRegions($('feed'),img,trace.overlay(request.sample,j))
    else if(inspecting)inspectImage($('feed'),img,check.reading(j).t,closeup)
    else paintFrame($('feed'),img,bounds,request.k*5!==request.sample,hasReturn(row,j),showPoints?dots:null)
    $('feed').dataset.frame=request.sample
    $('feed').dataset.camera=j
    $('split').dataset.frame=request.sample
    $('split').dataset.camera=j
    $('feed').dataset.rate=request.rate
    $('feed').dataset.ready='true'
    change('feedName',L.cameras[j])
    change('feedTime',sec(request.sample))
    $('feedTime').title=L.sceneTime+' · '+(request.ms/1000).toFixed(4)+' s'
    $('readError').hidden=true
    wipePhoto()
    app.dataset.ready='true'
    $('busy').hidden=true
  }
  function expose(j){
    const request=films.photo(j,tick,stable())
    if(!request)return
    if(request.key===needed&&lastPhoto?.request.key===needed){paint();return}
    if(needed!==request.key&&state.match&&lastPhoto?.request.key!==request.key){
      const split=$('split')
      split.getContext('2d').clearRect(0,0,split.width,split.height)
    }
    needed=request.key
    $('feed').dataset.ready='false'
    request.ready.then(img=>{
      if(dead||request.key!==needed)return
      if(!img){
        $('readError').hidden=false
        $('busy').hidden=true
        $('feed').dataset.ready='error'
        return
      }
      lastPhoto={img,request}
      paint()
      if(playing&&request.sample<lastTick)films.photo(j,request.sample+(request.rate===10?1:5),stable())
    })
  }
  function render(reset=false){
    if(dead||studio?.opened)return
    const set=indices()
    const discrete=stable()
    const t=discrete?Math.round(tick/5)*5:state.match?shotTime():tick
    frame=m.at(t,id,set)
    if(estimating())frame=trace.display(frame)
    check=inspecting?analysis.compare(ix,variant,frame.k):null
    const cam=focusCamera()
    if(state.match){
      const actual=films.latest(cam,tick,stable()).sample
      if(actual!==t)frame=m.at(actual,id,set)
    }
    state={...state,cam,indices:set,observation:check?.reading(cam)}
    state.orbit=cabin&&state.focus==='ride'&&!state.survey&&state.skin!=='points'?'sweep':''
    footprint=stage.update(state,frame,reset)
    if(cabin)updateMap(frame)
    app.dataset.frame=String(frame.k)
    app.dataset.tick=String(frame.sample)
    app.dataset.camera=String(cam)
    $('time').value=frame.sample
    change('elapsed',stamp(frame.sample))
    $('time').setAttribute('aria-valuetext',sec(frame.sample))
    $('actor').disabled=!!frame.target.missing
    $('previous').disabled=frame.sample===0
    $('next').disabled=frame.sample===lastTick
    explain()
    expose(cam)
  }
  function pause(){
    stage?.spin?.usePlaybackClock(false)
    playing=false;previous=0
    cancelAnimationFrame(anim);anim=0
    textPlay()
  }
  function textPlay(){
    change('play',playing?'Ⅱ '+L.pause:'▶ '+L.play)
    press('play',playing)
  }
  function play(){
    if(playing){pause();return}
    if(tick>=lastTick-.1)tick=0
    stage.spin?.usePlaybackClock(true)
    playing=true;previous=0;textPlay()
    anim=requestAnimationFrame(animate)
  }
  function animate(now){
    if(!playing||dead)return
    const delta=previous?Math.min(150,now-previous):0
    if(!previous||delta>=1000/36){
      const old=shotTime()
      previous=now
      tick=Math.min(lastTick,tick+delta*.01*Number($('speed').value))
      if(!stable()||shotTime()!==old||tick===lastTick||tick===0)render()
    }
    if(tick>=lastTick)pause()
    else anim=requestAnimationFrame(animate)
  }
  function seek(v,reset=false){
    pause();tick=clamp(v,0,lastTick);render(reset)
  }
  function haltTurn(){
    cancelAnimationFrame(turnFrame)
    turnFrame=0
    state.turn=heading
  }
  function turnCabin(){
    stage.spin?.stop()
    const dest=1-heading
    cancelAnimationFrame(turnFrame)
    const from=state.turn||0
    heading=dest
    state.focus='ride'
    const speed=matchMedia('(prefers-reduced-motion: reduce)').matches?0:560
    const start=performance.now()
    function rotate(now){
      if(dead||!cabin)return
      const frac=speed?clamp((now-start)/speed,0,1):1
      state.turn=from+(dest-from)*frac*frac*(3-2*frac)
      stage.update(state,frame,true)
      turnFrame=frac<1?requestAnimationFrame(rotate):0
    }
    presentation()
    rotate(start)
  }
  function focusOn(i){
    if(!cabin)return
    ix=i;id=cases[i].id;fixed=-1;policy=2
    presentation();render()
  }
  function onBoard(on){
    if(!stage.three||cabin===on)return
    haltTurn()
    inspecting=false;cabin=on
    fixed=-1;showPoints=false
    heading=0
    state={...state,ride:on,turn:0,focus:on?'ride':'both',heat:false,match:false,survey:false}
    app.scrollTop=0
    presentation();render(true)
    requestAnimationFrame(()=>{if(!dead){app.scrollTop=0;render(true)}})
  }
  function selectSubject(i){
    if(cabin){focusOn(i);return}
    pause()
    ix=i;id=cases[ix].id;fixed=-1;policy=i<2?1:2
    tick=cases[ix].start
    showPoints=false
    state={...state,focus:state.heat?'top':'both',match:false}
    presentation();render(true)
  }
  function selectPolicy(i){
    pause();policy=i;fixed=-1
    presentation();render()
  }
  function chooseEngine(index){
    pause();variant=index
    presentation();render()
  }
  function inspect(on){
    if(!analysis||inspecting===on)return
    pause();inspecting=on;fixed=-1
    if(cabin){
      haltTurn();cabin=false
      state={...state,ride:false,focus:'both',turn:0,survey:false}
    }
    tick=frame.k*5;showPoints=false
    const reset=state.heat
    state={...state,heat:false,focus:reset?'both':state.focus}
    presentation();render(reset)
  }
  function toggleHeat(){
    if(inspecting)inspecting=false
    const on=!state.heat
    pause();tick=Math.round(tick/5)*5
    state={...state,heat:on,match:false,focus:on?'top':'both'}
    presentation();render(true)
  }
  function toggleMatch(){
    pause();tick=shotTime()
    state={...state,heat:false,match:!state.match,focus:'both'}
    presentation();render(true)
  }
  function setFocus(focus){
    haltTurn()
    state={...state,focus:focus===state.focus?(cabin?'ride':'both'):focus}
    presentation();render(true)
  }
  function gallery(){
    pause()
    const stamp=++matrixVersion,k=frame.k,row=frame.row.g.get(id)
    const matrix=$('matrix')
    change('allKey',frame.reading?T.choices[methods.indexOf(method)]+' · '+sec(k*5):(inspecting&&ix===1?S.rider:selected())+' · '+sec(k*5)+' · '+(inspecting?S.traits[variant]:L.stance))
    if(!matrix.open){matrix.showModal();matrix.scrollTop=0}
    matrix.dataset.ready='false'
    const jobs=m.rigs.map(async(c,j)=>{
      const button='eye'+j
      press(button,state.cam===j)
      const proof=check?.reading(j)
      const list=frame.reading?trace.overlay(k*5,j):null
      change('evidence'+j,list?String(list.length):proof?proof.link?proof.link.det.score.toFixed(2):'—':pointCount(row.seen[j]))
      const panel=$('proof'+j)
      paintFrame(panel,null)
      const shot=films.photo(j,k*5,true)
      const image=await shot.ready
      if(!image||dead||stamp!==matrixVersion||!matrix.open)return false
      const sample=m.at(k*5,id,[j])
      if(list)paintRegions(panel,image,list)
      else if(proof)inspectImage(panel,image,proof.t)
      else paintFrame(panel,image,imageBounds(row,sample,c),false,hasReturn(row,j))
      return true
    })
    return Promise.all(jobs).then(done=>{if(stamp===matrixVersion&&!dead)matrix.dataset.ready=String(done.every(Boolean))})
  }
  function dispose(){
    if(dead)return
    dead=true;pause();haltTurn();controller.abort()
    cancelAnimationFrame(aspectChanged)
    ro?.disconnect()
    studio?.close(true)
    films.dispose();stage?.dispose()
    clear($('notes'));clear($('matrix'));clear(app)
    root.remove()
    lastPhoto=null;needed=null;frame=null
    close?.()
  }
  function resize(){
    if(dead)return
    cancelAnimationFrame(aspectChanged)
    aspectChanged=requestAnimationFrame(()=>{
      if(dead)return
      if(studio?.opened)return
      stage.draw();paint();if(cabin)updateMap(frame)
      if($('matrix').open)gallery()
    })
  }
  on('drive','cancel',e=>{e.preventDefault();dispose()})
  on('exit',dispose)
  on('audit',()=>inspect(true));on('optics',()=>cabin?onBoard(false):inspect(false))
  function setSource(key,at){
    if(!cabin||!trace)return
    pause();haltTurn()
    method=key
    if(at!=null)tick=at
    if(state.skin==='points'&&key!=='record')state.skin='model'
    if(state.focus==='actor')state.focus='ride'
    presentation();render()
  }
  const showComparison=reportSheet(dom,w,setSource)
  methods.forEach(key=>on('from-'+key,()=>setSource(key)))
  on('scores',()=>{
    if(!trace)return
    pause();haltTurn()
    showComparison(trace,id,selected(),frame.k)
  })
  for(const id of ['notes','matrix','scoreDialog']){
    const dlg=$(id)
    if(!dlg)continue
    const watch=new MutationObserver(()=>stage?.spin?.hold(id,dlg.open))
    watch.observe(dlg,{attributes:true,attributeFilter:['open']})
    controller.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
  }
  on('rideOrbit',()=>stage.spin?.toggle())
  on('ride',()=>onBoard(true))
  on('turn',turnCabin)
  on('openArt',()=>{pause();haltTurn();studio?.open(tick)})
  on('mapButton',()=>{radar=!radar;presentation();updateMap(frame)})
  on('survey',()=>{state.survey=!state.survey;presentation();render()})
  for(let i=0;i<4;i++)on('engine'+i,()=>chooseEngine(i))
  on('subject','change',()=>selectSubject(Number($('subject').value)))
  on('play',play)
  on('previous',()=>seek(5*(Math.ceil(frame.sample/5)-1)))
  on('next',()=>seek(5*(Math.floor(frame.sample/5)+1)))
  on('time','input',()=>seek(Number($('time').value)))
  on('method',()=>{pause();$('notes').showModal();$('notes').scrollTop=0})
  on('back',()=>clear($('notes')))
  on('selectCam',gallery);on('photoButton',gallery)
  on('return',()=>clear($('matrix')))
  on('resumeAuto',()=>{clear($('matrix'));selectPolicy(2)})
  for(let j=0;j<m.rigs.length;j++){
    on('eye'+j,()=>{
      fixed=j;tick=frame.k*5
      clear($('matrix'));presentation();render()
    })
  }
  for(let i=0;i<choices.length;i++)on('policy'+i,()=>selectPolicy(i))
  for(const skin of skins)on(skin,()=>{
    if(skin==='points'){
      tick=Math.round(tick/5)*5
      method='record'
    }
    state={...state,skin,survey:skin==='color'?state.survey:false}
    presentation();render()
  })
  on('heat',toggleHeat)
  on('dots',()=>{
    pause()
    if(inspecting){closeup=!closeup;presentation();render();return}
    showPoints=!showPoints
    if(showPoints)tick=frame.k*5
    presentation();render()
  })
  on('compare',toggleMatch)
  on('wipe','input',wipePhoto)
  on('zin',()=>stage.zoom(1.23));on('zout',()=>stage.zoom(1/1.23))
  on('top',()=>setFocus('top'));on('actor',()=>setFocus('actor'))
  on('reset',()=>{heading=0;haltTurn();state={...state,focus:cabin?'ride':'both',heat:false};presentation();render(true)})
  app.addEventListener('keydown',ev=>{
    ev.stopPropagation()
    if(ev.target.closest('select,button,input'))return
    if(ev.code==='Space'){ev.preventDefault();play()}
    if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();seek(frame.sample+(ev.key==='ArrowLeft'?-5:5))}
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal:controller.signal})
  document.body.append(root)
  app.showModal()
  try{
    stage=driveWorld($('world'),m,dark,{move,motion:bindMotion(dom,w),fail:()=>{
      override=L.empty
      if(!dead){state={...state,skin:'model'};presentation();render()}
    }})
    if(!stage.three){cabin=false;state={...state,skin:'model',match:false,ride:false,focus:heat?'top':'both'}}
    presentation();textPlay();render(true)
    if(stage.three){
      studio=artStudy(dom,w,stage,m,at=>{
        presentation();seek(at,true);$('openArt').focus({preventScroll:true})
      },controller.signal,films)
      if(art)studio.open(tick,art,before,cut,artEye)
    }
    ro=new ResizeObserver(resize)
    ro.observe(panel);ro.observe($('feed'));ro.observe($('matrix'))
  }catch(error){dispose();throw error}
  if(flow)Promise.resolve().then(flow).then(more=>{
    if(dead)return
    films.attach(more)
    studio?.refresh()
    app.dataset.flow='ready'
    needed=''
    if(!playing)render()
  }).catch(()=>{
    if(!dead){app.dataset.flow='keyframes';override=w('0.5초 간격의 영상만 불러왔습니다.','Only 0.5 s samples are available.','0.5秒間隔の画像のみ読み込みました。');explain()}
  })
  if(vision)Promise.resolve().then(vision).then(results=>{
    if(dead)return
    analysis=detectionStudy(m,results,w)
    if(results.side?.length===2)trace=replayTracks(m,results)
    app.dataset.vision='ready'
    if(engine===variant&&!heat&&!cabin&&!studio?.opened)inspect(true)
    else{presentation();if(cabin)render()}
  }).catch(()=>{
    if(!dead)app.dataset.vision='unavailable'
  })
  return dispose
}
