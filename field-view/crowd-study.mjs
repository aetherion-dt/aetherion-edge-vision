import {dialog,sources} from './details.mjs'
import {$,getData,canvasPixels} from './film.mjs'
import {drawJoints} from './joints.mjs'
import {press} from './display.mjs'
import {replay} from './analysis.mjs'
import {clamp} from './sight.mjs'
import {Stage} from './stage.mjs'
import {poseSamples,budgetSummary,closestEvidence,overlap,midpoint} from './crowd.mjs'

const teal='#65ffde',amber='#ffb045',darkInk='#102536'
const colour={body:'#0d9e85',uncertain:'#ed9140',outside:'#9aaac1',short:'#ed9140',missing:'#c3cbd6'}
function add(host,tag,cls,text){
  const v=document.createElement(tag)
  if(cls)v.className=cls
  if(text)v.textContent=text
  host.append(v)
  return v
}
function button(host,id,text,fn,label){
  const v=add(host,'button','',text)
  v.id=id;v.onclick=fn
  if(label){v.title=label;v.setAttribute('aria-label',label)}
  return v
}
function titled(host,tag,id,text){
  const el=add(host,tag)
  el.id=id;el.setAttribute('aria-label',text)
  return el
}
function pill(c,text,x,y,tint=amber){
  c.save();c.font='650 11px system-ui'
  const w=c.measureText(text).width+12
  c.fillStyle=tint;c.beginPath();c.roundRect(x-w*.5,y-9,w,18,5);c.fill()
  c.fillStyle=darkInk;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y);c.restore()
}
export function crowdStudy(scene,id,time,dark,t,onReturn){
  const say=(...a)=>t(a),ctl=new AbortController()
  const modal=$('info')
  const panel=add(dialog(say('인파 속 모든 사람의 동작을 분석해야 할까요?',
    'Do we need a pose for every passerby?','人混みで全員の姿勢を解析する必要はある？')),'section','crStudy')
  const pending=add(panel,'p','',say('시부야 교차로 영상을 맞추고 있습니다.','Matching the Shibuya frames…','渋谷の映像を合わせています。'))
  let stage,anim=0,observer
  modal.addEventListener('close',()=>{
    ctl.abort();cancelAnimationFrame(anim);observer?.disconnect()
    if(stage){
      stage.resizer.disconnect();stage.clear()
      stage.renderer?.dispose();stage.renderer?.forceContextLoss()
    }
    panel.remove()
  },{once:true})
  getData('crossing',ctl.signal).then(data=>{
    if(!ctl.signal.aborted)setup(data)
  }).catch(e=>{
    if(ctl.signal.aborted)return
    console.error(e)
    panel.replaceChildren(pending)
    pending.textContent=say('장면을 불러오지 못했습니다. 창을 닫고 다시 시도해 주세요.',
      'Could not open this recording. Close and retry.','映像を読み込めません。閉じてから再度お試しください。')
  })

  function setup(data){
    const {bench}=data,poses=poseSamples(scene)
    const model=replay({...scene,tracks:scene.tracks.map(row=>({...row}))})
    const max=scene.marks.length-1
    let k=clamp(Math.round(time*10),0,max)
    const initial=id?.startsWith('P')&&model.targets.has(id)?id:'P01'
    const settings={id:initial,budget:1,mode:'all',x:480}
    if(!scene.marks[k][initial])k=closestEvidence(scene,poses,initial,k)??k
    const state={inspect:true,dual:false,heat:false,dark,cloud:false,route:false,reference:true}
    let zoom='person',viewAction=true,world,summary,frame,box,zoneDrag
    let play=false,clock,accum=0,slow=false,pausedForFrame=false,step=initial==='P01'?0:-1
    const pictures=new Map()
    pending.remove()
    const bar=add(panel,'div','crBar')
    const actions=add(bar,'div','crActions')
    const shots=[
      ['P01',7,1,'all',say('① 한 사람','① One person','① 1人を選ぶ')],
      ['P07',7,3,'all',say('② 세 사람','② Three people','② 3人を比較')],
      ['P60',31,3,'zone',say('③ 겹치는 순간','③ Overlap','③ 重なる瞬間')]
    ]
    const buttons=shots.map(([key,j,budget,mode,label],i)=>button(actions,'crShot'+i,label,()=>{
      stop();step=i
      Object.assign(settings,{id:key,budget,mode,continuity:false,x:midpoint(scene.marks[j][key])})
      k=j;zoom=i===1?'group':'person';viewAction=true;refresh()
    }))
    const controls=add(bar,'div','crControls')
    const select=titled(controls,'select','crTarget',say('사람 선택','Choose person','人物を選択'))
    const opts=[...Object.keys(poses),...scene.tracks.filter(r=>!poses[r.id]&&r.kind==='person').map(r=>r.id)]
    const priority=add(select,'optgroup'),other=add(select,'optgroup')
    priority.label=say('3D 분석 후보','3D candidates','3D解析候補')
    other.label=say('짧거나 작은 관측','Short or small tracks','短い軌跡・小さい像')
    for(const key of opts)add(poses[key]?priority:other,'option','',key).value=key
    select.onchange=()=>selectId(select.value,true)
    const toggle=button(controls,'crMode','',()=>{
      stop();step=-1
      if(settings.mode==='all'){
        settings.mode='zone';settings.x=frame.focus?.x??480
      }else settings.mode='all'
      refresh()
    })
    const lead=add(panel,'p','crLead')
    const main=add(panel,'div','crMain')
    const left=add(main,'div','crLeft')
    const video=titled(left,'canvas','crFrame',say(
      '시부야 원본에서 사람을 누르거나 분석 범위를 드래그하세요.',
      'Select a person or drag across the recorded crossing to move the analysis window.',
      '渋谷の映像で人を選ぶか、ドラッグして解析範囲を移動します。'))
    const benchBar=add(left,'div','crBench')
    const bTitle=add(benchBar,'p','crBenchLabel')
    add(bTitle,'b','',say('2D 자세 분석 시간','2D pose time','2D姿勢の処理時間'))
    add(bTitle,'span','','M4 Pro · '+say('화면당 중앙값','median per frame','1フレームの中央値'))
    const graph=add(benchBar,'div','crGraph')
    const limits=[1,3,Infinity]
    const values=['one','three','all'].map(a=>bench.summary[a][0])
    const limitsText=[say('1명','1 person','1人'),say('3명','3 people','3人'),say('전체','All','全員')]
    const pickers=limits.map((budget,i)=>{
      const btn=button(graph,'crLimit'+i,'',()=>{
        stop();step=-1;settings.continuity=false;settings.budget=budget;refresh()
      })
      add(btn,'b','',limitsText[i])
      const line=add(btn,'i')
      const fill=add(line,'i')
      fill.style.width=100*values[i]/values[2]+'%'
      add(btn,'strong','',values[i].toFixed(1)+' ms')
      return btn
    })
    const compare=add(benchBar,'div','crContinuity')
    const keep=button(compare,'crKeep',say('3명 연속 추적','Keep tracking · 3','3人を継続追跡'),()=>{
      stop();step=-1
      settings.continuity=!(settings.budget===3&&settings.continuity)
      settings.budget=3
      refresh()
    })
    const delta=add(compare,'span')
    delta.setAttribute('aria-live','polite')
    const right=add(main,'div','crModel pxBox')
    const screen=add(right,'canvas')
    const viewport=add(right,'div','pxViewport')
    viewport.id='crView';viewport.tabIndex=0
    viewport.setAttribute('aria-label',say('드래그해서 시점을 바꾸세요.','Drag to orbit the crossing.','ドラッグで視点を回転します。'))
    const upper=add(right,'div','pxTools')
    const caption=add(upper,'strong')
    const toggleView=button(upper,'crWide','',()=>{
      if(stage.flat){stage.zoom(zoom==='group'?1.8:1/1.8)}
      zoom=zoom==='person'?'group':'person'
      viewAction=true;queue()
    })
    const marker=add(right,'b','pxPin')
    const companions=Array.from({length:3},()=>add(right,'b','pxPin pxOther'))
    const detail=add(right,'div','crDetail')
    const enlarged=add(detail,'canvas')
    const landmark=add(detail,'div')
    const controls3D=add(right,'div','pxZoom')
    button(controls3D,'crPlus','+',()=>stage.zoom(1.24),say('확대','Zoom in','拡大'))
    button(controls3D,'crMinus','−',()=>stage.zoom(1/1.24),say('축소','Zoom out','縮小'))
    button(controls3D,'crReset','↺',()=>{viewAction=true;queue()},say('시점 초기화','Reset view','視点を戻す'))
    const nav=add(panel,'div','crTransport')
    const start=button(nav,'crPlay','',()=>{
      if(play){stop();return}
      if(k===max)k=0
      clock=null;play=true;queue()
    })
    const stamp=add(nav,'output')
    const scrub=add(nav,'div','crTimeline')
    const line=add(scrub,'div','crBlocks')
    const strip=Array.from({length:max+1},()=>add(line,'i'))
    const cursor=add(line,'b')
    const slider=titled(scrub,'input','crTime',say('경과 시간','Elapsed time','経過時間'))
    slider.type='range';slider.min=0;slider.max=max;slider.step=1
    slider.oninput=()=>{stop();k=Number(slider.value);queue()}
    const slomo=button(nav,'crSlow','½×',()=>{slow=!slow;press(slomo,slow)})
    press(slomo,false)
    const footer=add(panel,'div','crFooter')
    const metrics=add(footer,'div','crRead')
    const valuesAt=Array.from({length:3},()=>{
      const slot=add(metrics,'div')
      return [add(slot,'span'),add(slot,'b')]
    })
    const explain=add(footer,'div','crExplain')
    const findings=add(explain,'b')
    const desc=add(explain,'p')
    const more=add(panel,'details','crMore')
    const reason=add(more,'summary')
    add(more,'p','',say(
      '3명 연속 추적은 선택한 사람을 먼저 분석하고, 남은 자리에 직전 표본에서 자세가 확인된 사람을 우선 배정합니다. 같은 사람의 자세가 두 표본 연속 확인될 때마다 한 쌍으로 셉니다. 빠진 관절은 채우지 않습니다. 그래프의 처리 시간은 기존 크기 순서로 측정했습니다.',
      'With three slots the selected person comes first. Keep tracking gives the remaining slots to visible people with a pose at the previous sample before ranking by box height. A pair requires a pose for the same person in consecutive samples. Missing joints stay blank. The time chart uses the original size ranking.',
      '3人を継続追跡では選択した人を優先し、残りの枠は直前に姿勢が確認できた人から割り当てます。同じ人の姿勢が2回連続で確認できるたびに1組と数えます。欠けた関節は補いません。処理時間は元の大きさ順で測定した値です。'))
    add(more,'p','',say(
      '민트색은 3D 자세, 주황색은 자세를 보류한 구간, 회색은 관측 누락 또는 선택 범위 밖입니다. 화면에서 보이는 점을 누르면 대상을 바꿀 수 있습니다. 드래그하면 분석 범위를 옮깁니다.',
      'Mint marks a pose, orange a withheld estimate and grey a missing or out-of-window sample. Select a dot in the recording or drag to move the analysis window.',
      'ミントは姿勢あり、オレンジは推定保留、灰色は観測なし、または範囲外です。映像の点を押して選び、ドラッグで解析範囲を動かせます。'))
    add(more,'p','',say(
      '전체 화면을 기준으로 1명, 3명, 전체를 비교한 별도 실험입니다. 각 화면에서 선택한 대상과 크게 보이는 순서로 처리합니다. 선택한 사람이 보이지 않아도 빈자리는 다른 사람으로 채웁니다. 범위와 재생 속도를 바꿔도 실험값은 같습니다.',
      'The chart is a separate full-frame test. Selection comes first, followed by taller image boxes. If the chosen person is absent others fill the slots. Changing region or playback speed does not change these reference timings.',
      'グラフは全画面を使った別の実験です。選んだ人を優先し、残りは像の高さ順です。本人が見えない場合は別の候補で埋めます。再生速度や範囲を変えても実測値は一定です。'))
    add(more,'p','',say(
      'RTMPose-s · CPU 2스레드 · 48개 시점 × 3회. 한 화면에서 잘라내기부터 관절 좌표를 얻기까지 측정했습니다. 영상 해독, 사람 검출, 추적, 3D 추론과 화면 표시 시간은 제외했습니다.',
      'RTMPose-s · 2 CPU threads · 48 ticks × 3 passes. Times include cropping and 2D inference through coordinate decoding. Video decoding, detection, tracking, 3D inference and display are excluded.',
      'RTMPose-s・CPU 2スレッド・48時点×3回。切り出しから2D関節座標の復元までを計測。映像の復号、人物検出、追跡、3D推論と表示は含みません。'))
    add(more,'p','',say(
      '3D 동작은 길이와 크기 조건을 만족한 경로 9개에 대해 미리 추정했습니다. GEM-X와 RTMPose의 관절 위치를 비교하고, 어깨와 골반을 포함한 주요 관절이 7개 이상 일치할 때만 표시합니다. 보이지 않는 손발을 포함한 세부 동작은 모형으로 보완합니다.',
      '3D motion is precomputed for nine tracks with enough frames and image height. A body needs at least seven agreeing joints including shoulders and hips. Checks compare GEM-X and RTMPose across crops. The rig fills missing details, including unseen extremities.',
      '長さと像の高さを満たす9本の軌跡で3D動作を事前推定。肩と腰を含む7点以上でGEM-XとRTMPoseの結果が合う場合だけ表示します。見えない手足などは模型で補います。'))
    add(more,'p','',say(
      '한 방향에서 촬영한 영상으로 깊이를 추정했습니다. 한 사람의 경로가 여러 번호로 나뉠 수 있습니다. 위치 표식은 이 장면에서 찾은 일부 경로입니다. 영상 속 버스와 달리 배송로봇은 가상 경로를 따라갑니다.',
      'Depth is inferred from one view. IDs can split and cover only a subset of the crowd. The bus is recorded. The delivery robot follows a simulated route.',
      '単眼映像から奥行きを推定しています。同一人物の軌跡が分かれることがあり、群衆全員を網羅していません。バスは実写、配送ロボットは仮想です。'))
    const sourcesBox=add(more,'p')
    sourcesBox.append(sources(scene,t).links)
    button(footer,'crReturn',say('교차로에서 보기','Show in crossing','交差点で見る'),()=>{
      modal.close();onReturn(settings.id,k*.1)
    })


    stage=new Stage(screen,viewport,queue,key=>selectId(key,false))
    stage.sceneFor(model,dark)
    if(stage.orbit)stage.orbit.minDistance=2.8
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide,{signal:ctl.signal})
    observer=new ResizeObserver(()=>queue())
    observer.observe(video);observer.observe(enlarged)
    function stop(){play=false;clock=null;accum=0;queue()}
    function queue(){
      if(!anim&&!ctl.signal.aborted)anim=requestAnimationFrame(render)
    }
    function load(j){
      if(j<0||j>max)return
      if(!pictures.has(j)){
        const img=new Image()
        img.onload=()=>{if(k===j)queue()}
        img.onerror=()=>{if(k!==j)return;stop();lead.textContent=say('프레임 누락','Unavailable frame','フレームなし')}
        img.src=data.frames[j]
        pictures.set(j,img)
      }
      return pictures.get(j)
    }
    function refresh(){
      summary=budgetSummary(scene,settings,poses)
      const active=settings.continuity&&settings.budget===3
      press(keep,!!active)
      const base=budgetSummary(scene,{...settings,budget:3,continuity:false},poses)
      const counts=active?summary:base
      delta.textContent=say('3명 기준 · 연속 자세','Pairs · 3 slots','3枠の連続姿勢')+' · '+(active?base.links+' → ':'')+counts.links
      select.value=settings.id
      for(const [index,b] of buttons.entries())press(b,step===index)
      for(const [i,b] of pickers.entries())press(b,settings.budget===limits[i])
      for(const [i,el] of strip.entries()){
        const mode=summary.frames[i].status
        el.style.background=colour[mode]
        el.dataset.state=mode
      }
      toggle.textContent=settings.mode==='all'?say('범위 지정','Set area','範囲指定'):say('범위 해제','Clear area','範囲解除')
      press(toggle,settings.mode==='zone')
      reason.textContent=say('측정 방법과 한계','Timing and limits','測定方法と限界')+' · '+
        say('전체 구간에서 ','Over the clip: ','全区間で ')+summary.asked.toLocaleString('en-US')+' / '+summary.full.toLocaleString('en-US')+
        say('회 분석 요청',' pose requests','回の解析候補')
      queue()
    }
    function selectId(key,find){
      if(!key?.startsWith('P')||!model.targets.has(key))return
      stop();step=-1
      if(find)k=closestEvidence(scene,poses,key,k,true)??closestEvidence(scene,poses,key,k)??k
      settings.id=key
      if(scene.marks[k][key])settings.x=midpoint(scene.marks[k][key])
      viewAction=true;zoom='person';refresh()
    }
    function moveX(clientX){
      return clamp((clientX-video.getBoundingClientRect().left-box.left)/box.scale/2,0,960)
    }
    video.onpointerdown=e=>{
      if(!box||e.button!==0||!frame||!e.isPrimary||pausedForFrame)return
      video.setPointerCapture(e.pointerId)
      stop();zoneDrag={x:e.clientX,y:e.clientY,moved:false}
    }
    video.onpointermove=e=>{
      if(!zoneDrag)return
      if(Math.abs(e.clientX-zoneDrag.x)>6)zoneDrag.moved=true
      if(!zoneDrag.moved)return
      settings.x=moveX(e.clientX)
      settings.mode='zone';step=-1;refresh()
    }
    video.onpointercancel=()=>{zoneDrag=null}
    video.onpointerup=e=>{
      if(!zoneDrag)return
      const {moved}=zoneDrag;zoneDrag=null
      if(moved)return
      const target=video.getBoundingClientRect()
      const px=e.clientX-target.left,py=e.clientY-target.top
      const score=p=>Math.hypot(px-box.X(p.x),py-box.Y(p.y))
      const near=frame.all.slice().sort((a,b)=>score(a)-score(b))
      if(near.length&&score(near[0])<Math.max(16,near[0].height*box.scale))selectId(near[0].id,false)
      else{
        settings.x=moveX(e.clientX);settings.mode='zone';step=-1;refresh()
      }
    }
    function aim(){
      if(!viewAction||stage.flat)return
      viewAction=false
      const target=world.byId.get(settings.id)
      if(!target||zoom==='group'){
        // View across the pavement so the bus stop and crossing are
        // side by side. The distance depends on width as well as height.
        const [x,z]=[-10.2,27.1]
        const distance=Math.max(36,53/stage.cam.aspect)
        stage.untouched=false;stage.follow=false
        stage.orbit.target.set(x,1.0,z)
        stage.cam.position.set(x-.612*distance,1+.526*distance,z+.591*distance)
        stage.orbit.update()
      }else stage.inspect(target,world.cameras[0])
    }
    function paintPicture(pic){
      const c=canvasPixels(video)
      if(!c)return
      const w=video.clientWidth,h=video.clientHeight
      const {offset,width,height}=data
      const scale=Math.min(w/width,h/height)
      const dw=width*scale,dh=height*scale,left=(w-dw)*.5,top=(h-dh)*.5
      const X=x=>left+x*scale*2,Y=y=>top+(y*2-offset)*scale
      box={left,scale,X,Y}
      c.fillStyle=darkInk;c.fillRect(0,0,w,h)
      if(pic.naturalWidth){
        c.drawImage(pic,left,top,dw,dh)
        if(settings.mode==='zone'){
          const a=X(frame.zone.left),b=X(frame.zone.right)
          c.fillStyle='rgba(1,15,28,.6)'
          c.fillRect(left,top,a-left,dh);c.fillRect(b,top,dw+left-b,dh)
          c.strokeStyle=teal;c.lineWidth=1.6;c.strokeRect(a+1,top+1,b-a-2,dh-2)
          c.fillStyle=teal
          for(const x of [a,b]){
            c.beginPath();c.roundRect(clamp(x-2,1,w-6),h/2-11,5,22,2);c.fill()
          }
        }
        const other=overlap(frame)
        const draw=(p,focus)=>{
          const active=frame.requested.has(p.id),ok=frame.ready.has(p.id)
          const [l,u,r,b]=p.box
          const tint=focus?amber:ok?teal:active?'#e9f9ff':'#b4cddc'
          if(focus||ok||p.id===other?.id){
            c.strokeStyle='#112735';c.lineWidth=3.5
            c.strokeRect(X(l)-1,Y(u)-1,X(r)-X(l)+2,Y(b)-Y(u)+2)
            c.strokeStyle=tint;c.lineWidth=1.75
            c.strokeRect(X(l)-1,Y(u)-1,X(r)-X(l)+2,Y(b)-Y(u)+2)
            if(ok)drawJoints(c,poses[p.id][k],X,Y)
          }else{
            c.beginPath();c.arc(X(p.x),Y(p.y),active?3.05:2.3,0,Math.PI*2)
            c.fillStyle=tint;c.fill();c.strokeStyle=darkInk;c.lineWidth=1;c.stroke()
          }
          if(focus)pill(c,p.id,clamp(X(p.x),21,w-21),clamp(Y(u)-15,12,h-13),tint)
          else if(other?.id===p.id)pill(c,p.id,clamp(X(p.x),21,w-21),clamp(Y(b)+14,12,h-13),tint)
        }
        for(const p of frame.all)if(p!==frame.focus)draw(p,false)
        if(frame.focus)draw(frame.focus,true)
      }
      if(detail.hidden)return
      const ec=canvasPixels(enlarged)
      if(!ec)return
      const ew=enlarged.clientWidth,eh=enlarged.clientHeight
      ec.fillStyle='#112635';ec.fillRect(0,0,ew,eh)
      if(!frame.focus||!pic.naturalWidth||frame.status==='outside'){
        ec.font='650 16px system-ui';ec.textAlign='center';ec.fillStyle='#bfd4e4'
        ec.fillText('—',ew/2,eh*.5+4);return
      }
      const [x,y,r,b]=frame.focus.box
      const sh=Math.max(62,(b-y)*2*1.33),sw=sh*ew/eh
      const ox=clamp(x+r-sw*.5,0,width-sw),oy=clamp(y+b-offset-sh*.5,0,height-sh)
      const cx=x=>(x*2-ox)*ew/sw,cy=y=>(y*2-offset-oy)*eh/sh
      ec.drawImage(pic,ox,oy,sw,sh,0,0,ew,eh)
      if(frame.body)drawJoints(ec,frame.body,cx,cy,ew>115)
      else {
        ec.lineWidth=1.5;ec.strokeStyle=amber
        ec.strokeRect(cx(x),cy(y),cx(r)-cx(x),cy(b)-cy(y))
      }
    }
    const states={
      body:say('3D 동작 추정','3D pose','3D姿勢の推定'),
      short:say('위치만 표시','Position only','位置のみ'),
      outside:say('선택 범위 밖','Outside area','範囲外'),
      missing:say('관측 없음','No observation','観測なし'),
      uncertain:say('자세 추정 보류','Pose withheld','姿勢を保留')
    }
    function lineTitle(n,desc,value){const [a,b]=valuesAt[n];a.textContent=desc;b.textContent=value}
    function updateLabels(){
      const ready=frame.ready.size,blocked=frame.status==='uncertain'
      panel.dataset.tick=k
      panel.dataset.key=settings.id;panel.dataset.status=frame.status
      const other=overlap(frame)
      lead.textContent=settings.mode==='zone'?say(
        '영상 위에서 좌우로 드래그해 분석 구간을 옮기세요. 범위 안에 있는 사람만 분석합니다.',
        'Drag across the image to move the window. Only people inside it can receive a pose estimate.',
        '映像を左右にドラッグして、範囲に入った人だけを対象にします。'):
        zoom==='group'?say(
          '민트색 표식은 자세를 추정한 사람입니다. 3D 화면에서 한 명을 눌러 확대해 보세요.',
          'Mint labels mark additional poses. Select a person in the 3D view for a closer look.',
          'ミント色のラベルは姿勢を推定した人です。3D画面で1人を選んで拡大できます。'):
        say('영상에서 한 사람을 고른 뒤, 3D 장면을 돌려 어깨와 손목 위치를 비교해 보세요.',
          'Select a pedestrian. Rotate the 3D view to check the shoulders and wrists against the crop.',
          '歩行者を選び、3Dの向きを変えて、肩と手首を切り出した映像と比べます。')
      lineTitle(0,say('추적 중인 사람','People tracked','追跡中の人数'),String(frame.all.length))
      lineTitle(1,say('자세 분석 대상','Pose requests','姿勢の解析対象'),String(frame.requested.size))
      lineTitle(2,say('3D 표시 가능','3D poses','3D姿勢あり'),String(ready))
      const current=states[frame.status]
      findings.textContent=settings.id+' · '+current+(frame.usable?'   '+frame.usable+'/12':'')
      desc.textContent=frame.body?say(
        '민트색 구간에서만 자세를 표시합니다. 재생하면서 다른 각도로 돌려 보세요.',
        'Mint ticks have a pose. Play and rotate the scene to compare views.',
        'ミント色の時点だけ姿勢を表示。再生しながら別の角度から見てください。'):
        frame.status==='missing'?say(
          '이 시점에는 선택한 번호의 관측이 없습니다. 다른 사람으로 바꾸지 않습니다.',
          'This track has no box here. Its ID stays selected.',
          'この時点には観測がありません。選択した番号はそのままです。'):
        frame.status==='outside'?say('분석 범위를 옮기거나 다른 사람을 선택하세요.','Move the window or choose another person.','範囲を移動するか別の人を選んでください。'):
        blocked&&other?say(
          '선택한 영역의 '+Math.round(other.share*100)+'%가 '+other.id+' 영역과 겹칩니다. 위치만 표시합니다.',
          other.id+' overlaps '+Math.round(other.share*100)+'% of the selected box. Only position is shown.',
          other.id+'が選択枠の'+Math.round(other.share*100)+'%と重なります。位置だけ表示します。'):
        blocked?say('관절을 안정적으로 읽을 수 없어 위치만 남겼습니다.','Joint support is insufficient. Only position is shown.','関節の裏付けが足りないため位置のみ表示します。'):
        say('경로가 짧거나 작게 찍혀서 3D 분석 대상에서 제외했습니다.','The track is short or small in the image. No body was fitted.','軌跡が短いか、像が小さいため3D解析対象外です。')
      landmark.textContent=frame.usable?say('관절 ','Joints ','関節 ')+frame.usable+'/12':current
      caption.textContent=(stage.flat?say('평면','Plan','平面'):say('3D 추정','3D estimate','3D推定'))+' · '+settings.id
      toggleView.textContent=zoom==='person'?say('교차로 전체','Crossing','交差点全体'):say('사람 확대','Follow','人物を拡大')
      toggleView.disabled=!frame.focus&&zoom==='group'
      stamp.textContent=(k/10).toFixed(1)+' s'
      slider.value=k;slider.setAttribute('aria-valuetext',stamp.textContent)
      cursor.style.left=(k+.5)/(max+1)*100+'%'
      start.textContent=play?t('pause'):k===max?say('다시','Replay','再生'):t('play')
    }

    function render(stamp){
      anim=0
      if(!summary||ctl.signal.aborted)return
      if(play){
        if(clock!==null&&!pausedForFrame)accum+=Math.min(150,stamp-clock)
        clock=stamp
        const period=slow?200:100
        if(accum>=period){
          if(k>=max)stop()
          else{k++;accum-=period}
        }
      }
      const pic=load(k)
      pausedForFrame=!pic.naturalWidth
      if(pausedForFrame){
        // Keep the last matched pair visible until the requested image is decoded.
        if(pic.complete)stop()
        return
      }
      for(let j=1;j<5;j++)load(k+j)
      frame=summary.frames[k]
      const complete=model.at(k/10,{})
      const all=complete.all.filter(p=>p.kind!=='person'||scene.marks[k][p.id])
      world={...complete,all,byId:new Map(all.map(p=>[p.id,p]))}
      for(const target of model.targets.values())if(target.kind==='person'){
        target.positionOnly=!frame.ready.has(target.id)
        target.poses=target.positionOnly?null:poses[target.id]
        target.anchorFeet=true
        target.tint=0x1aafa4
      }
      state.selected=settings.id
      aim()
      const moved=stage.update()
      const out=stage.draw(world,state,null,{rows:[]},[])
      const pin=out.focus
      const pins=[pin].filter(Boolean)
      let placed=0
      if(zoom==='group')for(const pos of out.objects||[]){
        if(pos.id===settings.id||!frame.ready.has(pos.id)||placed===companions.length)continue
        if(pos.x<28||pos.x>right.clientWidth-28||pos.y<80||pos.y>right.clientHeight-8)continue
        if(pins.some(q=>Math.abs(pos.x-q.x)<52&&Math.abs(pos.y-q.y)<38))continue
        const tag=companions[placed++]
        tag.textContent=pos.id
        tag.hidden=false
        tag.style.left=pos.x+'px';tag.style.top=pos.y-16+'px'
        pins.push(pos)
      }
      for(let i=placed;i<companions.length;i++)companions[i].hidden=true
      detail.hidden=zoom==='group'&&!stage.flat
      marker.hidden=!frame.focus||!pin||!pin.inside||pin.x<35||pin.x>right.clientWidth-35||pin.y<35||(pin.y<73&&(pin.x<122||pin.x>right.clientWidth-120))
      if(!marker.hidden){
        marker.style.left=pin.x+'px'
        marker.style.top=pin.y-7+'px'
        marker.textContent=settings.id
      }
      paintPicture(pic)
      updateLabels()
      if(moved||play)queue()
    }
    refresh()
  }
}
