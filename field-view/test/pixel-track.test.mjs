import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {targetWindow,luminance,imageTracks,deckPoint} from '../pixel-track.mjs'
import {imageReplay,measurePixels,w,h,step,seedFrame} from '../image-replay.mjs'
import {projection,project,rigAt} from '../sight.mjs'

const scene=JSON.parse(readFileSync(new URL('../data/chicago.json',import.meta.url)))
function spot(gray,width,x,y){
  for(let a=-4;a<=4;a++)for(let b=-3;b<=3;b++)
    if(a*a+2*b*b<=15)gray[(y+b)*width+x+a]=60+a*3+b
  return gray
}
const mono=()=>new Uint8Array(1024).fill(185)

test('Luma uses RGB, ignores alpha, and enforces shape',()=>{
  const gray=new Uint8Array(3)
  luminance([255,0,0,0,0,255,0,255,0,0,255,99],gray)
  assert.deepEqual(Array.from(gray),[77,149,29])
  assert.throws(()=>luminance([],gray),RangeError)
  assert.throws(()=>targetWindow(32,32,[5,6]),RangeError)
})

test('After appearance loss the target cannot silently jump to another patch',()=>{
  const next=targetWindow(32,32,[10,17])
  for(let k=0;k<5;k++){
    const p=next(spot(mono(),32,10+2*k,17))
    assert.equal(p.x,10+2*k)
    assert.equal(p.y,17)
  }
  const lost=next(mono())
  assert.equal(lost.lost,true)
  assert.equal(lost.x,undefined)
  assert.equal(next(spot(mono(),32,20,17)),null)
})

test('Two seeds at the same source patch cannot both produce an observation',()=>{
  const point=[427,227],camera=scene.cameras[0]
  const deck=scene.decks.find(p=>p.id===1307)
  const run=imageTracks({width:w,height:h,camera,seeds:['L','R'].map(id=>({id,point,deck}))})
  const gray=spot(new Uint8Array(w*h).fill(189),w,...point)
  const time=step*seedFrame
  const data=run(gray,time)
  for(const key of ['L','R'])assert.deepEqual(data[key],{lost:true,reason:'overlap'})
  assert.deepEqual(run(gray,time+step),{})
  assert.throws(()=>run(gray,time+step),RangeError)
})

test('Unseen later hand marks and stored car coordinates are not tracker inputs',()=>{
  const initial=scene.marks[seedFrame]
  const marks=new Proxy({[seedFrame]:initial},{get(t,k){
    assert.equal(Number(k),seedFrame)
    return t[k]
  }})
  const tracks=scene.tracks.map(({id,paths})=>({id,paths,get samples(){throw Error('future sample')}}))
  const study=imageReplay({...scene,marks,tracks})
  for(let j=0;j<4;j++){
    const gray=new Uint8Array(w*h).fill(180)
    for(const [x,y] of Object.values(initial))spot(gray,w,Math.round(x*w/1280)-j,Math.round(y*h/720))
    const result=study.next(gray)
    assert.equal(Object.keys(result).length,4)
    assert.equal(study.model.at((seedFrame+j)*step,{}).all.length,4)
    for(const p of Object.values(result))assert.ok(p.sample.every(Number.isFinite))
  }
  const measured=measurePixels(scene,study.frames,3)
  assert.equal(measured.n,12)
  assert.equal(measured.usable,12)
  assert.ok(measured.median>0)
})

test('Grade correction inverts the recovered Chicago camera projection',()=>{
  const road=scene.decks.find(d=>d.id===1307)
  for(const track of scene.tracks.slice(1))for(const [time,x,z,,height] of track.samples){
    const c=projection(rigAt(scene.cameras[0],time,new Map())),uv=[]
    assert.ok(project(c,x,z,height+1.07,uv))
    const p=deckPoint(c,road,uv[0],uv[1])
    assert.ok(Math.abs(p.height-height)<.11)
    assert.ok(p.distance<road.w/2)
  }
})

test('Adjoining lanes remain separated throughout the overlapping marked interval',()=>{
  const tracks=scene.tracks
  const second=tracks.find(tr=>tr.id==='C02')
  const fourth=tracks.find(tr=>tr.id==='C04')
  assert.equal(fourth.samples.length,81)
  let previous,first
  for(const [t,x,z]of fourth.samples){
    const [,ax,az]=second.samples[Math.round(t/step)]
    const gap=Math.hypot(ax-x,az-z)
    assert.ok(gap>3.8)
    if(previous!=null)assert.ok(Math.abs(gap-previous)<1.4)
    else first=gap
    previous=gap
  }
  assert.ok(previous>first)
})
