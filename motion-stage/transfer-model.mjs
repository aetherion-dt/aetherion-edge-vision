// Coordinates in millimetres, Y down. These station limits were selected
// in the local frame of each recording. No object identities are provided.
export const stations = {
  transfer:{start:[48,815,-39], end:[164,790,657], horizontal:139, rise:55, approach:126, flat:43},
  return:{start:[117,842,-26], end:[226,680,-272], horizontal:120, rise:60, approach:290, flat:40, returnsToStart:true}
};
const distance = (a,b) => Math.hypot(...a.map((n,i)=>n-b[i]));
const planar = (a,b) => Math.hypot(a[0]-b[0],a[2]-b[2]);
const median = a => [...a].sort((x,y)=>x-y)[a.length>>1];
const centre = points => points[0].map((_,k)=>points.reduce((s,v)=>s+v[k],0)/points.length);
const middle = group => group[0].map((_,k)=>median(group.map(p=>p[k])));
const plus = (x,y) => x.map((v,k)=>v+y[k]);
const minus = (x,y) => x.map((v,k)=>v-y[k]);
const blend = (x,y,a) => x.map((v,k)=>v+a*(y[k]-v));
const ok = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const grip = h => centre([h[4],h[8],h[12]]);
const validHand = h => Array.isArray(h) && h.length === 21 && h.every(ok);

// Reconstruct short interior gaps from the offset to a visible anchor.
// This is a two-sided replay method. Do not use it for live control.
function bridge(samples,anchors,maxFrames,limit,weights=null) {
  const values = samples.slice();
  for(let n=0;n<values.length;) {
    if(samples[n]) { n++; continue; }
    let end=n;
    while(end<samples.length && !samples[end]) end++;
    const start=n-1;
    if(start>=0 && end<samples.length && end-n<=maxFrames &&
       anchors.slice(start,end+1).every(ok)) {
      const u=minus(samples[start],anchors[start]);
      const v=minus(samples[end],anchors[end]);
      if(distance(u,v)<limit && distance(samples[start],samples[end])<(end-start)*74) {
        for(let k=n;k<end;k++) {
          const t=(k-start)/(end-start), dt=end-start;
          const anchored=plus(anchors[k],blend(u,v,t));
          if (!weights) { values[k]=anchored.map(Math.round); continue; }
          // A hand at the edge of a wide support can move independently of
          // its centre. Limit endpoint tangents and attenuate that anchor.
          const left=samples[start-2], right=samples[end+2];
          const useVelocity=left && right && distance(left,samples[start])<116 &&
            distance(right,samples[end])<116;
          const velocity=blend(samples[start],samples[end],t).map((v,j)=>{
            if(!useVelocity)return v;
            const slope=(samples[end][j]-samples[start][j])/dt;
            const before=(samples[start][j]-left[j])*.5-slope;
            const after=(right[j]-samples[end][j])*.5-slope;
            const delta=dt*t*(1-t)*((1-t)*before-t*after);
            return v+.80*Math.max(-30,Math.min(30,delta));
          });
          // The other hand contributes only while its movement agrees
          // with the two endpoint tangents. A large residual can indicate
          // a grip change, or independent motion of the other hand.
          const agreement=Math.max(0,1-distance(velocity,anchored)/30);
          const weight=Math.min(weights[start],weights[end])*.62*agreement;
          values[k]=blend(velocity,anchored,weight).map(Math.round);
        }
      }
    }
    n=end;
  }
  return values;
}

// After the hands leave, seek a coherent surface independently of the
// palm-based association. A nearby hand with a departing region conflicts
// with a placement, even if another patch remains in the destination.
function restingSurface(run,rows,frames,config,hideObject,hand,fps){
  if(run.away==null)return null;
  const count=Math.max(3,Math.round(.13*fps)), window=[];
  const end=Math.min(frames.length,run.away+Math.round(.4*fps));
  const radius=Math.min(config.horizontal*.74,90);
  for(let i=run.away;i<end;i++){
    const r=rows[i];
    if(r.cycle!==run.id&&r.cycle!==-1)break;
    if(!r.centre||r.repaired.some(Boolean)||hideObject?.(i)){window.length=0;continue}
    const palms=hand<0?r.hands.map(grip):[r.centre];
    if(distance(r.centre,config.end)<138||palms.some(p=>distance(p,config.end)<85)){
      window.length=0;continue;
    }
    const regions=(frames[i].surfaces||[]).filter(p=>Array.isArray(p)&&p.length===5&&
      p.every(Number.isFinite)&&p[3]>=12&&p[4]>=0&&p[4]<=40);
    const departs=regions.some(p=>distance(p.slice(0,3),r.centre)<64&&
      distance(p.slice(0,3),config.end)>radius);
    const near=regions.filter(p=>distance(p.slice(0,3),config.end)<radius)
      .sort((a,b)=>b[3]-a[3]);
    if(departs||!near.length||near.length>1&&near[1][3]>=near[0][3]*.75){
      window.length=0;continue;
    }
    window.push(near[0].slice(0,3));
    if(window.length>count)window.shift();
    if(window.length<count)continue;
    const p=middle(window);
    if(window.every(q=>distance(q,p)<24)){
      for(let j=0;j<count;j++)rows[i-count+j+1].endpoint=window[j];
      return {first:i-count+1,last:i,point:p};
    }
  }
  return null;
}

export function follow(record,config,options={}) {
  if(!record?.frames?.length || !Number.isFinite(record.fps) || record.fps<5 || record.fps>240 ||
     !ok(config?.start) || !ok(config.end)) throw new TypeError('Invalid clip or work area');
  const {frames,fps}=record, limit=options.bridge===false ? 0 : Math.floor(.21*fps);
  const hands=frames.map((f,i)=>[0,1].map(side=>{
    if(options.hideHand?.(i,side)) return null;
    return validHand(f.hands?.[side]) ? f.hands[side] : null;
  }));
  const hand=['left','right'].indexOf(config.hand);
  const palms=hands.map(pair=>pair.map(h=>h ? grip(h) : null));
  // Surface candidates come from colour and stereo depth alone. Association
  // uses only the hands that remain after masking, never a withheld joint.
  const chosen=frames.map((f,i)=>{
    if(options.hideObject?.(i))return null;
    const visible=(hand<0?palms[i]:[palms[i][hand]]).filter(ok);
    if(!visible.length&&!config.returnsToStart)return null;
    const target=visible.length?centre(visible):null;
    let best=null, runner=Infinity, cost=config.returnsToStart?Infinity:visible.length===1?101:76;
    for(const v of f.surfaces??[]){
      if(!Array.isArray(v)||v.length!==5||!v.every(Number.isFinite)||v[3]<12||v[4]>40||v[4]<0)continue;
      const point=v.slice(0,3);
      const residual=target?distance(point,target):0;
      if(residual<cost){
        if(best&&distance(best.point,point)>42)runner=Math.min(runner,cost);
        best={point,pixels:v[3]};cost=residual;
      }else if(best&&distance(best.point,point)>42)runner=Math.min(runner,residual);
    }
    if(config.custom && best && (runner-cost<9 || cost>(config.returnsToStart?300:101)))return null;
    return best;
  });
  const observed=chosen.map(c=>c?.point??null);
  const anchor=palms.map(p=>hand>=0?p[hand]:p.every(ok) ? centre(p) : null);
  const marks=bridge(observed,anchor,limit,64);
  const filled=hands.map(h=>[...h]);
  for(const k of hand<0?[0,1]:[]) {
    const links=marks.map((p,i)=>p && palms[i][1-k] && distance(p,palms[i][1-k])<(config.returnsToStart?218:122) ? p : null);
    const weight=links.map((p,i)=>{
      const h=palms[i][k];
      if(!h || !p) return 0;
      const arm=distance(h,p);
      return .86*Math.max(0,Math.min(1,(82-arm)/51));
    });
    // Depth gates whether a shared load is plausible. Predict the
    // offset relative to the remaining hand, avoiding jitter from changes
    // in which part of a surface is visible.
    const guide=links.map((p,i)=>p?palms[i][1-k]:null);
    const joints=Array.from({length:21},(_,j)=>bridge(hands.map(pair=>pair[k]?.[j]),guide,limit,112,weight));
    for(let n=0;n<hands.length;){
      if(hands[n][k]){n++;continue;}
      let end=n, accepted=true;
      while(end<hands.length&&!hands[end][k]){
        const hand=joints.map(sequence=>sequence[end]);
        if(!marks[end] || !validHand(hand) || distance(grip(hand),marks[end])>=(config.returnsToStart?182:120))accepted=false;
        end++;
      }
      if(accepted)for(let i=n;i<end;i++)filled[i][k]=joints.map(sequence=>sequence[i]);
      n=end;
    }
  }
  const smooth=marks.map((p,i)=>{
    if(!p) return null;
    const near=marks.slice(Math.max(0,i-2),i+3).filter(q=>q && distance(p,q)<64);
    return blend(p,middle(near),.65);
  });
  const rows=frames.map((f,i)=>{
    const pair=filled[i], tips=pair.map(h=>h && grip(h)), c=hand>=0?tips[hand]:tips.every(ok)?centre(tips):null;
    const point=smooth[i], height=point ? config.start[1]-point[1] : null;
    const separation=tips.every(ok)?distance(tips[0],tips[1]):null;
    const near=!!(point && c && (hand>=0 || separation<config.approach) && distance(c,point)<(hand<0?100:70));
    const snapped=point && !!observed[i];
    return {i,point,hands:pair,centre:c,separation,height,near,observed:!!snapped,
      repaired:pair.map((h,k)=>!!h && !hands[i][k]),
      support:snapped ? chosen[i].pixels : null,mode:'approach',cycle:-1};
  });
  const cycles=[],minimum=Math.max(2,Math.round(.1*fps)), returning=!!config.returnsToStart;
  let run,confirmed=-Infinity,near=0,move=0,away=0,missing=0;
  for (const r of rows) {
    const {i,point,centre:c}=r;
    const origin=point && planar(point,config.start)<config.horizontal;
    const goal=point && planar(point,config.end)<config.horizontal;
    const table=origin && Math.abs(r.height)<config.flat;
    if(!run) {
      if(table && r.near && r.observed) {
        near++;
        if(near>=minimum)confirmed=i;
      } else if (!table || !r.near) near=0;
      if(near>=minimum)r.mode='grip';
      const lift=point && r.observed && r.near && origin && r.height>config.rise;
      if(lift && i-confirmed<fps*.5)move++;
      else move=0;
      if(move>=minimum) {
        const liftAt=i-minimum+1, at=Math.max(0,liftAt-Math.round(.45*fps));
        let contact=liftAt;
        for(let n=liftAt-1;n>=at;n--)if(rows[n].height!=null && rows[n].near && rows[n].height<config.flat) {
          contact=n;break;
        }
        run={grip:contact,lift:liftAt,id:cycles.length,arrival:null,drop:null,away:null,interrupted:false};
        cycles.push(run);
        for(let j=contact;j<=i;j++){rows[j].mode=j<liftAt?'grip':'lift';rows[j].cycle=run.id;}
        near=move=missing=away=0;
      }
      if(!run) {
        if(!c)r.mode='missing';
        continue;
      }
    }
    r.cycle=run.id;
    if(run.drop==null && (!point || !c)) {
      missing++;
      if(missing>limit)run.interrupted=true;
      r.mode='missing';
      continue;
    }
    missing=0;
    if(config.custom && run.drop==null && point && r.observed) {
      const previous=rows[i-1];
      if(previous?.point && distance(point,previous.point)>120)run.interrupted=true;
      if(!r.near && run.arrival==null && !goal)run.interrupted=true;
    }
    if(point && r.observed && goal && run.arrival==null)run.arrival=i;
    if(run.arrival!=null && run.drop==null && point && r.observed) {
      const backOnTable=returning && table && i-run.arrival>fps*.4;
      const closeToBin=!returning && goal && Math.abs(point[1]-config.end[1])<51;
      if(backOnTable || closeToBin)run.drop=i;
    }
    if(config.custom&&run.drop!=null&&!c)away=0;
    if(run.drop!=null && c && !returning) {
      const clear=config.custom?
        i>run.drop && !r.repaired.some(Boolean) && distance(c,config.end)>138 &&
          (hand>=0||r.hands.every(h=>h && distance(grip(h),config.end)>85)):
        distance(c,config.end)>138 && c[2]<config.end[2]-75;
      away=clear ? away+1 : 0;
      if(away>=minimum) {
        run.away=i-minimum+1;
        for(let j=run.away;j<=i;j++)rows[j].mode='withdraw';
        run=null;
        confirmed=-Infinity;move=near=0;
        continue;
      }
    }
    r.mode=!c || (!point && !run.drop) ? 'missing' : run.drop!=null ? 'place' :
      run.arrival!=null ? 'lower' : origin ? 'lift' : 'carry';
  }
  for(const run of cycles) {
    const stop=run.drop??run.arrival??rows.length-1;
    const supported=rows.slice(run.lift,stop+1).filter(r=>r.observed);
    run.peak=Math.max(0,...supported.map(r=>r.height));
    run.count=supported.length;
    run.rest=restingSurface(run,rows,frames,config,options.hideObject,hand,fps);
    run.state=run.interrupted?'gap':run.rest?'separated':run.drop!=null?'supported':'incomplete';
    run.travel=run.arrival==null?null:planar(rows[run.grip].point,rows[returning?run.arrival:stop].point);
  }
  return {cycles,rows};
}
