const tau=2*Math.PI
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))

// A slow start avoids a jump on release. Distance from the orbit pivot
// stays constant even where the path rises above the tree line.
export function orbitPose(path,seconds){
  const e=.83
  const elapsed=seconds<e?seconds*seconds/(2*e):seconds-e/2
  const loop=path.mode==='circle'
  const step=loop?tau*elapsed/60:.362*Math.sin(tau*elapsed/34)
  const angle=path.azimuth+step
  const rise=loop?Math.sin(angle)**2:0
  const blend=clamp(elapsed/8,0,1)
  const ease=blend*blend*(3-2*blend)
  const up=path.polar+ease*rise*Math.max(0,path.crest-path.polar)
  const arm=path.radius*Math.cos(up)
  return {x:arm*Math.sin(angle),y:path.radius*Math.sin(up),z:arm*Math.cos(angle),step}
}

export function cameraMotion(canvas,{steer,describe,draw}){
  const prefs=matchMedia('(prefers-reduced-motion: reduce)')
  const abort=new AbortController()
  const options={signal:abort.signal}
  const wanted={circle:!prefs.matches,sweep:!prefs.matches}
  const locks=new Set()
  let mode='',start=0,elapsed=0,phase=false,handle=0
  const running=()=>!!(mode&&wanted[mode]&&!locks.size&&!document.hidden)
  function step(now){
    handle=0
    if(!running())return
    if(start){
      elapsed+=clamp((now-start)/1000,0,.075)
      steer(mode,elapsed)
      if(!phase)draw()
    }
    start=now
    handle=requestAnimationFrame(step)
  }
  function schedule(){
    if(!running()){
      cancelAnimationFrame(handle)
      handle=start=0
    }else if(!handle){
      handle=requestAnimationFrame(step)
    }
    canvas.dataset.orbit=mode&&wanted[mode]?mode:'off'
    describe?.(mode,!!wanted[mode])
  }
  function change(on){
    if(!mode||on===wanted[mode])return
    wanted[mode]=on
    if(on)reset()
    schedule()
  }
  function hold(name,value){
    if(locks.has(name)===!!value)return
    if(value)locks.add(name)
    else locks.delete(name)
    schedule()
  }
  function reset(){
    start=elapsed=0
    canvas.dataset.yaw='0'
    steer('',0)
  }
  function set(next,renew=false){
    if(next!==mode){
      mode=next
      reset()
      schedule()
    }else if(renew)reset()
  }
  function reduce(){
    if(!prefs.matches)return
    wanted.sweep=false;wanted.circle=false
    schedule()
  }
  function stop(){change(false)}
  prefs.addEventListener('change',reduce,options)
  document.addEventListener('visibilitychange',schedule,options)
  canvas.addEventListener('pointerdown',stop,{...options,capture:true})
  canvas.addEventListener('wheel',stop,{...options,capture:true,passive:true})
  const view=new IntersectionObserver(([r])=>hold('outside',!r.isIntersecting))
  view.observe(canvas)
  return {set,hold,stop,reset,toggle:()=>change(!wanted[mode]),usePlaybackClock:b=>{phase=!!b},
    dispose(){abort.abort();view.disconnect();cancelAnimationFrame(handle);handle=0}}
}

export function spinLabel(w,active){
  return active?w('자동 회전 멈추기','Pause orbit','自動回転を止める'):w('자동 회전 시작','Start orbit','自動回転を始める')
}

export function spinButton(w,id){
  const title=w('자동 회전','Orbit','自動回転')
  return `<button type="button" id="${id}" class="autoOrbit" title="${title}" aria-label="${title}" hidden>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">
      <path d="M2 13c0-3 4.48-5.5 10-5.5S22 10 22 13s-4.48 5.5-10 5.5c-3.9 0-7.3-1.23-9-3.04M2 19v-4h4"/>
      <circle cx="12" cy="12.9" r="2.2" fill="currentColor" stroke="none"/>
    </svg><span>${title}</span><i></i></button>`
}

export function bindMotion(dom,w){
  const btn=k=>dom.getElementById(k)
  return (mode,on)=>{
    if(mode==='circle'&&on)btn('artLook').value='-1'
    for(const [k,type]of [['artOrbit','circle'],['rideOrbit','sweep']]){
      const el=btn(k)
      el.hidden=mode!==type
      if(el.hidden)continue
      const text=spinLabel(w,on)
      el.setAttribute('aria-label',text)
      el.title=text
      el.setAttribute('aria-pressed',String(on))
    }
  }
}
