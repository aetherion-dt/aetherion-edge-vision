import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cameraStudy} from '../interop.mjs'
import {replay} from '../analysis.mjs'
import {geometry,turn} from '../sight.mjs'
import {trackingAngles,motorAt,response} from '../pan-control.mjs'

const load=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const market=load('market'),chicago=load('chicago')
function setting(scene,delay=.3,rate=45){
  return {1:{zoom:2,servo:{id:scene.selected,rate,delay}}}
}
const exact=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b)

test('Bounded angle changes respect latency and camera availability across all seven scenes',()=>{
  for(const scene of [market,chicago,...['corner','campus','frick','tokyo','parking'].map(load)]){
    const {path,lag,dt,travel}=trackingAngles(scene,geometry(scene),setting(scene))
    assert.equal(lag,3)
    let total=0
    for(let i=0;i<path.length;i++){
      const [,pan,tilt,cue,distance]=path[i]
      assert.equal(cue,i>=lag?path[i-lag][5]:-1)
      if(cue<0)exact(distance,0)
      if(i+1<path.length){
        const following=path[i+1]
        exact(distance,Math.hypot(following[1]-pan,following[2]-tilt))
        assert.ok(distance<=dt*45+1e-7)
        total+=distance
      }
    }
    exact(travel,total)
  }
})

test('No future target samples or absent robot frames enter the control signal',()=>{
  const copy=structuredClone(market)
  const track=copy.tracks.find(p=>p.id===copy.selected)
  for(const sample of track.samples)if(sample[0]>2.5){sample[1]+=16;sample[2]-=7}
  const plan=scene=>trackingAngles(scene,geometry(scene),setting(scene)).path
  const a=plan(market),b=plan(copy)
  assert.deepEqual(a.slice(0,26),b.slice(0,26))
  assert.notDeepEqual(a.slice(30),b.slice(30))
  assert.equal(market.clipTimes[7],null)
  assert.notEqual(a[7][5],0)
})

test('A missing vehicle and an unconfirmed reappearance cannot steer the lens',()=>{
  const model=replay(chicago),settings=setting(chicago)
  const motion=model.motor(settings)
  let holes=0,doubts=0
  for(const [t,,,,,cue] of motion.path){
    const p=model.at(t,settings).byId.get(chicago.selected)
    if(!p||p.candidate){
      assert.equal(cue,-1)
      if(!p)holes++;else doubts++
    }
  }
  assert.equal(holes,12)
  assert.ok(doubts>2)
  const report=response(model,{1:{zoom:2}},chicago.selected,45,.3)
  exact(report.before.available+report.before.missing,chicago.duration)
  exact(report.before.available,report.after.available)
  exact(report.difference,0)
})

test('Bearing wraps through north along the short arc',()=>{
  const base={x:0,z:0,h:1.1,fov:70,tilt:0,yaw:0,far:110}
  const samples=Array.from({length:11},(_,i)=>[i/10,(i-5)*.15,-10,0])
  const model={cameras:[base,{...base,yaw:180}],tracks:[{id:'P',kind:'person',samples}],duration:1}
  const settings={1:{pan:175,servo:{id:'P',delay:0,rate:60}}}
  const motion=trackingAngles(model,[],settings)
  assert.ok(motion.path.at(-1)[1]>180)
  assert.ok(motion.travel<11)
  for(let j=1;j<motion.path.length;j++){
    const prev=motion.path[j-1],next=motion.path[j]
    const p=motorAt(motion,(prev[0]+next[0])/2)
    exact(p.pan,(prev[1]+next[1])/2)
    exact(turn(prev[1],next[1]),next[1]-prev[1])
  }
})

test('Comparisons use identical zoom, independent inputs and matched observation times',()=>{
  const input={0:{},1:{zoom:2}}
  const model=replay(market)
  const report=response(model,input,market.selected,45,.3)
  assert.deepEqual(input,{0:{},1:{zoom:2}})
  exact(report.difference,3.35)
  exact(report.after.available,5.9)
  exact(report.after.tally[2],5.9)
  assert.equal(report.alternative.zoom,report.fixed.zoom)
  assert.deepEqual(report.before.rows.map(row=>row.seen[0]),report.after.rows.map(row=>row.seen[0]))
  const held=model.at(3,input)
  assert.equal(held.motor,undefined)
  const memo=model.motor(setting(market))
  assert.equal(model.motor(setting(market)),memo)
  assert.notEqual(model.motor(setting(market,.5)),memo)
})

test('The map and camera viewer agree at fractional times with a delayed PTZ',()=>{
  const rig=setting(chicago,.5,68)
  rig[1].servo.id='C02'
  const bridge=cameraStudy({origin:chicago.origin},chicago)
  const model=replay(chicago)
  for(const t of [.11,5.85,8.08,11.93]){
    const result=bridge.frame(t,0,true,0,2,rig[1].servo)
    const w=model.at(t,rig)
    assert.deepEqual(result.motor,w.motor)
    exact(result.cameras[1].yaw,w.cameras[1].yaw)
    exact(result.cameras[1].tilt,w.cameras[1].tilt)
  }
})

test('Impossible drive settings fail before replay',()=>{
  for(const change of [{rate:0},{delay:2.1},{rate:181},{delay:NaN},{id:'unknown'}]){
    const rig=setting(market)
    Object.assign(rig[1].servo,change)
    assert.throws(()=>trackingAngles(market,[],rig),RangeError)
  }
})
