import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {patchStream} from '../stream-track.mjs'
import {streetSensor,seeds,delayedHeads,compareAfterTracking,lanePoint} from '../street-sensor.mjs'
import {coverage} from '../stream-frames.mjs'
import {projection,CLEAR} from '../sight.mjs'

const d=JSON.parse(readFileSync(new URL('../data/tallinn.json',import.meta.url)))
const region={id:'x',w:14,h:14,u:30,v:22}
function patch(x) {
  const a=new Uint8ClampedArray(76*48*4).fill(76)
  if(x!=null)for(let v=-7;v<=7;v++)for(let u=-7;u<=7;u++){
    const z=((22+v)*76+x+u)*4
    a[z]=176+5*u
    a[z+1]=v<0?211:21
    a[z+2]=u<0?235:42
  }
  return a
}
test('The film contains fixed-width strips and every first-frame patch fits',()=>{
  const {start,end,w,h,strips,per}=d.stream
  assert.equal(end-start+1,186)
  assert.equal(per*strips.length,end-start+1)
  assert.ok(strips.every(b=>Buffer.from(b.slice(0,16),'base64').subarray(8).toString()==='WEBP'))
  assert.deepEqual([w,h],[1280,192])
  assert.doesNotThrow(()=>patchStream(w,h,seeds))
})
test('Appearance tracking is ordered and does not return stale positions during loss',()=>{
  const get=patchStream(76,48,[region])
  assert.equal(get(patch(30),0).x.u,30)
  assert.equal(get(patch(31),1).x.u,31)
  assert.throws(()=>get(patch(34),1),RangeError)
  assert.throws(()=>get([],2),RangeError)
  for(let k=2;k<5;k++){
    const hit=get(patch(null),k).x
    assert.equal(hit.state,'missing')
    assert.ok(!('u'in hit))
  }
  for(let i=5;i<7;i++)assert.equal(get(patch(34),i).x.state,'pending')
  const hit=get(patch(34),7).x
  assert.ok(hit.reacquired)
  assert.equal(hit.u,34)
})
test('Bad patch requests and untextured seeds fail closed',()=>{
  assert.throws(()=>patchStream(76,48,[region,region]),RangeError)
  assert.throws(()=>patchStream(76,48,[{...region,v:3}]),RangeError)
  const read=patchStream(76,48,[region])
  assert.equal(read(patch(null),0).x.state,'ended')
  assert.equal(read(patch(30),1).x.state,'ended')
})
test('A seed cannot be recovered after a long absence',()=>{
  const read=patchStream(76,48,[region])
  read(patch(30),0)
  for(let k=1;k<=37;k++)read(patch(null),k)
  assert.equal(read(patch(30),38).x.state,'ended')
})
test('Only camera calibration, map and arriving image data are needed',()=>{
  const {buildings,cameras,terrain}=d
  const sensor=streetSensor({cameras,buildings,terrain})
  const pixels=new Uint8ClampedArray(1280*192*4)
  for(let i=0;i<pixels.length;i+=4)pixels[i+1]=(i*7+Math.floor(i/5120))%255
  const seed=sensor.consume(pixels,680)
  assert.deepEqual(seed.all.map(p=>p.id),['R01','P01','C01'])
  pixels.fill(0)
  const empty=sensor.consume(pixels,681)
  assert.equal(empty.all.length,0)
  assert.equal(empty.last.P01.age,.04)
  assert.deepEqual(sensor.consume(pixels,710).last,{})
})
test('The crossing and vehicle lane give separate depth constraints for one ray',()=>{
  const camera=projection(d.cameras[0])
  const p=lanePoint(camera,d,seeds[0],seeds[0])
  const c=lanePoint(camera,d,seeds[2],seeds[0])
  assert.equal(p.x,0)
  assert.equal(c.x,8.5)
  assert.ok(Math.abs(p.z-14.58)<.03&&c.z>p.z)
  assert.equal(lanePoint({...camera,range:3},d,seeds[0],seeds[0]),null)
})
test('B obeys lag and speed limits, and missing observations never add coverage',()=>{
  const run=delayedHeads(d)
  const target=lanePoint(projection(d.cameras[0]),d,seeds[1],seeds[1])
  const frames=[]
  for(let i=0;i<14;i++){
    const f={all:i<3?[{...target,z:target.z+2*i}]:[]}
    frames.push({heads:run(f)})
  }
  const poses=frames.map(f=>f.heads.P01.follow)
  assert.equal(poses[0].mask,CLEAR)
  assert.deepEqual(poses[0].setup,poses[5].setup)
  assert.notEqual(poses[6].setup.yaw,poses[0].setup.yaw)
  for(let i=1;i<poses.length;i++) {
    const a=poses[i-1].setup,b=poses[i].setup
    assert.ok(Math.hypot(b.yaw-a.yaw,b.tilt-a.tilt)<=1.800001)
  }
  assert.equal(poses[5].mask,null)
  assert.deepEqual(poses[7].setup,poses.at(-1).setup)
  assert.equal(coverage(frames,'P01',13).seen,3)
  assert.throws(()=>delayedHeads(d,{lag:0}),RangeError)
})
test('Validation excludes seed frames and missing references, preserves misses',()=>{
  const archive={marks:[{P01:[0,0,21,40]},{P01:[15,3,30,55]},{P01:[0,0,42,41]}],crossing:{frame:[0,2,4]}}
  const hits=[0,1,2,3,4].map(k=>({k,observations:{P01:k===4?{state:'missing'}:{state:'observed',u:32}}}))
  assert.deepEqual(compareAfterTracking(hits,archive).P01,{tested:2,n:1,median:2,p90:2})
})
