import {dialog,sources} from './details.mjs'
import {$,canvasPixels} from './film.mjs'
import {button,label,press} from './display.mjs'
import {clamp} from './sight.mjs'
import {clockReport,tile,transitCrop} from './transit.mjs'

const put=(parent,tag,cl,text)=>{
  const el=document.createElement(tag)
  if(cl)el.className=cl
  if(text)el.textContent=text
  parent.append(el)
  return el
}
function drawRecording(canvas,frame,s,k,id){
  const w=canvas.clientWidth,h=canvas.clientHeight,c=canvasPixels(canvas,w,h)
  if(!c)return
  const [x,y]=tile(id)
  const [left,top,sw,sh]=transitCrop(s,id,k)
  c.drawImage(frame,x+left,y+top,sw,sh,0,0,w,h)
  const box=s.depot.marks[id]?.[k]?.B01
  if(!box)return
  const [a,b,u,v]=box,dx=w/sw,dy=h/sh
  c.save()
  c.beginPath()
  c.strokeStyle=id?'#9dccff':'#74ffe5'
  c.lineWidth=1.9
  c.shadowColor='#0c213f';c.shadowBlur=2
  const len=clamp(w/36,4,10)
  for(const X of [a,u])for(const Y of [b,v]){
    const i=(X-left)*dx,j=(Y-top)*dy
    c.moveTo(i+(X===a?1:-1)*len,j);c.lineTo(i,j);c.lineTo(i,j+(Y===b?1:-1)*len)
  }
  c.stroke()
  c.restore()
}

// Both estimates are in the same fixed coordinate system, never in screen pixels.
// In the raw view the whole roof does not enter G341 during this interval.
function drawTracks(canvas,depot,k,aligned){
  const w=canvas.clientWidth,h=canvas.clientHeight,c=canvasPixels(canvas,w,h)
  if(!c)return
  const {first,drone,station,split}=depot.timing
  const style=getComputedStyle(canvas)
  const ink=v=>style.getPropertyValue('--'+v).trim()
  const x=i=>37+(w-59)*i/140, y=e=>h-19-(h-32)*(e+16)/46
  const small=w<480
  c.fillStyle=ink('blue-tint')
  if(aligned)c.fillRect(x(split),5,x(140)-x(split),h-24)
  c.font='500 11px system-ui'
  c.fillStyle=ink('sub');c.textBaseline='middle'
  c.textAlign='right';c.strokeStyle=ink('line')
  for(const e of [25,10,-5]){
    c.beginPath();c.moveTo(x(0),y(e));c.lineTo(x(140),y(e));c.stroke()
    c.fillText(e+' m',32,y(e))
  }
  c.textAlign='center'
  for(let i=0;i<=140;i+=small?35:20)c.fillText((i/10)+' s',x(i),h-9)
  for(const [points,start,b]of [[drone,0,false],[station,first,true]]){
    if(b&&!aligned)continue
    c.save()
    c.strokeStyle=ink(b?'b':'a')
    c.lineWidth=b?2.4:2.7
    if(b)c.setLineDash([5,5])
    c.beginPath()
    points.forEach(([e],j)=>c.lineTo(x(j+start),y(e)))
    c.stroke()
    c.restore()
  }
  c.beginPath();c.moveTo(x(k),6);c.lineTo(x(k),h-19)
  c.strokeStyle=ink('sub');c.lineWidth=1.2;c.stroke()
  const circle=(v,r,tint)=>{
    c.beginPath();c.arc(x(k),y(v),r,0,Math.PI*2)
    c.fillStyle=tint;c.fill()
  }
  if(aligned&&k>=first){
    circle(station[k-first][0],7,ink('b'))
    circle(station[k-first][0],5,ink('bg'))
  }
  circle(drone[k][0],3.6,ink('a'))
}

export function clockStudy(s,films,start,t,back){
  const modal=$('info'),say=(...row)=>t(row)
  const box=put(dialog(say('영상 두 편, 버스는 한 대','One bus, two clocks','映像は2つ、バスは1台')),'div','syncStudy')
  const report=clockReport(s.depot)
  const {first,split}=s.depot.timing
  const controls=put(box,'div','syncModes')
  const raw=put(controls,'button','',say('파일명 시각','File times','ファイル名の時刻'))
  const corrected=put(controls,'button','',say('11.3초 보정','Align by 11.3 s','11.3秒補正'))
  const view=put(box,'div','syncVideo')
  const panels=[say('드론','Drone','ドローン'),say('길 건너','Across road','道路向かい')].map((v,i)=>{
    const block=put(view,'div','syncPane')
    const cap=put(block,'div','syncCap')
    put(cap,'b',i?'cam-b':'cam-a',i?'B':'A')
    put(cap,'span','',v)
    const stamp=put(cap,'time')
    const canvas=put(block,'canvas')
    label(canvas,v)
    return {canvas,stamp}
  })
  const lead=put(box,'p','syncLead')
  lead.setAttribute('aria-live','polite')
  const row=put(box,'div','syncRow')
  const play=put(row,'button','syncPlay')
  const stamp=put(row,'strong')
  const seek=put(row,'input')
  seek.type='range';seek.min='0';seek.max='140';seek.step='1'
  label(seek,say('재생 위치','Time in clip','再生位置'))
  const graph=put(box,'div','syncGraph')
  const legend=put(graph,'div','syncLegend')
  put(legend,'span','',say('버스 위치 · 동서 방향','Bus position · east axis','バスの東西位置'))
  const pair=put(legend,'strong')
  const axes=put(graph,'canvas')
  label(axes,say('두 영상에서 추정한 버스의 동서 방향 위치','Estimated east coordinate from each recording','各映像から推定したバスの東西位置'))
  const line=put(graph,'div','syncKey')
  put(line,'span','',say('드론','Drone','ドローン'))
  put(line,'span','',say('길 건너','Across road','道路向かい'))
  const check=put(line,'span','',say('검증 구간','Check interval','検証区間'))
  const result=put(box,'div','syncResult')
  const info=put(result,'div')
  const title=put(info,'strong')
  const note=put(info,'p')
  const go=put(result,'button','go',say('3D에서 보기','Show in 3D','3Dで見る'))
  put(box,'small','syncCredit').append(sources(s,t).links)
  const fmt=k=>(k/10).toFixed(1)+' s'
  let aligned=false,k=clamp(Math.round(start*10),0,140)
  let running=false,stampAt=0,raf=0,closed=false,last=-1,altered=true
  const showMode=()=>{
    press(raw,!aligned);press(corrected,aligned)
    check.hidden=!aligned
    line.children[1].hidden=!aligned
    lead.textContent=aligned?say(
      '지상 영상에서 11.3초 뒤 장면을 고르면 같은 버스가 보입니다.',
      'Use the ground frame 11.3 seconds later to see the same bus.',
      '地上映像を11.3秒先に合わせると同じバスが映ります。'):
      say('파일명 시각을 맞춰도 길 건너에는 버스가 안 보입니다. 시차를 보정해 보세요.',
      'The file times agree, yet the bus is missing across the road. Align the clips.',
      'ファイル名の時刻は同じなのに、向かいの画面にバスがいません。時差を補正してみましょう。')
    title.textContent=aligned?
      t(['두 추정 위치의 차이 · 중앙값 {0}cm','Median distance between estimates · {0} cm','推定位置の差 · 中央値 {0}cm'],Math.round(report.median*100)):
      say('위치는 지붕 전체가 보일 때만 비교합니다','Only a complete roof supports comparison','屋根全体が見えるときだけ位置を比較')
    note.textContent=aligned?say(
      '처음 36쌍으로 시차를 정하고 다음 36쌍에서 두 위치를 비교했습니다. 높이를 3m로 가정했습니다. 실제 위치와의 오차는 알 수 없습니다.',
      'First 36 pairs for alignment, next 36 for comparison. Assumed height 3 m. The result measures agreement, not absolute accuracy.',
      '最初の36組で時差を推定し、次の36組で比較しました。高さは3mと仮定。実際の位置との誤差は不明です。'):
      say('시각이 어긋나면 서로 다른 차량으로 셀 수 있습니다. 영상 위 숫자는 각 파일의 시작부터 흐른 시간입니다.',
      'A clock offset can lead to double counting. The timers above each frame show time since the start of its own file.',
      '時刻がずれると二重計上につながります。映像の上部は各ファイルの冒頭からの経過時間です。')
    altered=true
  }
  function present(){
    const frame=films.video(k)
    if(!frame){
      if(films.failed){lead.textContent=t('error');stop()}
      return false
    }
    for(const [j,p]of panels.entries()){
      const id=j?aligned?1:3:0
      const f=s.depot.clock[id]+.1*k
      p.stamp.textContent=Math.floor(f/60)+':'+(f%60).toFixed(1).padStart(4,'0')
      drawRecording(p.canvas,frame,s,k,id)
    }
    const v=report.errors[k]
    const value=aligned&&v!=null?Math.round(v*100)+' cm':'—'
    pair.textContent=(aligned&&v!=null?(k>=split?say('검증','Check','検証'):say('보정','Fit','調整'))+' · ':'')+value
    drawTracks(axes,s.depot,k,aligned)
    stamp.textContent=fmt(k)
    seek.value=k
    seek.setAttribute('aria-valuetext',fmt(k))
    box.dataset.frame=k
    box.dataset.aligned=aligned?'yes':'no'
    last=k;altered=false
    go.disabled=false
    return true
  }
  function schedule(){
    if(!closed&&!raf)raf=requestAnimationFrame(step)
  }
  function step(now){
    raf=0
    if(closed)return
    if((k!==last||altered)&&!present()){
      if(films.failed)return
      go.disabled=true
      return
    }
    if(running){
      if(k>=140){stop();return}
      if(!stampAt)stampAt=now
      if(now-stampAt>=100){
        k++
        stampAt+=100
        if(now-stampAt>=100)stampAt=now
        if(!present()){go.disabled=true;return}
      }
      schedule()
    }
  }
  function toggle(mode){
    aligned=mode;showMode();schedule()
  }
  function stop(){
    running=false;button(play,'play');label(play,t('play'))
  }
  const resize=new ResizeObserver(()=>{altered=true;schedule()})
  resize.observe(axes)
  raw.onclick=()=>toggle(false)
  corrected.onclick=()=>toggle(true)
  seek.oninput=()=>{stop();k=Number(seek.value);schedule()}
  axes.onclick=e=>{
    const r=axes.getBoundingClientRect()
    stop();k=clamp(Math.round((e.clientX-r.left-37)/(r.width-59)*140),0,140)
    schedule()
  }
  play.onclick=()=>{
    if(running){stop();return}
    if(k>=140)k=0
    running=true;stampAt=0
    button(play,'pause');label(play,t('pause'))
    schedule()
  }
  go.onclick=()=>{modal.close();back(last)}
  films.review=schedule
  modal.addEventListener('close',()=>{
    closed=true
    resize.disconnect()
    if(raf)cancelAnimationFrame(raf)
    films.review=null
    films.refresh()
  },{once:true})
  go.disabled=true
  stop();showMode();schedule()
}
