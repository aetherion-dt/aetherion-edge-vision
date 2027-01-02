import * as T from 'three'
import {V} from './primitives.mjs'
import {rad} from './sight.mjs'

const orientation=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
const baseColour=0x334861
const mix=(a,b,d=.5)=>a.clone().lerp(b,d)
const direction=(v,fallback)=>v.lengthSq()>1e-5?v.normalize():fallback.clone()
const bone=(a,b,ideal,next)=>b&&a?direction(b.clone().sub(a),next).multiplyScalar(ideal):next.clone().setLength(ideal)
const down=V(0,-1,0)
const up=V(0,1,0)

export function rigged(b,record,p,colour,skin,travel,detail,time){
  if(!record?.coords)return false
  const q=record.coords.map(v=>v&&V(v[0],v[2],v[1]))
  const [sl,sr,,,,,hl,hr]=q
  if(!sl||!sr||!hl||!hr)return false
  const hip=mix(hl,hr)
  const fallback=V(Math.cos(p.yaw*rad),0,Math.sin(p.yaw*rad))
  const lateral=direction(sl.clone().sub(sr),fallback)
  const axis=direction(mix(sl,sr).sub(hip),up)
  if(axis.y<.63)return false
  const f=direction(lateral.clone().cross(axis),V(Math.sin(p.yaw*rad),0,-Math.cos(p.yaw*rad)))
  const side=axis.clone().cross(f).normalize()
  const rot=orientation(side,axis,f)
  const stride=travel*Math.sin(time*6.31)
  const body=axis.clone().multiplyScalar(.506)
  const parts=[]
  for(let i=0;i<2;i++){
    const sign=i?-1:1
    const s=body.clone().addScaledVector(side,sign*.181)
    const u=s.clone().add(bone(q[i],q[2+i],.289,down.clone().addScaledVector(f,-stride*sign*.43).addScaledVector(side,sign*.25)))
    const hand=u.clone().add(bone(q[2+i],q[4+i],.259,down.clone().addScaledVector(f,.25-sign*stride*.39)))
    const socket=side.clone().multiplyScalar(sign*.093)
    const knee=socket.clone().add(bone(q[6+i],q[8+i],.396,down.clone().addScaledVector(f,.185+sign*stride*.35)))
    const ankle=knee.clone().add(bone(q[8+i],q[10+i],.39,down.clone().addScaledVector(f,-.185+sign*stride*.35)))
    const flat=V(f.x,0,f.z).normalize()
    const aim=q[14+i]&&q[12+i]?q[14+i].clone().sub(q[12+i]):flat.clone()
    aim.y=0
    const toe=direction(aim,flat)
    const shoeRot=orientation(up.clone().cross(toe),up,toe)
    parts.push({s,u,hand,socket,knee,ankle,toe,shoeRot})
  }
  // The flat shoe is centred 32 mm below the ankle. Place the lowest
  // sole on the recorded floor instead of adding the foot offset twice.
  const level=.091-Math.min(parts[0].ankle.y,parts[1].ankle.y)
  const feet=mix(parts[0].ankle,parts[1].ankle)
  const shift=p.anchorFeet?feet:V(0,0,0)
  b.at(p.x-shift.x,p.floor+level,p.z-shift.z,0)
  const jacket=axis.clone().multiplyScalar(.294)
  b.emit('soft',colour,jacket.x,jacket.y,jacket.z,.415,.56,.254,rot)
  b.emit('soft',baseColour,0,.021,0,.338,.19,.238,rot)
  const neck=body.clone().addScaledVector(axis,.117)
  b.link(skin,body,neck,.115)
  const head=neck.clone().addScaledVector(axis,.131).addScaledVector(f,.021)
  b.emit('sphere',skin,head.x,head.y,head.z,.218,.279,.22,rot)
  const cap=head.clone().addScaledVector(axis,.077).addScaledVector(f,-.023)
  b.emit('sphere',0x1f3540,cap.x,cap.y,cap.z,.239,.164,.248,rot)
  if(detail){
    const bag=jacket.clone().addScaledVector(f,-.137)
    b.emit('soft',0x29465a,bag.x,bag.y+.031,bag.z,.223,.296,.069,rot)
    const bib=jacket.clone().addScaledVector(f,.131).addScaledVector(side,.066)
    b.emit('soft',0xdbefe6,bib.x,bib.y+.104,bib.z,.077,.04,.012,rot)
  }
  for(const [i,{s,u,hand,socket,knee,ankle,toe,shoeRot}]of parts.entries()){
    b.link(baseColour,socket,knee,.155)
    b.ball(baseColour,knee.x,knee.y,knee.z,.148)
    b.link(baseColour,knee,ankle,.123)
    const sole=ankle.clone().addScaledVector(toe,.06)
    if(p.anchorFeet){
      const close=level+ankle.y<.14
      if(close){
        const y=.002-level
        b.emit('contact',0x1a2533,sole.x,y,sole.z,.257,.003,.396,shoeRot)
      }
    }
    b.emit('soft',0x233143,sole.x,sole.y-.032,sole.z,.123,.113,.248,shoeRot)
    const coat=q[2+i]?colour:0x83919b
    b.link(coat,s,u,.122)
    b.ball(coat,u.x,u.y,u.z,.105)
    b.link(q[4+i]?colour:0x8296a0,u,hand,.099)
    b.ball(q[4+i]?skin:0x8296a0,hand.x,hand.y,hand.z,.096,.125,.094)
  }
  return true
}
