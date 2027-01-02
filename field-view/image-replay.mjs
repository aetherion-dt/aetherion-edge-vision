import {imageTracks} from './pixel-track.mjs'
import {replay} from './analysis.mjs'

export const seedFrame=40
export const w=832,h=468,step=.1001

export function imageReplay(scene){
  // Only the first marked frame, initial deck assignment, and static scene
  // geometry enter this pipeline. Other marks are only read by the scorer.
  const {cameras,decks,buildings,bounds,span,focus,view,roads,duration,id}=scene
  const initial=scene.marks[seedFrame]
  const seeds=Object.entries(initial).map(([id,[x,y]])=>{
    const deckId=scene.tracks.find(tr=>tr.id===id).paths[0].decks[0]
    return {id,point:[x*w/1280,y*h/720],deck:decks.find(d=>d.id===deckId)}
  })
  const run=imageTracks({camera:cameras[0],width:w,height:h,seeds})
  const tracks=seeds.map(({id})=>({id,kind:'car',origin:'video',tint:0x30bbac,gapLimit:.11,samples:[]}))
  const model=replay({cameras,decks,buildings,bounds,span,focus,view,roads,duration,id,tracks})
  const frames=[],rows=new Map(tracks.map(tr=>[tr.id,[]]))
  return {
    model,frames,rows,
    next(gray){
      const index=frames.length+seedFrame,time=index*step
      if(time>duration+.000001)throw new RangeError('Outside clip')
      const found=run(gray,time)
      for(const tr of tracks){
        const q=found[tr.id]
        if(q?.sample)tr.samples.push(q.sample)
      }
      const world=model.at(time,{})
      for(const tr of tracks)rows.get(tr.id).push({t:time,p:world.byId.get(tr.id)})
      frames.push(found)
      return found
    }
  }
}

// The image marks are approximate and belong to this same clip. The comparison
// is in reduced-image pixels, with seeds and uncertain reappearances excluded.
export function measurePixels(scene,frames,last){
  const values=[]
  let usable=0,observed=0
  for(let j=0;j<=last;j++){
    const k=seedFrame+j
    for(const tr of scene.tracks){
      const q=frames[j]?.[tr.id]
      if(q?.sample)observed++
      if(!j||tr.doubt!==undefined&&k*step>=tr.doubt-1e-7)continue
      const point=scene.marks[k][tr.id]
      if(!point)continue
      usable++
      if(q?.sample)values.push(Math.hypot(q.x-point[0]*w/1280,q.y-point[1]*h/720))
    }
  }
  values.sort((a,b)=>a-b)
  const n=values.length
  return {usable,observed,n,median:n?(values[(n-1)>>1]+values[n>>1])/2:null,p90:values[Math.round((n-1)*.9)]}
}
