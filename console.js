const el = id => document.getElementById(id);
const ctx = el('scene').getContext('2d');
const zones = [['전체',0,0],['입고장',-5,2],['통로',0,0],['적재장',5,-2]];
const events = [[3,1,'차량 접근'],[7,2,'구역 진입'],[11,3,'안전모 확인'],[15,2,'쓰러짐 의심'],[20,1,'장기 체류']];
const labels = [...events.map(e=>e[2]),'정상','판단 보류'];
const reviewed = new Map();
let camera=0, time=3, paused=false, heat=false, selected=0;
const stamp = t => '00:'+String(Math.floor(t)).padStart(2,'0');
function project(x,y,z=0) {
  const [,cx,cy]=zones[camera];
  const scale=camera?1.85:1;
  return [720+((x-cx)-(y-cy))*49*scale,410+((x-cx)+(y-cy))*24*scale-z*53*scale];
}
function plane(points,fill,stroke='#152535') {
  ctx.beginPath();
  points.forEach(p=>ctx.lineTo(...project(...p)));
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle=stroke;
  ctx.stroke();
}
function box(x,y,w,d,h,palette,z=0) {
  const a=x+w,b=y+d,t=z+h;
  plane([[x,b,z],[a,b,z],[a,b,t],[x,b,t]],palette[1]);
  plane([[a,y,z],[a,b,z],[a,b,t],[a,y,t]],palette[2]);
  plane([[x,y,t],[a,y,t],[a,b,t],[x,b,t]],palette[0]);
}
const steel=['#8ba6bc','#536f89','#354d66'];
const wood=['#e3b277','#b77e49','#815536'];
const mint=['#92ffdb','#3ad3aa','#19977f'];
const orange=['#ffd49a','#fa9951','#ca612d'];
function worker(x,y,alert,down) {
  const color=alert?orange:mint;
  box(x,y,.31,down?1.25:.3,down?.24:.9,color);
  box(x,y,.3,.3,.29,steel,down?.23:.9);
  box(x-.03,y-.03,.36,.36,.12,color,down?.48:1.19);
  const [px,py]=project(x,y,1.65);
  ctx.fillStyle=color[0];
  ctx.font='bold 18px monospace';
  ctx.fillText(alert?'REVIEW':'PERSON',px-30,py);
}
function positions(t){
  return [[-5,1.9+Math.sin(t)*.35],[5,-2],[Math.sin(t*.45)*2,1.6]];
}
const dwell=new Map();
for(let step=0;step<240;step++){
  for(const [x,y] of positions(step/10)){
    const key=[Math.floor(x),Math.floor(y)].join(',');
    dwell.set(key,(dwell.get(key)??0)+1);
  }
}
function draw(){
  ctx.clearRect(0,0,1440,800);
  for(let x=-8;x<8;x++)for(let y=-6;y<6;y++){
    const lane=Math.abs(y+.5)<1.5;
    const ticks=heat && dwell.get([x,y].join(','));
    const fill=ticks ? 'hsl('+(48-40*Math.sqrt(ticks/240))+' 78% 56%)' : lane?'#415a70':'#273d51';
    plane([[x,y],[x+1,y],[x+1,y+1],[x,y+1]],fill,'#324d62');
  }
  for(const y of [-1,1])for(let x=-8;x<8;x+=2)box(x,y,1,.06,.02,orange);
  for(const y of [-5,3])for(const x of [-6,-3,1,4]){
    box(x,y,2,1.5,.22,steel);
    for(let k=0;k<2;k++){
      box(x+.05+k,y+.1,.9,1.3,.8,wood,.22);
      box(x+.05+k,y+.65,.9,.16,.82,steel,.22);
    }
    if(x===4||x===-3)box(x+.1,y+.1,1.8,1.3,.8,wood,1.05);
  }
  const truck=-7+time*.49;
  box(truck,-.8,2.3,1.3,.55,orange);
  box(truck+.1,-.75,1.35,1.2,.9,steel,.55);
  box(truck+1.5,-.75,.7,1.2,.6,orange,.55);
  const people=positions(time);
  worker(...people[0],time<5,false);
  worker(...people[1],time>9&&time<13,false);
  worker(...people[2],time>=6&&time<18,time>=15&&time<18);
  if(heat){
    ctx.fillStyle='#ffe1b7';
    ctx.font='bold 20px system-ui';
    const heatLabel='24초 누적 체류 · 노랑 짧음 / 빨강 김';ctx.fillText(window.visionText?.(heatLabel)??heatLabel,32,766);
  }
  ctx.font='bold 21px monospace';
  ctx.fillStyle='#9bc0d7';
  ctx.fillText('CAM 0'+camera+'   /   SYNTHETIC',32,44);
  ctx.fillText(stamp(time),1320,44);
  el('seek').value=Math.floor(time*10);
  el('clock').textContent=stamp(time);
}
function switchCamera(i){
  camera=i;
  el('name').textContent=zones[i][0];
  [...el('cams').children].forEach((b,j)=>b.classList.toggle('selected',i===j));
}
function setPause(value){
  paused=value;
  el('pause').textContent=paused?'재생':'일시정지';
}
function selectEvent(i){
  selected=i;
  const [second,zone,label]=events[i];
  time=second;
  switchCamera(zone);
  setPause(true);
  el('title').textContent=zones[zone][0]+' · '+stamp(time);
  el('label').value=reviewed.get(i)??label;
  el('status').textContent=reviewed.has(i)?'검수 완료':'라벨을 확인하세요';
  [...el('events').children].forEach((b,j)=>b.classList.toggle('selected',i===j));
}
zones.forEach(([name],i)=>{
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>switchCamera(i);
  el('cams').append(button);
});
labels.forEach(label=>el('label').add(new Option(label,label)));
events.forEach(([second,zone,label],i)=>{
  const button=document.createElement('button');
  button.innerHTML='<span>'+stamp(second)+'</span>'+label+' · '+zones[zone][0];
  button.onclick=()=>selectEvent(i);
  el('events').append(button);
});
el('count').textContent='0 / 5 완료';
el('save').onclick=()=>{
  reviewed.set(selected,el('label').value);
  el('count').textContent=reviewed.size+' / 5 완료';
  el('status').textContent='검수 완료 · '+el('label').value;
};
el('export').onclick=()=>{
  const rows=Array.from(reviewed,([i,label])=>({synthetic:true,second:events[i][0],zone:zones[events[i][1]][0],label}));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
  a.download='reviews.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
el('pause').onclick=()=>setPause(!paused);
el('heat').onclick=()=>{heat=!heat;el('heat').classList.toggle('selected',heat)};
el('seek').oninput=()=>{time=Number(el('seek').value)/10;setPause(true)};
selectEvent(0);
switchCamera(0);
setPause(false);
let last=performance.now();
function tick(now){
  if(!paused) time=(time+(now-last)/1000)%24;
  last=now;
  draw();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
