import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {estimate} from '../joints.mjs'
import {dist,project,direction,rigAt} from '../sight.mjs'
import {replay,coverage} from '../analysis.mjs'
import {captureFrame} from '../open-city.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const corner=read('corner'),chicago=read('chicago')
test('Each robot frame has a pair, a clock, point returns and a time-matched label',()=>{
  const model=replay(corner)
  for(const items of [corner.clip.A,corner.clip.B,corner.returns,corner.timeline])assert.equal(items.length,61)
  let closest=Infinity
  for(let j=0;j<=60;j++){
    const entry=corner.timeline[j],time=j/10
    const [pose,a,b]=entry.t
    assert.ok(Math.abs(pose-corner.timeline[0].t[0]-time)<.0005)
    assert.ok(Math.abs(a-b)*1000<=corner.check.pairedLogMax+.11)
    assert.ok(Math.max(Math.abs(pose-a),Math.abs(pose-b))*1000<=corner.check.maxLogGap+.11)
    if(j)entry.t.forEach((t,k)=>assert.ok(t>corner.timeline[j-1].t[k]))
    for(const cam of ['A','B']){
      const head=Buffer.from(corner.clip[cam][j].split(',')[1],'base64')
      assert.equal(head.subarray(8,12).toString(),'WEBP')
    }
    const state=model.at(time,{})
    closest=Math.min(closest,dist(state.byId.get('R01'),state.byId.get('P03')))
  }
  assert.ok(Math.abs(closest-corner.check.minDistanceM)<.003)
  assert.equal(corner.check.control.n+corner.check.review.n,35)
  assert.equal(corner.check.review.n,17)
  assert.ok(corner.check.review.p90<11)
  assert.ok(corner.check.pairedLogMax<20)
})
test('Measured intrinsics invert near all four corners and switch off for a new camera',()=>{
  const model=replay(corner)
  for(const {cameras}of [model.at(0,{}),model.at(3.8,{}),model.at(6,{})]){
    for(const a of cameras)for(const u of [-.995,-.3,.1,.994])for(const v of [-.996,0,.999]){
      const [dx,dz,dh]=direction(a,u,v),uv=[]
      assert.ok(project(a,a.x+dx*2,a.z+dz*2,a.h+dh*2,uv))
      assert.ok(Math.abs(uv[0]*2-1-u)<1e-6)
      assert.ok(Math.abs(uv[1]*2-1-v)<1e-6)
    }
  }
  for(const settings of [{pan:5},{zoom:1.2},{alt:2},{tilt:-1},{follow:'P03'}])
    assert.equal(model.at(0,{1:settings}).cameras[1].intrinsics,undefined)
  assert.equal(rigAt(corner.cameras[1],0,new Map(),{}).intrinsics.length,11)
})
test('An occluded body keeps its position track without borrowing pose estimates',()=>{
  const model=replay(corner)
  for(const [id,usable,full]of [['P01',55,34],['P02',34,3],['P03',57,31]]){
    const tr=model.targets.get(id)
    const n=tr.poses.map((_,j)=>estimate(tr,j/10).count)
    assert.equal(n.filter(q=>q>0).length,usable)
    assert.equal(n.filter(q=>q===12).length,full)
  }
  for(const t of [3.9,3.98,4.08,4.16,4.21]){
    assert.equal(estimate(model.targets.get('P03'),t).count,0)
    assert.ok(model.at(t,{}).byId.has('P03'))
  }
  assert.equal(estimate(model.targets.get('R01'),2),undefined)
  assert.equal(estimate(model.targets.get('P05'),1.1),undefined)
})
test('Only reference snapshots can contain a tentative vehicle after the bridge',()=>{
  const model=replay(chicago)
  assert.equal(chicago.cameras[0].path.length,25)
  assert.equal(chicago.clip.A.length,121)
  assert.equal(chicago.checks.frames,63)
  assert.equal(model.targets.get('C01').samples.length,109)
  const trace=model.trace('C01',{})
  assert.equal(trace.rows.filter(row=>!row.p).length,12)
  assert.ok(trace.rows.some(({p})=>p?.candidate))
  const time=trace.rows.filter(row=>row.p&&!row.p.candidate)
    .reduce((n,row)=>n+(row.t===0?.5:1)*trace.step,0)
  assert.ok(Math.abs(time-trace.available)<1e-5)
  const w=model.at(10,{}),stats=coverage(model.grid,w.cameras)
  for(const reference of [true,false]){
    const f=captureFrame(model,w,{},stats,true,reference,'')
    assert.equal(f.tracks.some(item=>item.id==='C01'&&item.tentative),reference)
    assert.equal(f.grid.surface,'deck')
  }
})
test('PTZ comparison pairs correspond to the six supplied photographs',()=>{
  const s=read('optics')
  assert.equal(s.images.length,6)
  for(const [from,to,ratio]of [[0,11,2.014],[2,15,1.971]]){
    const pair=s.pairs.find(p=>p.fromId===from&&p.toId===to)
    assert.equal(pair.zoom,ratio)
    assert.ok(pair.n>=8)
    assert.equal(pair.outline.length,4)
  }
})
