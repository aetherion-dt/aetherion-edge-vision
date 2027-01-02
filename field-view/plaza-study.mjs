import {translate} from './copy.mjs'
import {plaza,assessment,activeKeys,timeAt,tickAt,floorRay} from './plaza.mjs'
import {plazaStage} from './plaza-stage.mjs'
import {filmCache,videoPane,graph} from './plaza-film.mjs'
import {plazaLabels} from './plaza-labels.mjs'
import {rules} from './plaza-style.mjs'
import {clamp,CLEAR} from './sight.mjs'

const modeKeys=['off','fixed','pan']
const viewKeys=['site','path','laser']
const locations={lift:36,ref:140,walk:41,robot:55}
const ports=new WeakSet()

function bars(rows,state,target){
  const type=r=>{
    if(state.key==='robot'){
      if(r.whereA.code===CLEAR)return 1
      return state.mode==='pan'&&r.whereB.code===CLEAR||state.mode==='fixed'&&r.whereFixed.code===CLEAR?2:3
    }
    const p=r.what[state.key]
    return p?(p.episode?2:1):0
  }
  const n=rows.length-1
  target.replaceChildren()
  let left=0,last=type(rows[0])
  for(let i=1;i<=rows.length;i++){
    const next=i>n?0:type(rows[i])
    if(last===next)continue
    if(last){
      const item=document.createElement('span')
      item.className='type'+last
      const start=Math.max(0,left-.5)
      item.style.left=100*start/n+'%'
      item.style.width=100*(Math.min(n,i-.5)-start)/n+'%'
      target.append(item)
    }
    left=i;last=next
  }
}

export function plazaStudy(d,{lang='en',dark=false,subject,view,mode,at,close}={}){
  if(ports.has(document))return
  const model=plaza(d),{rows}=model,total=rows.length-1
  const stats=assessment(model)
  const t=translate(lang),w=(ko,en,ja,...args)=>t([ko,en,ja],...args)
  const {title,intro,names,labels,methods}=plazaLabels(w)
  const unit=w('초',' s','秒')
  const secs=(n,b=1)=>n.toFixed(b)+unit
  const school=w('모의','Sim','仮想')
  const gap=w('위치 미확인','Position unknown','位置不明')
  const begin=w('처음부터','From start','最初から')
  const caption=w('경과 시간','Elapsed','経過')
  const space=w('현장 3D','Site 3D','現場3D')
  const ruler=w('지면 변위','Ground shift','地面上の変位')
  const ptz=w('회전 추적','Pan & track','追尾')
  const studio=w('입구 광장','Entrance plaza','入口広場')
  const host=document.createElement('div')
  host.id='plazaStudy'
  host.lang=lang
  if(dark)host.dataset.dark='yes'
  const dom=host.attachShadow({mode:'open'})
  const $=id=>dom.getElementById(id)
  const on=(id,fn)=>$(id).addEventListener('click',fn)
  const text=(id,val)=>{if($(id).textContent!==val)$(id).textContent=val}
  const press=(id,ok)=>$(id).setAttribute('aria-pressed',String(ok))
  const controls=(keys,fn)=>{
    for(const k of keys)on(k,()=>fn(k))
    return k=>{for(const item of keys)press(item,item===k)}
  }
  const key=activeKeys.includes(subject)?subject:'lift'
  const initial=Number.isFinite(at)?tickAt(d,at):locations[key]
  const state={key,i:initial,view:viewKeys.includes(view)?view:'site',mode:modeKeys.includes(mode)?mode:'fixed',
    zoom:false,heat:false,beam:true,playing:false,pin:null,pointer:null}
  const menu=activeKeys.map(k=>`<button id="${k}">${names[k]}${k==='robot'?' <small>'+school+'</small>':''}</button>`).join('')
  const row=(name,title)=>`<div class="quant"><div class="value"><span id="l${name}">${title}</span><strong id="v${name}">—</strong></div><canvas class="graph" id="g${name}" aria-hidden="true"></canvas></div>`
  dom.innerHTML=`<style>${rules}</style>
  <dialog id="viewer" aria-labelledby="title">
    <header>
      <div><div class="kicker">${w('독일 도르트문트','Dortmund, Germany','ドイツ・ドルトムント')} · JB3D · ${secs(rows.at(-1).time,0)}</div><h1 id="title" tabindex="-1" autofocus>${title[key]}</h1></div>
      <div class="tabs" id="choose" role="group" aria-label="${w('대상 선택','Choose a subject','対象を選択')}">${menu}</div>
      <button id="close" aria-label="${w('닫기','Close','閉じる')}">×</button>
    </header>
    <div class="panels">
      <section class="stage">
        <div class="head"><b id="sourceHead">A · ${w('드론 영상','Drone film','ドローン映像')}<small id="frame"></small></b>
          <button id="crop" aria-pressed="false">2.2×</button>
        </div>
        <div class="screen" id="filmPane">
          <canvas id="raster" role="img" aria-label="${w('지점을 누르면 대응하는 3D 위치가 표시됩니다','Tap to place a 3D marker','タップした位置を3Dで表示')}"></canvas>
          <span id="notSeen" hidden></span><span id="notice" hidden></span>
        </div>
        ${row('Left',w('화면 이동','On screen','画面内の移動'))}
      </section>
      <section class="stage">
        <div class="head"><b id="sceneHead">${studio}</b>
         <div class="tabs">
          <button id="site">${space}</button>
          <button id="path">${w('비행 경로','Flight path','飛行経路')}</button>
          <button id="laser">${w('라이다','LiDAR','LiDAR')}</button>
         </div>
        </div>
        <div class="screen" id="modelPane">
          <canvas tabindex="0" id="spatial" aria-label="${t('canvasLabel')}"></canvas>
          <div id="annotations"></div>
          <span id="surveyInfo" hidden></span>
          <div class="tools">
            <button id="near" aria-label="${w('확대','Zoom in','拡大')}">＋</button>
            <button id="far" aria-label="${w('축소','Zoom out','縮小')}">−</button>
            <button id="home" aria-label="${w('시점 복원','Reset view','視点を戻す')}">↺</button>
          </div>
        </div>
        ${row('Right',ruler)}
      </section>
    </div>
    <div id="pointLine" hidden><span id="position"></span><button id="clear">${w('지우기','Clear','消去')}</button></div>
    <div id="legend" hidden>
      ${['A','B','A + B',w('사각지대','Blind','死角')].map((label,i)=>`<span id="leg${i}"><i style="background:${['#198779','#2774ee','#574dc6','#ee7639'][i]}"></i>${label}</span>`).join('')}
      <span id="rig"></span>
    </div>
    <div class="time">
      <button id="toggle"></button><span id="clock"><b id="now"></b><small>${caption}</small></span>
      <div class="line"><div class="track" id="zones"></div><i id="cursor"></i>
        <input type="range" id="positionTime" min="0" max="${total}" step="1" value="${initial}" aria-label="${caption}">
      </div>
      <div class="tabs">
        <button id="prev" aria-label="${w('이전 표본','Previous sample','前の標本')}">‹</button>
        <button id="next" aria-label="${w('다음 표본','Next sample','次の標本')}">›</button>
      </div>
    </div>
    <div class="status" id="explain">
      <div><div id="call"></div><p id="detail"></p></div>
      <div id="jump"></div>
      <div id="drive" hidden>
        <button id="off">${w('드론만','A only','Aのみ')}</button>
        <button id="fixed">B · ${w('고정','Fixed','固定')}</button>
        <button id="pan">B · ${ptz}</button>
      </div>
    </div>
    <footer>
      <details id="panel"><summary>${w('측정 방법과 한계','Measurement notes','測定方法と限界')}</summary>
        <section>${methods.map(([h,p])=>`<div><h3>${h}</h3><p>${p}</p></div>`).join('')}</section>
        <p class="meta">JB3D · Entrance_II · © Max Hermann, Dennis Böhmer, Stefan Hinz, Martin Weinmann (2026).
        <a href="https://github.com/JB3D-Dataset/Multi-View-Stereo/blob/main/Translation_correction/README.md" target="_blank" rel="noopener noreferrer">${w('좌표 보정','Coordinate correction','座標補正')} ↗</a></p>
      </details>
      <span id="gesture">${w('영상을 누르면 위치 표시 · 3D를 드래그하면 회전','Tap film to mark a point · Drag to orbit','映像をタップして位置を表示 · ドラッグで回転')}</span>
      <span id="citation"><a href="https://zenodo.org/records/22787920" target="_blank" rel="noopener noreferrer">JB3D · Hermann et al.</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></span>
    </footer>
  </dialog>`
  ports.add(document)
  document.body.append(host)
  const dialog=$('viewer')
  const store=filmCache(d)
  let closed=false,frame=0,epoch=0,seq=0,img=null,last=null,chartKey=null
  const mark=items=>{
    const panel=$('annotations')
    const keep=[]
    for(const [id,x,y]of items){
      let node=panel.querySelector('[data-name="'+id+'"]')
      if(!node){
        node=document.createElement('span')
        node.dataset.name=id
        node.textContent=id==='+'?w('선택 지점','Marker','指定点'):id
        node.className='pin'+(id==='B'||id==='R01'?' blue':id==='+'?' pick':'')
        panel.append(node)
      }
      keep.push(node)
      node.style.left=x+'px';node.style.top=Math.max(y,36)+'px'
    }
    for(const node of [...panel.children])if(!keep.includes(node))node.remove()
  }
  dialog.showModal()
  const stage=plazaStage($('spatial'),model,dark,mark)
  const pane=videoPane($('raster'),d,place)
  if(stage.flat){
    $('path').hidden=$('laser').hidden=true
    state.view='site'
    text('site',w('평면도','Plan','平面図'))
  }
  function clean(){
    if(closed)return
    closed=true;seq++
    cancelAnimationFrame(frame)
    stage.dispose()
    pane.dispose()
    store.clear()
    observer.disconnect()
    host.remove()
    ports.delete(document)
    document.removeEventListener('visibilitychange',background)
    close?.()
  }
  function clear(){
    state.pin=null;state.pointer=null
    $('pointLine').hidden=true
  }
  function place(uv){
    pause()
    if(last==null)return
    const row=rows[last]
    const p=floorRay(d,row.a,row.scene,uv)
    if(state.view==='laser'){state.view='site';visual('site')}
    state.pin=p;state.pointer=uv
    $('pointLine').hidden=false
    const coord=n=>n.toFixed(1).replace('-','−')
    text('position',p?(labels[p.hit]??'')+' · '+w('광장 중심 기준','From plaza centre','広場中心から')+'  E '+coord(p.x)+' m  ·  N '+coord(-p.z)+' m  ·  '+w('추정','estimate','推定'):
      w('이 지점은 3D 모델 범위를 벗어납니다.','This point is outside the model.','3Dモデルの範囲外です。'))
    draw()
  }
  function pause(){
    state.playing=false
    cancelAnimationFrame(frame)
    controlsText()
  }
  function background(){if(document.hidden)pause()}
  function controlsText(){
    text('toggle',state.playing?w('Ⅱ 정지','Ⅱ Pause','Ⅱ 停止'):state.i===total?w('↻ 다시','↻ Replay','↻ 再生'):w('▶ 재생','▶ Play','▶ 再生'))
    $('prev').disabled=state.i===0
    $('next').disabled=state.i===total
  }
  const visual=controls(viewKeys,k=>{
    clear();state.view=k;visual(k)
    if(k==='laser')pause()
    draw()
  })
  const cameraMode=controls(modeKeys,k=>{
    state.mode=k;cameraMode(k);bars(rows,state,$('zones'))
    if(state.view==='laser'){state.view='site';visual('site')}
    draw()
  })
  const choices=controls(activeKeys,k=>{
    const changed=k!==state.key
    clear();pause()
    state.key=k;state.view='site'
    if(changed)state.zoom=false
    choose()
    seek(locations[k])
  })
  function choose(){
    const k=state.key
    choices(k);visual(state.view);cameraMode(state.mode)
    text('title',title[k])
    press('crop',state.zoom)
    const robot=k==='robot'
    $('jump').hidden=robot
    $('drive').hidden=!robot
    $('crop').hidden=robot
    bars(rows,state,$('zones'))
    const jump={
      lift:[[56,w('가려질 때','At the gap','隠れる時')],[110,w('다시 보일 때','Reappearance','再登場')],[0,begin]],
      ref:[[0,begin],[140,w('마지막 장면','Last frame','最終フレーム')]],
      walk:[[20,w('첫 관측','First fix','観測開始')],[79,w('마지막 관측','Last fix','観測終了')]]
    }
    $('jump').replaceChildren()
    for(const [i,label]of jump[k]||[]){
      const button=document.createElement('button')
      button.textContent=label;button.dataset.tick=i
      button.onclick=()=>{
        if(state.view==='laser'){state.view='site';visual('site')}
        seek(i)
      }
      $('jump').append(button)
    }
  }

  function notice(row){
    const {key,view,mode}=state,p=row.what[key]
    const robot=key==='robot'
    $('notSeen').hidden=!!p
    $('notice').hidden=!robot
    $('surveyInfo').hidden=view!=='laser'&&view!=='path'
    $('legend').hidden=!robot||view==='laser'
    $('leg1').hidden=$('leg2').hidden=mode==='off'
    text('notSeen',key==='lift'?gap:w('관측 구간 밖','Outside the observed interval','観測区間外'))
    text('notice',w('영상에 없는 가상 로봇입니다.','The robot is a simulation.','ロボットは仮想です。'))
    let tone='',lead='',help=intro[key]
    if(key==='lift'){
      if(!p){
        tone='gap'
        lead=w('추적 중단 · 지붕이 잎에 가려졌습니다.','Track stopped · leaves covered the cab.','追跡停止 · 屋根が葉に隠れました。')
        help=w('빗금 구간의 위치는 비워 뒀습니다. 다시 보이는 곳에서 새 경로 F02가 시작됩니다.',
          'The striped interval has no position. A separate track, F02, starts when the roof returns.',
          '斜線部の位置は不明です。再び見えた時点から別の軌跡 F02 が始まります。')
      }else if(p.episode===1){
        lead=w('F02 · 새 경로의 시작점부터 다시 계산합니다.','F02 · A new origin after the gap.','F02 · 新しい始点から計算します。')
        help=w('F01과 같은 지게차인지는 확정할 수 없습니다. 영상에서 지점을 누르면 3D 위치를 확인할 수 있습니다.',
          'There is no verified link to F01. Tap a point in the film to check its 3D position.',
          'F01と同じ車両かは未確認です。映像をタップすると3Dで確認できます。')
      }else{
        lead=w('F01 · 카메라가 움직인 만큼을 보정한 경로','F01 · Camera motion compensated','F01 · カメラの動きを補正した軌跡')
      }
    }else if(key==='ref'){
      lead=w('주황색 통은 제자리에 있습니다.','The orange bin stayed put.','オレンジ色のごみ箱は静止しています。')
      if(row.i===total)help=w('드론이 95.7m 이동했습니다. 화면에서는 329px 움직였지만 지면의 위치 차이는 11cm입니다.',
        'The drone travelled 95.7 m. The bin shifted 329 px in the frame and only 11 cm on the ground estimate.',
        'ドローンは95.7m移動。ごみ箱は画面で329px移りましたが、地面上の位置のずれは11cmです。')
    }else if(key==='walk'){
      lead=p?w('P01 · 발밑의 위치를 추정합니다.','P01 · Estimated foot position','P01 · 足元の位置を推定'):gap
      if(!p){
        tone='gap'
        help=w('2.0~7.9초에 확인한 60장만 표시합니다. 첫 관측으로 이동해 재생하세요.',
          'Only 60 images from 2.0 to 7.9 s are included. Choose First fix to replay.',
          '2.0〜7.9秒の60枚のみを使用しています。観測開始を選んで再生してください。')
      }
    }else{
      const a=row.whereA.code===CLEAR
      const b=mode!=='off'&&(mode==='pan'?row.whereB:row.whereFixed).code===CLEAR
      const lens=mode==='pan'?row.b:row.fix
      text('rig',mode==='off'?w('지상 46cm','46 cm above ground','地上46cm'):
        w('B · 방위 {0}° · 아래 {1}° · 지상 46cm','B · bearing {0}° · down {1}° · 46 cm plane','B · 方位 {0}° · 俯角 {1}° · 地上46cm',Math.round(lens.yaw),Math.round(lens.tilt)))
      tone=!a&&!b?'gap':'b'
      lead=!a&&!b?w('나무 뒤로 지나며 시야에서 벗어났습니다.','The tree hides the route.','木の陰に入りました。'):
        !a?w('B만 이 구간을 볼 수 있습니다.','Only B can see this section.','この区間はBだけに映ります。'):
        b?w('두 카메라가 경로를 봅니다.','Both cameras cover the route.','両方のカメラから見えます。'):
        w('드론에서 경로가 보입니다.','The drone covers this point.','ドローンから見えます。')
      if(mode==='pan')help=w('0.30초 전 위치를 받아 좌우 초당 30° 이내로 회전합니다. 이 경로에서 두 카메라가 모두 놓친 시간은 0초입니다.',
        'B turns at up to 30°/s with a 0.30 s delay. Together the cameras cover this simulated route.',
        '0.30秒前の位置を基に毎秒最大30°で追尾。今回は両方の死角になる区間がありません。')
      else if(a)help=w('4.4~6.6초에 나무가 드론의 시야를 가립니다. B를 고정했을 때와 회전할 때를 비교하세요.',
        'A tree obstructs the drone at 4.4–6.6 s. Compare fixed B with tracking.',
        '4.4〜6.6秒は木でドローンの死角に。Bの固定と追尾を比べます。')
    }
    if(view==='laser'){
      tone=''
      text('surveyInfo',w('별도 시점의 측량 · 122,888점','Separate scan · 122,888 points','別時点の測量 · 122,888点'))
      lead=w('같은 광장, 다른 시점의 라이다 기록','Same plaza, different survey time','同じ広場、別の時点の測量')
      help=w('흰 차량의 위치가 영상과 다릅니다. 측량 보기에는 움직이는 대상을 합성하지 않았습니다.',
        'Parked vans differ between captures. Moving objects are hidden in this survey view.',
        '白い車の位置は映像と異なります。測量ビューに移動物体は重ねていません。')
    }else if(view==='path'){
      text('surveyInfo',w('드론 이동 {0}m','Flight {0} m','飛行距離 {0}m',row.travel.toFixed(1)))
      help=w('녹색 선은 비행 경로입니다. 반투명 영역은 왼쪽 영상에 해당하는 시야의 일부입니다. 드론 아이콘은 확대했습니다.',
        'The green line follows the flight. The cone shows part of the cropped view. The aircraft icon is enlarged.',
        '緑の線は飛行経路です。半透明の部分は左の映像の視野の一部です。機体は拡大表示です。')
    }
    $('explain').dataset.tone=tone
    text('call',lead);text('detail',help)
  }
  function metric(row){
    const k=state.key
    const robot=k==='robot'
    if(chartKey!==k){
      text('lLeft',robot?w('드론 사각 시간','A blind time','Aの死角時間'):w('화면 이동','On screen','画面内の移動'))
      text('lRight',robot?w('최종 사각 시간','Time unseen','死角の合計'):ruler)
      chartKey=k
    }
    const q=row.what[k]
    const unknown='—'
    text('vLeft',robot?secs(stats.lost):q?Math.round(q.px)+' px':unknown)
    text('vRight',robot?secs(state.mode==='pan'?stats.follow:state.mode==='fixed'?stats.fixed:stats.lost):
      q?q.m.toFixed(2)+' m':unknown)
    const a=rows.map(r=>robot?Number(r.whereA.code!==CLEAR):r.what[k]?.px)
    const b=rows.map((r,i)=>robot?a[i]*Number(state.mode==='off'||(state.mode==='pan'?r.whereB:r.whereFixed).code!==CLEAR):r.what[k]?.m)
    const top=v=>Math.max(...v.filter(Number.isFinite))
    graph($('gLeft'),a,row.i,top(a),dark?'#95b7fe':'#3a66c5')
    graph($('gRight'),b,row.i,top(b),dark?'#67cbb7':'#048774')
  }
  function draw(){
    if(last===null||closed)return
    const row=rows[last]
    const {i}=row
    text('frame','4K · '+w('프레임 {0}','Frame {0}','フレーム {0}',d.fromFrame+i*d.stride))
    $('cursor').style.left=`calc(${i*100/total}% + ${6-12*i/total}px)`
    $('positionTime').value=i
    $('positionTime').setAttribute('aria-valuetext',secs(row.time,2))
    text('now',secs(row.time))
    controlsText()
    metric(row);notice(row)
    pane.paint(img,row,state)
    stage.paint(row,state)
  }
  async function setFrame(i){
    const task=++seq
    const n=clamp(i,0,total)
    state.i=n
    let next
    try{
      next=await store.at(n)
    }catch{
      if(seq!==task||closed)return
      pause()
      text('call',w('이 프레임을 열 수 없습니다.','Frame unavailable.','このフレームは開けません。'))
      return
    }
    if(closed||seq!==task)return
    img=next;last=n
    draw()
  }
  function seek(i){pause();clear();setFrame(i)}
  function step(tick){
    if(!state.playing||closed)return
    const n=tickAt(d,Math.max(0,tick-epoch)/1000)
    if(n!==state.i)setFrame(n)
    if(n>=total){pause();return}
    frame=requestAnimationFrame(step)
  }
  function play(){
    if(state.playing){pause();return}
    if(state.view==='laser'){state.view='site';visual('site')}
    clear()
    let i=state.i===total?0:state.i
    if(state.key==='walk'&&(i<20||i>=79))i=20
    state.playing=true
    epoch=performance.now()-timeAt(d,i)*1000
    setFrame(i)
    controlsText()
    frame=requestAnimationFrame(step)
  }
  function keydown(e){
    e.stopPropagation()
    if(e.key===' '&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='SUMMARY'){
      e.preventDefault()
      play()
    }
    if(e.target===$('spatial')||e.target===$('positionTime'))return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();seek(state.i+(e.key==='ArrowRight'?1:-1))
    }
  }
  on('home',()=>stage.reset())
  on('near',()=>stage.zoom(.8));on('far',()=>stage.zoom(1.25))
  on('toggle',play)
  on('clear',()=>{clear();draw()})
  on('crop',()=>{
    state.zoom=!state.zoom
    press('crop',state.zoom)
    draw()
  })
  $('raster').title=w('영상의 지점을 누르면 3D 위치가 표시됩니다','Tap the image to check a 3D point','映像をタップして3D位置を確認')
  $('crop').setAttribute('aria-label',w('영상 2.2배 확대','Magnify the film 2.2×','映像を2.2倍に拡大'))
  on('prev',()=>seek(state.i-1));on('next',()=>seek(state.i+1))
  on('close',()=>dialog.close())
  $('positionTime').addEventListener('input',e=>seek(Number(e.target.value)))
  $('positionTime').addEventListener('pointerdown',pause)
  dialog.addEventListener('keydown',keydown)
  dialog.addEventListener('close',clean,{once:true})
  document.addEventListener('visibilitychange',background)
  const observer=new ResizeObserver(()=>{if(last!=null&&!closed)metric(rows[last])})
  observer.observe($('filmPane'))
  choose()
  setFrame(state.i)
  return {close:()=>dialog.close()}
}
