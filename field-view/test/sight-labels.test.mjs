import {test} from 'node:test'
import assert from 'node:assert/strict'
import {placeTracks} from '../sight-labels.mjs'

const pinned=(id,x,y)=>({id,x,y,inside:true})
const row=(id,kind,a=1,b=0)=>[id,{id,kind,seen:[a,b]}]
const scene=()=>({
  width:900,height:470,dual:true,selected:'R01',
  objects:[pinned('R01',85,315),pinned('P01',205,210),pinned('P02',166,316),pinned('C01',425,170),pinned('B01',540,290),pinned('C02',630,230)],
  people:new Map([row('R01','robot'),row('P01','person'),row('P02','person',2,2),
    row('C01','car',0,1),row('B01','bus',1,1),row('C02','car',3,2)])
})
test('only other visible, confirmed tracks have selectable labels',()=>{
  const s=scene()
  const ids=()=>placeTracks(s).map(p=>p.id).sort()
  assert.deepEqual(ids(),['B01','C01','P01'])
  s.dual=false
  assert.deepEqual(ids(),['B01','P01'])
  s.people.get('B01').candidate=true
  s.people.get('P01').origin='simulation'
  assert.deepEqual(ids(),['P01'])
  assert.ok(placeTracks(s)[0].sim)
  s.objects[1].inside=false
  assert.deepEqual(ids(),[])
})
test('a small screen reserves space for more than one class and leaves controls reachable',()=>{
  const s=scene()
  s.width=380
  s.height=216
  s.objects=[pinned('C01',264,113),pinned('P01',97,115)]
  for(let i=0;i<36;i++){
    const [key,p]=row('P'+(10+i),'person')
    s.people.set(key,p)
    s.objects.push(pinned(key,65+(i%5)*12,114+i%3))
  }
  const list=placeTracks(s)
  assert.equal(list.length,2)
  assert.equal(new Set(list.map(q=>q.kind)).size,2)
  for(const {box:[x,y,r,b]} of list){
    assert.ok(x>=6&&y>=42&&r<=336&&b<=175)
  }
  assert.deepEqual(placeTracks({...s,obstacles:[[0,0,380,216]]}),[])
  assert.deepEqual(placeTracks({...s,width:220}),[])
})
test('retain the label side as a projected target moves, and leave space around titles',()=>{
  const s=scene(),previous=new Map([['C01',3]])
  const find=s=>placeTracks({...s,previous}).find(p=>p.id==='C01')
  assert.equal(find(s).side,3)
  s.objects[3].x+=5
  assert.equal(find(s).side,3)
  s.obstacles=[find(s).box]
  assert.notEqual(find(s).side,3)
})
test('projection across screen sizes never overlaps tags, leaves the image, or labels a missing sample',()=>{
  for(let i=0;i<93;i++){
    const width=300+11*i,height=180+i*5
    const people=new Map(),objects=[]
    for(let j=0;j<55;j++){
      const [id,p]=row('P'+(j+1),'person')
      if(j!==5)people.set(id,p)
      objects.push(pinned(id,(j*61+i)%width,(j*37+i*15)%height))
    }
    const tags=placeTracks({width,height,objects,people,dual:true,selected:'P03'})
    assert.ok(tags.length<=7)
    for(const {id,box:[l,t,r,b]} of tags){
      assert.ok(people.has(id)&&id!=='P03')
      assert.ok(l>=6&&r<=width-44&&t>=42&&b<=height-41)
      for(const q of tags){
        if(q.id===id)continue
        const [x,y,u,v]=q.box
        assert.ok(x>=r||u<=l||y>=b||v<=t)
      }
    }
  }
})

import {clearPosition} from '../label-room.mjs'
test('the selected marker clears a phone toolbar and floating follow control',()=>{
  const toolbar=[6,161,170,201]
  const follow=[216,90,251,128]
  const reserve=[toolbar,follow]
  assert.deepEqual(clearPosition([101,154],[304,207],[57,25],reserve),[101,136])
  assert.deepEqual(clearPosition([196,108],[304,207],[57,25],reserve),[196,128])
  assert.deepEqual(clearPosition([45,85],[304,207],[57,25],reserve),[45,85])
  assert.equal(clearPosition([45,85],[304,207],[57,25],[[0,0,304,207]]),null)
})
