import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assign,fitHands,linkShots,longestRejoin,reviewRecording,TrackSet} from './motion-stage/continuity.mjs';
import {makeClip,inspectTrack,groupMoment} from './motion-stage/solve.mjs';
import {peopleInView,handAreas,changedShot,describeBody,plausible,distantRegions,distinctSupport,completeGroup} from './motion-stage/regions.mjs';
import {follow,stations} from './motion-stage/transfer-model.mjs';

const read = name => JSON.parse(readFileSync(new URL('./motion-stage/assets/'+name+'.json',import.meta.url)));
const norm = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
const mean = a => a.reduce((v,x)=>v+x,0)/a.length;
const clip = read('workbench/transfer');
const support = read('workbench/return');
const pose = (x,shirt=[74,41,48])=>{
  const p = Array.from({length:33},(_,i)=>[x+(i%2?.04:-.04),i<11?.20:i<23?.4:.6,0,.94]);
  return {shirt,p,hands:[null,null]};
};
test('frame assignment can defer a close detection to admit a better pair',()=>{
  const result=[];
  assign([0,1],[0,1],(i,j)=>[[.1,.2],[.13,.8]][i][j],.6,(i,j)=>result.push([i,j]));
  assert.deepEqual(result,[[0,1],[1,0]]);
});
test('an occluded track reappears without emitting coordinates through the gap',()=>{
  const tracks=new TrackSet();
  const frame=(t,a)=>{const people=tracks.update(a,t);tracks.finish(people);return people;};
  const other=[47,111,189];
  assert.deepEqual(frame(0,[pose(.4),pose(.6,other)]).map(p=>p.id),[1,2]);
  frame(.05,[pose(.43),pose(.57,other)]);
  frame(.10,[pose(.46),pose(.54,other)]);
  assert.deepEqual(frame(.15,[pose(.49),pose(.49)]).map(p=>p.id),[1]);
  assert.equal(frame(.25,[]).length,0);
  assert.deepEqual(frame(.35,[pose(.42,other),pose(.57)]).map(p=>p.id),[2,1]);
  assert.equal(frame(2,[pose(.57)])[0].id,3);
});
test('shot cuts expire identities in the recorded exchange',()=>{
  const raw=read('results/exchange-dual'),movie=linkShots(raw,[5.3]);
  const counts=a=>a.reduce((s,f)=>s+Number(f.people.length>=2),0);
  assert.equal(counts(movie.frames),counts(raw.frames));
  assert.equal(counts(movie.frames),101);
  const gap=longestRejoin(movie.frames,movie.rate);
  assert.deepEqual(gap,{id:2,count:7,duration:.35,from:1.65,until:2});
  assert.equal(longestRejoin(raw.frames,raw.rate),null);
  const missing=movie.frames.filter(f=>gap.from<=f.t && f.t<gap.until);
  assert.equal(missing.length,gap.count);
  assert.ok(missing.every(f=>!f.people.some(p=>p.id===gap.id)));
  const ids=(clip,start,end)=>new Set(clip.frames.slice(start,end).flatMap(f=>f.people.map(p=>p.id)));
  assert.equal(ids(raw,0,106).size,3);
  assert.deepEqual([...ids(movie,0,106)],[1,2]);
  assert.ok(movie.frames.slice(106).every(f=>f.people.every(p=>p.id>2)));
  assert.ok(movie.frames.slice(30,50).some(f=>f.people.some(p=>p.id===2&&p.rejoined)));
  assert.ok(movie.frames.every(f=>f.people.length===new Set(f.people.map(p=>p.id)).size));
});
test('wrist-relative predictions expire from the direct measurement, not each estimate',()=>{
  const t=new TrackSet(), hand=Array.from({length:21},()=>[.54,.4,0]);
  function step(s,obs,mutate=()=>{}) {
    const p=pose(.5);mutate(p.p);
    const next=t.update([p],s);fitHands(next,obs,1);t.finish(next);return next[0];
  }
  assert.ok(step(0,[hand]).hands[0]);
  assert.ok(step(.05,[]).inferred[0]);
  assert.ok(step(.10,[]).inferred[0]);
  assert.equal(step(.15,[]).hands[0],null);
  const collision=step(.20,[hand],p=>{for(let j=15;j<=21;j+=2)p[j+1]=p[j]});
  assert.deepEqual(collision.hands,[null,null]);
});
test('three transfers show withdrawal, while the board only returns to support',()=>{
  const work=follow(clip,stations.transfer);
  assert.equal(work.cycles.length,3);
  for(const c of work.cycles){
    assert.equal(c.state,'separated');
    assert.ok(c.grip<c.lift&&c.lift<c.arrival&&c.arrival<c.drop&&c.drop<c.away);
    assert.ok(c.travel>630&&c.travel<800);
  }
  const [c]=follow(support,stations.return).cycles;
  assert.equal(c.state,'supported');assert.equal(c.away,null);
  assert.ok(c.arrival<c.drop);
});
test('a hand reaching for a static object does not imply lift or release',()=>{
  const frames=clip.frames.map(f=>({...f,surfaces:[[...stations.transfer.start,52,2]]}));
  assert.deepEqual(follow({...clip,frames},stations.transfer).cycles,[]);
  assert.equal(follow(clip,stations.transfer,{hideObject:()=>true}).cycles.length,0);
  assert.equal(follow(clip,stations.transfer,{hideHand:()=>true}).cycles.length,0);
  assert.throws(()=>follow({...clip,fps:0},stations.transfer),TypeError);
});
test('missing endpoints, absent support and long gaps are never backfilled',()=>{
  for(const [start,size,hideObject] of [[0,2,false],[478,2,false],[91,8,false],[91,5,true]]){
    const gap=i=>i>=start&&i<start+size;
    const result=follow(clip,stations.transfer,{hideHand:(i,k)=>gap(i)&&k===0,hideObject:i=>hideObject&&gap(i)});
    assert.ok(result.rows.slice(start,start+size).every(r=>!r.hands[0]&&!r.repaired[0]));
    if(size===8)assert.equal(result.cycles[0].state,'gap');
  }
});
for(const [name,input,n,total] of [['transfer',clip,28,28],['return',support,29,34]]){
  test(name+': five withheld frames compared with linear interpolation',ctx=>{
    const original=follow(input,stations[name]);
    let attempts=0,complete=0;
    const distances=[],baseline=[];
    for(const c of original.cycles){
      for(let first=c.lift+1;first+5<c.drop;first+=8){
        for(const k of [0,1]){
          attempts++;
          const replay=follow(input,stations[name],{hideHand:(i,side)=>side===k&&i>=first&&i<first+5});
          const rows=replay.rows.slice(first,first+5);
          if(!rows.every(r=>r.repaired[k])){
            assert.ok(rows.every(r=>r.hands[k]===null));continue;
          }
          complete++;
          const start=input.frames[first-1].hands[k],end=input.frames[first+5].hands[k];
          rows.forEach((row,i)=>row.hands[k].forEach((p,j)=>{
            const ref=input.frames[first+i].hands[k][j];
            const linear=start[j].map((v,d)=>v+(end[j][d]-v)*(i+1)/6);
            baseline.push(norm(ref,linear));distances.push(norm(ref,p));
          }));
        }
      }
    }
    ctx.diagnostic(`${complete}/${attempts} recovered. Mean distance to recorded joints in mm: ${mean(distances).toFixed(2)}. Linear: ${mean(baseline).toFixed(2)}.`);
    assert.equal(attempts,total);assert.equal(complete,n);assert.ok(mean(distances)<mean(baseline));
  });
}
test('offline relocalisation changes one hand only; recorded camera joints remain separate',()=>{
  const capture=read('hands/episode2');
  for(const method of ['ego','other']){
    const {patch,stop,before,after}=capture.review[method];
    const error=take=>mean(capture.timeline.flatMap((row,i)=>row[method].flatMap((side,k)=>{
      const set=take&&k===0&&i<stop?patch[i]:side;
      return set.x.map((joint,j)=>norm(joint,row.camera[k][j])*1000);
    })));
    assert.ok(Math.abs(error(false)-before)<.01&&Math.abs(error(true)-after)<.01);
    assert.equal(patch.length,stop);
    assert.ok(after<before);
  }
});


test('masked output is independent of withheld joints and object coordinates',()=>{
  const covered=i=>i>=90&&i<=94;
  const truth=follow(clip,stations.transfer,{hideHand:(i,k)=>covered(i)&&k===0});
  const stripped=structuredClone(clip);
  for(const [i,f] of stripped.frames.entries())if(covered(i))f.hands[0]=null;
  const absent=follow(stripped,stations.transfer);
  assert.deepEqual(absent,truth);
  assert.ok(absent.rows.slice(90,95).every(r=>r.repaired[0]&&!r.repaired[1]));
  const erased=follow(clip,stations.transfer,{hideObject:covered});
  assert.ok(erased.rows.slice(90,95).every(r=>!r.observed && r.support===null));
  for(const [i,f] of stripped.frames.entries())if(covered(i))f.surfaces=[];
  assert.ok(follow(stripped,stations.transfer).rows.slice(90,95).every(r=>r.mode==='missing'&&r.point===null));
});

test('both hands missing cannot be inferred from a stationary surface',()=>{
  for(const input of [support,clip]){
    const config=input===clip?stations.transfer:stations.return;
    const result=follow(input,config,{hideHand:i=>i>111&&i<=116});
    assert.ok(result.rows.slice(112,117).every(r=>r.mode==='missing'&&r.hands.every(h=>h===null)));
  }
});

test('side-clipped objects and duplicate boxes cannot authorise an extra crop',()=>{
  const row=(x,w=.25,score=.39)=>({
    boundingBox:{originX:x*100,originY:11,width:100*w,height:70},
    categories:[{score}]
  });
  const found=peopleInView([row(.1),row(.12),row(.71),row(.85,.15),row(.44,.16,.1)],100,100);
  assert.equal(found.length,2);
  assert.equal(peopleInView([{boundingBox:null}],100,100).length,0);
});
test('a cut restarts local tracks and discards isolated secondary detections',()=>{
  const actor=(id,x,shirt)=>({...pose(x,shirt),id});
  const frame=(t,people,cut=false)=>({t,people,cut});
  const first=actor(1,.39),second=actor(2,.61,[35,167,191]);
  const input=[frame(0,[first,second]),frame(.08,[first,second]),frame(.16,[first,second]),
    frame(.24,[first,actor(3,.82)]),frame(.32,[first]),frame(.4,[first,second]),
    frame(.48,[actor(4,.38)],true)];
  const before=JSON.stringify(input);
  const output=reviewRecording(input,1);
  assert.equal(output[3].people.length,1);
  assert.equal(output[4].people.length,1);
  assert.equal(output[5].people[1].id,2);
  assert.equal(output[5].people[1].rejoined,true);
  assert.equal(output[6].people[0].id,3);
  assert.equal(JSON.stringify(input),before);
  const zeros=new Uint8Array(16);
  assert.equal(changedShot(zeros,zeros),false);
  assert.equal(changedShot(zeros,new Uint8Array(16).fill(130)),true);
});
test('a second look at a wrist needs usable, separate image evidence',()=>{
  const q=pose(.5);q.span=.27;
  q.p[15]=[.27,.42,0,.83];q.p[16]=[.73,.42,0,.83];
  for(let i=17;i<=22;i++)q.p[i]=[i%2?.28:.72,.395,0,.71];
  assert.equal(handAreas([q],[],1,540).length,2);
  assert.equal(handAreas([q],[[q.p[15]]],1,540).length,1);
  assert.equal(handAreas([q],[],1,122).length,0);
  q.p[15]=q.p[16];
  assert.equal(handAreas([q],[],1,540).length,0);
});

import {readTransfer,checkMovie,windowFor} from './motion-stage/transfer-input.mjs';

test('a stationary surface must still be visible after withdrawal',()=>{
 const original=follow(clip,stations.transfer);
 for(const c of original.cycles){
   assert.ok(c.rest.first>=c.away&&c.rest.last>c.rest.first);
   assert.equal(c.rest.last-c.rest.first+1,4);
   const rows=original.rows.slice(c.rest.first,c.rest.last+1);
   assert.ok(rows.every(r=>norm(r.endpoint,c.rest.point)<24));
   const without=follow(clip,stations.transfer,{hideObject:i=>i>=c.away&&i<c.away+12});
   const part=without.cycles[c.id];
   assert.equal(part.away,c.away);
   assert.equal(part.rest,null);
   assert.equal(part.state,'supported');
 }
});

test('recompute events on a calibrated export, including independent observation gaps',()=>{
 for(const [profile,source,total] of [['transfer',clip,3],['return',support,1]]){
   const text=JSON.stringify({...source,cycles:[{rest:1}],frameName:'redacted',events:[1]});
   const {record,area}=readTransfer(text,profile);
   assert.deepEqual(Object.keys(record),['cal','frames','first','fps']);
   assert.equal(record.frames[0].hands.length,2);
   const result=follow(record,area);
   assert.equal(result.cycles.length,total);
   for(const c of result.cycles){
     assert.equal(c.state,profile==='transfer'?'separated':'supported');
     const start=windowFor(result,c);
     assert.ok(start>c.lift&&start+8<c.drop);
     const gap=follow(record,area,{hideHand:(i,k)=>k===0&&i>=start&&i<start+8});
     assert.ok(gap.rows.slice(start,start+8).every(r=>!r.hands[0]));
   }
 }
});

function localTask(hand,orientation,scenario='place'){
 const route=t=>[t*440*Math.cos(orientation),500,300+t*440*Math.sin(orientation)];
 const workArea={start:route(0),end:route(1),hand};
 const frames=Array.from({length:95},(_,i)=>{
   const t=Math.max(0,Math.min(1,(i-25)/22)),p=route(t);
   p[1]-=Math.min(100,Math.max(0,(i-10)*10),Math.max(0,(60-i)*10));
   const wrist=p.slice();wrist[1]-=Math.min(240,Math.max(0,i-62)*13);
   const pose=Array.from({length:21},(_,j)=>[wrist[0]+j%5,wrist[1],wrist[2]+j%4]);
   const hands=hand==='right'?[null,pose]:[pose,null];
   const s=scenario==='depart'&&i>62?wrist:scenario==='static'?route(0):p;
   const surfaces=scenario==='missing'&&i>=62?[]:[[...s,67,5]];
   if(scenario==='split')surfaces.push([s[0]+30,s[1],s[2],64,5]);
   return {head:[0,0,0,0,0,0,1],hands,surfaces};
 });
 return {workArea,cal:[477,480,300],fps:30,frames};
}
test('single-hand transfers in rotated work areas need evidence at each end',()=>{
 for(const hand of ['left','right'])for(const angle of [0,Math.PI*.5,Math.PI,-Math.PI*.5]){
   for(const scenario of ['place','depart','static','missing']){
     const {record,area}=readTransfer(JSON.stringify(localTask(hand,angle,scenario)));
     const result=follow(record,area);
     assert.ok(result.rows.every(r=>r.repaired.every(k=>!k)));
     const [c]=result.cycles;
     if(scenario==='static')assert.equal(result.cycles.length,0);
     else if(scenario==='place'){
       assert.equal(c.state,'separated');assert.ok(c.rest.first>c.drop);
       assert.ok(Math.abs(c.travel-440)<10);
     }else{
       assert.equal(c.state,'supported');
       assert.equal(c.rest,null);
     }
   }
 }
});
test('a second plausible surface or a missing active hand cannot confirm a lift',()=>{
 const task=localTask('left',0);
 for(const item of task.frames){
   const [x,y,z]=item.surfaces[0];
   item.surfaces=[[x-26,y,z,60,2],[x+26,y,z,60,2]];
 }
 const {record,area}=readTransfer(JSON.stringify(task));
 assert.equal(follow(record,area).cycles.length,0);
 const other=readTransfer(JSON.stringify(localTask('right',1)));
 assert.equal(follow(other.record,{...other.area,hand:'left'}).cycles.length,0);
});
test('calibration, sample dimensions, chronology and timing are bounded',()=>{
 const sample=localTask('left',0);
 const fails=(mutate,reason)=>{
   const copy=structuredClone(sample);
   mutate(copy);assert.throws(()=>readTransfer(JSON.stringify(copy)),reason);
 };
 for(const text of ['[]','false','null','{',true,undefined,' '.repeat(8*1024*1024+1)])assert.throws(()=>readTransfer(text),/badTrack/);
 fails(o=>{o.first=-1},/badTrack/);
 fails(o=>{o.cal[0]=0},/badTrack/);
 fails(o=>{o.frames.length=29},/badTrack/);
 fails(o=>{o.frames[0].head.fill(0)},/badPose/);
 fails(o=>{o.frames[0].hands[0].pop()},/badJoints/);
 fails(o=>{o.frames[0].surfaces[0][3]=-1},/badSurface/);
 fails(o=>{o.workArea.end=o.workArea.start},/badArea/);
 fails(o=>{o.workArea.hand='automatic'},/badArea/);
 fails(o=>{o.workArea.approach=2300},/badArea/);
 const movie={videoWidth:960,videoHeight:600,duration:95/30};
 assert.doesNotThrow(()=>checkMovie(movie,95));
 for(const change of [{videoWidth:959},{videoHeight:1000},{duration:94/30},{duration:NaN}])
   assert.throws(()=>checkMovie({...movie,...change},95),/badLength/);
});

test('three tracks require independent support and cannot reuse a crop',()=>{
 const body=x=>describeBody(pose(x),1);
 const people=[body(.15),body(.49),body(.84)];
 const boxes=people.map(a=>[a.m[0],.50,.73,.27]);
 assert.equal(distinctSupport(people,boxes,1),true);
 assert.equal(distinctSupport(people,[boxes[0],boxes[1],boxes[1]],1),false);
 const pair=people.slice(0,2);
 assert.deepEqual(completeGroup(pair,boxes,1,()=>[people[1],people[2]]),people);
 assert.deepEqual(completeGroup(pair,boxes,1,()=>[people[0]]),pair);
 assert.deepEqual(completeGroup(pair,boxes,1,()=>[{...people[2],strength:.29}]),pair);
 assert.deepEqual(completeGroup(people,[...boxes,boxes[0]],1,()=>assert.fail()),people);
 assert.deepEqual(completeGroup(pair,boxes.slice(0,2),1,()=>assert.fail()),pair);
 assert.equal(pair.length,2);
});
test('distant region candidates respect scale, confidence and frame boundaries',()=>{
 const detection=(x,h=104,score=.69)=>({boundingBox:{originX:x,originY:47,width:63,height:h},categories:[{score}]});
 const found=distantRegions([detection(200),detection(201),detection(0),detection(600,40),
  detection(710,190),detection(550,104,.27),detection(945)],960,480);
 assert.equal(found.length,1);
 assert.equal(found[0][0],231.5/960);
 assert.equal(plausible(describeBody(pose(.5),1),[],1),true);
 const reverse=pose(.5);
 for(const j of [11,12,23,24])reverse.p[j][1]=1-reverse.p[j][1];
 assert.equal(plausible(describeBody(reverse,1),[],1),false);
});
test('an isolated torso reversal is a missing observation within one shot',()=>{
 const frames=Array.from({length:5},(_,i)=>({t:i*.08,people:[{...pose(.5),id:1}]}));
 for(const j of [11,12,23,24])frames[2].people[0].p[j][1]=1-frames[2].people[0].p[j][1];
 assert.deepEqual(reviewRecording(frames,1).map(f=>f.people.length),[1,1,0,1,1]);
 frames[2].cut=true;
 const cut=reviewRecording(frames,1);
 assert.equal(cut[2].people.length,1);
 assert.notEqual(cut[1].people[0].id,cut[2].people[0].id);
});
test('a selected subject preserves timestamps and the gap in the crossing',()=>{
 const linked=linkShots(read('results/exchange-dual'),[5.3]);
 const full=makeClip(linked,.35),before=JSON.stringify(full.frames);
 const selected=inspectTrack(full,2);
 assert.deepEqual(selected.ids,[2]);
 assert.deepEqual(selected.frames.map(f=>f.t),full.frames.map(f=>f.t));
 assert.ok(selected.frames.every(f=>f.people.every(person=>person.id===2)));
 const zero=selected.frames.filter(f=>1.65<=f.t&&f.t<2);
 assert.equal(zero.length,7);
 assert.ok(zero.every(f=>!f.people.length));
 assert.ok(selected.starts.includes(2));
 assert.equal(inspectTrack(full,999),full);
 assert.equal(inspectTrack(full,null),full);
 assert.equal(JSON.stringify(full.frames),before);
});
test('the group bookmark uses the middle of the longest full group interval',()=>{
 const frames=[2,3,2,2,3,3,3,1].map((count,t)=>({t,people:Array(count)}));
 assert.deepEqual(groupMoment(frames),{count:3,time:5});
 assert.deepEqual(groupMoment([]),{count:0,time:0});
});
