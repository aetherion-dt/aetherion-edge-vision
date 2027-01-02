import {spinButton} from './road-orbit.mjs'
import {panImage} from './road-window.mjs'
import {recordingLayer} from './road-exposure.mjs'
import {artWords} from './road-studio-copy.mjs'
import {artKeys} from './road-brush.mjs'
import {lastTick} from './road-motion.mjs'

export const artAngles=[
  {side:.037,high:1.812,radius:8.04,lift:.834,lead:.12},
  {turn:1,side:0,high:2.81,lead:1.21,radius:9.42},
  {radius:3.5,high:15.5,side:0,lead:1.26},
  {turn:.178,side:0,high:4.74,lead:1.67,radius:9.54}
]
const within=(t,l,h)=>Math.min(h,Math.max(l,t))
const key=(name,fallback)=>artKeys.includes(name)?name:fallback
const stamp=t=>'0:0'+(t/10).toFixed(1)
const paths={
  camera:'M3 6h12v12H3z M15 10l6-4v12l-6-4',right:'M9 4l8 8-8 8',left:'M15 4l-8 8 8 8',expand:'M3 10V4h6m6 0h6v6m0 4v6h-6m-6 0H3v-6',
  compact:'M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3',flip:'M3 8h18l-5-5M21 16H3l5 5',
  split:'M3 5h18v14H3z M12 2v20',one:'M3 5h18v14H3z',grab:'M8 7l-5 5 5 5m8-10 5 5-5 5',
  grid:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  play:'M7 4v16l13-8z',pause:'M7 5v14M17 5v14',
  reset:'M4 10a8 8 0 1 1 1.5 7M4 4v6h6',about:'M12 3a9 9 0 1 1-.01 0M12 11v5M12 7v.5',
  check:'M5 12l5 5L20 7',close:'M6 6l12 12M18 6L6 18'
}
const icon=k=>`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='pause'?4:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`

export function artShell(w){
  const L=artWords(w)
  const btn=(id,k,tip,text=false)=>`<button type="button" id="${id}" aria-label="${tip}" title="${tip}">${icon(k)}${text?' <span>'+tip+'</span>':''}</button>`
  return `<dialog id="atelier" aria-label="${L.title}">
    <div id="artTools">
      ${btn('artBack','left',L.back,true)}<h2>${L.title}</h2>
      <div class="artModes" role="group" aria-label="${L.title}">${btn('artCompare','split',L.split,true)}${btn('artSolo','one',L.solo,true)}</div>
      ${btn('artFilm','camera',L.source,true)}
      <select id="artLook" aria-label="${L.camera}" title="${L.camera}">
        <option disabled value="-1">${L.scene}</option>
        <optgroup label="${L.scene}">${L.views.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</optgroup>
        <optgroup label="${L.fixed}">${L.lenses.map((x,i)=>`<option value="${i+4}">${x}</option>`).join('')}</optgroup>
      </select>
      ${btn('artReset','reset',L.clear)}
      ${btn('artInfo','about',L.info)}
      ${btn('artHide','expand',L.fit)}
    </div>
    <div id="artPane" tabindex="-1" autofocus>
      <canvas id="artExposure" hidden></canvas>
      <div id="artSplit" role="slider" aria-label="${L.drag}" aria-valuemin="2" aria-valuemax="98" tabindex="0"><i>${icon('grab')}</i></div>
      <div id="artHeads">
        ${['A','B'].map((a,i)=>`<button id="artSide${i}" title="${i?L.second:L.first}"><b>${a}</b><span></span></button>`).join('')}
      </div>
      <div id="artWait">${L.notReady}</div>
      ${spinButton(w,'artOrbit')}
      <div id="artBase" hidden role="group" aria-label="${L.from}">
        <span>${L.from}</span>
        <button id="artVideo">${L.film}</button>
        <button id="artMesh">${L.model}</button>
      </div>
      <div id="artCorner">${L.tag} · FZI-AURA</div>
      ${btn('artRestore','compact',L.unfit)}
      ${btn('artFloat','play',L.play)}
    </div>
    <div id="artDock">
      <div id="artLine">
        ${btn('artPlay','play',L.play)}
        <span id="artTime">0:01.0</span>
        <input id="artSlider" type="range" min="0" step=".1" max="${lastTick}" aria-label="${L.step}">
        <span id="artEnd">${stamp(lastTick)}</span>
        <select id="artRate" aria-label="${L.speed}">
          <option value=".25">¼×</option><option value=".5">½×</option><option selected value="1">1×</option><option value="2">2×</option>
        </select>
        ${btn('artSwap','flip',L.flip,true)}
        ${btn('artGrid','grid',L.show)}
      </div>
      <div id="artSelection">
        <span id="artOn"></span><span id="artHint">${L.hint}</span>
      </div>
      <div id="artRail" role="group" aria-label="${L.choice}">
        ${artKeys.map((a,i)=>`<button id="sample-${a}" title="${L.labels[i]}" aria-label="${L.labels[i]}">
          <img alt="" draggable="false"><b></b><span>${L.names[i]}</span></button>`).join('')}
      </div>
    </div>
  </dialog>
  <dialog id="artAbout" aria-label="${L.info}">
    <div class="artHeading"><h2>${L.key}</h2>${btn('artDismiss','close',L.backArt)}</div>
    ${L.help.map(x=>`<p>${x}</p>`).join('')}
    <p>${L.technique}</p>
    <p id="artSpinNote">${L.orbitNote}</p>
    <p id="artSourceNote">${L.sourceNote}</p>
    <p><a href="https://huggingface.co/datasets/fzi-forschungszentrum-informatik/FZI-AURA" target="_blank" rel="noreferrer">FZI-AURA 1.0.3</a> · FZI Forschungszentrum Informatik · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></p>
  </dialog>`
}

export function artStudy(dom,w,world,model,finish,signal,films){
  const L=artWords(w)
  const $=id=>dom.getElementById(id)
  const {transport,spin}=world
  const canvas=$('world'),pane=$('artPane'),dialog=$('atelier'),grip=$('artSplit')
  const on=(id,ev,fn)=>$(id).addEventListener(fn?ev:'click',fn||ev)
  const press=(id,b)=>$(id).setAttribute('aria-pressed',String(!!b))
  const desc=(id,x)=>{$(id).title=x;$(id).setAttribute('aria-label',x)}
  let t=10,choice=['stars','garden'],split=true,side=1,cut=.5
  let playing=false,clock=0,job=0,starting=0,full=false,waiting=false,sliding
  let view=0,saved,paintFilm=true,pivot=[.5,.5]
  const cameraMode=()=>!!films&&view>=artAngles.length
  const cameraId=()=>view===4?model.first:model.second
  const actual=films&&recordingLayer($('artExposure'),films,present)
  $('artSpinNote').hidden=!spin
  $('artFilm').hidden=$('artSourceNote').hidden=!films
  function setAngle(n,refresh=true){
    pivot=[.5,.5]
    const live=cameraMode()
    if(n<artAngles.length&&refresh&&!live)spin?.stop()
    if(!live&&n>=artAngles.length){
      saved={choice:choice.slice(),side,view,split}
      const tone=selected()==='clear'?choice[1-side]:selected()
      choice=['clear',tone];side=1;split=true
    }else if(live&&n<artAngles.length){
      actual.clear()
      choice=saved.choice;side=saved.side;split=saved.split
    }
    view=n
    $('artLook').value=String(view)
    if(refresh){mark(true);render(true)}
  }
  const selected=()=>choice[side]
  const position=()=>{
    const q=Math.round(cut*100)
    grip.style.left=(cut*100)+'%'
    grip.setAttribute('aria-valuenow',q)
    grip.setAttribute('aria-valuetext','A '+q+'% · B '+(100-q)+'%')
  }
  function render(reset=false){
    if(!dialog.open)return
    const opts={
      orbit:cameraMode()?'':'circle',
      ride:true,cinema:true,turn:0,focus:'ride',heat:false,skin:'color',cam:model.first,indices:model.pair,
      before:choice[0],art:split?choice[1]:selected(),cut:split?cut:0,...artAngles[view]
    }
    if(cameraMode()){
      opts.pivot=pivot
      opts.cam=cameraId()
      opts.match=true
      actual.show(opts,t,reset)
    }else present(opts,t,reset)
  }
  function present(opts,at,reset,rate,image){
    if(!opts){setAngle(0);return}
    if(image&&paintFilm)opts.exposure=image
    world.update(opts,model.at(at,'bicycle:3'),reset)
    if(rate){
      const title=L.lenses[view-4]+' · '+rate+' Hz · FZI-AURA'
      if($('artCorner').textContent!==title)$('artCorner').textContent=title
    }
    dialog.dataset.sample=String(at)
    dialog.dataset.tick=t.toFixed(2)
    const text=stamp(at)
    if(text!==$('artTime').textContent)$('artTime').textContent=text
    $('artSlider').value=t
    $('artSlider').setAttribute('aria-valuetext',text)
    $('artSlider').style.setProperty('--fill',100*t/lastTick+'%')
  }
  function mark(reveal=false){
    const recording=cameraMode()
    dialog.dataset.camera=recording?'fixed':'orbit'
    $('artBase').hidden=!recording
    dialog.dataset.base=recording&&paintFilm?'video':'model'
    press('artVideo',paintFilm)
    press('artMesh',!paintFilm)
    press('artFilm',recording)
    $('artReset').disabled=false
    if(films){
      const label=recording?L.scene:L.source
      $('artFilm').querySelector('span').textContent=label
      desc('artFilm',label)
      if(!recording)$('artCorner').textContent=L.tag+' · FZI-AURA'
      const el=$('sample-clear')
      const img=el.querySelector('img')
      const which=recording?String(view):'capture'
      if(img.dataset.key!==which){
        img.dataset.key=which
        img.src='data:image/webp;base64,'+(recording?model.rigs[cameraId()].photos[2]:model.source.styleSamples.clear)
      }
      desc(el.id,recording?L.real:L.labels[0])
      el.querySelector('span').textContent=recording?L.real:L.names[0]
    }
    dialog.dataset.side=side
    dialog.dataset.left=choice[0];dialog.dataset.right=choice[1]
    dialog.dataset.split=String(split);dialog.dataset.full=String(full)
    press('artCompare',split);press('artSolo',!split)
    $('artSwap').disabled=!split
    grip.hidden=!split
    position()
    for(const i of [0,1]){
      const b=$('artSide'+i),text=recording&&choice[i]==='clear'?L.real:L.labels[artKeys.indexOf(choice[i])]
      b.hidden=!split&&side!==i
      b.querySelector('span').textContent=text
      press(b.id,side===i)
    }
    $('artHint').hidden=!split
    const forSide=side?'B':'A'
    $('artOn').textContent=!split?L.choice:dom.host.lang==='en'?L.apply+' '+forSide:forSide+L.apply
    for(const name of artKeys){
      const el=$('sample-'+name)
      press(el.id,selected()===name)
      const pin=el.querySelector('b'),pos=choice.indexOf(name)
      pin.hidden=pos<0||!split
      pin.textContent=pos===1?'B':'A'
    }
    if(reveal&&!full&&!$('artGrid').matches('[aria-pressed="true"]')){
      const rail=$('artRail'),item=$('sample-'+selected())
      const x=item.offsetLeft-(rail.clientWidth-item.offsetWidth)*.5
      if(item.offsetLeft<rail.scrollLeft||item.offsetLeft+item.offsetWidth>rail.scrollLeft+rail.clientWidth)
        rail.scrollLeft=Math.max(0,x)
    }
  }
  function paint(){
    for(const k of ['artPlay','artFloat']){
      $(k).innerHTML=icon(playing?'pause':'play')
      press(k,playing)
      desc(k,playing?L.pause:L.play)
    }
  }
  function pause(){
    if(!playing)return
    spin?.usePlaybackClock(false)
    playing=false
    transport?.pause()
    cancelAnimationFrame(job)
    paint()
  }
  function run(now){
    if(!dialog.open||!playing)return
    if(transport){
      const at=transport.at()
      if(at!==t){t=within(at,0,lastTick);render()}
    }else if(clock){
      t+=Math.min(140,now-clock)*.01*Number($('artRate').value)
      if(t>lastTick)t%=lastTick
      render()
    }
    clock=now
    job=requestAnimationFrame(run)
  }
  function play(){
    if(waiting)return
    if(playing){pause();return}
    if(t>=lastTick)t=0
    transport?.play(t,Number($('artRate').value)).catch(pause)
    spin?.usePlaybackClock(true)
    playing=true;clock=0;paint()
    job=requestAnimationFrame(run)
  }
  function grid(y){
    dialog.dataset.grid=String(y);press('artGrid',y)
  }
  function swap(){
    choice.reverse()
    mark();render()
  }
  function focusStyle(i){
    if(!split)split=true
    side=i
    grid(matchMedia('(max-width:900px), (max-height:510px) and (orientation:landscape)').matches)
    mark(true);render()
  }
  function select(name){
    if(choice[1-side]===name)choice.reverse()
    else choice[side]=name
    grid(false);mark(true);render()
    if($('artRail').clientWidth===0)$('artPane').focus({preventScroll:true})
  }
  function drag(clientX){
    const {left,width}=pane.getBoundingClientRect()
    cut=within((clientX-left)/width,.02,.98)
    position()
    render()
  }
  function open(tick,art,before,amount,eye){
    if(!world.three||dialog.open)return
    if(art){
      choice[1]=key(art,'garden')
      choice[0]=key(before,choice[1]==='stars'?'clear':'stars')
      if(choice[0]===choice[1])choice[0]=choice[1]==='clear'?'stars':'clear'
      split=before!=='none'
      if(amount!=null&&Number.isFinite(Number(amount)))cut=within(Number(amount),.02,.98)
    }
    t=tick
    if(films&&(eye==='front'||eye==='rear'))setAngle(eye==='front'?4:5,false)
    full=false
    pane.prepend(canvas)
    grid(false)
    dialog.showModal()
    mark(true);paint()
    waiting=true
    $('artPlay').disabled=true
    $('artWait').hidden=false
    render(true)
    const seq=++starting
    world.ready.then(()=>{
      if(seq!==starting||!dialog.open)return
      render()
      waiting=false
      $('artPlay').disabled=false
      $('artWait').hidden=true
    },()=>{if(seq===starting)close()})
  }
  function close(exiting=false){
    if(!dialog.open)return
    ++starting
    if(cameraMode())actual.clear()
    pause()
    if($('artAbout').open)$('artAbout').close()
    spin?.hold('wipe',false)
    spin?.hold('help',false)
    dialog.close()
    $('glass').prepend(canvas)
    if(!exiting)finish(t)
  }
  on('artBack',()=>close())
  on('artOrbit',()=>spin?.toggle())
  on('artPlay',play)
  on('artFloat',play)
  on('artRate','change',()=>transport?.rate(Number($('artRate').value)))
  on('artSlider','input',()=>{pause();t=Number($('artSlider').value);render()})
  on('artReset',()=>{
    pivot=[.5,.5]
    if(canvas.dataset.orbit!=='circle')$('artLook').value=String(view)
    render(true)
  })
  if(films)panImage(canvas,cameraMode,()=>{
    const source=model.rigs[cameraId()]
    return source.w/source.h
  },()=>pivot,next=>{pivot=next;render()})
  on('artLook','change',()=>setAngle(Number($('artLook').value)))
  on('artVideo',()=>{paintFilm=true;mark();render()})
  on('artMesh',()=>{paintFilm=false;mark();render()})
  on('artFilm',()=>setAngle(cameraMode()?saved.view:t<18?4:5))
  on('artCompare',()=>{split=true;mark(true);render()})
  on('artSolo',()=>{split=false;mark(true);render()})
  on('artSwap',swap)
  on('artPane','pointerdown',()=>{if(dialog.dataset.grid==='true'){grid(false);mark(true)}})
  on('artGrid',()=>{grid(dialog.dataset.grid!=='true');mark(true)})
  on('artHide',()=>{full=true;grid(false);mark();$('artRestore').focus()})
  on('artRestore',()=>{full=false;mark(true);$('artHide').focus()})
  on('artInfo',()=>{pause();spin?.hold('help',true);$('artAbout').showModal()})
  on('artAbout','close',()=>spin?.hold('help',false))
  on('artDismiss',()=>$('artAbout').close())
  for(const i of [0,1])on('artSide'+i,()=>focusStyle(i))
  for(const name of artKeys){
    const button=$('sample-'+name)
    const src=model.source.styleSamples?.[name]
    if(src)button.querySelector('img').src='data:image/webp;base64,'+src
    on(button.id,()=>select(name))
  }
  on('artSplit','pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    grip.setPointerCapture(e.pointerId)
    spin?.hold('wipe',true)
    sliding=e.pointerId
    drag(e.clientX)
  })
  on('artSplit','pointermove',e=>{if(e.pointerId===sliding)drag(e.clientX)})
  on('artSplit','lostpointercapture',()=>{sliding=undefined;spin?.hold('wipe',false)})
  on('artSplit','dblclick',()=>{cut=.5;position();render()})
  on('artSplit','keydown',e=>{
    const target={ArrowLeft:cut-.02,ArrowRight:cut+.02,Home:.02,End:.98,PageUp:cut+.1,PageDown:cut-.1}[e.key]
    if(target==null)return
    e.preventDefault();e.stopPropagation()
    cut=within(target,.02,.98);position();render()
  })
  dialog.addEventListener('cancel',ev=>{
    ev.preventDefault()
    if(full){$('artRestore').click();return}
    if(dialog.dataset.grid==='true'){grid(false);mark(true);return}
    close()
  })
  dialog.addEventListener('keydown',ev=>{
    ev.stopPropagation()
    if(ev.target.closest('input,select'))return
    if(ev.code==='Space'&&!ev.target.closest('button')){ev.preventDefault();play()}
    if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
      ev.preventDefault()
      pause();t=within(t+(ev.key==='ArrowLeft'?-1:1),0,lastTick);render()
    }
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal})
  return {open,close,refresh(){if(dialog.open&&cameraMode())render()},get opened(){return dialog.open}}
}
