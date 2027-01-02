import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay,coverage} from '../analysis.mjs'
import {project,direction,dist,trackAt,BLOCK,CLEAR,OUT} from '../sight.mjs'
import {lobbyView,lobbyReading,lobbyRun,entranceFrame} from '../atrium.mjs'
import {relation,inView} from '../watch.mjs'

const load=()=>JSON.parse(readFileSync(new URL('../data/atrium.json',import.meta.url)))
const raw=load(),site=lobbyView(raw),model=replay(site)
const base=lobbyRun(site),later=lobbyRun(site,3)

test('146 image ticks and 470 pedestrian label positions with no robot in the recorded view',()=>{
  assert.equal(Buffer.from(site.video,'base64').toString('ascii',4,8),'ftyp')
  assert.equal(site.marks.length,146)
  assert.equal(base.total,470)
  assert.equal(site.tracks.length,7)
  for(const [id,count,a,b]of site.lobby.matches){
    const track=model.targets.get(id)
    assert.equal(track.origin,'label')
    assert.equal(track.samples.length,count)
    assert.equal(site.marks.filter(row=>row[id]).length,a)
    assert.ok(b<=count)
  }
  for(const [k,marks]of site.marks.entries()){
    for(const [id,box]of Object.entries(marks)){
      assert.notEqual(id,'R01')
      assert.ok(trackAt(model.targets.get(id),k/10))
      const [x,y,X,Y]=box
      assert.ok(x>=0&&x<X&&X<=1280&&y>=0&&y<Y&&Y<=1024)
    }
  }
})

test('survey projection preserves the signed skew and pixel-bearing round trip',()=>{
  // Independent evaluation of the published 3 by 4 matrix in millimetres.
  const probes=[
    [0,0,0,921.444,706.802],[1,3,.98,627.521,561.6],
    [6,2,1.1,713.59,281.574],[1.643,3.96,1.65,535.747,468.29],
    [3,.75,.46,826.091,475.29],[-3.7,4,1.6,479.51,953.871],[10,-.84,.9,894.594,149.978]
  ]
  const lens=model.at(0).cameras[0]
  for(const [X,Y,H,u,v]of probes){
    const point=[]
    assert.ok(project(lens,-Y,-X,H,point))
    assert.ok(Math.hypot(point[0]*1280-u,point[1]*1024-v)<.001)
    const [x,z,y]=direction(lens,2*point[0]-1,2*point[1]-1)
    const k=(H-lens.h)/y
    assert.ok(Math.hypot(lens.x+k*x+Y,lens.z+k*z+X)<1e-6)
  }
  assert.ok(!model.at(2,{0:{pan:3}}).cameras[0].intrinsics)
})

test('the label-to-detection gate is met at all 95 recorded P06 instants',()=>{
  const lens=model.at(0).cameras[0]
  const track=model.targets.get('P06')
  const errors=track.samples.map(([t,x,z])=>{
    const [l,,r,b]=site.marks[Math.round(t*10)].P06
    const uv=[]
    assert.ok(project(lens,x,z,0,uv))
    return Math.hypot((l+r)/2-1280*uv[0],b-1024*uv[1])
  }).sort((a,b)=>a-b)
  assert.equal(errors.length,95)
  assert.ok(Math.abs(errors[47]-9.99)<.02&&errors.at(-1)<28)
  assert.equal(site.lobby.matches.find(a=>a[0]==='P06')[3],95)
  assert.equal(lobbyReading(model.at(3.4)),null)
  assert.equal(lobbyReading(model.at(13)),null)
  assert.equal(base.rows.length,95)
})

test('at sign, re-entry and closest pass the camera state changes for distinct reasons',()=>{
  const [blocked,returned,closest]=site.moments.map(t=>lobbyReading(model.at(t)))
  assert.ok(blocked.visibleAbove&&returned.visibleAbove&&closest.visibleAbove)
  assert.equal(blocked.seen,BLOCK)
  assert.equal(blocked.hit,'placard')
  assert.equal(returned.t,base.enter.t)
  assert.equal(returned.seen,CLEAR)
  assert.equal(closest.seen,OUT)
  assert.equal(closest.reason,'out')
  assert.equal(relation(closest.target,true),'A')
  assert.equal(relation(returned.target,true),'AB')
  assert.equal(base.masks.blocked,44)
  assert.equal(base.masks.above,95)
  assert.equal(base.masks.onboard,23)
  for(const s of [0,1,2]){
    const run=replay(lobbyView(site,s))
    const {cameras,all}=run.at(site.start)
    assert.ok(coverage(run.grid,cameras).n>4500)
    assert.ok(inView(all,true).visible.includes('P06'))
    assert.equal(!!cameras[1].owner,!s)
  }
})

test('delaying the robot does not translate a person, camera A or an image',()=>{
  const before=replay(base.scene),after=replay(later.scene)
  for(let i=0;i<146;i++){
    const t=i/10,a=before.at(t),b=after.at(t)
    for(const p of a.all){
      const q=b.byId.get(p.id)
      if(p.id!=='R01')assert.equal(dist(p,q),0)
      else{
        assert.ok(Math.abs(q.z-p.z+.65*Math.min(3,t))<1e-8)
        assert.equal(q.z,b.cameras[1].z)
      }
    }
    assert.equal(a.cameras[0].yaw,b.cameras[0].yaw)
    assert.equal(a.cameras[0].x,b.cameras[0].x)
  }
  assert.equal(base.scene.video,later.scene.video)
  assert.equal(base.scene.marks,later.scene.marks)
  assert.equal(entranceFrame(base,43).others.length,3)
})

test('closest approach includes other pedestrians and the time spent waiting',()=>{
  const end=lobbyRun(site,4)
  assert.equal(base.minimum.t,10.2)
  assert.equal(base.minimum.separation.toFixed(2),'0.81')
  assert.equal(later.minimum.t,11.1)
  assert.equal(later.minimum.separation.toFixed(2),'1.95')
  assert.equal(end.minimum.separation.toFixed(2),'2.31')
  assert.deepEqual(end.nearest.slice(0,2).map(d=>d.id),['P03','P06'])
  assert.equal(end.nearest[0].t,1.6)
  assert.equal(end.nearest[0].separation.toFixed(2),'2.20')
  assert.ok(end.nearest[0].t<end.delay)
})

test('changes are bounded, independent of the previous station and reversible',()=>{
  const changed=lobbyView(lobbyView(later.scene,1,3.6),2,8)
  assert.equal(changed.lobby.delay,4)
  const restored=lobbyView(changed,0,-1)
  assert.deepEqual(restored.tracks,raw.tracks)
  assert.deepEqual(restored.cameras,raw.cameras)
  assert.throws(()=>lobbyView(raw,3),RangeError)
  assert.equal(lobbyView(raw,2,NaN).lobby.delay,0)
})
