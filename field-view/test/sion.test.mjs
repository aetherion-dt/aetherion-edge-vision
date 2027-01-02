import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pixelRay,framePixel,visibility,words,checkProjection,ridgeLine,nextPreset,angleSpan} from '../sion.mjs'

const scene=JSON.parse(readFileSync(new URL('../data/sion.json',import.meta.url)))
const {fit,terrain,frames,origin,verification}=scene
const sky=words(scene.sky)

test('Sion terrain, roof points and sector edges share the same origin',()=>{
  const xyz=words(terrain.xyz,true),tri=words(terrain.tri)
  assert.equal(tri.length,36386*3)
  assert.ok(tri.every(v=>3*v+2<xyz.length))
  assert.equal(terrain.count,228)
  assert.equal(terrain.points.length,141)
  assert.equal(words(terrain.sections,true).length,251*terrain.points.length)
  assert.equal(words(terrain.floor,true).length,251*251)
  assert.equal(words(scene.relief.heights).length,scene.relief.arc*scene.relief.r.length)
  assert.equal(sky.length,72000)
  assert.equal(origin[2],36.75)
  assert.ok(scene.credit.includes('TINITALY'))
  assert.match(terrain.ground,/^data:image\/webp;base64,/)
})
test('all recorded orientations round-trip distorted corner and centre pixels',()=>{
  assert.equal(frames.length,35)
  for(const [i,f] of frames.entries()){
    assert.equal(f.id,i)
    assert.match(f.src,/^data:image\/webp;base64,/)
    assert.match(f.stamp,/^15[0-5]\d[0-5]\d$/)
    for(const x of [0,456,960,1919])for(const y of [0,540,1079]){
      const {x:e,z,h}=pixelRay(fit,f,x,y)
      const [u,v]=framePixel(fit,f,e,z,h)
      assert.ok(Math.hypot(u-x,v-y)<.001)
    }
    assert.ok(angleSpan(scene,f)>24)
    assert.equal(visibility(scene,f).count.inside+visibility(scene,f).count.out,141)
    assert.ok(ridgeLine(scene,sky,f).every(p=>p[3]>0))
  }
})
test('a taller mount clears a blocker at 210 m but loses one point to framing',()=>{
  const now=visibility(scene,frames[7]),lower=visibility(scene,frames[7],3),higher=visibility(scene,frames[7],6)
  assert.deepEqual(now.count,{visible:3,cover:19,rim:6,out:113,inside:28})
  assert.deepEqual(higher.count,{visible:15,cover:6,rim:6,out:114,inside:27})
  assert.equal(now.samples[134].key,'cover')
  assert.equal(lower.samples[134].key,'cover')
  assert.equal(higher.samples[134].key,'visible')
  const [x,z,h,need,t,hit]=terrain.points[134]
  assert.equal(Math.round(t*Math.hypot(x,z)),210)
  assert.ok(Math.abs((origin[2]+need)*(1-t)+h*t-hit)<.02)
  assert.deepEqual(visibility(scene,frames[7]),now)
})
test('optical views compare the same bearing when the source contains a pair',()=>{
  const tele=nextPreset(scene,frames[6],0,2)
  assert.equal(tele.id,23)
  assert.equal(nextPreset(scene,tele,1).id,24)
  assert.equal(nextPreset(scene,frames[24],-1).id,23)
  assert.equal(visibility(scene,frames[6]).count.visible,8)
  assert.equal(visibility(scene,tele).count.visible,4)
  assert.ok(angleSpan(scene,tele)<angleSpan(scene,frames[6])*.58)
  for(const f of frames)for(const d of [-1,1]){
    const n=nextPreset(scene,f,d)
    assert.notEqual(n.id,f.id)
    assert.equal(n.zoom,f.zoom)
    assert.equal(n.tilt>0,f.tilt>0)
  }
})
test('separate telephotos check the elevation of selected skyline edges',()=>{
  assert.ok(Object.keys(verification).every(i=>frames[i].zoom===2))
  const {images,n,median,p90,max}=checkProjection(scene,sky)
  assert.equal(images,8);assert.equal(n,379)
  assert.equal(median.toFixed(2),'0.10')
  assert.equal(p90.toFixed(2),'0.24')
  assert.ok(max>1&&max<1.2)
})
