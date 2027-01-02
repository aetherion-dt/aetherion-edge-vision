import {studyBase} from './study-base.mjs'
export const style=studyBase+`
:host{font-variant-numeric:tabular-nums}
dialog{width:min(1190px,calc(100vw - 28px));padding:19px 22px 16px;text-align:left}
header,footer,.tabs,.asideTop,.asideFoot,.subject,.criterion,.caption,.steps,.ticks{display:flex;align-items:center;gap:8px}
header,.asideTop,.asideFoot,.caption,.ticks,footer{justify-content:space-between}
header{margin-bottom:17px;gap:15px}
.brow{font-size:12px;color:var(--tone);font-weight:740;letter-spacing:.01em}
.brow i{display:inline-block;width:3px;height:3px;border-radius:50%;background:currentColor;margin:0 3px;vertical-align:middle}
h1{font-size:clamp(19px,1.73vw,25px);letter-spacing:-.045em;line-height:1.3;margin-top:3px;text-wrap:balance}
.tabs{background:var(--wash);padding:4px;border-radius:12px;gap:3px;margin-left:auto}
.tabs button{flex:auto;min-height:35px;background:transparent;color:var(--muted);border:1px solid transparent;padding:5px 13px}
.tabs button[aria-pressed=true]{color:var(--tone);background:var(--paper);border-color:var(--line);box-shadow:0 2px 6px #152b3510}
.main{display:grid;grid-template-columns:1.79fr minmax(358px,1fr);gap:15px 20px}
.photo{position:relative;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#142831}
canvas{display:block}
#sky{width:100%;height:100%;position:absolute;inset:0;cursor:crosshair}
[data-mode=drive] #sky{cursor:auto}
.feed{display:flex;gap:6px;align-items:center;position:absolute;top:10px;left:10px;color:#fff;font:650 12px/1.2 ui-monospace,monospace;background:#12202ed9;padding:6px 10px;border-radius:7px;pointer-events:none}
.date{opacity:.87;font-size:11px}
.status{position:absolute;inset:0;background:#132630ed;display:grid;place-content:center;justify-items:center;gap:10px;color:#fff;padding:15px;text-align:center}
progress{accent-color:#5ae5c7;height:7px;width:min(230px,70vw)}
.caption{padding-top:10px;min-height:46px}
.subject,.criterion{gap:12px;font-size:12px}
#sensor,.criterion,#extra,.clock small,.ticks,footer span,#meaning{color:var(--muted)}
.criterion{flex:1}
.criterion input{flex:1;max-width:220px}
input[type=range]{height:34px}
#th{font-size:14px;font-weight:730;color:var(--ink);min-width:25px}
#flag{font-size:12px;white-space:nowrap;flex-shrink:0;background:var(--pale);color:var(--tone);border-radius:7px;padding:5px 9px;font-weight:700}
#flag.warning{background:var(--amber);color:var(--rust)}
aside{display:flex;flex-direction:column;gap:11px;padding:15px 16px 13px;border:1px solid var(--line);border-radius:14px}
h2{font-size:17px;letter-spacing:-.035em}
.unit{color:var(--muted);font-size:12px}
.metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.result{display:flex;gap:9px;align-items:center;padding:8px 9px 8px 7px;border-radius:10px;background:var(--amber);color:var(--rust)}
.result:nth-child(2){background:var(--pale);color:var(--tone)}
.result canvas{flex:none;width:min(39%,63px);height:auto;aspect-ratio:1;border-radius:6px;background:#173447}
.result canvas.empty{visibility:hidden}
.result span,.result b{display:block;white-space:nowrap}
.result span{font-size:12px;font-weight:700}
.result b{font-size:clamp(17px,1.5vw,21px);letter-spacing:-.04em}
#meaning{font-size:12px;margin-top:-4px;text-align:center}
#chart{height:112px;flex:1 1 112px;min-height:82px;width:100%;cursor:crosshair}
#why{font-size:14px;line-height:1.5;min-height:4.5em;color:var(--ink);text-wrap:pretty;word-break:keep-all}
:host(:lang(ja)) #why{word-break:normal}
.asideFoot{min-height:39px;padding-top:9px;border-top:1px solid var(--line)}
#extra{font-size:12px;font-weight:620}
#peak{color:var(--tone);font-size:12px;background:var(--pale);border:0;min-height:32px;padding:6px 9px}
.tape{grid-column:1/-1;background:var(--wash);padding:10px 13px;border-radius:13px;display:grid;gap:13px;align-items:center;grid-template-columns:96px 64px minmax(60px,1fr) auto auto}
.clock{line-height:1.16}
.clock small{display:block;font-size:11px}
#elapsed{font-weight:760;font-size:19px}
.steps{gap:5px}
.tape button,.tape select{min-height:39px}
#inspect{color:var(--tone)}
#time{display:block;width:100%;height:28px}
.ticks{line-height:1.1;font-size:11px;padding:0 4px}
footer{margin-top:14px}
footer strong,footer span{display:block}
footer strong{font-size:14px;margin-bottom:2px}
footer span{font-size:12px}
#notes{width:min(680px,calc(100vw - 24px));padding:20px 25px}
#notes header{margin-bottom:7px}
#notes h2{font-size:20px}
#notes h3{font-size:15px;margin:17px 0 5px}
#notes p{font-size:14px;line-height:1.52;margin:5px 0;text-wrap:pretty}
#notes table{border-collapse:collapse;width:100%;font-size:13px;margin:12px 0}
#notes caption{text-align:left;font-weight:700;padding-bottom:6px}
#notes :is(th,td){padding:8px 5px;text-align:left;border-bottom:1px solid var(--line)}
#notes thead th{background:var(--wash)}
#notes .source{margin:19px 0 0;font-size:12px;color:var(--muted)}
@media(max-width:1100px){
 .main{gap:12px;grid-template-columns:1.6fr minmax(318px,1fr)}
 dialog{padding:15px 16px 13px}
 #sensor{display:none}
 aside{padding:10px;gap:8px}
 .result{padding:6px;gap:6px}
 .result canvas{width:33%}
 .result b{font-size:16px}
 .result span{font-size:11px}
 #chart{flex-basis:88px;height:88px;min-height:70px}
 #why{font-size:13px}
 #extra{font-size:11px}
 .tabs button{padding-inline:8px}
 .tape{gap:8px}
}
@media(max-width:890px){
 dialog{width:min(738px,calc(100vw - 22px))}
 .tabs button{padding-inline:8px;font-size:12px}
 header{gap:7px;margin-bottom:11px}
 .main{grid-template-columns:1fr;gap:10px}
 .caption{padding-top:6px;min-height:41px}
 .tape{grid-row:2;grid-template-columns:85px 54px 1fr auto auto;gap:8px;padding:6px 8px}
 .tape button,.tape select{font-size:12px;padding-inline:8px;min-height:36px}
 #elapsed{font-size:16px}
 aside{display:grid;grid-template-columns:1fr 1fr;gap:7px 16px;align-items:center;padding:12px 13px}
 #meaning{font-size:11px;margin:0}
 #chart{grid-row:1/4;grid-column:2;height:115px;contain:size}
 .asideFoot,#why{grid-column:1/-1}
 #why{min-height:3em}
 .result canvas{width:min(39%,60px)}
 #sensor{display:block}
 #extra{font-size:13px}
}
@media(max-width:665px){
 dialog{width:100vw;min-height:100dvh;max-height:100dvh;border:none;border-radius:0;padding:calc(10px + env(safe-area-inset-top)) 13px calc(13px + env(safe-area-inset-bottom))}
 header{flex-wrap:wrap;margin-bottom:9px;gap:8px}
 header>div:first-child{max-width:calc(100% - 46px)}
 h1{font-size:18px;margin-top:1px}
 .brow{font-size:11px}
 .tabs{width:100%;order:3;padding:3px}
 .tabs button{min-height:34px;font-size:13px}
 .main{gap:8px}
 .photo{border-radius:11px}
 .feed{top:6px;left:6px;font-size:10px;padding:4px 6px;gap:4px}
 .date{font-size:9px}
 #sensor{display:none}
 .steps{display:contents}
 #rate{grid-column:4;grid-row:1}
 #prev,#next{grid-row:2;min-height:34px}
 #prev{grid-column:1}#next{grid-column:2}
 .criterion{gap:6px;font-size:11px}
 .criterion input{min-width:44px}
 .criterion #default{padding-inline:6px;font-size:11px}
 .caption{min-height:40px;padding-top:5px}
 #flag{font-size:11px}
 aside{display:flex;align-items:stretch;gap:7px;padding:10px}
 h2{font-size:15px}
 .result b{font-size:17px}
 .result canvas{width:min(38%,52px)}
 #chart{height:83px;flex:0 0 83px}
 #extra{font-size:11px}
 .asideFoot{padding-top:5px}
 .tape{grid-template-columns:81px 53px minmax(60px,1fr) auto;gap:5px 7px;padding:7px}
 .tape button,.tape select{padding-inline:5px}
 #inspect{grid-column:3/-1;grid-row:2;min-height:34px}
 #time{height:24px}
 .ticks{font-size:10px}
 footer{margin-top:12px;flex-wrap:wrap}
 footer strong{font-size:13px}
 footer span{font-size:11px}
 footer button{width:100%}
 #notes{width:100vw;padding:18px 12px}
 #notes table{font-size:11px}
 #notes :is(th,td){padding:6px 3px;text-wrap:balance}
}
@media(max-width:374px){
 dialog{padding-inline:9px}
 .result{padding-inline:5px}
 .result b{font-size:15px}
 .result span{font-size:10px}
 #inspect{font-size:11px;padding-inline:1px}
 .tabs button{padding-inline:4px;font-size:12px}
 #extra{font-size:10.5px}
 .criterion{gap:4px}
 .criterion span{max-width:68px}
 .date{display:none}
 .tape{padding:6px;grid-template-columns:76px 47px 1fr auto}
}
`
