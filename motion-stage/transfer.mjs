import {follow,stations} from './transfer-model.mjs';
import {readTransfer,checkMovie,windowFor} from './transfer-input.mjs';
import {locale} from './transfer-i18n.mjs';
const $=id=>document.getElementById(id), film=$('film'), query=new URLSearchParams(location.search);
const work=document.querySelector('.work');
const darkDefault=matchMedia('(prefers-color-scheme:dark)').matches;
let language=query.get('lang')||(document.getElementById('demo-menu')?document.documentElement.lang:navigator.language.slice(0,2));
if(!['en','ko','ja'].includes(language))language='en';
let s=locale(language), dark=query.has('theme')?query.get('theme')==='dark':darkDefault;
let session=query.get('task')==='return'?'return':'transfer', recording, report, bench;
let local=null,baseline=null,readerTask=null;
const area=()=>local?.area??stations[session];
let loading=true, faulty=false, generation=0, n=0, animation=0, layer='rig', fallback=false;
let gap=0, testStart=0, previousTrip=-1, frameMode='free', depthError=false;
const img=new Map(), url='./assets/workbench/';
const set=(key,value)=>{if($(key).textContent!==value)$(key).textContent=value;};
const title=(el,key)=>{el.title=s(key);el.setAttribute('aria-label',s(key));};
const chosen=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
const stamp=i=>(i/(recording?.fps||30)).toFixed(2);
const trip=()=>Math.max(0,report?.cycles.findLastIndex(c=>c.grip-15<=n)??0);
const board=()=>!!area().returnsToStart;
const labels=()=>board()?['returnLift','returnCarry','returnDrop']:['grip','lift','lower','withdraw','checkRest'];
const testWindow=j=>!local?board()?113:[91,262,394][j]:
  area().hand==='both'?windowFor(baseline,baseline?.cycles[j]):null;
const toGap=j=>testWindow(j)??baseline?.cycles[j]?.lift??0;
const atStep=(cycle,key)=>key==='rest'?cycle?.rest?.last:cycle?.[key];
const split=id=>id==='grip'?'grip':id==='returnLift'?'lift':id==='returnCarry'||id==='lower'?'arrival':id==='returnDrop'?'drop':id==='withdraw'?'away':id==='checkRest'?'rest':id;
function theme(){
 document.body.classList.toggle('dark',dark);
 chosen($('theme'),dark);bench?.theme(dark);coords();schedule();
}
function coords(){
 const target=new URL(location.href);
 target.searchParams.set('lang',language);target.searchParams.set('task',session);
 target.searchParams.set('theme',dark?'dark':'light');
 history.replaceState(null,'',target);
 document.body.dataset.motionTask=session;
 for(const key of ['parent','detail']){
   const link=new URL($(key).href);
   link.searchParams.set('lang',language);link.searchParams.set('theme',dark?'dark':'light');
   $(key).href=link;
 }
}
function intro(){
 set('title',s(board()?'askBoard':'ask'));
 set('gapSummary',s(board()?'summaryBoard':'summaryTransfer'));
 set('hint',s(board()?'boardLead':'lead'));
 set('stationA',s(board()?'sourceTable':'sourceBoard'));set('stationB',s('target'));
 for(const name of Object.keys(stations))chosen($(name),!local&&session===name);
 chosen($('fileTool'),local);
 document.querySelector('.layers').hidden=!!local||fallback;
 $('sampleSource').hidden=!local;
 set('derivation',s(local?'localCalculation':'derive'));
 set('constraints',s(local?'localLimits':'limits'));
 if(local){
   set('title',s('userTask'));
   set('hint',s(baseline?.cycles.length?'userLead':'userNone'));
   set('stationA',s('origin'));set('stationB',s('destination'));
   set('gapSummary',s('localGap'));
 }
 document.title=$('title').textContent+' · Aetherion Edge Vision';
}
function lang(){
 s=locale(language);document.documentElement.lang=$('language').value=language;
 for(const el of document.querySelectorAll('[data-s]'))el.textContent=s(el.dataset.s);
 for(const el of document.querySelectorAll('[data-label]'))title(el,el.dataset.label);
 intro();playLabel();status();coords();controls();schedule();
}
function gateTests(which=trip()){
 const ok=testWindow(which)!=null;
 for(const b of $('testset').children)b.disabled=faulty||loading||(!ok&&+b.dataset.gap!==0);
 if(!gap)set('maskInfo',s(ok?'maskInfo':'localGap'));
}
function status(){
 work.setAttribute('aria-busy',String(loading));
 set('status',faulty?s('failed'):loading?s('loading'):'');
 for(const el of document.querySelectorAll('.time button,.time input,.time select,#testset button,#save')){
   el.disabled=loading||faulty;
 }
 if(loading||faulty){
    for(const key of ['observed','sourceTime','phase','decision','evidence','height','distance','elapsed','total'])set(key,'');
    for(const key of ['stationA','stationB','focusPoint'])$(key).hidden=true;
    for(const key of ['plot','overlay','map']){const c=$(key);c.getContext('2d').clearRect(0,0,c.width,c.height)}
 }else{gateTests();previousTrip=-1;}
}
function playLabel(){
 const paused=film.paused||film.ended;
 title($('play'),paused?'play':'pause');
 $('play').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paused?'M6 3 21 12 6 21Z':'M5 4h5v16H5zM14 4h5v16h-5z')+'"/></svg>';
}
function controls(){
 if(!report)return;
 $('trips').replaceChildren();
 if(report.cycles.length>1)report.cycles.forEach((c,j)=>{
   const b=document.createElement('button');
   b.textContent=language==='en'?s('round')+' '+(j+1):(j+1)+s('round');
   b.onclick=()=>{if(gap)mask(testWindow(j)==null?0:gap,j);else seek(toGap(j)+2);};$('trips').append(b);
 });
 $('jumps').replaceChildren(...labels().map(k=>{
   const b=document.createElement('button');b.textContent=s(k);b.dataset.step=split(k);
   b.onclick=()=>seek(atStep(report.cycles[trip()],b.dataset.step));return b;
 }));
 previousTrip=-1;
 for(const b of $('testset').children)chosen(b,+b.dataset.gap===gap);
 if(gap===5) {
   const errors=[];
   for(let i=testStart;i<testStart+gap;i++){
     if(!report.rows[i]?.repaired[0]||!recording.frames[i]?.hands?.[0])continue;
     const raw=recording.frames[i].hands[0];
     report.rows[i].hands[0].forEach((p,j)=>errors.push(Math.hypot(...p.map((v,k)=>v-raw[j][k]))));
   }
   const mean=errors.reduce((a,b)=>a+b,0)/errors.length;
   set('maskInfo',Number.isFinite(mean)?s('overlayShort')+' '+mean.toFixed(1)+' mm':s('invalidMask'));
 }else set('maskInfo',s(gap?'overlayLong':'maskInfo'));
 gateTests();
}
function mask(size,which=trip()){
 if(!recording||loading||faulty||size&&testWindow(which)==null)return;
 gap=size;testStart=toGap(which);
 report=follow(recording,area(),{hideHand:(i,side)=>!side&&i>=testStart&&i<testStart+gap});
 controls();seek(testStart+2);
}
function promptFrame(){
 const which=trip();
 if(previousTrip!==which){
   const cycle=report.cycles[which];
   [...$('trips').children].forEach((b,k)=>chosen(b,k===which));
   for(const b of $('jumps').children){
     const sample=atStep(cycle,b.dataset.step);
     b.disabled=sample==null;b.title=b.disabled?'':stamp(sample)+' s';
   }
   gateTests(which);previousTrip=which;
 }
 const c=report.cycles[which];
 const active=labels().map(split).filter(k=>atStep(c,k)!=null && n>=atStep(c,k)).at(-1);
 for(const b of $('jumps').children)chosen(b,active===b.dataset.step);
}
function caption(row){
 const hidden=row.mode==='missing', fixed=row.repaired.some(Boolean);
 const stage=hidden?'missing':row.mode;
 set('phase',s(row.endpoint?'checkRest':stage));
 let keys;
 const previous=report.cycles.findLast(c=>c.away!=null&&n>=c.away);
 const observing=previous&&n-previous.away<14&&(row.cycle<0||row.cycle===previous.id);
 if(hidden)keys=gap?['withheld','invalidMask']:['unavailable','notTracked'];
 else if(fixed)keys=['gapTitle','gapDetail'];
 else if(observing&&previous.interrupted)keys=['routeGap','routeDetail'];
 else if(observing&&previous.rest&&n>=previous.rest.last)keys=['objectRest','restDetail'];
 else if(observing)keys=['handLeft',previous.rest?'waitRest':'noRest'];
 else if(local){
   if(row.mode==='place'&&board())keys=['backAtStart','noRest'];
   else if(['lower','place'].includes(stage))keys=['atGoal','atGoalText'];
   else if(['carry','lift'].includes(stage))keys=['travelling','travellingText'];
   else keys=['noGrip','noGripText'];
 }
 else if(board()){
   const k=row.mode==='place'?'board3':row.cycle>=0?'board2':'board1';
   keys=[k,k+'Why'];
 }
 else if(['lower','place'].includes(stage))keys=['down','downWhy'];
 else if(['carry','lift'].includes(stage))keys=['held','heldWhy'];
 else keys=['near','waiting'];
 set('decision',s(keys[0]));set('evidence',s(keys[1]));
 set('observed',s(row.endpoint?'sample':hidden?gap?'withheld':'handsMissing':fixed?'predicted':row.observed?local?'reported':'seen':row.point?'predicted':'unknown'));
 $('observed').classList.toggle('warn',!row.endpoint&&(!row.observed||fixed||hidden));
 set('sourceTime','#'+String(recording.first+n));
 const height=row.endpoint?area().start[1]-row.endpoint[1]:row.height;
 set('height',height==null?'—':(height>=5?'+':'')+(Math.round(height/10)||0)+' cm');
 const wrists=row.hands.map(h=>h?.[0]);
 set('distance',wrists.every(Boolean)?Math.round(Math.hypot(...wrists[0].map((a,i)=>a-wrists[1][i]))/10)+' cm':'—');
 set('elapsed',stamp(n));$('seek').value=n;$('seek').setAttribute('aria-valuetext',stamp(n)+' s');
 set('sceneKey',s(fallback?'no3d':depthError?'depthFail':layer==='depth'?'cloud':'schematic'));
 promptFrame();
}
function mode(view){
 frameMode=view;bench?.look(view);schedule();
 for(const key of ['over','sensor'])chosen($(key),key===view);
 $('plus').disabled=$('minus').disabled=view==='sensor';
}
function switchLayer(next){
 layer=local?'rig':next;depthError=false;
 for(const name of ['rig','depth'])chosen($(name),name===next);
 schedule();
}
async function fetchAtlas(k){
 const id=session+'-'+k;
 if(local||img.has(id)||!bench||k>=recording.frames.length/120)return;
 const version=generation;
 img.set(id,null);
 try{
   const image=await bench.cloud.load(session,k*120);
   img.set(id,image);schedule();
 }catch{
   if(version===generation){switchLayer('rig');depthError=true;}
   img.delete(id);
 }
}
async function load(name,own=null){
 film.pause();film.onseeked=null;
 if(local)URL.revokeObjectURL(local.movie);
 local=own;baseline=null;
 if(local)switchLayer('rig');
 const token=++generation;session=name;intro();coords();
 loading=true;faulty=false;recording=report=null;gap=0;status();n=0;
 const metadata=new Promise((ok,no)=>{
   film.onloadedmetadata=ok;
   film.onerror=()=>{if(generation===token){loading=false;faulty=true;status();}no(Error('Video unavailable'))};
 });
 film.src=own?.movie??url+name+'.mp4';film.load();
 try{
   const [data]=await Promise.all([own?.record??fetch(url+name+'.json').then(res=>res.json()),metadata]);
   if(generation!==token)return;
   if(Math.abs(film.duration-data.frames.length/data.fps)>.04)throw Error('Recording length mismatch');
   recording=data;report=baseline=follow(recording,area());intro();
   if(!own&&!report.cycles.length)throw Error('No transfer');
   $('seek').max=data.frames.length-1;set('total','/ '+stamp(data.frames.length));
   film.playbackRate=Number($('rate').value);
   if(bench)bench.build(name,area(),recording);
   controls();mode('free');
   n=own?report.cycles[0]?.lift??report.rows.find(x=>x.observed)?.i??0:board()?139:96;
   film.onseeked=()=>{
     if(generation===token){if(loading){loading=false;status();}schedule();}
   };
   film.currentTime=(n+.25)/recording.fps;
 }catch{
   if(generation===token){loading=false;faulty=true;status();}
 }
}
function seek(i){
 if(faulty||loading||!report||i==null)return;
 film.pause();n=Math.min(report.rows.length-1,Math.max(0,Math.round(i)));
 film.currentTime=(n+.25)/recording.fps;schedule();
}
function toggle(){
 if(faulty||loading||!report)return;
 if(!film.paused){film.pause();return;}
 if(film.ended||n>=report.rows.length-1)film.currentTime=0;
 film.play().catch(playLabel);
}
const fingers=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
function overlay(r){
 const g=$('overlay').getContext('2d');g.clearRect(0,0,960,600);
 if(!$('points').checked)return;
 const [u,v,w,x,y,z,q]=recording.frames[n].head;
 const [f,cx,cy]=recording.cal;
 const map=([a,b,c])=>{
    const X=a*.001-u,Y=b*.001-v,Z=c*.001-w;
    const A=-2*(y*Z-z*Y),B=-2*(z*X-x*Z),C=-2*(x*Y-y*X);
    const d=Z+q*C-x*B+y*A;
    if(d<.04)return null;
    return [cx+f*(X+q*A-y*C+z*B)/d,cy+f*(Y+q*B-z*A+x*C)/d];
 };
 g.lineCap=g.lineJoin='round';
 r.hands.forEach((hand,k)=>{
   if(!hand)return;
   const points=hand.map(map);if(points.some(p=>!p))return;g.setLineDash(r.repaired[k]?[5,6]:[]);
   g.beginPath();for(const chain of fingers)chain.forEach((j,h)=>h?g.lineTo(...points[j]):g.moveTo(...points[j]));
   g.lineWidth=6;g.strokeStyle='#0b253569';g.stroke();g.lineWidth=3;g.strokeStyle=r.repaired[k]?'#ffe071':k?'#ffb985':'#74ffdc';g.stroke();
   for(const j of [0,4,8,12,16,20]){
     g.fillStyle='#fcffff';g.beginPath();g.arc(...points[j],3.5,0,2*Math.PI);g.fill();
   }
 });
 g.setLineDash([]);
 if(r.endpoint||r.point){
   const uv=map(r.endpoint||r.point);if(!uv)return;
   const [x,y]=uv;g.beginPath();g.arc(x,y,board()?31:23,0,Math.PI*2);
   g.lineWidth=8;g.strokeStyle='#112839a9';g.stroke();g.lineWidth=4;g.strokeStyle=r.endpoint?'#5affcd':'#ffec69';g.stroke();
 }
}
function chart(){
 const c=$('plot'),w=c.clientWidth,h=c.clientHeight,k=Math.min(2,devicePixelRatio||1);
 if(!w||!h)return;
 if(c.width!==Math.round(w*k)||c.height!==Math.round(h*k)){c.width=Math.round(w*k);c.height=Math.round(h*k);}
 const style=getComputedStyle(document.body),colour=name=>style.getPropertyValue('--'+name).trim();
 const ctx=c.getContext('2d'), x=j=>2+(w-4)*j/(report.rows.length-1), base=h-17;
 ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,w,h);
 for(const cycle of report.cycles){
   const a=x(cycle.lift), b=x(cycle.drop??cycle.arrival??report.rows.length-1);
   ctx.fillStyle=colour('selected');ctx.fillRect(a,4,b-a,base-4);
   if(cycle.rest){
     ctx.fillStyle=colour('accent');
     ctx.fillRect(x(cycle.rest.first)-1,3,Math.max(4,x(cycle.rest.last)-x(cycle.rest.first)),4);
   }
 }
 ctx.fillStyle=colour('rule');ctx.fillRect(0,base,w,1);
 ctx.font='500 10px system-ui';
 for(let j=0;j<report.rows.length;j+=recording.fps*(w<500?2:1)){
   ctx.fillStyle=colour('rule');ctx.fillRect(x(j),5,1,base-5);
   ctx.fillStyle=colour('muted');ctx.textAlign=j?'center':'left';ctx.fillText(stamp(j).slice(0,-3)+'s',x(j),h-3);
 }
 const peak=local?Math.max(245,...report.cycles.map(c=>c.peak+15)):245;
 const y=v=>base-Math.max(0,Math.min(1,v/peak))*(base-5);
 if(gap){ctx.fillStyle='#ef973f66';ctx.fillRect(x(testStart),4,x(testStart+gap)-x(testStart),base-4);}
 ctx.beginPath();ctx.strokeStyle=colour('graph');ctx.lineWidth=2;ctx.lineJoin='round';
 let drawing=false;
 for(const r of report.rows){
   if(r.height==null){drawing=false;continue;}
   if(drawing)ctx.lineTo(x(r.i),y(r.height));else ctx.moveTo(x(r.i),y(r.height));
   drawing=true;
 }
 ctx.stroke();
 ctx.fillStyle=colour('ink');ctx.fillRect(x(n)-.9,4,1.8,base-2);
 const v=report.rows[n].height;
 if(v!=null){ctx.beginPath();ctx.arc(x(n),y(v),3.6,0,Math.PI*2);ctx.fill();}
}
function drawPlan(r) {
 const c=$('map'),g=c.getContext('2d');c.width=c.clientWidth*2;c.height=c.clientHeight*2;
 const stationsHere=area();
 const {start,end}=stationsHere;
 const scale=Math.max(540,Math.abs(start[0]-end[0])+260,Math.abs(start[2]-end[2])+260);
 const xy=p=>local?[c.width*(.5-(p[2]-(start[2]+end[2])/2)/scale),
   c.height*(.5-(p[0]-(start[0]+end[0])/2)/scale)]:[c.width*(.5-(p[2]-(stationsHere.start[2]+stationsHere.end[2])/2)/(board()?650:1030)),c.height*(.7-(p[0]-115)/570)];
 g.fillStyle='#658c9955';
 for(const spot of [stationsHere.start,stationsHere.end]){
  const [x,y]=xy(spot);g.fillRect(x-40,y-60,80,120);
 }
 g.beginPath();let started=false;
 for(const q of report.rows.slice(0,n+1)){
   if(!q.point || q.cycle<0){started=false;continue;}
   if(started)g.lineTo(...xy(q.point));else g.moveTo(...xy(q.point));started=true;
 }
 g.lineWidth=5;g.strokeStyle='#15867a';g.stroke();
 if(r.endpoint||r.point){g.beginPath();g.arc(...xy(r.endpoint||r.point),12,0,Math.PI*2);g.fillStyle=r.endpoint?'#087d75':'#ef8027';g.fill();}
}
function paint(){
 animation=0;
 if(faulty||loading||!report||film.seeking||film.readyState<2)return;
 n=Math.min(report.rows.length-1,Math.floor(film.currentTime*recording.fps+.001));
 const row=report.rows[n],k=Math.floor(n/120);
 if(bench){
   if(layer==='depth'){fetchAtlas(k);fetchAtlas(k+1);}
   const tags=bench.draw(report,n,layer,img.get(session+'-'+k));
   const pin=$('focusPoint'),pos=tags.item;
   pin.hidden=!row.endpoint||!pos||pos[0]<.06||pos[0]>.94||pos[1]<.085||pos[1]>.82||Math.abs(pos[2])>1;
   if(!pin.hidden){pin.style.left=(pos[0]*100)+'%';pin.style.top=(pos[1]*100)+'%'}
   for(const [id,p] of [['stationA',tags.start],['stationB',tags.end]]){
     $(id).hidden=layer==='depth'||frameMode==='sensor'||!pin.hidden&&Math.abs(p[0]-pos[0])<.14&&Math.abs(p[1]-pos[1])<.14||p[0]<.09||p[0]>.91||p[1]<.12||p[1]>.79||Math.abs(p[2])>1;
     if(!$(id).hidden){$(id).style.left=(p[0]*100)+'%';$(id).style.top=(p[1]*100)+'%';}
   }
 }else if(fallback)drawPlan(row);
 caption(row);overlay(row);chart();
 if(!film.paused&&!film.ended)schedule();
}
function schedule(){if(!animation)animation=requestAnimationFrame(paint);}
function save(){
 if(faulty||loading||!recording||!report)return;
 const identity=local?{input:'local',workArea:area()}:{source:'https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49',license:'CC BY 4.0',
   creator:'Humanola',terms:'https://creativecommons.org/licenses/by/4.0/',
   changes:'Recording excerpt with derived surface locations, gap tests and event estimates.',
   episode:recording.episode};
 const data={...identity,fps:recording.fps,
   description:'Approximate positions in recording frame, mm, Y down. Surface of one group near the hands. Force and individual pieces not measured.',
   withheldLeft:gap?[testStart,testStart+gap]:null,cycles:report.cycles,
   rows:report.rows.map(r=>({
      frame:r.i,sourceFrame:r.i+recording.first,hands:r.hands,interpolated:r.repaired,
      representativeSurface:r.point,endpointSurface:r.endpoint??null,supported:r.observed,validPixels:r.support,phase:r.mode
   }))};
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 link.download='hand-object-'+(local?'local':session)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
for(const key of ['transfer','return'])$(key).onclick=()=>load(key);
for(const key of ['rig','depth'])$(key).onclick=()=>switchLayer(key);
for(const b of $('testset').children)b.onclick=()=>mask(+b.dataset.gap);
for(const [id,key] of [['home','free'],['over','over'],['sensor','sensor']])$(id).onclick=()=>mode(key);
$('plus').onclick=()=>bench?.zoom(.82);$('minus').onclick=()=>bench?.zoom(1.20);
$('language').onchange=e=>{language=e.target.value;lang();};
$('theme').onclick=()=>{dark=!dark;theme();};
$('points').onchange=schedule;
$('save').onclick=save;
$('play').onclick=toggle;
$('prev').onclick=()=>seek(n-1);$('next').onclick=()=>seek(n+1);
$('seek').oninput=e=>seek(+e.target.value);
$('rate').onchange=e=>{film.playbackRate=+e.target.value;};
film.ontimeupdate=schedule;film.onplay=film.onended=film.onpause=()=>{playLabel();schedule();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause();});
addEventListener('resize',schedule);
addEventListener('keydown',e=>{
 if($('reader').open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target===$('scene')&&e.key.startsWith('Arrow')){
   e.preventDefault();
   bench?.rotate(e.key==='ArrowLeft'?.15:e.key==='ArrowRight'?-.15:0,e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0);
   return;
 }
 if(e.target.matches('button,input,select,a,summary'))return;
 if(e.code==='Space'){e.preventDefault();toggle();}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(n+(e.key==='ArrowLeft'?-1:1));}
});
const reader=$('reader');
function updateFiles(){
 let ready=true;
 for(const [input,indicator] of [['leftVideo','pickedVideo'],['trackFile','pickedTrack']]){
   const chosen=!!$(input).files.length;
   $(input).parentElement.classList.toggle('picked',chosen);$(input).disabled=!!readerTask;
   set(indicator,s(chosen?'picked':'choose'));ready&&=chosen;
 }
 $('openRecords').disabled=!!readerTask||!ready;
}
function clearFiles(){
 if(readerTask)readerTask.abort();readerTask=null;
 $('leftVideo').value=$('trackFile').value='';
 set('inputStatus','');
 if(reader.open)reader.close();
}
$('fileTool').onclick=()=>{
 film.pause();clearFiles();updateFiles();$('requirements').open=false;
 set('templateTitle',s(session==='return'?'board':'transfer'));
 $('getSampleVideo').href=url+session+'.mp4';
 $('getSampleLog').href=url+session+'.json';
 reader.showModal();
};
$('dismiss').onclick=clearFiles;
reader.oncancel=e=>{e.preventDefault();clearFiles();};
for(const id of ['leftVideo','trackFile'])$(id).onchange=()=>{set('inputStatus','');updateFiles();};
function validateMovie(movie,size,signal){
 return new Promise((ok,no)=>{
   const clip=document.createElement('video');
   const finish=error=>{
     signal.removeEventListener('abort',stop);clearTimeout(timer);
     clip.onloadeddata=clip.onerror=null;
     clip.removeAttribute('src');clip.load();
     error?no(error):ok();
   };
   const stop=()=>finish(Error('badFilm'));
   const timer=setTimeout(stop,12000);
   if(signal.aborted){stop();return;}
   clip.onloadeddata=()=>{try{checkMovie(clip,size);finish();}catch(err){finish(err);}};
   clip.onerror=stop;
   signal.addEventListener('abort',stop,{once:true});
   clip.muted=true;clip.playsInline=true;clip.preload='auto';clip.src=movie;
 });
}
$('openRecords').onclick=async()=>{
 if(readerTask)return;
 const filmFile=$('leftVideo').files[0],pointsFile=$('trackFile').files[0];
 const task=readerTask=new AbortController();
 updateFiles();set('inputStatus',s('reading'));
 let movie;
 try{
   if(!pointsFile?.size||pointsFile.size>8*1024*1024)throw Error('badTrack');
   if(!filmFile?.size||filmFile.size>150000000||await filmFile.slice(4,8).text()!=='ftyp')throw Error('badFilm');
   const input=readTransfer(await pointsFile.text(),session);
   if(task.signal.aborted)return;
   movie=URL.createObjectURL(filmFile.slice(0,filmFile.size,'video/mp4'));
   await validateMovie(movie,input.record.frames.length,task.signal);
   if(task.signal.aborted)return;
   readerTask=null;clearFiles();load(session,{...input,movie});movie=null;
 }catch(err){
   if(task.signal.aborted)return;
   readerTask=null;updateFiles();
   const problems=['badFilm','badLength','badTrack','badPose','badSurface','badArea','badJoints'];
   set('inputStatus',s(problems.includes(err.message)?err.message:'failed'));
 }finally{
   if(movie)URL.revokeObjectURL(movie);
 }
};
addEventListener('pagehide',e=>{
 clearFiles();film.pause();
 if(local&&!e.persisted)URL.revokeObjectURL(local.movie);
});

theme();lang();switchLayer('rig');load(session);
import('./transfer-view.mjs').then(({Workbench})=>{
 bench=new Workbench($('scene'),film,schedule);
 bench.theme(dark);
 if(recording)bench.build(session,area(),recording);
 schedule();
}).catch(()=>{
 fallback=true;
 $('map').hidden=false;
 for(const el of document.querySelectorAll('.tag,.view,.zoom,.layers,#scene'))el.hidden=true;
 schedule();
});
