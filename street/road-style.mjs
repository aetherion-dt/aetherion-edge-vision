import {studyBase} from './study-base.mjs'

export const style=studyBase+`
:host{font-variant-numeric:tabular-nums;--tile:#c2d4db}
:host([data-dark]){--tile:#49616d}
#drive{width:min(1286px,calc(100vw - 26px));padding:17px 19px 14px}
header,footer,.modes,.foot,.row,.timing,.controls,.steps,.marks,.select,.switch,.elapsed,.now,.stamp,.feedKey,#tag,#key,#key span,button{display:flex;align-items:center;gap:7px}
header,footer,.foot,.row,.marks{justify-content:space-between}
button{justify-content:center;transition:background-color .17s,border-color .17s}
button svg{flex:none;display:block}
header{gap:14px;margin-bottom:14px}
.brow{color:var(--tone);font-size:12px;font-weight:720}
.brow em{display:inline-block;border-radius:50%;width:3px;height:3px;background:var(--tone);vertical-align:middle;margin:0 3px 2px}
h1{font-size:clamp(19px,1.72vw,25px);line-height:1.34;letter-spacing:-.046em;margin-top:2px;text-wrap:balance}
h2{font-size:20px;line-height:1.3;letter-spacing:-.034em}
#subjectBox{font-size:12px;font-weight:650;color:var(--muted);display:flex;align-items:center;gap:7px;white-space:nowrap;margin-left:auto}
#subject{color:var(--ink);max-width:182px}
header>button{padding:0;width:37px;height:37px;border-radius:50%;flex:none}
.task{margin-left:auto;margin-right:0;flex:none}
.select.task{margin-right:0}
#drive .task:not([hidden])+#subjectBox{margin-left:0}
#runs{grid-template-columns:repeat(4,minmax(0,1fr))}
#drive[data-audit=true] .blocks .ok{background:#bf5b1e}
:host([data-dark]) #drive[data-audit=true] .blocks .ok{background:#ffb959}
#drive[data-audit=true] #status{white-space:nowrap}
#drive[data-audit=true] #cue{font-size:13.5px}
#drive[data-audit=true] #kind{border-left:4px solid #ffae44}
.layout{display:grid;grid-template-columns:minmax(0,1.98fr) minmax(317px,1fr);gap:12px 16px}
.stage,.inspector,aside{display:flex;flex-direction:column;gap:9px}
.modes{flex-wrap:wrap;gap:6px}
.modes button{min-height:36px}
.select{padding:3px;gap:3px;border-radius:12px;background:var(--wash);margin-right:auto}
.select button{background:none;border:1px solid transparent;padding:6px 12px;min-height:32px;color:var(--muted)}
.select button[aria-pressed=true]{background:var(--paper);border-color:var(--line);box-shadow:0 2px 5px #0627290a;color:var(--tone)}
#glass{position:relative;background:var(--wash);border:1px solid var(--line);border-radius:14px;overflow:hidden;min-height:clamp(322px,45dvh,462px);flex:1;isolation:isolate;user-select:none}
canvas{display:block}
#world,#split,#divider,.progress,#feed,#readError{position:absolute;inset:0;width:100%;height:100%;display:block}
#world{cursor:grab;touch-action:none}
#world:active{cursor:grabbing}
.progress,#readError{display:grid;place-items:center;padding:11px;line-height:1.5;text-align:center}
.progress{background:var(--wash);font-size:14px;font-weight:650}
#tag,#kind,#key,#divider .start,#divider .finish{position:absolute;pointer-events:none}
#tag{color:#fbffff;background:#066a65ed;font-size:12px;font-weight:750;letter-spacing:-.01em;line-height:1.2;padding:7px 10px;white-space:nowrap;border-radius:9px;box-shadow:0 3px 8px #0c2e4030;transform:translate(-50%,-100%)}
#tag::after{content:'';position:absolute;left:50%;bottom:-5px;transform:translate(-50%,0);border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid #066a65}
#tag b{font-weight:610;opacity:.93}
#tag.low{background:#884711ed}
#tag.low::after{border-top-color:#884711}
#tools{display:flex;flex-direction:column;gap:2px;position:absolute;right:11px;top:11px;padding:3px;background:color-mix(in srgb,var(--paper) 92%,transparent);border:1px solid var(--line);border-radius:12px;box-shadow:0 2px 10px #102b4312}
#tools button{width:34px;min-height:34px;color:var(--ink);padding:0;background:none;border:0;border-radius:8px}
#tools button:hover,#tools button[aria-pressed=true]{background:var(--pale);color:var(--tone)}
#kind,#key{bottom:10px;left:11px;padding:6px 9px;color:var(--ink);background:color-mix(in srgb,var(--paper) 94%,transparent);font-weight:690;font-size:11.5px;border-radius:7px;box-shadow:0 1px 6px #15324716}
#kind{max-width:calc(100% - 48px);text-wrap:pretty}
#key{gap:12px;flex-wrap:wrap;max-width:calc(100% - 66px)}
#key span{gap:4px}
#key i{width:9px;height:9px;border-radius:3px}
.green{background:#139b8c}.rust{background:#e77432}.slate{background:#526682}.gray{background:#a1afbb}
#divider{touch-action:pan-y;cursor:ew-resize}
#wipe{opacity:0;position:absolute;inset:0;width:100%;height:100%;cursor:ew-resize;touch-action:pan-y}
#divider:focus-within #grip{outline:3px solid #1764cd}
#grip{position:absolute;top:50%;left:40%;transform:translate(-50%,-50%);border-radius:50%;background:white;color:#1b3544;font-size:20px;width:38px;height:38px;display:grid;place-items:center;box-shadow:0 0 0 1px #10213447,0 2px 9px #10303f73}
#divider .start,#divider .finish{top:10px;color:white;background:#0a2136de;border-radius:6px;padding:5px 9px;font-size:12px;font-weight:700}
#divider .start{left:10px}#divider .finish{right:10px}
aside{border:1px solid var(--line);border-radius:14px;overflow:hidden;gap:0}
.feed{width:100%;flex:none}
#photoButton{position:relative;border-radius:0;aspect-ratio:1.68;width:100%;background:#101e2b;color:#f2f8f9;border:0;padding:0;display:block}
#photoButton:focus-visible{outline-offset:-4px;outline-color:white}
.feedKey,.stamp{position:absolute;top:10px;line-height:1.1;color:white;font-weight:650;background:#0c2234cf;padding:6px 8px;border-radius:7px;font-size:12px}
.feedKey{right:9px;gap:4px}.feedKey svg{width:14px;height:14px}
.stamp{left:9px;font-variant-numeric:tabular-nums;min-height:26px;gap:6px}
.stamp i{width:6px;height:6px;background:#7af1d6;border-radius:50%}
#readError{background:#0c2234dd;white-space:normal}
.inspector{padding:11px 14px 13px;gap:10px;flex:1}
.switch button{min-height:34px;font-size:12.5px}
.switch #selectCam{font-size:13px;gap:7px;color:var(--ink);padding:5px 0;border:0;background:transparent}
#selectCam svg{color:var(--tone)}
#dots{padding:6px 10px}
#status{background:var(--pale);color:var(--tone);font-size:12px;font-weight:740;border-radius:7px;padding:5px 9px}
#status.low{color:var(--rust);background:var(--amber)}
#pointsAt{text-align:right;color:var(--muted);font-size:12px}
#cue{font-size:14px;min-height:3.1em;line-height:1.53;text-wrap:pretty;word-break:keep-all}
:host(:lang(ja)) #cue{word-break:normal}
#jump{margin-top:auto;color:var(--tone);background:var(--pale);border:0;min-height:36px}
#jump:hover{box-shadow:inset 0 0 0 1px var(--tone)}
.timing,.evidence{grid-column:1/-1}
.timing{border-radius:12px;background:var(--wash);padding:10px 13px;gap:17px}
.controls{gap:13px}
#play{min-height:39px;width:88px}
.elapsed{display:block;line-height:1.14;white-space:nowrap}
.elapsed span{display:block;color:var(--muted);font-size:11px}
#elapsed{display:block;font-size:19px;letter-spacing:-.03em;font-weight:755;min-width:76px}
.slider{flex:1;min-width:50px}
#time{display:block;width:100%;height:26px}
.marks{font-size:11px;color:var(--muted);line-height:1.05;margin:1px 5px 0}
.steps button{min-height:38px;min-width:38px;padding:5px}
#speed{padding-inline:7px;min-height:38px}
.evidence{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.evidence button{display:block;text-align:left;padding:9px 12px 11px;border-radius:11px}
.evidence .count{color:var(--muted);font-weight:560;white-space:nowrap;font-size:12px}
.evidence b{font-weight:700;text-wrap:balance}
.evidence strong{font-size:18px;color:var(--ink);font-weight:760;letter-spacing:-.02em;margin-right:2px}
.evidence [aria-pressed=true] strong{color:var(--tone)}
.blocks{display:grid;grid-template-columns:repeat(18,minmax(0,1fr));gap:3px;margin-top:8px}
.blocks i{height:8px;border-radius:2px;background:var(--tile)}
.blocks .ok{background:#158f82}
:host([data-dark]) .blocks .ok{background:#50cbb3}
.blocks i.here{outline:2px solid var(--ink);outline-offset:1px}
footer{margin-top:12px;gap:15px}
footer p{font-size:12px;line-height:1.45;color:var(--muted);text-wrap:pretty}
#meta{font-weight:640;margin-top:3px}
footer button{flex:none;font-size:12px}
#notes{width:min(692px,calc(100vw - 30px));padding:19px 25px}
#notes h3{font-size:15px;margin:15px 0 4px}
#notes p,#matrix p,.foot{font-size:14px;line-height:1.52;text-wrap:pretty}
.sources{margin-top:17px;font-size:12px;color:var(--muted);line-height:1.6}
.facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-radius:11px;padding:13px;background:var(--wash)}
.facts span,.facts b{display:block}
.facts span{font-size:12px;color:var(--muted)}
.facts b{font-size:20px;font-weight:750;letter-spacing:-.03em}
#matrix{width:min(1104px,calc(100vw - 30px));padding:19px}
#allKey{margin-top:4px;color:var(--muted)}
.eight{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.eight button{display:block;border-radius:10px;padding:5px}
.eight canvas{aspect-ratio:1.6;width:100%;border-radius:6px;background:#122432}
.eight .row{padding:8px 4px 5px;gap:3px;white-space:normal;text-align:left}
.eight small{color:var(--muted);text-align:right}
.foot{margin-top:14px}
#drive button:focus-visible{outline-width:2px}
@media(max-width:1110px){
 #drive{padding:14px}
 .layout{grid-template-columns:minmax(0,1.85fr) minmax(295px,1fr);gap:10px}
 .modes .select button,.modes button{font-size:12px;padding:6px 8px}
 .inspector{gap:7px;padding:10px}
 #cue{font-size:13px}
 #pointsAt,.switch button{font-size:11.5px}
 #kind,#key{font-size:11px}
 #glass{min-height:298px}
 .task button{font-size:12px;padding-inline:9px}
 #drive[data-audit=true] #cue{font-size:13px}
}
@media(max-width:958px){
 .task button{padding:5px 8px;font-size:12px}
 #drive{width:min(807px,calc(100vw - 24px))}
 header{gap:9px;margin-bottom:12px}
 .layout{display:flex;flex-direction:column;gap:10px}
 .stage{gap:8px}
 aside{display:grid;grid-template-columns:1.05fr 1fr;align-items:stretch}
 #photoButton{height:100%;aspect-ratio:auto;min-height:172px}
 .inspector{padding:10px 13px}
 .timing{order:1}
 .evidence{order:2}
 #glass{height:min(42dvh,398px);flex:none}
 #subjectBox span{display:none}
 .modes button{font-size:13px}
 .eight{grid-template-columns:repeat(2,minmax(0,1fr))}
 #matrix{width:min(730px,calc(100vw - 20px))}
}
@media(min-width:959px) and (max-height:775px){
 #drive{padding-block:11px}
 .layout{grid-template-columns:minmax(0,2fr) minmax(301px,.93fr);gap:9px 14px}
 #glass{min-height:266px}
 header{margin-bottom:9px}
 .inspector{gap:6px;padding:7px 11px 9px}
 #photoButton{aspect-ratio:1.86}
 #cue{font-size:13px;min-height:3em}
 .timing{padding-block:6px}
 .evidence button{padding-block:6px 9px}
 footer{margin-top:8px}
}

@media(min-width:666px) and (max-width:786px){
 #subject{max-width:132px}
 .task button{padding-inline:6px}
 h1{font-size:17px}
}
@media(max-width:665px){
 #drive,#matrix,#notes{width:100vw;min-height:100dvh;max-height:100dvh;border-radius:0;border:none;padding:calc(10px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom))}
 header{position:relative;display:grid;grid-template-columns:1fr auto;gap:6px 5px;margin-bottom:7px}
 .headline{display:contents}
 .task{grid-column:1;grid-row:1;margin:0 auto 0 0;gap:1px}
 #drive[data-vision=ready] .brow{display:none}
 .task button{padding:5px 8px;font-size:12px;min-height:31px}
 #drive[data-audit=true] #cue{font-size:12px}
 #drive[data-audit=true] #pointsAt{font-size:10.5px}
 #runs{gap:5px}
 #runs button{padding-inline:7px}
 #runs b{font-size:11.5px;letter-spacing:-.025em}
 #runs .blocks{gap:1px}
 #runs .blocks i{border-radius:1px}
 #runs .row{white-space:normal}
 h1{grid-row:2;grid-column:1/-1;font-size:18px;line-height:1.27;min-height:2.54em;margin:0;display:flex;align-items:center;max-width:460px}
 #subjectBox{grid-row:1;grid-column:2;margin-right:38px}
 #subject{font-size:12px;padding:5px 6px;min-height:34px;max-width:147px}
 .brow{font-size:11px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 header>button{position:absolute;top:0;right:0;width:33px;min-height:34px;height:34px}
 #matrix header,#notes header{display:flex;min-height:36px;padding-right:43px;margin-bottom:11px}
 #notes h2,#matrix h2{font-size:18px}
 .layout,.stage{gap:7px}
 #glass{min-height:199px;height:clamp(202px,31dvh,306px);border-radius:11px}
 #kind{font-size:10.5px;bottom:7px;left:7px;padding:4px 7px}
 #tools{gap:1px;top:6px;right:6px;padding:2px}
 #tools button{min-height:33px;height:33px;width:33px}
 #tools svg{width:17px;height:17px}
 #tag{font-size:10.5px;padding:5px 7px}
 #key{font-size:10px;gap:3px 9px;bottom:6px;left:7px;max-width:calc(100% - 55px);padding:4px 6px}
 #key i{width:7px;height:7px}
 .modes{gap:5px}
 .modes button,.modes .select button{font-size:12px;padding:5px 8px;min-height:32px}
 #heat,#compare{min-height:38px}
 .modes button span,.modes button svg{display:none}
 .modes button::before{content:attr(data-short)}
 .modes .select{flex:auto}
 .modes .select button{flex:1 0 auto}
 aside{border-radius:10px;grid-template-columns:1fr 1fr}
 .inspector{padding:6px 8px;gap:5px}
 .switch #selectCam{font-size:11px;gap:4px;min-height:29px;padding:4px 0}
 #selectCam svg{height:14px;width:14px}
 #status{font-size:10px;padding:4px 5px}
 #pointsAt{text-wrap:pretty;font-size:10.5px}
 #dots{font-size:11px;padding:4px;min-height:28px;white-space:normal}
 #photoButton{min-height:144px}
 .stamp{left:0;top:0;font-size:10px;gap:4px;min-height:21px;padding:4px 5px;border-radius:0 0 6px 0}
 .stamp i{width:5px;height:5px}
 .feedKey{right:0;top:auto;bottom:0;padding:4px;font-size:10px;border-radius:6px 0 0 0}
 #cue{font-size:12px;line-height:1.36;min-height:4.08em;word-break:normal}
 #jump{font-size:11px;min-height:33px;padding:5px;white-space:normal}
 .timing{gap:8px;padding:6px 7px}
 .controls{gap:8px}
 #play{font-size:12px;width:71px;padding:6px 4px;min-height:37px}
 #elapsed{font-size:15px;min-width:58px}
 .elapsed span{font-size:10px}
 .marks{font-size:10px}
 .marks span:nth-child(even){display:none}
 .steps button{display:none}
 #speed{font-size:12px;padding:6px 3px;min-height:37px}
 .evidence{gap:6px}
 .evidence .row{display:block}
 .evidence .count{display:block;font-size:11px;margin-top:1px}
 .evidence button{padding:6px 9px 9px}
 .evidence strong{font-size:16px}
 .evidence b{font-size:11.5px;line-height:1.2}
 .blocks{gap:1px;margin-top:6px}
 .blocks i{height:7px;border-radius:1px}
 .blocks i.here{outline:2px solid var(--ink);outline-offset:0}
 footer{display:block;margin-top:9px}
 footer p{font-size:11px}
 #method{margin-top:8px;width:100%}
 .facts{padding:10px}
 .facts b{font-size:17px}
 .facts span{font-size:11px}
 .eight{gap:6px}
 .eight button{padding:3px}
 .eight .row{font-size:11px}
 .foot,#matrix p{font-size:12px}
}
@media(max-width:390px){
 #drive{padding-inline:9px}
 #drive[data-audit=true] #cue{font-size:11.5px}
 .task button{padding-inline:6px;font-size:11.5px}
 #subject{max-width:130px}
 .modes button,.modes .select button{font-size:11.5px;padding-inline:5px}
 h1{font-size:16px}
 #cue{font-size:11.5px}
 .inspector{padding:5px}
 .switch,.row{gap:3px}
 #dots{font-size:10px}
 #selectCam svg{display:none}
 #heat,#compare{min-width:47px}
 #cameraName{white-space:normal}
 .evidence button{padding-inline:6px}
 .evidence b{font-size:11px}
 .modes .select{gap:0}
 .brow{font-size:10px}
 .steps{gap:2px}
 .controls{gap:5px}
 .layout,.stage{gap:6px}
}
@media(max-width:350px){
 .modes{gap:3px}
 .modes button,.modes .select button{font-size:11px;padding-inline:3px}
 #subject{max-width:104px}
 .task button{padding-inline:4px;font-size:11px}
 #runs button{padding-inline:4px}
 #runs b{font-size:11px}
 #drive[data-audit=true] #pointsAt{font-size:10px}
}
@media(max-device-height:490px) and (orientation:landscape){
 #drive{min-height:100dvh;max-height:100dvh;border-radius:0;width:100vw}
}
@media(prefers-reduced-motion:reduce){button{transition:none}}
`

export const rideStyle=`
.task{min-width:0}
.task button{min-height:34px}
#drive[data-ride=true]{padding:15px;width:min(1480px,calc(100vw - 22px));height:min(936px,calc(100dvh - 22px));overflow:hidden}
#drive[data-ride=true][open]{display:flex;flex-direction:column}
#drive[data-ride=true] header{flex:none;margin-bottom:10px}
#drive[data-ride=true] h1{font-size:20px;letter-spacing:-.034em}
#drive[data-ride=true] .layout{position:relative;min-height:0;flex:1;display:grid;grid-template-rows:minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr);gap:10px}
#drive[data-ride=true] .stage{min-height:0;gap:8px}
#drive[data-ride=true] #glass{flex:1;min-height:0;height:auto}
#drive[data-ride=true] .timing{order:initial;padding:8px 12px;min-height:55px}
#drive[data-ride=true] footer,#drive[data-ride=true] .inspector{display:none}
#drive[data-ride=true] aside{display:block;position:absolute;z-index:5;left:15px;bottom:81px;width:clamp(219px,20vw,302px);box-shadow:0 3px 20px #172e495c;border-color:#fff8}
#drive[data-ride=true] #photoButton{min-height:0;height:auto;aspect-ratio:1.6;display:block}
#drive[data-ride=true] #kind{max-width:42%;left:50%;transform:translateX(-50%);bottom:16px;text-align:center}
#trip,#nearby,#sourcesKey{position:absolute;background:#102334ec;color:white;border:1px solid #ffffff47;box-shadow:0 3px 13px #11344c30}
#trip{top:15px;left:15px;padding:7px 14px 10px;border-radius:14px;pointer-events:none;user-select:none}
#trip .driftGauge{font-size:14px;line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums}
#velocity{min-width:43px;display:inline-block;font-size:35px;letter-spacing:-.04em;font-weight:720}
#trip .reading{display:block;color:#cdeaf8;font-size:10.5px;font-weight:640;padding-top:1px}
#trip .below{font-size:11px;color:#deedf5;letter-spacing:.01em}
.speedline{background:#335262;height:4px;border-radius:4px;overflow:hidden;margin:2px 0 4px}
#pace{display:block;height:100%;transform-origin:left;transform:scaleX(0);background:#67eccd}
#nearby{bottom:15px;right:15px;border-radius:19px;text-align:center;padding:7px 8px 9px}
#nearby b{display:block;font-size:12px;color:#d9edf7;margin-top:2px}
#village{width:clamp(128px,16dvh,175px);aspect-ratio:1;height:auto;cursor:crosshair;touch-action:manipulation}
#sourcesKey{display:flex;align-items:center;flex-wrap:wrap;pointer-events:none;user-select:none;border-radius:10px;bottom:16px;left:50%;transform:translateX(-50%);padding:8px 12px;gap:7px 12px;max-width:44%}
#sourcesKey span{display:flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap}
#sourcesKey i{height:10px;width:10px;border-radius:3px;background:#238c80}
#sourcesKey span:nth-child(2) i{background:#3883f4}
#sourcesKey span:nth-child(3) i{background:#f79b2c}
#survey,#turn,#mapButton{font-weight:670}
@media(min-width:666px) and (max-width:919px){
 .task button{font-size:12px;padding-inline:6px}
 #drive[data-ride=true] h1{font-size:17px}
 #drive .task:not([hidden])+#subjectBox{margin-left:0}
 #drive[data-ride=true] #kind,#drive[data-ride=true] #sourcesKey{max-width:31%;left:54%;font-size:11px}
 #drive[data-ride=true] #sourcesKey span{font-size:11px}
 #drive[data-ride=true] aside{width:198px}
}
@media(max-width:665px){
 .select.task{justify-self:start}
 #drive[data-ride=true]{border-radius:0;max-width:none;height:100dvh;max-height:100dvh;width:100vw;padding:calc(10px + env(safe-area-inset-top)) 9px calc(9px + env(safe-area-inset-bottom))}
 #drive[data-ride=true] h1{display:none}
 #drive[data-ride=true] .layout{gap:7px}
 #drive[data-ride=true] .timing{min-height:50px;padding:5px 7px}
 #drive[data-ride=true] .stage{gap:7px}
 #drive[data-ride=true] header{display:flex;justify-content:space-between;gap:4px}
 #drive[data-ride=true] header .headline{display:none}
 #drive[data-ride=true] .task{margin:0 auto 0 0}
 #drive[data-ride=true] #tools{top:8px;right:7px}
 #drive[data-ride=true] aside{width:44%;left:10px;bottom:72px}
 #drive[data-ride=true] #kind{bottom:144px;left:10px;transform:none;max-width:55%;text-align:left}
 #trip{padding:5px 10px 7px;top:8px;left:8px;border-radius:11px}
 #trip .driftGauge{font-size:12px}
 #velocity{font-size:28px;min-width:35px}
 #trip .below{font-size:10px}
 .speedline{margin-bottom:1px;height:3px}
 #nearby{bottom:10px;right:10px;padding:4px 5px 5px;border-radius:12px}
 #nearby b{font-size:10px}
 #village{width:clamp(86px,26vw,125px)}
 #sourcesKey{left:10px;bottom:144px;transform:none;max-width:74%;padding:5px 7px;gap:4px 8px}
 #sourcesKey span{font-size:10px}
 #sourcesKey i{width:7px;height:7px}
 #drive[data-ride=true] .modes{display:flex;gap:4px}
 #drive[data-ride=true] .modes button{padding-inline:5px;font-size:11.5px}
 #drive[data-ride=true] #survey,#drive[data-ride=true] #turn,#drive[data-ride=true] #mapButton{min-height:36px}
}
@media(max-width:410px){
 .task button{font-size:11px;padding-inline:5px}
 #drive[data-ride=true] .modes button{font-size:11px;padding-inline:4px}
 #drive[data-ride=true] #kind,#drive[data-ride=true] #sourcesKey{bottom:122px}
}
@media(max-width:360px){
 header #subject{max-width:91px}
 .task button{padding-inline:4px;font-size:10.5px}
 #drive[data-ride=true] .modes button{font-size:10.5px;padding-inline:3px}
 #drive[data-ride=true] #kind,#drive[data-ride=true] #sourcesKey{bottom:101px}
}
@media(max-height:660px){
 #drive[data-ride=true]{width:100vw;height:100dvh;border-radius:0;max-height:100dvh;padding-block:7px}
 #drive[data-ride=true] header{margin-bottom:6px}
 #drive[data-ride=true] .brow{display:none}
 #drive[data-ride=true] .layout,#drive[data-ride=true] .stage{gap:5px}
 #drive[data-ride=true] .timing{min-height:42px;padding:4px 8px}
 #drive[data-ride=true] aside{bottom:64px;left:10px}
 #drive[data-ride=true] #tools{top:6px;right:6px}
 #drive[data-ride=true] #tools button{width:30px;height:30px;min-height:30px}
 #village{width:95px}
 #nearby{bottom:9px;right:9px}
}
@media(max-height:510px) and (orientation:landscape){
 #drive[data-ride=true] h1{display:none}
 #drive[data-ride=true] header{display:flex;gap:7px;padding:0 38px 0 0;position:relative}
 #drive[data-ride=true] #subjectBox{margin-left:auto;margin-right:0}
 #drive[data-ride=true] #exit{position:absolute;top:0;right:0}
 #drive[data-ride=true] .task{margin:0}
 #drive[data-ride=true] aside{bottom:63px;left:8px;width:min(22vw,132px)}
 #drive[data-ride=true] aside .feedKey{display:none}
 #drive[data-ride=true] .stamp{font-size:10px;min-height:20px;padding:4px;left:4px;top:4px}
 #drive[data-ride=true] #kind,#drive[data-ride=true] #sourcesKey{display:none}
 #drive[data-ride=true] #trip{left:7px;top:7px;padding:3px 8px}
 #drive[data-ride=true] #trip .below{display:none}
 #drive[data-ride=true] #trip .reading{font-size:10px}
 #drive[data-ride=true] #nearby{right:55px;padding:5px}
 #drive[data-ride=true] #nearby b{display:none}
 #drive[data-ride=true] #village{width:86px}
 #velocity{font-size:22px;min-width:32px}
 #drive[data-ride=true] #tools{gap:1px}
 #drive[data-ride=true] #tools button{min-height:27px;width:27px;height:27px}
}
`
