import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BLOCK,CLEAR,OUT,turn,dist,project} from '../sight.mjs'
import {tiles,windowsOf} from '../warehouse-film.mjs'
import {GROUNDED,MISSING,slices,span,trial,tickNear} from '../warehouse.mjs'

const data=JSON.parse(readFileSync(new URL('../data/warehouse.json',import.meta.url)))
const model=trial(data)
const {rows,at,stats}=model
const {film,clock}=data
const near=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`)

test('The estimated clock follows camera 1 without treating it as ROS time',()=>{
  assert.equal(rows.length,2230)
  assert.equal(clock.samples,43082)
  assert.equal(clock.fit,531)
  assert.equal(rows.at(-1).photo,28191)
  let last=-1
  for(const r of rows){
    assert.ok(r.t>last)
    near(r.photo*1001/30000,clock.offset+clock.rate*r.t)
    last=r.t
    if(!r.p)continue
    assert.ok(Math.abs(r.at-r.t)<=clock.tolerance)
    assert.equal(tickNear(data,r.t),r.i)
  }
  assert.equal(tickNear(data,-8),0)
  assert.equal(tickNear(data,800),rows.length-1)
})

test('A missing position has no body, projected dot, detection match or inferred trajectory',()=>{
  assert.equal(stats.matched,2173)
  assert.equal(at(140.55).p,null)
  assert.equal(span(model,139,142),null)
  for(const r of rows)if(!r.p){
    assert.equal(r.d,null)
    assert.equal(r.air,null)
    assert.equal(r.full,null)
    assert.equal(r.focus,null)
    for(const c of Object.values(r.seen))for(const x of Object.values(c))assert.equal(x.status,MISSING)
    for(const x of Object.values(r.survey))assert.equal(x.uv,undefined)
  }
})

test('Clock holdout checks retain the tail and unmatched frames',()=>{
  assert.equal(clock.anchors.length,30)
  const checks=[]
  for(const [k,x,y,error]of clock.anchors){
    const r=rows[k]
    if(!r.p){assert.equal(error,null);continue}
    const {uv}=r.survey.person
    const e=Math.hypot(x-uv[0]*film.width-film.x,y-uv[1]*film.height-film.y)
    near(error,e,.002)
    checks.push(error)
  }
  assert.equal(checks.length,28)
  checks.sort((a,b)=>a-b)
  near((checks[13]+checks[14])/2,1.178,.001)
  near(checks.at(-1),17.667,.002)
})

test('Both side cameras refer to real exposures and separate position samples',()=>{
  for(const c of Object.values(data.cameras)){
    assert.equal(c.samples.length,6)
    for(const e of c.samples){
      assert.ok(Math.abs(e.t-e.position)<.005)
      assert.equal(tickNear(data,e.t),e.k)
      assert.equal(Buffer.from(e.shot.slice(0,16),'base64').subarray(8).toString(),'WEBP')
      if(!e.head)continue
      const xy=[]
      assert.ok(project(model.cameras[c.number],...e.track.slice(0,3),xy))
      assert.ok(Math.hypot(xy[0]*c.width-e.head[0],xy[1]*c.height-e.head[1])<11)
    }
  }
  assert.notEqual(data.cameras[4].samples[0].t,data.cameras[5].samples[0].t)
})

test('Only part of the body is visible over the crates from the low angle',()=>{
  const {seen}=at(95.1)
  assert.equal(seen[4].torso.hit.kind,'crate')
  assert.equal(seen[4].head.status,CLEAR)
  assert.equal(seen[4].torso.status,BLOCK)
  assert.equal(seen[4].foot.status,BLOCK)
  for(const p of Object.values(seen[5]))assert.equal(p.status,CLEAR)
  assert.equal(stats.fixed,1239)
  assert.equal(stats.pair,2161)
  const view=slices(model.cameras[4],model.solids,data.bounds)
  for(const v of [OUT,CLEAR,BLOCK])assert.ok(view.raster.includes(v))
})

test('The simulated tracking head respects angular limits and switches off near the floor',()=>{
  const d=span(model,123,127)
  assert.ok(d.walk<.11)
  near(d.fly,3.24,.01)
  near(d.apart,5.67,.01)
  assert.equal(at(123).seen.air.torso.status,CLEAR)
  assert.equal(at(126).seen.air.torso.status,BLOCK)
  assert.equal(at(140).seen.air.torso.status,GROUNDED)
  for(const [i,r]of rows.entries()){
    if(!r.air)continue
    assert.equal(dist(r.d,r.air),0)
    const q=rows[i-1]
    if(q?.air){
      assert.ok(Math.abs(turn(q.air.yaw,r.air.yaw))<=70*(r.t-q.t)+1e-7)
      assert.ok(Math.abs(q.air.tilt-r.air.tilt)<=45*(r.t-q.t)+1e-7)
    }
  }
})

test('A full-frame and position-guided pass can each recover different matches',()=>{
  assert.deepEqual([stats.full,stats.focus,stats.either],[2036,2044,2085])
  assert.ok(!at(148.9).full&&at(148.9).focus)
  assert.ok(at(151.8).full&&!at(151.8).focus)
  for(const r of rows){
    for(const b of [r.focus,r.full]){
      if(!b)continue
      assert.ok(b[0]>=.30&&b[0]<=1)
      assert.ok(b[1]>=0&&b[2]>=0&&b[3]<=film.width&&b[4]<=film.height)
    }
  }
})

test('Any frame can be decoded from the strip without reading an earlier frame',()=>{
  const crops=windowsOf(model)
  const dims=film.groups.map(([src])=>{
    const b=Buffer.from(src.slice(0,48),'base64')
    assert.equal(b.subarray(8,16).toString(),'WEBPVP8 ')
    return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]
  })
  for(const r of rows){
    const {n,ops}=tiles(film,r.i)
    const [W,H]=dims[n]
    assert.equal(W,film.width)
    for(const [u,v,w,h,x,y,l,d]of ops){
      assert.ok(u>=0&&u+w<=W&&v>=0&&v+h<=H)
      assert.ok(x>=0&&x+l<=W&&y>=0&&y+d<=film.height)
    }
    const [x,y,w,h]=crops[r.i]
    assert.ok(x>=0&&y>=0&&x+w<=W+.00001&&y+h<=film.height+.00001)
  }
  assert.throws(()=>tiles(film,-1))
  assert.throws(()=>tiles(film,rows.length))
})
