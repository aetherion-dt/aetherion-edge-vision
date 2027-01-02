import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay} from '../analysis.mjs'
import {surface,decodeDepth,closestPair,originOf,sampleIndex,projectSamples,columns,rows,raster} from '../depth-map.mjs'
import {project} from '../sight.mjs'

const study=JSON.parse(readFileSync(new URL('../data/market.json',import.meta.url)))
const calibration=study.cameras[0].intrinsics
const model=replay(study)

test('Lausanne has no invented RGB frame in the gap',()=>{
  const {clipTimes,clockOffset,marks,clip}=study
  assert.equal(clipTimes.length,60)
  assert.equal(study.tracks.length,33)
  assert.equal(study.rangeFrames.length,33)
  assert.equal(study.cloud.length/3,3206)
  assert.equal(study.returns.length,60)
  assert.equal(new Set(clipTimes.filter(Number.isFinite)).size,55)
  for(const [k,stamp] of clipTimes.entries()){
    assert.ok(Math.abs(clockOffset[k])<=.0253)
    if(stamp==null){
      assert.equal(k,7)
      assert.equal(clip.A[k],null)
      assert.deepEqual(marks[k],{})
    }else{
      assert.ok(Math.abs(stamp-k*.1)<=.1181)
      assert.ok(clip.A[k].startsWith('data:image/webp;base64,'))
    }
  }
})
test('Camera mount and heading are applied once when the robot turns',()=>{
  let i=0
  for(const expected of [[1,0],[1,1],[0,1]]){
    const time=study.moments[i++],{byId,cameras}=model.at(time,{})
    const p=byId.get('P03'),uv=[]
    assert.deepEqual(p.seen,expected)
    assert.deepEqual(byId.get('R01').seen[0],3)
    assert.equal(project(cameras[0],p.x,p.z,p.h,uv),!!expected[0])
    const mark=study.marks[Math.round(time*10)][p.id]
    if(mark)assert.ok(Math.abs((mark[0]+mark[2])/2-uv[0]*640)<2)
    else assert.ok(uv[0]<0)
  }
})
test('Nearer pedestrians can interrupt a sightline in the square',()=>{
  const withoutBodies=replay({...study,humanScreen:false})
  let hidden=0
  for(const t of [2.9,3,3.5,4.5]){
    const a=model.at(t,{}),b=withoutBodies.at(t,{})
    for(const p of a.all){
      if(p.seen[0]===2&&b.byId.get(p.id).seen[0]===1)hidden++
    }
  }
  assert.ok(hidden>0)
})
test('Each depth pair is synchronized and every unrotated 3D cell projects back to its image block',()=>{
  let last=-Infinity,checked=0
  for(const frame of study.rangeFrames){
    assert.ok(frame.t>last&&Math.abs(frame.off)<=2.5)
    last=frame.t
    assert.ok((frame.rgb||study.clip.A[frame.i]).startsWith('data:image/webp;base64,'))
    if(frame.i!=null)assert.ok(Math.abs(study.clipTimes[frame.i]-frame.t)<.0001)
    const d=decodeDepth(frame.map)
    assert.equal(d.length,columns*rows)
    const uvz=projectSamples(d,calibration,0,0,1)
    for(let i=0;i<d.length;i+=19){
      if(!d[i]){assert.equal(surface(d,calibration,i),null);continue}
      assert.ok(d[i]>=5&&d[i]<=240)
      const p=surface(d,calibration,i)
      assert.ok(Math.abs(p[2]-d[i]*.05)<1e-6)
      const [u,v]=originOf(i)
      assert.ok(Math.abs(uvz[3*i]-u)<1e-6&&Math.abs(uvz[3*i+1]-v)<1e-6)
      assert.equal(sampleIndex(u,v),i)
      checked++
    }
  }
  assert.ok(checked>10000)
})
test('A click in the rotated cloud chooses the nearer sample, not its draw order',()=>{
  const d=Uint8Array.of(20,93)
  const rgba=new Uint8ClampedArray(400),pick=new Int32Array(100),z=new Float32Array(100)
  for(const [a,b]of [[1,4],[5,3]]){
    raster([.5,.5,a,.5,.5,b],d,10,10,new Uint32Array(rgba.buffer),rgba,pick,z)
    assert.equal(pick[55],a<b?0:1)
    assert.equal(pick[0],-1)
  }
  assert.throws(()=>decodeDepth('AA=='))
  assert.equal(closestPair(study.rangeFrames,0),0)
  assert.equal(closestPair(study.rangeFrames,6),32)
})
test('No joint estimate is attached to a missing crop or an unavailable frame',()=>{
  let total=0,verified=0
  for(const track of study.tracks){
    if(!track.poses)continue
    for(const [k,pose]of track.poses.entries()){
      if(!pose)continue
      total++
      assert.ok(pose.n>=2&&study.marks[k][track.id]&&study.clip.A[k])
      assert.ok(pose.uv.slice(0,12).filter(Boolean).length>=7)
      if(pose.checked){
        assert.ok(study.rangeFrames.some(r=>r.i===k&&r.centres[track.id]))
        verified++
      }
    }
  }
  assert.equal(total,143)
  assert.equal(verified,71)
})
