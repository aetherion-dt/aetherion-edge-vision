import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { optics, direction, project, segmentHeight, prism, obstruction, body,
  aim, sight, SELF, OUT, CLEAR, BLOCK, angle, trackAt, rigAt, resolveWorld } from '../sight.mjs'
import { coverage, replay, lastReturn, ghost, insideChoice } from '../analysis.mjs'
const load=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const camera={x:0,z:0,h:1,yaw:0,tilt:0,fov:75,range:22}
const wall=prism(2,[[-1,-3],[1,-3],[1,-2],[-1,-2]])
test('Lens directions and screen coordinates round-trip under roll, tilt and wrap',()=>{
  for(const yaw of [-180,-90,0,137,315])for(const tilt of [0,22,87])for(const roll of [-4,0,16]){
    const cam=optics({...camera,yaw,tilt,roll})
    for(const [x,y]of [[.97,.92],[0,0],[-1,-1],[1,1],[0,-.89]]) {
      const [a,b,c]=direction(cam,x,y),uv=[]
      assert.ok(project(cam,a*10,b*10,1+c*10,uv))
      assert.ok(Math.abs(uv[0]*2-1-x)<1e-9)
      assert.ok(Math.abs(uv[1]*2-1-y)<1e-9)
    }
  }
  assert.equal(angle(359,1,.5),0)
  assert.equal(aim(1,0),90);assert.equal(aim(0,-1),0)
})
test('Range, blind corner, overpass, underpass and camera host',()=>{
  const a=optics({...camera,owner:'R1'},[wall])
  assert.equal(sight(a,0,-1,1,'R1'),SELF)
  assert.equal(sight(a,0,-1,1),CLEAR)
  assert.equal(sight(a,0,-12,1),BLOCK)
  assert.equal(sight(a,0,-24,1),OUT)
  assert.equal(sight(a,0,10,1),OUT)
  assert.equal(sight(a,7,-4,1),OUT)
  const deck=prism(5,wall.poly,'deck',4)
  assert.equal(sight(optics(camera,[deck]),0,-8,1),CLEAR)
  assert.equal(sight(optics({...camera,h:6,tilt:32},[deck]),0,-8,1),BLOCK)
  assert.equal(sight(optics({...camera,h:8,tilt:6},[deck]),0,-8,7),CLEAR)
  const vehicle=body({id:'B1',x:0,z:-7,size:[2,7,3],yaw:0,floor:0,kind:'bus'})
  const v=optics(camera,[vehicle])
  assert.equal(sight(v,0,-7,1,'B1'),CLEAR)
  assert.equal(sight(v,0,-14,1,'P1'),BLOCK)
})
test('Angular acceleration never drops a blocker, including at the seam',()=>{
  const L=prism(5,[[2,-2],[7,-2],[7,3],[5,3],[5,0],[2,0]])
  const blockers=[L,wall,prism(3,[[-1,-1],[3,2],[-5,1]],'deck',2)]
  for(const yaw of [0,90,179,181,292]) {
    const a=optics({...camera,x:Math.sin(yaw)*3,z:Math.cos(yaw)*3,h:4},blockers)
    for(let k=0;k<1748;k++) {
      const x=12*Math.cos(7*k),z=9*Math.sin(4*k),h=(k%16)/6
      const exact=blockers.some(s=>segmentHeight(a,x,z,h,s)<1)
      assert.equal(!!obstruction(a,x,z,h),exact)
    }
  }
})
test('Missing samples stay missing. A forecast cannot replace a recorded sample',()=>{
  const tr={id:'P',kind:'person',samples:[[0,1,0,359],[.1,2,0,1],[1.3,3,1,90]]}
  assert.equal(trackAt(tr,.05).yaw,0)
  assert.equal(trackAt(tr,.5),null)
  assert.equal(ghost(tr,.5).forecast,true)
  assert.equal(trackAt(tr,1.31),null)
  assert.equal(ghost(tr,4),null)
})
test('Reference camera and optional mount are separate',()=>{
  const obj=new Map([['R1',{id:'R1',floor:0,x:4,z:5,h:.2,yaw:359}]])
  const cam={...camera,owner:'R1'}
  const a=rigAt(cam,1,obj,{zoom:2,pan:11})
  assert.equal(a.yaw,10);assert.ok(a.fov<cam.fov)
  assert.equal(cam.yaw,0)
  assert.equal(rigAt(cam,1,new Map()),null)
})
for(const id of ['corner','chicago','campus','frick','tokyo','parking'])test(id+' · replay consistency and complementary coverage',()=>{
  const s=load(id),m=replay(s)
  assert.equal(new Set(s.tracks.map(t=>t.id)).size,s.tracks.length)
  for(const track of s.tracks) {
    assert.ok(track.samples.every((q,j)=>!j||q[0]>track.samples[j-1][0]))
    assert.ok(track.samples.every(q=>q.every(Number.isFinite)))
  }
  const w=m.at(s.start,{})
  assert.ok(w.byId.has(s.selected))
  for(const t of [0,...s.moments,s.duration]) {
    const frame=m.at(t,{})
    const grid=coverage(m.grid,frame.cameras)
    assert.ok(grid.n>0 && grid.both>=Math.max(grid.a,grid.b) && grid.both<=grid.n)
    assert.equal(grid.both+grid.overlap,grid.a+grid.b)
    assert.equal(grid.both-grid.a,grid.extra)
  }
  const trace=m.trace(s.selected,{})
  assert.ok(trace.tally[2]>=trace.tally[0])
  assert.ok(Math.abs(trace.available+trace.missing-s.duration)<1e-6)
  if(id==='corner') {
    assert.deepEqual(w.byId.get('P03').seen,[BLOCK,CLEAR])
    assert.equal(lastReturn(trace,.7,false),null)
    assert.ok(lastReturn(trace,.7,true))
    assert.equal(s.timeline.length,61)
    assert.deepEqual(insideChoice(s,'P03',3.9).station,[true,false])
    assert.equal(s.timeline.filter(f=>f.fixed.P03[4]).length,61)
    assert.equal(s.timeline.filter(f=>f.fixed.P03[5]).length,57)
  }
  if(id==='chicago') {
    assert.equal(m.at(9,{}).byId.has('C01'),false)
    assert.equal(m.at(10,{}).byId.get('C01').candidate,true)
  }
  if(id==='tokyo') {
    assert.ok(w.all.some(p=>p.kind==='person'))
    assert.ok(w.all.some(p=>p.kind==='bus'))
    assert.equal(m.at(s.start,{noTest:true}).byId.has('R01'),false)
  }
})
