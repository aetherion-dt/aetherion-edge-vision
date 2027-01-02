import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay,coverage} from '../analysis.mjs'
import {project,direction,obstruction,CLEAR,BLOCK} from '../sight.mjs'
import {clockReport,stationView,transitCrop,tile} from '../transit.mjs'
import {groundAt} from '../terrain.mjs'
import {estimate} from '../joints.mjs'
import {cameraStudy} from '../interop.mjs'

const scene=JSON.parse(readFileSync(new URL('../data/depot.json',import.meta.url)))
const station=stationView(scene,true)
const road=replay(scene),platform=replay(station)
const {depot,terrain,tracks:[bus,person]}=scene

test('four views share the same 141 ticks and never sample across tiles',()=>{
  assert.equal(scene.duration,14)
  assert.equal(Buffer.from(scene.video,'base64').toString('ascii',4,8),'ftyp')
  assert.equal(scene.cameras[0].path.length,141)
  for(const track of [bus,person])assert.equal(track.samples.length,141)
  assert.equal(depot.marks[0].filter(r=>r.B01).length,141)
  assert.equal(depot.marks[1].filter(r=>r.B01).length,119)
  for(let k=0;k<=140;k++){
    for(let i=0;i<4;i++)for(const zoom of [true,false]){
      const [left,top,w,h]=transitCrop(scene,i,k,zoom)
      assert.ok(left>=0&&top>=0&&w+left<=960&&h+top<=540)
      assert.ok(Math.abs(w/h-16/9)<1e-5)
      const [x,y]=tile(i)
      assert.ok(x+left+w<=1920&&y+top+h<=1080)
      if(i===0){
        const [a,b,c,d]=depot.marks[0][k].B01
        assert.ok(a>=left&&b>=top&&c<=left+w&&d<=top+h)
      }
    }
  }
})

test('independent roof centres use separate alignment and check intervals',()=>{
  const r=clockReport(depot)
  assert.equal(r.seconds,11.3)
  assert.equal(r.fit,36)
  assert.equal(r.later,36)
  assert.ok(r.errors.slice(0,69).every(v=>v===null))
  assert.ok(r.errors.slice(69).every(Number.isFinite))
  assert.ok(Math.abs(r.median-.4176)<.001)
  assert.ok(Math.abs(r.p90-.5663)<.001)
})

test('the bus follows the graded surface and the drone roof stays in its observed support',()=>{
  assert.equal(terrain.w*terrain.h,terrain.cm.length)
  assert.equal(Buffer.from(terrain.rgb,'base64').length,(2*terrain.w-1)*(2*terrain.h-1)*3)
  assert.equal(scene.cloud.length,3*22377)
  for(let k=0;k<=140;k++){
    const t=k*.1,w=road.at(t,{}),p=w.byId.get('B01'),uv=[]
    assert.ok(Math.abs(p.floor-groundAt(scene,p.x,p.z))<.045)
    assert.ok(project(w.cameras[0],p.x,p.z,p.floor+bus.dimensions[2],uv))
    const [a,b,c,d]=depot.marks[0][k].B01
    assert.ok(a<=960*uv[0]&&960*uv[0]<=c&&b<=540*uv[1]&&540*uv[1]<=d)
  }
})

test('both fixed cameras round trip image corners through the measured lens models',()=>{
  for(const m of [road,platform]){
    const c=m.at(9.9,{}).cameras[1]
    for(let i=0;i<=32;i++)for(let j=0;j<=18;j++){
      const x=i/16-1,y=j/9-1,uv=[]
      const [a,b,d]=direction(c,x,y)
      assert.ok(project(c,c.x+5*a,c.z+5*b,c.h+5*d,uv))
      assert.ok(Math.hypot(960*(2*uv[0]-1-x),540*(2*uv[1]-1-y))<.0001)
    }
  }
})

test('the canopy hides the torso, not the entire person annotation',()=>{
  const w=road.at(9.9,{}),p=w.byId.get('P01')
  assert.deepEqual(p.seen,[BLOCK,BLOCK])
  for(const c of w.cameras)assert.equal(obstruction(c,p.x,p.z,p.h,p.id)?.kind,'awning')
  assert.deepEqual(platform.at(9.9,{}).byId.get('P01').seen,[BLOCK,CLEAR])
  assert.deepEqual(road.trace('P01',{}).tally,[0,8.25,8.25])
  assert.deepEqual(platform.trace('P01',{}).tally,[0,14,14])
  assert.ok(depot.marks[1][99].P01)
  assert.ok(!depot.marks[0][99].P01)
  assert.equal(depot.marks[2].filter(r=>r.P01).length,141)
  const poses=person.poses.map((_,k)=>estimate(person,k/10))
  assert.equal(poses.filter(p=>p.count===12).length,90)
  assert.ok(poses.every(e=>e.coords))
})

test('Open City and the viewer retain time, occlusion and map coverage for both ground views',()=>{
  const map={origin:scene.origin,attribution:'MEVA'}
  for(const m of [road,platform]){
    const city=cameraStudy(map,m.scene)
    for(const t of [0,3.6,8.32,9.9,13.8,14]){
      const p=city.frame(t),w=m.at(t,{}),grid=coverage(m.grid,w.cameras)
      assert.equal(p.localTime,t)
      assert.equal(p.grid.samples,6444)
      assert.equal(p.grid.union,grid.both)
      assert.equal(p.surface.mask.length,p.surface.w*p.surface.h)
      assert.deepEqual(p.tracks.map(a=>a.position),w.all.map(a=>[a.x,a.z,a.floor]))
      if(t===9.9)assert.equal(p.grid.union,m===road?4730:4774)
    }
  }
  assert.equal(scene.cameras[1],road.scene.cameras[1])
  assert.notEqual(scene.cameras[1].x,station.cameras[1].x)
})
