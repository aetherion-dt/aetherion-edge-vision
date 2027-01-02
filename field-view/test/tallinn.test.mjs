import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BLOCK,CLEAR,project,direction,resolveWorld} from '../sight.mjs'
import {automaticGaps,auditClock,crossingFrames,sourceCrop,trackerStats} from '../crosswalk.mjs'
import {groundAt} from '../terrain.mjs'
import {cameraStudy} from '../interop.mjs'
import {estimate} from '../joints.mjs'
import {evidence} from '../handoff.mjs'
import {inView} from '../watch.mjs'

const s=JSON.parse(readFileSync(new URL('../data/tallinn.json',import.meta.url)))
const {crossing:data}=s,exact=crossingFrames(s)
const city=cameraStudy({origin:s.origin},s)

test('the same camera records robot, people and road vehicles',()=>{
  const group=kind=>s.tracks.filter(t=>t.kind===kind)
  assert.deepEqual(['robot','person','car','bus'].map(k=>group(k).length),[1,6,7,2])
  assert.ok(s.tracks.every(q=>q.origin==='video'))
  assert.equal(s.cloud.length,71433*3)
  assert.equal(s.cameras[0].type,'fixed')
  assert.equal(s.cameras[1].type,'ptz')
  const world=resolveWorld(s,16.3),groups=inView(world.all,true)
  assert.ok(groups.lanes.person.length>=3&&groups.lanes.vehicle.length>=1)
  assert.deepEqual(groups.lanes.robot,['R01'])
  assert.equal(groups.simulated,0)
  assert.ok(['R01','C01','P01'].every(id=>s.marks[163][id]))
})
test('all common 10 Hz samples point to the matching original 25 Hz frame',()=>{
  assert.equal(Buffer.from(s.video,'base64').toString('ascii',4,8),'ftyp')
  assert.equal(s.ticks,237)
  for(let i=0;i<s.ticks;i++){
    assert.equal(data.frame[i],275+Math.floor((i*5+1)/2))
    const v=data.robot[data.frame[i]-275],b=s.marks[i].R01
    assert.equal(!!b,!!v[4])
    if(b)assert.ok(b.every((x,k)=>Math.abs(2*x-v[k])<.1))
  }
  for(let i=0;i<data.robot.length;i++){
    const row=data.robot[i],a=sourceCrop(s,i)
    assert.equal(a.tile*6+3*a.v/a.height+a.u/a.width,i)
    assert.ok(row[0]>=a.left&&row[2]<=a.left+a.width&&row[1]>=a.top&&row[3]<=a.top+a.height)
  }
  assert.ok(data.crops.tiles.every(v=>Buffer.from(v.slice(0,24),'base64').toString('ascii',8,12)==='WEBP'))
  assert.equal(auditClock(s,-1),0)
  assert.equal(auditClock(s,24),590)
})
test('tracker gaps, baseline classes and image checks are different quantities',()=>{
  const report=trackerStats(s)
  assert.deepEqual(report.byClass,[[260,284,42,5],[528,61,2,0]])
  assert.equal(report.accepted,570)
  assert.equal(report.frames,591)
  assert.equal(report.checks,28)
  assert.ok(data.control.every(([i])=>!data.templates.includes(i)))
  assert.ok(report.median>3.15&&report.median<3.18)
  assert.ok(report.p90>6.79&&report.p90<6.82)
  assert.deepEqual(automaticGaps(s).map(a=>[a.start+275,a.end+275,a.frames]),[[698,713,16],[810,814,5]])
})
test('A loses the centre behind two different objects, B remains virtual',()=>{
  const frames=data.robot.map((_,i)=>exact(i))
  const gaps=frames.filter(a=>!a.tracked)
  assert.equal(gaps.filter(a=>a.a.status===BLOCK).length,19)
  assert.equal(frames.filter(a=>a.a.status===BLOCK&&a.tracked).length,7)
  assert.ok(gaps.every(q=>q.b.status===CLEAR&&q.b.open===77))
  for(const [i,owner,n] of [[430,'S1',42],[537,'P06',21]]){
    const q=exact(i)
    assert.equal(q.a.owner,owner)
    assert.equal(q.a.open,n)
    assert.equal(q.a.cells.length,77)
    assert.equal(q.a.open+q.a.occluded+q.a.beyond,77)
  }
  const w=resolveWorld(s,17.2),target=w.byId.get('R01')
  assert.equal(evidence(s,0,172,target,true),null)
  assert.equal(evidence(s,1,172,target,false,true),null)
  assert.equal(evidence(s,1,172,target,false),'model')
})
test('terrain and calibrated rays line up at the edge of the lens',()=>{
  const c=resolveWorld(s,17.2).cameras[0]
  for(const x of [-.98,-.63,.21,.92,.99]){
    const [dx,dz,dy]=direction(c,x,.17),uv=[]
    assert.ok(project(c,c.x+20*dx,c.z+20*dz,c.h+20*dy,uv))
    assert.ok(Math.hypot(uv[0]-(1+x)/2,uv[1]-.585)<.0006)
  }
  assert.ok(groundAt(s,0,0)-groundAt(s,0,10)>.26)
  let worst=0
  for(const tr of s.tracks)for(const [,x,z,,h]of tr.samples)worst=Math.max(worst,Math.abs(groundAt(s,x,z)-h))
  assert.ok(worst<.09,String(worst))
})
test('only supported joints appear, with missing observations left blank',()=>{
  let n=0,boxes=0
  for(const tr of s.tracks.filter(tr=>tr.kind==='person')){
    for(let j=0;j<s.ticks;j++){
      if(s.marks[j][tr.id])boxes++
      const q=estimate(tr,j/10)
      if(!q?.count)continue
      assert.ok(s.marks[j][tr.id])
      assert.ok(q.count>=8&&q.count<=12)
      assert.ok(q.uv.filter(Boolean).every(([u,v])=>u>=0&&u<960&&v>=0&&v<540))
      n++
    }
  }
  assert.equal(boxes,568);assert.equal(n,340)
})
test('the city carries image provenance and the same occluder decision',()=>{
  const snapshot=city.frame(17.2),target=snapshot.tracks.find(q=>q.id==='R01')
  assert.equal(target.imageEvidence,'reviewed-edge')
  assert.deepEqual(target.visibility,['blocked','in-view'])
  assert.equal(snapshot.scene,'tallinn')
  assert.equal(Math.round(snapshot.grid.union*1000/snapshot.grid.samples),636)
  assert.equal(city.frame(10).tracks.find(p=>p.id==='R01').imageEvidence,'box')
  assert.throws(()=>cameraStudy({origin:[0,0]},s),RangeError)
})
