import {test}from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mean,area,band,sight,projection,focal,table,read,query,clips,samples}from './model.mjs'

const close=(x,y,tol=1.e-7)=>assert.ok(Math.abs(x-y)<tol,x+' != '+y)
test('Per-sequence seed excluded and scores tied to original label files',()=>{
 assert.equal(samples.length,43)
 assert.equal(table().trim().split('\r\n').length,47)
 for(const clip of Object.values(clips)){
  const seed=clip.frames[0]
  assert.deepEqual(seed.track,seed.truth)
  assert.equal(seed.delta,null)
  assert.equal(seed.support,null)
  for(const row of clip.frames.slice(1)){
   assert.ok(row.iou>=0&&row.iou<=100)
   assert.match(row.sha256,/^[0-9a-f]{64}$/)
   assert.ok(row.support[0]>=8&&row.support[1]>=row.support[0])
   assert.ok(row.delta>=0&&row.delta<=100)
  }
 }
 const roll=clips['9928'].frames.slice(1)
 close(mean(roll.map(r=>r.iou)),95.18,.005)
 close(mean(roll.map(r=>r.nearIou)),61.22,.005)
 assert.deepEqual(roll.filter(r=>r.delta>=25).map(r=>r.n),[120,150,180,420,450])
 const more=readFileSync(new URL('extra.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','))
 assert.equal(more.length,49)
 assert.ok(more.every(r=>+r[1]>0))
 close(mean(more.map(r=>+r[4])),97.324,.001)
 close(mean(more.map(r=>+r[2])),76.923,.001)
})
test('Virtual post covers the projected intersection, excluding off-panel pixels',()=>{
 const panel=[[1,1],[9,1],[9,4],[1,4]]
 assert.equal(area(panel),24)
 assert.equal(area(band(panel,5,11)),12)
 assert.equal(area(band(panel,0,1)),0)
 assert.equal(area(band(panel,-1,12)),24)
 const c=clips['2428'],r=c.frames[8],v=z=>sight(r.track,c.width,c.height,50,z)
 close(v(44).percent,45.3,.05)
 assert.equal(sight(r.track,c.width,c.height,0,20).percent,100)
 assert.ok(v(65).percent>v(44).percent&&v(44).percent>v(20).percent)
})
test('Display plane has coincident diagonal midpoints and reprojects to image corners',()=>{
 for(const c of Object.values(clips)){
  for(const r of c.frames){
   const t=projection(r.track,c.width,c.height),f=focal(c.width,c.height)
   for(let i=0;i<3;i++)close(t[0][i]+t[2][i],t[1][i]+t[3][i])
   t.forEach(([x,y,z],i)=>{
    assert.ok(-z>.65)
    close(x*f/-z+c.width/2,r.track[i][0])
    close(c.height/2-y*f/-z,r.track[i][1])
   })
   for(const x of [0,10,50,75,100])for(const z of [20,40,65]){
    const v=sight(r.track,c.width,c.height,x,z)
    assert.ok(v.percent>=0&&v.percent<=100)
   }
  }
 }
})
test('Source frame IDs survive route changes and malformed values are bounded',()=>{
 for(const [clip,c]of Object.entries(clips))for(const r of c.frames){
  const s=read(new URLSearchParams({clip,n:r.n,view:'block',x:'24',z:'60'}))
  assert.equal(c.frames[s.frame].n,r.n)
  assert.deepEqual(read(new URLSearchParams(query(s))),s)
 }
 assert.equal(read(new URLSearchParams('view=block&x=201')).offset,100)
 assert.equal(read(new URLSearchParams('clip=__proto__')).clip,'2426')
})

import {review,nextReview} from './model.mjs'
test('Separate inner rim drift from corrected image changes on AddArt 9928',()=>{
 const rows=clips['9928'].frames
 const states=rows.map((_,i)=>review(rows,i,25))
 assert.deepEqual(states,['baseline','quiet','both','both','both',...Array(7).fill('drift'),'both','both'])
 assert.equal(rows[nextReview(states,4,'drift')].n,210)
 assert.equal(rows[nextReview(states,5,'candidate')].n,420)
 assert.equal(rows[nextReview(states,13,'candidate')].n,120)
 assert.equal(nextReview(rows.map((_,i)=>review(rows,i,75)),0,'candidate'),-1)
})
test('Guarded pairs require both scores and a real delta, including zero',()=>{
 const base={nearIou:80,iou:80,delta:25}
 const check=(a,b)=>review([{...base,...a},{...base,...b}],1,25)
 assert.equal(check({},{}),'candidate')
 assert.equal(check({},{delta:0}),'quiet')
 assert.equal(check({},{nearIou:79,delta:0}),'drift')
 for(const bad of [null,79,NaN]){
  assert.equal(check({iou:bad},{}),'hold')
  assert.equal(check({},{iou:bad}),'hold')
 }
 assert.equal(check({},{delta:null}),'hold')
 assert.equal(check({},{nearIou:null}),'hold')
})
