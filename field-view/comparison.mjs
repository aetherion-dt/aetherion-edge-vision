import {advice} from './advice.mjs'
import {coverage} from './analysis.mjs'
import {dialog} from './details.mjs'
import {$} from './film.mjs'

const blue='#376cbe',gain='#008671',loss='#d35e22'
function tag(key,text,cls){
  const el=document.createElement(key)
  if(cls)el.className=cls
  if(text!=null)el.textContent=text
  return el
}
const seen=code=>code%3===1||Math.floor(code/3)===1
function comparePlan(model,stats,after,rig,track){
  const canvas=tag('canvas')
  canvas.width=480;canvas.height=254;canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  const w=canvas.width,h=canvas.height
  const {grid,scene:s}=model
  const [x,z,X,Z]=s.bounds
  const k=Math.min((w-26)/(X-x),(h-20)/(Z-z))
  const px=a=>w/2+(a-(x+X)*.5)*k
  const py=a=>h/2+(a-(z+Z)*.5)*k
  c.fillStyle='#ecf2f4'
  c.fillRect(0,0,w,h)
  c.save();c.beginPath();c.rect(px(x),py(z),k*(X-x),k*(Z-z));c.clip()
  for(const [height,ring,,low]of s.buildings){
    if(low>1.05)continue
    c.fillStyle='#627787'
    c.beginPath()
    for(const [x,z]of ring)c.lineTo(px(x),py(z))
    c.fill()
  }
  const dx=grid.stepX*k+.45,dy=grid.stepZ*k+.45
  let extra=0,lost=0
  for(const [i,p]of grid.samples.entries()){
    const a=seen(stats.labels[i]),b=seen(after.labels[i])
    if(a&&!b)lost++
    else if(!a&&b)extra++
    c.fillStyle=a?b?'#9cb8d2':loss:b?gain:'#d5dfe5'
    if(s.decks){
      c.beginPath();c.arc(px(p.x),py(p.z),2.7,0,Math.PI*2);c.fill()
    }else c.fillRect(px(p.x)-dx/2,py(p.z)-dy/2,dx,dy)
  }
  c.restore()
  if(track){
    c.strokeStyle='#152b42';c.lineWidth=2;c.setLineDash([6,4])
    c.beginPath()
    let from
    for(const [t,x,z]of track.samples){
      if(t>=track.doubt)break
      if(from!=null&&t-from<=(track.gapLimit??.29))c.lineTo(px(x),py(z))
      else c.moveTo(px(x),py(z))
      from=t
    }
    c.stroke()
  }
  c.setLineDash([])
  const a=px(rig.x),b=py(rig.z)
  c.translate(a,b);c.rotate(rig.yaw*Math.PI/180)
  c.fillStyle=blue;c.strokeStyle='white';c.lineWidth=2.4
  c.beginPath();c.moveTo(0,-16);c.lineTo(9,8);c.lineTo(0,5);c.lineTo(-9,8);c.closePath();c.fill();c.stroke()
  return {canvas,extra,lost}
}
const seconds=(v,t)=>Number(v.toFixed(2))+t('seconds')
function gauge(key,start,end,format){
  const el=tag('div',null,'difference')
  el.append(tag('span',key),tag('span',format(start)),tag('span','→'),tag('strong',format(end)))
  el.dataset.delta=end>start?'up':end<start?'down':'even'
  return el
}
export function compareB(model,world,conf,stats,trace,selected,t,apply,undo){
  const el=dialog(t('compareB'))
  const results=advice(model,world,conf,stats,trace)
  if(!results){el.append(tag('p',t('noArea')));return}
  const {before,area,route,n,evaluated,available}=results
  const percent=v=>(v/n*100).toFixed(1)+'%'
  const identical=route===area
  const chosen=identical?[[area,'oneChoice']]:[[route,'byPath'],[area,'byGrid']]
  const title=t(model.scene.decks?'roadSamples':'frameSamples',Number(world.t.toFixed(2))+t('seconds'))
  el.append(tag('p',title,'compare-lead'))
  const group=tag('div',null,'alternatives')
  el.append(group)
  const one=chosen.length===1
  if(one)group.classList.add('one')
  const tr=model.targets.get(selected)
  for(const [v,name] of chosen){
    const item=tag('section',null,'alternative')
    const top=tag('h3',t(v===before?'keep':name))
    const cameras=model.at(world.t,{...conf,1:v.options}).cameras
    const after=coverage(model.grid,cameras)
    const {canvas,extra,lost}=comparePlan(model,stats,after,cameras[1],tr)
    const legend=tag('div',null,'compare-key')
    legend.append(tag('span',t('added',percent(extra))),tag('span',t('lost',percent(lost))))
    const angles=tag('small',t('angles',Number(v.rig.yaw.toFixed(1)),Number(v.rig.tilt.toFixed(1))))
    item.append(top,canvas,legend,gauge(t('combinedCoverage'),before.cells,v.cells,percent))
    if(available)item.append(gauge(t('secondsFor',selected),before.time,v.time,n=>seconds(n,t)))
    item.append(angles)
    if(v!==before){
      const btn=tag('button',t('adopt'),'go')
      btn.dataset.candidate=name
      btn.onclick=()=>{$('info').close();apply(v.options)}
      item.append(btn)
    }
    group.append(item)
  }
  if(undo){
    const back=tag('button',t('undoAim'))
    back.id='undoAim'
    back.onclick=()=>{$('info').close();undo()}
    el.append(back)
  }
  if(available)el.append(tag('p',t('compareRoute',selected,seconds(available,t)),'small-print'))
  el.append(tag('p',t('searchNote',evaluated),'notice'))
}
