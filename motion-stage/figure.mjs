import * as T from 'three';
import { RoundedBoxGeometry } from './assets/vendor/RoundedBoxGeometry.js';
import { clamp, chains } from './solve.mjs';

const group=(parent)=>{const g=new T.Group();parent.add(g);return g};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const pt=p=>v(p[0],p[1],p[2]);
const midpoint=(a,b,s=.5)=>a.clone().lerp(b,s);
const up=v(0,1,0);
const material=(color,roughness=.72,metalness=.03)=>new T.MeshStandardMaterial({color,roughness,metalness});
const sphere=new T.SphereGeometry(1,22,16);
const ballSmall=new T.SphereGeometry(1,12,8);
const cube=new RoundedBoxGeometry(1,1,1,3,.225);
const fabric=(coords)=>new T.LatheGeometry(coords.map(p=>new T.Vector2(...p)),24);
const shell=fabric([[0,-.52],[.67,-.52],[.78,-.48],[.8,-.40],[.78,-.12],[.94,.23],[1,.38],[.94,.44],[.54,.51],[.34,.54],[0,.53]]);
const jeans=fabric([[0,0],[.67,-.035],[.82,0],[.88,.23],[1,.64],[.98,.89],[.72,1.02],[0,1.05]]);
const cuffed=fabric([[0,-.01],[.59,-.015],[.65,.1],[.89,.49],[.84,.85],[.78,1.04],[0,1.06]]);
const line=fabric([[0,0],[.79,-.04],[1,.06],[1,.89],[.78,1.03],[0,1.045]]);
const slim=new T.CylinderGeometry(.85,1,1,8).translate(0,.5,0);
const shoeSole=new RoundedBoxGeometry(1,1,1,3,.36);
function part(parent,geometry,mat,p=[0,0,0],size=[1,1,1]){
  const o=new T.Mesh(geometry,mat);parent.add(o);o.castShadow=true;
  o.position.set(...p);o.scale.set(...size);return o;
}
function ellipsoid(g,m,p,x,y,z,small=false){return part(g,small?ballSmall:sphere,m,p,[x,y,z])}
function link(o,a,b,r,w=1){
  const diff=b.clone().sub(a);
  o.position.copy(a);o.scale.set(r,Math.max(.0001,diff.length()),r*w);
  o.quaternion.setFromUnitVectors(up,diff.normalize());
}
function basis(o,lateral,vertical){
  const Y=vertical.clone().normalize(),Z=lateral.clone().cross(Y);
  if(Z.lengthSq()<1e-7)return;
  Z.normalize();const X=Y.clone().cross(Z).normalize();
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));
}
const colors=['#1b92bd','#eb7b3b','#6d74da','#3ca793','#c0699d'];
const sideGrey=material('#c8d7da'),profile=material('#f1f5ee');
export function buildFigure(index){
  const root=new T.Group(),head=group(root),torso=group(root);
  const jacket=material('#08789a'), seam=material('#15627e');
  const cap=material('#243142',.78), trousers=material('#253847'),ink=material('#152734');
  const accent=material(colors[index%colors.length],.42,.1),stripe=material('#b8f3d5');
  const skin=material('#edac7f',.83), blush=material('#c87c62'),brow=material('#2d2525');
  const lips=material('#723839'),eye=material('#111e28',.29),nose=material('#e7a276');
  const pelvis=ellipsoid(root,trousers,[0,0,0],.153,.12,.12);
  part(torso,shell,jacket,[0,0,0],[.198,.51,.13]);
  ellipsoid(torso,seam,[0,.245,0],.103,.043,.091);
  part(torso,cube,seam,[0,.004,.113],[.013,.454,.014]);
  part(torso,cube,sideGrey,[0,.167,.127],[.014,.037,.009]);
  part(torso,cube,ink,[.085,.109,.101],[.061,.04,.02]).rotation.y=.29;
  part(torso,cube,stripe,[.084,.112,.113],[.04,.009,.009]).rotation.y=.29;
  const belt=part(torso,shell,seam,[0,-.225,0],[.163,.045,.109]);
  const beltLoop=part(torso,cube,ink,[0,-.219,.104],[.046,.026,.018]);
  const neck=part(root,line,skin);
  // A sculpted head with a small number of expression controls.
  ellipsoid(head,skin,[0,.006,.004],.108,.132,.103);
  ellipsoid(head,skin,[0,-.046,.029],.091,.082,.078);
  ellipsoid(head,nose,[0,-.022,.105],.013,.012,.012);
  ellipsoid(head,cap,[0,.066,-.012],.117,.095,.11);
  ellipsoid(head,cap,[0,.024,-.055],.108,.122,.063);
  const forelock=ellipsoid(head,cap,[-.035,.085,.064],.089,.048,.059);
  forelock.rotation.z=.42;
  ellipsoid(head,cap,[.058,.091,.047],.057,.047,.06).rotation.z=-.42;
  for(let j=0;j<4;j++){
    const lock=ellipsoid(head,cap,[-.063+j*.033,.085+.017*j,.034],.036,.072-j*.005,.048);
    lock.rotation.z=-.85;
  }
  const mouth=ellipsoid(head,lips,[0,-.066,.102],.026,.004,.006);
  const teeth=ellipsoid(head,profile,[0,-.06,.109],.018,.0035,.002,true);
  const arms=[],legs=[],eyes=[],brows=[],mitts=[];
  for(const s of [1,-1]){
    ellipsoid(head,skin,[s*.105,-.011,-.005],.018,.031,.021,true);
    ellipsoid(head,blush,[s*.111,-.012,.011],.010,.016,.007,true);
    ellipsoid(head,cap,[s*.095,.054,.014],.018,.053,.048);
    const eyeGroup=group(head);eyeGroup.position.set(s*.043,0,.096);
    ellipsoid(eyeGroup,eye,[0,0,0],.0084,.012,.006,true);
    ellipsoid(eyeGroup,profile,[-.002,.003,.006],.00255,.003,.0018,true);
    const browLine=part(head,cube,brow,[s*.045,.026,.098],[.034,.0065,.005]);browLine.rotation.z=-s*.1;
    eyes.push(eyeGroup);brows.push(browLine);
    const arm={
      pivot:ellipsoid(root,jacket,[0,0,0],.079,.079,.081),
      upper:part(root,jeans,jacket),patch:part(root,line,s>0?stripe:accent),
      hinge:ellipsoid(root,jacket,[0,0,0],.056,.056,.056),
      lower:part(root,cuffed,jacket),cuff:part(root,line,seam),
      joint:ellipsoid(root,skin,[0,0,0],.033,.035,.033)
    };
    arms.push(arm);
    const sole=group(root);
    part(sole,shoeSole,profile,[0,-.063,.051],[.116,.035,.254]);
    part(sole,shoeSole,ink,[0,-.029,.047],[.11,.058,.252]);
    ellipsoid(sole,trousers,[0,.002,.008],.057,.072,.084);
    part(sole,cube,accent,[0,.001,-.059],[.081,.022,.025]);
    for(const z of [.048,.065,.082])part(sole,cube,sideGrey,[0,.019-(z-.05)*.43,z],[.071,.006,.008]);
    legs.push({upper:part(root,jeans,trousers),knee:ellipsoid(root,trousers,[0,0,0],.073,.076,.072),shin:part(root,cuffed,trousers),heel:part(root,line,ink),shoe:sole});
    const detailed=group(root),fallback=group(root);
    ellipsoid(fallback,skin,[0,-.041,0],.037,.066,.031);
    ellipsoid(fallback,skin,[-s*.029,-.03,.017],.018,.034,.015).rotation.z=-s*.28;
    const fingerSegments=[],knuckles=[];
    for(const chain of chains)for(const k of chain.slice(1)){
      fingerSegments.push(part(detailed,slim,skin));
      knuckles.push(ellipsoid(detailed,skin,[0,0,0],.008,.008,.008,true));
    }
    mitts.push({detailed,fallback,fingerSegments,knuckles,palm:ellipsoid(detailed,skin,[0,0,0],.04,.054,.019)});
  }
  function apply(a,upperBody=false,showHands=true,useColour=true){
    const b=a.xyz.map(pt),shoulders=midpoint(b[11],b[12]),hips=midpoint(b[23],b[24]);
    const axis=shoulders.clone().sub(hips);
    const across=b[11].clone().sub(b[12]);
    const breadth=clamp(across.length()/.355,.69,1.25);
    const col=new T.Color().setRGB(...a.shirt.map(x=>x/255),T.SRGBColorSpace);
    jacket.color.copy(useColour?col:accent.color).lerp(accent.color,useColour?.19:0);
    cap.color.setHex(0x243142);
    if(useColour&&a.crown)cap.color.lerp(new T.Color().setRGB(...a.crown.map(x=>x/255),T.SRGBColorSpace),.78);
    seam.color.copy(jacket.color).multiplyScalar(.48);
    torso.position.copy(midpoint(hips,shoulders,.52));
    basis(torso,across,axis);torso.scale.set(breadth,clamp(axis.length()/.46,.72,1.42),Math.sqrt(breadth));
    pelvis.position.copy(hips);pelvis.quaternion.copy(torso.quaternion);
    pelvis.scale.x=clamp(b[23].distanceTo(b[24])*.74,.117,.177);
    const skull=a.skull?pt(a.skull):midpoint(b[7],b[8]);
    const faceAxis=b[0].clone().sub(skull).normalize(),earDir=b[7].clone().sub(b[8]);
    let skullUp=faceAxis.clone().cross(earDir);
    if(skullUp.length()<.02||skullUp.dot(axis)<-.06)skullUp=axis;
    const expr=a.face??[0,.04,0,0,0,0,0,0];
    const mast=skull.clone().sub(shoulders);
    if(mast.length()<.07||mast.length()>.44)skull.copy(shoulders).addScaledVector(axis.clone().normalize(),.21);
    head.position.copy(skull);
    if(a.face){
      head.rotation.order='YXZ';
      head.rotation.set(expr[5]*.65,expr[4]*1.13,-expr[6]*.65,'YXZ');
    }else basis(head,earDir.length()>.052?earDir:across,skullUp);
    const skullSize=clamp(.91+.15*breadth,1.01,1.16);
    head.scale.setScalar(skullSize);
    link(neck,shoulders,midpoint(shoulders,skull,.88),.06,.88);
    mouth.scale.set(.019+.021*expr[1],.0029+expr[0]*.021+.004*expr[1],.005);
    teeth.visible=expr[0]+expr[1]>.25;
    for(let j=0;j<2;j++){
      eyes[j].scale.y=clamp(1-expr[2+j]*1.5,.105,1);
      brows[j].position.y=.027+.018*expr[7];
      const arm=arms[j],leg=legs[j],hand=mitts[j];
      const top=b[11+j],elbow=b[13+j],wr=b[15+j],hip=b[23+j],knee=b[25+j],ankle=b[27+j],toe=b[31+j];
      const lowerOk=a.xyz[13+j][3]>.12&&a.xyz[15+j][3]>.09;
      arm.pivot.position.copy(top);
      link(arm.upper,elbow,top,.074);
      link(arm.patch,midpoint(top,elbow,.34),midpoint(top,elbow,.43),.076);
      arm.hinge.position.copy(elbow);link(arm.lower,wr,elbow,.061);
      link(arm.cuff,wr,midpoint(wr,elbow,.13),.043);
      arm.joint.position.copy(wr);for(const item of [arm.lower,arm.cuff,arm.joint])item.visible=lowerOk;
      link(leg.upper,knee,hip,.094);leg.knee.position.copy(knee);
      link(leg.shin,ankle,knee,.077);link(leg.heel,ankle,midpoint(ankle,knee,.19),.052);
      leg.shoe.position.copy(ankle);
      const aim=toe.clone().sub(ankle);aim.y*=.24;
      const footSide=up.clone().cross(aim);
      if(footSide.length()>.018)basis(leg.shoe,footSide,aim.clone().cross(footSide));
      leg.shoe.scale.z=clamp(aim.length()/.165,.77,1.19);
      for(const item of Object.values(leg))item.visible=!upperBody&&a.xyz[25+j][3]>.055;
      const h=showHands&&a.fingers[j]?a.fingers[j].map(pt):null;
      hand.detailed.visible=!!h&&lowerOk;hand.fallback.visible=!h&&lowerOk;
      if(!h){
        hand.fallback.position.copy(wr);
        const dir=wr.clone().sub(elbow).normalize().negate();
        hand.fallback.quaternion.setFromUnitVectors(up,dir);continue;
      }
      const knuckle=midpoint(h[5],h[17]),palmY=knuckle.clone().sub(h[0]);
      hand.palm.position.copy(midpoint(knuckle,h[0]));basis(hand.palm,h[5].clone().sub(h[17]),palmY);
      hand.palm.scale.set(clamp(h[5].distanceTo(h[17])*.62,.025,.054),clamp(palmY.length()*.60,.031,.068),.0175);
      let id=0;
      for(const chain of chains)for(let z=1;z<chain.length;z++){
        const n=chain[z],r=(z===1?.012:.0105-.0009*z);
        const sphere=hand.knuckles[id];sphere.position.copy(h[n]);sphere.scale.setScalar(r);
        link(hand.fingerSegments[id++],h[chain[z-1]],h[n],r);
      }
    }
    root.visible=true;
  }
  return {root,apply,belt,beltLoop};
}
