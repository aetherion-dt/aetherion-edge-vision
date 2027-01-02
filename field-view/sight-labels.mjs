import {relation} from './watch.mjs'

const category=p=>p.kind==='person'?'person':p.kind==='robot'?'robot':'vehicle'
const labels={
  person:['보행자','Person','歩行者'],vehicle:['차량','Vehicle','車両'],robot:['로봇','Robot','ロボット']
}
const outlines={
  person:'M10 4a1.8 1.8 0 1 1 .01 0M8.5 7l-3 3h-2m5-3 2 1.5 3 2h2m-7-3-1 5 4 2 1 4m-5-6-3 5',
  vehicle:'M4 8l1.7-4h8.6L16 8M3 15v2m14-2v2M2 15V9l2-1h12l2 1v6H2m3-4h2m6 0h2',
  robot:'M4 6h12l2 8H2zm5-3h2m-1 0v3m-4 4h1m6 0h1M5 17h2m6 0h2'
}
const intersects=(a,b,d=0)=>a[0]<b[2]+d&&a[2]>b[0]-d&&a[1]<b[3]+d&&a[3]>b[1]-d
const dot=(p,d)=>[p.x-d,p.y-d,p.x+d,p.y+d]
const sides=[[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1]]
const distinct=new Set(['A','B','AB'])

// Allocate a few labels, never a label per person in a crowd. An unchanged
// view prefers the last usable side of each target to avoid label flicker.
export function placeTracks({width,height,objects,people,dual,selected,obstacles=[],previous=new Map()}){
  if(width<254||height<157)return []
  const compact=width<570||height<310
  const max=width<415||height<242?2:compact?3:width<950?5:7
  const tagH=compact?24:27,gap=compact?10:16
  const top=compact?42:55,bottom=height-(compact?41:56),right=width-(compact?44:57)
  const midX=width/2,midY=height/2
  const occupied=[...obstacles],picks=[],groups={person:[],vehicle:[],robot:[]}
  for(const q of objects){
    if(!q.inside||!Number.isFinite(q.x+q.y))continue
    if(q.id===selected){occupied.push(dot(q,13));continue}
    const p=people.get(q.id),key=relation(p,dual)
    if(!distinct.has(key)||q.x<4||q.x>right+4||q.y<top||q.y>bottom)continue
    const kind=category(p),sim=p.origin==='simulation'
    occupied.push(dot(q,4))
    groups[kind].push({...q,key,kind,sim,score:(previous.has(q.id)?0:1)+Math.hypot(q.x-midX,q.y-midY)/(width+height)})
  }
  const order=Object.values(groups)
  const chosen=people.get(selected)
  if(chosen)order.push(...order.splice(order.indexOf(groups[category(chosen)]),1))
  for(const list of order)list.sort((a,b)=>a.score-b.score||a.id.localeCompare(b.id))
  const spots=occupied.slice(0,obstacles.length)
  for(let index=0;index<objects.length&&picks.length<max;index++){
    for(const list of order){
      const p=list[index]
      if(!p||picks.length>=max)continue
      const {x,y,id}=p,tagW=(compact?53:61)+Math.max(0,id.length-3)*7
      const preferred=previous.get(id)
      if(spots.some(b=>intersects(b,dot(p,4))))continue
      const tests=[...sides.keys()]
      if(preferred!=null)tests.unshift(preferred)
      for(const side of tests){
        const [u,v]=sides[side]
        const left=Math.round(x+(u>0?gap:u<0?-tagW-gap:-tagW/2))
        const above=Math.round(y+(v>0?gap+4:-gap-4-tagH))
        const box=[left,above,left+tagW,above+tagH]
        if(left<6||box[2]>right||above<top||box[3]>bottom)continue
        if(occupied.some(b=>intersects(box,b,3)))continue
        const tx=left+tagW*(1-u)/2,ty=above+tagH*(1-v)/2
        const line=[Math.min(tx,x),Math.min(ty,y),Math.max(tx,x),Math.max(ty,y)]
        if(spots.some(b=>intersects(line,b,1)))continue
        picks.push({...p,side,box,tx,ty})
        occupied.push(box,line);spots.push(box,line)
        break
      }
    }
  }
  return picks
}

export function visibleLabels(root,activate){
  const ns='http://www.w3.org/2000/svg'
  const lines=document.createElementNS(ns,'svg')
  lines.setAttribute('aria-hidden','true')
  root.append(lines)
  const tags=new Map()
  let lastTime=-1,lastScene
  function drop(id){
    const q=tags.get(id)
    q.path.remove();q.button.remove();tags.delete(id)
  }
  function insert(p){
    const path=document.createElementNS(ns,'path'),button=document.createElement('button')
    button.type='button';button.dataset.track=p.id;button.dataset.kind=p.kind
    button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+outlines[p.kind]+'"/></svg><span></span>'
    button.lastChild.textContent=p.id
    button.dataset.sim=String(p.sim)
    button.addEventListener('click',()=>activate(p.id))
    lines.append(path);root.append(button)
    const tag={path,button}
    tags.set(p.id,tag)
    return tag
  }
  const reserved=['marker','pinA','pinB','lastPoint','lock','cue']
  return (view,world,state,t,scene)=>{
    const hidden=state.reference||state.inspect||state.probe||!view.objects?.length
    const clear=hidden||scene!==lastScene||Math.abs(world.t-lastTime)>.45
    if(clear)for(const id of tags.keys())drop(id)
    lastTime=world.t;lastScene=scene
    root.hidden=!!hidden
    if(hidden)return
    const r=root.getBoundingClientRect()
    const obstacles=[]
    for(const id of reserved){
      const m=document.getElementById(id)
      if(m.hidden)continue
      const a=(id==='lastPoint'?m.firstElementChild:m).getBoundingClientRect()
      if(a.width)obstacles.push([a.left-r.left-3,a.top-r.top-3,a.right-r.left+3,a.bottom-r.top+(id==='lastPoint'?21:8)])
    }
    const picks=placeTracks({width:r.width,height:r.height,objects:view.objects,people:world.byId,dual:state.dual,
      selected:state.selected,obstacles,previous:new Map(Array.from(tags,([id,v])=>[id,v.side]))})
    for(const id of tags.keys())if(!picks.some(p=>p.id===id))drop(id)
    for(const p of picks){
      const tag=tags.get(p.id)||insert(p),{path,button}=tag
      const [x,y,u,v]=p.box
      tag.side=p.side
      const label=t(labels[p.kind])+' '+p.id+' · '+(p.key==='AB'?'A + B':p.key)+(p.sim?' · '+t('sim'):'')
      if(label!==button.title){
        button.title=label;button.setAttribute('aria-label',label)
      }
      button.style.transform='translate('+x+'px,'+y+'px)'
      button.style.width=u-x+'px';button.style.height=v-y+'px'
      path.setAttribute('d','M'+p.x.toFixed(1)+' '+p.y.toFixed(1)+'L'+p.tx+' '+p.ty)
    }
  }
}
