import {dialog,sources} from './details.mjs'
import {$,getData,canvasPixels} from './film.mjs'
import {clamp,rad,lerp} from './sight.mjs'
import {words,visibility,checkProjection,angleSpan,lowerLimit,nextPreset,ridgeLine} from './sion.mjs'
import {SionStage,nearest,dot,badge,pointColor} from './sion-stage.mjs'

const label=id=>'R'+String(id+1).padStart(3,'0')
const stamp=f=>f.stamp.match(/../g).join(':')
const km=metres=>(metres/1000).toFixed(1)+' km'
const status={
  cover:['지형·건물에 가림','Obstructed','遮蔽物あり'],
  visible:['시야 확보','Clear','見通せる'],
  rim:['가까운 구조물에 가림','Foreground mask','手前の構造物'],
  out:['화각 밖','Outside frame','画角外']
}
function add(parent,tag,cls,text){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  parent.append(el)
  return el
}
function btn(parent,id,text,act,hint){
  const b=add(parent,'button','',text)
  b.id=id;b.onclick=act
  if(hint){b.title=hint;b.setAttribute('aria-label',hint)}
  return b
}
function press(b,on){b.setAttribute('aria-pressed',on?'true':'false')}
export const sionTitle=['옥상 카메라를 높이면 가려진 곳이 보일까요?','Can a taller camera mast clear the roofline?','屋上カメラを高くすると死角は減る？']

export function sionStudy(t,dark,first=7){
  const say=(...x)=>t(x),ctl=new AbortController()
  const panel=add(dialog(t(sionTitle)),'section','sionStudy')
  const pending=add(panel,'p','',say('시옹의 지형과 건물을 맞추고 있습니다.','Aligning terrain and buildings in Sion…','シオンの地形と建物を重ねています。'))
  let stage,observer,timer
  $('info').addEventListener('close',()=>{
    ctl.abort();clearInterval(timer);observer?.disconnect();stage?.dispose()
  },{once:true})
  getData('sion',ctl.signal).then(model=>{
    if(!ctl.signal.aborted)setup(model)
  }).catch(error=>{
    if(ctl.signal.aborted)return
    console.error(error)
    panel.replaceChildren(pending)
    pending.textContent=say('시옹 자료를 열 수 없습니다. 창을 닫고 다시 시도해 주세요.','Could not load the Sion data. Close this view and try again.','シオンの資料を読み込めません。閉じてからもう一度お試しください。')
  })

  function setup(g){
    pending.remove()
    const sky=words(g.sky),sections=words(g.terrain.sections,true),relief=words(g.relief.heights)
    const score=checkProjection(g,sky)
    const head=add(panel,'div','siHead')
    const menu=add(head,'div','siMenu')
    const scenes=[7,6,19].map((id,i)=>btn(menu,'siStory'+i,[
      say('① 가림 해소','① Raise the mast','① 高さを比較'),
      say('② 줌과 화각','② Zoom & coverage','② ズームと画角'),
      say('③ 능선 대조','③ Test the skyline','③ 稜線を照合')
    ][i],()=>{stop();raise=0;topic=i;setPhoto(g.frames[id])}))
    add(head,'b','siLocation',say('스위스 시옹','Sion, Switzerland','スイス・シオン'))
    const lead=add(panel,'p','siLead')
    const pair=add(panel,'div','siPair')
    const left=add(pair,'div','siSide')
    const right=add(pair,'div','siSide')
    const mt=add(left,'div','siTitle')
    const mapTitle=add(mt,'b')
    const mapBtns=add(mt,'div')
    const map=add(left,'div','siMap')
    const view=add(map,'canvas'),marks=add(map,'canvas')
    marks.id='siOverlay'
    marks.setAttribute('aria-label',say('카메라와 관측 지점. 드래그해 회전하고 점을 선택하세요.','Drag to rotate. Select a point to inspect its sightline.','ドラッグで回転、点を選択して見通しを確認。'))
    const pt=add(right,'div','siTitle')
    const photoTitle=add(pt,'b')
    const compare=btn(pt,'siInk',say('표시선','Overlay','重ねる'),()=>{ink=!ink;press(compare,ink);drawPhoto()})
    press(compare,true)
    const film=add(right,'div','siMap')
    const photo=add(film,'canvas')
    photo.id='siPhoto'
    photo.setAttribute('aria-label',say('설치 높이에서 촬영한 사진. 점을 선택하면 모형에서 같은 지점을 찾습니다.','Recorded photo at the original height. Select a point to locate it on the model.','元の高さで撮影した写真。点を選ぶと模型上の位置を確認できます。'))
    const toolbar=add(panel,'div','siBar')
    const navigator=add(toolbar,'div','siNav')
    btn(navigator,'siPrev','‹',()=>{stop();step(-1)},say('왼쪽으로 회전','Pan left','左に回す'))
    const preset=add(navigator,'select')
    preset.id='siFrame'
    preset.setAttribute('aria-label',say('기록된 방향과 촬영 시각','Recorded pan, tilt and time','パン・チルトと撮影時刻'))
    for(const f of g.frames){
      const option=add(preset,'option','',stamp(f)+' · '+Math.round(f.yaw)+'° / '+Math.round(f.tilt)+'° · '+f.zoom+'×')
      option.value=f.id
    }
    btn(navigator,'siNext','›',()=>{stop();step(1)},say('오른쪽으로 회전','Pan right','右に回す'))
    const play=btn(navigator,'siScan','',()=>{if(timer)stop();else{step(1);timer=setInterval(()=>step(1),2950);playLabel()}})
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{signal:ctl.signal})
    const zooms=add(toolbar,'div','siSwap')
    const zoom=[1,2].map(z=>btn(zooms,'siZoom'+z,z+'×',()=>{stop();setPhoto(nextPreset(g,frame,0,z),selected)}))
    const heights=add(toolbar,'div','siSwap')
    const levels=[0,3,6].map(height=>btn(heights,'siUp'+height,height?'+'+height+' m':say('기존 높이','As installed','元の高さ'),()=>{
      stop();raise=height;render()
    }))
    const metrics=add(panel,'div','siMetrics')
    const stats=Array.from({length:3},()=>{
      const box=add(metrics,'div')
      return {desc:add(box,'span'),value:add(box,'b')}
    })
    const section=add(panel,'div','siCross')
    const caption=add(section,'div','siFocus')
    const line=add(caption,'div')
    const choose=add(line,'select')
    choose.id='siPoint';choose.setAttribute('aria-label',say('분석할 지점','Inspect point','調べる地点'))
    const state=add(line,'strong')
    const action=add(caption,'p')
    const profile=add(section,'canvas')
    profile.id='siProfile'
    const details=add(panel,'details','siNote')
    add(details,'summary','',say('자료 출처 · 계산 방법과 한계','Sources, method and limits','出典・計算方法と限界')+'   ·   ©swisstopo  /  PTZcalDB')
    add(details,'p','',say(
      '2023년 8월 21일 AXIS M5525-E로 서로 다른 시각에 촬영한 사진 35장입니다. 회전은 저장된 방향 사이를 이동합니다. 줌 전환 시 같은 방향이 없으면 가장 가까운 사진을 보여 줍니다. 사진 위의 점은 모델이 예측한 위치입니다.',
      '35 separate AXIS M5525-E photos taken on 21 August 2023. Pan steps between recorded orientations. Zoom shows the nearest heading available at that setting. Image marks are projections of model points.',
      '2023年8月21日にAXIS M5525-Eで撮影した35枚の写真です。記録した方向を順に表示します。同じ向きの写真がない場合、ズーム時には最も近い方向へ移ります。点はモデルを写真に投影したものです。'))
    add(details,'p','',say(
      '건물 228개에서 지표면 자료와 높이가 비슷한 지붕을 골라 1m 위에 141개 기준점을 두었습니다. 카메라 고도는 해발 516.75m로 추정했습니다. 0.5m 표면 모형을 따라 약 40cm마다 시선을 검사합니다. 단면은 세로를 확대해 표시합니다.',
      '141 targets are placed 1 m above representative roofs among 228 solids, excluding large mismatches with the surface survey. Camera elevation is estimated at 516.75 m. Rays sample a 0.5 m surface raster about every 40 cm. Section heights are exaggerated.',
      '228棟のうち地表面モデルと高さが近い屋根を選び、1 m上に141点を設定。カメラ標高を516.75 mと推定し、0.5 mの表層モデルを約40 cm間隔で調べます。断面の縦軸は拡大表示です。'))
    add(details,'p','',say(
      '가까운 구조물의 가림 영역은 사진에서 정해 높이를 바꿔도 같은 위치에 둡니다. 건물·항공사진·지형의 조사 연도가 다릅니다. 수목과 구조물 변화, 렌즈와 설치 오차가 있어 현장 가시성을 보장하지 않습니다.',
      'A fixed image mask approximates the near foreground at all mast heights. Building, aerial and elevation surveys differ in date. Vegetation, construction and mounting uncertainty can change actual visibility.',
      '手前の遮蔽物は高さを変えても写真の同じ範囲に固定します。建物・航空写真・地形の取得時期が異なり、植生や構造物の変化、取付誤差により実際の見通しは異なります。'))
    add(details,'p','',say(
      '광각 9장의 산 능선으로 각도를 맞춘 뒤 별도의 망원 8장에서 확인한 경계 379점의 고도각 차이를 계산했습니다. 산과 하늘을 구분하기 쉬운 구간만 골랐습니다. 사람이나 차량의 위치 오차를 측정한 수치는 아닙니다.',
      'Nine wide photos align the mount. An elevation-angle check uses 379 edges from eight other telephotos in selected, readable skyline regions. This evaluates ridge alignment only. It does not measure object localization.',
      '広角9枚で向きを合わせ、別の望遠8枚から稜線を判別しやすい区間を選び、379点の仰角差を求めました。人物や車両の測位精度は評価していません。'))
    const credits=add(details,'p')
    credits.append(sources(g,t).links)
    add(details,'p','siAttribution','SWISSIMAGE 2023 · swissBUILDINGS3D 3.0 (2020) · swissSURFACE3D Raster 2022 · swissALTI3D 2024 · swissALTIRegio 2026 · ©swisstopo. '+g.credit)

    let raise=0,frame,selected,high,samples,check,current,ridge,span,ink=true,image,items=[]
    let topic=g.frames[first]?.tilt>0?2:first===6?1:0
    let hits=[]
    const cache=new Map()
    stage=new SionStage(view,marks,g,sky,dark,pick)
    btn(mapBtns,'siNear','+',()=>stage.zoom(.77),say('확대','Zoom in','拡大'))
    btn(mapBtns,'siFar','−',()=>stage.zoom(1.3),say('축소','Zoom out','縮小'))
    btn(mapBtns,'siTop',say('위에서','Top','真上'),()=>stage.reset(true))
    btn(mapBtns,'siHome',say('초기화','Home','リセット'),()=>stage.reset())
    playLabel()
    function playLabel(){
      play.textContent=timer?say('정지','Pause','停止'):say('순회','Scan','巡回')
      press(play,Boolean(timer))
    }
    function stop(){clearInterval(timer);timer=0;playLabel()}
    function step(d){setPhoto(nextPreset(g,frame,d))}
    preset.onchange=()=>{stop();setPhoto(g.frames[Number(preset.value)])}
    choose.onchange=()=>pick(Number(choose.value))
    function pick(id){
      stop()
      if(!high&&check.samples[id]?.key==='out'&&current.samples[id]?.key==='out')return
      selected=id;render()
    }
    photo.onclick=e=>{
      const rect=photo.getBoundingClientRect()
      const x=e.clientX-rect.left,y=e.clientY-rect.top
      const id=nearest(hits,x,y,high?30:18)
      if(id!==undefined)pick(id)
    }
    function setPhoto(f,keep){
      frame=f;high=frame.tilt>0
      if(high){topic=2;raise=0}
      else if(topic===2)topic=0
      preset.value=f.id
      check=visibility(g,frame)
      ridge=ridgeLine(g,sky,frame)
      span=angleSpan(g,frame)
      if(high)selected=ridge.reduce((a,p,i)=>Math.abs(p[0]-960)+Math.max(0,p[1]-1040)<Math.abs(ridge[a][0]-960)+Math.max(0,ridge[a][1]-1040)?i:a,0)
      else{
        if(frame.id===7&&keep==null)keep=134
        const targets=check.samples.filter(p=>p.key!=='out')
        const rank=p=>{
          const need=g.terrain.points[p.id][3]
          const score=need>0&&need<=6&&p.key==='cover'?0:p.key==='visible'?1:p.key==='cover'?2:3
          return score*1000+Math.abs(p.uv[0]-960)
        }
        selected=targets.find(p=>p.id===keep)?.id??targets.sort((a,b)=>rank(a)-rank(b))[0].id
      }
      if(!cache.has(f.id)){
        const pic=new Image()
        pic.onload=()=>{if(frame===f&&!ctl.signal.aborted)drawPhoto()}
        pic.src=f.src
        cache.set(f.id,pic)
      }
      image=cache.get(f.id)
      render()
    }
    function metric(i,desc,value){stats[i].desc.textContent=desc;stats[i].value.textContent=value}

    function render(){
      current=high?check:visibility(g,frame,raise)
      samples=current.samples
      panel.dataset.frame=frame.id;panel.dataset.raise=raise
      panel.dataset.high=high
      scenes.forEach((el,i)=>press(el,i===topic))
      zoom.forEach((el,i)=>press(el,i===frame.zoom-1))
      levels.forEach((el,i)=>press(el,i*3===raise))
      heights.hidden=high
      lead.textContent=high?say('사진 속 능선과 지형으로 계산한 노란 선을 맞춰 보세요. 점을 누르면 산까지의 거리가 나옵니다.',
        'Compare the yellow terrain prediction with the skyline. Select a point to measure its range.',
        '写真の稜線と地形から求めた黄色の線を比べ、点を押して山までの距離を確認します。'):
        topic===1?say('1배와 2배를 번갈아 눌러 보세요. 더 크게 보이는 대신 어떤 지점이 화각 밖으로 밀려날까요?',
          'Switch between 1× and 2×. Which roofs drop out of view when you zoom in?',
          '1倍と2倍を切り替えて、拡大するとどの屋根が画角の外に出るか確認しましょう。'):
        say('주황색 점을 고른 뒤 +6 m를 눌러 보세요. 민트색으로 바뀌면 시야가 트인 곳입니다.',
          'Select an orange point and try +6 m. Mint means the raised camera can see past the obstruction.',
          'オレンジの点を選び、+6 mを押します。ミント色に変われば見通せる位置です。')
      mapTitle.textContent=(stage.renderer?'3D':'2D')+' · '+(high?say('계산한 능선','Predicted ridge','推定稜線'):
        (raise?say('높이 +','Mast +','高さ +')+raise+' m':say('기존 높이','As installed','元の高さ')))
      photoTitle.textContent=say('실제 사진','Photo','実写')+' · '+stamp(frame)+(raise?' · +0 m':'')
      const old=items.join(',')
      if(high){
        items=ridge.map((r,i)=>i).filter(i=>i===selected||i%21===0&&ridge[i][1]<1080&&ridge[i][1]>0)
      }else{
        items=samples.filter(p=>p.key!=='out'||check.samples[p.id].key!=='out')
          .sort((a,b)=>(check.samples[a.id].uv?.[0]??a.uv[0])-(check.samples[b.id].uv?.[0]??b.uv[0])).map(p=>p.id)
      }
      if(old!==items.join(',')||choose.dataset.frame!==String(frame.id)){
        choose.dataset.frame=String(frame.id);choose.replaceChildren()
        for(const i of items)add(choose,'option','',high?ridge[i][2].toFixed(1)+'°':label(i)).value=i
      }
      choose.value=String(selected)
      if(high){
        const [,,bearing,range]=ridge[selected]
        const n=g.verification[frame.id]?.length??0
        metric(0,say('선택한 능선까지','Selected range','稜線まで'),km(range))
        metric(1,say('검증 8장 · 고도각 차이 중앙값','8 photos · median angle error','検証8枚・仰角差の中央値'),score.median.toFixed(2)+'°')
        metric(2,say('고도각 차이 90백분위','90th percentile · 379 points','379点の90%以内'),score.p90.toFixed(2)+'°')
        state.textContent=say('방위각 ','Bearing ','方位角 ')+bearing.toFixed(1)+'°'
        action.textContent=n?say('하늘색 점 '+n+'개는 이 사진에서 찾은 경계입니다.',n+' blue points trace the image edge in this photo.','水色の'+n+'点はこの写真から検出した境界です。'):
          say('이 사진은 8장 검증 표본에 포함되지 않습니다.','This photo is outside the eight-photo check.','この写真は検証用の8枚には含まれません。')
      }else{
        const {visible,inside,cover,rim}=current.count
        const p=samples[selected]
        const distance=Math.hypot(p.x,p.z)
        const [,,,need,fraction]=g.terrain.points[selected]
        const snapshot=check.count
        const result=raise?snapshot.visible+' → '+visible:visible+' / '+inside
        metric(0,raise?say('보이는 점 · 기존 → 변경','Clear · before → after','見通せる点・前 → 後'):say('보이는 점 / 화각 안','Clear / in frame','見通せる点 / 画角内'),result)
        metric(1,say('지형·건물 / 근접 가림','Blocked / foreground','地形・建物 / 手前'),cover+' / '+rim)
        metric(2,raise?say('화각 안 · 기존 → 변경','In frame · before → after','画角内・前 → 後'):say('수평 화각','Horizontal field','水平画角'),
          raise?snapshot.inside+' → '+inside:span.toFixed(1)+'°')
        state.textContent=t(status[p.key])+' · '+Math.round(distance)+' m'
        const obstacle=Math.round(fraction*distance)
        action.textContent=p.key==='cover'?say(
          '카메라에서 '+obstacle+'m 앞이 시선을 막습니다.', 'The sightline is blocked '+obstacle+' m from the camera.','カメラから'+obstacle+' m先で遮られます。'):
          p.key==='visible'?check.samples[selected].key==='cover'?say('기존 높이에서는 가렸던 지점입니다.','This point was hidden at the original height.','元の高さでは見えなかった地点です。'):
          say('이 지점까지 시야를 막는 구조물이 없습니다.','The modeled surface stays below the ray.','地表面モデル上で遮るものはありません。'):
          p.key==='rim'?say('사진 앞쪽의 가림 영역입니다. 높이를 바꿔도 같은 영역을 제외합니다.','The same foreground mask is excluded at every height.','手前の遮蔽は高さを変えても同じ範囲を除外します。'):
          say('카메라를 높이면 화면 밖으로 벗어나는 지점입니다.','This point falls outside the lifted view.','高くすると画角の外に出る地点です。')
        if(p.key==='cover'&&need>=6)action.textContent+=' '+say('6m를 높여도 가려집니다.','Still blocked at +6 m.','+6 mでも見えません。')
      }
      drawPhoto();drawSection()
      stage.update({frame,high,samples,selected,raise,ridge,span})
    }
    function drawPhoto(){
      const c=canvasPixels(photo),w=photo.clientWidth,h=photo.clientHeight
      hits=[]
      if(!c||!image.naturalWidth)return
      c.drawImage(image,0,0,w,h)
      const sx=w/1920,sy=h/1080
      if(ink&&high){
        c.beginPath()
        for(const [i,[x,y]] of ridge.entries()){
          if(i===0||Math.abs(ridge[i-1][0]-x)>18)c.moveTo(x*sx,y*sy)
          else c.lineTo(x*sx,y*sy)
          hits.push({x:x*sx,y:y*sy,id:i})
        }
        c.lineWidth=3.5;c.strokeStyle='#17313bdb';c.stroke()
        c.lineWidth=1.8;c.strokeStyle='#fff384';c.stroke()
        for(const [x,y] of g.verification[frame.id]||[]){
          c.fillStyle='#2cf0ff';c.strokeStyle='#153643';c.lineWidth=.65
          c.beginPath();c.arc(x*sx,y*sy,1.85,0,Math.PI*2);c.fill();c.stroke()
        }
        const [x,y,,r]=ridge[selected]
        dot(c,x*sx,y*sy,'#ffef63',true,3.8)
        badge(c,km(r),clamp(x*sx,35,w-35),clamp(y*sy-27,16,h-42))
      }
      if(ink&&!high){
        c.beginPath()
        for(let i=0;i<=300;i++)c.lineTo(i*w/300,lowerLimit(frame,1920*i/300)*sy)
        c.strokeStyle='#f7fdffba';c.setLineDash([4,4]);c.stroke();c.setLineDash([])
        c.lineTo(w,h);c.lineTo(0,h);c.fillStyle='rgba(24,41,55,.47)';c.fill()
        for(const point of check.samples){
          if(point.key==='out')continue
          const [x,y]=point.uv
          hits.push({x:x*sx,y:y*sy,id:point.id})
          if(point.id!==selected)dot(c,x*sx,y*sy,pointColor(point.key))
        }
        const p=check.samples[selected]
        if(p.key!=='out'){
          const x=p.uv[0]*sx,y=p.uv[1]*sy
          dot(c,x,y,pointColor(p.key),true,4.8)
          badge(c,label(p.id),clamp(x,30,w-30),clamp(y-26,16,h-42))
        }
      }
      c.fillStyle='#0d2337ad';c.fillRect(0,h-20,w,20)
      c.font='600 10px system-ui';c.textBaseline='middle';c.fillStyle='#fff'
      c.textAlign='left';c.fillText('PTZcalDB · Gilbert Maître',9,h-10)
      c.textAlign='right';c.fillText('2023.08.21   ·   '+frame.zoom+'×',w-9,h-10)
      photo.dataset.frame=frame.id
    }

    function drawSection(){
      const c=canvasPixels(profile),w=profile.clientWidth,h=profile.clientHeight
      if(!c)return
      const cols=high?relief:sections
      const ray=high?Math.round(ridge[selected][2]*2)%720:0
      const r=high?ridge[selected][3]:Math.hypot(samples[selected].x,samples[selected].z)
      const bins=high?g.relief.r.length:251
      const end=high?Math.min(25800,r*1.34):r
      const step=i=>high?g.relief.r[i]:i*r/(bins-1)
      const heights=Array.from({length:bins},(_,i)=>high?cols[ray*bins+i]/5-480:cols[selected*bins+i]*.01)
      const base=g.origin[2]+raise
      const p=high?null:samples[selected]
      const target=high?base+Math.tan(sky[2*(Math.round(ridge[selected][2]*100)%36000)]*.001*rad)*r:p.h
      const lower=Math.min(0,...heights)-1
      const upper=Math.max(target,base,...heights.filter((v,i)=>step(i)<=end))*1.12+1
      const X=d=>8+(w-16)*d/end
      const Y=v=>h-14-(h-23)*(v-lower)/(upper-lower)
      const muted=dark?'#a2bbc6':'#557383'
      c.setLineDash([3,4]);c.strokeStyle=dark?'#465c6b':'#c7d4d9'
      for(let i=1;i<=3;i++){
        const a=X(end*i/4)
        c.beginPath();c.moveTo(a,5);c.lineTo(a,h-12);c.stroke()
      }
      c.setLineDash([])
      c.beginPath();c.moveTo(8,h-12)
      for(let i=0;i<bins;i++)c.lineTo(X(step(i)),Y(heights[i]))
      c.lineTo(w-8,h-12);c.closePath()
      c.fillStyle=dark?'#405967':'#bed4da';c.fill()
      c.strokeStyle=muted;c.lineWidth=1;c.stroke()
      const tint=p&&p.key!=='visible'?(dark?'#ffab56':'#c04709'):(dark?'#42e6c5':'#007c6b')
      if(raise){
        c.setLineDash([4,3]);c.strokeStyle=muted
        c.beginPath();c.moveTo(X(0),Y(g.origin[2]));c.lineTo(X(r),Y(target));c.stroke()
        c.setLineDash([])
      }
      c.strokeStyle=tint;c.lineWidth=2
      c.beginPath();c.moveTo(X(0),Y(base));c.lineTo(X(r),Y(target));c.stroke()
      dot(c,X(0),Y(base),'#fff',false,3.4);dot(c,X(r),Y(target),tint,false,3.4)
      if(p?.key==='cover'){
        const [,,,,fraction,alt]=g.terrain.points[selected]
        const x=X(r*fraction)
        c.beginPath();c.moveTo(x,Y(alt));c.lineTo(x,Y(lerp(base,target,fraction)))
        c.lineWidth=3;c.stroke()
        dot(c,x,Y(alt),'#ffb266',false,4.1)
      }
      c.fillStyle=muted;c.font='600 10px system-ui';c.textBaseline='middle'
      c.textAlign='left';c.fillText('0 m',8,h-6)
      if(w>190){
        c.textAlign='center'
        for(const f of [.25,.5,.75])c.fillText(high?km(end*f):Math.round(r*f)+' m',X(end*f),h-6)
      }
      c.textAlign='right'
      c.fillText(high?km(end):Math.round(end)+' m',w-8,h-6)
    }
    setPhoto(g.frames[first]??g.frames[7])
    observer=new ResizeObserver(()=>{drawPhoto();drawSection();stage.invalidate()})
    for(const el of [profile,photo,marks])observer.observe(el)
  }
}
