// Static markup only. Values from controls and measurements use textContent.
const icon = (d) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const title = (n, k) =>
  `<h2><small>${n}</small><span data-et="${k}"></span></h2>`;
const widths = (key) => `<div class="etBarGroup ${key}">
<div><span data-et="${key === "equal" ? "assume" : "actual"}"></span>
<strong id="et${key === "equal" ? "First" : "Last"}"></strong></div>
<div class="etTrack"><b></b></div></div>`;
export const body = `
<div class="etCrumbs">
 <a data-bands href="bands.html">${icon("M20 12H4m7 7-7-7 7-7")} <span data-et="return"></span></a>
 <span class="etSaved"><i></i><span data-et="saved"></span></span>
</div>
<div class="etHead">
 <div><h1 data-et="title"></h1><p data-et="intro"></p></div>
 <div class="etSharing">
  <button id="etShare" data-label="copy">${icon("M9 15l6-6m-4-.5 3-3a4 4 0 1 1 5.5 5.5l-3 3M8 10l-3 3a4 4 0 0 0 5.5 5.5l3-3")}<span data-et="copy"></span></button>
  <a id="etRecap" href="#etResult" hidden></a>
  <span id="etFeedback" role="status"></span>
 </div>
</div>
<div class="etLoad" id="etWait" role="status"><p data-et="load"></p><button id="etReload" hidden data-et="retry"></button></div>
<div id="etBody" hidden>
 <div class="etControls">
   <label><span data-et="camera"></span><select id="etCam"><option value="24" data-et="camera24"></option><option value="17" data-et="camera17"></option></select></label>
   <label><span data-et="detector"></span><select id="etModel"><option value="scale">YOLO26s</option><option value="vehicle">YOLO11n</option></select></label>
   <label><span data-et="rate"></span><select id="etRate"><option value="1">1 Hz</option><option value="2">2 Hz</option><option value="3">3 Hz</option><option value="6">6 Hz</option></select></label>
   <div><span id="etMaskLabel" data-et="mask"></span>
    <div class="etToggle" role="group" aria-labelledby="etMaskLabel">
      <button data-strip="0" data-et="clear"></button><button data-strip="1" data-et="masked"></button>
    </div>
   </div>
   <button id="etReset">${icon("M4 4v6h6m-6 0a8 8 0 1 1 1 7")}<span data-et="reset"></span></button>
 </div>
 <div class="etGrid">
  <div class="etLeft etPanel">
   <div class="etPace" id="etPatterns" role="group"></div>
   <p id="etRateNote" hidden></p>
   <div class="etTheater">
    <div class="etMedia" id="etMedia">
      <canvas id="etPhoto" width="1536" height="864" role="img"></canvas>
      <div class="etLabels"><b data-et="sceneChip"></b><span id="etStamp"></span></div>
      <span id="etImgState"></span>
      <button id="etZoom">${icon("M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5")}<span></span></button>
      <div id="etImageFail" hidden><p data-et="imageFail"></p><button id="etMediaRetry" data-et="retry"></button></div>
    </div>
    <div class="etTransport">
     <button id="etPlay" disabled>
      ${icon("M7 4L20 12 7 20Z")}${icon("M8 4v16m8-16v16")}<span></span>
     </button>
     <b id="etFieldValue"></b>
     <button id="etPrev" data-label="prev">${icon("M6 5v14m12-14-9 7 9 7")}</button>
     <button id="etNext" data-label="next">${icon("M18 5v14M6 5l9 7-9 7")}</button>
    </div>
   </div>
   <div class="etAxisArea">
     <div class="etAxisTitle"><h2 data-et="steps"></h2><small>0 → 1 s</small></div>
     <div id="etLines" class="etLines">
       <div class="etAxisWord" id="etAssumed"><span data-et="assume"></span><b id="etMeanGap"></b></div>
       <div class="etAxis equal" id="etMean" role="group" aria-labelledby="etAssumed"></div>
       <svg id="etRails" viewBox="0 0 1000 100" aria-hidden="true" preserveAspectRatio="none"></svg>
       <div class="etAxisWord" id="etRecorded"><span data-et="actual"></span><b id="etTimeGap"></b></div>
       <div class="etAxis real" id="etTime" role="group" aria-labelledby="etRecorded"></div>
     </div>
     <p id="etHint"></p>
   </div>
   <div class="etCredit">
    <p id="etDesc" data-et="note"></p>
    <a href="https://zenodo.org/records/3697806" rel="noreferrer">ToCaDa 2.0.0 ↗</a> · Malon et al. ·
    <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a>
    · <span data-et="credit"></span>
   </div>
  </div>
  <div class="etRight">
   <section id="etResult" class="etPanel etResult" role="region" aria-labelledby="etCountTitle">
    <div class="etKicker"><b id="etCamera"></b><span id="etTotal"></span></div>
    <h2 id="etCountTitle" data-et="results"></h2>
    <p data-et="motion"></p>
    <div class="etCounts" aria-live="polite" aria-atomic="true">
      <div class="etPair">${widths("equal")}${widths("real")}</div>
      <div class="etNet"><span data-et="net"></span><b id="etDelta"></b><small id="etPP"></small></div>
    </div>
    <div class="etTrio">
     <div><span data-et="both"></span><b id="etBoth"></b></div>
     <div><span data-et="gain"></span><b id="etWin"></b></div>
     <div><span data-et="loss"></span><b id="etLose"></b></div>
    </div>
    <p class="etObservation" id="etObservation"></p>
    <p id="etPaired"></p>
    <p id="etOmit"></p>
   </section>
   <section class="etPanel etSweep">
    <h2 data-et="allGaps"></h2>
    <p data-et="roster"></p>
    <div id="etSweep" class="etSweepBody"></div>
    <p id="etPhase"></p>
    <a href="#etDetailed" class="etDown"><span data-et="more"></span> ${icon("M12 3v17m-6-6 6 6 6-6")}</a>
   </section>
  </div>
 </div>
 <section class="etPanel etDetailed" id="etDetailed">
  ${title("01", "comparison")}
  <p data-et="methodInfo"></p>
  <div id="etTable"></div>
  <div id="etCompare" aria-live="polite">
   <div><h3 id="etCompareTitle"></h3>
    <p id="etCommon"></p>
   </div>
   <div class="etCompact">
     <small id="etAllCount"></small>
     <span><small data-et="gain"></small><b id="etSecondaryGain"></b></span>
     <span><small data-et="loss"></small><b id="etSecondaryLoss"></b></span>
   </div>
  </div>
  <p id="etPhaseMethod"></p>
  <p data-et="comparisonNotice"></p>
 </section>
 <section class="etPanel etNotes">
   ${title("02", "read")}
   <div class="etColumns"><p data-et="point1"></p><p data-et="point2"></p><div><p data-et="scopeExtra"></p><p data-et="point3"></p></div></div>
   <div class="etLinks">
     <a id="etGuide" data-et="noteLink"></a>
     <a id="etPlan" data-et="planLink"></a>
     <a href="outputs/elapsed.json" download data-et="rawLink"></a>
     <a id="etLive" data-et="direct"></a>
   </div>
 </section>
</div>`;
