import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay,coverage} from '../analysis.mjs'
import {relation,onStage,inView,viewSteps,adjacent,lastVisible} from '../watch.mjs'
import {captureFrame} from '../open-city.mjs'

const read=id=>JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url)))
const market=replay(read('market'))
const chicago=replay(read('chicago'))
const songdo=replay(read('songdo'))

test('the host is drawn for orientation but cannot see itself',()=>{
  const host={kind:'robot',id:'R01',seen:[3,1]}
  const vehicle={kind:'bus',id:'B01',seen:[1,1]}
  const candidate={kind:'car',id:'C01',candidate:true,seen:[1,1]}
  assert.equal(relation(host,false),'host')
  assert.equal(relation(host,true),'B')
  assert.equal(onStage(host,false),true)
  assert.equal(onStage(candidate,true),false)
  const all=[host,vehicle,candidate]
  assert.deepEqual(inView(all,false).visible,['B01'])
  assert.deepEqual(inView(all,true).visible,['R01','B01'])
  assert.deepEqual(inView(all,true).lanes.vehicle,['B01'])
})

test('Lausanne handoff jumps to changes, not to repeated samples',()=>{
  const trace=market.trace('P03',{})
  const points=viewSteps(trace,true)
  assert.deepEqual(points.map(p=>p.type),['A','AB','B'])
  assert.equal(adjacent(points,0,-1),null)
  assert.equal(adjacent(points,.4,1).t,1.8)
  assert.equal(adjacent(points,1.8,1).t,2.6)
  assert.equal(adjacent(points,2.6,1),null)
  assert.equal(adjacent(points,2.6,-1).t,1.8)
  assert.equal(adjacent(points,2.96,-1).t,2.6)
  assert.deepEqual(viewSteps(trace,false).map(p=>p.type).slice(0,1),['A'])
})

test('Songdo retains only the last clear sample and expires it after two seconds',()=>{
  const trace=songdo.trace('R01',{})
  const at=t=>songdo.at(t,{}).byId.get('R01')
  const now=at(5.7)
  assert.equal(relation(now,false),'block')
  assert.equal(relation(now,true),'B')
  const pin=lastVisible(trace,false,5.7,now)
  assert.ok(Math.abs(pin.at-5.5)<.000001)
  assert.equal(pin.x,at(5.5).x)
  assert.notEqual(pin.x,now.x)
  assert.equal(pin.x,lastVisible(trace,false,6.98,at(6.98)).x)
  assert.equal(lastVisible(trace,true,5.7,now),null)
  assert.equal(lastVisible(trace,false,8.1,at(8.1)),null)
  assert.equal(lastVisible(trace,false,0,null),null)
})

test('the Chicago gap never admits the post-ramp candidate as a new observation',()=>{
  const trace=chicago.trace('C01',{})
  const gap=chicago.at(9.009,{}).byId.get('C01')
  const candidate=chicago.at(9.71,{}).byId.get('C01')
  assert.equal(relation(gap,true),'gap')
  assert.equal(relation(candidate,true),'candidate')
  const a=lastVisible(trace,true,9.009,gap)
  const b=lastVisible(trace,true,9.71,candidate)
  assert.ok(a.at<8.5)
  assert.deepEqual([a.x,a.z,a.at],[b.x,b.z,b.at])
  assert.equal(lastVisible(trace,true,11.11,candidate),null)
})

for(const [name,count] of [['tokyo',1343],['parking',1604]]){
  test(name+' image tracks never bridge unmarked frames',()=>{
    const s=read(name),model=replay(s)
    let total=0
    for(const [i,row] of s.marks.entries()){
      const ids=Object.keys(row).sort()
      total+=ids.length
      for(const dt of [-.046,0,.046]){
        const t=i/10+dt
        if(t<0||t>s.duration)continue
        const frame=model.at(t,{})
        const keys=frame.all.filter(a=>a.origin==='video').map(a=>a.id)
        assert.deepEqual(keys.sort(),ids)
      }
    }
    assert.equal(total,count)
    if(name==='tokyo'){
      const state=inView(model.at(.7,{}).all,true)
      assert.equal(state.lanes.person.length,36)
      assert.equal(state.lanes.robot.length,1)
      assert.equal(state.simulated,1)
      assert.equal(inView(model.at(.7,{noTest:true}).all,true).simulated,0)
    }
  })
}

test('the city packet, the filtered export and the 3D renderer agree',()=>{
  for(const [model,t]of [[songdo,5.7],[chicago,10.81],[market,.4],[market,3.2],[replay(read('corner')),2.1]]){
    const world=model.at(t,{})
    const stats=coverage(model.grid,world.cameras)
    for(const dual of [false,true]){
      const pack=ref=>captureFrame(model,world,{},stats,dual,ref,'')
      const visible=pack(false),all=pack(true)
      assert.deepEqual(inView(all.tracks,dual),inView(world.all,dual))
      assert.deepEqual(all.tracks.filter(p=>onStage(p,dual)),visible.tracks)
      assert.deepEqual(visible.grid,all.grid)
    }
  }
})
