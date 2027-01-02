import {translate} from './copy.mjs'
import {sequence,sensors,totals} from './lens-fusion.mjs'
import {lensStage} from './lens-site.mjs'
import {lensFilm} from './lens-film.mjs'
import {lensNames,dataLink,sourceNotes} from './lens-notes.mjs'
import {lensCSS,smallCSS} from './lens-style.mjs'

export function sensorStudy(data,{lang='en',dark=false,topic,close}={}){
  if(document.getElementById('lensStudy'))return
  const t=translate(lang),w=(ko,en,ja,...args)=>t([ko,en,ja],...args)
  const host=document.createElement('div')
  host.id='lensStudy';host.lang=lang
  if(dark)host.dataset.dark='yes'
  const dom=host.attachShadow({mode:'open'}),model=sequence(data)
  const $=key=>dom.getElementById(key)
  const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v}
  const set=(id,active)=>$(id).setAttribute('aria-pressed',String(active))
  const select=(id,f)=>{$(id).onclick=f}
  const lens={W:w('광각','Wide','広角'),Z:w('줌','Zoom','ズーム'),T:w('열화상','Thermal','熱画像')}
  const names=[w('차량','Cars','車'),w('보행자','People','人')]
  const section={cars:w('차량 중복 확인','Count cars','車の重複'),edge:w('시야를 벗어날 때','Follow a walker','視野から出る時'),fit:w('위치 맞추기','Match positions','位置合わせ')}
  const heads={cars:t(lensNames),edge:w('이 사람은 어디까지 보일까요?','When does the walker leave each view?','歩行者が見えなくなるのはいつ？'),
    fit:w('같은 사람의 위치가 왜 어긋날까요?','Why do the labels drift apart?','同じ人の位置がずれる理由は？')}
  const picture=w('촬영 영상','Recording','撮影画像')
  const frame=w('프레임','Frame','フレーム')
  const modelLabel=w('3D 재구성','3D model','3Dモデル')
  const targetLabel=w('대상 선택','Select a track','対象を選択')
  const backTitle=w('장면으로','Back to views','映像に戻る')
  const mark=n=>'#'+String(n).padStart(3,'0')
  const title=w('드론 고도 60m','Altitude 60 m','高度60m')
  const timeNote=w('열화상 실제 프레임 · 느린 재생','Recorded thermal frames · slowed','実際の熱画像・低速再生')
  const [first,last,step]=data.motion
  const back=w('처음 시점','Reset','リセット')
  dom.innerHTML=`<style>${lensCSS+smallCSS}</style>
    <dialog id="lensLab" aria-labelledby="question">
    <header><div class="topic"><div class="brand">KIOS · H20T · ${title}</div><h1 id="question"></h1></div>
      <nav aria-label="${w('장면','Scenarios','シーン')}">${Object.entries(section).map(([k,v])=>`<button id="${k}">${v}</button>`).join('')}</nav>
      <button id="exit" aria-label="${w('닫기','Close','閉じる')}">×</button>
    </header>
    <div id="method" hidden></div>
    <section id="content">
    <main>
     <div class="pair">
       <article>
        <div class="header"><div><h2 id="feedTitle">${picture}</h2><small class="aux" id="native"></small></div>
          <div class="options" id="sensors">${sensors.map(k=>`<button id="${k}">${lens[k]}</button>`).join('')}</div>
        </div>
        <div class="view">
          <canvas id="film" role="img"></canvas>
          <span id="cameraNote"></span>
          <button id="inspect"></button>
        </div>
        <div class="status">
          <p><small id="sensorHint"></small><strong id="raw"></strong></p>
          <b id="sample"></b>
        </div>
       </article>
       <article>
        <div class="header"><div><h2 id="modelName">${modelLabel}</h2><small class="aux">${w('광각 기준 · 배치와 크기 추정','Wide reference · approximate layout','広角基準・配置と大きさは推定')}</small></div>
          <div class="options" id="cameras"><button id="yard">${w('주차장','Parking','駐車場')}</button><button id="air">${w('드론 시야','Drone view','ドローン視野')}</button></div>
        </div>
        <div class="view map">
          <canvas id="space" role="img" tabindex="0" aria-label="${w('주차장. 드래그로 회전, 두 손가락으로 확대','Parking model. Drag to orbit, pinch to zoom','駐車場。ドラッグで回転、ピンチで拡大')}"></canvas>
          <div class="tools"><button id="near" aria-label="${w('확대','Zoom in','拡大')}">＋</button><button id="far" aria-label="${w('축소','Zoom out','縮小')}">−</button><button id="home">${back}</button></div>
        </div>
        <div class="status">
          <select id="target" aria-label="${targetLabel}"></select>
          <div class="legend">${sensors.map(k=>`<span id="key${k}" class="symbol ${k.toLowerCase()}">${lens[k]} <b></b></span>`).join('')}</div>
        </div>
       </article>
      </div>
      <div id="captures" class="steps"><strong>${w('사진 번호','Frame','画像番号')}</strong>
        <div class="key">${data.still.map(f=>`<button id="still${f}" data-frame="${f}">${mark(f)}</button>`).join('')}</div>
      </div>
      <div class="path" id="player" hidden>
        <button id="play" class="primary"></button>
        <button id="prev" aria-label="${w('이전 프레임','Previous frame','前の画像')}">‹</button>
        <div id="scrub"><div id="tracks" aria-hidden="true"><i></i><i></i><i></i><span id="needle"></span></div>
        <input id="time" type="range" min="${first}" max="${last}" step="${step}" aria-label="${timeNote}"></div>
        <button id="next" aria-label="${w('다음 프레임','Next frame','次の画像')}">›</button>
        <output id="counter" for="time"></output>
      </div>
      <div class="steps" id="models" hidden>
        <strong>${w('같은 14대의 위치로 보정','Same 14 calibration pairs per lens','各レンズで同じ14台を使って補正')}</strong>
        <div class="choice">
          <button id="plane">${w('원근까지 맞추기','Projective','射影変換')}</button>
          <button id="rigid">${w('회전·이동·배율만','Similarity','相似変換')}</button>
        </div>
      </div>
      <section class="reason" aria-live="polite">
        <div class="prompt"><h2 id="answer"></h2><p id="guide"></p></div>
        <div class="data">
          <div><small id="one"></small><strong id="a"></strong></div>
          <i id="op">−</i>
          <div><small id="two"></small><strong id="b"></strong></div>
          <i id="eq">=</i>
          <div><small id="three"></small><strong id="c"></strong></div>
        </div>
      </section>
    </main>
    <footer>
      <small>${dataLink}<br>${w('원본에서 발췌·축소 · 같은 번호의 기록 비교 · 카메라 시각의 정확한 동기화는 미확인',
       'Resized excerpts · Matched frame numbers · Exact capture timing unknown',
       '抽出・縮小した画像。同じ番号で比較。厳密な時刻同期は未確認です。')}</small>
      <button id="more">${w('분석 근거','Method','分析方法')}</button>
    </footer>
    </section></dialog>`
  document.body.append(host)
  const dlg=$('lensLab')
  dlg.showModal()
  const state={frame:0,lens:'W',mode:'cars',method:'rigid',kind:0,focus:'C01',inspect:false,view:'yard'}
  let stopped=false,busy=0,timer,playing=false,row
  function choose(id){
    const q=row?.tracks.find(v=>v.id===id)
    if(!q||state.mode!=='cars')return
    state.focus=id;state.kind=q.kind;state.inspect=false
    paint()
  }
  const film=lensFilm($('film'),model,choose)
  const stage=lensStage($('space'),model,dark,choose)
  const label2d=w('시야 평면도','Coverage plan','視野の平面図')
  if(stage.flat){
    $('cameras').hidden=true
    $('space').tabIndex=-1
    $('space').setAttribute('aria-label',label2d)
    text('modelName',label2d);dom.querySelector('.tools').hidden=true
  }
  function pauses(){
    set('play',playing)
    text('play',playing?w('Ⅱ 멈춤','Ⅱ Pause','Ⅱ 停止'):state.frame===last?w('↺ 다시','↺ Replay','↺ 再生'):w('▶ 재생','▶ Play','▶ 再生'))
  }
  function pause(){
    playing=false;clearTimeout(timer);pauses()
  }
  function displayTotals(labels,values,math){
    const tokens=['one','two','three'],fields=['a','b','c']
    for(const [i,label]of labels.entries()){
      text(tokens[i],label);text(fields[i],String(values[i]))
    }
    $('op').hidden=$('eq').hidden=!math
  }
  function words(target){
    const {kind,mode,frame:f,lens:key}=state
    const numbers=totals(row,kind)
    const n=row.obs[key].filter(b=>b.kind===kind).length
    const linked=sensors.filter(k=>target[k])
    text('sensorHint',w('이 영상에 표시된 대상','Annotated in this view','この画像の注釈'))
    text('raw',kind?w('보행자 {0}명','{0} people','歩行者 {0}人',n):w('차량 {0}대','{0} cars','車 {0}台',n))
    text('sample',mode==='edge'?w('느린 재생','Slowed','低速再生'):frame+' '+mark(f))
    text('native',data.dimensions[key].join(' × ')+' · '+w('원본','Source','元画像'))
    text('cameraNote',mode==='edge'?timeNote:w('사진에서 대상 선택','Select a mark','画像で選択'))
    $('cameraNote').hidden=mode==='fit'||mode==='edge'
    for(const k of sensors){
      const mark=$('key'+k)
      mark.dataset.lit=target[k]?'yes':'no'
      mark.lastElementChild.textContent=target[k]?'✓':'–'
      mark.title=target[k]?lens[k]+' · '+w('위치 일치','Matches','位置が一致'):lens[k]+' · '+w('일치하는 표식 없음','No matching label','一致なし')
    }
    text('inspect',state.inspect?w('전체','Full frame','全体'):w('대상 확대','Enlarge','拡大'))
    set('inspect',state.inspect)
    $('inspect').hidden=!target[key]
    if(mode==='edge'){
      const left=f>=410,mid=f>=360
      text('answer',left?w('광각에만 보행자 표식이 남습니다.','Only wide still labels this person.','広角だけに歩行者の印が残ります。'):
        mid?w('열화상 왼쪽 끝을 벗어났습니다.','The walker has left the thermal image.','熱画像の左端を通過しました。'):
        w('왼쪽 아래 P02가 화면 가장자리로 갑니다.','Watch P02 approach the left edge.','左下のP02が画面の端に近づきます。'))
      text('guide',w('세 줄은 광각·줌·열화상 순입니다. 360번부터 열화상, 410번부터 줌 표식이 없습니다.','Strips show wide, zoom and thermal. The thermal label ends before #360. The zoom label ends before #410.',
        '上から広角・ズーム・熱画像。熱画像は360番、ズームは410番から印がなくなります。'))
      displayTotals(sensors.map(k=>lens[k]),sensors.map(k=>target[k]?'✓':'–'),false)
    }else if(mode==='fit'){
      const dash=k=>target[k]?target[k].distance.toFixed(1)+'px':'—'
      const ok=linked.length===3
      text('answer',ok?w('세 렌즈의 P02가 같은 위치로 연결됩니다.','All three positions match P02.','3つの位置がP02に対応しました。'):
        w('가장자리의 보행자를 연결하지 못합니다.','The edge labels fall outside the match gate.','端の歩行者が対応範囲を外れます。'))
      text('guide',w('광각 좌표와 12픽셀 이내면 연결합니다. 주황색 점선은 연결하지 못한 표식입니다.',
        'Marks must be within 12 wide-image pixels. An orange dashed box is unpaired.',
        '広角画像で12ピクセル以内なら対応します。オレンジの破線は対応先がない印です。'))
      displayTotals([lens.Z,lens.T,w('연결','Matched','一致')],[dash('Z'),dash('T'),linked.length+'/3'],false)
    }else{
      const total=numbers.raw-numbers.duplicates
      const clear=numbers.loose===0
      text('answer',!clear?w('연결되지 않은 표식 {0}건은 따로 남깁니다.','{0} marks remain unpaired.','対応しない印が{0}件あります。',numbers.loose):
        kind?w('세 영상의 보행자 표식이 광각의 {0}명과 겹칩니다.','All walking tracks match {0} wide-view labels.','歩行者の印は広角の{0}人と重なります。',numbers.w):
        w('표식은 {0}개지만 광각에서 확인한 차는 {1}대입니다.','{0} car marks correspond to {1} wide-view cars.','車の印は{0}個、広角で確認した車は{1}台です。',numbers.raw,numbers.w))
      text('guide',target[key]?w('사진이나 모형에서 다른 대상을 눌러 보세요. 체크 표시가 있는 렌즈에서 같은 위치를 찾았습니다.',
        'Pick a different target in either view. Checks show which lenses match its position.',
        '画像か模型で別の対象を選んでください。位置が合ったレンズにはチェックが付きます。'):
        w('이 렌즈에서는 선택한 대상의 표식을 찾지 못했습니다. 광각에서 위치를 확인해 보세요.',
        'This view has no matching label. Switch to wide to see the position.',
        'このレンズには対応する印がありません。広角で位置を確認してください。'))
      displayTotals([w('전체 표식','Marks','全注釈'),w('광각과 중복','Matched','重複'),clear?w('광각 기준','Wide','広角'):w('미연결 포함','Incl. loose','保留を含む')],[numbers.raw,numbers.duplicates,total],true)
    }
  }

  function targets(){
    const select=$('target')
    const list=state.mode==='cars'?row.tracks:row.tracks.filter(p=>p.id==='P02')
    const ids=list.map(p=>p.id).join(',')
    if(select.dataset.ids!==ids){
      select.replaceChildren(...list.map(p=>new Option(names[p.kind]+' '+p.id,p.id)))
      select.dataset.ids=ids
    }
    select.disabled=list.length===1;select.value=state.focus
  }
  function describe(target){
    const {frame:f,lens:key,mode,method,view}=state
    const moving=mode==='edge'
    $('captures').hidden=mode!=='cars';$('player').hidden=!moving;$('models').hidden=mode!=='fit'
    $('sensors').hidden=moving
    text('feedTitle',moving?w('열화상 · 실제 프레임','Thermal frames','熱画像・記録'):picture)
    text('question',heads[mode])
    for(const k of Object.keys(section))set(k,mode===k)
    for(const k of sensors)set(k,key===k)
    for(const k of ['plane','rigid'])set(k,method===k)
    for(const k of ['yard','air'])set(k,view===k)
    for(const n of data.still)set('still'+n,f===n)
    if(moving){
      $('time').value=String(f)
      $('time').setAttribute('aria-valuetext',frame+' '+mark(f))
      $('prev').disabled=f<=first;$('next').disabled=f>=last
      $('needle').style.left='calc('+100*(f-first)/(last-first)+'% - 1px)'
      text('counter',mark(f))
      pauses()
    }
    words(target);targets()
    dlg.dataset.frame=String(f)
    dlg.dataset.topic=mode
    dlg.dataset.lens=key
    dlg.dataset.match=sensors.filter(k=>target[k]).join('')
    dlg.dataset.target=target.id
  }
  async function paint(){
    const task=++busy
    const rowNext=model.read(state.frame,state.method)
    let target=rowNext.tracks.find(q=>q.id===state.focus)
    if(!target){
      target=rowNext.tracks.find(q=>q.kind===state.kind)||rowNext.tracks[0]
      state.focus=target.id;state.kind=target.kind
    }
    try{
      const ready=await film.show(rowNext,state,picture+' · '+lens[state.lens]+' '+mark(state.frame))
      if(task!==busy||!ready||stopped)return
      row=rowNext
      stage.show(row,state)
      describe(target)
      if(state.mode==='edge'&&state.frame<last)film.warm(state.frame+step).catch(()=>{})
    }catch(error){
      pause()
      if(!stopped){
        text('answer',w('이 장면을 열지 못했습니다.','This frame could not be displayed.','画像を開けませんでした。'))
        dlg.dataset.error='1'
        console.error(error)
      }
    }
  }
  function show(name){
    pause()
    Object.assign(state,{mode:name,frame:name==='edge'?first:name==='fit'?352:0,method:name==='fit'?'plane':'rigid',
      lens:name==='edge'?'T':name==='fit'?'Z':'W',inspect:false,kind:name==='cars'?0:1,focus:name==='cars'?'C01':'P02'})
    dlg.scrollTop=0;paint()
  }
  function skip(n){
    pause()
    state.frame=Math.max(first,Math.min(last,n));paint()
  }
  async function advance(){
    if(!playing||stopped)return
    state.frame=state.frame>=last?first:state.frame+step
    const start=performance.now()
    await paint()
    if(stopped||!playing)return
    if(state.frame>=last){pause();return}
    timer=setTimeout(advance,Math.max(1,100-(performance.now()-start)))
  }
  function notes(show){
    pause()
    $('content').hidden=show;$('method').hidden=!show
    if(show&&!$('back')){
      $('method').innerHTML=`<button id="back">← ${backTitle}</button>`+sourceNotes(model,w)
      select('back',()=>notes(false))
    }
    dom.querySelector('header nav').hidden=show
    dlg.scrollTop=0
    $(show?'back':'more').focus({preventScroll:true})
  }
  for(const name of Object.keys(section))select(name,()=>show(name))
  for(const key of sensors)select(key,()=>{state.lens=key;state.inspect=false;paint()})
  for(const key of ['yard','air'])select(key,()=>{state.view=key;stage.show(row,state);stage.reset();paint()})
  for(const method of ['plane','rigid'])select(method,()=>{state.method=method;state.inspect=false;paint()})
  for(const n of data.still)select('still'+n,()=>{state.frame=n;paint()})
  for(const [i,k]of sensors.entries()){
    const band=$('tracks').children[i]
    let fill=[]
    for(let f=first;f<=last;f+=step){
      const target=model.read(f).tracks.find(q=>q.id==='P02')
      const color=target?.[k]?['var(--a)','var(--z)','var(--t)'][i]:'var(--line)'
      const n=(f-first)/(last-first+step),m=(f-first+step)/(last-first+step)
      fill.push(color+' '+n*100+'% '+m*100+'%')
    }
    band.style.background='linear-gradient(90deg,'+fill.join(',')+')'
  }
  $('target').onchange=e=>choose(e.target.value)
  $('time').oninput=e=>skip(+e.target.value)
  $('time').onpointerdown=pause
  select('inspect',()=>{state.inspect=!state.inspect;paint()})
  select('play',()=>{
    if(playing){pause();return}
    playing=true;pauses();advance()
  })
  select('prev',()=>skip(state.frame-step))
  select('next',()=>skip(state.frame+step))
  select('near',()=>stage.zoom(.8))
  select('far',()=>stage.zoom(1.25))
  select('home',()=>stage.reset())
  select('exit',()=>dlg.close())
  select('more',()=>notes(true))
  dlg.addEventListener('cancel',e=>{
    if(!$('method').hidden){e.preventDefault();notes(false)}
  })
  dlg.addEventListener('close',()=>{
    stopped=true;busy++;pause()
    stage.destroy();film.destroy();host.remove()
    close?.()
  },{once:true})
  show(Object.hasOwn(section,topic)?topic:'cars')
  return {close:()=>dlg.close()}
}
