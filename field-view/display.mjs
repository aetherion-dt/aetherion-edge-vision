import {canvasPixels,$} from './film.mjs'
import {icon} from './icons.mjs'
import {clamp} from './sight.mjs'
import {clearPosition,controlRects} from './label-room.mjs'
import {MISSING} from './analysis.mjs'

export function button(el,name,text=''){
  el.replaceChildren()
  if(name)el.insertAdjacentHTML('afterbegin',icon(name))
  if(text)el.append(document.createTextNode(text))
}
export function label(el,text){
  el.setAttribute('aria-label',text);el.title=text
}
export function press(el,on){
  if(typeof el==='string')el=$(el)
  el.setAttribute('aria-pressed',String(!!on))
}
export function desc(t){
  document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=t(el.dataset.t)})
  document.querySelectorAll('[data-ic]').forEach(el=>{
    el.querySelector('svg')?.remove()
    el.insertAdjacentHTML('afterbegin',icon(el.dataset.ic))
  })
  document.querySelectorAll('[data-label]').forEach(el=>label(el,t(el.dataset.label)))
}
export function format(time){
  const n=Math.round(time*10)
  return String(Math.floor(n/600)).padStart(2,'0')+':'+String(Math.floor(n/10)%60).padStart(2,'0')+'.'+n%10
}
export function bands(trace,dual,dark,events){
  const el=$('band')
  const w=el.clientWidth,h=el.clientHeight
  const c=canvasPixels(el,w,h)
  if(!c)return
  const gap=4,ht=(h-gap)/2,n=trace.rows.length-1
  const outside=dark?'#405565':'#d5e1e6'
  const base=dark?'#254050':'#e9eff2'
  const tone=[[outside,dark?'#39c9aa':'#099a80','#de893b','#708e9d',base],
    [outside,dark?'#739fff':'#4580d9','#de893b','#708e9d',base]]
  const dt=trace.step*n
  for(let j=0;j<2;j++){
    const y=j*(ht+gap)
    c.save();c.beginPath();c.roundRect(0,y,w,ht,4);c.clip()
    c.fillStyle=base;c.fillRect(0,y,w,ht)
    if(dual||!j)for(let i=0;i<=n;i++) {
      const row=trace.rows[i],v=row.seen[j]
      const x=Math.round((i-.5)*w/n),width=Math.round((i+.5)*w/n)-x
      c.fillStyle=row.p?.candidate?base:tone[j][v]
      c.fillRect(x,y,width,ht)
      if(v===2||v===MISSING||row.p?.candidate){
        c.save();c.beginPath();c.rect(x,y,width,ht);c.clip()
        c.strokeStyle=v===2?'#fff9':row.p?.candidate?'#d88e37':'#8da5b599'
        c.lineWidth=1.5;c.beginPath()
        for(let q=Math.floor((x-ht)/6)*6;q<x+w/n+1;q+=6){
          c.moveTo(q,y+ht);c.lineTo(q+ht,y)
        }
        c.stroke();c.restore()
      }
    }
    c.strokeStyle=dark?'#fff6':'#fff9';c.lineWidth=1.2
    for(let k=1;k<Math.ceil(dt);k++){
      const x=w*k/dt
      c.beginPath();c.moveTo(x,y+ht-4);c.lineTo(x,y+ht);c.stroke()
    }
    c.restore()
  }
  for(const at of events) {
    const x=w*at/dt
    c.fillStyle=dark?'#ecf1f6':'#213441'
    c.beginPath();c.arc(x,h/2,2.45,0,Math.PI*2);c.fill()
  }
  $('bandLabel').style.opacity=dual?'1':'.35'
}
export function times(id,trace,dual,t){
  const seconds=v=>+(v.toFixed(1))+t('seconds')
  const title=$('rangeLabel')
  title.textContent=[id,t('pathTitle')].filter(Boolean).join(' · ')
  const box=$('bars');box.replaceChildren()
  function add(key,n){
    const row=document.createElement('div')
    row.className='bar'
    const label=document.createElement('span');label.textContent=key
    const span=document.createElement('i'),line=span.appendChild(document.createElement('em'))
    const value=document.createElement('b')
    value.className='bar-val';value.textContent=seconds(n)
    line.style.width=(trace.available>1e-5?Math.min(100,n/trace.available*100):0)+'%'
    row.append(label,span,value);box.append(row)
  }
  if(id){
    add(t('one'),trace.tally[0]);add(dual?t('two'):t('potential'),trace.tally[2])
  }
  $('denom').textContent=id?t('lineExplain',seconds(trace.available))+
    (trace.missing>.049?' '+t('omitted',seconds(trace.missing)):''):t('noRoute')
}
export function place(view,p,state,t){
  const vp=$('viewport')
  const w=vp.clientWidth,h=vp.clientHeight
  const fits=(q)=>q?.inside && q.x>=10&&q.x<=w-10&&q.y>=22&&q.y<h-14
  const probe=$('probePin')
  probe.hidden=!fits(view.probe)
  if(!probe.hidden)probe.style.transform='translate('+view.probe.x.toFixed(1)+'px,'+view.probe.y.toFixed(1)+'px)'
  $('releaseProbe').hidden=!state.probe
  if(state.probe){
    const label=['out','clear','block']
    const key=state.probe.mask
    $('releaseProbe').textContent=t('point')+' · A '+t(label[key%3])+(state.dual?' / B '+t(label[Math.floor(key/3)]):'')+'  ×'
  }
  const mark=$('marker')
  const focus=view.focus
  const guess=$('forecast'),pred=view.estimate
  guess.hidden=!fits(pred)
  if(!guess.hidden){
    guess.textContent=state.selected+' · '+t('pred')
    const x=clamp(pred.x-guess.offsetWidth/2,5,w-guess.offsetWidth-6)
    guess.style.transform='translate('+Math.round(x)+'px,'+Math.round(Math.max(42,pred.y-guess.offsetHeight-17))+'px)'
  }
  mark.hidden=!!state.inspect||!p||!fits(focus)
  const blocked=controlRects(vp,'.stage-head>*,.stage-foot>*,.stage-nav,#lock,#cue')
  const lead=$('leadLine')
  lead.hidden=true
  let rect=null
  if(!mark.hidden){
    mark.firstElementChild.textContent=p.id+(state.separate?' · '+t(['추정','Estimate','推定']):state.inspect&&!state.pose?.count?' · '+t('sim'):p.candidate?' ?':p.origin==='simulation'?' · '+t('sim'):'')
    mark.classList.toggle('doubt',p.candidate||state.separate||p.origin==='simulation')
    const mw=mark.offsetWidth,mh=mark.offsetHeight
    let x=clamp(focus.x-mw/2,3,w-mw-3)
    let y=Math.max(4,focus.y-mh-11)
    const limit=w<550?43:55
    if(y<limit&&(x<(w<550?150:205)||x+mw>w-(w<550?54:157))){
      y=Math.max(limit,focus.y-8)
      x=clamp(focus.x+(focus.x>w*.57?-mw-13:14),3,w-mw-4)
    }
    if(x+mw>w-55&&Math.abs(y-h*.5)<108)x=w-57-mw
    const next=clearPosition([x,y],[w,h],[mw,mh+4],blocked)
    mark.hidden=!next
    if(next){
      const [left,top]=next
      rect=[left,top,left+mw,top+mh]
      mark.style.transform='translate('+left.toFixed(1)+'px,'+top.toFixed(1)+'px)'
      const dx=focus.x-clamp(focus.x,left,left+mw),dy=focus.y-clamp(focus.y,top,top+mh)
      const offset=Math.hypot(dx,dy)
      lead.hidden=offset<13
      if(!lead.hidden){
        lead.style.width=offset+'px'
        lead.style.transform='translate('+focus.x+'px,'+focus.y+'px) rotate('+Math.atan2(-dy,-dx)+'rad)'
      }
      mark.classList.toggle('offset',!lead.hidden)
      blocked.push([left-5,top-5,left+mw+5,top+mh+7])
    }
  }
  let last
  for(const i of [0,1]){
    const m=$(i?'pinB':'pinA'),pos=view.cameras?.[i]
    m.hidden=!!(state.inspect || i&&!state.dual || !pos || w<5 || !Number.isFinite(pos.x+pos.y))
    if(m.hidden)continue
    const d=m.offsetWidth
    const edge=!fits(pos)
    m.classList.toggle('edge',edge)
    let x=clamp(pos.x+4,3,w-d-4),y=clamp(pos.y-d-7,5,h-d-10)
    if(edge) {
      const dx=(pos.x-w/2)*(pos.z>1?-1:1),dy=(pos.y-h/2)*(pos.z>1?-1:1)
      const left=23,right=w-24,top=32,bottom=h-34
      const scale=Math.min((right-left)*.5/(Math.abs(dx)||.001),(bottom-top)*.5/(Math.abs(dy)||.001))
      x=w/2+dx*scale-d*.5;y=h/2+dy*scale-d*.5
      if(y>h-61&&(x<235||x>w-128))y=h-72
      m.style.setProperty('--dir',Math.atan2(dy,dx)+'rad')
    }
    if(rect&&x<rect[2]+4&&x+d>rect[0]-5&&y<rect[3]+4&&y+d>rect[1]-5)y=rect[3]+5
    if(last&&Math.abs(x-last[0])<d+1&&Math.abs(y-last[1])<d+1)x=clamp(last[0]-d-4,3,w-d)
    if(y<52&&(x<(w<535?148:214)||x>w-(w<550?62:164)))y=55
    if(x>w-55&&Math.abs(y-h/2)<120)x=w-78
    const next=clearPosition([x,y],[w,h],[d,d],blocked)
    if(!next){m.hidden=true;continue}
    m.style.transform='translate('+next[0].toFixed(1)+'px,'+next[1].toFixed(1)+'px)'
    last=next
    blocked.push([next[0]-3,next[1]-3,next[0]+d+3,next[1]+d+3])
  }
}
export function readout(s,world,stats,state,t) {
  const p=world.byId.get(state.selected),chicago=s.id==='chicago'
  const dual=state.dual
  for(const [i,el]of [$('seeA'),$('seeB')].entries()){
    el.hidden=!!(i&&!dual)
    const code=p?.seen[i]??MISSING
    const key=code===4&&chicago?'gap':['out','clear','block','host','missing'][code]
    const lens=i?'B':'A'
    el.textContent=lens+' · '+(p?.candidate?t('candidate')+' ':'')+t(key)
    el.dataset.state=p?.candidate?'candidate':key
  }
  $('coverCaption').textContent=t(chicago?'surface':s.level?s.whole?'floorAll':'corridor':'visible')
  const val=dual?stats.both:stats.a
  $('coverVal').textContent=stats.n?(val/stats.n*100).toFixed(1)+'%':'—'
  $('extra').textContent=stats.n?(dual?'B':t('delta'))+' +'+(stats.extra/stats.n*100).toFixed(1)+'%p':''
  const hint=t('compareB')+' · '+$('coverVal').textContent+' · '+val+' / '+stats.n
  label($('coverage'),hint)
}
