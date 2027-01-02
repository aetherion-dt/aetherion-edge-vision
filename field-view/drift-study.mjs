import {translate} from './copy.mjs'
import {driftSensor,droneFrames} from './drift-sensor.mjs'
import {driftTitle,driftNotes} from './drift-notes.mjs'
import {overview,change,checkLane,comparison} from './drift-draw.mjs'
import {style} from './drift-style.mjs'

const modes=['stop','drive','checks']
const fitIndex=q=>Math.max(0,Math.min(100,Math.round(q)))
const fmt=(x,n=1)=>Number.isFinite(x)?x.toFixed(n):'—'

export function driftStudy(data,trace,clip,{lang='en',dark=false,close,at,id,topic}={}){
  if(document.getElementById('driftStudy'))return
  const t=translate(lang),w=(ko,en,ja)=>t([ko,en,ja]),L=driftNotes(w)
  const el=document.createElement('div'),dom=el.attachShadow({mode:'open'})
  el.id='driftStudy';el.lang=lang
  if(dark)el.dataset.dark='true'
  const $=id=>dom.getElementById(id)
  const listen=(id,event,cb)=>$(id).addEventListener(cb?event:'click',cb||event)
  const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
  const badge=(id,content)=>`<button id="${id}" class="close" type="button" aria-label="${content}">×</button>`
  const metric=i=>`<div class="result"><canvas id="detail${i}" width="54" height="54" aria-hidden="true"></canvas>
    <div><span id="tag${i}"></span><b id="num${i}"></b></div></div>`
  const frameButton=(id,label,glyph)=>`<button id="${id}" type="button" title="${label}" aria-label="${label}">${glyph}</button>`
  const showRoad=w('드론 흔들림 보정','Drone stabilisation','ドローンの揺れ補正')
  dom.innerHTML=`<style>${style}</style>
    <dialog id="study" aria-labelledby="driftTitle">
      <header>
        <div><div class="brow">${L.local} <i></i> ${showRoad}</div>
          <h1 id="driftTitle">${t(driftTitle)}</h1>
        </div>
        <div class="tabs" role="group" aria-label="${L.label}">
          ${modes.map((key,i)=>`<button id="${key}" aria-pressed="false">${L.modes[i]}</button>`).join('')}
        </div>
        ${badge('done',L.close)}
      </header>
      <div class="main">
       <section class="image">
        <div class="photo">
         <canvas id="sky" role="img" aria-label="${L.shot}"></canvas>
         <div class="feed"><span class="date">2022.10.07</span> <span id="local"></span></div>
         <div class="status" id="busy" role="status"><div id="progress">${L.delay}</div><progress value="0" max="1" id="bar"></progress></div>
        </div>
        <div class="caption" id="caption">
         <div class="subject"><select id="point" aria-label="${L.label}"></select><span id="sensor">${L.sensor}</span></div>
         <label class="criterion" hidden id="filter" for="threshold"><span>${L.criterion}</span>
           <input type="range" id="threshold" min="25" max="110" step="1" value="43"><output id="th" for="threshold">43</output>
           <button id="default">${w('초기화','Reset','リセット')}</button>
         </label>
         <span class="flag" id="flag"></span>
        </div>
       </section>
       <aside>
        <div class="asideTop"><h2 id="metric">${L.first}</h2><span class="unit" id="unit"></span></div>
        <div class="metrics">${metric(0)}${metric(1)}</div>
        <div id="meaning"></div>
        <canvas id="chart" role="img" aria-label="${L.first}"></canvas>
        <p id="why"></p>
        <div class="asideFoot">
          <span id="extra"></span>
          <button id="peak"></button>
        </div>
       </aside>
       <div class="tape">
         <button id="play" class="primary" disabled></button>
         <div class="clock"><small>${L.clock}</small><output id="elapsed" for="time">0.0 s</output></div>
         <div class="position"><input type="range" id="time" aria-label="${L.clock}" min="0" max="100" step="1">
          <div class="ticks" aria-hidden="true"><span>0 s</span><span>5 s</span><span>10 s</span></div>
         </div>
         <div class="steps">${frameButton('prev',w('0.1초 전','Back 0.1 s','0.1秒戻る'),'−0.1')}
           ${frameButton('next',w('0.1초 후','Forward 0.1 s','0.1秒進む'),'+0.1')}
          <select id="rate" aria-label="${L.speed}"><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
         </div>
         <button id="inspect">${L.explore} →</button>
       </div>
      </div>
      <footer>
        <div><strong id="summary"></strong><span id="caution">${L.note}</span></div>
        <button id="method" aria-haspopup="dialog">${L.setup} ＋</button>
      </footer>
    </dialog>
    <dialog id="notes" aria-labelledby="methodTitle">
      <header><h2 id="methodTitle">${L.setup}</h2>${badge('back',L.return)}</header>
      <div id="statistics"></div>
      ${L.definitions.map((p,i)=>i%2?`<p>${p}</p>`:`<h3>${p}</h3>`).join('')}
      <p class="source"><a href="https://doi.org/10.5281/zenodo.24528900" target="_blank" rel="noreferrer">${L.source} · Songdo Traffic v3 ↗</a><br>
      R. Fonod, H. Cho, H. Yeo &amp; N. Geroliminis · <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer" target="_blank">CC BY 4.0</a><br>
      ${w('발췌·축소·흑백 변환 및 좌표 재계산','Excerpt, rescaling, greyscale conversion and coordinate estimates','抜粋・縮小・グレースケール変換・座標の再計算')}</p>
    </dialog>`
  document.body.append(el)
  const control=new AbortController()
  const study=$('study')
  let mode=modes.includes(topic)?topic:id==='C22'?'drive':'stop'
  let trend,track,hit=[],lines=[[],[]],limit=40,peak=0
  let playing=false,want=fitIndex(Number.isFinite(at)?10*at:mode==='checks'?40:mode==='drive'?51:70)
  let index=0,current=-1,image,checkpoint=data.controls+data.held-1
  let selected=data.vehicles.includes(id)?id:'B31'
  let timer=0,thresholdJob=0,observer,dead=false
  let film
  const checked=()=>mode==='checks',driving=()=>mode==='drive'
  const mark=()=>checked()?L.idOf+' '+String(1+index-data.controls).padStart(2,'0'):driving()?'C22':selected
  const isRepeat=()=>checked()&&trend.repeated.includes(index)
  const seconds=k=>fmt(k*.1)+' s'
  const elapsedLabel=k=>new Date(Date.UTC(2022,9,7,17,44,41,419)+Math.round(k*100.1)).toISOString().slice(11,23)
  const cm=d=>fmt(d*100)+' cm'
  const changes=(stats,j=0)=>cm(stats.raw[j])+' → '+cm(stats.corrected[j])
  function distance(k){
    return lines.map(a=>fmt(a[k])+(Number.isFinite(a[k])?(driving()?' m':' cm'):''))
  }
  function updateChart(){
    if(driving()){
      lines=['distance','published'].map(name=>track.points.map(d=>d?.[name]??null))
      limit=160
      peak=track.last?.k??0
    }else{
      lines=['raw','corrected'].map(key=>trend.rows.map(r=>{
        const value=r.offsets[index]?.[key]
        return Number.isFinite(value)?value*100:null
      }))
      const max=Math.max(1,...lines.flat().filter(Number.isFinite))
      limit=Math.ceil(max/10)*10
      const a=lines[checked()?1:0]
      peak=Math.max(0,a.indexOf(Math.max(...a.filter(Number.isFinite))))
    }
    $('peak').disabled=driving()&&!track.count
    text('metric',driving()?L.moving:L.first)
    $('chart').setAttribute('aria-label',$('metric').textContent)
    text('unit',driving()?'m':'cm')
    text('peak',driving()?L.end:checked()?L.issue:L.stop)
    text('tag0',driving()?L.blue:L.before)
    text('tag1',driving()?L.ref:L.after)
    text('meaning',driving()?w('노란 픽셀과 공개 경로의 차량 위치','Yellow pixels and published vehicle box','黄色の画素と公開軌跡の車両枠'):L.tiles+' · '+L.compare)
    const keys=driving()?'C22 · '+track.count+' / '+track.reference:
      checked()?w('도로 표식 24곳','24 check points','検証点24か所'):w('정차 차량 28대','28 stopped vehicles','停車車両28台')
    const headline=driving()?w('이동량 차이 중앙값','Median displacement difference','変位の差の中央値')+' '+(track.median!=null?cm(track.median):'—'):
      L.cent+' '+changes(checked()?trend.checks:trend.roofs)
    text('summary',keys+' · '+headline)
    $('study').dataset.mode=mode
  }
  function choose(m,reset=false){
    if(!trend)return
    if(reset)pause()
    mode=m
    for(const id of modes)$(id).setAttribute('aria-pressed',String(id===m))
    $('point').parentElement.hidden=driving()
    $('filter').hidden=!driving()
    if(reset&&checked())checkpoint=data.controls+data.held-1
    index=checked()?checkpoint:trend.firstCar+data.vehicles.indexOf(selected)
    $('point').replaceChildren()
    if(checked()){
      for(let i=data.controls;i<trend.firstCar;i++){
        const n=String(i-data.controls+1).padStart(2,'0')
        $('point').add(new Option(L.idOf+' '+n+(trend.repeated.includes(i)?' · '+L.dropped:''),String(i)))
      }
    }else if(!driving()){
      for(const id of data.vehicles){
        const kind=trace.tracks.find(t=>t.id===id).kind
        $('point').add(new Option(t(kind)+' '+id,String(trend.firstCar+data.vehicles.indexOf(id))))
      }
    }
    $('point').value=String(index)
    updateChart()
    if(reset&&checked())seek(40)
    else if(reset&&driving()&&(want>=96||want===0))seek(51)
    else render()
  }
  function paint(){
    if(!trend||!image||current<0||dead)return
    hit=overview($('sky'),image,data,trend,{k:current,mode,index,track,label:mark()})
    comparison($('chart'),current,lines,limit,driving()?'m':'cm',dark)
  }
  function render(){
    if(!trend||current<0||dead||!image)return
    const k=current
    const {patches,rows}=trend
    const r=rows[k],pos=r.offsets[index]
    $('sky').dataset.frame=String(k)
    text('local',elapsedLabel(k))
    text('elapsed',seconds(k))
    if(want===k)$('time').value=k
    const drive=driving()
    const good=drive?!!track.points[k]:!!pos?.fixed
    const symptom=!good||isRepeat()
    const [x,y]=distance(k)
    text('num0',x);text('num1',y)
    const bad=drive?(k>=96&&track.last?.k===95?L.cropped:L.missing):L.unknown
    text('why',!good?bad:drive?L.moveHint:checked()?isRepeat()?L.badHint:L.okHint:L.playHint)
    text('flag',!good||isRepeat()?L.dropped:drive?'C22':r.fit.n+' / '+data.controls+' '+w('기준점','anchors','基準点'))
    $('flag').classList.toggle('warning',symptom)
    $('flag').title=drive?'C22':w('화면을 맞출 때 사용한 지점 수','Accepted camera anchors','補正に使った基準点の数')
    const gap=track.points[k]?.delta
    const caption=drive?w('이동량 차이','Difference','変位の差')+' '+(good?cm(gap):'—'):
      (checked()?L.peak+' '+changes(trend.checks,3):w('이 차량의 최대 이동','Peak shift','この車両の最大値')+' '+cm(lines[0][peak]/100))
    text('extra',caption)
    for(let i=0;i<2;i++){
      const node=$('detail'+i)
      node.classList.toggle('empty',!good)
      if(!drive&&good)change(node,index,patches[0],patches[k],data.anchors[index],i?r.fit:null)
    }
    if(drive)checkLane($('detail0'),$('detail1'),image,track,trend.contrast[k],k,trace.marks[k].C22)
    $('inspect').disabled=drive&&!good
    $('prev').disabled=k===0;$('next').disabled=k===100
    paint()
    $('busy').hidden=true
    $('play').disabled=false
    $('study').dataset.ready='true'
    $('study').setAttribute('aria-busy','false')
  }
  function fail(){
    pause()
    $('study').dataset.ready='error'
    $('study').setAttribute('aria-busy','false')
    $('busy').hidden=false
    $('bar').hidden=true
    text('progress',L.error)
    freeze(true)
  }
  function freeze(off){
    for(const b of study.querySelectorAll('button,select,input'))if(b.id!=='done')b.disabled=off
  }
  function seek(k){
    want=fitIndex(k)
    $('time').value=want
    film.read(want)
  }
  function pause(){
    playing=false;clearTimeout(timer)
    $('play').setAttribute('aria-pressed','false')
    text('play','▶ '+L.play)
  }
  function advance(){
    if(!playing||dead)return
    if(current===100){pause();return}
    if(current!==want){timer=setTimeout(advance,10);return}
    seek(want+1)
    timer=setTimeout(advance,100/Number($('rate').value))
  }
  function play(){
    if(playing){pause();return}
    playing=true
    $('play').setAttribute('aria-pressed','true')
    text('play','Ⅱ '+L.pause)
    if(want===100)seek(0)
    timer=setTimeout(advance,100/Number($('rate').value))
  }
  function dispose(go=false){
    if(dead)return
    dead=true;pause();observer?.disconnect();control.abort()
    cancelAnimationFrame(thresholdJob)
    film?.dispose()
    const id=driving()?'C22':mode==='stop'?selected:null
    if($('notes').open)$('notes').close()
    if(study.open)study.close()
    el.remove()
    close?.(go?current/10:null,go?id:null)
    image=track=trend=null
  }
  function method(){
    pause()
    const table=(name,stats)=>`<tr><th scope="row">${name}</th><td>${stats.pairs} / ${stats.possible}</td><td>${changes(stats)}</td><td>${changes(stats,3)}</td></tr>`
    const guide=w('참조 경로의 위치 변화가 20cm 이내인 차량을 골랐습니다. 첫 화면을 제외한 100개 시점 중 두 위치를 비교할 수 있는 경우만 셌습니다. 잘못 짚은 표식도 집계에 포함합니다.',
      'Vehicles were selected within a 20 cm tolerance on their published paths. Counts are valid pairs across 100 frames after the first. Ambiguous matches stay in the results.',
      '公開軌跡の位置変化が20cm以内の車両を選びました。最初を除く100時点で比較できた件数です。取り違えた標示も集計に含めます。')
    $('statistics').innerHTML=`<table><caption>${L.result} · ${L.before} → ${L.after}</caption><thead>
      <tr><th>${L.label}</th><th>${w('비교 가능','Paired','比較可能')}</th><th>${L.cent}</th><th>${L.peak}</th></tr></thead>
      <tbody>${table(L.modes[0],trend.roofs)}${table(L.modes[2],trend.checks)}</tbody></table>
      <p>${guide}</p><p>${L.note}</p>`
    $('notes').showModal();$('notes').scrollTop=0
  }
  function follow(i){
    pause()
    if(checked())checkpoint=i
    else selected=data.vehicles[i-trend.firstCar]
    choose(mode)
  }
  function filter(){
    pause()
    const v=Number($('threshold').value)
    text('th',v)
    cancelAnimationFrame(thresholdJob)
    thresholdJob=requestAnimationFrame(()=>{
      if(dead)return
      track=trend.track(v)
      updateChart();render()
    })
  }
  listen('study','cancel',ev=>{ev.preventDefault();dispose()})
  listen('done',()=>dispose())
  listen('method',method)
  listen('back',()=>$('notes').close())
  listen('inspect',()=>dispose(true))
  listen('play',play)
  listen('time','input',()=>{pause();seek(+$('time').value)})
  listen('chart',ev=>{
    const r=$('chart').getBoundingClientRect()
    pause();seek(100*(ev.clientX-r.left-38)/Math.max(1,r.width-47))
  })
  listen('prev',()=>{pause();seek(want-1)})
  listen('next',()=>{pause();seek(want+1)})
  listen('threshold','input',filter)
  listen('default',()=>{$('threshold').value=43;filter()})
  listen('point','change',()=>follow(Number($('point').value)))
  listen('peak',()=>{pause();seek(peak)})
  listen('sky',ev=>{
    if(!trend||driving())return
    const r=$('sky').getBoundingClientRect()
    let best=26,match
    for(const {x,y,i} of hit){
      const d=Math.hypot(x+r.left-ev.clientX,y+r.top-ev.clientY)
      if(d<best){match=i;best=d}
    }
    if(match!=null)follow(match)
  })
  for(const id of modes)listen(id,()=>choose(id,true))
  study.addEventListener('keydown',ev=>{
    if(!trend||ev.target.closest('select,input,button'))return
    if(ev.code==='Space'){ev.preventDefault();play()}
    if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();pause();seek(want+(ev.key==='ArrowRight'?1:-1))}
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal:control.signal})
  study.setAttribute('aria-busy','true')
  freeze(true);pause()
  $(mode).setAttribute('aria-pressed','true')
  study.showModal()
  observer=new ResizeObserver(paint)
  observer.observe($('sky'));observer.observe($('chart'))
  film=droneFrames(clip,(k,img)=>{
    if(dead||k!==want)return
    image=img;current=k
    render()
  },fail)
  seek(want)
  driftSensor(data,trace,value=>{
    if(dead||study.dataset.ready==='error')return
    text('progress',value===1?L.delay:L.wait+' · '+Math.round(value*100)+'%')
    $('bar').value=value
  },control.signal).then(m=>{
    if(dead||!m||study.dataset.ready==='error')return
    trend=m
    track=trend.track(43)
    freeze(false)
    choose(mode)
  }).catch(()=>{if(!dead)fail()})
}
