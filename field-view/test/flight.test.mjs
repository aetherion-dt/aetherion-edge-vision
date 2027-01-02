import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {projection,project} from '../sight.mjs'
import {flightReview,crossView,pairDetections} from '../triangulate.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const data=read('flight'),rgb=read('flight-rgb')
const review=flightReview(data)
function rounded(x){return Math.round(x*1000)}

test('RGB crops contain their measured detections at all 151 timestamps',()=>{
  const [first,last]=data.sync
  assert.equal(data.id,'R01_D2')
  assert.deepEqual([data.fps,data.vicon,data.calibrationEnd],[25,100,625])
  assert.equal(data.markers.length,1866)
  assert.equal(data.detections.length,data.axes.length)
  assert.equal(rgb.frames,last-first+1)
  assert.equal(Buffer.from(rgb.mp4,'base64').toString('ascii',4,8),'ftyp')
  assert.deepEqual(rgb.stills.map(x=>x[0]),[1195,1219,1255,1299,1315,1345])
  for(let k=first;k<=last;k++){
    for(const [cam,boxes] of data.detections[k].entries()){
      const [u,v,w,h]=rgb.crops[cam]
      for(const [x,y,bw,bh]of boxes)assert.ok(x>=u&&y>=v&&x+bw<=u+w&&y+bh<=v+h)
    }
  }
})

test('distorted pixel rays round-trip on each calibrated camera',()=>{
  const cameras=data.cameras.map(projection)
  let count=0
  for(const {groups}of review.paired)for(const group of groups)for(const ray of group){
    const q=[],cam=cameras[ray.camera]
    assert.ok(project(cam,...ray.dir.map((x,i)=>x*5+ray.origin[i]),q))
    assert.ok(Math.hypot(q[0]*1924-ray.box[4],q[1]*1082-ray.box[5])<1e-5)
    count++
  }
  assert.equal(count,14842)
})

test('no depth from a single ray, parallel rays or an intersection behind a lens',()=>{
  const f={origin:[0,0,0],dir:[1,0,0]}
  assert.equal(crossView([]),null)
  assert.equal(crossView([f]),null)
  assert.equal(crossView([f,{origin:[1,1,0],dir:[1,0,0]}]),null)
  assert.equal(crossView([f,{origin:[-1,1,0],dir:[0,-1,0]}]),null)
  assert.deepEqual(crossView([f,{origin:[1,1,0],dir:[0,-1,0]}]).point,[1,0,0])
  assert.equal(review.compare(2).summary[0].n,0)
})

test('association never reuses a detection and is invariant to a later recording',()=>{
  for(const {pair}of review.paired){
    const seen=new Set()
    for(const track of pair)for(const ray of track.rays){
      assert.ok(!seen.has(ray))
      seen.add(ray)
    }
  }
  const before=pairDetections(data.cameras,data.detections.slice(0,63))
  assert.deepEqual(review.paired.slice(0,63),before)
})

test('51.96 seconds gives one different drone in each of cameras 2 and 3',()=>{
  const two=review.compare(6),all=review.compare(15)
  const k=1299
  assert.equal(k/data.fps,51.96)
  assert.deepEqual(two.times[k].map(s=>s.rays.map(r=>r.camera)),[[1],[2]])
  assert.ok(two.times[k].every(s=>s.raw==null&&s.corrected==null&&s.adjustedError==null))
  assert.ok(all.times[k].every(s=>s.rays.length===3&&s.adjustedError<.1))
  const both=x=>x.times.slice(data.sync[0],data.sync[1]+1).filter(s=>s.every(e=>e.raw)).length
  assert.equal(both(two),101)
  assert.equal(both(all),151)
})

test('later reference markers cannot influence positions or calibration',()=>{
  const altered={...data,markers:data.markers.map((q,i)=>i<data.calibrationEnd?q:q.map(s=>s.map(n=>n+4500)))}
  const a=review.compare(15),b=flightReview(altered).compare(15)
  assert.deepEqual(a.offsets,b.offsets)
  assert.deepEqual(a.times.map(t=>t.map(s=>s.corrected)),b.times.map(t=>t.map(s=>s.corrected)))
  assert.ok(b.summary[1].median>.5)
})

test('report coverage and larger post-calibration error for the adverse camera pair',()=>{
  const [a,b]=review.compare(15).summary
  assert.deepEqual([a.n,b.n,b.total],[2482,2482,2482])
  assert.deepEqual([a.median,b.median,a.p90,b.p90].map(rounded),[163,66,206,90])
  const pair=review.compare(6).summary[1]
  assert.equal(pair.total-pair.n,77)
  const [raw,corrected]=review.compare(3).summary
  assert.equal(raw.n,2440)
  assert.ok(corrected.median>raw.median)
  assert.ok(corrected.p90>raw.p90)
})
