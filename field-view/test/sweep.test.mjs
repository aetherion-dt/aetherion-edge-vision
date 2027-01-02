import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scan,recommend,nearSample,markAt,visible,blocked,intervals,visibilityRun,reorient} from '../survey.mjs'
import {replay,coverage} from '../analysis.mjs'
import {CLEAR,sight} from '../sight.mjs'
import {city} from '../atlas.mjs'

const read=k=>JSON.parse(readFileSync(new URL('../data/'+k+'.json',import.meta.url)))
function run(model,conf={}){
  const iter=scan(model,conf)
  let previous=0
  while(true){
    const update=iter.next()
    if(update.done){
      assert.equal(previous,1)
      return update.value
    }
    assert.ok(update.value>previous)
    previous=update.value
  }
}
test('the inactive camera cannot turn an outside point into an obstruction',()=>{
  for(let code=0;code<9;code++)for(const dual of [true,false]){
    const a=code%3,b=dual?Math.floor(code/3):0
    assert.equal(visible(code,dual),a===1||b===1)
    assert.equal(blocked(code,dual),!(a===1||b===1)&&(a===2||b===2))
  }
})
test('the longest gap keeps partial occlusions and stops at the next sighting',()=>{
  const data={n:9,dt:.1,frames:[2,2,1,6,0,2,3,2,0].map(v=>[v]),
    a:{seen:[1],occluded:[4]},both:{seen:[2],occluded:[5]}}
  const gaps=intervals(data,0,true)
  assert.deepEqual(gaps[0],{first:3,last:5,length:3,occluded:2})
  assert.equal(gaps.length,3)
  assert.equal(intervals(data,0,false)[0].length,6)
  const jump=visibilityRun(data,0,true,0)
  assert.equal(jump.blocked,.5);assert.equal(jump.t,.45)
  assert.equal(jump.lost,.2);assert.equal(jump.seen,.2)
  assert.equal(markAt(data,jump.t),4)
  assert.equal(markAt(data,-1),0)
  assert.equal(markAt(data,.9),8)
  assert.equal(nearSample([{x:0,z:1,floor:2},{x:0,z:1,floor:5}],0,1,4),1)
})
for(const k of ['corner','chicago','campus','frick','parking','tokyo','sel']){
  test(k+' · compare the time map to independent point rays',()=>{
    const s=k==='sel'?city(read('cities'),'sel'):read(k)
    const m=replay(s),cfg={0:{},1:{}},data=run(m,cfg)
    const {n,count,a,both,dt}=data
    assert.equal(data.frames.length,n)
    assert.ok(Math.abs(dt*n-s.duration)<1e-6)
    for(const r of [a,both])assert.equal(r.always+r.never+r.sometimes,count)
    assert.ok(both.never<=a.never&&both.always>=a.always)
    if(k==='corner'){
      assert.equal((100*a.never/count).toFixed(1),'39.3')
      assert.equal((100*both.never/count).toFixed(1),'25.0')
    }
    const i=recommend(data,m.grid,s.focus)
    assert.ok(i>=0&&i<count)
    const cell=m.grid.samples[i]
    for(let j=0;j<n;j++){
      const t=(j+.5)*dt
      const {cameras}=m.at(t,cfg)
      const [left,right]=cameras.map(c=>sight(c,cell.x,cell.z,cell.floor+1.05))
      assert.equal(data.frames[j][i],left+right*3)
      assert.equal(markAt(data,t),j)
    }
    for(let z=0;z<count;z+=17){
      assert.ok(a.seen[z]<=both.seen[z])
      const gap=visibilityRun(data,z,true,s.start)
      assert.ok(Math.abs(gap.seen+gap.blocked+gap.lost-s.duration)<1e-6)
      if(gap.gap)assert.equal(visible(data.frames[markAt(data,gap.t)][z],true),false)
    }
    const at=visibilityRun(data,i,true,s.start)
    const choice=reorient(m,cfg,cell,at.t)
    if(choice?.outcome===CLEAR){
      const w=m.at(at.t,{1:choice.options})
      assert.equal(Math.floor(coverage(m.grid,w.cameras).labels[i]/3),CLEAR)
    }
    assert.deepEqual(cfg,{0:{},1:{}})
  })
}
