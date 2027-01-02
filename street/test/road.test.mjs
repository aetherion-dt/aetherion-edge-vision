import test from 'node:test'
import {detectionStudy} from '../road-scan.mjs'
import {traceSpeed} from '../road-ride.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  driveModel,base,world,project,direction,decodeCloud,sectionBits,maskSection,linkPhotos,
  frameCount,lastTick,cases,interval
} from '../road-motion.mjs'
import {imageBounds,fitRect,sampleHits} from '../road-photos.mjs'
import {imageAudit,support,merge,overlap,assign,surfaceMargin} from '../road-observe.mjs'

const read=key=>JSON.parse(fs.readFileSync(new URL('../data/'+key+'.json',import.meta.url)))
const data=read('aura'),model=driveModel(data),extra=read('aura-flow')
const log=read('aura-vision')
const near=(a,b,eps=1e-5)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<eps,`${a} / ${b}`)

test('frame counts and exposure times stay aligned across both sample rates',()=>{
  const strips=linkPhotos(data,extra)
  let shots=0
  for(const [j,cam] of model.rigs.entries()){
    const source=strips.get(j)||cam,step=strips.has(j)?100:500
    assert.equal(source.photos.length,step===100?86:18)
    for(const [k,b] of source.photos.entries()){
      const bytes=Buffer.from(b,'base64')
      assert.equal(bytes.toString('ascii',8,12),'WEBP')
      near(source.stamps[k],k*step,.821)
      if(k*step%500===0)assert.equal(cam.photos[k*step/500],b)
      shots++
    }
  }
  assert.equal(shots,280)
  assert.equal(frameCount,18)
  assert.equal(lastTick,85)
  assert.deepEqual(interval(92),{tick:85,k:17,sample:85})
  assert.equal(data.frames.reduce((n,f)=>n+f.boxes.length,0),1274)
  near(Math.hypot(...data.poses.at(-1).slice(0,2)),68.41,.01)
  assert.throws(()=>linkPhotos(data,{...extra,scene:'unknown'}))
  assert.throws(()=>driveModel({...data,frames:data.frames.slice(1)}))
})

test('calibration and camera-to-world projection round trip in off-centre views',()=>{
  for(const c of model.rigs)for(const [u,v]of [[.01,.13],[.9,.61],[.63,.45]]){
    const ray=direction(c,u,v)
    const point=ray.map((x,i)=>x*6+c.o[i])
    const p=project(c,point)
    assert.ok(p.inside)
    near(p.u,u);near(p.v,v);near(p.d,6)
    assert.equal(project(c,ray.map((x,i)=>c.o[i]-x)),null)
    for(const s of model.samples){
      const out=base(s.rig,world(s.rig,point))
      out.forEach((x,i)=>near(x,point[i]))
    }
  }
  assert.deepEqual(fitRect(900,400,800,400),{x:50,y:0,width:800,height:400})
})

test('the cyclist moves between three calibrated images and two labels stay paired',()=>{
  const id='bicycle:3'
  assert.deepEqual([[model.first],model.pair,model.all].map(group=>model.stats(id,group).n),[4,17,18])
  assert.deepEqual([[model.first],model.pair,model.all].map(group=>model.stats('motorcycle:1',group).n),[9,11,15])
  assert.equal(model.cameraPath(id,model.all).join(''),'666777755555555555')
  const q=model.at(10,id)
  assert.equal(q.target.type,'cycle')
  assert.deepEqual(q.target.parts.map(v=>data.tracks[v[0]]).sort(),['bicycle:3','bicyclist:4'])
  assert.ok(!q.subjects.some(t=>t.id==='bicyclist:4'))
  const roi=imageBounds(q.row.g.get(id),q,model.rigs[q.most])
  assert.ok(roi[0]<.45&&roi[2]>.58&&roi[1]<.58&&roi[3]>.8)
  assert.equal(q.target.seen[6],1554)
  assert.ok(sampleHits(model,2,6,id).length>1500)
  for(const {id} of cases){
    for(let i=0;i<=85;i+=.5){
      const f=model.at(i,id)
      assert.ok(f.target.distance>0)
      assert.ok(f.subjects.every(t=>t.center.every(Number.isFinite)&&Number.isFinite(t.yaw)))
    }
  }
})

test('two sweeps per keyframe and no unlabeled point becomes a target',()=>{
  assert.equal(data.frames.reduce((n,f)=>n+f.scans,0),2725728)
  assert.equal(data.foreground.count,351823)
  assert.equal(data.frames.reduce((n,f)=>n+decodeCloud(f).owners.length,0),437374)
  for(const f of data.frames){
    const view=decodeCloud(f)
    const allowed=new Set([0,...f.boxes.map(b=>1+b[1])])
    assert.ok(view.owners.every(key=>allowed.has(key)))
  }
  assert.throws(()=>decodeCloud({...data.frames[0],sample:3}))
})

test('union of cameras preserves distinct blocked, unknown and unobserved regions',()=>{
  const s=data.section
  assert.equal(s.level,1.1)
  for(let k=0;k<frameCount;k++){
    const map=sectionBits(s,k)
    const all=maskSection(s,map,model.all)
    if(!k)assert.deepEqual(all.counts,[1,4934,1787,24830,448])
    near(all.area.reduce((v,q)=>v+q),720)
    const single=maskSection(s,map,[model.first]),double=maskSection(s,map,model.pair)
    assert.ok(single.area[0]>=double.area[0]&&double.area[0]>=all.area[0])
    assert.ok(single.area[3]<=double.area[3]&&double.area[3]<=all.area[3])
    assert.equal(all.counts[4],448)
    assert.ok(all.counts[2]>0)
    assert.throws(()=>maskSection(s,map,[]))
  }
  assert.throws(()=>sectionBits({...s,maps:['AA==']},0))
})

test('detection matching consumes each image region and reference once',()=>{
  const a=[.13,.34,.5,.7],b=[.12,.34,.51,.67]
  near(overlap(a,a),1)
  const list=merge([[0,.87,...a],[0,.64,...b],[1,.64,...a],[0,.22,.5,.5,.8,.8]])
  assert.deepEqual(list.map(r=>r.category),[0,1])
  const refs=[{id:'p1',category:0,rect:a},{id:'p2',category:0,rect:b}]
  assert.deepEqual([...assign(refs,list).keys()],['p1'])
  const box=[1,1,3,4,1,2,1,2,0,0,0,1]
  near(surfaceMargin(box,[3,4,1]),0)
  near(surfaceMargin(box,[3,5,1]),.5)
})

test('paired image agreement and depth agreement are kept separate',()=>{
  const audit=imageAudit(model,log)
  assert.throws(()=>imageAudit(model,{...log,scene:'elsewhere'}))
  assert.equal(audit.targets[1],'portable-rider:6')
  const expected=[
    [10,13,16,15],[16,17,17,17],[8,11,11,13],
    [2,2,4,4],[15,13,13,18],[18,18,18,18]
  ]
  for(const [i,values]of expected.entries()){
    const rows=[0,1,2,3].map(mode=>audit.series(i,mode))
    assert.deepEqual(rows.map(row=>row.n),values)
    assert.deepEqual(rows.map(row=>row.calls),[144,144,161,720])
    assert.equal(rows[2].groups[0].scope,null)
    for(const result of rows)for(const row of result.groups){
      if(!row.pick)continue
      assert.ok(row.pick.link.iou>=.25)
      assert.ok(row.pick.link.det.score>=.25)
      assert.equal(row.pick.link.ref.id,result.id)
    }
  }
  const bike=audit.series(0,2)
  assert.equal(support(bike.groups[2].pick).state,'thin')
  assert.equal(support(bike.groups[13].pick).state,'ok')
  assert.equal(support(bike.groups[16].pick).state,'miss')
  assert.equal(support(audit.series(1,2).groups[0].pick).state,'conflict')
})


test('ride position and speed use horizontal distances over elapsed time',()=>{
  const progress=traceSpeed(data.poses)
  assert.deepEqual(progress(-5),progress(0))
  assert.deepEqual(progress(100),progress(85))
  near(progress(85).distance,68.420306)
  near(progress(10).kmh,15.958198)
  for(let i=0;i<85;i++){
    const a=progress(i),b=progress(i+1),c=progress(i+.5)
    assert.ok(b.distance>=a.distance)
    near(c.kmh,(a.kmh+b.kmh)/2)
    near(c.distance,(a.distance+b.distance)/2)
    const left=Math.max(0,i-2),right=Math.min(85,i+2)
    near(a.kmh,(progress(right).distance-progress(left).distance)*3.6/((right-left)*.1))
  }
  const uniform=traceSpeed([[0,0,0],[0,.5,1],[0,1,5],[.5,1,1]])
  assert.deepEqual(uniform(1.5),{distance:.75,kmh:18})
  assert.deepEqual(traceSpeed([[0,0]])(2),{distance:0,kmh:0})
})

test('road coverage distinguishes measured intensity from projected colour',()=>{
  const road=data.surfaces.find(s=>s.id==='road')
  assert.equal(Buffer.from(road.patch,'base64').toString('ascii',8,12),'WEBP')
  const {all,maps}=road.coverage
  assert.deepEqual(maps,[2,2362,6958,316102])
  assert.equal(maps.reduce((a,b)=>a+b),all)
  assert.equal(all,325424)
})


test('a missed bike is shown at the same image scale as its recovered match',()=>{
  const review=detectionStudy(model,log,(_,en)=>en)
  const before=review.compare(0,1,13),after=review.compare(0,2,13)
  assert.equal(before.camera,7)
  assert.equal(after.camera,before.camera)
  assert.equal(before.reading(7).value.state,'miss')
  assert.equal(after.reading(7).value.state,'ok')
  assert.deepEqual(before.reading(7).t.reference,after.reading(7).t.reference)
  assert.equal(review.series(0,1).n,13)
})
