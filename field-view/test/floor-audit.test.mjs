import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {building} from '../floor-audit.mjs'
import {storeys,storeyName} from '../storeys.mjs'
import {translate} from '../copy.mjs'
import {coverage} from '../analysis.mjs'

const read=id=>JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url)))
const {floors,priority}=building({campus:read('campus'),floors:read('floors')})
const sum=a=>a.reduce((s,x)=>s+Number(x),0)
test('four IFC space groups share the entrance-level datum',()=>{
  assert.deepEqual(storeys.map(s=>s.elevation),[-3.5,0,4.9,9.8])
  assert.deepEqual(floors.map(f=>f.model.scene.rooms[0].id),[1,45,74,92])
  assert.deepEqual(floors.map(f=>f.model.scene.rooms.length),[44,29,18,24])
  assert.equal(sum(floors.map(f=>f.model.scene.doors.length)),114)
  assert.deepEqual(storeys.map(s=>storeyName(s.key,translate('ko'))),['지하 1층','1층','2층','3층'])
  assert.equal(storeyName(1,translate('ja')),'地下1階')
  assert.equal(storeyName(4,translate('en')),'Level 3')
})
test('the angular search and full ray cast agree on every track',()=>{
  for(const row of floors){
    const {model,best,alternative,baseline,lead,instant}=row
    assert.equal(row.frames,564)
    assert.equal(row.total,sum(baseline))
    assert.deepEqual(row.results.map(r=>sum(r.to)),best.counts)
    assert.equal(best.hits,sum(best.counts))
    assert.equal(best.loss,sum(row.results.map(r=>sum(r.loss))))
    assert.ok(best.counts.every((n,i)=>n>=baseline[i]))
    assert.ok(lead.gain[instant])
    const a=model.at(instant/10,{}).cameras,b=model.at(instant/10,alternative).cameras
    for(const key of ['x','h','z','fov','yaw','tilt']){
      assert.equal(a[0][key],b[0][key])
      if(!['yaw','tilt'].includes(key))assert.equal(a[1][key],b[1][key])
    }
    for(const r of row.results){
      assert.equal(r.from.length,141)
      assert.equal(r.to.length,141)
    }
  }
})
test('highest route gain still has a loss of floor coverage at the chosen instant',()=>{
  const {model,level,best,lead,instant,alternative}=priority
  assert.equal(level.code,'3F')
  assert.equal(lead.id,'P02')
  assert.equal(instant,112)
  assert.deepEqual([best.pan,best.tilt],[35,15])
  assert.deepEqual([sum(lead.from),sum(lead.to)],[8,48])
  assert.deepEqual([priority.total,best.hits],[268,308])
  const pair=[{},alternative].map(cfg=>coverage(model.grid,model.at(instant/10,cfg).cameras))
  assert.equal(pair[0].n,10845)
  assert.deepEqual(pair.map(v=>v.both),[2991,2847])
  assert.deepEqual([{},alternative].map(cfg=>+model.trace(lead.id,cfg).tally[2].toFixed(2)),[.75,4.75])
})
