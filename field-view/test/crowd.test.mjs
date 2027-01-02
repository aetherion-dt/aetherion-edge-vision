import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {area,poseSamples,review,cropList,budgetSummary,closestEvidence,overlap,midpoint,personBoxes} from '../crowd.mjs'
import {replay} from '../analysis.mjs'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const scene=data('tokyo')
const poses=poseSamples(scene)
const {bench,ticks,frames,offset,width,height}=data('crossing')
const example={id:'P01',budget:1,x:480,mode:'all'}

test('a 25 Hz source frame is at most 20 ms from the displayed tick',()=>{
  assert.equal(ticks.length,48)
  assert.equal(ticks.length,scene.marks.length)
  assert.equal(new Set(frames).size,48)
  assert.deepEqual([ticks[0],ticks.at(-1),offset,width,height],[35,153,330,1920,720])
  for(let k=0;k<ticks.length;k++){
    assert.ok(Math.abs(ticks[k]/25-1.4-k*.1)<.0201)
    assert.ok(frames[k].startsWith('data:image/webp;base64,'))
    const people=personBoxes(scene,k)
    assert.ok(people.every(p=>p.x>=0&&p.x<960&&2*p.y>=offset&&2*p.y<=offset+height))
    assert.ok(!people.some(p=>p.id==='B01'||p.id==='R01'))
  }
})

test('analysis slots prefer the selected track, then larger boxes',()=>{
  const cfg={...example,id:'P07',budget:3}
  const chosen=review(scene,7,cfg,poses)
  assert.equal(chosen.all.length,36)
  assert.deepEqual([...chosen.requested],['P07','P01','P06'])
  assert.deepEqual([...chosen.ready],['P07','P01'])
  assert.equal(chosen.usable,11)
  const noSlot=review(scene,7,{...cfg,budget:0},poses)
  assert.equal(noSlot.status,'outside')
  assert.equal(noSlot.body,null)
  const rest=review(scene,7,{...cfg,id:'P60'},poses)
  assert.equal(rest.status,'missing')
  assert.equal(rest.body,null)
  assert.equal(rest.requested.size,3)
  assert.equal(closestEvidence(scene,poses,'P07',7,true),7)
  assert.equal(closestEvidence(scene,poses,'R01',7,true),null)
})

test('window movement changes pose requests without changing full-frame detections',()=>{
  const left={...example,mode:'zone',x:-10}
  assert.deepEqual(area(-1,'zone'),{left:0,right:338,width:338})
  assert.deepEqual(area(1000,'zone'),{left:622,right:960,width:338})
  const a=review(scene,7,left,poses),b=review(scene,7,{...left,x:959},poses)
  assert.equal(a.status,'outside')
  assert.equal(a.body,null)
  assert.equal(b.status,'body')
  assert.equal(b.usable,12)
  assert.ok(a.inside.length>0&&a.inside.length<a.all.length)
  assert.deepEqual(a.all,b.all)
  for(const p of a.requested)assert.ok(!b.requested.has(p))
  assert.ok(cropList(scene,7,{...left,budget:Infinity}).requested.length>1)
})

test('overlap does not create a pose or borrow the neighbouring identity',()=>{
  const id='P60',k=31
  const sample=review(scene,k,{id,budget:3,mode:'zone',x:midpoint(scene.marks[k][id])},poses)
  assert.equal(sample.status,'uncertain')
  assert.equal(sample.body,null)
  const next=overlap(sample)
  assert.equal(next.id,'P79')
  assert.equal(Math.round(next.share*100),48)
  assert.equal(review(scene,k,{...example,id:'P79'},poses).status,'short')
  assert.equal(review(scene,k,{...example,id:'P79'},poses).ready.size,0)
})

test('a body always has a box and independent support at its own timestamp',()=>{
  const model=replay(scene)
  const summary=budgetSummary(scene,{...example,budget:Infinity},poses)
  assert.equal(Object.keys(poses).length,9)
  assert.equal(summary.poses,104)
  assert.equal(summary.shown,38)
  let total=0
  for(const [k,f] of summary.frames.entries()){
    const now=model.at(k/10,{})
    for(const p of f.all){
      if(!poses[p.id])continue
      total++
      assert.ok(now.byId.has(p.id))
      const fit=poses[p.id][k]
      assert.equal(!!fit,f.ready.has(p.id))
      if(!fit)continue
      const {body,uv}=fit
      assert.ok([0,1,6,7].every(i=>body[i]&&uv[i]))
      assert.ok(body.slice(0,12).filter(Boolean).length>=7)
      assert.equal(uv.length,body.length)
      for(const [i,q] of body.entries()){
        assert.equal(Boolean(q),Boolean(uv[i]))
        if(q)assert.ok([...q,...uv[i]].every(Number.isFinite))
      }
    }
  }
  assert.equal(total,281)
})

test('benchmark medians and P90 are reproducible from all three CPU passes',()=>{
  assert.equal(bench.provider,'CPUExecutionProvider')
  assert.equal(bench.threads,2)
  assert.deepEqual(bench.boxes,[48,144,1295])
  const workloads=[1,3,Infinity].map(budget=>budgetSummary(scene,{...example,budget},poses).asked)
  assert.deepEqual(workloads,bench.boxes)
  for(const name of ['one','three','all']){
    const t=bench.milliseconds[name].slice().sort((a,b)=>a-b)
    assert.equal(t.length,48*3)
    assert.ok(t.every(n=>n>0&&Number.isFinite(n)))
    for(const [j,f] of [.5,.9].entries()){
      const k=f*(t.length-1),i=Math.floor(k)
      assert.ok(Math.abs(bench.summary[name][j]-t[i]-(t[i+1]-t[i])*(k-i))<.00501)
    }
  }
})

test('continuity uses the preceding observation without filling missing poses',()=>{
  for(const [site,requests,a,b,links,next] of [['tokyo',144,50,57,37,45],['tallinn',375,228,242,168,205]]){
    const clip=data(site), poses=poseSamples(clip)
    const cfg={id:'P01',budget:3,x:480,mode:'all'}
    const baseline=budgetSummary(clip,cfg,poses)
    const result=budgetSummary(clip,{...cfg,continuity:true},poses)
    assert.deepEqual([baseline.asked,result.asked],[requests,requests])
    assert.deepEqual([baseline.poses,result.poses,baseline.links,result.links],[a,b,links,next])
    for(const [i,frame]of result.frames.entries()){
      assert.equal(frame.status,baseline.frames[i].status)
      assert.ok(frame.requested.size<=3)
      for(const id of frame.ready)assert.ok(clip.marks[i][id]&&poses[id][i])
    }
  }
})
