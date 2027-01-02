import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lensStudy} from '../lens-study.mjs'
import {city} from '../atlas.mjs'
import {replay} from '../analysis.mjs'
import {cameraStudy} from '../interop.mjs'
import {rad} from '../sight.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const {calibration:fit,images,check}=read('optics')
const matches=JSON.parse(readFileSync(new URL('./ptz-matches.json',import.meta.url)))
function rotate(x,y,a){
  return [x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)]
}
function lens(id){
  const {angle,pitch,zoomCode}=check.find(p=>p.id===id)
  const i=zoomCode===1?0:1
  return {pan:angle*rad,tilt:-pitch*rad,k:fit.radial[i],f:fit.focal[i]}
}
// Invert radial distortion, rotate through a common optical centre and
// compare to a conjugate point in the independent validation photographs.
function error(a,b,[x,y,u,v]){
  const cx=960+fit.shift[0],cy=540+fit.shift[1]
  const p=(x-cx)/a.f,q=(y-cy)/a.f
  let i=p,j=q,z=1
  for(let m=0;m<6;m++){
    const s=1+a.k*(i*i+j*j)
    i=p/s;j=q/s
  }
  ;[i,j]=rotate(i,j,fit.roll*rad)
  ;[j,z]=rotate(j,z,a.tilt)
  ;[i,z]=rotate(i,z,a.pan-b.pan)
  ;[j,z]=rotate(j,z,-b.tilt)
  ;[i,j]=rotate(i/z,j/z,-fit.roll*rad)
  const scale=b.f*(1+b.k*(i*i+j*j))
  return Math.hypot(cx+i*scale-u,cy+j*scale-v)
}
function quantile(list,q){
  const ordered=[...list].sort((a,b)=>a-b)
  const t=(ordered.length-1)*q
  return ordered[Math.floor(t)]+(t%1)*(ordered[Math.ceil(t)]-ordered[Math.floor(t)])
}
test('preserve a disjoint holdout and reproduce angular calibration residuals',()=>{
  const used=new Set(images.map(p=>p.id))
  assert.equal(used.size,6)
  for(const photo of check)assert.equal(used.has(photo.id),false)
  const all=[]
  const close=(a,b)=>assert.ok(Math.abs(a-b)<.011,a+' vs '+b)
  for(const pair of fit.hold){
    const s=matches[pair.a+'-'+pair.b]
    assert.equal(s.length,pair.pairs)
    const a=lens(pair.a),b=lens(pair.b)
    const e=s.map(t=>error(a,b,t))
    all.push(...e)
    close(quantile(e,.5),pair.median)
    close(quantile(e,.9),pair.p90)
  }
  assert.equal(all.length,fit.summary.n)
  close(quantile(all,.5),fit.summary.med)
  close(quantile(all,.9),fit.summary.p90)
})
test('changing focal length preserves the mount and narrows sampled coverage',()=>{
  const maps=read('cities')
  const scenes=['corner','chicago','frick','campus','tokyo','parking'].map(read)
  for(const name of Object.keys(maps))scenes.push(city(maps,name))
  for(const scene of scenes){
    const m=replay(scene),at=scene.start,conf={1:{pan:11,tilt:2}}
    const [wide,narrow]=lensStudy(fit,m,conf,at)
    assert.equal(wide.angle.toFixed(1),'60.4')
    assert.equal(narrow.angle.toFixed(1),'32.4')
    assert.ok(narrow.visible<=wide.visible)
    for(const which of [wide,narrow]){
      const lens=m.at(at,{1:which.options}).cameras[1]
      assert.ok(Math.abs(lens.fov-which.angle)<.0001)
      assert.equal(lens.x,scene.cameras[1].x)
      if(scene.city){
        const engine=cameraStudy(maps[scene.city])
        const view=engine.frame(at,11,true,2,which.options.zoom)
        assert.equal(view.grid.union,which.visible)
        assert.throws(()=>engine.frame(at,0,true,0,NaN),RangeError)
      }
    }
  }
})
