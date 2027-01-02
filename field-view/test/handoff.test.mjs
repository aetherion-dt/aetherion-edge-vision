import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay} from '../analysis.mjs'
import {handoff,step,roofAreas} from '../handoff.mjs'
import {stationView} from '../transit.mjs'

const scene=id=>JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url)))
const run=(s,config={},filmOnly=false,id=s.selected)=>{
  const model=replay(s)
  return handoff(s,model.trace(id,config),config,{filmOnly})
}
const short=plan=>plan.segments.map(x=>[Number(x.t.toFixed(3)),x.type,x.source||''])
const depot=scene('depot')
test('ground feed takes over after 400 ms with the complete roof in both tiles',()=>{
  assert.equal(roofAreas(depot,'P01',72),null)
  assert.equal(roofAreas(depot,'B01',64),null)
  assert.equal(roofAreas(depot,'B01',66),null)
  const plan=run(depot)
  assert.deepEqual(short(plan),[[0,'A','film'],[7.1,'B','film']])
  assert.equal(plan.transfers,1)
  assert.ok(plan.frames[71].detail)
  assert.ok(plan.frames[71].areas[1]/plan.frames[71].areas[0]>36)
  assert.equal(plan.frames[70].eye,0)
  assert.equal(plan.totals.film,14)
})
test('a loss switches immediately but a short-lived improvement never takes over',()=>{
  const first=step(null,['model',null],0)
  const wait=step(first,['model','film'],1)
  assert.equal(wait.eye,0)
  assert.equal(step(wait,['model','film'],1.3999).eye,0)
  assert.equal(step(wait,['model','film'],1.4).eye,1)
  assert.equal(step(wait,[null,'film'],1.1).eye,1)
  const gap=step(wait,[null,null],1.2)
  assert.equal(gap.eye,-1)
  const next=step(gap,['model',null],1.3)
  assert.equal(step(next,['model','film'],1.6).eye,0)
})
test('no bus mark in the platform footage, no clipped bus box in the new view',()=>{
  const platform=stationView(depot,true)
  assert.deepEqual(short(run(platform)),[[0,'A','film']])
  assert.deepEqual(short(run(platform,{},true,'P01')),[[0,'B','film']])
  assert.deepEqual(short(run(depot,{},true,'P01')),[[0,'B','mapped'],[8.3,'block','']])
})
test('simulated delivery robot is never marked as footage',()=>{
  for(const id of ['songdo','tokyo']){
    const s=scene(id)
    assert.ok(run(s).frames.every(v=>v.eye===1&&v.source==='model'))
    assert.equal(run(s,{},true).totals.blank,s.duration)
  }
})
test('missing frame and loss of camera A remain separate intervals',()=>{
  const s=scene('market')
  const plan=run(s),film=run(s,{},true)
  assert.deepEqual(short(plan),[[0,'A','mapped'],[.7,'unmarked',''],[.8,'A','mapped'],[2.6,'B','model']])
  assert.equal(film.frames[27].reason,'modelOnly')
  assert.ok(Math.abs(film.totals.blank-3.4)<1e-7)
  assert.equal(run(s,{0:{pan:2}},true).totals.blank,s.duration)
})
test('a candidate after a traffic gap is not a confirmed reacquisition',()=>{
  const s=scene('chicago')
  const plan=run(s)
  assert.equal(plan.frames[86].reason,'gap')
  assert.equal(plan.frames[110].reason,'candidate')
  assert.equal(plan.frames[110].eye,-1)
})
test('deterministic seeks use the current sample even when scrubbing backwards',()=>{
  for(const id of ['corner','market','campus','depot','chicago','parking','atrium','frick','songdo','tokyo']){
    const s=id==='depot'?depot:scene(id)
    const model=replay(s),trace=model.trace(s.selected,{})
    const plan=handoff(s,trace,{})
    for(let i=trace.rows.length-1;i>=0;i--){
      const {t,p}=trace.rows[i]
      const decision=plan.at(t,p)
      assert.deepEqual(decision,plan.frames[i],id+' @ '+t)
      if(decision.eye!==-1)assert.equal(p.seen[decision.eye],1)
    }
    assert.ok(Math.abs(Object.values(plan.totals).reduce((a,b)=>a+b,0)-s.duration)<1e-7)
  }
})
