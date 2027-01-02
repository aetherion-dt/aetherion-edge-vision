import {dialog} from './details.mjs'
import {$,frameAt} from './film.mjs'
import {Stage} from './stage.mjs'
import {imageReplay,measurePixels,seedFrame,w,h,step} from './image-replay.mjs'
import {luminance} from './pixel-track.mjs'
import {clamp} from './sight.mjs'

function add(root,tag,cls,value){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(value)el.textContent=value
  root.append(el)
  return el
}
const seconds=j=>((j+seedFrame)*step).toFixed(2)+' s'
const aqua='#6bffde',orange='#ffb84b'
function tag(c,label,x,y,colour,width){
  c.font='bold 12px system-ui'
  const w=c.measureText(label).width+11
  x=clamp(x-w/2,4,width-w-4)
  c.fillStyle=colour;c.beginPath();c.roundRect(x,y,w,19,4);c.fill()
  c.fillStyle='#112230';c.textBaseline='middle';c.fillText(label,x+5,y+10)
}

export function streetStudy(scene,selected,dark,t,onReturn){
  const say=(...v)=>t(v)
  const modal=$('info')
  const panel=add(dialog(t('pixelTitle')),'div','pxStudy')
  const data=imageReplay(scene)
  const {model,frames,rows}=data
  const end=scene.clip.A.length-1-seedFrame
  const ids=Array.from(model.targets.keys())
  let current=-1,focus=ids.includes(selected)?selected:'C02'
  let playing=false,working=false,closed=false,wanted=0
  let currentPhoto,clock=0,anim=0,goTo=0,world,wide=false
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const decode=canvas.getContext('2d',{willReadFrequently:true})
  const gray=new Uint8Array(w*h)
  const lead=add(panel,'p','pxLead',say(
    '4.00초에 지정한 차 네 대를 영상의 밝기와 움직임으로 추적합니다. 고가도로 아래로 들어간 차의 표시에 주목하세요.',
    'Track four cars from their positions at 4.00 s using image contrast and motion. Watch the marker at the underpass.',
    '4.00秒で指定した4台を明暗と動きから追います。高架の下に入る車の印に注目してください。'))
  const main=add(panel,'div','pxMain')
  const left=add(main,'div','pxBox')
  const video=add(left,'canvas','pxFilm')
  video.setAttribute('aria-label',say('드론 영상 속 차량 선택','Select a car in the drone footage','ドローン映像で車を選択'))
  const ctlLeft=add(left,'div','pxTools')
  add(ctlLeft,'strong','',say('드론 영상','Drone footage','ドローン映像'))
  const scale=add(ctlLeft,'button')
  const right=add(main,'div','pxBox')
  const screen=add(right,'canvas')
  const view=add(right,'div','pxViewport')
  view.setAttribute('aria-label',say('도로 위 위치 추정 · 드래그로 회전','Estimated position · drag to orbit','道路の推定位置・ドラッグで回転'))
  view.tabIndex=0
  const label=add(right,'span','pxPin')
  const second=add(right,'span','pxPin pxOther')
  second.hidden=true
  label.hidden=true
  const ctlRight=add(right,'div','pxTools')
  const type=add(ctlRight,'strong')
  const reset=add(ctlRight,'button')
  const tools=add(right,'div','pxZoom')
  const zin=add(tools,'button','','＋'),zout=add(tools,'button','','−')
  zin.setAttribute('aria-label',say('확대','Zoom in','拡大'))
  zout.setAttribute('aria-label',say('축소','Zoom out','縮小'))
  const row=add(panel,'div','pxPlayback')
  const play=add(row,'button','go')
  const time=add(row,'output')
  time.setAttribute('aria-live','off')
  const range=add(row,'input')
  range.type='range';range.min=0;range.max=end;range.step=1;range.value=0
  range.setAttribute('aria-label',say('촬영 시각','Clip time','映像の時刻'))
  const slow=add(row,'button','','0.5×')
  slow.setAttribute('aria-pressed','false')
  const subject=add(panel,'div','pxTargets')
  const picks=ids.map(id=>{
    const b=add(subject,'button')
    add(b,'strong','',id);add(b,'span')
    b.onclick=()=>select(id)
    return b
  })
  const blurb=add(panel,'div','pxInsight')
  const headline=add(blurb,'b')
  const caption=add(blurb,'span')
  const jump=add(panel,'div','pxLinks')
  const links=[
    [0,say('처음','Start','開始'),'C02'],
    [21,say('나란히 주행','Side by side','並走'),'C02'],
    [45,say('가림','Occlusion','遮蔽'),'C01'],
    [68,say('재등장 후보','Possible return','再出現候補'),'C01']
  ].map(([i,name,id])=>{
    const b=add(jump,'button','',name)
    b.onclick=()=>{pause();focus=id;goTo=1;request(i)}
    return [b,i]
  })
  const back=add(jump,'button','go',say('같은 시각 비교','Compare in 3D','同じ時刻を比較'))
  const note=add(panel,'details','pxDetails')
  const result=add(note,'summary')
  const score=add(note,'p')
  add(note,'p','',say(
    '첫 위치 이후에는 촬영 순서대로 832 × 468 영상을 읽습니다. 직전의 이동과 주변 밝기 패턴으로 다음 위치를 찾습니다. 모습이 크게 달라지거나 두 대가 같은 지점에 겹치면 연결을 멈춥니다.',
    'After seeding, 832 × 468 images are read in sequence. Recent movement and the local intensity pattern predict the next patch. A large appearance change or a shared peak stops a track.',
    '指定後は832 × 468の映像を順に読み、直前の移動と周囲の明暗から次の位置を探します。見た目が大きく変わった時や同じ位置に重なった時は追跡を止めます。'))
  add(note,'p','',say(
    '3D 위치는 복원한 카메라와 미리 지정한 고가도로를 기준으로 추정합니다. 화면의 차이를 비교할 때만 나머지 수동 표식을 사용합니다. 같은 영상에서 조정해 본 수치로, 현장 측정이나 다른 도로의 성능 평가에 쓸 수 없습니다.',
    'The recovered camera and an assigned deck constrain the 3D estimate. Later image marks are used for comparison only. The method was tuned on this sequence. These differences cannot measure 3D accuracy or performance on other roads.',
    '復元したカメラと指定済みの高架から3D位置を推定します。以降の手動の印は比較専用です。この映像で調整した結果であり、実測精度や別の道路での性能を示すものではありません。'))
  add(note,'p','pxCredit','Sea Cow · Jane M. Byrne Interchange Traffic · CC BY-SA 4.0 · © OpenStreetMap contributors')
  const state={reference:true,route:true,dual:false,heat:false,cloud:false,inspect:true,detailScale:67,dark}
  const stage=new Stage(screen,view,queue,select)
  stage.sceneFor(model,dark)
  if(stage.orbit){
    stage.orbit.minDistance=12
    stage.orbit.addEventListener('start',()=>{follow=false})
  }
  type.textContent=stage.flat?say('평면도','Plan','平面図'):say('3D 추정','3D estimate','3D推定')
  reset.hidden=!!stage.flat
  let follow=true
  function track(close=true){
    follow=close
    const item=world?.byId.get(focus)
    if(stage.flat)return
    if(close&&item){stage.focus(item);stage.zoom(2.6)}
    else if(close){
      const last=model.targets.get(focus).samples.findLast(p=>p[0]<=world.t)
      if(last){
        const seen=model.at(last[0],{}).byId.get(focus)
        stage.focus(seen);stage.zoom(2.6)
      }
    }else stage.reset()
  }
  function select(id){
    if(!world||!ids.includes(id))return
    focus=id;track();queue()
  }
  function queue(){
    if(closed||anim)return
    anim=requestAnimationFrame(render)
  }
  let hit=[]
  function film(){
    const cw=left.clientWidth,ch=left.clientHeight
    if(!cw||!ch)return
    const zoom=Math.min(2,devicePixelRatio||1)
    const c=video.getContext('2d')
    video.width=Math.round(cw*zoom);video.height=Math.round(ch*zoom)
    c.scale(zoom,zoom)
    c.fillStyle='#071722';c.fillRect(0,0,cw,ch)
    const found=frames[current]
    // An independently marked candidate can be inspected after the gap.
    // It never re-enters the appearance model or the estimated road positions.
    const ghost=focus==='C01'&&!found[focus]?.sample&&scene.marks[current+seedFrame][focus]
    let k=Math.min(cw/w,ch/h),x=w/2,y=h/2
    if(!wide){
      const pos=model.targets.get(focus).samples.findLastIndex(r=>r[0]<=world.t)
      const target=found[focus]?.sample?found[focus]:frames[Math.max(0,pos)][focus]
      if(target?.sample){
        k=Math.min(cw/100,ch/70)
        x=target.x;y=target.y
        if(ghost){x=ghost[0]*w/1280;y=ghost[1]*h/720}
      }
    }
    const lx=cw/2-x*k,ly=ch/2-y*k
    c.drawImage(currentPhoto,lx,ly,k*w,k*h)
    hit=[]
    const sorted=ids.filter(id=>found[id]?.sample).sort((a,b)=>Number(a===focus)-Number(b===focus))
    for(const id of sorted){
      const {x,y}=found[id],u=lx+x*k,v=ly+y*k
      if(u<0||v<0||u>cw||v>ch||id!==focus&&v<41)continue
      const active=id===focus
      const d=Math.max(6,k*4.8)
      const col=active?orange:aqua
      const tail=frames.slice(Math.max(0,current-9),current+1).map(f=>f[id]).filter(p=>p?.sample)
      c.beginPath()
      for(const p of tail)c.lineTo(lx+p.x*k,ly+p.y*k)
      c.strokeStyle=col;c.lineWidth=1.5;c.stroke()
      c.beginPath();c.arc(u,v,d,0,Math.PI*2);c.lineWidth=3.5;c.strokeStyle='#0a212699';c.stroke()
      c.lineWidth=1.9;c.strokeStyle=col;c.stroke()
      if(active||!wide){
        const below=id==='C04'||id==='C03'
        const yy=below?v+d+4:v-d-22
        if(yy>(u<106||u>cw-105?37:1)&&yy+19<ch)tag(c,id,u,yy,col,cw)
      }
      hit.push({x:u,y:v,id})
    }
    if(ghost){
      const u=lx+ghost[0]*w/1280*k,v=ly+ghost[1]*h/720*k
      const r=Math.max(10,k*6)
      c.beginPath();c.arc(u,v,r,0,Math.PI*2)
      c.save();c.strokeStyle='#ffd17f';c.setLineDash([5,4]);c.lineWidth=2;c.stroke();c.restore()
      tag(c,say('수동 표시 · 후보 ?','Marked candidate ?','手動の候補点 ?'),u,Math.max(36,v-r-23),'#ffdb8a',cw)
    }else if(!found[focus]?.sample){
      const text=focus+' · '+say('추적 멈춤','Track stopped','追跡停止')
      c.font='bold 12px system-ui'
      tag(c,text,cw/2,ch-31,orange,cw)
    }
  }

  function text(){
    const at=current>=0?current:0
    const now=frames[at]
    time.textContent=seconds(at)
    range.value=at;range.setAttribute('aria-valuetext',time.textContent)
    scale.textContent=wide?say('차량 확대','Zoom in','拡大'):say('전체 영상','Full frame','全体')
    reset.textContent=follow?say('전체 도로','All roads','全道路'):say('차량 따라가기','Follow car','車を追う')
    back.disabled=current<0
    play.textContent=playing?say('Ⅱ 일시정지','Ⅱ Pause','Ⅱ 停止'):
      at===end?say('↻ 다시 보기','↻ Replay','↻ 再生'):at===0?say('▶ 추적 시작','▶ Track','▶ 追跡開始'):say('▶ 재생','▶ Play','▶ 再生')
    if(!now)return
    for(const [b,i]of links)b.setAttribute('aria-pressed',String(i===current))
    picks.forEach((b,i)=>{
      const id=ids[i]
      b.setAttribute('aria-pressed',String(id===focus))
      const good=now[id]?.sample
      b.dataset.ok=good?'yes':'no'
      b.lastChild.textContent=!good?say('멈춤','Stopped','停止'):
        current===0?say('시작점','Seed','開始点'):say('추적 중','Tracking','追跡中')
    })
    const showGap=!now[focus]?.sample
    blurb.dataset.kind=showGap?'hold':'on'
    headline.textContent=showGap?focus+' · '+say('추적을 멈췄습니다','Track stopped','追跡停止'):
      !current?say('첫 화면에서 출발합니다','Starting positions only','最初の位置を指定'):
      focus==='C02'||focus==='C04'?say('두 차를 따로 추적합니다','Tracking each car separately','2台を別々に追跡'):
      focus+' · '+say('영상과 도로의 위치를 연결합니다','Image point mapped to road','画像と道路を対応')
    caption.textContent=showGap?
      current+seedFrame>=97&&focus==='C01'?say(
        '점선은 직접 표시한 후보입니다. 같은 차인지 확인되지 않아 3D 경로에는 연결하지 않았습니다.',
        'The dashed ring is a manual candidate. The 3D track stays stopped because the match is uncertain.',
        '破線は手動で示した候補です。同じ車か確認できないため3Dの軌跡はつなぎません。'):say(
        '차량을 구분하기 어려워 3D 화면에는 마지막으로 확인한 지점만 남겼습니다.',
        'The image changed. The model stops showing the car after the last match.',
        '直前の見た目と一致しないため、3D上の車を推測で動かしません。'):
      focus==='C02'||focus==='C04'?say(
        'C02와 C04가 가까워질 때 차량 번호를 번갈아 눌러 보세요. 주황색 원이 선택한 차입니다.',
        'Switch between C02 and C04 as they draw level. The orange ring follows your selection.',
        'C02とC04が並んだら番号を切り替えてください。オレンジの輪が選んだ車です。'):say(
        '영상의 주황색 원과 도로의 주황색 차량을 비교해 보세요.',
        'Compare the orange ring in the image with the orange car on the road.',
        '映像のオレンジの輪と道路のオレンジの車を見比べてください。')
    const stats=measurePixels(scene,frames,current)
    result.textContent=say('추적 계산과 한계','Tracking method and limits','追跡方法と限界')+' · '+
      (current+1)+' / '+(end+1)+' '+say('프레임','frames','フレーム')
    score.textContent=stats.n?say(
      '수동 표시와 비교한 위치 차이','Distance to image marks','手動の印との差')+
      ' · '+say('중앙값 ','median ','中央値 ')+stats.median.toFixed(1)+' px · P90 '+stats.p90.toFixed(1)+' px · '+
      stats.n+' / '+stats.usable+' '+say('지점 비교','positions compared','地点を比較'):
      say('시작점은 비교에서 제외합니다.','The initial marks are excluded.','開始点は比較から除きます。')
  }
  function render(stamp){
    anim=0
    if(closed)return
    if(playing&&!working){
      if(!clock)clock=stamp
      if(stamp-clock>=step*1000*(slow.getAttribute('aria-pressed')==='true'?2:1)){
        clock=stamp
        if(current>=end)pause()
        else request(current+1)
      }
    }
    if(world){
      const moved=stage.update()
      state.selected=focus
      const out=stage.draw(world,state,null,{rows:rows.get(focus)},[])
      let p=out.focus
      const missing=!world.byId.has(focus)
      if(missing&&!stage.flat){
        const last=model.targets.get(focus).samples.at(-1)
        if(last)p=stage.pin(last[1],last[2],last[4]+1.4,stage.cam)
      }
      const other=focus==='C02'?'C04':focus==='C04'?'C02':null
      const pt=other&&out.objects?.find(q=>q.id===other)
      const lower=!!(p&&pt&&pt.y<p.y-3&&p.y<right.clientHeight-44)
      label.hidden=!p||p.inside===false
      label.classList.toggle('pxDown',lower)
      label.classList.toggle('pxLost',missing)
      if(!label.hidden){
        label.textContent=missing?say('마지막 확인 ','Last seen ','最終確認 ')+
          model.targets.get(focus).samples.at(-1)[0].toFixed(2)+' s':focus
        const edge=missing?66:24
        label.style.left=clamp(p.x,edge,right.clientWidth-edge)+'px'
        label.style.top=clamp(p.y+(lower?17:-17),36,right.clientHeight-6)+'px'
      }
      second.hidden=!pt||!p||pt.x<25||pt.x>right.clientWidth-25||pt.y<29||pt.y>right.clientHeight-43
      if(!second.hidden){
        const below=!lower
        const top=below?pt.y+16:pt.y-14
        second.hidden=!below&&top<((pt.x<88||pt.x>right.clientWidth-110)?63:24)
        second.textContent=other
        second.classList.toggle('pxDown',below)
        second.style.left=pt.x+'px'
        second.style.top=top+'px'
      }
      film()
      if(moved)queue()
    }
    text()
    if(playing)queue()
  }
  function pause(){playing=false;clock=0;queue()}
  async function request(index){
    if(closed)return
    wanted=clamp(index,0,end)
    if(working)return
    working=true
    panel.setAttribute('aria-busy','true')
    try{
      while(wanted!==current&&!closed){
        const j=Math.min(wanted,frames.length)
        const image=new Image()
        image.src=frameAt(scene,0,j+seedFrame)
        await image.decode()
        if(closed)return
        if(image.naturalWidth!==w||image.naturalHeight!==h)throw Error('Unexpected dimensions')
        if(j===frames.length){
          decode.drawImage(image,0,0,w,h)
          luminance(decode.getImageData(0,0,w,h).data,gray)
          data.next(gray)
        }
        if(j===wanted){
          current=j;currentPhoto=image;world=model.at((current+seedFrame)*step,{})
          if(current===end)pause()
        }
      }
      if(closed)return
      if(goTo||current===0){goTo=0;track()}
      queue()
    }catch{
      pause()
      lead.textContent=say('영상을 읽지 못했습니다. 창을 닫고 다시 열어 보세요.',
        'Could not decode this frame. Reopen the viewer to retry.',
        '映像を読み込めません。閉じてからもう一度開いてください。')
    }finally{working=false;panel.removeAttribute('aria-busy')}
  }
  range.oninput=()=>{pause();request(+range.value)}
  play.onclick=()=>{
    if(playing){pause();return}
    if(current===end)request(0)
    playing=true;clock=0;queue()
  }
  slow.onclick=()=>{slow.setAttribute('aria-pressed',String(slow.getAttribute('aria-pressed')!=='true'))}
  video.onclick=e=>{
    const b=video.getBoundingClientRect()
    let distance=27,best
    for(const p of hit){
      const d=Math.hypot(e.clientX-b.left-p.x,e.clientY-b.top-p.y)
      if(d<distance){distance=d;best=p.id}
    }
    if(best)select(best)
  }
  reset.onclick=()=>track(!follow)
  zin.onclick=()=>stage.zoom(1.25)
  zout.onclick=()=>stage.zoom(.8)
  scale.onclick=()=>{wide=!wide;queue()}
  back.onclick=()=>{
    modal.close()
    onReturn(focus,Math.min(scene.duration,(current+seedFrame)*step))
  }
  const hide=()=>{if(document.hidden)pause()}
  document.addEventListener('visibilitychange',hide)
  modal.addEventListener('close',()=>{
    closed=true
    cancelAnimationFrame(anim)
    document.removeEventListener('visibilitychange',hide)
    stage.resizer.disconnect();stage.clear()
    stage.renderer?.dispose();stage.renderer?.forceContextLoss()
    panel.remove()
  },{once:true})
  text()
  request(0)
}
