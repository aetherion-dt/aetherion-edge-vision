import {HandView,points} from './hands-scene.mjs';
import {clamp,chains} from './solve.mjs';
import {localise} from './hands-i18n.mjs';
const $=id=>document.getElementById(id);
const film=$('input'),scrub=$('seekHand'),canvas=$('hands'),match=$('match'),history=$('history');
const params=new URLSearchParams(location.search);
let language=params.get('lang')||(document.getElementById('demo-menu')?document.documentElement.lang:navigator.language.slice(0,2));if(!['en','ko','ja'].includes(language))language='en';
let lang=localise(language),key=[6,1,2].includes(+params.get('case'))?+params.get('case'):6;
const icons={
 play:'M7 4 20 12 7 20Z',pause:'M7 5v14m10-14v14',next:'M5 5l11 7-11 7zM19 5v14',
 down:'M5 16v4h14v-4M12 3v12m-5-5 5 5 5-5',home:'M4 8V4h4m8 0h4v4m0 8v4h-4M4 16v4h4m7-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 loop:'M16 2l4 4-4 4M20 6H9a5 5 0 0 0-5 5M8 22l-4-4 4-4M4 18h11a5 5 0 0 0 5-5',
 minus:'M5 12h14',plus:'M12 5v14M5 12h14',moon:'M20 15A8.6 8.6 0 0 1 9 4a8.7 8.7 0 1 0 11 11Z'};
const svg=k=>k?`<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${k==='pause'?4:1.9}"><path d="${icons[k]}"/></svg>`:'';
const hint=(el,t)=>{el.setAttribute('aria-label',t);el.title=t};
const mark=(b,on)=>b.setAttribute('aria-pressed',String(on));
const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
let recover=params.get('repair')!=='off';
const repairable=()=>sample?.review?.[config.mode];
const chooseEstimate=()=>{
 if(!sample?.review)return;
 for(const k of ['ego','other']){
  sample.review[k].patch.forEach((value,i)=>{
   const row=sample.timeline[i];
   row.initial??={};
   row.initial[k]??=row[k][0];
   row[k][0]=recover&&config.mode===k?value:row.initial[k];
  });
 }
};
let lenses=params.get('study')==='lenses';
const selection=()=>lenses?['ego','other','pair','raw']:['ego','web','blend','raw'];
const modeName=m=>{
 if(m==='raw')return lang('reference');
 if(lenses)return lang(m==='other'?'rightCam':m==='pair'?'mixedCam':'leftCam');
 return m==='ego'?'EgoHand':m==='web'?'MediaPipe':lang('blend');
};
const detectorStatus=(row,mode)=>mode==='other'?row.rightObserved:
 mode==='pair'?row.observed.map((a,k)=>a&&row.rightObserved[k]):row.observed;
const packed=window.__studioPack,asset=p=>packed?.['hands/'+p]??'./assets/hands/'+p;
const config={mode:'ego',depth:'surface',align:true,compare:false,trail:true,dark:(params.get('theme')||((matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light'))==='dark'};
const format=x=>Number.isFinite(x)?x.toFixed(1)+' mm':'—';
if(key===2){config.align=false;$('align').checked=false}
if(lenses){
 config.mode=params.get('eye')==='mean'?'pair':params.get('eye')==='left'?'ego':'other';
 config.align=false;$('align').checked=false;
}
let studio,index=0,sample=null,layer='marks',view='orbit',dirty=true,request=0,lineData=[],last=-1;
const flag=()=>{dirty=true};
const playLabel=()=>{
 const k=film.paused?'play':'pause';
 hint($('tap'),lang(k));hint($('go'),lang(k));$('go').innerHTML=svg(k);
};
function labels(){
 document.documentElement.lang=language;$('lang').value=language;
 document.body.dataset.theme=config.dark?'dark':'light';
 document.querySelectorAll('[data-icon],[data-t]').forEach(n=>n.innerHTML=svg(n.dataset.icon)+(n.dataset.t?lang(n.dataset.t):''));
 document.querySelectorAll('[data-aria]').forEach(n=>hint(n,lang(n.dataset.aria)));
 for(const button of $('cases').children)button.querySelector('img').src=asset('episode'+button.dataset.id+'.jpg');
 $('objectStudy').href='transfer.html?lang='+language+'&theme='+document.body.dataset.theme;
 $('bodyMode').href=(packed?'?view=body&lang=':'index.html?lang=')+language+'&theme='+document.body.dataset.theme;
 playLabel();sync();
}
function dist(points){return points?Math.hypot(...points[4].map((v,k)=>v-points[8][k]))*1000:null}
function sync(){
 if(!studio&&sample)set('wait',lang('bad3d'));
 chooseEstimate();
 const patch=repairable();
 $('repair').hidden=!patch;$('studyNote').hidden=!sample?.review;
 if(patch){
  set('range',patch.before.toFixed(1)+' → '+format(patch.after));
  mark($('before'),!recover);mark($('after'),recover);
 }
 set('caption',lang(patch?'relocate':lenses?'lensPrompt':'q'+key));
 set('design',lang(lenses?'lensDesign':'design'));
 const study=lenses?'lenses':'models';
 for(const b of $('studyMode').children)mark(b,b.dataset.study===study);
 selection().forEach((mode,k)=>{
  const el=$('choice').children[k];
  el.dataset.v=mode;el.textContent=modeName(mode);
 });
 for(const b of $('cases').children)mark(b,+b.dataset.id===key);
 for(const b of $('choice').children)mark(b,b.dataset.v===config.mode);
 for(const b of $('layers').children)mark(b,b.dataset.k===layer);
 for(const b of $('views').children)mark(b,b.dataset.key===view);
 $('largest').disabled=!sample||config.mode==='raw';
 $('ref').disabled=$('align').disabled=config.mode==='raw';
 $('l3').hidden=!(config.compare&&config.mode!=='raw');
 const right=config.mode==='other',lens=lang(right?'rightCam':'leftCam');
 const title=lenses&&config.mode!=='raw'?'EgoHand · '+modeName(config.mode):modeName(config.mode);
 set('mode',title);
 const info=layer==='label'||(config.mode==='raw'&&layer==='marks')?lang(right?'projected':'label')
    :layer==='marks'?(lenses?'EgoHand':title):lang('video');
 set('evidence',lenses?(config.mode==='pair'&&layer==='marks'?lang('averageNote'):lens+' · '+info):info);
 hint(match,lang('cam')+' · '+lens+' · '+info);
 set('how',lang(config.mode==='raw'?'raw':config.align?'how':'absolute'));
 if(sample){
  lineData=sample.timeline.map(row=>[0,1].map(k=>dist(config.mode==='raw'?row.camera[k]:row[config.mode][k]?.x)));
  report();
 }
 flag();
}
function report(){
 $('compare').replaceChildren();
 for(const mode of selection().slice(0,3)){
  const {all,common}=(lenses?sample.lenses:sample.methods)[mode];
  const card=document.createElement('section');card.dataset.picked=String(config.mode===mode);
  const title=document.createElement('strong');title.textContent=modeName(mode);card.append(title);
  for(const [name,val] of [['coverage',all.n+' / '+sample.hands],['finger',format(common.dist?.mean)],lenses?['allJoints',format(common.absolute?.mean)]:['tips',format(common.tips?.mean)]]){
   const r=document.createElement('div'),b=document.createElement('b');b.textContent=val;r.append(lang(name),b);card.append(r);
  }
  const note=document.createElement('small');note.textContent=lang('common')+' · '+common.n;card.append(note);$('compare').append(card)
 }
 set('dataQuality',lang('quality').replace('{px}',sample.cameraProjectionVs2Dpx[0].toFixed(1)));
}
async function load(caseID){
 const indexNow=++request;
 film.pause();sample=null;key=caseID;last=-1;set('wait',lang('wait'));sync();
 try{
  const name='episode'+key;match.getContext('2d').clearRect(0,0,match.width,match.height);
  const metadata=packed?asset(name+'.json'):fetch(asset(name+'.json')).then(r=>r.json());
  const movie=new Promise((ok,bad)=>{film.onloadeddata=ok;film.onerror=bad;film.src=asset(name+'.mp4');film.load()});
  const [d]=await Promise.all([metadata,movie]);if(request!==indexNow)return;
  if(!d?.timeline?.length)throw Error('motion');
  view='orbit';film.playbackRate=+$('velocity').value;
  index=({6:75,1:70,2:2})[key];
  if(d.review){
   if(config.mode!=='other')config.mode='ego';
   config.align=false;$('align').checked=false;
   sample=d;chooseEstimate();sample=null;
  }
  if(studio){
   const fetchMap=async channel=>{
    const texture=new Image();texture.src=asset(channel+caseID+'.png');
    try{await texture.decode();return texture}catch{return null}
   };
   const [stereo,shell]=await Promise.all([fetchMap('stereo'),fetchMap('shell')]);
   if(request!==indexNow)return;
   const atlas={stereo,shell};
   $('depth').disabled=!stereo&&!shell;
   $('depth').querySelector('[value="surface"]').disabled=!shell;
   $('depth').querySelector('[value="points"]').disabled=!stereo;
   studio.context.attach(atlas,d);
   studio.begin(d);studio.home(view,d.timeline[index],config);
  }
  sample=d;set('wait',studio?'':lang('bad3d'));scrub.max=sample.timeline.length-1;
  set('total','/ '+film.duration.toFixed(2)+' s');
  sync();seek(index);
 }catch(e){if(request===indexNow)set('wait',lang('error'))}
}
function overlay(row){
 const ctx=match.getContext('2d');const w=match.width,h=match.height;
 if(film.readyState<2)return;
 const useRight=config.mode==='other',height=film.videoHeight/2;
 ctx.drawImage(film,0,useRight?height:0,film.videoWidth,height,0,0,w,h);
 if(layer==='film')return;
 for(let side=0;side<2;side++){
  const label=layer==='label'||config.mode==='raw';
  const points=label?(useRight?row.fromRight[side]:row.uv[side]):row[config.mode][side]?.uv;if(!points)continue;
  const coords=points.map(p=>[p[0]*w/1920,p[1]*h/1200]);
  const fill=label?'#ffeb91':side?'#ffb667':'#66ffed';
  ctx.strokeStyle='#062b35d9';ctx.lineCap='round';ctx.lineJoin='round';
  for(const weight of [4.4,2.15]){
   ctx.lineWidth=weight;if(weight<3)ctx.strokeStyle=fill;
   ctx.beginPath();
   for(const chain of chains){ctx.moveTo(...coords[chain[0]]);for(const k of chain.slice(1))ctx.lineTo(...coords[k])}
   ctx.stroke();
  }
  ctx.beginPath();ctx.setLineDash([4,6]);ctx.moveTo(...coords[4]);ctx.lineTo(...coords[8]);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#16383f';ctx.lineWidth=1.45;
  coords.forEach((p,k)=>{
   const main=[4,8].includes(k);ctx.beginPath();ctx.arc(...p,main?5.8:2.75,0,Math.PI*2);ctx.fillStyle=main?'white':fill;ctx.fill();ctx.stroke();
  });
 }
}
function graph(){
 const W=history.clientWidth,H=history.clientHeight,k=Math.min(devicePixelRatio,2);
 if(!W||!H)return;
 const ctx=history.getContext('2d');
 if(history.width!==Math.round(W*k)||history.height!==Math.round(H*k)){history.width=Math.round(W*k);history.height=Math.round(H*k)}
 const at=n=>n/(lineData.length-1)*W,top=Math.max(90,Math.ceil(Math.max(...lineData.flat().filter(Number.isFinite))/10)*10);
 const y=v=>H-6-v/top*(H-12);
 ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);
 ctx.strokeStyle=config.dark?'#41555c':'#cfdddf';ctx.lineWidth=1;
 for(const offset of [0,.5,1]){ctx.beginPath();ctx.moveTo(0,y(top*offset));ctx.lineTo(W,y(top*offset));ctx.stroke()}
 for(let side=0;side<2;side++){
  ctx.lineWidth=1.85;ctx.lineJoin='round';ctx.strokeStyle=side?(config.dark?'#ffb68d':'#ce6028'):(config.dark?'#74f4dc':'#007968');
  ctx.beginPath();let live=false;
  lineData.forEach((p,i)=>{
   if(!Number.isFinite(p[side])){live=false;return}
   if(live)ctx.lineTo(at(i),y(p[side]));else ctx.moveTo(at(i),y(p[side]));
   live=true;
  });
  ctx.stroke();const pt=lineData[index]?.[side];
  if(pt!=null){
    ctx.beginPath();ctx.arc(at(index),y(pt),3.3,0,Math.PI*2);
    ctx.fillStyle=ctx.strokeStyle;ctx.fill();
  }
 }
 ctx.beginPath();ctx.strokeStyle=config.dark?'#f0f6ff':'#294249';ctx.lineWidth=1.1;ctx.moveTo(at(index),0);ctx.lineTo(at(index),H);ctx.stroke();
 history.setAttribute('aria-valuemin',0);history.setAttribute('aria-valuemax',lineData.length-1);history.setAttribute('aria-valuenow',index);
}
function stats(row){
 const pair=lineData[index];set('spanLeft',format(pair[0]));set('spanRight',format(pair[1]));
 const estimates=config.mode==='raw'?[]:row[config.mode].filter(Boolean);
 const error=estimates.map(item=>config.align?item.gap:item.absolute);
 set('localGap',format(error.reduce((a,b)=>a+b,0)/error.length));
 const inferred=['ego','blend','other','pair'].includes(config.mode)&&detectorStatus(row,config.mode).some((ok,i)=>!ok&&row[config.mode][i]);
 set('missing',recover&&repairable()&&index<repairable().stop?lang('relocated'):inferred?lang('noBox'):config.mode==='raw'||estimates.length===2?'':lang(estimates.length?'alone':'missing'));
 set('elapsed',(index/30).toFixed(2)+' s');scrub.value=String(index);
}
function update(){
 requestAnimationFrame(update);if(!sample||film.seeking)return;
 const next=clamp(Math.floor((film.currentTime+.0001)*30),0,sample.timeline.length-1);
 if(!dirty&&last===next)return;
 last=index=next;dirty=false;
 const row=sample.timeline[index];studio?.draw(index,config);overlay(row);graph();stats(row);
}
function toggle(){if(!sample)return;if(film.paused){if(film.ended||index===149)film.currentTime=0;film.play().catch(()=>set('wait',lang('error')))}else film.pause()}
function seek(n){if(!sample)return;film.pause();film.currentTime=(clamp(Math.round(n),0,sample.timeline.length-1)+.002)/30;flag()}
function direct(mode){if(!sample||!studio)return;view=mode;studio.home(view,sample.timeline[index],config);sync()}
function skipToMin(){
 let small=Infinity,hit=-1;
 for(const [i,values] of lineData.entries())for(const value of values)if(Number.isFinite(value)&&value<small){small=value;hit=i}
 if(hit>=0)seek(hit);
}
function largestGap(){
 if(!sample||config.mode==='raw')return;
 const metric=config.align?'gap':'absolute';
 let biggest=-1,frame=-1;
 for(const [n,record] of sample.timeline.entries()){
  const hands=record[config.mode].filter(Boolean);
  if(!hands.length)continue;
  const value=hands.reduce((total,hand)=>total+hand[metric],0)/hands.length;
  if(value>biggest){biggest=value;frame=n}
 }
 if(frame<0)return;
 config.compare=true;$('ref').checked=true;sync();seek(frame);
}
function send(){
 if(!sample)return;
 const jointNames=['wrist','thumb_cmc','thumb_mcp','thumb_ip','thumb_tip',...['index','middle','ring','pinky'].flatMap(f=>['mcp','pip','dip','tip'].map(x=>f+'_'+x))];
 const content={schema:'hand-motion/1',episode:key,firstFrame:sample.first,rateHz:30,cameraMatrix:sample.camera,
  source:'https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49',
  terms:'https://creativecommons.org/licenses/by/4.0/',
  attribution:'Humanola · Egocentric Sample · CC BY 4.0. Excerpt and model estimates.',
  coordinates:'metres, camera +X right +Y down +Z away. Pose tx ty tz qx qy qz qw camera to world. 21 joints in dataset order. L then R.',
  method:config.mode,jointNames,sides:['left','right'],originalPixels:[1920,1200],playbackPixels:[film.videoWidth,film.videoHeight/2],
  lens:config.mode==='other'?'right':config.mode==='pair'?'both':'left',
  displayLens:config.mode==='other'?'right':'left',
  cameraCoordinates:'left',
  worldFrame:'Recording-specific origin. worldJoints = R(camera quaternion) * cameraJoints + camera translation. No joint alignment to the reference is exported.',
  provenance:{camera:'Head-left intrinsics in original pixels. World transform from recorded camera pose.',
   joints:({other:'EgoHand v1 on right video, re-expressed in the left camera. Approximate calibration.',
    pair:'Arithmetic mean of left and right EgoHand v1 estimates in left camera coordinates.',
    raw:'Recorded hand tracker',web:'MediaPipe hand model with fitted camera translation',ego:'EgoHand v1, first-person setting',blend:'2 parts EgoHand to 1 part MediaPipe relative to the wrist, at the EgoHand wrist'})[config.mode]},
  notice:'Missing tracks are null. A tracked box can retain an estimate without direct detection. No contact or force labels. Review the source permissions before training.',
  frames:sample.timeline.map((r,i)=>{
   const cameraJoints=config.mode==='raw'?r.camera:r[config.mode].map(v=>v?.x??null);
   const worldJoints=r.camera.map((_,k)=>points(r,k,config.mode,false)?.map(({x,y,z})=>[x,-y,-z].map(v=>+v.toFixed(6)))??null);
   const item={frame:i,sourceFrame:sample.first+i,seconds:Math.round(i/30*1e6)/1e6,pose:r.pose,cameraJoints,worldJoints,
    pinchMm:cameraJoints.map(h=>h?+dist(h).toFixed(2):null)};
   if(['ego','blend','pair','other'].includes(config.mode))item.detectorBoxObserved=detectorStatus(r,config.mode);
   if(repairable())item.reestimated=[recover&&i<repairable().stop,false];
   if(config.mode==='pair')item.perLensBoxes={left:r.observed,right:r.rightObserved};
   return item;
  })};
 if(repairable()&&recover)content.recovery={offline:true,side:'left',anchorFrame:repairable().seed,
    frames:repairable().stop,method:'Track the hand box backwards from a later frame. Re-run EgoHand on the relocated crop.'};
 if(['pair','other'].includes(config.mode)){
   content.stereo={baselineM:sample.eyeBaseline,yCorrection:sample.verticalFit,
    equation:'x = uR / 960 - 1, y = vR / 600 - 1. Corrected row = vR + 2 * sum(c_i * x^a * y^b), a=0..3, b=0..3-a in nested order. Add baseline to X and shift Y by row correction times depth / fy.'};
  }
 const a=document.createElement('a');a.download='hands-'+key+'-'+config.mode+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(content)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function setup(){
 try{
  if(!window.WebGL2RenderingContext)throw Error('WebGL 2');
  studio=new HandView(canvas,flag,film);
 }catch{
  canvas.closest('article').hidden=true;
  film.closest('article').style.gridColumn='1 / -1';
  $('depth').hidden=true;
  for(const id of ['ref','trailHand'])$(id).closest('label').hidden=true;
 }
 $('theme').onclick=()=>{config.dark=!config.dark;labels()};
 $('lang').onchange=e=>{language=e.target.value;lang=localise(language);labels()};
 $('findGap').onclick=()=>{seek(2);layer='marks';config.align=false;$('align').checked=false;sync()};
 for(const b of $('options').children)b.onclick=()=>{
  recover=b.id==='after';film.pause();layer='marks';config.align=false;$('align').checked=false;
  if(index>=repairable().stop)seek(2);
  sync();
 };
 for(const b of $('cases').children)b.onclick=()=>load(+b.dataset.id);
 for(const b of $('layers').children)b.onclick=()=>{layer=b.dataset.k;sync()};
 for(const b of $('studyMode').children)b.onclick=()=>{
   if((b.dataset.study==='lenses')===lenses)return;
   film.pause();lenses=b.dataset.study==='lenses';
   config.mode=lenses?'other':'ego';layer='marks';
   config.align=!lenses&&key!==2;$('align').checked=config.align;
   sync();
 };
 for(const b of $('choice').children)b.onclick=()=>{config.mode=b.dataset.v;sync()};
 for(const b of $('views').children)b.onclick=()=>direct(b.dataset.key);
 for(const [id,prop] of [['ref','compare'],['align','align'],['trailHand','trail']])$(id).onchange=e=>{config[prop]=e.target.checked;sync()};
 $('closer').onclick=()=>studio?.zoom(.8);$('farther').onclick=()=>studio?.zoom(1.25);
 $('centre').onclick=()=>direct('orbit');
 $('largest').onclick=largestGap;$('nearest').onclick=skipToMin;
 $('go').onclick=$('tap').onclick=toggle;$('next').onclick=()=>seek(index+1);scrub.oninput=e=>seek(+e.target.value);
 $('velocity').onchange=e=>film.playbackRate=+e.target.value;
 $('repeat').onclick=()=>{film.loop=!film.loop;mark($('repeat'),film.loop)};
 $('depth').onchange=()=>{config.depth=$('depth').value;sync()};
 $('saveHands').onclick=send;film.onplay=film.onpause=film.onended=playLabel;film.onseeked=()=>{if(studio)studio.context.last=studio.context.lastSurface=-1;flag()};
 const pointer=e=>{const r=history.getBoundingClientRect();seek(149*(e.clientX-r.left)/r.width)};
 history.onpointerdown=e=>{history.setPointerCapture(e.pointerId);pointer(e)};
 history.onpointermove=e=>{if(history.hasPointerCapture(e.pointerId))pointer(e)};
 history.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(index+(e.key==='ArrowLeft'?-1:1))}};
 canvas.onpointerdown=()=>{for(const b of $('views').children)mark(b,false)};
 canvas.onkeydown=e=>{
  if(e.key==='Home')direct('orbit');
  else if(['+','=','-'].includes(e.key))studio?.zoom(e.key==='-'?1.25:.8);
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))studio?.move(e.key==='ArrowLeft'?.13:e.key==='ArrowRight'?-.13:0,e.key==='ArrowUp'?-.13:e.key==='ArrowDown'?.13:0);
  else return;e.preventDefault();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()});
 new ResizeObserver(flag).observe(canvas);new ResizeObserver(flag).observe(history);
 labels();load(key);requestAnimationFrame(update);
}
setup();
