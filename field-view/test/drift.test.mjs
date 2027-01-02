import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {inflateSync} from 'node:zlib'
import {fitDrift,measureImageShift,patchDrift} from '../drift-fit.mjs'
import {evaluateShift,spread,repeatScore,unpackSheet,yellowCandidates,laneFollower,lanePositions,laneAudit} from '../drift-series.mjs'

const source=id=>JSON.parse(fs.readFileSync(new URL('../data/'+id+'.json',import.meta.url)))
function readMono(base64){
  const png=Buffer.from(base64,'base64')
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20),pieces=[]
  assert.equal(png[24],8);assert.equal(png[25],0);assert.equal(png[28],0)
  for(let k=8;k<png.length;){
    const size=png.readUInt32BE(k)
    if(png.toString('ascii',k+4,k+8)==='IDAT')pieces.push(png.subarray(k+8,k+8+size))
    k+=size+12
  }
  const stream=inflateSync(Buffer.concat(pieces))
  assert.equal(stream.length,h*(w+1))
  const out=new Uint8Array(w*h)
  for(let j=0,k=0,p=0;j<h;j++){
    const f=stream[k++]
    assert.ok(f<=4)
    for(let x=0;x<w;x++,p++){
      const l=x?out[p-1]:0,u=j?out[p-w]:0,d=x&&j?out[p-w-1]:0
      let a=0
      if(f===1)a=l
      if(f===2)a=u
      if(f===3)a=(l+u)>>1
      if(f===4){
        const q=l+u-d,ll=Math.abs(q-l),uu=Math.abs(q-u),dd=Math.abs(q-d)
        a=ll<=uu&&ll<=dd?l:uu<=dd?u:d
      }
      out[p]=stream[k++]+a
    }
  }
  return out
}
test('Uniform roofs, tiny control sets and singular camera maps fail closed',()=>{
  assert.equal(patchDrift(new Uint8Array(2500),new Uint8Array(2500)),null)
  assert.throws(()=>patchDrift([],[]),RangeError)
  assert.equal(fitDrift([]),null)
  const bad=Array.from({length:35},()=>({p:[701,164],q:{dx:5,dy:-4,score:.99}}))
  assert.equal(fitDrift(bad),null)
  assert.equal(measureImageShift([],[],null,null),null)
  assert.equal(measureImageShift([1,0,0,0,1,0,0,0,1],[3,4],bad[0].q,null).corrected,null)
  assert.throws(()=>unpackSheet([],3),RangeError)
})
test('A translation plus an inconsistent feature leaves the motion of a car intact',()=>{
  const controls=Array.from({length:24},(_,i)=>({p:[150+(i%6)*697,100+Math.floor(i/6)*600],q:{dx:2,dy:-3,score:.99}}))
  controls[8].q.dx=-8
  const fit=fitDrift(controls)
  assert.equal(fit.n,23)
  assert.ok(Math.hypot(...fit.apply([112,-13]).map((v,j)=>v-[110,-10][j]))<1e-6)
  const H=[1,0,0,0,1,0,0,0,1]
  const sample=measureImageShift(H,[238,110],{dx:7,dy:-3},fit)
  assert.ok(Math.abs(sample.corrected-5)<1e-6)
})
test('Boundary fragments and time travel cannot seed an observation',()=>{
  const strip=new Uint8Array(120*48)
  for(let y=18;y<32;y++)strip.fill(255,y*120,y*120+27)
  assert.equal(yellowCandidates(strip,120,48).length,0)
  const step=laneFollower([13,24])
  assert.throws(()=>step(3,[]),RangeError)
  assert.equal(step(0,[]),null)
  assert.equal(step(1,[{x:13,y:24}]),null)
  assert.throws(()=>yellowCandidates(strip,10,48),RangeError)
})
test('Songdo sensor bytes, withheld patches and moving-object comparison',()=>{
  const data=source('drift')
  const grey=createHash('sha256'),yellow=createHash('sha256')
  const rows=[],hits=[],step=laneFollower()
  let initial
  for(let j=0;j<data.sheets.length;j++){
    const mono=readMono(data.sheets[j])
    const red=new Uint8Array(mono.length*4)
    for(let i=0;i<mono.length;i++)red[4*i]=mono[i]
    const signals=readMono(data.signal[j])
    yellow.update(signals)
    const n=Math.min(8,data.frameCount-8*j)
    const tiles=unpackSheet(red,n)
    for(let k=0;k<n;k++){
      const prior=initial||tiles[0]
      if(!initial)initial=prior
      const frame=tiles[k]
      for(const item of frame)grey.update(item)
      const h=1280*102
      const candidates=yellowCandidates(signals.subarray(k*h,(k+1)*h),1280,102)
      hits.push(step(rows.length,candidates))
      rows.push(evaluateShift(data,prior,frame))
    }
  }
  assert.equal(grey.digest('hex'),data.sha256)
  assert.equal(yellow.digest('hex'),data.strip256)
  const start=data.controls+data.held
  assert.equal(rows.length,101)
  assert.equal(Math.min(...rows.map(q=>q.fit.n)),27)
  const check=spread(rows,data.controls,data.held),stopped=spread(rows,start,data.vehicles.length)
  assert.equal(check.pairs,2355);assert.equal(check.possible,2400)
  assert.equal(stopped.pairs,2800)
  assert.ok(Math.abs(stopped.raw[0]-.151)<.0001&&Math.abs(stopped.corrected[0]-.004)<.0001)
  assert.ok(check.corrected[3]>check.raw[3]) // repeated paint cannot be silently discarded
  const ambiguous=initial.map((a,i)=>i>=data.controls&&i<start&&repeatScore(a)>.96?i:null).filter(Boolean)
  assert.deepEqual(ambiguous,[44,55])
  assert.ok(rows[40].offsets[55].corrected>.58)
  const car=source('songdo').tracks.find(t=>t.id==='C22')
  const positions=lanePositions(data.H,rows,hits)
  const audit=laneAudit(positions,car)
  assert.equal(audit.count,96);assert.equal(audit.reference,99)
  assert.equal(audit.last.k,95);assert.ok(Math.abs(audit.last.distance-140.129)<.01)
  assert.ok(Math.abs(audit.last.published-139.291)<.01)
  assert.ok(Math.abs(audit.median-.277)<.002)
  assert.ok(!audit.points.slice(96).some(Boolean))
  const bogus={...car,samples:car.samples.map(([t,x,z])=>[t,x*5,z*2])}
  const alter=laneAudit(positions,bogus)
  assert.equal(audit.last.distance,alter.last.distance)
  assert.notEqual(audit.last.published,alter.last.published)
})
