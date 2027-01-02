import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advice} from '../advice.mjs'
import {city,floor} from '../atlas.mjs'
import {readMap,captureFrame} from '../open-city.mjs'
import {replay,coverage} from '../analysis.mjs'
import {CLEAR,BLOCK,contains,body,dist,segmentHeight,trackAt} from '../sight.mjs'
import {validPosition} from '../placement.mjs'
import {cameraStudy} from '../interop.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const sites=read('cities'),floors={...read('floors'),2:read('campus')}
function walk(model){
  const {scene:s,solids}=model
  for(const tr of s.tracks){
    let last
    for(const row of tr.samples){
      const q=trackAt(tr,row[0])
      if(last){
        assert.ok(dist(last,q)<(tr.kind==='car'?.8:.24))
        assert.ok(!solids.some(p=>segmentHeight(last,q.x,q.z,q.h,p)<=1))
      }
      last=q
      assert.ok(validPosition(s,solids,q.x,q.z,q.h),tr.id+' at '+q.t)
    }
  }
}
for(const lv of [1,2,3,4])test('TalTech room boundaries and handoff on level '+lv,()=>{
  const s=floor(floors[lv],lv),r=replay(s)
  assert.deepEqual([s.rooms.length,s.doors.length],[[44,47],[29,34],[18,15],[24,18]][lv-1])
  assert.equal(s.tracks.length,4)
  assert.ok(s.tracks.every(p=>p.origin==='simulation'))
  walk(r)
  const states=s.moments.map(t=>r.at(t,{}).byId.get('P01').seen)
  assert.deepEqual(states,[[BLOCK,CLEAR],[CLEAR,CLEAR],[CLEAR,BLOCK]])
  const all=replay(floor(floors[lv],lv,true))
  assert.deepEqual(all.trace(s.selected,{}).tally,r.trace(s.selected,{}).tally)
  assert.ok(all.grid.stepX*all.grid.stepZ*all.grid.samples.length>r.grid.stepX*r.grid.stepZ*r.grid.samples.length)
  assert.ok(!validPosition(s,r.solids,s.bounds[0]-1,0,1))
})
test('Reject malformed extents, unsafe payloads and invalid path coordinates',()=>{
  for(const patch of [{schema:'other'},{axes:'north,east,down'},{unit:'ft'},
     {origin:[0,91]},{origin:['1',0]},{roads:[],buildings:[]},
     {bounds:[0,2,5,7]},{bounds:[0,0,900,900]},{bounds:[0,0,200,170]},
     {roads:[[2,[[0,0],[2,0]]]]},{roads:[[1000,[[0,0],[4,5]]]]},
     {buildings:[[10,[[0,0],[1,1]],'building',0]]},{buildings:[[1,[[0,0],[1,1],[2,0]],'building',3]]}]){
    assert.throws(()=>readMap(JSON.stringify({...sites.sel,...patch})))
  }
  assert.throws(()=>readMap(' '.repeat(2000001)))
})
for(const key of Object.keys(sites))test('Matched camera frame, object motion and time in '+key,()=>{
  const s=city(sites,key),m=replay(s)
  assert.ok(Math.abs(s.span-210)<1e-7)
  assert.deepEqual([...new Set(s.tracks.map(t=>t.kind))].sort(),['car','person','robot'])
  assert.ok(s.tracks.every(t=>t.origin==='simulation'))
  walk(m)
  const a=s.cameras[0]
  assert.ok(a.path?.length>3)
  for(let i=0;i<=120;i++){
    const w=m.at(i/10,{})
    const c=w.cameras[0]
    assert.ok(validPosition(s,m.solids,c.x,c.z,c.h))
    for(const [j,p]of w.all.entries()){
      const box=body(p)
      assert.ok(box.poly.every(([x,z])=>!m.solids.some(q=>q.base<p.size[2]&&contains(q.poly,x,z))))
      for(const q of w.all.slice(j+1))
        assert.ok(dist(p,q)>(Math.hypot(...p.size.slice(0,2))+Math.hypot(...q.size.slice(0,2)))/2)
    }
  }
  const app=cameraStudy(sites[key])
  for(const [time,pan,dual,tilt]of [[.1,0,false,0],[3,0,true,0],[6.3,38,true,0],[9.2,-48,true,12],[12,173,true,-38]]){
    const settings={0:{},1:{pan,tilt}},w=m.at(time,settings),count=coverage(m.grid,w.cameras)
    const out=captureFrame(m,w,settings,count,dual,true,sites[key].attribution)
    const data=app.frame(time,pan,dual,tilt)
    assert.deepEqual(out.grid,data.grid)
    assert.deepEqual(out.tracks,data.tracks)
    assert.deepEqual(out.surface,data.surface)
    const cells=[...data.surface.mask].filter(s=>s!=='.').map(Number)
    assert.equal(cells.length,count.n)
    assert.equal(cells.filter(c=>c%3===CLEAR||Math.floor(c/3)===CLEAR).length,count.both)
    for(const cam of data.cameras)assert.equal(cam.outline.length,48)
    assert.equal(data.cameras[1].enabled,dual)
  }
  for(const args of [[-1],[12.01],[0,200],[NaN],[1,40,true,61]])assert.throws(()=>app.frame(...args))
})
for(const id of ['corner','frick','chicago','campus','parking','tokyo','sel']){
  test('Angle choices are reproducible and agree with complete replay for '+id,()=>{
    const s=id==='sel'?city(sites,id):read(id)
    const m=replay(s)
    for(const start of [{0:{},1:{}},{0:{zoom:1.25},1:{pan:17,tilt:-5,zoom:1.3}}]){
      const w=m.at(s.start,start),tr=m.trace(s.selected,start),stats=coverage(m.grid,w.cameras)
      const options=advice(m,w,start,stats,tr)
      assert.ok(options.area.cells>=stats.both)
      assert.ok(options.route.time>=tr.tally[2]-1e-6)
      for(const selection of [options.before,options.area,options.route]){
        const conf={...start,1:selection.options}
        const result=m.trace(s.selected,conf)
        assert.equal(selection.cells,coverage(m.grid,m.at(s.start,conf).cameras).both)
        assert.ok(Math.abs(result.tally[2]-selection.time)<1e-7)
        assert.equal(tr.missing,result.missing)
        assert.ok(selection.time<=tr.available+1e-6)
      }
      if(id==='campus'&&!start[0].zoom){
        assert.ok(options.route.time>options.area.time)
        assert.ok(options.area.cells>options.route.cells)
      }
    }
  })
}
