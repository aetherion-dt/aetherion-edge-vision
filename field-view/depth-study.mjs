import {dialog} from './details.mjs'
import {$} from './film.mjs'
import {clamp} from './sight.mjs'
import {closestPair,decodeDepth,surface,originOf,sampleIndex,colours,columns,rows,projectSamples,raster} from './depth-map.mjs'

function part(type,className,parent,content){
  const n=document.createElement(type)
  n.className=className
  if(content!=null)n.textContent=content
  parent.append(n)
  return n
}
function marker(ctx,[u,v]){
  if(!(u>=0&&u<=1&&v>=0&&v<=1))return
  const x=u*ctx.canvas.width,y=v*ctx.canvas.height
  ctx.beginPath();ctx.arc(x,y,13,0,2*Math.PI)
  ctx.strokeStyle='#102d43';ctx.lineWidth=8;ctx.stroke()
  ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke()
  ctx.fillStyle='#fff';ctx.fillRect(x-2,y-2,4,4)
}
const start=()=>({yaw:-21,pitch:-15,zoom:.9})
export function depthStudy(scene,at,selected,t,jump){
  if(!scene.rangeFrames?.length)return
  const content=dialog(t('depthTitle'))
  const frames=scene.rangeFrames,K=scene.cameras[0].intrinsics
  const ui=part('section','dStudy',content)
  const say=(...words)=>t(words)
  const bar=part('div','dTop',ui)
  const reading=part('div','dReading',bar)
  const value=part('strong','',reading)
  const caption=part('span','',reading)
  const action=(el,words,callback)=>{
    const n=part('button','',el,say(...words))
    n.onclick=callback
    return n
  }
  const toggles=part('div','dModes',bar)
  const heat=action(toggles,['깊이 지도','Depth map','深度マップ'],()=>mode(false))
  const cloud=action(toggles,['3D 돌려보기','Rotate 3D','3D回転'],()=>mode(true))
  const comparison=part('div','dPair',ui)
  function panel(label){
    const wrap=part('div','dSide',comparison)
    const canvas=part('canvas','',wrap)
    canvas.width=640;canvas.height=480;canvas.tabIndex=0
    canvas.setAttribute('aria-label',label+' · '+say('방향키로 지점 이동','Arrow keys move the point','矢印キーで位置を移動'))
    const badge=part('span','',wrap,label)
    return {canvas,ctx:canvas.getContext('2d'),badge}
  }
  const rgb=panel(say('촬영 영상','Recording','撮影映像'))
  const measure=panel(say('깊이 지도','Depth map','深度マップ'))
  const home=action(measure.canvas.parentElement,['시점 초기화','Reset view','視点を戻す'],()=>{view=start();paint()})
  const hint=part('div','dHint',ui)
  const instruction=part('span','',hint)
  const scale=part('div','dLegend',hint)
  scale.append('0.25 m');part('i','',scale);scale.append('12 m')
  const controls=part('div','dControls',ui)
  const prev=action(controls,['이전','Prev','前へ'],()=>go(j-1))
  const line=part('input','',controls);line.type='range';line.min=0;line.max=frames.length-1;line.step=1
  line.setAttribute('aria-label',say('거리 측정 시각','Depth sample time','深度の測定時刻'))
  const next=action(controls,['다음','Next','次へ'],()=>go(j+1))
  const now=part('output','',controls)
  const status=part('div','dContext',ui)
  const details=part('div','',status)
  const title=part('b','',details)
  const note=part('div','',details)
  const viewTime=action(status,['이 시각으로 이동','Go to this time','この時刻に移動'],()=>{
    $('info').close()
    jump(Math.max(0,Math.min(scene.duration,frames[j].t)))
  })
  const disclaimer=part('div','dLimit',ui,say(
    '색은 로봇 카메라 정면 방향으로 물체 표면까지 잰 깊이입니다. 짙은 남색은 측정값이 없거나 표시 범위를 벗어난 지점입니다. 3D에서는 촬영된 표면만 보여 줍니다.',
    'Colour encodes forward depth to a surface. Dark navy means no reading or a value outside the display range. The 3D view shows observed surfaces only.',
    '色はカメラの正面方向に測った表面までの奥行きです。濃い紺色は欠測または表示範囲外です。3Dでは撮影できた表面だけを表示します。'))
  const pick=new Int32Array(640*480),zbuffer=new Float32Array(pick.length)
  const plate=measure.ctx.createImageData(640,480),tile=new Uint32Array(plate.data.buffer)
  const map=document.createElement('canvas');map.width=columns;map.height=rows
  const mctx=map.getContext('2d')
  let j,depth,cell,image,manual=false,is3D=false,view=start()
  const read=()=>frames[j],fmt=x=>x.toFixed(2)+' m'
  function paint(){
    if(!ui.isConnected||!depth)return
    const point=surface(depth,K,cell)
    const [u,v]=originOf(cell)
    value.textContent=point?fmt(point[2]):'—'
    const following=!manual&&read().boxes[selected]
    caption.textContent=!point?say('측정값 없음','No sample','欠測'):
      following?say(selected+' 부근', 'Near '+selected,selected+' 付近'):
      say('선택 지점','Selected point','指定した点')
    rgb.ctx.clearRect(0,0,640,480)
    if(image?.complete&&image.naturalWidth){
      rgb.ctx.drawImage(image,0,0,640,480)
      marker(rgb.ctx,[u,v])
    }
    if(is3D){
      const coords=projectSamples(depth,K,view.yaw,view.pitch,view.zoom)
      raster(coords,depth,640,480,tile,plate.data,pick,zbuffer)
      measure.ctx.putImageData(plate,0,0)
      if(coords[3*cell+2]>0)marker(measure.ctx,coords.subarray(3*cell,3*cell+2))
    }else{
      measure.ctx.imageSmoothingEnabled=false
      measure.ctx.drawImage(map,0,0,640,480)
      marker(measure.ctx,[u,v])
    }
    const delta=read().off
    const when=(Math.max(0,read().t)).toFixed(2)+' s'
    now.textContent=when
    line.setAttribute('aria-valuetext',when)
    title.textContent=say('영상과 깊이 기록의 시간 차이 ','RGB to depth offset ','映像と深度の時刻差 ')+Math.abs(delta).toFixed(1)+' ms'
    note.textContent=point?say('카메라 기준 좌표','Camera coordinates','カメラ座標')+'  X '+point[0].toFixed(2)+'  Y '+point[1].toFixed(2)+'  Z '+fmt(point[2]):
      say('다른 지점을 눌러 보세요.','Select a different point.','別の地点を選んでください。')
    viewTime.disabled=false
  }
  function go(index){
    j=clamp(index,0,frames.length-1);line.value=j
    next.disabled=j===frames.length-1;prev.disabled=j===0
    const ref=read(),box=ref.boxes[selected]
    if(!manual)cell=box?sampleIndex((box[0]+box[2])/1280,(box[1]+box[3])/960):sampleIndex(.5,.5)
    depth=decodeDepth(ref.map)
    const pixels=mctx.createImageData(columns,rows)
    for(let k=0;k<depth.length;k++){
      pixels.data.set(colours[depth[k]],k*4);pixels.data[k*4+3]=255
    }
    mctx.putImageData(pixels,0,0)
    image=new Image()
    image.onload=paint
    image.src=ref.rgb||scene.clip.A[ref.i]
    paint()
  }
  function mode(enabled){
    is3D=enabled
    heat.setAttribute('aria-pressed',String(!enabled));cloud.setAttribute('aria-pressed',String(enabled))
    home.hidden=!enabled
    measure.badge.textContent=enabled?say('3D 측정점','3D points','3D点群'):heat.textContent
    measure.canvas.style.cursor=enabled?'grab':'crosshair'
    instruction.textContent=enabled?say('드래그로 회전 · 두 손가락으로 확대','Drag to rotate · Pinch to zoom','ドラッグで回転・ピンチでズーム'):
      say('화면을 눌러 두 영상의 같은 지점을 비교하세요.','Tap either view to compare the same point.','画面を押して同じ地点を比べます。')
    paint()
  }
  function select(index){
    if(index<0)return
    manual=true;cell=index;paint()
  }
  function tap(e,canvas){
    const r=canvas.getBoundingClientRect()
    const u=clamp((e.clientX-r.left)/r.width),v=clamp((e.clientY-r.top)/r.height)
    if(canvas===measure.canvas&&is3D){
      const x=Math.round(u*639),y=Math.round(v*479)
      select(pick[y*640+x]);return
    }
    select(sampleIndex(u,v))
  }
  rgb.canvas.onclick=e=>tap(e,rgb.canvas)
  for(const canvas of [rgb.canvas,measure.canvas])canvas.onkeydown=e=>{
    const move={ArrowRight:1,ArrowLeft:-1,ArrowUp:-columns,ArrowDown:columns}[e.key]
    if(!move)return
    e.preventDefault()
    const index=cell+move
    if(index<0||index>=depth.length||Math.abs(move)===1&&Math.floor(index/columns)!==Math.floor(cell/columns))return
    select(index)
  }
  const pointers=new Map()
  const point=e=>({x:e.clientX,y:e.clientY})
  const spread=()=>{
    const [a,b]=pointers.values()
    return b?Math.max(3,Math.hypot(a.x-b.x,a.y-b.y)):0
  }
  const canvas=measure.canvas
  let dragged=false
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,point(e))
    dragged=pointers.size>1
  }
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId)
    if(!last||!is3D)return
    const dx=e.clientX-last.x,dy=e.clientY-last.y
    if(!dragged&&Math.hypot(dx,dy)<3)return
    dragged=true
    const before=spread()
    pointers.set(e.pointerId,point(e))
    if(before)view.zoom=clamp(view.zoom*spread()/before,.45,3)
    else{
      view.yaw=(view.yaw+dx*160/canvas.clientWidth)%360
      view.pitch=clamp(view.pitch+dy*120/canvas.clientHeight,-82,82)
    }
    paint()
  }
  canvas.onpointerup=e=>{
    if(pointers.delete(e.pointerId)&&!dragged)tap(e,canvas)
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onwheel=e=>{
    if(!is3D)return
    e.preventDefault()
    view.zoom=clamp(view.zoom*Math.exp(-e.deltaY*.0015),.45,3)
    paint()
  }
  line.oninput=()=>go(Number(line.value))
  mode(false)
  go(closestPair(frames,at))
}
