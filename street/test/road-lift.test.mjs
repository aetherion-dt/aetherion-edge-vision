import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {driveModel,cases,lastTick,frameCount} from '../road-motion.mjs'
import {couple,estimateTracks} from '../road-lift.mjs'
import {predict,replayTracks} from '../road-playback.mjs'
import {aggregate,compareGround} from '../road-score.mjs'
import {artKeys} from '../road-brush.mjs'
import {artAngles,artShell} from '../road-studio.mjs'
import {translate} from '../copy.mjs'

const read=key=>JSON.parse(readFileSync(new URL('../data/'+key+'.json',import.meta.url)))
const data=read('aura'),model=driveModel(data),vision=read('aura-vision')
const replay=replayTracks(model,vision)
const image=replay.run('camera'),both=replay.run('fusion')
const strip=tracks=>tracks.map(t=>t.subjects.map(({id,center,group,rider,yaw,source,age})=>[id,center,group,rider,yaw,source,age]))

test('partial assignments use each column once, including when the cheapest edge would lose a pair',()=>{
  const match=a=>couple(a,a[0]||[],(r,c)=>r[c],10)
  assert.deepEqual(couple([0,1],[0,1],(i,j)=>[[.1,.2],[.3,Infinity]][i][j],10),[1,0])
  assert.deepEqual(couple([0,1],[0],i=>i===1?0:2),[-1,0])
  assert.deepEqual(couple([1,2],[],()=>0),[-1,-1])
  assert.deepEqual(match([]),[])
  assert.deepEqual(couple([1],[0],()=>Infinity),[-1])
})

test('prediction can run without the reference, target crops, textures or projected labels',()=>{
  const blocked=()=>{throw new Error('Reference read during prediction')}
  const independent={rigs:model.rigs,source:{poses:data.poses,get frames(){return blocked()}},at:blocked}
  const selected=vision.frames.map(({full,tiles})=>({full,tiles,get scopes(){return blocked()}}))
  const noHelp=predict(independent,{frames:selected,side:vision.side},true)
  assert.deepEqual(strip(noHelp.tracks),strip(both.tracks))
  const xy=selected.map(({full,tiles})=>({
    full:full.map(view=>view.map(r=>r.slice(0,6))),tiles:tiles.map(view=>view.map(r=>r.slice(0,6)))
  }))
  const noDepth=predict(independent,{frames:xy,side:vision.side},false)
  assert.deepEqual(strip(noDepth.tracks),strip(image.tracks))
})

test('every replay prefix is independent of observations after the cutoff',()=>{
  for(const {captures,tracks}of[image,both]){
    assert.equal(captures.length,lastTick+1)
    for(const end of [1,4,11,19,36,65,80]){
      assert.deepEqual(strip(estimateTracks(captures.slice(0,end))),strip(tracks.slice(0,end)))
    }
    assert.throws(()=>estimateTracks([captures[1],captures[1]]),RangeError)
    assert.throws(()=>estimateTracks([captures[1],captures[0]]),RangeError)
    tracks.forEach((t,i)=>{
      assert.equal(t.tick,i)
      assert.equal(t.inputs,i%5?2:8)
      assert.equal(new Set(t.subjects.map(q=>q.id)).size,t.subjects.length)
      for(const a of t.subjects){
        assert.ok(a.center.every(Number.isFinite))
        assert.ok(a.age>=0&&a.age<5&&(!t.key||a.age===0))
        if(tracks===image)assert.equal(a.source,'image')
      }
    })
  }
})

test('the 20 m comparison counts matched observations, misses, unmatched estimates and identity switches',()=>{
  for(const data of [image,both]){
    assert.equal(data.samples.length,frameCount)
    for(const s of data.samples){
      for(const key of ['ref','est'])assert.equal(new Set(s.pairs.map(q=>q[key].id)).size,s.pairs.length)
      assert.ok(s.pairs.every(q=>q.error<=1.5))
    }
    const s=data.score
    assert.equal(s.labels,221)
    assert.equal(s.matches+s.missing,s.labels)
    assert.equal(s.matches+s.unknown,s.proposed)
    assert.deepEqual([s.matches,s.proposed,s.switches,s.links,Math.round(s.median*1000)],
      data===image?[142,212,35,112,630]:[155,187,9,122,169])
    assert.throws(()=>compareGround(data.tracks[0],model.at(5,cases[0].id)),RangeError)
    assert.throws(()=>compareGround(data.tracks[1],model.at(1,cases[0].id)),RangeError)
  }
  assert.equal(aggregate([]).median,null)
})

test('misses do not fall back to a reference track in the visible layer',()=>{
  for(const method of ['camera','fusion']){
    replay.use(method)
    for(let i=0;i<=lastTick;i++){
      const ref=model.at(i,cases[0].id)
      const f=replay.display(ref)
      assert.ok(f.subjects.every(t=>t.id==='estimate-'+t.key&&t.distance<=20))
      if(f.reading.status==='linked')assert.ok(f.subjects.includes(f.target))
      else assert.ok(f.target.missing&&!f.target.id)
    }
    assert.equal(replay.display(model.at(lastTick,cases[0].id)).reading.status,'outside')
  }
  replay.use('record')
  const f=model.at(3,cases[2].id)
  assert.equal(replay.display(f),f)
})

test('the style selector has a distinct preview and translated label for each rendering',()=>{
  assert.equal(artAngles.length,4)
  assert.equal(artKeys.length,9)
  assert.deepEqual(Object.keys(data.styleSamples),artKeys)
  assert.equal(new Set(Object.values(data.styleSamples)).size,artKeys.length)
  for(const lang of ['ko','en','ja']){
    const shell=artShell((...x)=>translate(lang)(x))
    assert.ok(!shell.includes('undefined'))
    for(const id of artKeys){
      assert.ok(shell.includes('id="sample-'+id+'"'))
      assert.equal(Buffer.from(data.styleSamples[id],'base64').toString('ascii',8,12),'WEBP')
    }
  }
})


import {exposureWindow,moveWindow} from '../road-window.mjs'
import {recordingLayer} from '../road-exposure.mjs'

test('the physical camera, crop texture and reference image share an off-centre principal point',()=>{
  for(const j of model.pair){
    const rig=model.rigs[j],{w,h,cx,cy,fx,fy}=rig
    for(const aspect of [320/402,390/618,1440/650,1920/1080,2.82]){
      for(const pivot of [[.5,.5],[0,0],[1,1],[.842,.252]]){
        const box=exposureWindow(w,h,aspect,true,pivot)
        assert.ok(box.x>=0&&box.y>=0&&Math.abs(box.width/box.height-aspect)<1e-7)
        for(const [u,v]of [[.35,.8],[.85,.29],[.5,.5]]){
          const [rx,ry]=[(u*w-cx)/fx,(v*h-cy)/fy]
          const screen=[(cx-box.x+rx*fx)/box.width,(cy-box.y+ry*fy)/box.height]
          const sample=[screen[0]*box.width/w+pivot[0]*(1-box.width/w),screen[1]*box.height/h+pivot[1]*(1-box.height/h)]
          assert.ok(Math.abs(u-sample[0])<1e-6&&Math.abs(v-sample[1])<1e-6)
        }
      }
    }
  }
  assert.deepEqual(moveWindow([.5,.5],1.6,-4000,200,350,650),[1,.5])
  assert.deepEqual(moveWindow([.5,.5],1.6,4000,2200,1800,590),[.5,0])
})

test('successive camera requests discard a late image, a repeated frame and a pending close',async()=>{
  const waits=new Map()
  const ctx={drawImage(){}}
  const layer={dataset:{},style:{},getContext:()=>ctx}
  const viewer=recordingLayer(layer,{photo:(j,i)=>{
    const key=j+'/'+i
    if(!waits.has(key)){
      let done
      const ready=new Promise(resolve=>{done=resolve})
      waits.set(key,{key,sample:i,rate:10,ready,done})
    }
    return waits.get(key)
  }},(p,i)=>{seen.push([p.cam,i,p.cut])})
  const seen=[]
  const set=(cam,t,cut=.5)=>viewer.show({cam,cut,pivot:[.5,.5],before:'clear',art:'cel'},t,false)
  const decode=async key=>{waits.get(key).done({naturalWidth:720,naturalHeight:450});await Promise.resolve()}
  set(6,11);set(7,14);set(7,14,.73)
  await decode('7/14')
  await decode('6/11')
  assert.deepEqual(seen,[[7,14,.73]])
  set(7,15);set(7,14,.16)
  await decode('7/15')
  assert.deepEqual(seen.at(-1),[7,14,.16])
  set(6,44);viewer.clear()
  await decode('6/44')
  assert.equal(seen.length,2)
  assert.equal(layer.hidden,true)
})

test('the two walls at the far intersection join in the recorded coordinate frame',()=>{
  function points(id){
    const f=data.surfaces.find(s=>s.id===id)
    assert.equal(Buffer.from(f.texture,'base64').toString('ascii',8,12),'WEBP')
    const b=Buffer.from(f.vertices,'base64')
    assert.equal(b.length,f.w*f.h*6)
    const at=k=>[b.readInt16LE(k*6),b.readInt16LE(k*6+4)]
    return [at(0),at(f.w-1)]
  }
  assert.deepEqual(points('intersection')[1],points('crossing-wall')[0])
  assert.deepEqual(points('intersection')[1],[1036,1090])
  points('crossing-road')
  points('avenue')
})

test('free camera starts gently and keeps its distance on a full circuit',async()=>{
  const {orbitPose}=await import('../road-orbit.mjs')
  const {radius,high}=artAngles[0]
  const path={mode:'circle',radius:Math.hypot(radius,high),azimuth:.71,
    polar:Math.atan2(high,radius),crest:.662}
  const at=t=>orbitPose(path,t)
  assert.equal(at(0).step,0)
  assert.ok(at(.2).step-at(0).step<at(1).step-at(.8).step)
  let last=at(0)
  for(let i=1;i<=61*60;i++){
    const p=at(i/60)
    assert.ok(p.step>last.step)
    assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-path.radius)<1e-9)
    assert.ok(Math.abs(p.y-last.y)<.012)
    last=p
  }
  assert.ok(Math.abs(at(61).step-at(1).step-2*Math.PI)<1e-9)
  const loop=at(70),start=at(10)
  assert.ok(Math.hypot(loop.x-start.x,loop.y-start.y,loop.z-start.z)<1e-9)
  const ride={...path,mode:'sweep'}
  for(let t=0;t<69;t+=.05){
    const p=orbitPose(ride,t)
    assert.ok(Math.abs(p.step)<21*Math.PI/180)
    assert.ok(Math.abs(p.y-high)<1e-9)
  }
})
