import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plaza,assessment,timeAt,tickAt,toCrop,floorRay,fieldGrid,fieldMask} from '../plaza.mjs'
import {project,CLEAR,turn} from '../sight.mjs'

const d=JSON.parse(readFileSync(new URL('../data/plaza.json',import.meta.url)))
const model=plaza(d)
const {rows}=model
const near=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b)
const quantile=(values,p)=>{
  const a=values.slice().sort((x,y)=>x-y),i=(a.length-1)*p
  return a[Math.floor(i)]+(a[Math.ceil(i)]-a[Math.floor(i)])*(i%1)
}
test('one frame, one calibrated pose and one time for each tick',()=>{
  assert.equal(rows.length,141)
  assert.equal(d.pictures.length,rows.length)
  assert.equal(d.fromFrame,1380)
  assert.equal(d.fromFrame+(rows.length-1)*d.stride,1800)
  for(const r of rows){
    const f=Buffer.from(d.pictures[r.i],'base64')
    assert.equal(f.subarray(0,4).toString(),'RIFF')
    assert.equal(f.subarray(8,12).toString(),'WEBP')
    assert.equal(f.readUInt32LE(4)+8,f.length)
    assert.equal(tickAt(d,r.time),r.i)
  }
  near(rows.at(-1).time,14.014)
  near(rows.at(-1).travel,95.721,.001)
  assert.equal(Buffer.from(d.lidar.raw,'base64').length,9*d.lidar.points)
  assert.ok(d.lidar.points>120000)
})
test('roll and radial distortion reproduce the reference camera on the original 4K grid',()=>{
  assert.ok(d.check.reprojection.length>80)
  for(const [i,x,z,h,u,v] of d.check.reprojection){
    const pos=[]
    project(rows[i].a,x,z,h,pos)
    near(pos[0]*3840,u,.002)
    near(pos[1]*2160,v,.002)
  }
  for(const r of rows){
    const {x,z}=r.what.robot
    const uv=toCrop(d,r.a,x,z,model.height(x,z))
    const point=floorRay(d,r.a,r.scene,uv,false)
    near(point.x,x);near(point.z,z)
    const p=r.what.lift
    if(!p)continue
    const [a,b]=toCrop(d,r.a,p.x,p.z,p.h)
    near(a*d.crop[2]+d.crop[0],p.u,.01)
    near(b*d.crop[3]+d.crop[1],p.v,.01)
  }
})
test('the fixed reference separates image motion from ground displacement',()=>{
  const s=rows.at(-1).what.ref
  near(s.px,328.5,.01)
  near(s.m,.107,.001)
  assert.equal(d.check.bin.length,60)
  near(quantile(d.check.bin,.5),2.467,.002)
  near(quantile(d.check.bin,.9),3.557,.002)
  assert.deepEqual(d.check.match,[2708,.0541,.1273])
})
test('the roof tracker stops before the palm and never bridges the unknown interval',()=>{
  const {gate,residual,stop}=d.check
  assert.ok(gate[0]>.25&&gate[2]<.75)
  assert.equal(residual.length,17)
  near(quantile(residual,.5),.134,.001)
  near(quantile(residual,.9),.203,.001)
  for(const {i,what}of rows){
    const p=what.lift
    if(i<stop)assert.equal(p.id,'F01')
    else if(i<110)assert.equal(p,null)
    else assert.equal(p.id,'F02')
    if(p)assert.ok(p.leaf<=.25||p.gray>=.75)
  }
  near(rows[55].what.lift.m,5.492,.001)
  near(rows[110].what.lift.m,0)
  near(rows.at(-1).what.lift.m,3.498,.002)
})
test('the pedestrian is limited to the unobscured video interval',()=>{
  const walking=rows.filter(r=>r.what.walk)
  assert.equal(walking.length,60)
  assert.equal(walking[0].i,20)
  assert.equal(walking.at(-1).i,79)
  assert.equal(d.check.yolo.length,58)
  for(const {what:{walk:p}}of walking){
    assert.ok(p.confidence>=.18)
    assert.ok(p.l>0&&p.w>0)
    assert.ok(p.u>=d.crop[0]&&p.v<=d.crop[1]+d.crop[3])
  }
})
test('only observed past cues can steer B, with speed limits and a three-tick delay',()=>{
  const s=assessment(model)
  near(s.lost,2.3023)
  near(s.fixed,s.lost)
  near(s.follow,0)
  assert.equal(s.first,44)
  for(const [i,r]of rows.entries()){
    assert.ok(r.uv)
    if(i<3)near(r.b.yaw,r.fix.yaw)
    if(i){
      assert.ok(Math.abs(turn(rows[i-1].b.yaw,r.b.yaw))<=30*timeAt(d,1)+1e-6)
      assert.ok(Math.abs(rows[i-1].b.tilt-r.b.tilt)<=20*timeAt(d,1)+1e-6)
    }
    if(i>=44&&i<=66){
      assert.equal(r.whereA.reason,'tree')
      assert.equal(r.whereFixed.reason,'outside')
      assert.equal(r.whereB.code,CLEAR)
    }else assert.equal(r.whereA.code,CLEAR)
  }
})
test('a second camera never hides a visible sample at robot height',()=>{
  const grid=fieldGrid(model)
  const a=fieldMask(grid,rows[55],'off'),ab=fieldMask(grid,rows[55],'pan')
  assert.ok(grid.samples.length>6900)
  for(let i=0;i<a.length;i++)if(a[i]===1)assert.ok(ab[i]===1||ab[i]===3)
  assert.ok(ab.includes(2)&&ab.includes(4))
})
