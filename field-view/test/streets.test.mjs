import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay} from '../analysis.mjs'
import {cameraStudy} from '../interop.mjs'
import {rad,project} from '../sight.mjs'

const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json', import.meta.url)))
const chicago = read('chicago')

// The car can straddle adjacent centreline segments on a bend.
function segmentDistance(x,z,[a,b],[c,d]){
  const dx=c-a,dz=d-b
  const along=((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)
  const f=Math.max(0,Math.min(1,along))
  return Math.hypot(x-a-f*dx,z-b-f*dz)
}

test('All four corners of a Chicago car stay inside its assigned ramp',()=>{
  const decks=new Map(chicago.decks.map(d=>[d.id,d]))
  let count=0
  for(const {samples,paths} of chicago.tracks){
    for(const [t,x,z,yaw] of samples){
      const sections=paths.filter(p=>p.from<=t&&p.to>=t)
      assert.equal(sections.length,1)
      const parts=sections[0].decks.map(id=>decks.get(id))
      const allowance=Math.min(...parts.map(p=>p.w))/2
      const path=parts.flatMap((p,i)=>p.points.slice(i?1:0))
      const ca=Math.cos(yaw*rad),sa=Math.sin(yaw*rad)
      for(const side of [-.93,.93])for(const end of [-2.26,2.26]){
        const u=x+side*ca-end*sa,v=z+side*sa+end*ca
        const distance=Math.min(...path.slice(1).map((p,i)=>segmentDistance(u,v,path[i],p)))
        assert.ok(allowance-distance>1.5,'Insufficient clearance at '+t)
        count++
      }
    }
  }
  assert.equal(count,1728)
})

test('Reprojected car locations agree with the image points used for the fit',()=>{
  // An internal alignment check. These pixels are not a held-out test set.
  const model=replay(chicago)
  const [width,height]=chicago.checks.image
  for(const track of chicago.tracks){
    const residuals=track.samples.map(([t,x,z,,h])=>{
      const [a,b]=chicago.marks[Math.round(t/.1001)][track.id]
      const uv=[]
      assert.ok(project(model.at(t,{}).cameras[0],x,z,h+1.07,uv))
      return Math.hypot(uv[0]*width-a,uv[1]*height-b)
    }).sort((a,b)=>a-b)
    assert.ok(residuals[Math.round(.9*(residuals.length-1))]<5.2)
    assert.ok(residuals.at(-1)<9)
  }
})

test('A city replay distinguishes a gap from an uncertain match after the ramp',()=>{
  const driver=cameraStudy({origin:chicago.origin},chicago)
  const selected=t=>driver.frame(t).tracks.find(o=>o.id==='C01')
  assert.ok(!selected(6.5).tentative)
  assert.equal(selected(9.009),undefined)
  assert.ok(selected(10.8108).tentative)
  assert.equal(driver.nearest('C01',9.009),8.4084)
  assert.equal(driver.nearest('C01',9.4094),9.7097)
})

test('A Tokyo video mark maps to a real track, never to the simulated robot',()=>{
  const tokyo=read('tokyo')
  const driver=cameraStudy({origin:tokyo.origin},tokyo)
  const visible=driver.frame(1.4).tracks.map(p=>p.id)
  assert.equal(driver.subjects.filter(p=>p.kind==='person'&&p.origin==='video').length,116)
  assert.deepEqual(driver.subjects.filter(p=>p.origin==='simulation').map(p=>p.id),['R01'])
  for(const id of ['P01','P04','B01','R01'])assert.ok(visible.includes(id))
  for(const frame of tokyo.marks)assert.ok(!('R01' in frame))
  assert.throws(()=>cameraStudy({origin:chicago.origin},tokyo),RangeError)
})

test('The roundabout observations retain a shared clock across the two viewers',()=>{
  const site=read('frick')
  assert.equal(site.sourceSamples,5691)
  assert.equal(site.tracks.reduce((n,t)=>n+t.samples.length,0),1897)
  const driver=cameraStudy({origin:site.origin},site)
  const model=replay(site)
  for(const time of [0,.5,6.3,12.3,17,20]){
    const before=model.at(time,{}).byId.get('B28')
    const bus=driver.frame(time,30,true,0,1.5).tracks.find(p=>p.id==='B28')
    assert.equal(bus.kind,'bus')
    assert.ok(Math.abs(before.x-bus.position[0])<.001)
    assert.ok(Math.abs(before.z-bus.position[1])<.001)
  }
})
