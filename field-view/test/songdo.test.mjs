import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay,coverage} from '../analysis.mjs'
import {project,BLOCK,CLEAR} from '../sight.mjs'
import {recordingTime,sidewalkFrame} from '../junction.mjs'

const junction=JSON.parse(readFileSync(new URL('../data/songdo.json',import.meta.url)))
const model=replay(junction)
const vehicles=junction.tracks.filter(tr=>tr.origin==='survey')

test('Songdo clip, published tracks and recorder time share 101 instants',()=>{
  const {ticks,marks}=junction
  assert.equal(junction.duration,10)
  assert.equal(ticks.length,marks.length)
  assert.equal(ticks.length,101)
  assert.equal(recordingTime(junction,57),'17:44:47.124')
  assert.equal(recordingTime(junction,100),'17:44:51.428')
  assert.equal(junction.cameras[0].path.length,101)
  ticks.forEach((t,i)=>assert.ok(Math.abs(t-i*.1001)<.005))
  assert.deepEqual(['car','bus','bike'].map(kind=>vehicles.filter(v=>v.kind===kind).length),[47,2,5])
  assert.equal(vehicles.reduce((n,r)=>n+r.samples.length,0),4623)
  assert.equal(vehicles.reduce((n,r)=>n+r.kmh.filter(Number.isFinite).length,0),4304)
  for(const tr of vehicles)assert.equal(tr.samples.length,tr.kmh.length)
  for(const k of [10,35]){
    assert.equal(model.at(k/10,{}).byId.get('M45'),undefined)
    assert.equal(marks[k].M45,undefined)
    for(const offset of [-1,1])assert.ok(marks[k+offset].M45)
  }
})

test('Ground positions reproject into their recorded boxes in 960 × 540 coordinates',()=>{
  // Box and camera fits share a ground reference. This is an internal consistency test.
  const errors=[]
  for(const [k,marks]of junction.marks.entries()){
    const {all,cameras}=model.at(k/10,{})
    for(const p of all){
      if(p.origin==='simulation')continue
      const rect=marks[p.id],uv=[]
      assert.ok(rect)
      const height=p.kind==='person'?1.05:0
      project(cameras[0],p.x,p.z,height,uv)
      const e=Math.hypot(uv[0]*960-(rect[0]+rect[2])/2,uv[1]*540-(rect[1]+rect[3])/2)
      if(p.kind==='person')assert.ok(e<.5)
      else errors.push(e)
    }
  }
  assert.equal(errors.length,4623)
  errors.sort((a,b)=>a-b)
  assert.ok(errors[Math.floor(errors.length*.9)]<.82)
})

test('Sidewalk uses the native strip and two independent annotations across the gap',()=>{
  let crop
  const fake={drawImage:(...p)=>{crop=p}}
  sidewalkFrame(fake,'image',junction.walkCrop,30,20,512,288)
  assert.deepEqual(crop,['image',480,720,384,216,30,20,512,288])
  for(const [k,marks]of junction.marks.entries()){
    const {byId}=model.at(k/10,{})
    assert.equal(marks.R01,undefined)
    for(const [id,marked]of [['P01',k<40],['P02',k>=70&&k<=90]]){
      assert.equal(!!marks[id],marked)
      assert.equal(byId.has(id),marked)
      if(!marked)continue
      const [l,t,r,b]=marks[id].map(n=>n*4),[x,y,w,h]=junction.walkCrop
      assert.ok(l>=x&&t>=y&&r<=x+w&&b<=y+h)
    }
  }
})

test('The simulated robot is hidden from above for 3.2 s but visible at street level',()=>{
  assert.deepEqual(model.trace('R01',{}).tally.map(v=>Math.round(v*10)),[68,100,100])
  const at=t=>model.at(t,{}).byId.get('R01').seen
  assert.deepEqual(at(5.5),[CLEAR,CLEAR])
  for(let i=56;i<=87;i++)assert.deepEqual(at(i/10),[BLOCK,CLEAR])
  assert.deepEqual(at(8.8),[CLEAR,CLEAR])
  const scene=model.at(5.7,{noTest:true})
  assert.equal(scene.byId.has('R01'),false)
  assert.ok(scene.byId.has('B46'))
  const report=coverage(model.grid,model.at(5.7,{}).cameras)
  assert.equal(report.n,8428)
  assert.equal((100*report.both/report.n).toFixed(1),'43.3')
})

test('Graph gaps distinguish unavailable vehicle speed from a measured zero',async()=>{
  const {speedHistory}=await import('../junction.mjs')
  const bike=speedHistory(model.targets.get('M45'),junction.ticks)
  const bus=speedHistory(model.targets.get('B46'),junction.ticks)
  assert.equal(bike[10],null)
  assert.equal(bike[35],null)
  assert.equal(bike[2],40.5)
  assert.equal(bus[5],null)
  assert.ok(junction.marks[5].B46)
  assert.equal(bus[100],12.8)
  assert.deepEqual(speedHistory({samples:[[0],[.1],[.3]],kmh:[0,null,15]},[0,.1,.2,.3]),[0,null,null,15])
})
