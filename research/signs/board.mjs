import {review,nextReview,overlapFloor,clips,clamp,query,read,sight,sources,table,landing,revision} from './model.mjs'
import {words,notes} from './words.mjs'
import {sightLines} from './space.mjs'
const $=id=>document.getElementById(id)
const set=(id,text)=>$(id).textContent=text
const show=(id,on)=>$(id).hidden=!on
const pressed=(id,on)=>$(id).setAttribute('aria-pressed',String(!!on))
const label=(id,t)=>{$(id).title=t;$(id).setAttribute('aria-label',t)}
const q=new URLSearchParams(location.search)
const booklet=location.protocol==='file:'&&location.pathname.endsWith('/signs.html')
const hosted=!!$('demo-menu')
const langIn=(hosted?document.documentElement.lang:q.get('lang')||(booklet?'ko':navigator.language)).slice(0,2).toLowerCase()
let lang=['ko','en','ja'].includes(langIn)?langIn:'en'
let dark=hosted?!document.documentElement.classList.contains('day'):q.get('theme')==='dark'||(!q.has('theme')&&matchMedia('(prefers-color-scheme:dark)').matches)
let s=read(q),timer=null,continueAt=false,renderTicket=0,space=null,failed=false
const visible={alt:true,ground:true,guard:true}
const pick=t=>t.split('|')[['ko','en','ja'].indexOf(lang)]
const w=k=>pick(words[k])
const short=x=>Number(x).toFixed(1)+'%'
const integer=x=>Math.round(x)+'%'
const count=n=>String(n).padStart(2,'0')
const rowId=r=>'#'+String(r.n).padStart(4,'0')
const roll=()=>s.view==='switch'
const post=()=>s.view==='block'
const source=()=>clips[s.clip]
const items=()=>source().frames
const current=()=>items()[s.frame]
const occlusion=r=>sight(r.track,source().width,source().height,s.offset,s.depth)
const svgNS="http://www.w3.org/2000/svg"
const photos=$('images')?JSON.parse($('images').textContent):null
$('images')?.remove()
const pool=new Map()
function imageFor(clip,n){
 const name=clip+'-'+n
 if(!pool.has(name)){
   const pic=new Image()
   pic.decoding='async'
   pic.dataset.frame=name
   pic.src=photos?photos[name]:'research/signs/frames/IMG_'+clip+'-frame-'+String(n).padStart(4,'0')+'.webp'
   pool.set(name,pic)
   if(pool.size>7)pool.delete(pool.keys().next().value)
 }
 return pool.get(name)
}
function storeCSV(id,csv,name){
 const a=$(id)
 a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
 a.download=name
}
storeCSV('file',table(),'rennes-panel-samples.csv')
if($('extraData'))storeCSV('extra',$('extraData').textContent.trim()+'\n','rennes-extra-scores.csv')
else{
 $('extra').href='research/signs/extra.csv'
 $('extra').download='rennes-extra-scores.csv'
}
$('src').href+='/tree/'+revision
function translate(){
 document.documentElement.lang=lang
 document.documentElement.classList.toggle('dark',dark)
 document.title=w('category')+' · '+w(s.view)+' · Edge Vision'
 if(booklet){
  $('back').href='index.html'
  $('back').querySelector('span').textContent=w('records')
 }else $('back').href='https://vision.atrn.ai/?lang='+lang
 for(const el of document.querySelectorAll('[data-t]'))el.textContent=w(el.dataset.t)
 for(const id of ['prev','next','left','right','home','theme','top','plus','minus'])label(id,w(id))
 label('timeline',w('record'))
 label('spatial',w('guide'))
 for(const k of ['home','top'])set(k,w(k))
 set('theme',dark?'☼':'☾')
 $('lang').value=lang
 $('notes').replaceChildren(...notes.map(([name,body])=>{
  const p=document.createElement('p'),b=document.createElement('b')
  b.textContent=pick(name);p.append(b,pick(body))
  return p
 }))
 $('clip').replaceChildren(...sources.map(id=>new Option(w('clip'+id),id)))
 $('clip').value=s.clip
}
function syncURL(){
 const p=new URLSearchParams({...query(s),lang})
 if(hosted)p.set('theme',dark?'dark':'light')
 else if(dark)p.set('theme','dark')
 else if(matchMedia('(prefers-color-scheme:dark)').matches)p.set('theme','light')
 try{history.replaceState(null,'','?'+p.toString())}catch{}
}
function playLabel(){
 const state=timer?'pause':continueAt?'resume':'play'
 label('play',w(state))
 pressed('play',timer)
 set('play',timer?'Ⅱ':'▶')
}
function stop(paused=false){
 clearInterval(timer)
 timer=null
 continueAt=paused&&s.frame<items().length-1
 playLabel()
}
function setup(){
 translate()
 document.body.dataset.pane=s.view
 document.body.classList.toggle('tall',source().height>source().width)
 for(const b of $('steps').children)b.setAttribute('aria-pressed',String(b.dataset.pane===s.view))
 for(const [id,k] of [['ask','Q'],['hint','H'],['measure','Metric'],['chartname','Chart'],['caveat','C']])set(id,w(s.view+k))
 $('alt').querySelector('span').textContent=w(roll()?'near':'fixed')
 for(const id in visible)pressed(id,visible[id])
 show('before',roll())
 show('geometry',post())
 show('legend',!post())
 show('adjust',post())
 show('threshold',roll())
 show('review',roll())
 show('collection',!roll())
 if(post()){
  if(!space&&!failed)space=sightLines($('spatial'),()=>{space=null;failed=true;setup()})
  show('spatial',!!space)
  $('plane').toggleAttribute('hidden',!!space)
  document.querySelector('.cameras').hidden=!space
  set('sceneTitle',w(space?'three':'flat'))
 }
 $('timeline').max=items().length-1
 $('limit').value=s.threshold
 $('offset').value=s.offset
 $('depth').value=s.depth
 $('chart').replaceChildren(...items().map((r,i)=>{
  const b=document.createElement('button')
  b.append(document.createElement('i'))
  if(s.view==='track')b.append(document.createElement('i'))
  b.onclick=()=>select(i)
  return b
 }))
 set('start',rowId(items()[0]))
 set('end',rowId(items().at(-1)))
 playLabel()
 render()
}
function drawMarks(r,g=$('marks')){
 if(roll()&&g===$('marks'))drawMarks(items()[Math.max(0,s.frame-1)],$('previousMarks'))
 const {width,height}=source()
 g.setAttribute('viewBox','0 0 '+width+' '+height)
 g.replaceChildren()
 const unit=Math.max(width,height)/1050
 const t=unit*(post()?6:3.6)
 function draw(tag,attrs){
  const el=document.createElementNS(svgNS,tag)
  for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v)
  g.append(el);return el
 }
 function poly(quad,color,line,weight=t){
  const points=quad.map(p=>p.join(',')).join(' ')
  for(const [pen,w]of [['#00182799',weight+unit*2.1],[color,weight]])
   draw('polygon',{points,stroke:pen,'stroke-linejoin':'round','stroke-width':w,'stroke-dasharray':line||'none',fill:'none'})
 }
 if(post()){
  const info=occlusion(r)
  draw('rect',{x:info.left,y:0,width:info.span,height,fill:'#ff792786',stroke:'#ffbf6c','stroke-width':unit*4})
  if(info.region.length)draw('polygon',{points:info.region.map(v=>v.join(',')).join(' '),fill:'#c93800b8'})
  poly(r.track,'#40fadd')
  return
 }
 if(visible.guard)poly(r.track,'#21f7c6','',t*1.55)
 if(visible.alt)poly(roll()?r.near:items()[0].truth,'#ff9d3e',[unit*15,unit*7],t*1.45)
 if(visible.ground)poly(r.truth,'#fff',[unit*4,unit*9],t*.8)
 if(visible.guard)for(const [cx,cy]of r.track)draw('circle',{cx,cy,r:6.8*unit,fill:'#22ffd1',stroke:'#073644','stroke-width':2*unit})
}
function plan(r,info){
 const {width}=source()
 const x=n=>23+354*n/width
 const lo=x(Math.min(...r.track.map(p=>p[0]))),hi=x(Math.max(...r.track.map(p=>p[0])))
 const cut=265-228*info.depth
 const line=(x1,y1,x2,y2,color,size=1.7)=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+color+'" stroke-width="'+size+'"/>'
 let out=''
 for(let i=0;i<19;i++){
  const u=lo+(hi-lo)*i/18
  const c=200+(u-200)*info.depth
  if(u>=x(info.left)&&u<=x(info.right)){
   out+=line(200,265,c,cut,'#e98440')
   out+=line(c,cut,u,37,'#dd6d262c')
  }else out+=line(200,265,u,37,'#099b8a')
 }
 out+=line(lo,37,hi,37,'currentColor',10)
 out+=line(200+(x(info.left)-200)*info.depth,cut,200+(x(info.right)-200)*info.depth,cut,'#ea7833',9)
 $('plane').innerHTML=out+'<circle cx="200" cy="265" r="9" fill="currentColor"/>'
}
async function present(r){
 const token=++renderTicket
 const img=imageFor(s.clip,r.n)
 const previous=items()[Math.max(0,s.frame-1)]
 const before=roll()?imageFor(s.clip,previous.n):null
 const need=before&&before!==img?[img,before]:[img]
 try{await Promise.all(need.map(pic=>pic.complete&&pic.naturalWidth?undefined:pic.decode()))}
 catch{
  if(renderTicket===token)set('current',pick('사진을 읽지 못했습니다.|Image unavailable|画像を表示できません'))
  return
 }
 if(renderTicket!==token)return
 const place=(id,node,alt)=>{
  const box=$(id),old=box.querySelector('img')
  if(node===old||old?.dataset.frame===node.dataset.frame&&old.dataset.frame){old.alt=alt;return}
  node.alt=alt
  if(old)old.replaceWith(node)
  else box.prepend(node)
 }
 // Clones keep the preceding and current panes independent during scrubbing.
 place('photo',img.cloneNode(),w('picAlt')+' '+rowId(r))
 if(before)place('before',before.cloneNode(),w('beforeImg')+' '+rowId(previous))
 set('prior',(s.frame?w('prevImg'):w('firstImg'))+' '+rowId(previous))
 set('current',(roll()?w('nowImg')+' ':'')+rowId(r))
 drawMarks(r)
 if(post()){
   const info=occlusion(r)
   if(space)space.show(img,source().width,source().height,r.track,info,dark)
   else plan(r,info)
 }
 const next=items()[s.frame+1]
 if(next)imageFor(s.clip,next.n)
 $('photo').dataset.ready=s.clip+'-'+r.n
}
function bars(lines){
 $('bars').replaceChildren(...lines.map(([name,value,alt])=>{
  const b=document.createElement('div')
  b.className='line'+(alt?' warm':'')
  const label=document.createElement('span');label.textContent=w(name)
  const pipe=document.createElement('div');pipe.className='rail'
  const fill=document.createElement('i');fill.style.width=(value||0)+'%';pipe.append(fill)
  const text=document.createElement('b');text.textContent=value===null?'—':short(value)
  b.append(label,pipe,text)
  return b
 }))
}
function chart(){
 const c=$('chart')
 c.style.setProperty('--showline',roll()?'block':'none')
 c.style.setProperty('--lineat',s.threshold+'%')
 for(const [i,row]of items().entries()){
  const v=post()?occlusion(row).percent:roll()?row.delta:i===0?null:row.fixed
  const b=c.children[i]
  b.title=rowId(row)+' · '+(v===null?w('baseline'):s.view==='track'?w('fixed')+' '+short(v)+' · '+w('guard')+' '+short(row.iou):short(v))
  if(roll()){
   b.dataset.slip=String(i>0&&Number.isFinite(row.nearIou)&&row.nearIou<overlapFloor)
   b.title+=' · '+w(review(items(),i,s.threshold))
  }
  b.setAttribute('aria-label',b.title)
  b.setAttribute('aria-current',String(i===s.frame))
  b.dataset.alert=String(roll()&&v>=s.threshold)
  b.firstChild.style.height=(v||0)+'%'
  b.firstChild.hidden=v===null
  if(b.childElementCount===2){b.lastChild.hidden=!i;b.lastChild.style.height=row.iou+'%'}
 }
}
function best(fn){
 const vals=items().map(fn)
 return vals.indexOf(Math.max(...vals))
}
function metric(r){
 const initial=s.frame===0
 const result=(v,tag,flag=false)=>{
  set('headline',v===null?'—':short(v))
  set('tag',w(tag));$('tag').classList.toggle('alert',flag)
 }
 const finding=(line,explanation,action,target)=>{
  set('insight',pick(line));set('nextStep',pick(explanation))
  set('jump',w(action)+' →')
  $('jump').onclick=()=>{
    target()
    if($('view').getBoundingClientRect().top<0)$('view').scrollIntoView({block:'start'})
  }
 }
 if(post()){
  const p=occlusion(r).percent
  result(p,'scenario')
  bars([['open',p],['covered',100-p,true]])
  const worst=best(r=>100-occlusion(r).percent)
  set('offval',integer(s.offset))
  set('depval',integer(s.depth))
  const clear=p>=99.995
  const same=worst===s.frame
  set('align',w(clear?'resetPost':'clear'))
  finding(clear?'이 사진에서는 가려지지 않습니다|Clear in this photo|この画像では遮りなし':'기둥에 가린 부분은 '+short(100-p)+'입니다|The post hides '+short(100-p)+'|柱で隠れる割合は'+short(100-p),
   clear?'다른 사진도 넘겨 보세요. 카메라 구도가 바뀌면 같은 위치의 기둥이 광고를 가릴 수 있습니다.|Step through other images. The same screen position can block the display in another framing.|他の画像で構図が変わると、同じ画面位置の柱でも広告を遮る場合があります。':
   '기둥을 카메라에서 멀리 옮겨 보세요. 실제 폭을 같게 두면 사진에 찍히는 기둥 폭은 줄어듭니다.|Move the post farther from the camera. Its width in the image shrinks while the model width stays fixed.|柱をカメラから離すと、同じ幅でも写る範囲が狭くなります。',
   same?'instructions':'worst',()=>same?changeView('track'):select(worst))
  return
 }
 if(roll()){
  const states=items().map((_,i)=>review(items(),i,s.threshold))
  const state=states[s.frame]
  const flag=state==='candidate'||state==='both'
  const held=state==='hold'
  result(held?null:r.delta,state,flag||held)
  set('limitval',integer(s.threshold))
  bars([['near',initial?null:r.nearIou,true],['guard',initial?null:r.iou]])
  set('decision',w(state)+(initial||held?'':' · '+w('near')+' IoU '+short(r.nearIou)+' · Δ '+short(r.delta)))
  for(const type of ['drift','candidate']){
   const target=nextReview(states,s.frame,type)
   const button=$(type)
   button.disabled=target<0||target===s.frame
   set(type,w(type==='drift'?'slipKey':'changeKey')+(target<0?' · '+w('noCase'):' → '+rowId(items()[target])))
   button.onclick=()=>{
    select(target)
    if($('view').getBoundingClientRect().top<0)$('view').scrollIntoView({block:'start'})
   }
  }
  const why=held?'holdWhy':flag?'changeWhy':state==='drift'?'driftWhy':'switchH'
  finding(initial?words.baseline:words[why],words.reviewKey,'testPost',()=>changeView('block'))
  return
 }
 result(initial?null:r.iou,initial?'baseline':r.exterior?'switchOver':'inside')
 bars([['fixed',initial?null:r.fixed,true],['guard',initial?null:r.iou]])
 const index=best(row=>row.iou-row.fixed)
 const gap=r.iou-r.fixed
 const action=index===s.frame?'readMore':'gap'
 finding(initial?'첫 장의 네 점은 사람이 지정했습니다|Four starting points are provided|最初の4隅は手動で指定':
   r.fixed<.05?'첫 장의 틀을 완전히 벗어났습니다|No overlap with the first outline|初期枠から完全に外れました':
   gap>=0?'추적 후 일치도가 '+gap.toFixed(1)+'%p 높습니다|Tracking adds '+gap.toFixed(1)+' percentage points|追跡で'+gap.toFixed(1)+'ポイント改善':
   '이 장면은 고정한 틀이 더 가깝습니다|The fixed outline fits better here|この画像は初期枠の方が近いです',
   initial?'첫 장은 평가에서 뺍니다. 다음 장부터 사람이 표시한 위치와 추적 결과를 비교합니다.|This seed is excluded from scoring. The following samples are compared against human outlines.|初期画像は評価対象外です。次の画像から正解枠と比較します。':
   '주황색 틀만 보면 엉뚱한 곳을 검사할 수 있습니다. 사진 밑에서 선을 하나씩 끄고 켜 보세요.|A fixed box may inspect the wrong patch. Toggle each outline beneath the photo to compare.|初期枠のままでは別の場所を確認しかねません。写真下の凡例で線を切り替えてください。',
   action,()=>action==='readMore'?changeView('switch'):select(index))
}
function render(){
 const r=current()
 $('timeline').value=s.frame
 $('timeline').setAttribute('aria-valuetext',rowId(r))
 set('frame',count(s.frame+1)+' / '+items().length)
 $('prev').disabled=s.frame===0
 $('next').disabled=s.frame===items().length-1
 present(r)
 metric(r);chart()
 syncURL()
}
function select(frame){
 s.frame=clamp(frame,0,items().length-1)
 stop(true)
 render()
}
function changeView(view){
 stop()
 Object.assign(s,landing(view),{offset:50,depth:44})
 if(space&&view==='block')space.action('home')
 for(const k in visible)visible[k]=true
 setup()
}
for(const b of $('steps').children)b.onclick=()=>changeView(b.dataset.pane)
for(const k of ['guard','alt','ground'])$(k).onclick=()=>{
 visible[k]=!visible[k]
 pressed(k,visible[k])
 drawMarks(current())
}
$('clip').onchange=()=>{
 stop()
 s.clip=$('clip').value
 s.frame=post()?8:Math.min(items().length-1,12)
 setup()
}
for(const id of ['left','right','minus','plus','home','top'])$(id).onclick=()=>space?.action(id)
$('prev').onclick=()=>select(s.frame-1)
$('next').onclick=()=>select(s.frame+1)
$('timeline').oninput=e=>select(+e.target.value)
$('play').onclick=()=>{
 if(timer){stop(true);return}
 if(!continueAt||s.frame>=items().length-1)s.frame=0
 render()
 timer=setInterval(()=>{
  s.frame++
  render()
  if(s.frame===items().length-1)stop()
 },roll()?810:430)
 playLabel()
}
for(const [el,key] of [['offset','offset'],['depth','depth'],['limit','threshold']])$(el).oninput=e=>{
 stop(true);s[key]=Number(e.target.value);render()
}
$('align').onclick=()=>{
 stop(true)
 const r=current()
 if(occlusion(r).percent>=99.995){s.offset=50;s.depth=44}
 else{
  const {width,height}=source()
  const options=Array.from({length:101},(_,i)=>i).map(x=>({x,change:Math.abs(x-s.offset),p:sight(r.track,width,height,x,s.depth).percent}))
  options.sort((a,b)=>b.p-a.p||a.change-b.change)
  s.offset=options[0].x
 }
 $('offset').value=s.offset
 $('depth').value=s.depth
 render()
}
$('lang').onchange=()=>{lang=$('lang').value;setup()}
$('theme').onclick=()=>{dark=!dark;setup()}
if(hosted){
 window.addEventListener('visionlanguage',()=>{
  const next=document.documentElement.lang
  if(next!==lang){lang=next;setup()}
 })
 new MutationObserver(()=>{
  const night=!document.documentElement.classList.contains('day')
  if(dark!==night){dark=night;setup()}
 }).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)stop(true)})
setup()
