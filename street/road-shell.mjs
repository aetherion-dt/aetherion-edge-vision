import {spinButton} from './road-orbit.mjs'
import {artStyle} from './road-studio-style.mjs'
import {artShell} from './road-studio.mjs'
import {artWords} from './road-studio-copy.mjs'
import {scoreStyle,trackSwitch,reportDialog} from './road-report.mjs'
import {style,rideStyle} from './road-style.mjs'
import {rideText} from './road-ride.mjs'
import {scanWords,visionMethod} from './road-scan.mjs'
import {roadDetails} from './road-notes.mjs'

const icons={
  rotate:'M20 12a8 8 0 1 1-2.5-5.8L20 9m0-6v6h-6',
  overhead:'M3 4h18v16H3z M8 4v16M16 4v16M12 7v2m0 3v2m0 3v1',
  lock:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 8a4 4 0 1 1-.01 0',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6L6 18',
  prev:'M6 5v14M18 6l-8 6 8 6z',next:'M18 5v14M6 6l8 6-8 6z',
  mask:'M7 21l6-16 7 15zM4 14a8 8 0 0 1 12-10',
  image:'M3 6h18v12H3zM12 3v18M8 9l-3 3 3 3m8-6 3 3-3 3',
  index:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  wide:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5',
  help:'M12 3a9 9 0 1 1-.01 0M12 11v5M12 7v.5',
  axis:'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5m-18 4 9 5 9-5',
  view:'M3 6h13v12H3zM16 10l5-3v10l-5-3',
  time:'M12 3a9 9 0 1 1-.01 0M12 6v6l4 2'
}
export const glyph=key=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.85" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`

export function roadShell(w,L,model){
  const S=scanWords(w),R=rideText(w)
  const button=(id,label,icon,visible=false)=>`<button type="button" id="${id}" aria-label="${label}" title="${label}">${glyph(icon)}${visible?`<span>${label}</span>`:''}</button>`
  const close=id=>button(id,L.close,'close')
  const mode=w('표시 방식','Rendering','表示切替')
  const camera=w('차량 카메라','Vehicle cameras','車載カメラ')
  const raw=w('투영 근거','Projection evidence','投影の根拠')
  const view=w('주행 장면','Surround view','車両周辺')
  const cb=(id,label,swatch)=>`<span id="${id}"><i class="${swatch}"></i>${label}</span>`
  return `<style>${style}${rideStyle}${scoreStyle}${artStyle}</style>
   <dialog id="drive" aria-labelledby="roadTitle">
    <header>
      <div class="headline"><div class="brow">${L.location} <em></em> ${L.eyes} <em></em> ${L.beams}</div><h1 id="roadTitle">${L.questions[0]}</h1></div>
      <div class="task select" id="tasks" role="group" aria-label="${S.mode}" hidden>
        <button id="optics" aria-pressed="true">${S.optics}</button>
        <button id="ride" title="${R.title}" aria-pressed="false">${R.ride}</button>
        <button id="audit" aria-pressed="false">${S.title}</button>
        <button id="openArt" title="${artWords(w).title}" aria-haspopup="dialog">${artWords(w).tab}</button>
      </div>
      <label id="subjectBox"><span>${L.label}</span><select id="subject" aria-label="${L.label}">
         ${L.labels.map((label,i)=>`<option value="${i}">${label}</option>`).join('')}
      </select></label>
      ${close('exit')}
    </header>
    <div class="layout">
      <section class="stage" aria-label="${view}">
        <div class="modes"><div role="group" class="select" aria-label="${mode}">
           ${['model','color','points'].map((id,i)=>`<button id="${id}" aria-pressed="false"><span>${L.skins[i]}</span></button>`).join('')}
        </div>${button('heat',L.surface,'mask',true)}
          ${button('compare',L.align,'image',true)}
          ${trackSwitch(w)}
          <button id="survey" hidden>${R.ground}</button>
          <button id="turn" hidden>${R.rear}</button>
          <button id="mapButton" aria-label="${R.map}" title="${R.map}" hidden aria-pressed="true">${R.map}</button>
        </div>
        <div id="glass">
          <canvas id="world" aria-label="${view}"></canvas>
          <canvas id="split" hidden></canvas>
          <div id="tag" hidden><span id="what"></span><b id="dist"></b></div>
          <div id="trip" hidden title="${R.info}">
            <span class="reading">${R.speed}</span>
            <span class="driftGauge"><b id="velocity">0</b> km/h</span>
            <div class="speedline"><b id="pace"></b></div>
            <span class="below">${R.distance} <span id="travel"></span></span>
          </div>
          <div id="nearby" hidden>
             <canvas id="village" aria-label="${R.measure}"></canvas><b id="mapMode">${R.altitude}</b>
          </div>
          <div id="sourcesKey" hidden>
            <span><i></i>${R.source}</span><span><i></i>${R.corrected}</span><span><i></i>${R.measured}</span>
          </div>
          ${spinButton(w,'rideOrbit')}
          <div id="tools">
            ${button('reset',L.reset,'rotate')}
            ${button('top',L.plan,'overhead')}
            ${button('actor',L.follow,'lock')}
            ${button('zin',L.zoom,'plus')}
            ${button('zout',L.less,'minus')}
          </div>
          <span id="kind"></span>
          <section id="divider" hidden>
            <div id="grip"><span>↔</span></div>
            <input type="range" min="0" max="100" value="40" id="wipe" aria-label="${L.wipe}">
            <span class="start">${L.recorded}</span><span class="finish" id="endLabel"></span>
          </section>
          <div class="progress" id="busy" role="status">${L.pending}</div>
          <div id="key" hidden>
            ${cb('visible',L.good,'green')}${cb('blocked',L.block,'rust')}
            ${cb('outside',L.uncovered,'slate')}${cb('unknown',L.unknown,'gray')}
          </div>
        </div>
      </section>
      <aside>
        <div class="feed">
          <button type="button" id="photoButton" title="${L.camera}" aria-label="${L.camera}">
            <canvas id="feed" aria-label="${L.recorded}"></canvas>
            <span class="stamp"><i></i><b id="feedName"></b> <span id="feedTime"></span></span>
            <span class="feedKey">${glyph('index')} 8</span>
            <span id="readError" hidden>${L.empty}</span>
          </button>
        </div>
        <div class="inspector">
          <div class="row switch"><button id="selectCam" aria-haspopup="dialog">${glyph('view')}<span id="cameraName"></span>⌄</button>
            <button id="dots">${L.overlay}</button></div>
          <div class="row now">
            <span id="status" role="status"></span><span id="pointsAt"></span>
          </div>
          <p id="cue"></p>
          <button id="jump"></button>
        </div>
      </aside>
      <div class="timing">
        <div class="controls">
          <button id="play" class="primary"></button>
          <div class="elapsed"><span>${L.clock}</span><output id="elapsed" for="time">00:01.0</output></div>
        </div>
        <div class="slider">
          <input type="range" id="time" min="0" max="85" step="1" value="10" aria-label="${L.clock}">
          <div class="marks"><span>0 s</span><span>2 s</span><span>4 s</span><span>6 s</span><span>8.5 s</span></div>
        </div>
        <div class="steps">
          ${button('previous',L.prev,'prev')+button('next',L.next,'next')}
          <select id="speed" aria-label="${L.speed}"><option value=".25">¼×</option><option value=".5" selected>½×</option><option value="1">1×</option><option value="2">2×</option></select>
        </div>
      </div>
      <section class="evidence" id="views" aria-label="${L.title}">
        ${L.options.map((label,i)=>`<button id="policy${i}" aria-pressed="false">
          <span class="row"><b>${label}</b><span class="count"><strong id="total${i}"></strong><span id="den${i}">/18</span></span></span>
          <span class="blocks" id="bar${i}">${model.samples.map(()=>'<i></i>').join('')}</span></button>`).join('')}
      </section>
      <section class="evidence" id="runs" aria-label="${S.title}" hidden>
        ${S.types.map((label,i)=>`<button id="engine${i}" aria-pressed="false" title="${S.traits[i]}">
          <span class="row"><b>${label}</b><span class="count"><strong id="score${i}"></strong>/18</span></span>
          <span class="blocks" id="level${i}">${model.samples.map(()=>'<i></i>').join('')}</span></button>`).join('')}
      </section>
    </div>
    <footer>
      <div><p id="legend">${L.legend}</p><p id="meta"></p></div>
      ${button('method',L.setup,'help',true)}
    </footer>
   </dialog>
   ${reportDialog(w,L)}
   ${artShell(w)}
   <dialog id="matrix" aria-labelledby="allTitle">
     <header><div><h2 id="allTitle">${camera}</h2><p id="allKey"></p></div>${close('return')}</header>
     <div class="eight">${L.cameras.map((label,i)=>`<button id="eye${i}"><canvas id="proof${i}" aria-label="${label}"></canvas>
       <span class="row"><b>${label}</b><small id="evidence${i}"></small></span></button>`).join('')}</div>
     <div class="foot"><span id="gridNote">${L.guide}</span><button class="primary" id="resumeAuto">${L.followCam}</button></div>
   </dialog>
   <dialog id="notes" aria-labelledby="methodTitle">
    <header><h2 id="methodTitle">${L.setup}</h2>${close('back')}</header>
    <div class="facts">
     ${[[w('영상 프레임','Camera images','カメラ画像'),'280'],[w('라이다 점','LiDAR returns','LiDAR点'),'2,725,728'],[w('3D 상자','3D boxes','3Dボックス'),'1,274']].map(([k,n])=>`<div><span>${k}</span><b>${n}</b></div>`).join('')}
    </div>
    <section id="auditNotes">
      ${visionMethod(w).map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('')}
    </section>
    ${roadDetails(w).map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('')}
    <div class="sources">
      <a target="_blank" rel="noreferrer" href="https://huggingface.co/datasets/fzi-forschungszentrum-informatik/FZI-AURA">FZI-AURA · 1.0.3 ↗</a>
      <br>FZI Forschungszentrum Informatik · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
      <br>2026-05-28-15-28-52_16 · 5.5–14.0 s
      <br>${w('사진 축소, 표면 재구성, 라이다 표본 추출 및 좌표 변환. 가공 자료에도 같은 라이선스를 적용합니다.',
       'Resized images, reconstructed surfaces, sampled points and transformed coordinates share the same licence.',
       '縮小画像、再構成した面、点群サンプル、変換後の座標にも同じライセンスを適用します。')}
    </div>
   </dialog>`
}
