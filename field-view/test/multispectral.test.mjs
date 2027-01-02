import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sequence,agreement,calibration,pairRows,projectPixel,frameCorners,totals} from '../lens-fusion.mjs'

const data=JSON.parse(readFileSync(new URL('../data/lenses.json',import.meta.url)))
const model=sequence(data)
const person=f=>model.read(f).tracks.find(q=>q.id==='P02')
test('each sample uses the same source frame number and identifies the stored pictures',()=>{
  assert.equal(data.source,19110255)
  assert.deepEqual(data.archiveCounts,{W:{Car:32289,Human:6588},T:{Car:12530,Human:4944},Z:{Car:6258,Human:1941}})
  assert.equal(data.height,60)
  assert.equal(model.rows.length,447)
  assert.deepEqual(model.rows.map(r=>r.frame),Array.from({length:447},(_,i)=>2*i))
  assert.throws(()=>model.read(1),RangeError)
  assert.throws(()=>model.read(894),RangeError)
  for(const [k,frames]of Object.entries(data.frames)){
    assert.equal(Object.keys(frames).length,k==='T'?74:6)
    for(const f of data.still)assert.ok(Object.hasOwn(frames,f))
    for(const [id,picture]of Object.entries(frames)){
      const header=Buffer.from(picture,'base64')
      assert.equal(header.toString('ascii',0,4),'RIFF')
      assert.equal(header.toString('ascii',8,12),'WEBP')
      assert.equal(header.readUInt32LE(4),header.length-8)
      assert.equal(model.read(Number(id)).frame,Number(id))
    }
  }
})
test('class and distance gating are one-to-one and prefer cardinality over a greedy nearest match',()=>{
  const item=(x,kind=1)=>({x,y:0,kind})
  const matches=pairRows([item(5),item(2)],[item(4),item(8)],3)
  assert.deepEqual(matches,[[1,0,2],[0,1,3]])
  assert.deepEqual(pairRows([item(2),item(3)],[item(3)],8),[[1,0,0]])
  assert.deepEqual(pairRows([item(2)],[item(2,0)],12),[])
  assert.deepEqual(pairRows([item(0)],[item(12.1)],12),[])
  assert.throws(()=>pairRows([],[],0))
})
test('the two narrow views agree with 28 wide vehicle marks at frame zero',()=>{
  const start=model.read(0)
  assert.deepEqual(totals(start,0),{w:36,z:14,t:14,raw:64,duplicates:28,loose:0})
  assert.deepEqual(totals(start,1),{w:8,z:5,t:4,raw:17,duplicates:9,loose:0})
  const zoom=start.tracks.filter(a=>a.Z&&!a.kind)
  const thermal=start.tracks.filter(a=>a.T&&!a.kind)
  assert.ok(zoom.some(a=>thermal.includes(a)))
  assert.ok(zoom.some(a=>!a.T))
  assert.equal(new Set(start.tracks.map(t=>t.id)).size,start.tracks.length)
})
test('two different fields of view stop providing a match at different sample numbers',()=>{
  for(let f=278;f<=414;f+=2){
    const p=person(f)
    assert.ok(p?.W)
    assert.equal(!!p.T,f<360,'thermal at '+f)
    assert.equal(!!p.Z,f<410,'zoom at '+f)
    assert.ok(data.frames.T[f])
  }
  assert.equal(person(670),undefined)
  assert.equal(person(888),undefined)
})
test('calibration uses frame zero alone and preserves the expected field order',()=>{
  const single={...data,placements:[data.placements[0]]}
  for(const method of ['rigid','plane']){
    assert.deepEqual(calibration(single,method),model.transforms[method])
    const hs=model.transforms[method]
    for(const sensor of ['Z','T']){
      const [w,h]=data.dimensions[sensor]
      const p=projectPixel(hs[sensor],{x:w*.5,y:h*.5})
      assert.ok(Math.hypot(p.x-960,p.y-540)<70)
      const corners=frameCorners(data,hs,sensor)
      assert.ok(corners.every(p=>p.x>0&&p.x<1920&&p.y>0&&p.y<1080))
    }
  }
  assert.throws(()=>calibration(single,'bad'))
})
test('a less constrained fit drifts near the edge and helps some vehicle matches',()=>{
  const p=model.read(352,'plane').tracks.find(q=>q.id==='P02')
  assert.equal(p.Z,undefined)
  assert.equal(p.T,undefined)
  assert.ok(person(352).Z.distance<2&&person(352).T.distance<7)
  assert.deepEqual(agreement(model,'rigid'),[{total:12488,hits:12484},{total:4402,hits:4397}])
  assert.deepEqual(agreement(model,'plane'),[{total:12488,hits:12488},{total:4402,hits:4271}])
})
test('failure to match is retained separately from wide counts',()=>{
  for(const method of ['plane','rigid'])for(const frame of [0,288,352,414,888]){
    const row=model.read(frame,method,2)
    for(const c of [0,1]){
      const m=totals(row,c)
      assert.equal(m.raw,m.w+m.duplicates+m.loose)
      assert.equal(m.raw-m.duplicates,m.w+m.loose)
      assert.ok(m.loose>=0)
    }
  }
})
