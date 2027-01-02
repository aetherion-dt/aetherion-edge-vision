import {translate} from './copy.mjs'
import {BLOCK,CLEAR,OUT,clamp} from './sight.mjs'
import {GROUNDED,MISSING,trial,tickNear} from './warehouse.mjs'
import {filmReader,videoImage,windowsOf} from './warehouse-film.mjs'
import {warehouseStage} from './warehouse-stage.mjs'
import {copy} from './warehouse-notes.mjs'
import {evidence} from './warehouse-evidence.mjs'
import {style} from './warehouse-design.mjs'

export {warehouseTitle} from './warehouse-notes.mjs'

const colors={1:'#119482',2:'#e97936',0:'#8195a5','-1':'#c3c8d5','-2':'#bfc6cf'}
const cases=['4','5','air']
export function warehouseStudy(data,{lang='en',dark=false,close,topic}={}){
  if(data.id!=='warehouse'||document.getElementById('warehouseStudy'))return
  const t=translate(lang),w=(ko,en,ja)=>t([ko,en,ja])
  const m=trial(data),L=copy(w),rows=m.rows
  const root=document.createElement('div')
  root.id='warehouseStudy';root.lang=lang
  if(dark)root.dataset.dark='true'
  const dom=root.attachShadow({mode:'open'})
  const $=id=>dom.getElementById(id)
  const text=(id,val)=>{if($(id).textContent!==val)$(id).textContent=val}
  const press=(id,bool)=>$(id).setAttribute('aria-pressed',String(bool))
  const on=(id,evt,fn)=>$(id).addEventListener(fn?evt:'click',fn||evt)
  const seconds=(t,d=1)=>t.toFixed(d)+L.sec
  const index=t=>tickNear(data,t)
  const names={'4':'C4','5':'C5',air:L.drone}
  const chooseLabel=w('시점 선택','Select camera','視点を選択')
  const view=w('3D 보기','3D view','3D表示')
  const time=w('실험 경과','Elapsed','経過時間')
  const all=w('전체 시간','Whole run','全時間')
  const levels={[MISSING]:L.gap,[GROUNDED]:L.ground,[OUT]:L.outside,[CLEAR]:L.clear,[BLOCK]:L.blocked}
  const btn=(id,title,mark=title)=>`<button id="${id}" type="button" aria-label="${title}" title="${title}">${mark}</button>`
  const heading=w('물류창고의 사각지대','Blind spots in a warehouse','物流倉庫の死角')
  const origin=w('실험 영상','Trial footage','実験映像')
  const fitted=w('3D 재구성','3D reconstruction','3D再構成')
  const swatch=(title,code)=>`<span><i class="key" style="--swatch:${colors[code]}"></i>${title}</span>`
  dom.innerHTML=`<style>${style}</style>
   <dialog id="bay" aria-labelledby="warehouse-title">
    <header class="shell">
      <div class="title"><div class="micro">THUIL · MD21 &nbsp; / &nbsp; ${w('공개 실험 기록','Recorded trial','公開実験記録')}</div>
        <h1 id="warehouse-title">${heading}</h1>
      </div>
      <div class="topics" role="group" aria-label="${w('장면','Chapters','場面')}">
        ${L.cases.map(c=>btn('case-'+c.id,c.label)).join('')}
      </div>
      <button id="exit" class="close" aria-label="${L.close}">×</button>
    </header>
    <div class="row story">
      <div><strong id="question"></strong><p id="hint"></p></div>
      <button id="explore"></button>
    </div>
    <nav id="compact" aria-label="${view}">${btn('showReal','C1 · '+origin)}${btn('showTwin',fitted)}</nav>
    <div class="sides">
      <section>
        <div class="cap row"><b>C1 · ${origin}</b><div class="switch">${btn('follow',L.focus)}</div></div>
        <div class="panel" id="left">
          <canvas id="feed" width="1120" height="627" role="img" aria-label="${origin} C1"></canvas>
          <div id="measured" class="floating"></div>
        </div>
        <div class="foot row">
          <div class="detection">
            <span id="inputLabel">${L.input}</span>
            <div class="switch" role="group" aria-label="${L.input}">${btn('full',L.wide)}${btn('focus',L.crop)}</div>
          </div>
          <span id="hit"></span>
        </div>
      </section>
      <section>
        <div class="cap row"><b>${fitted}</b><div class="switch" role="group" aria-label="${chooseLabel}">
          ${cases.map(id=>btn('rig'+id,names[id])).join('')}</div>
        </div>
        <div class="panel" id="right">
          <canvas id="world" aria-label="${fitted}" tabindex="0"></canvas>
          <div id="pins" aria-hidden="true">${['P','D','C'].map(s=>`<span id="pin${s}" class="pin" data-key="${s}"><b>${s}</b><i></i></span>`).join('')}</div>
          <span class="floating" id="note" hidden></span>
          <div class="lensControl">${btn('minus',L.out,'−')}${btn('plus',L.zoom,'+')}${btn('home',L.reset,'↺')}</div>
        </div>
        <div class="foot row">
          <div class="switch" role="group" aria-label="${view}">${btn('site',view,'3D')}${btn('plan',L.floor)}${btn('eye',L.viewpoint)}${btn('mask',L.map)}</div>
          <span id="relation"></span>
        </div>
      </section>
    </div>
    <section class="tape">
      <div class="clock"><span>${time}</span><output id="stamp" for="time"></output></div>
      <div class="plot">
        <div id="railLabel"><span id="nameA"></span><span id="nameB"></span></div>
        <div class="rail">
          <canvas id="first" width="1180" height="11" aria-hidden="true"></canvas>
          <canvas id="second" width="1180" height="11" aria-hidden="true"></canvas>
          <div id="cursor"></div>
          <input type="range" id="time" aria-label="${time}" step="1">
        </div>
        <div class="axis"><span id="lower"></span><span id="tracks"></span><span id="upper"></span></div>
      </div>
      <div class="ctrl">
        <button id="all">${all}</button>
        <button id="play" class="primary"></button>
        <select id="speed" aria-label="${w('재생 속도','Playback speed','再生速度')}">
          <option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option>
        </select>
      </div>
    </section>
    <footer class="credits">
      <div class="keys"><span>P · ${L.person}</span><span>D · ${L.drone}</span>
        ${swatch(L.clear,1)}${swatch(L.blocked,2)}${swatch(L.outside,0)}${swatch(w('기록 공백','Gap','欠落'),-1)}
      </div>
      <div class="buttons">${btn('photos',L.evidence)}${btn('measure',L.datum)}${btn('about',L.source)}</div>
    </footer>
   </dialog>
   <dialog class="proof" id="proof" aria-labelledby="proofTitle">
    <div class="row"><h2 id="proofTitle"></h2><button id="goBack" class="close" aria-label="${L.close}">×</button></div>
    <div id="proofBody"></div>
   </dialog>`
  document.body.append(root)
  const dialog=$('bay')
  dialog.showModal()
  const reader=filmReader(data.film),windows=windowsOf(m)
  let selected,lo,hi,full=false,dead=false,k=0,job=0,playing=false,epoch=0,startTime=0,drawNumber=0,action
  const status={mode:'site',id:'4',heat:true,method:'full',tight:true}
  const stage=warehouseStage($('world'),m,dark,labels)
  if(stage.flat){
    status.mode='plan'
    $('site').hidden=$('eye').hidden=true
    $('world').tabIndex=-1
  }
  function labels(values){
    const W=$('right').clientWidth,H=$('right').clientHeight
    const active=[]
    for(const key of ['P','D','C'])$('pin'+key).hidden=true
    for(const [key,u,v]of values){
      const elem=$('pin'+key)
      elem.querySelector('b').textContent=key==='C'?names[status.id]:key
      const x=clamp(u,18,W-18)
      let y=clamp(v-8,24,H-2)
      for(const [px,py]of active)if(Math.abs(px-x)<32&&Math.abs(py-y)<25)y=py>=50?py-26:py+25
      if(x>W-110&&y>H-43)y=H-48
      elem.style.left=x+'px';elem.style.top=y+'px'
      elem.style.setProperty('--stem',clamp(v-y-1,0,46)+'px')
      elem.hidden=false
      active.push([x,y])
    }
  }

  function rail(id,lens){
    const el=$(id),ctx=el.getContext('2d')
    let begin=0,last
    for(let x=0;x<=el.width;x++){
      const i=Math.min(hi,Math.round(lo+(hi-lo)*x/el.width))
      const value=x===el.width?null:
        lens==='full'||lens==='focus'?(!rows[i].p?MISSING:rows[i][lens]?CLEAR:BLOCK):
        rows[i].seen[lens].torso.status
      if(value===last)continue
      if(last!=null){
        ctx.fillStyle=colors[last];ctx.fillRect(begin,0,x-begin,el.height)
      }
      last=value;begin=x
    }
  }
  function outline(){
    const id=status.id==='air'?'air':'5'
    const detection=selected.id==='crop'
    if(detection) {
      text('nameA',w('전체','Full','全体'));text('nameB',w('확대','Crop','拡大'))
      rail('first','full');rail('second','focus')
      text('tracks',w('민트색 · 검출 위치 일치','Green · Position match','緑 · 位置が一致'))
    }else{
    text('nameA','C4');text('nameB',names[id])
    rail('first','4');rail('second',id)
    text('tracks',w('몸통 높이 1.06m','Torso · 1.06 m','胴体の高さ 1.06m'))
    }
    text('lower',seconds(rows[lo].t));text('upper',seconds(rows[hi].t))
    $('time').min=lo;$('time').max=hi
    $('all').dataset.range=full?'all':'clip'
    text('all',full?w('선택 구간','Chapter','選択区間'):all)
  }
  function state(){
    for(const id of cases)press('rig'+id,id===status.id)
    for(const mode of ['site','plan','eye'])press(mode,status.mode===mode)
    for(const mode of ['full','focus'])press(mode,status.method===mode)
    press('mask',status.heat&&status.mode!=='eye')
    $('mask').disabled=status.mode==='eye'
    press('follow',status.tight)
    for(const c of L.cases)press('case-'+c.id,selected===c)
    $('bay').dataset.topic=selected.id
    $('bay').dataset.lens=status.id
    $('bay').dataset.mode=status.mode
    $('bay').dataset.analysis=status.method
  }
  function render(i,force=false){
    if(dead)return
    i=clamp(i,lo,hi)
    if(!force&&k===i)return
    k=i
    const seq=++drawNumber
    const row=rows[i],lens=status.id
    const statusBox=row.seen[lens].torso.status
    const box=row[status.method]
    const unavailable=statusBox===GROUNDED||statusBox===MISSING
    text('stamp',seconds(row.t))
    $('time').value=i;$('time').setAttribute('aria-valuetext',seconds(row.t))
    $('cursor').style.left=100*(i-lo)/(hi-lo)+'%'
    $('world').setAttribute('aria-label',fitted+' · '+names[lens]+' · '+levels[statusBox])
    text('relation',(unavailable?'':(lens==='air'?'D':names[lens])+' · ')+levels[statusBox])
    $('relation').dataset.hit=statusBox===CLEAR?'yes':'no'
    $('hit').dataset.hit=box?'yes':'no'
    if(selected.id==='crop')
      text('explore',status.method==='full'?w('확대 분석','Try crop','拡大で解析'):w('전체 분석','Try full','全体で解析'))
    text('hit',!row.p?L.gap:box?w('검출 상자 일치','Box match','検出枠に一致'):L.no)
    const point=selected.id==='check'&&data.clock.anchors.find(x=>x[0]===i)
    text('measured',point&&point[3]!=null?w('안전모 위치 차이 · ','Helmet offset · ','ヘルメットのずれ · ')+point[3].toFixed(1)+' px':row.p?
      w('작업자 ↔ 드론 · ','P ↔ D · ','作業者 ↔ ドローン · ')+row.distance.toFixed(2)+'m':L.gap)
    $('measured').classList.toggle('alert',!row.p)
    let note=''
    if(!row.p)note=L.inactive
    else if(lens==='air'){
      note=!row.air?L.off:L.sim
    }else if(status.mode==='eye')note=names[lens]+' · '+fitted
    else if(statusBox===BLOCK&&row.seen[lens].head.status===CLEAR)
      note=w('안전모 보임 · 몸통 가림','Helmet visible · Torso blocked','ヘルメットは見える · 胴体は死角')
    else if(statusBox===BLOCK)note=L.blocked
    else if(status.mode==='site')note=w('드래그로 회전','Drag to orbit','ドラッグで回転')
    $('note').hidden=!note
    $('note').classList.toggle('alert',statusBox===BLOCK||!row.p)
    text('note',note)
    const local=status.mode==='eye'&&lens==='air'&&unavailable
    $('eye').disabled=lens==='air'&&unavailable&&status.mode!=='eye'
    $('world').style.visibility='visible'
    $('pins').hidden=local
    for(const id of ['home','plus','minus'])$(id).disabled=local
    dialog.dataset.status=String(statusBox)
    dialog.dataset.frame=String(k)
    dialog.dataset.paired=row.p?'true':'false'
    stage.paint(row,status)
    const bounds=status.tight?windows[i]:[0,0,data.film.width,data.film.height]
    const canvas=$('feed')
    reader.draw(i).then(raw=>{
      if(!raw||dead||seq!==drawNumber)return
      videoImage(canvas,raw,row,bounds,status.method,L)
      canvas.dataset.frame=String(i)
    }).catch(()=>{
      if(dead||seq!==drawNumber)return
      pause()
      canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
      text('measured',w('영상을 불러올 수 없습니다.','Image unavailable.','映像を読み込めません。'))
      canvas.dataset.frame='error'
    })
  }
  function pause(){
    cancelAnimationFrame(job)
    playing=false
    dialog.dataset.playing='false'
    text('play','▶ '+L.replay)
  }
  function advance(now){
    if(dead||!playing)return
    const at=startTime+(now-epoch)*.001*Number($('speed').value)
    const after=Math.min(hi,index(at))
    if(after!==k)render(after)
    if(after>=hi){pause();return}
    job=requestAnimationFrame(advance)
  }
  function play(){
    if(playing){pause();return}
    if(k>=hi)render(lo)
    playing=true
    dialog.dataset.playing='true'
    startTime=rows[k].t;epoch=performance.now()
    text('play','Ⅱ '+L.stop)
    job=requestAnimationFrame(advance)
  }
  function choose(j,show){
    pane(!show)
    pause()
    selected=L.cases.find(c=>c.id===(show?'shelf':'check'))
    jump(selected)
    full=true;lo=0;hi=rows.length-1;outline()
    text('question',show?L.stills:L.sensor)
    text('hint',show?w('사진과 가장 가까운 시각입니다. C4와 C5를 비교하세요.','The closest video frame to both photographs. Compare C4 and C5.','写真に最も近い時刻です。C4とC5を比較しましょう。'):w('선택한 시각의 안전모와 P 표시를 비교하세요.','Compare P with the helmet at the selected time.','選んだ時刻でPとヘルメットの位置を比べてください。'))
    status.tight=true
    status.mode=stage.flat?'plan':'site'
    status.id='4'
    if(show)status.heat=true
    state();render(j,true);stage.reset()
  }
  const show=evidence($('proof'),m,w,L,()=>rows[k].t,choose,()=>$('proof').close(),stage.still)
  function open(which){
    pause();show(which)
  }
  function pane(real){
    dialog.dataset.pane=real?'film':'twin'
    press('showReal',real)
    press('showTwin',!real)
  }
  on('showReal',()=>pane(true))
  on('showTwin',()=>pane(false))
  function jump(c){
    pause()
    selected=c
    pane(['crop','check','pause'].includes(c.id))
    full=false;lo=index(c.lo);hi=index(c.hi)
    status.id=c.lens;status.mode=stage.flat?'plan':'site';status.method='full'
    status.heat=true;status.tight=true
    text('question',c.question);text('hint',c.hint)
    state();outline();render(index(c.start),true);stage.reset()
    let label
    if(c.id==='shelf'){
      label=L.evidence;action=()=>open('photos')
    }else if(c.id==='flight'){
      label=w('비행 재생','Play flight','飛行を再生')
      action=()=>{
        pause()
        pane(false);status.id='air';status.mode=stage.flat?'plan':'eye'
        state();outline();render(index(123),true);play()
      }
    }else if(c.id==='pause'){
      label=w('공백 보기','See gap','欠落を見る')
      action=()=>{pause();render(index(140.55))}
    }else if(c.id==='crop'){
      label=w('확대 분석','Try crop','拡大で解析')
      action=()=>{pause();pane(true);status.method=status.method==='focus'?'full':'focus';state();render(k,true)}
    }else{label=L.datum;action=()=>open('check')}
    text('explore',label)
  }
  on('explore',()=>action())
  on('photos',()=>open('photos'));on('measure',()=>open('check'));on('about',()=>open('methods'))
  on('goBack',()=>$('proof').close())
  on('exit',()=>dialog.close())
  on('bay', 'close',()=>{
    dead=true
    pause();observer.disconnect()
    document.removeEventListener('visibilitychange',visibility)
    stage.dispose();reader.dispose()
    root.remove();close?.()
  })
  const observer=new MutationObserver(()=>{
    if(!root.isConnected&&!dead)dialog.close()
  })
  observer.observe(document.body,{childList:true})
  const visibility=()=>{if(document.hidden)pause()}
  document.addEventListener('visibilitychange',visibility)
  on('play',play)
  on('speed','change',()=>{startTime=rows[k].t;epoch=performance.now()})
  on('time','input',()=>{pause();render(Number($('time').value))})
  on('all',()=>{
    pause();full=!full;lo=full?0:index(selected.lo);hi=full?rows.length-1:index(selected.hi)
    outline();render(k<lo||k>hi?index(selected.start):k,true)
  })
  for(const c of L.cases)on('case-'+c.id,()=>jump(c))
  for(const id of cases)on('rig'+id,()=>{
    status.id=id;state();outline();render(k,true)
  })
  for(const id of ['site','plan','eye'])on(id,()=>{
    status.mode=id;state();render(k,true)
  })
  on('mask',()=>{status.heat=!status.heat;state();render(k,true)})
  on('plus',()=>stage.zoom(1.27));on('minus',()=>stage.zoom(1/1.27))
  on('home',()=>stage.reset())
  on('world','keydown',e=>{
    if(e.key==='+'||e.key==='=')stage.zoom(1.27)
    else if(e.key==='-')stage.zoom(1/1.27)
    else if(e.key==='Home')stage.reset()
    else return
    e.preventDefault()
  })
  on('follow',()=>{status.tight=!status.tight;state();render(k,true)})
  for(const id of ['full','focus'])on(id,()=>{
    status.method=id;state();render(k,true)
  })
  jump(L.cases.find(c=>c.id===topic)||L.cases[0])
}
