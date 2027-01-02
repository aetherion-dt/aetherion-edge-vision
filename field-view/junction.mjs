// One synchronized decode carries the wide view and a native-resolution
// sidewalk strip. The lower strip is cropped from the same source frame.
export function recordingTime(scene,k){
  const ms=Math.round(41419+1000*scene.ticks[k])
  return '17:44:'+Math.floor(ms/1000)+'.'+String(ms%1000).padStart(3,'0')
}

export function sidewalkFrame(ctx,photo,crop,left,top,width,height){
  const [x,y,w,h]=crop
  ctx.drawImage(photo,x-2560,720+y-572,w,h,left,top,width,height)
}
export function walkTarget(id){return id==='R01'||id==='P01'||id==='P02'}

export function dashboard(scene,world,t,selected,at,compact=false){
  const k=Math.max(0,Math.min(scene.ticks.length-1,Math.round(10*world.t)))
  if(walkTarget(selected)){
    const a=scene.marks[k]
    const who=a.P01?'P01':a.P02?'P02':null
    if(compact)return who?who+' · '+t(['영상','Video','実写']):t(['보행자 미확인','No fix','歩行者不明'])
    return who?t(['실제 영상 · '+who,'Video · '+who,'実写・'+who]):t(['보행자 위치 미확인','No pedestrian fix','歩行者の位置不明'])
  }
  const tr=at.get(selected)
  const i=tr?.samples.findIndex(x=>Math.round(x[0]*10)===k)
  const speed=tr?.kmh?.[i]
  return selected+'  '+(speed!=null?speed.toFixed(1)+' km/h':t(['속도 미상','No speed','速度不明']))
}


// Speeds belong to the published record. Retain missing values including the
// beginning of a track, where a position can exist without a speed estimate.
export function speedHistory(track,ticks){
  const values=Array(ticks.length).fill(null)
  for(const [i,sample] of track.samples.entries()){
    const k=Math.round(sample[0]*10),v=track.kmh?.[i]
    if(k>=0&&k<values.length&&Number.isFinite(v))values[k]=v
  }
  return values
}

const graphWidth=224, graphHeight=48
function graph(el,series,limit){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox',`0 0 ${graphWidth} ${graphHeight}`)
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('preserveAspectRatio','none')
  const at=i=>graphWidth*i/(series.length-1)
  const y=v=>graphHeight-3-v*(graphHeight-6)/limit
  const add=(type,properties)=>{
    const child=document.createElementNS(svg.namespaceURI,type)
    for(const [key,val] of Object.entries(properties))child.setAttribute(key,val)
    svg.append(child)
    return child
  }
  const line=(d,opacity=1,thickness=2)=>add('path',{d,opacity,'vector-effect':'non-scaling-stroke','stroke-width':thickness})
  for(const v of [0,limit/2,limit])line(`M0 ${y(v)} H${graphWidth}`,.18,1)
  let path=''
  for(let i=0;i<series.length;i++){
    if(series[i]==null)continue
    path+=(series[i-1]==null?'M':'L')+at(i).toFixed(2)+' '+y(series[i]).toFixed(2)
  }
  line(path)
  const head=line(`M0 0 V${graphHeight}`,.75,1.2)
  const point=add('circle',{r:3.5})
  el.append(svg)
  return k=>{
    head.setAttribute('transform','translate('+at(k)+' 0)')
    point.setAttribute('visibility',series[k]==null?'hidden':'visible')
    point.setAttribute('cx',at(k))
    point.setAttribute('cy',y(series[k]))
  }
}
export function speedPanel(root,scene,t,jump){
  root.replaceChildren()
  root.hidden=!scene.walkCrop
  if(root.hidden)return null
  const caption=document.createElement('h2'),note=document.createElement('p')
  caption.textContent=t(['송도 교차로의 10초','Ten seconds in Songdo','松島交差点の10秒間'])
  note.textContent=t(['영상에서 계산한 속도입니다. 차량을 누르면 같은 시각의 위치를 볼 수 있습니다. 빈 구간은 속도 기록이 없습니다.',
    'Speeds from the footage. Pick a vehicle to locate it at the same instant. Gaps have no speed record.',
    '映像から求めた速度です。車両を選ぶと同じ時刻の位置を確認できます。空白は速度の記録がない区間です。'])
  const title=document.createElement('div')
  title.append(caption,note)
  root.append(title)
  const rows=['B46','C03','M43'].map(id=>{
    const track=scene.tracks.find(tr=>tr.id===id)
    const series=speedHistory(track,scene.ticks)
    const card=document.createElement('button')
    card.type='button'
    const name=document.createElement('b'),speed=document.createElement('strong'),unit=document.createElement('small')
    name.textContent=t(track.kind)+' '+track.id
    unit.textContent='km/h'
    card.append(name,speed,unit)
    const mark=graph(card,series,50)
    card.onclick=()=>jump(id)
    root.append(card)
    return (k,selected)=>{
      speed.textContent=series[k]==null?'—':series[k].toFixed(1)
      card.setAttribute('aria-pressed',String(id===selected))
      mark(k)
    }
  })
  let last=-1,key
  return (time,selected)=>{
    const tick=Math.max(0,Math.min(scene.ticks.length-1,Math.round(time*10)))
    if(tick===last&&key===selected)return
    last=tick;key=selected
    for(const row of rows)row(tick,selected)
  }
}
