import {lobbyView} from './atrium.mjs'
import {lobbyStudy,setupLobby,updateLobby} from './atrium-study.mjs'
import {director} from './director.mjs'
import {visibleLabels} from './sight-labels.mjs'
import {watchStrip,placeMemory} from './watch-strip.mjs'
import {onStage} from './watch.mjs'
import {stationView} from './transit.mjs'
import {clockStudy} from './clock-study.mjs'
import {walkTarget,speedPanel} from './junction.mjs'
import {sionStudy,sionTitle} from './sion-study.mjs'
import {flightStudy} from './flight-study.mjs'
import {crowdStudy} from './crowd-study.mjs'
import {crossingStudy} from './crosswalk-study.mjs'
import {streetStudy} from './street-study.mjs'
import {depthStudy} from './depth-study.mjs'
import {motorStudy} from './motor-study.mjs'
import {lensStudy} from './lens-study.mjs'
import {sweep} from './sweep.mjs'
import {compareB} from './comparison.mjs'
import {roadStudy,roadTitle} from '../street/road-study.mjs'
import {driftStudy} from './drift-study.mjs'
import {warehouseStudy,warehouseTitle} from './warehouse-study.mjs'
import {sensorStudy} from './multispectral.mjs'
import {lensNames} from './lens-notes.mjs'
import {plazaStudy} from './plaza-study.mjs'
import {plazaTitle} from './plaza-labels.mjs'
import {stackStudy} from './stack-study.mjs'
import {storeys,storeyName} from './storeys.mjs'
import {cities,levels,city,floor,nameOf} from './atlas.mjs'
import {estimate,qualifier} from './joints.mjs'
import {Stage} from './stage.mjs'
import {targetAngles,validPosition} from './placement.mjs'
import {clamp} from './sight.mjs'
import {replay,coverage,changed,tickAt} from './analysis.mjs'
import {readMap,captureFrame} from './open-city.mjs'
import {translate,languageFor} from './copy.mjs'
import {story,examples} from './stories.mjs'
import {$,getData,Films} from './film.mjs'
import {desc,button,label,press,format,bands,times,place,readout} from './display.mjs'
import {sources,dialog,explain,calibration,detectors,filePicker} from './details.mjs'

const params=new URLSearchParams(location.search)
let lang=languageFor(params.get('lang')||navigator.language)
let t=translate(lang)
const auto=['1','film'].includes(params.get('handoff'))
const state={auto,filmOnly:params.get('handoff')==='film',dual:auto||params.get('eyes')!=='1',selected:'',reference:!auto&&params.get('only')!=='1',route:true,heat:true,cloud:false,
  dark:params.get('theme')?params.get('theme')==='dark':matchMedia('(prefers-color-scheme: dark)').matches}
let level=levels.includes(+params.get('level'))?+params.get('level'):2
let whole=params.get('area')==='floor'
let campus,scene,model,world,counts,trace,text,custom,controller,loading=false
let frame=0,play=false,elapsed=0,stamp=0,speed=1,tour=-1,part=-1,feed=-1
let priorB=null,traffic=null
let conf={0:{},1:{}},eye=1,updated=true,paths=true,timeline=true,restorePlan,baseline
const stage=new Stage($('scene'),$('viewport'),schedule,choose)
const films=new Films(schedule,choose,expand)
const settings=['pan','tilt','zoom','alt']
const on=(id,fn)=>$(id).addEventListener('click',fn)
const scaled=k=>k==='zoom'?1:0
const setText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const loaded=()=>!!model&&!loading
const linkMode=new URL($('home').href)
const showTracks=visibleLabels($('trackTags'),id=>{pause();choose(id,false)})
const watch=watchStrip(state,choose,seek)
const cuts=director(state,seek,()=>{dirty();updateURL()})
function updateURL(){
  if(!scene)return
  const url=new URL(location.href)
  for(const k of ['at','focus','pan','zoom','tilt','speed','delay','preset'])url.searchParams.delete(k)
  if(!changed(conf[0])&&!conf[1].position&&!conf[1].follow&&!conf[1].alt&&(scene.id!=='custom'||scene.city)){
    if(state.selected&&state.selected!==scene.selected)url.searchParams.set('focus',state.selected)
    const ptz=changed(conf[1])
    if(ptz||state.auto||Math.abs(elapsed-scene.start)>1e-6)url.searchParams.set('at',+elapsed.toFixed(6))
    if(ptz){
      for(const k of ['pan','tilt','zoom'])if(conf[1][k]!=null)url.searchParams.set(k,conf[1][k])
      if(conf[1].servo){
        url.searchParams.set('speed',conf[1].servo.rate)
        url.searchParams.set('delay',conf[1].servo.delay)
      }
    }
  }
  url.searchParams.set('lang',lang)
  url.searchParams.set('theme',state.dark?'dark':'light')
  if(scene&&scene.id!=='custom')url.searchParams.set('site',scene.id)
  else url.searchParams.delete('site')
  for(const name of ['map','level','area'])url.searchParams.delete(name)
  if(scene?.city)url.searchParams.set('map',scene.city)
  for(const k of ['mount','wait'])url.searchParams.delete(k)
  if(scene?.lobby?.station)url.searchParams.set('mount',scene.lobby.station)
  if(scene?.lobby?.delay)url.searchParams.set('wait',scene.lobby.delay)
  if(scene?.platform)url.searchParams.set('view','platform')
  else url.searchParams.delete('view')
  if(scene?.level){
    url.searchParams.set('level',scene.level)
    if(scene.whole)url.searchParams.set('area','floor')
  }
  if(state.auto)url.searchParams.set('handoff',state.filmOnly?'film':'1')
  else url.searchParams.delete('handoff')
  if(state.reference)url.searchParams.delete('only')
  else url.searchParams.set('only','1')
  if(!state.dual)url.searchParams.set('eyes','1')
  else url.searchParams.delete('eyes')
  try{history.replaceState(null,'',url)}catch{/* File URLs may restrict changes to the query. */}
  const urlHome=new URL(linkMode)
  urlHome.searchParams.set('lang',lang);urlHome.searchParams.set('theme',state.dark?'dark':'light')
  $('home').href=$('return').href=urlHome
}
let pendingURL
function markURL(){
  clearTimeout(pendingURL)
  pendingURL=setTimeout(()=>{if(loaded()&&!$('info').open)updateURL()},165)
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(draw)
}
function dirty(retrace=false){
  updated=true
  if(retrace)paths=true
  schedule()
}
function draw(now){
  frame=0
  if(!loaded())return
  if(play){
    const dt=stamp?Math.min(.28,(now-stamp)/1000):0
    stamp=now
    elapsed=Math.min(scene.duration,elapsed+dt*speed)
    if(tour>=0&&elapsed>=scene.moments[tour]){
      elapsed=scene.moments[tour]
      pause()
      cue()
    }else if(elapsed>=scene.duration)pause()
    updated=true
  }
  const moved=stage.update()
  if(paths){
    trace=model.trace(state.selected,conf)
    times(state.selected,trace,state.dual,t)
    const modified=changed(conf[0])||state.dual&&changed(conf[1])
    if(modified){
      const i=state.dual?2:0
      baseline=model.trace(state.selected,{noTest:conf.noTest})
      const seconds=n=>n.toFixed(1)+t('seconds')
      if(state.selected)$('denom').prepend(t('baseline',seconds(baseline.tally[i]),seconds(trace.tally[i]))+'. ')
    }
    timeline=true;paths=false
  }
  if(timeline){
    bands(trace,state.dual,state.dark,scene.moments)
    timeline=false
  }
  if(updated){
    world=model.at(elapsed,conf)
    counts=coverage(model.grid,world.cameras)
    const p=world.byId.get(state.selected)
    if(state.probe)state.probe.mask=counts.labels[state.probe.slot]
    state.separate=!!(scene.crossing&&p?.id==='R01'&&!scene.marks[Math.round(world.t*10)]?.R01)
    const available=state.reference||onStage(p,state.dual)
    watch(world,trace,t)
    if(scene.lobby)updateLobby(scene,world,state,conf,t)
    const hasCamera=scene.rangeFrames||scene.crossing?!changed(conf[0]):scene.id!=='tokyo'&&state.dual&&!changed(conf[1])&&(!scene.depot||scene.platform)
    state.pose=available&&p&&hasCamera?estimate(model.targets.get(state.selected),world.t):undefined
    const inspectable=p&&state.pose&&!stage.flat&&(!(scene.crossing||scene.rangeFrames)||state.pose.count>0||state.inspect)
    if(!inspectable)uninspect()
    $('poseZoom').hidden=!inspectable
    $('depthPeek').hidden=!scene.rangeFrames||changed(conf[0])
    $('walkPeek').hidden=!scene.walkCrop||changed(conf[0])
    if(scene.walkCrop){
      press('walkPeek',state.walk)
      setText('walkPeek',state.walk?t(['교차로','Junction','交差点']):t(['보도 확대','Sidewalk','歩道を拡大']))
    }
    $('crowdOpen').hidden=scene.id!=='tokyo'||changed(conf[0])
    $('crossingOpen').hidden=!scene.crossing||changed(conf[0])
    if(scene.crossing)setText('crossingOpen',t(['가림·추적','Track','遮蔽・追跡']))
    $('pixelRun').hidden=scene.id!=='chicago'||changed(conf[0])
    $('poseNote').hidden=!state.pose
    if(scene.depot){
      const recording=state.dual&&!changed(conf[1])
      press('roadSide',!!(recording&&!scene.platform))
      press('platform',!!(recording&&scene.platform))
      setText('aligned',!recording||changed(conf[0])?t('changes'):t(['연출 영상 · 같은 순간의 세 시점','Staged footage · Three views of the same moment','演習映像 · 同じ瞬間を3つの視点で']))
    }
    if(state.pose)setText('poseNote',(scene.crossing?t(['차량 카메라 A에서 추정','Estimated from A','車載カメラAから推定']):scene.depot?t(['승강장 영상으로 추정','Estimated from platform footage','乗り場の映像から推定']):t(scene.rangeFrames?'poseFromRobot':'poseSource'))+' · '+qualifier(state.pose.count,t)+'. '+t('poseLimit'))
    $('lock').disabled=!!stage.flat||!p||!available
    $('time').value=elapsed
    $('time').setAttribute('aria-valuetext',format(elapsed)+' / '+format(scene.duration))
    $('playhead').style.setProperty('--track',String(elapsed/scene.duration))
    setText('elapsed',format(elapsed))
    traffic?.(world.t,state.selected)
    readout(scene,world,counts,state,t)
    describe()
    if(!$('tuneBox').hidden)lens()
    updated=false
  }
  cuts.update(scene,world,trace,conf,t,films.failed,feed!==-1)
  const view=stage.draw(world,state,counts,trace,films.panels(conf,state))
  place(view,world.byId.get(state.selected),state,t)
  placeMemory(view.last,state,t)
  showTracks(view,world,state,t,scene)
  films.paint(world,state,view,t,!!stage.flat)
  press('lock',stage.follow)
  $('load').hidden=true
  $('desk').dataset.ready=scene.id
  if(play||moved)schedule()
}
function pause(){
  play=false;stamp=0
  if(loaded())markURL()
  button($('play'),'play');label($('play'),t('play'))
}
function begin(){
  cancelMove()
  if(!loaded())return
  if(elapsed>=scene.duration-.0001)elapsed=0
  play=true;stamp=0
  button($('play'),'pause');label($('play'),t('pause'))
  schedule()
}
function toggle(){
  if(!loaded())return
  if(tour>=0&&!$('cue').hidden){nextCue();return}
  if(play)pause();else begin()
}
function seek(value,stop=true){
  if(!loaded())return
  if(stop){pause();endCue();cancelMove()}
  elapsed=clamp(value,0,scene.duration)
  markURL();dirty()
}
function defaultTrack(){
  if(conf.noTest&&scene.id==='tokyo')return 'B01'
  if(conf.noTest&&scene.id==='songdo')return 'P01'
  return scene.selected
}
function choose(id,nearest=true){
  if(!loaded()||!model.targets.has(id))return
  if(id!==state.selected){uninspect();if(priorB?.rig.follow)priorB.rig.follow=id}
  const wanted=model.targets.get(id)
  if(conf.noTest&&wanted.origin==='simulation')return
  if(state.walk&&!walkTarget(id))streetMode(false)
  state.selected=id;$('target').value=id
  for(const rig of [priorB?.rig,conf[1]]){
    if(rig?.servo)rig.servo={...rig.servo,id}
  }
  for(const lens of [conf[0],conf[1]])if(lens.follow)lens.follow=id
  if(nearest&&!model.at(elapsed,conf).byId.has(id)&&wanted.samples.length){
    const closest=wanted.samples.reduce((a,b)=>Math.abs(elapsed-a[0])<=Math.abs(elapsed-b[0])?a:b)
    seek(closest[0])
  }
  if(nearest)endCue()
  markURL();part=-1;dirty(true)
}
function listTargets(){
  const select=$('target')
  select.replaceChildren()
  const at=model.at(elapsed,conf)
  const list=scene.tracks.filter(v=>!(conf.noTest&&v.origin==='simulation'))
  const priority=v=>v.id===defaultTrack()?-5:scene.walkCrop&&v.kind==='person'?-4:v.kind==='robot'?-3:v.kind==='bus'?-2:at.byId.has(v.id)?-1:0
  list.sort((a,b)=>priority(a)-priority(b)||a.id.localeCompare(b.id,'en',{numeric:true}))
  for(const v of list){
    const sim=v.origin==='simulation'
    const name=t(v.kind)+' '+v.id+(sim?' · '+t('sim'):'')
    select.add(new Option(name,v.id))
  }
  if(!list.length)select.add(new Option(t('noTrack'),''))
  select.disabled=!list.length
  select.value=state.selected
  for(const id of ['heat','cloud','reference','route','synthetic']){
    $(id).checked=id==='synthetic'?!conf.noTest:state[id]
    $(id).parentElement.hidden=(id==='cloud'&&!scene.cloud)||(id==='synthetic'&&scene.id!=='tokyo'&&!scene.walkCrop)
  }
}
function setPart(j){
  if(!loaded())return
  if(scene.depot&&scene.platform)stationSource(false)
  seek(scene.moments[j])
  if(state.selected!==defaultTrack())choose(defaultTrack(),false)
}
function describe(){
  const seconds=scene.moments
  let active=0
  for(const [i,el] of [...$('events').children].entries()){
    const now=Math.abs(seconds[i]-elapsed)<=.17
    el.classList.toggle('active',now)
    if(seconds[i]<=elapsed+.045)active=i
  }
  const override=scene.lobby&&(scene.lobby.delay||scene.lobby.station)||state.selected!==defaultTrack()||!!conf.noTest||changed(conf[0])||changed(conf[1])
  const section=conf[1].servo&&state.dual?-3:override?-2:active
  if(section===part)return
  part=section
  const item=text.parts[active],next=(active+1)%seconds.length
  if(override){
    const tr=model.targets.get(state.selected)
    const moving=changed(conf[0])||changed(conf[1])
    setText('noteTitle',moving?t('adjusted'):t('target'))
    const format=tr?.origin==='simulation'?'sim':tr?.origin==='dataset'?'data':tr?.origin==='survey'?'video':tr?.origin
    setText('note',tr?t(tr.kind)+' '+tr.id+' · '+t(format):t('noTrack'))
    setText('explain',moving?t('changes'):t('trackHint'))
    const motion=state.dual&&conf[1].servo
    if(motion){
      setText('note',t('motorTitle',motion.id))
      setText('explain',t('motorInfo',motion.rate,Math.round(motion.delay*1000)))
    }
    if(scene.lobby&&!moving&&state.selected==='P06'){
      const delay=scene.lobby.delay
      setText('note',delay?t(['로봇이 {0}초 늦게 출발했습니다','The robot started {0} s later','ロボットが{0}秒遅れて出発しました'],delay):$('lobbyAngle').selectedOptions[0].textContent)
      setText('explain',t(['실제 영상과 사람의 경로는 그대로입니다. 로봇과의 거리는 바닥에서 두 중심 사이를 잰 값입니다.',
        'The recorded paths and video are unchanged. Distances are between floor positions, measured centre to centre.',
        '映像と歩行者の経路は変わりません。距離は床面上の中心間距離です。']))
      button($('drill'),'reset',t('alternate'))
      $('drill').onclick=()=>{restore();setPart(0)}
      return
    }
    if(scene.depot&&!moving&&state.dual&&state.selected==='P01'){
      setText('noteTitle',scene.platform?t(['승강장 안','Platform','乗り場']):t(['길 건너','Across road','道路向かい']))
      setText('note',scene.platform?t(['지붕 아래에서 P01의 움직임이 보입니다','The platform camera can see P01','乗り場のカメラでP01の動きが見えます']):t(['몸통이 가려지는 시점을 찾으세요','Check when the torso disappears','胴体が隠れる時点を探しましょう']))
      setText('explain',scene.platform?t(['자세를 확대하거나 길 건너로 돌아가 같은 시각의 영상을 비교하세요.','Inspect the pose or switch across the road to compare this instant.','姿勢を拡大するか、道路の向かいに切り替えて同じ時刻を比べてください。']):
        t(['점선은 승강장 쪽에서 계산한 위치입니다. 다리 일부만 보여도 몸통은 가려질 수 있습니다.','The dotted box projects the platform estimate. A glimpse of the legs does not guarantee a clear view of the torso.','点線は乗り場からの推定位置です。脚だけが見えても胴体は隠れることがあります。']))
      button($('drill'),'forward',scene.platform?$('roadSide').textContent:$('platform').textContent)
      $('drill').onclick=()=>stationSource(!scene.platform,true)
      return
    }
    button($('drill'),'reset',t('alternate'))
    $('drill').onclick=()=>{restore();setPart(0)}
  }else{
    setText('noteTitle',t('now')+' · '+item.name)
    setText('note',item.label);setText('explain',item.note)
    button($('drill'),'forward',text.parts[next].name+' · '+seconds[next].toFixed(1)+t('seconds'))
    $('drill').onclick=()=>setPart(next)
  }
}
function controls(){
  $('restoreB').hidden=!priorB
  press('single',!state.dual);press('double',state.dual&&!state.auto);press('relay',state.auto)
  $('relay').disabled=!state.selected
  $('desk').classList.toggle('directing',!!state.auto)
  press('perspective',!stage.map);press('plan',stage.map)
  press('chooseA',eye===0);press('chooseB',eye===1)
  $('chooseB').disabled=!state.dual
  $('keyB').hidden=$('seeB').hidden=!state.dual
  $('key').hidden=!state.heat||!!state.probe
  $('tryB').hidden=state.dual
  $('slice').hidden=!stage.section
  if(stage.section){
    setText('slice',t(stage.cut?'elevation':'slice'))
    label($('slice'),t(stage.cut?'elevation':'slice')+' · '+t('sliceNote'))
  }
  $('perspective').disabled=!!stage.flat
  if(stage.flat)label($('perspective'),t('noWebgl'))
}
function configure(){
  if(!scene)return
  text=story(scene.id,t)
  cuts.describe(t)
  setText('crowdOpen',t(['군중 속 3D 동작','Crowd poses','群衆の3D姿勢']))
  label($('crowdOpen'),t(['군중 속 사람을 골라 동작 보기','Inspect selected people in the crowd','人混みの中で動きを確認']))
  traffic=speedPanel($('traffic'),scene,t,id=>{
    pause();endCue();cancelMove()
    choose(id,false)
    $('desk').scrollIntoView({block:'nearest',behavior:'instant'})
  })
  if(scene.walkCrop){
    const open=document.createElement('a')
    open.id='driftOpen'
    open.href='?site=songdo&lang='+lang+'#drift'
    open.textContent=t(['드론 흔들림 보정','Drone stabilisation','ドローンの揺れ補正'])+' →'
    open.setAttribute('aria-haspopup','dialog')
    open.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      overlay(()=>inspectDrift())
    }
    $('traffic').firstElementChild.append(open)
  }
  $(scene.rangeFrames?'feedA':'feedB').append($('poseZoom'))
  if(scene.id==='custom'&&stage.section)text.guide=t('sliceNote')
  if(scene.level){
    text.title=storeyName(scene.level,t)+' · '+text.title
    text.guide=t(['탈린공대 실제 도면에서 사람과 로봇의 이동을 실험합니다. 문을 통과할 때 두 카메라의 시야를 비교하세요.',
      'Compare both cameras as simulated people and a robot move on a real TalTech floor plan.',
      'タリン工科大学の実際の図面で、人とロボットが通るときの2台の視野を比較します。'])
  }
  if(scene.city){
    text.title=nameOf(scene.city,t)+' · '+t(['어디가 가려질까요?','Where are the gaps?','どこが死角になる？'])
    text.guide=t(['모의 드론·회전형 카메라를 비교하세요. 단면으로 보더라도 가림은 원래 높이로 계산합니다.',
      'Test two virtual cameras. The cutaway uses full heights for all sight lines.',
      '2台の仮想カメラを比較します。断面表示でも元の高さで遮蔽を計算します。'])
  }
  const cityLink=$('backCity')
  const paired=document.querySelector('meta[name="open-city"]')
  const alias=scene.city||({tokyo:'shibuya',frick:'frick',chicago:'chicago',songdo:'songdo',depot:'depot',tallinn:'tallinn'})[scene.id]
  cityLink.hidden=!(alias&&((location.protocol==='file:'&&paired?.content==='OpenCity.html')||paired?.content==='https://city.atrn.ai/'))
  if(!cityLink.hidden){
    const link=()=>{
      const full=changed(conf[0])||conf[1].position||conf[1].follow||conf[1].alt
      const url=new URL(paired.content,location.href)
      const keys=new URLSearchParams({lang})
      if(!full)for(const [key,val]of Object.entries({study:alias,at:+elapsed.toFixed(6),pan:conf[1].pan||0,zoom:conf[1].zoom??1,
        tilt:conf[1].tilt||0,focus:state.selected,eyes:state.dual?2:1,
        ...(conf[1].servo?{speed:conf[1].servo.rate,delay:conf[1].servo.delay}:{})}))keys.set(key,val)
      if(scene.platform&&!full)keys.set('view','platform')
      if(!full&&!state.reference)keys.set('only','1')
      url.search=keys;url.hash='#lab/7/'+((scene.depot||scene.crossing)?0:12)+'/'+alias+'/sight'
      cityLink.href=url.href
      cityLink.textContent=full?t(['기본 배치 ↗','Default view ↗','初期配置 ↗']):'Open City ↗'
    }
    cityLink.onfocus=cityLink.onpointerdown=cityLink.onclick=link
    link()
  }
  $('buildingDesk').hidden=!scene.level
  $('scope').hidden=!scene.level
  if(scene.level){
    const levelData=storeys[scene.level-1]
    setText('storeyRef','TalTech · '+levelData.code+' · '+levelData.elevation+' m')
    setText('storeyScope',t(['실제 도면 · 카메라 2대와 경로 4개는 모의','BIM · Two simulated cameras and four routes','実際の図面 · カメラ2台と4経路は模擬']))
    setText('buildingOpen',t(['4개 층 시야 비교 ↗','Compare 4 floors ↗','4フロアの比較 ↗']))
    setText('scope',t(scene.whole?'corridor':'floorAll'))
    label($('scope'),t(scene.whole?'showRoute':'showFloor'))
  }
  document.title=text.tab+' · '+t('product')+' · Aetherion Edge Vision'
  setText('headline',text.title)
  setText('guide',(stage.flat?t('fallback')+' ':'')+text.guide)
  const nav=$('scenarios')
  nav.replaceChildren()
  for(const id of [...examples,...(custom?['custom']:[])]){
    const el=document.createElement('button')
    el.dataset.site=id
    button(el,id,id==='custom'&&custom?.city?nameOf(custom.city,t):story(id,t).tab)
    if(id===scene.id)el.setAttribute('aria-current','page')
    el.onclick=()=>open(id)
    nav.append(el)
    if(id==='depot'){
      const study=document.createElement('button')
      study.id='sionOpen'
      study.setAttribute('aria-haspopup','dialog')
      button(study,'map',t(['시옹 옥상','Sion rooftop','シオンの屋上']))
      study.onclick=()=>overlay(()=>sionStudy(t,state.dark,Number(params.get('preset')??7)))
      nav.append(study)
    }
    if(id==='corner'){
      const square=document.createElement('button')
      square.id='plazaOpen'
      square.setAttribute('aria-haspopup','dialog')
      button(square,'frick',t(['드론과 지게차','Drone & forklift','ドローンとフォークリフト']))
      square.onclick=()=>overlay(()=>inspectPlaza())
      nav.append(square)
      const bay=document.createElement('button')
      bay.id='warehouseOpen'
      bay.setAttribute('aria-haspopup','dialog')
      button(bay,'frick',t(['물류창고 시야','Warehouse visibility','倉庫内の死角']))
      bay.onclick=()=>overlay(()=>inspectWarehouse())
      nav.append(bay)
      const drive=document.createElement('button')
      drive.id='roadOpen'
      drive.setAttribute('aria-haspopup','dialog')
      button(drive,'frick',t(roadTitle))
      drive.onclick=()=>overlay(()=>inspectRoad())
      nav.append(drive)
      const optics=document.createElement('button')
      optics.id='lensOpen'
      optics.setAttribute('aria-haspopup','dialog')
      button(optics,'frick',t(['광각·줌·열화상','Three drone lenses','広角・ズーム・熱画像']))
      optics.onclick=()=>overlay(()=>inspectLenses())
      nav.append(optics)
      const launch=document.createElement('button')
      launch.id='flightOpen'
      launch.setAttribute('aria-haspopup','dialog')
      button(launch,'frick',t(['실내 드론','Indoor drones','屋内ドローン']))
      launch.onclick=()=>overlay(()=>flightStudy(t,state.dark))
      nav.append(launch)
    }
  }
  const here=nav.querySelector('[aria-current]')
  if(here){
    const box=here.getBoundingClientRect(),area=nav.getBoundingClientRect()
    if(box.left<area.left||box.right>area.right)nav.scrollLeft+=box.left-area.left-(area.width-box.width)/2
  }
  $('time').max=scene.duration
  setText('duration',' / '+format(scene.duration))
  $('events').replaceChildren()
  text.parts.forEach((item,i)=>{
    const el=document.createElement('button')
    const b=document.createElement('b')
    b.textContent=scene.moments[i].toFixed(1)+t('seconds')
    el.append(b,document.createTextNode(item.name))
    el.title=item.label;el.onclick=()=>setPart(i)
    $('events').append(el)
  })
  $('checkModel').hidden=scene.id!=='corner'
  const rigid=!!(scene.cameras[1].path||scene.cameras[1].owner)
  $('drivePanel').hidden=$('motor').hidden=rigid
  setupLobby(scene,t)
  $('depotDesk').hidden=!scene.depot
  if(scene.depot){
    setText('roadSide',t(['길 건너','Across road','道路向かい']))
    setText('platform',t(['승강장 안','Platform','乗り場']))
    setText('clockStudy',t(['시차 비교','Sync clips','時刻を比較'])+'  ↗')
  }
  const src=sources(scene,t)
  setText('credit',src.short)
  $('attribution').replaceChildren(src.links)
  listTargets();controls();updateURL()
  lens();part=-1
  pause();endCue();dirty(true)
}
function language(){
  cancelMove()
  t=translate(lang)
  document.documentElement.lang=lang
  $('language').value=lang
  desc(t)
  inspectLabel()
  setTheme()
  configure()
}
function setTheme(){
  document.documentElement.dataset.theme=document.body.dataset.theme=state.dark?'dark':'light'
  button($('theme'),state.dark?'sun':'moon')
  label($('theme'),t('theme'))
}
async function open(id){
  cancelMove()
  const previous=scene
  if(previous)clearRoute()
  controller?.abort()
  controller=new AbortController()
  const signal=controller.signal
  uninspect()
  loading=true
  pause();endCue();popover();if(feed!==-1)expand(-1)
  delete $('desk').dataset.ready
  $('load').hidden=false
  $('load').innerHTML='<i></i><span></span>'
  $('load').lastChild.textContent=t('loading')
  try{
    let trial
    if(id==='custom')trial=custom
    else if(id==='campus'){
      const site=level===2?await getData('campus',signal):(await getData('floors',signal))[level]
      if(signal.aborted)return
      campus=site
      trial=floor(site,level,whole)
    }else trial=await getData(id,signal)
    if(signal.aborted)return
    if(!trial||trial.id!==id)throw Error('Invalid scene')
    if(trial.depot&&previous==null&&params.get('view')==='platform')trial=stationView(trial,true)
    if(trial.lobby){
      const position=previous?0:Number(params.get('mount'))
      trial=lobbyView(trial,[1,2].includes(position)?position:0,previous?0:Number(params.get('wait')))
    }
    const nextModel=replay(trial)
    elapsed=trial.start
    state.probe=null;stage.surveyPoint(null)
    state.walk=false;state.cloud=false;state.selected=trial.selected
    if(!trial.movie&&!trial.clip)state.filmOnly=false
    if(!trial.selected)state.auto=false
    conf={0:{},1:{},noTest:false}
    priorB=null
    eye=state.dual?1:0
    stage.sceneFor(nextModel,state.dark)
    scene=trial;model=nextModel
    if(trial.platform){
      state.selected='P01'
      stage.station()
    }
    films.set(scene)
    loading=false
    if(id==='custom'||trial.whole)stage.mode(true)
    configure()
    if(id==='custom')document.querySelector('main').scrollIntoView({block:'start',behavior:'instant'})
  }catch(e){
    if(signal.aborted)return
    console.error(e)
    $('load').replaceChildren(document.createTextNode(t('error')))
    const retry=document.createElement('button')
    retry.textContent=t('retry');retry.onclick=()=>open(id)
    $('load').append(retry)
    if(previous)loading=false
  }
}
function inspectLabel(){
  $('poseZoom').querySelector('span').textContent=t(state.inspect?'inspectOff':'inspect')
  label($('poseZoom'),t(state.inspect?'inspectOff':'inspect'))
  press('poseZoom',state.inspect)
}
function uninspect(){
  if(!state.inspect)return
  state.inspect=false
  stage.reset();inspectLabel()
}
on('poseZoom',()=>{
  if(!loaded())return
  endCue();popover()
  if(state.inspect)uninspect()
  else{
    state.inspect=true
    stage.inspect(world.byId.get(state.selected),world.cameras[scene.rangeFrames||scene.crossing?0:1])
  }
  inspectLabel();controls();dirty()
})
function endCue(){
  tour=-1
  $('cue').hidden=true
  $('walk').querySelector('span').textContent=t('walk')
  press('walk',false)
}
function cue(){
  if(tour<0||!text)return
  $('cue').hidden=false
  $('cue').querySelector('strong').textContent=(tour+1)+' / '+text.parts.length+'　'+text.parts[tour].label
  label($('cueNext'),tour===text.parts.length-1?t('stopWalk'):t('next'))
  button($('cueNext'),tour===text.parts.length-1?'reset':'forward')
}
function nextCue(){
  $('cue').hidden=true
  if(++tour>=scene.moments.length){endCue();return}
  begin()
}
function restore(){
  uninspect()
  cancelMove()
  if(!loaded())return
  conf={0:{},1:{},noTest:false};eye=1;priorB=null
  if(scene.lobby)alterLobby(0,0)
  if(scene.depot&&scene.platform)stationSource(false)
  state.auto=false;state.filmOnly=false
  state.reference=state.dual=state.heat=state.route=true
  state.probe=null;stage.surveyPoint(null)
  state.cloud=false;state.selected=scene.selected
  if(stage.section)stage.cut=!scene.depot
  state.walk=false;popover();stage.mode(false);stage.reset()
  listTargets();controls();lens()
  part=-1;dirty(true);updateURL()
}
function walk(){
  cancelMove()
  if(!loaded())return
  if(tour>=0){pause();endCue();return}
  restore()
  press('walk',true)
  $('walk').querySelector('span').textContent=t('stopWalk')
  $('cue').hidden=true
  elapsed=0;tour=0;begin()
}
function switchPair(dual,auto=false){
  if(!dual)uninspect()
  cancelMove()
  if(!loaded())return
  endCue();state.dual=dual
  if(auto&&!state.auto){
    state.priorReference=state.reference
    state.reference=false
    state.filmOnly=false
    stage.follow=false
  }else if(!auto&&state.auto)state.reference=state.priorReference??true
  state.auto=auto
  $('reference').checked=state.reference
  if(!dual)eye=0
  if(!dual&&feed===1)expand(-1)
  controls();lens();timeline=true;dirty(true);updateURL()
}
function popover(name){
  if(name)cancelMove()
  for(const [id,box] of [['layers','layerbox'],['tune','tuneBox']]){
    const on=name===id&&$(box).hidden
    $(box).hidden=!on;$(id).setAttribute('aria-expanded',String(on))
    $(id).setAttribute('aria-controls',box);press(id,on)
    if(on){
      pause();endCue()
      if(name==='tune')lens()
    }
  }
}
function lens(){
  if(!model)return
  const rig=conf[eye]
  $('position').hidden=!!scene.cameras[eye].owner
  const c=model.at(elapsed,conf).cameras[eye]
  for(const key of settings){
    const input=$(key)
    const val=rig[key]??scaled(key)
    input.value=val
    input.nextElementSibling.textContent=(key==='zoom'?Number(val.toFixed(2))+'×':(val>0?'+':'')+val+(key==='alt'?'m':'°'))
  }
  $('follow').disabled=!state.selected||c?.owner===state.selected
  press('follow',!!rig.follow)
  for(const key of ['drivePanel','motor'])press(key,!!conf[1].servo)
  $('neutral').disabled=!changed(rig)
  if(c){
    const from=c.type==='robot'?'cameraRobot':c.type
    setText('lensName',t(from)+' · '+c.h.toFixed(1)+'m · '+t(['수평 화각','HFOV','水平画角'])+' '+c.fov.toFixed(1)+'°')
  }
}
function tune(){
  if(!$('backCity').hidden)$('backCity').onfocus()
  markURL();lens();part=-1;dirty(true)
}
function expand(index){
  cancelMove()
  const next=feed===index?-1:index
  if(!loaded()&&next!==-1)return
  popover()
  feed=next
  document.body.classList.toggle('expanded',next!==-1)
  $('board').classList.toggle('only-feed',next===0||next===1)
  for(const [i,name] of ['a','b'].entries()){
    const max=next===i,el=$(name+'Max')
    $('feed'+name.toUpperCase()).classList.toggle('max',max)
    label(el,t(max?'exit':'feedMax'));button(el,max?'shrink':'expand')
  }
  label($('expand'),t(next===2?'exit':'expand'));button($('expand'),next===2?'shrink':'expand')
  for(const el of document.querySelectorAll('header,main > :not(#desk)'))el.inert=next!==-1
  stage.measure();timeline=true;dirty()
}
function overlay(fn){
  cancelMove()
  if(!loaded())return
  pause();endCue();popover()
  fn()
}
function save(){
  const sample=model.at(elapsed,conf)
  const value=captureFrame(model,sample,conf,coverage(model.grid,sample.cameras),state.dual,state.reference,sources(scene,t).plain)
  const file=new Blob([JSON.stringify(value,null,2)],{type:'application/json'})
  const href=URL.createObjectURL(file)
  const el=document.createElement('a')
  el.href=href;el.download='field-'+scene.id+'-'+Math.round(elapsed*1000)+'.json';el.click()
  window.setTimeout(()=>URL.revokeObjectURL(href),2000)
  setText('announce',t('snapshot'))
}
for(const key of settings)$(key).oninput=ev=>{
  if(!loaded())return
  const field=ev.currentTarget
  if(field.id==='pan'||field.id==='tilt')delete conf[eye].servo
  conf[eye][field.id]=+field.value;tune()
}
for(const id of ['route','heat','reference','cloud','synthetic'])$(id).onchange=ev=>{
  if(!loaded())return
  if(id==='synthetic'){
    conf.noTest=!ev.currentTarget.checked
    if(conf.noTest&&eye>=0)for(const rig of [conf[0],conf[1]])if(rig.follow==='R01')delete rig.follow
    state.selected=defaultTrack()
    listTargets()
    part=-1;dirty(true)
  }else{
    state[id]=ev.currentTarget.checked
    if(id==='reference'){
      if(state.reference)state.auto=false
      if(!state.reference)stage.follow=false
      endCue();updateURL()
    }
    dirty()
  }
  controls()
}
on('watch',()=>{
  if(!loaded())return
  $('reference').click()
})
on('relay',()=>switchPair(true,true))
on('single',()=>switchPair(false));on('double',()=>switchPair(true));on('tryB',()=>switchPair(true))
on('walk',walk);on('cueStop',()=>{pause();endCue()});on('cueNext',nextCue)
on('play',toggle)
on('theme',()=>{
  state.dark=!state.dark;setTheme();updateURL()
  if(loaded()){stage.sceneFor(model,state.dark);timeline=true;dirty()}
})
$('language').onchange=ev=>{lang=languageFor(ev.currentTarget.value);language()}
$('rate').onchange=ev=>{speed=+ev.currentTarget.value}
$('target').onchange=ev=>choose(ev.currentTarget.value)
$('time').oninput=ev=>seek(+ev.currentTarget.value)
$('time').onkeydown=ev=>{
  if(!loaded())return
  const d=scene.id==='chicago'?.1001:.1
  const i=({ArrowRight:1,ArrowLeft:-1,ArrowUp:1,ArrowDown:-1})[ev.key]
  if(i){ev.preventDefault();seek((tickAt(scene,elapsed)+i)*d)}
}
on('about',()=>overlay(()=>explain(scene,t)))
on('credit',()=>overlay(()=>explain(scene,t)))
on('limits',()=>overlay(()=>explain(scene,t)))
on('optics',()=>overlay(()=>calibration(t,{
  evaluate:value=>lensStudy(value,model,conf,elapsed),
  change:options=>{
    applyB(options)
    $('board').scrollIntoView({block:'nearest',behavior:'instant'})
    $('restoreB').focus({preventScroll:true})
  }
})))
function streetMode(enable){
  if(!loaded()||!scene.walkCrop)return
  state.walk=enable
  state.probe=null
  stage.surveyPoint(null);cancelMove();popover()
  if(enable){
    if(!walkTarget(state.selected))choose(defaultTrack(),false)
    stage.sidewalk()
  }else stage.reset()
  controls();dirty()
}
on('walkPeek',()=>streetMode(!state.walk))
function stationSource(platform,keepPerson=false){
  if(!loaded()||!scene.depot)return
  pause();endCue();uninspect();cancelMove();popover()
  if(feed!==-1)expand(-1)
  const planar=stage.map
  state.dual=true;eye=1;conf[1]={};priorB=null
  scene=stationView(scene,platform)
  model=replay(scene)
  films.scene=scene
  stage.sceneFor(model,state.dark)
  state.probe=null;stage.surveyPoint(null)
  if(planar)stage.mode(true)
  else if(platform)stage.station()
  choose(platform||keepPerson?'P01':'B01',false)
  controls();lens();updateURL();dirty(true)
}
function alterLobby(station,delay){
  if(!loaded()||!scene.lobby)return
  pause();endCue();cancelMove();popover()
  if(feed!==-1)expand(-1)
  scene=lobbyView(scene,station,delay)
  films.scene=scene
  model=replay(scene)
  stage.model=model
  if(stage.show)stage.show.model=model
  films.targets=model.targets
  state.dual=true;eye=1;priorB=null;conf[1]={}
  setupLobby(scene,t)
  const rigid=!station
  $('drivePanel').hidden=$('motor').hidden=rigid
  controls();lens();updateURL();part=-1;dirty(true)
}
$('lobbyAngle').onchange=()=>alterLobby(+$('lobbyAngle').value,scene.lobby.delay)
on('lobbyOpen',()=>overlay(()=>lobbyStudy(scene,elapsed,state.dark,t,(delay,time,id)=>{
  conf[0]={}
  state.reference=true;state.auto=false
  alterLobby(0,delay)
  $('reference').checked=true
  choose(id,false);seek(time)
  $('desk').scrollIntoView({block:'nearest',behavior:'instant'})
})))
on('platform',()=>stationSource(true))
on('roadSide',()=>stationSource(false,state.selected==='P01'))
on('clockStudy',()=>overlay(()=>clockStudy(scene,films,elapsed,t,k=>{
  if(changed(conf[0]))conf[0]={}
  stationSource(false)
  seek(k*.1)
  $('board').scrollIntoView({block:'nearest',behavior:'instant'})
})))
on('crowdOpen',()=>overlay(()=>crowdStudy(scene,state.selected,elapsed,state.dark,t,(id,at)=>{
  choose(id,false)
  seek(at)
})))
on('crossingOpen',()=>overlay(()=>{
  crossingStudy(scene,{lang,dark:state.dark,at:elapsed,id:state.selected,startStream:location.hash==='#stream',close:(at,id)=>{
    if(at!=null){choose(id||'R01',false);seek(at)}
    clearRoute();markURL()
    $('crossingOpen').focus({preventScroll:true})
  }})
}))
on('pixelRun',()=>overlay(()=>streetStudy(scene,state.selected,state.dark,t,(id,at)=>{
  choose(id,false)
  seek(at)
})))
on('depthPeek',()=>overlay(()=>depthStudy(scene,elapsed,state.selected,t,at=>seek(at))))
on('checkModel',()=>overlay(()=>detectors(scene,t,at=>{restore();seek(at)})))
function loadFile(raw){
  custom=readMap(raw)
  open('custom')
}
function undoB(){
  if(!priorB)return
  const {rig,dual}=priorB
  priorB=null
  if(conf.noTest&&rig.follow==='R01')delete rig.follow
  conf[1]=rig
  switchPair(dual)
  controls();tune()
}
function applyB(rig){
  priorB={rig:{...conf[1]},dual:state.dual}
  uninspect()
  conf[1]={...rig}
  eye=1
  switchPair(true)
  tune()
}
function aimDuringReplay(){
  if(!loaded()||!state.selected)return
  overlay(()=>motorStudy(model,conf,state.selected,elapsed,t,(rig,at)=>{
    applyB(rig)
    seek(at)
    $('board').scrollIntoView({block:'nearest',behavior:'instant'})
    $('play').focus({preventScroll:true})
  }))
}
on('motor',aimDuringReplay)
on('drivePanel',aimDuringReplay)
on('sweep',()=>overlay(()=>{
  sweep(model,conf,elapsed,state.dual,state.selected,t,(point,time,dual,rig)=>{
    uninspect()
    if(feed!==-1)expand(-1)
    state.probe={...point,slot:model.grid.samples.indexOf(point)}
    stage.surveyPoint(point)
    state.heat=true;$('heat').checked=true
    if(rig)applyB(rig)
    else switchPair(dual)
    seek(time);stage.mode(true);stage.reset()
    controls()
    $('board').scrollIntoView({block:'nearest',behavior:'instant'})
    $('releaseProbe').focus({preventScroll:true})
  })
}))
on('releaseProbe',()=>{state.probe=null;stage.surveyPoint(null);controls();dirty()})
function compare(){
  overlay(()=>{
    const at=model.at(elapsed,conf)
    const stats=coverage(model.grid,at.cameras)
    const record=paths?model.trace(state.selected,conf):trace
    compareB(model,at,conf,stats,record,state.selected,t,applyB,priorB?undoB:null)
  })
}
for(const id of ['coverage','compareB','suggestB'])on(id,compare)
on('restoreB',()=>overlay(undoB))
on('upload',()=>overlay(()=>filePicker(t,loadFile)))
on('allSites',()=>overlay(()=>{
  const box=dialog(t('allSites')),grid=document.createElement('div')
  grid.className='siteIndex'
  box.append(grid)
  for(const source of $('scenarios').children){
    const site=source.dataset.site||({sionOpen:'sion',plazaOpen:'plaza',warehouseOpen:'warehouse',roadOpen:'drive',lensOpen:'lenses',flightOpen:'flight'})[source.id]
    const button=document.createElement('button')
    button.dataset.jump=site
    if(source.hasAttribute('aria-current'))button.setAttribute('aria-current','page')
    if(site!=='custom'){
      const thumb=document.createElement('img')
      thumb.src=$('preview-'+site)?.textContent||'../media/previews/field-'+site+'.jpg'
      thumb.alt='';thumb.width=320;thumb.height=180
      button.append(thumb)
    }
    const label=document.createElement('b'),summary=document.createElement('span')
    label.textContent=source.textContent
    summary.textContent=site==='drive'?t(['오른쪽 앞에서 사라진 자전거, 어디로 갔을까요?','Where did the bicycle go?','右前方にいた自転車はどこへ？']):site==='warehouse'?t(warehouseTitle):site==='lenses'?t(lensNames):site==='plaza'?t(plazaTitle):site==='sion'?t(sionTitle):site==='flight'?t(['두 카메라가 본 건 같은 드론일까요?','Did both cameras see the same drone?','2台のカメラに映ったのは同じドローン？']):story(site,t).title
    button.append(label,summary)
    button.onclick=()=>{
      if(site!=='flight'&&site!=='sion')$('info').close()
      if(!source.hasAttribute('aria-current'))source.click()
    }
    grid.append(button)
  }
}))
async function inspectDrift(route=false){
  const active=scene,link=$('driftOpen')
  if(!link||link.hasAttribute('aria-busy')||document.getElementById('driftStudy'))return
  link.setAttribute('aria-busy','true')
  try{
    const data=await getData('drift')
    if(active!==scene||loading)return
    pause()
    driftStudy(data,scene,scene.video,{lang,dark:state.dark,
      at:route&&!params.has('at')?undefined:elapsed,
      id:route?params.get('focus'):state.selected,topic:route?params.get('topic'):undefined,
      close:(time,id)=>{
        clearRoute()
        if(time!=null&&active===scene&&loaded()){
          if(state.walk)streetMode(false)
          if(feed!==-1)expand(-1)
          if(id)choose(id,false)
          else stage.reset()
          seek(time)
          if(id)stage.focus(model.at(time,conf).byId.get(id))
          controls();dirty(true)
          $('desk').scrollIntoView({block:'nearest',behavior:'instant'})
          $('reset').focus({preventScroll:true})
        }else link.focus({preventScroll:true})
        markURL()
      }})
  }catch(e){
    console.error(e)
    setText('announce',t('error'))
  }finally{link.removeAttribute('aria-busy')}
}
async function inspectRoad(route=false){
  const active=scene,button=$('roadOpen')
  if(!button||button.disabled||document.getElementById('roadStudy'))return
  button.disabled=true;button.setAttribute('aria-busy','true')
  const link=new URL(location.href)
  const q=route?link.searchParams:new URLSearchParams()
  try{
    const data=await getData('aura')
    if(active!==scene||loading)return
    pause()
    roadStudy(data,{
      lang,dark:state.dark,topic:q.get('topic'),skin:q.get('skin'),
      ride:q.get('ride')==='1',tracking:q.get('tracking'),art:q.get('art'),before:q.get('before'),cut:q.get('cut'),artEye:q.get('artEye'),heat:q.get('heat')==='1',match:q.get('match')==='1',
      start:q.has('tick')?Number(q.get('tick')):undefined,
      engine:q.has('ai')?Number(q.get('ai')):undefined,
      flow:()=>getData('aura-flow'),vision:()=>getData('aura-vision'),
      close:()=>{
        if(route){
          link.hash=''
          for(const k of ['site','topic','skin','heat','match','tick','ai','ride','tracking','art','before','cut','artEye'])link.searchParams.delete(k)
          try{history.replaceState(null,'',link)}catch{}
        }
        clearRoute();markURL()
        $('roadOpen')?.focus({preventScroll:true})
      }
    })
  }catch(error){
    console.error(error)
    setText('announce',t('error'))
  }finally{
    button.disabled=false;button.removeAttribute('aria-busy')
  }
}
async function inspectWarehouse(route=false){
  const active=scene,button=$('warehouseOpen')
  if(button.disabled||document.getElementById('warehouseStudy'))return
  button.disabled=true;button.setAttribute('aria-busy','true')
  try{
    const data=await getData('warehouse')
    if(active!==scene||loading)return
    pause()
    const link=new URL(location.href)
    warehouseStudy(data,{lang,dark:state.dark,topic:route?params.get('topic'):undefined,close:()=>{
      if(route&&link.searchParams.get('site')==='warehouse'){
        link.hash=''
        for(const k of ['site','topic'])link.searchParams.delete(k)
        try{history.replaceState(null,'',link)}catch{}
      }
      clearRoute();markURL()
      $('warehouseOpen')?.focus({preventScroll:true})
    }})
  }catch(e){
    console.error(e)
    setText('announce',t('error'))
  }finally{
    button.disabled=false;button.removeAttribute('aria-busy')
  }
}
async function inspectLenses(route=false){
  const active=scene,button=$('lensOpen')
  if(button.disabled||document.getElementById('lensStudy'))return
  button.disabled=true;button.setAttribute('aria-busy','true')
  try{
    const data=await getData('lenses')
    if(active!==scene||loading)return
    pause()
    const link=new URL(location.href)
    sensorStudy(data,{lang,dark:state.dark,topic:route?params.get('topic'):undefined,close:()=>{
      if(route&&link.searchParams.get('site')==='lenses'){
        link.hash=''
        for(const k of ['site','topic'])link.searchParams.delete(k)
        try{history.replaceState(null,'',link)}catch{}
      }
      clearRoute();markURL()
      $('lensOpen')?.focus({preventScroll:true})
    }})
  }catch(e){
    console.error(e)
    setText('announce',t('error'))
  }finally{
    button.disabled=false;button.removeAttribute('aria-busy')
  }
}
let plazaLoading=false
async function inspectPlaza(route=false){
  if(plazaLoading||document.getElementById('plazaStudy'))return
  const active=scene,button=$('plazaOpen')
  plazaLoading=true
  button.disabled=true;button.setAttribute('aria-busy','true')
  try{
    const data=await getData('plaza')
    if(active!==scene||loading)return
    pause()
    const link=new URL(location.href)
    const extras=route?{
      subject:params.get('subject'),mode:params.get('rig'),view:params.get('look'),
      at:params.has('at')?Number(params.get('at')):undefined
    }:{}
    plazaStudy(data,{lang,dark:state.dark,...extras,close:()=>{
      if(route&&link.searchParams.get('site')==='plaza'){
        link.hash=''
        for(const name of ['site','subject','rig','look','at'])link.searchParams.delete(name)
        try{history.replaceState(null,'',link)}catch{}
      }
      clearRoute();markURL()
      $('plazaOpen')?.focus({preventScroll:true})
    }})
  }catch{
    setText('announce',t('error'))
  }finally{
    plazaLoading=false;button.disabled=false;button.removeAttribute('aria-busy')
  }
}
async function inspectBuilding(start=4){
  const active=scene
  pause();endCue();popover()
  let data
  try{
    const [campus,floors]=await Promise.all(['campus','floors'].map(id=>getData(id)))
    data={campus,floors}
  }catch{
    setText('announce',t('error'))
    return
  }
  if(scene!==active||loading)return
  stackStudy(data,{level:start,lang,dark:state.dark,close:clearRoute,
    async apply(choice){
      level=choice.level;whole=false
      await open('campus')
      if(!loaded()||scene.level!==choice.level)return
      choose(choice.focus,false)
      conf[1]={pan:choice.pan,tilt:choice.tilt}
      if(changed(conf[1]))priorB={rig:{},dual:true}
      state.reference=true
      state.auto=false
      $('reference').checked=true
      eye=1;switchPair(true);seek(choice.at);tune()
      $('desk').scrollIntoView({block:'nearest',behavior:'instant'})
    }
  })
}
on('buildingOpen',()=>inspectBuilding(scene.level))
on('locations',()=>overlay(()=>filePicker(t,loadFile,{
  current:scene.city??scene.level,
  compare:()=>inspectBuilding(),
  async data(){
    const [cities,floors,campus]=await Promise.all(['cities','floors','campus'].map(key=>getData(key)))
    return {cities,floors,campus}
  },
  pick(key,site){
    if(levels.includes(key)){
      level=key;whole=false;open('campus')
    }else{
      custom=city({[key]:site},key)
      open('custom')
    }
  }
})))
on('slice',()=>{
  if(!loaded()||!stage.section)return
  cancelMove()
  stage.cut=!stage.cut
  stage.lastShadow=-100
  stage.mode(false)
  stage.reset()
  controls()
  setText('announce',t('sliceNote'))
})
on('scope',()=>{
  if(!loaded()||!scene.level)return
  const map=stage.map
  cancelMove();pause();popover()
  whole=!whole
  scene=floor(campus,level,whole)
  model=replay(scene)
  stage.sceneFor(model,state.dark)
  stage.mode(whole||map)
  films.set(scene)
  configure()
})
on('export',()=>overlay(save))
function clearRoute(){
  if(!location.hash)return
  const link=new URL(location.href)
  link.hash=''
  try{history.replaceState(null,'',link)}catch{/* Local prototypes may not alter the URL. */}
}
$('info').addEventListener('close',()=>{if(!$('info').open){clearRoute();markURL()}})
on('close',()=>$('info').close())
$('info').addEventListener('click',e=>{if(e.target===$('info'))$('info').close()})
for(const key of ['tune','layers'])on(key,()=>{if(loaded())popover(key)})
document.querySelectorAll('[data-dismiss]').forEach(el=>el.onclick=()=>popover())
document.addEventListener('pointerdown',ev=>{
  if(!ev.target.closest('.popover,#tune,#layers'))popover()
})
function cancelMove(){
  if(!stage.placing)return
  stage.placing=null;$('placeCue').hidden=true
  $('viewport').classList.remove('placing')
  stage.flatZoom=restorePlan.zoom
  stage.mode(restorePlan.map);controls()
}
function moveCamera(){
  uninspect()
  const name=eye?'B':'A'
  const c=world.cameras[eye]
  if(!c||c.owner)return
  pause();endCue();popover()
  restorePlan={map:stage.map,zoom:stage.flatZoom}
  $('placeCue').hidden=false
  const message=$('placeCue').querySelector('strong')
  message.textContent=t('positionHint',name)
  $('viewport').classList.add('placing')
  stage.placing=(x,z)=>{
    if(!validPosition(scene,model.solids,x,z,c.h)){
      message.textContent=t('badPosition')
      return
    }
    const fixed=world.byId.get(state.selected)||{x:scene.focus[0],z:scene.focus[1],h:1.05}
    const position={x,z,h:c.h,...targetAngles(x,z,c.h,fixed)}
    conf[eye]={position,zoom:conf[eye].zoom||1}
    cancelMove()
    part=-1;setText('announce',t('moved',name));tune()
  }
  stage.flatZoom=1;stage.mode(true)
  $('viewport').focus({preventScroll:true});controls()
}
on('position',moveCamera)
on('cancelPlace',cancelMove)
on('chooseA',()=>{eye=0;controls();lens()})
on('chooseB',()=>{eye=1;controls();lens()})
on('follow',()=>{
  delete conf[eye].servo
  if(conf[eye].follow)delete conf[eye].follow
  else{conf[eye].follow=state.selected;conf[eye].pan=conf[eye].tilt=0}
  tune()
})
on('neutral',()=>{conf[eye]={};tune()})
on('perspective',()=>{cancelMove();if(loaded()){stage.mode(false);controls()}})
on('plan',()=>{uninspect();cancelMove();if(loaded()){stage.mode(true);controls()}})
on('in',()=>{if(loaded())stage.zoom(1.24)})
on('out',()=>{if(loaded())stage.zoom(1/1.24)})
on('lock',()=>{
  if(state.inspect){uninspect();controls();dirty();return}
  cancelMove()
  if(!loaded())return
  if(stage.follow){stage.follow=false;stage.reset()}
  else stage.focus(world.byId.get(state.selected))
  controls()
})
on('reset',()=>{state.walk=false;state.probe=null;stage.surveyPoint(null);uninspect();cancelMove();if(loaded()){stage.reset();controls();dirty()}})
on('expand',()=>expand(2))
on('aMax',()=>expand(0));on('bMax',()=>expand(1))
document.addEventListener('keydown',ev=>{
  if($('info').open||ev.ctrlKey||ev.metaKey||ev.altKey||!loaded())return
  if(ev.key==='Escape'){
    if(stage.placing){cancelMove();return}
    if(!$('layerbox').hidden||!$('tuneBox').hidden)popover()
    else if(feed!==-1)expand(-1)
    else {pause();endCue()}
  }
  if(ev.target.closest('button,input,select,a'))return
  if(ev.code==='Space'){ev.preventDefault();toggle()}
  if(ev.key==='0'&&ev.target!==$('viewport'))stage.reset()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
new ResizeObserver(()=>{timeline=true;schedule()}).observe($('band'))
language()
function applySearch(){
  const q=(k,min,max,def)=>{
    if(!params.has(k))return def
    const value=Number(params.get(k))
    return Number.isFinite(value)&&value>=min&&value<=max?value:def
  }
  conf[1]={pan:q('pan',-180,180,0),tilt:q('tilt',-45,60,0),zoom:q('zoom',1,4,1)}
  choose(params.get('focus'),false)
  const rate=q('speed',1,180,0)
  if(scene.level&&changed(conf[1])){priorB={rig:{},dual:true};controls()}
  if(rate&&state.selected&&!scene.cameras[1].owner&&!scene.cameras[1].path)conf[1].servo={id:state.selected,rate,delay:q('delay',0,2,.3)}
  seek(q('at',0,scene.duration,scene.start))
  tune()
}
async function start(){
  const key=params.get('map')
  if(['frick','tokyo','chicago','songdo','tallinn'].includes(params.get('site'))&&params.has('at')){
    await open(params.get('site'))
    if(loaded())applySearch()
    return
  }
  if(cities.includes(key)){
    try{
      custom=city(await getData('cities'),key)
      await open('custom')
      if(loaded()&&scene.city===key&&params.has('at')){
        applySearch()
      }
      return
    }catch(e){console.error(e)}
  }
  await open(examples.includes(params.get('site'))?params.get('site'):'corner')
  if(loaded()&&params.get('site')!=='plaza'&&(params.has('at')||params.has('focus')))applySearch()
}
start().then(()=>{
  if(loaded()&&(location.hash==='#drive'||params.get('site')==='drive')){inspectRoad(true);return}
  if(loaded()&&(location.hash==='#warehouse'||params.get('site')==='warehouse')){inspectWarehouse(true);return}
  if(loaded()&&(location.hash==='#lenses'||params.get('site')==='lenses')){inspectLenses(true);return}
  if(loaded()&&(location.hash==='#plaza'||params.get('site')==='plaza')){inspectPlaza(true);return}
  if(loaded()&&location.hash==='#building'){inspectBuilding(params.has('level')?level:4);return}
  if(loaded()&&scene.walkCrop&&location.hash==='#drift'){inspectDrift(true);return}
  if(loaded()&&scene.walkCrop&&location.hash==='#sidewalk')streetMode(true)
  if(loaded()&&(location.hash==='#sion'||params.get('site')==='sion')){$('sionOpen').click();return}
  if(loaded()&&(location.hash==='#flight'||params.get('site')==='flight')){$('flightOpen').click();return}
  if(loaded()&&scene.id==='tokyo'&&location.hash==='#crowd')$('crowdOpen').click()
  if(loaded()&&scene.crossing&&['#occlusion','#stream'].includes(location.hash)){$('crossingOpen').click();return}
  if(loaded()&&scene.id==='chicago'&&location.hash==='#pixels')$('pixelRun').click()
  if(loaded()&&scene.lobby&&location.hash==='#departure')$('lobbyOpen').click()
  if(loaded()&&scene.depot&&location.hash==='#sync')$('clockStudy').click()
  if(loaded()&&location.hash==='#rotation')aimDuringReplay()
  if(loaded()&&location.hash==='#blind')$('sweep').click()
  if(loaded()&&scene.rangeFrames&&location.hash==='#depth')$('depthPeek').click()
})
