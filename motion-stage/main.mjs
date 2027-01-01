import {linkShots,longestRejoin,reviewRecording} from './continuity.mjs';
import {Stage,VideoStage} from './stage.mjs';
import {dictionary} from './labels.mjs';
import {makeClip,inspectTrack,groupMoment,metrics,readAt,Reconstruction,clamp} from './solve.mjs';
const $=id=>document.getElementById(id);
const view=$('mesh'),video=$('video'),pan=$('videoPanel'),seek=$('seek');
const args=new URLSearchParams(location.search);
let language=args.get('lang')||(document.getElementById('demo-menu')?document.documentElement.lang:navigator.language.slice(0,2));
if(!['ko','ja','en'].includes(language))language='en';
let L=dictionary(language);
const samples={
  pickup:[1.65,'gem','full','lite','ego'],eleven:[1.27,'ego','full','lite'],
  ppe:[2.57,'gem','full','lite'],fall:[3.25,'gem','full','lite'],
  paired:[2.32,'full','lite'],exchange:[2.27,'linked','dual','boxes','full','lite']
};
const icons={
 play:'M7 4 20 12 7 20Z',pause:'M7 5v14m10-14v14',next:'M5 5l11 7-11 7zM19 5v14',
 video:'M5 5h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM16 10l6-3v10l-6-3',
 upload:'M4 15v5h16v-5M12 3v12m-5-7 5-5 5 5',save:'M3 16v4h18v-4M12 3v12m-5-5 5 5 5-5',
 moon:'M20.7 15A9 9 0 0 1 9 3.3 9 9 0 1 0 20.7 15Z',info:'M12 16v-5h-1m1-4h.01M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
 fit:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5m0-8a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 plus:'M12 5v14m-7-7h14',minus:'M5 12h14',repeat:'M17 2l4 4-4 4M4 12v-2a4 4 0 0 1 4-4h13M7 22l-4-4 4-4m13-2v2a4 4 0 0 1-4 4H3',
 hand:'M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6c0 10-9 10-13 4l-3-5c-1-2 1-3 2-2l2 2',
 close:'M5 5l14 14M19 5 5 19'
};
const svg=name=>name?`<svg viewBox="0 0 24 24" aria-hidden="true" width="17" height="17" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?4:1.8}" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`:'';
const clock=t=>Math.floor(t/60).toString().padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0');
const pressed=(el,val)=>el.setAttribute('aria-pressed',String(Boolean(val)));
const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)};
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
const safeName=(p)=>Object.hasOwn(samples,p)?p:'pickup';
const packed=window.__studioPack;
const asset=p=>packed?.[p]??'./assets/'+p;
const get=async p=>{
 const key='results/'+p+'.json';if(packed?.[key])return structuredClone(packed[key]);
 const res=await fetch(asset(key));if(!res.ok)throw Error('asset '+res.status);return res.json();
};
const theme=()=>document.body.dataset.theme==='dark';
document.body.dataset.theme=args.get('theme')||((matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light');
let stage,dirty=true,key=safeName(args.get('clip')),model=samples[key][1],sourceData=null,stream=null,post=null,serial=0;
let fileURL=null,clip=null,current=null,overlay='pose',loading=false;
let lastTime=-1,df=0,review=null;
const trackName=id=>'T'+String(id).padStart(2,'0');
const opts={hands:true,colour:true,trail:true};
const linkHandView=()=>{$('objectStudy').href='transfer.html?lang='+language+'&theme='+document.body.dataset.theme;$('handsLink').href=(packed?'?view=hands&':'hands.html?')+'lang='+language+'&theme='+document.body.dataset.theme};
const mark=()=>{dirty=true};
const animate=()=>{df=26;mark()};
let example='pickup',entry=null;
function intake(reason,percent=null){
 entry=reason?{reason,percent}:null;
 $('intake').hidden=!entry;
 if(!entry)return;
 const waiting=reason==='analysisPending'||reason==='cameraPending';
 const heading={permission:'checkInput',clipUnreadable:'chooseInput',processingError:'chooseInput',loadFail:'sampleIssue'};
 const hint={permission:'permissionHint',modelIssue:'modelHint',cameraPending:'privacy',analysisPending:'processing'};
 const message=L(hint[reason]||reason)+(percent==null?'':' · '+percent+'%');
 set($('intakeTitle'),L(heading[reason]||reason));
 set($('intakeHint'),message);
 set($('backToDemo'),L(waiting?'leaveInput':'backToDemo'));
 const progress=$('intakeProgress');
 progress.hidden=!waiting;
 if(percent==null)progress.removeAttribute('value');else progress.value=percent;
 if(!waiting)$('busy').textContent=message;
}
function clearReadings(){
 review=clip=current=sourceData=null;
 stage.frame=stage.clip=null;
 for(const id of ['persons','angle','features','time'])set($(id),'—');
 set($('total'),'');seek.value=0;
 for(const id of ['line','plot','trackPins']){
  const canvas=$(id);
  canvas.width=canvas.width;
 }
}
function error(reason){
 ++serial;stopProcessing();lastFile=null;
 video.onloadeddata=video.onerror=null;
 video.pause();video.removeAttribute('src');video.load();
 clearReadings();setBusy(false);describe();
 $('busy').className='error';
 intake(reason);
}
const busy=(s)=>{$('busy').className='';$('busy').textContent=s};
const setBusy=v=>{
 loading=v;
 document.body.toggleAttribute('data-fetching',v&&!!samples[key]);
 for(const id of ['play','step','save','seek','model','toggleVideo','speed','repeat','smooth']){
  $(id).disabled=v||(!clip&&id!=='model')||(key==='live'&&id!=='save');
 }
};
const chosen=(container,value)=>{for(const b of container.querySelectorAll('button'))pressed(b,b.dataset.v===value)};
const choice=(id,cb)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;chosen($(id),b.dataset.v);cb(b.dataset.v);animate()});
function menu(){
  const list=$('takes');list.replaceChildren();
  for(const id of Object.keys(samples)){
    const el=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span');
    el.dataset.clip=id;img.src=asset('media/'+id+'.jpg');img.alt='';name.textContent=L(id);
    el.append(img,name);pressed(el,key===id);el.onclick=()=>load(id);list.append(el);
  }
}
function labels(){
 document.documentElement.lang=language;$('locale').value=language;
 for(const el of document.querySelectorAll('[data-key],[data-icon]')){
   el.innerHTML=svg(el.dataset.icon)+(el.dataset.key?L(el.dataset.key):'');
 }
 for(const el of document.querySelectorAll('[data-label]'))label(el,L(el.dataset.label));
 menu();describe();playIcon();linkHandView();if(entry)intake(entry.reason,entry.percent);mark();
}
function chooseTrack(id){
 review=inspectTrack(clip,id);
 if(review!==clip){
   review.recovery=longestRejoin(review.frames,review.rate,id);
   review.seen=review.frames.filter(f=>f.people.length).length;
 }
}
function explainGap(){
 const gap=review?.recovery;
 const local=key==='own'&&!!clip?.paired;
 const available=!!clip?.paired&&(local||key==='exchange');
 const selected=review?.selected;
 $('spanGuide').hidden=key!=='exchange'&&!local;
 $('subjectBar').hidden=!available;
 const pick=$('subject');
 pick.replaceChildren();
 if(available){
   pick.add(new Option(L('allTracks'),''));
   for(const id of clip.ids)pick.add(new Option(trackName(id),String(id)));
   pick.value=selected==null?'':String(selected);
   set($('subjectJump'),selected!=null?L(review.starts.length>1?'nextSeen':'firstSeen'):
      L('together').replace('{n}',clip.moment.count));
 }
 document.querySelector('.bookmark').hidden=(local||selected!=null)&&!gap;
 for(const b of document.querySelectorAll('.bookmark button'))b.textContent=L(local?b.id+'File':b.dataset.key);
 const note=gap?L('identityLink').replace('{id}','T'+String(gap.id).padStart(2,'0'))
   .replace('{frames}',gap.count).replace('{seconds}',gap.duration.toFixed(2)):L(local?'fileSummary':'identityBase');
 set($('identityNote'),selected!=null&&!gap?L('selectedNote').replace('{id}',trackName(selected)):note);
}
function describe(){
 const personal=!samples[key];const k=personal?'personal':key;
 explainGap();
 set($('story'),L(k+'Q'));set($('advice'),L(k+'A'));
 set($('measure'),L(key==='eleven'?'elbow':'tilt'));
 set($('source'),personal?L(key):L('pre')+' · '+L(key));
 set($('method'),L(personal?'privacy':'caution')+' '+L('local').split(/[.。]/)[0]+(language==='ja'?'。':'.'));
 $('camera').innerHTML=svg('video')+L(stream||key==='live'&&loading?'stop':'camera');
 $('model').replaceChildren(...(personal?(key==='live'?['follow']:['group','lite','full']):samples[key].slice(1)).map(v=>new Option(L(v),v)));
 $('model').value=model;
 $('kind').textContent=L(model);
 $('warn').textContent='';
 if(key==='live'&&stream&&loading)$('warn').textContent=L('processing');
}
function playIcon(){
 const play=video.paused||video.ended;
 $('play').innerHTML=svg(play?'play':'pause');label($('play'),L(play?'play':'pause'));label($('toggleVideo'),L(play?'play':'pause'));
}
function stopProcessing(){
  post?.terminate();post=null;
  if(stream){for(const v of stream.getTracks())v.stop();stream=null}
  if(video.srcObject)video.srcObject=null;
  if(fileURL){URL.revokeObjectURL(fileURL);fileURL=null}
}
function fit(){
 if(!clip||!stage)return;
 const w=pan.clientWidth,h=pan.clientHeight,r=clip.aspect;
 const ww=Math.min(w,h*r);
 $('feed').style.width=ww+'px';$('feed').style.height=ww/r+'px';
 stage.resize();chart();animate();
}
function durationLabel(){
 seek.max=clip.seconds||1;
 $('total').textContent=key==='live'?'':'/ '+clock(clip.seconds);
}
function mount(data,keep=false){
 const prev=clip;sourceData=data;
 const retained=keep?review?.selected:null;
 clip=makeClip(data,+$('smooth').value/100);
 review=clip;
 if(key==='exchange'||key==='own'){
   clip.paired=clip.frames.reduce((s,f)=>s+Number(f.people.length>1),0);
   if(model==='linked'||key==='own')clip.recovery=longestRejoin(clip.frames,clip.rate);
   clip.moment=groupMoment(clip.frames);
   chooseTrack(retained);
   explainGap();
 }
 if(!keep||!prev)stage.configure(review);else stage.clip=review;
 lastTime=-1;durationLabel();fit();
}
function signal(actor){if(!actor)return null;let vals=metrics(actor);return key==='eleven'?vals.arm[1]:vals.bend}
function chart(){
 if(!clip)return;const el=$('line'),r=Math.min(devicePixelRatio||1,2),w=el.width=Math.round(el.clientWidth*r),h=el.height=Math.round(el.clientHeight*r);
 const g=el.getContext('2d');
 g.clearRect(0,0,w,h);
 const cap=key==='eleven'?180:110;
 g.strokeStyle=theme()?'#3c5358':'#dde5e5';g.lineWidth=r;
 for(let u of [.18,.53,.88]){
   g.beginPath();g.moveTo(0,h*u);g.lineTo(w,h*u);g.stroke();
 }
 const times=review.frames;
 if(key==='exchange'||key==='own'&&clip.paired){
   g.fillStyle=theme()?'#fcb85b40':'#dc853726';
   for(const f of times)if(f.people.length<(review.selected!=null?1:2))g.fillRect(w*f.t/clip.seconds,0,w/clip.frames.length+.2,h);
 }
 const a0=key==='live'?times[0]?.t||0:0;
 const span=key==='live'?Math.max(.3,times.at(-1)?.t-a0||0):clip.seconds;
 for(const id of review.ids){
   const colors=theme()?['#72d7c7','#ffbd78','#97bbff','#ff92c1']:['#02867a','#bd5c1c','#365fb6','#a43870'];
   const color=colors[(id-1)%colors.length];
   g.beginPath();g.lineWidth=1.8*r;g.lineJoin='round';
   let active=false;
   for(const f of times){
     const k=f.people.find(x=>x.id===id);const val=signal(k);
     if(val==null){active=false;continue}
     const px=w*(f.t-a0)/span,py=h*(.9-.78*clamp(val/cap));
     if(active)g.lineTo(px,py);else g.moveTo(px,py);
     active=true;
   }
   g.strokeStyle=color;g.stroke();
 }
}
function bookmark(id){
 const {from,until}=review?.recovery??{from:1.65,until:2};
 if(key==='own'||review?.selected!=null){
   const gap=review.recovery;
   if(!gap)return 0;
   const skip=1/clip.rate;
   return id==='preGap'?Math.max(0,from-skip):id==='midGap'?from+Math.floor((gap.count-1)*.5)*skip:until;
 }
 return id==='preGap'?Math.max(0,from-.22):id==='midGap'?(from+until)/2:until+.31;
}
function frameTime(t){
 if(key==='exchange'||key==='own'&&review?.recovery)for(const b of document.querySelectorAll('.bookmark button')){
   const here=Math.abs(t-bookmark(b.id))<.035;
   if(here!==b.hasAttribute('aria-current')){
     if(here)b.setAttribute('aria-current','time');
     else b.removeAttribute('aria-current');
   }
 }
 set($('time'),clock(t));seek.value=String(t);
 $('head').style.left=((key==='live'?1:clamp(t/clip.seconds))*100)+'%';
 seek.setAttribute('aria-valuetext',clock(t));
}
function show(){
 if(!current||!clip)return;
 const active=review?.selected;
 const visible=active==null?current:{...current,people:current.people.filter(x=>x.id===active)};
 const a=visible.people[0];
 const measure=L(key==='eleven'?'elbow':'tilt');
 set($('measure'),active==null?measure:trackName(active)+' · '+measure);
 set($('angle'),a?Math.round(signal(a))+'°':'—');
 set($('persons'),current.people.length+'');
 const fingers=visible.people.some(x=>x.fingers.some(Boolean)),face=visible.people.some(x=>x.face);
 set($('features'),visible.people.some(p=>p.inferred?.some(Boolean))?L('estimateHand'):visible.people.some(p=>p.cropped?.some(Boolean))?L('wristSearch')+(face?' · '+L('face'):''):a?(face||fingers?[fingers&&L('hands'),face&&L('face')].filter(Boolean).join(' · '):L('body')):'—');
 $('hand').hidden=!fingers;
 $('lost').hidden=!!a;set($('lost'),active==null?L('missing'):L('trackAbsent').replace('{id}',trackName(active)));
 if(key==='exchange'||key==='own'&&clip.paired){
   const n=clip.paired;
   const single=L('trackSpan').replace('{id}',trackName(active)).replace('{n}',review.seen).replace('{N}',clip.frames.length);
   const ids=current.people.map(x=>'T'+String(x.id).padStart(2,'0')).join(' · ');
   const state=current.people.some(p=>p.rejoined)?L('returning'):current.people.length<2?L(key==='own'?'partial':'occluded'):ids;
   set($('warn'),active!=null?single:state+'  /  '+L('tracked').replace('{n}',n).replace('{N}',clip.frames.length));
 }
 if(model==='ego')$('kind').textContent=current.people.some(x=>x.refined)?'EgoHand + MediaPipe':'MediaPipe';
 stage.draw(visible,{...opts,overlay,source:model==='linked'?'dual':model});
}
function redraw(){
 requestAnimationFrame(redraw);
 if(!stage||!clip||loading)return;
 const t=key==='live'?(clip.frames.at(-1)?.t||0):video.currentTime;
 if(Math.abs(lastTime-t)>.00001||dirty||df>0){
   dirty=false;df=Math.max(0,df-1);lastTime=t;
   current=readAt(clip.frames,t);
   if(!current)return;
   frameTime(t);show();
 }
}
function integrate(merged,refinement){
 for(let i=0;i<merged.frames.length;i++){
   const item=merged.frames[i].people[0],details=refinement[i];
   if(!item||!details)continue;
   for(const [side,points] of Object.entries(details)){
     const raw=item.hands[+side];if(!raw)continue;
     item.ego??=[null,null];item.ego[+side]=points.pose;item.refined=true;
   }
 }
 return merged;
}
function loaded(url,id){
 return new Promise((resolve,reject)=>{
  video.onloadeddata=()=>{if(id===serial)resolve();else reject(Error('cancelled'))};
  video.onerror=()=>reject(Error('media'));
  if(typeof url==='string'){video.src=url;video.load()}else{video.removeAttribute('src');video.srcObject=url}
 });
}
async function setTime(t){
 if(!Number.isFinite(t)||!Number.isFinite(video.duration))return;
 const target=clamp(t,0,Math.max(.001,video.duration-.001));
 if(Math.abs(target-video.currentTime)<.0001&&video.readyState>=2)return;
 await new Promise((resolve,reject)=>{
   const done=()=>{clearTimeout(to);resolve()};
   const to=setTimeout(()=>{video.removeEventListener('seeked',done);reject(Error('seek'))},6000);
   video.addEventListener('seeked',done,{once:true});video.currentTime=target;
 });
}
async function load(id,which,time){
 const n=++serial;video.pause();stopProcessing();lastFile=null;const prior=key;
 key=id;model=which||samples[id][1];review=clip=null;current=null;sourceData=null;
 intake(null);stage.frame=null;menu();describe();setBusy(true);busy(L('loading'));
 const cont=prior===id&&time!=null;
 const start=Number.isFinite(time)?time:samples[id][0];
 try{
  const m=model==='ego'?'full':model==='linked'?'dual':model;
  let [data,extra]=await Promise.all([get(id+'-'+m),model==='ego'?get(id+'-fingers'):null,cont&&video.readyState>=2&&(video.currentSrc===asset('media/'+id+'.mp4')||video.currentSrc.endsWith('/'+id+'.mp4'))?null:loaded(asset('media/'+id+'.mp4'),n)]);
  if(n!==serial)return;
  await setTime(start);if(n!==serial)return;
  if(extra)data=integrate(data,extra);
  if(model==='linked')data=linkShots(data,[5.3]);
  video.loop=$('repeat').getAttribute('aria-pressed')==='true';video.playbackRate=+$('speed').value;
  mount(data);example=id;busy('');setBusy(false);resetView('orbit');playIcon();
 }catch(e){if(n===serial)error('loadFail')}
}
function resetView(axis){
  if(!clip||!stage)return;
  stage.frame=readAt(review.frames,key==='live'?clip.frames.at(-1)?.t??0:video.currentTime);
  stage.reset?.(axis);chosen($('poses'),axis);animate();
}
function toggle(){if(loading||!clip)return;if(key==='live'){endInput();return}if(video.paused){if(video.currentTime>=clip.seconds-.004)video.currentTime=0;const pending=serial;video.play().catch(e=>{if(serial===pending&&e.name!=='AbortError')error('loadFail')})}else video.pause()}
function moveTo(t){
 if(!clip||loading||key==='live')return;video.pause();video.currentTime=clamp(t,0,Math.min(clip.seconds,video.duration)-.001);mark();
}
function endInput(){
  if(!stream){load('pickup');return}
  ++serial;stopProcessing();load('pickup');
}


let lastFile=null;
async function input(file=null,which=file?'group':'follow'){
 const id=++serial;video.pause();stopProcessing();clearReadings();lastFile=file;
 key=file?'own':'live';model=which;menu();setBusy(true);describe();busy(L('processing'));
 intake(file?'analysisPending':'cameraPending');
 let acquired=false,worker,ready=false;
 try{
  if(file){
   fileURL=URL.createObjectURL(file);await loaded(fileURL,id);acquired=true;
  }else{
   const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:540},facingMode:'user'},audio:false});
   if(id!==serial||document.hidden){s.getTracks().forEach(t=>t.stop());if(id===serial)endInput();return}
   stream=s;describe();await loaded(s,id);await video.play();acquired=true;
  }
  if(id!==serial)return;
  if(file&&(!Number.isFinite(video.duration)||!video.duration))throw Error('bad video length');
  const seconds=file?Math.min(60,video.duration):0;
  if(stream)stream.getVideoTracks()[0].onended=()=>{if(id===serial)endInput()};
  const h={body:which,width:video.videoWidth,height:video.videoHeight,rate:12,seconds,frames:[],source:key};
  let slot=0,done=false;
  const n=Math.max(1,Math.ceil(seconds*h.rate));
  const finish=async()=>{
    if(done||serial!==id)return;done=true;worker.terminate();post=null;
    await setTime(0);if(serial!==id)return;
    if(which==='group')h.frames=reviewRecording(h.frames,h.width/h.height);
    intake(null);mount(h);video.playbackRate=+$('speed').value;video.loop=$('repeat').getAttribute('aria-pressed')==='true'&&video.duration<=60;
    busy('');setBusy(false);resetView('orbit');playIcon();
  };
  const fail=()=>{
    if(serial!==id)return;
    error(ready?'processingError':'modelIssue');
  };
  const send=async()=>{
    if(id!==serial||done)return;
    if(!file&&h.frames.length&&video.currentTime<=h.frames.at(-1).t+.001){requestAnimationFrame(send);return}
    try{
      if(file&&slot>=n){await finish();return}
      if(file)await setTime(slot/h.rate+.0001);
      if(id!==serial)return;
      const t=file?slot/h.rate:video.currentTime;
      const scale=Math.min(1,1024/Math.max(h.width,h.height));
      let pic;
      if(worker.fallback){
        const c=worker.surface;c.width=Math.max(1,Math.round(scale*h.width));c.height=Math.max(1,Math.round(scale*h.height));
        c.getContext('2d',{willReadFrequently:true}).drawImage(video,0,0,c.width,c.height);pic=c;
      }else pic=await createImageBitmap(video,{resizeWidth:Math.max(1,Math.round(scale*h.width)),resizeHeight:Math.max(1,Math.round(scale*h.height))});
      if(id!==serial){pic.close?.();return}
      worker.postMessage({t,image:pic},[pic]);
    }catch(e){console.error(e);fail()}
  };
  const solver=new Reconstruction(h,+$('smooth').value/100);
  const retry=async()=>{
   if(id!==serial)return;
   if(worker?.fallback||slot){fail();return}
   worker?.terminate();
   const local={fallback:true,surface:document.createElement('canvas'),terminate(){this.closed=true;this.ai?.close()}};
   worker=post=local;
   try{
    const {Detector}=await import(window.edgeRuntime?.detector??'./sensing.mjs');
    if(id!==serial)return;
    const detector=new Detector();
    try{await detector.start(which,2,true)}catch(e){detector.close();throw e}
    if(id!==serial||local.closed){detector.close();return}
    local.ai=detector;ready=true;
    local.postMessage=({image,t})=>{
      if(id!==serial||local.closed)return;
      try{consume({data:{frame:detector.observe(image,t)}})}catch{fail()}
    };
    send();
   }catch{fail()}
  };
  const consume=({data})=>{
    if(id!==serial)return;
    if(data.error){retry();return}
    if(data.ready){ready=true;send();return}
    if(!data.frame)return;
    slot++;
    h.frames.push(data.frame);
    if(file){
      const pct=Math.min(100,Math.floor(100*slot/n));
      busy(L('processing')+' · '+pct+'%');
      if(entry?.percent!==pct)intake('analysisPending',pct);
      if(video.duration>60)$('warn').textContent=L('clipLimit');
      send();return;
    }
    while(h.frames[0]?.t<data.frame.t-12||h.frames.length>720)h.frames.shift();
    if(!clip||(!clip.ids.length&&data.frame.people.length)){
       intake(null);mount(h);busy('');$('warn').textContent='';setBusy(false);
       $('play').disabled=$('step').disabled=$('seek').disabled=$('model').disabled=true;
       resetView('orbit');
    }else{
      clip.frames.push(solver.step(data.frame));
      while(clip.frames.length>h.frames.length)clip.frames.shift();
      clip.ids=[...new Set(clip.frames.flatMap(f=>f.people.map(a=>a.id)))];
      chart();mark();
    }
    requestAnimationFrame(send);
  };
  if(window.edgeRuntime){await window.edgeRuntime.ready();if(id!==serial)return}
  if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined'||typeof createImageBitmap==='undefined')retry();
  else try{
   post=worker=new Worker(window.edgeRuntime?.worker??'./local-reader.js');
   worker.onerror=e=>{e.preventDefault();retry()};worker.onmessage=consume;
   worker.postMessage({start:model,local:window.edgeRuntime?.resources});
  }catch{retry()}
 }catch(e){
   if(id!==serial)return;
   error(!acquired?(file?'clipUnreadable':'permission'):'processingError');
 }
}
function exportMotion(){
  if(!clip||!clip.frames.length)return;
  const rows=clip.frames.map(f=>({seconds:f.t,tracks:f.people.map(p=>({
    id:p.id,joints:p.xyz.map(v=>v.slice(0,3)),scores:p.xyz.map(v=>v[3]),
    expression:p.face||null,hands:p.fingers.map((h,k)=>p.inferred?.[k]?null:h),
    wristSearch:p.cropped??[false,false],handEstimated:p.inferred??[false,false],rejoined:!!p.rejoined,refined:!!p.refined
  }))}));
  const data={
    version:'edge-motion/1',source:samples[key]?key:'local',type:'monocular estimates',status:'unverified observations',
    method:model,
    ...(clip.recovery?{longestRejoin:clip.recovery}:{}),
    ...(samples[key]?{recordingCredit:key==='exchange'
      ?{creator:'Luke Burrage',terms:'https://creativecommons.org/licenses/by/3.0/',url:'https://commons.wikimedia.org/wiki/File:Combat_juggling_Berlin-2011.webm'}
      :key==='eleven'?{creator:'Nasfarley88',terms:'https://creativecommons.org/licenses/by/4.0/',url:'https://commons.wikimedia.org/wiki/File%3ABSL_Su%40DistalSternumhigh_Twist_with_lip_pattern_%27eleven%27.webm'}
      :{creator:'Alam et al.',terms:'https://creativecommons.org/licenses/by/4.0/',url:'https://zenodo.org/records/12921216'},
      adaptation:'Silent excerpt with derived poses. The paired view places two recordings side by side.'}:{}),
    footage:samples[key]?{pickup:'GMDCSA-24 ADL 15',ppe:'GMDCSA-24 ADL 13',fall:'GMDCSA-24 Fall 05',paired:'GMDCSA-24 paired recordings',eleven:'BSL eleven · Nasfarley88',exchange:'Combat juggling Berlin · Luke Burrage'}[key]:null,
    calibration:'estimated',timestamps:'Playback seconds. Gaps empty. Separate takes do not have a shared measured origin.',
    temporalSmoothing:+$('smooth').value/100,
    camera:{x:'right',y:'up',z:'toward camera',units:'approximate metres',estimatedFocalInImageHeights:clip.focal,aspect:clip.aspect,principalPoint:[.5,.5]},
    joints:'MediaPipe body landmark order, 33. Facial and foot anchors approximated in converted sequences.',
    segments:key==='exchange'?[{start:0,end:5.3},{start:5.3,end:5.8}]:null,
    ...(key==='own'?{sceneChanges:sourceData.frames.filter(x=>x.cut).map(x=>x.t),regionSearch:sourceData.frames.some(x=>x.regions)}:{}),
    association:['linked','group','follow'].includes(model)?'Within-shot association from torso motion, scale, pose and garment colour. Occluded bodies have no coordinates. Rejoining is an estimate.':model==='dual'?'Foreground tracks analysed separately. Frame times refer to the 20 Hz source. Drop unmatched detections and torso discrepancies over 10% of the detected height. Track IDs are local to a shot.':null,
    scores:['gem','dual','linked'].includes(model)?'2D heatmap responses, clipped':'MediaPipe visibility, not probabilities of 3D correctness',
    handOrder:'anatomical left, right. 21 joints per hand when available',facialChannels:['jawOpen','smile','blinkL','blinkR','yaw','pitch','roll','brow'],
    reuse:'Check consent, recording and model permissions before reuse or training.',frames:rows
  };
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,(_,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v)],{type:'application/json'}));
  a.download='edge-motion-'+data.source+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('warn').textContent=L('saved');
}
function run(){
  labels();if(packed&&!window.edgeRuntime)document.querySelector('.filebox').hidden=true;
  try{
    if(!window.WebGL2RenderingContext)throw Error('WebGL 2');
    stage=new Stage(view,$('plot'),mark);
  }catch{
    stage=new VideoStage($('plot'));
    $('flatNotice').hidden=false;
    document.querySelector('.viewer.panels').hidden=true;
    document.querySelector('#overlay [data-v="avatar"]').hidden=true;
    for(const id of ['trail','match'])$(id).closest('label').hidden=true;
    document.querySelector('.camera.panels').style.gridColumn='1 / -1';
  }
  $('locale').addEventListener('change',e=>{language=e.target.value;L=dictionary(language);labels();fit()});
  $('scheme').onclick=()=>{document.body.dataset.theme=theme()?'light':'dark';linkHandView();chart();mark()};
  $('credit').onclick=$('info').onclick=()=>{video.pause();$('guide').showModal()};
  $('play').onclick=$('toggleVideo').onclick=toggle;
  $('step').onclick=()=>moveTo(video.currentTime+1/clip.rate);
  $('speed').onchange=()=>{if(key!=='live')video.playbackRate=+$('speed').value};
  $('repeat').onclick=()=>{video.loop=!video.loop;pressed($('repeat'),video.loop)};
  seek.oninput=()=>moveTo(+seek.value);
  $('reset').onclick=()=>resetView('orbit');
  $('subject').onchange=e=>{
    if(loading||!clip?.paired)return;
    video.pause();chooseTrack(e.target.value?Number(e.target.value):null);
    if(review.selected!=null&&!readAt(review.frames,video.currentTime).people.length){
      moveTo(review.starts.find(t=>t>=video.currentTime)??review.starts[0]);
    }
    stage.configure(review);explainGap();chart();resetView('orbit');
  };
  $('subjectJump').onclick=()=>{
    if(loading||!clip?.paired)return;
    moveTo(review.selected==null?clip.moment.time:
      review.starts.find(t=>t>video.currentTime+.5/clip.rate)??review.starts[0]);
    resetView('orbit');
  };
  $('hand').onclick=()=>{if(current&&stage.focusHand?.(readAt(review.frames,current.t))){chosen($('poses'),'');animate()}};
  $('plus').onclick=()=>{stage.zoom(.8);mark()};
  $('minus').onclick=()=>{stage.zoom(1.25);mark()};
  choice('overlay',x=>{overlay=x});choice('poses',resetView);
  $('smooth').oninput=()=>{
    $('damp').textContent=$('smooth').value+'%';
    if(sourceData&&!loading&&key!=='live')mount(sourceData,true);
  };
  $('trail').onchange=e=>{opts.trail=e.target.checked;mark()};
  $('match').onchange=e=>{opts.colour=e.target.checked;mark()};
  $('model').onchange=e=>{
    const m=e.target.value;
    if(key==='own')input(lastFile,m);else if(key!=='live')load(key,m,video.currentTime);
  };
  $('backToDemo').onclick=()=>{load(example);$('takes').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};
  $('open').onclick=()=>$('upload').click();
  $('upload').onchange=e=>{if(e.target.files[0])input(e.target.files[0]);e.target.value=''};
  $('camera').onclick=()=>{if(stream||key==='live'&&loading)endInput();else input()};
  for(const b of document.querySelectorAll('.bookmark button'))b.onclick=()=>moveTo(bookmark(b.id));
  $('save').onclick=exportMotion;
  video.onplay=video.onpause=video.onended=playIcon;
  video.onseeked=mark;video.ontimeupdate=()=>{
    if(key==='own'&&!loading&&clip&&video.currentTime>=clip.seconds&&video.duration>clip.seconds){video.pause();if($('repeat').getAttribute('aria-pressed')==='true'){video.currentTime=0;video.play()}}
  };
  window.addEventListener('pagehide',()=>{++serial;stopProcessing()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||key==='live'&&loading))endInput()});
  view.addEventListener('pointerdown',()=>{chosen($('poses'),'');animate()});
  view.addEventListener('keydown',e=>{
    if(!clip||!stage.orbit)return;
    const c=stage.orbit,keys={ArrowLeft:1,ArrowRight:-1,ArrowUp:1,ArrowDown:-1};
    if(e.key==='Home')resetView('orbit');
    else if(e.key==='+'||e.key==='=')stage.zoom(.8);
    else if(e.key==='-')stage.zoom(1.25);
    else if(keys[e.key]){
      const off=stage.free.position.clone().sub(c.target);
      off.applyAxisAngle(e.key==='ArrowRight'||e.key==='ArrowLeft'?stage.free.up:off.clone().cross(stage.free.up).normalize(),keys[e.key]*.13);
      stage.free.position.copy(c.target).add(off);c.update();chosen($('poses'),'');
    }else return;e.preventDefault();animate();
  });
  new ResizeObserver(fit).observe(pan);new ResizeObserver(fit).observe(view);
  redraw();
  const start=samples[key].includes(args.get('model'))?args.get('model'):null;
  load(key,start,args.has('time')?Number(args.get('time')):undefined);
}
run();
