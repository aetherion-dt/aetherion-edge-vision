export const crossingStyle=`
:host{
 --bg:#f2f6f6;--card:white;--ink:#122f42;--muted:#506675;--line:#d5e1e4;--tint:#e0f5ef;
 --accent:#026c5d;--active:#133345;--inverse:#fff;--orange:#a94316;--warm:#fff2e7;--blue:#285db1;
 --space:clamp(12px,2.4vw,29px);
 font:14px/1.45 -apple-system,BlinkMacSystemFont,"Pretendard Variable","Noto Sans KR","Hiragino Sans",sans-serif;
 letter-spacing:-.01em;word-break:keep-all;overflow-wrap:anywhere;color:var(--ink);text-align:left
}
:host([lang=ja]){word-break:normal;line-break:strict}
:host([data-dark]){
 --bg:#0e1e2c;--card:#182e3e;--ink:#eff8fa;--muted:#adbec8;--line:#314c5e;--tint:#173f42;
 --accent:#6ee4ce;--active:#8ce4d4;--inverse:#122632;--orange:#ffb78c;--warm:#412e25;--blue:#92bdff
}
*{box-sizing:border-box}
[hidden]{display:none!important}
dialog{
 margin:auto;position:fixed;inset:0;padding:0;max-width:100vw;width:min(1172px,96vw);
 max-height:98vh;max-height:98dvh;height:fit-content;border:1px solid var(--line);border-radius:22px;
 color:var(--ink);background:var(--bg);overflow:auto;overscroll-behavior:contain;
 box-shadow:0 24px 90px #03172345;outline:none;
}
dialog::backdrop{background:#0b2030a8;backdrop-filter:blur(7px)}
header,.line,.tags,.tools,.controlRow,.meter,.track,.transport,footer,.case,.steps,#modes,.pair,.label,.mix{display:flex;align-items:center;gap:8px}
header,.line,footer,.tags,.track,.controlRow{justify-content:space-between}
header{padding:20px var(--space) 16px;background:var(--card);border-bottom:1px solid var(--line)}
.small,.sub,.cap,small,.number{font-variant-numeric:tabular-nums}
.cap{font-size:11px;letter-spacing:.12em;font-weight:770;color:var(--accent);display:flex;align-items:center;gap:9px}
.cap::before{content:"";display:inline-block;width:16px;height:12px;transform:skewX(-22deg);
 background:repeating-linear-gradient(90deg,var(--accent) 0 2.45px,transparent 2.45px 4.5px)}
h2,h3,p{margin:0;font-size:inherit;line-height:1.32}
h2{font-size:clamp(19px,2.3vw,26px);letter-spacing:-.045em;margin-top:3px;font-weight:760}
h3{font-size:13px;font-weight:680}
button,select,input{font:inherit;color:inherit;letter-spacing:inherit;cursor:pointer;touch-action:manipulation}
button,select{background:var(--card);border:1px solid var(--line);border-radius:9px;padding:0 12px;min-height:36px;font-weight:650;font-size:13px;line-height:1.24}
button{display:inline-flex;justify-content:center;align-items:center;gap:6px}
button:hover,select:hover{border-color:var(--accent)}
button:focus-visible,select:focus-visible,input:focus-visible,canvas:focus-visible,summary:focus-visible{outline:3px solid #408bff;outline-offset:1px}
#direct{color:var(--accent);background:var(--tint);border:1px solid var(--accent);white-space:nowrap}
header .tools{display:flex;align-items:center;gap:8px;flex-shrink:0}
@media(max-width:600px){header .tools{gap:4px}#direct{padding:5px 8px;font-size:11px}}
button:disabled{cursor:default;opacity:.53}
#exit,#back{font:26px/1 system-ui;width:38px;height:38px;padding:0;border-radius:50%}
main{padding:14px var(--space) 13px;display:grid;gap:13px}
.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.case{min-width:0;justify-content:flex-start;padding:10px 14px;border-radius:12px;gap:11px}
.case b{font-size:14px;text-align:left}
.case span{color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
.case[aria-pressed=true]{color:var(--accent);background:var(--tint);border-color:var(--accent)}
.case[aria-pressed=true] span{color:var(--accent)}
.case strong{font-size:11px;margin-left:auto;color:var(--orange)}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:stretch}
article,.playback{border:1px solid var(--line);background:var(--card);border-radius:16px;min-width:0;overflow:hidden}
article{display:flex;flex-direction:column}
.tags{padding:9px 11px;gap:5px;min-height:49px}
.label{gap:6px;flex-shrink:0;white-space:nowrap}
.label b{color:white;background:#01796c;font-size:12px;width:23px;text-align:center;border-radius:6px;line-height:23px}
.model .label b{background:#2863b4}
.mix,#modes{background:var(--bg);border-radius:8px;gap:0;padding:3px}
.mix button,#modes button{color:var(--muted);background:none;min-height:28px;font-size:12px;padding:0 9px;border:0;border-radius:6px}
.mix button[aria-pressed=true],#modes button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 4px #0b243424}
.view{position:relative;width:100%;height:clamp(178px,min(26vw,37vh),336px);height:clamp(178px,min(26vw,37dvh),336px);overflow:hidden;background:#122632}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#sketch{pointer-events:none}#orbit{cursor:grab}#orbit:active{cursor:grabbing}
#reset{position:absolute;bottom:10px;right:10px;min-height:30px;font-size:12px;opacity:.94;background:#112b40e8;border-color:#ffffff4a;color:white}
.summary{padding:12px 15px;display:grid;gap:4px;align-content:center;flex:1}
.summary strong{font-size:15px;letter-spacing:-.025em;display:block}
.summary small,.sub{font-size:12px;line-height:1.4;color:var(--muted);font-weight:500}
#status[data-lost="true"]{color:var(--orange)}
.meter{gap:10px}
.meter b{font-size:12px;color:var(--accent);white-space:nowrap}
.meter span{position:relative;width:54px;height:6px;background:var(--line);border-radius:8px;overflow:hidden}
.meter i{background:var(--accent);position:absolute;left:0;top:0;bottom:0}
.meter b:nth-of-type(2){color:var(--blue)}#blue{background:var(--blue)}
.playback{padding:12px 15px}
.playback button{min-width:35px;padding:0 9px}
.track{margin-top:8px;color:var(--muted);font-weight:600;gap:13px}
.small{font-size:12px;white-space:nowrap}
#play{background:var(--active);color:var(--inverse);min-width:86px;border-color:var(--active)}
#clock{font-size:23px;letter-spacing:-.04em;line-height:1;font-weight:730}
#end{color:var(--muted);font-weight:500;margin-left:4px;font-size:14px}
select{padding:0 6px;min-width:56px}
#scrub{flex:1;display:grid;align-items:center;position:relative;min-height:31px}
#band{height:13px;background:#26a58e;border-radius:4px;overflow:hidden;position:absolute;left:8px;right:8px}
#band i{position:absolute;height:100%;background:#f17f44;min-width:3px}
input{width:100%;margin:0;position:relative;appearance:none;-webkit-appearance:none;accent-color:var(--active);background:transparent;height:32px;min-width:0}
input::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:16px;height:25px;background:var(--active);border:2px solid var(--card);box-shadow:0 1px 4px #19334644;border-radius:6px}
input::-moz-range-thumb{width:13px;height:21px;border:2px solid var(--card);background:var(--active);border-radius:6px}
#stepsLabel{font-size:11px;color:var(--muted);white-space:nowrap}
.footLink{border:0;color:var(--accent);background:transparent;padding:0 4px}
footer{padding:0 var(--space) 13px;gap:12px;flex-wrap:wrap}
footer small,footer a{color:var(--muted);font-size:11px;overflow-wrap:anywhere;line-height:1.45}
footer small{max-width:73ch}
#methods{padding:var(--space);max-width:60rem;margin:auto}
#methods h3{font-size:17px;margin-top:19px;margin-bottom:6px}
#methods p{font-size:14.5px;line-height:1.65;color:var(--muted)}
#methods a{color:var(--accent)}
table{width:100%;border-spacing:0;table-layout:fixed;text-align:right;font-variant-numeric:tabular-nums;font-size:13px;margin:15px 0}
td,th{padding:9px 6px;border-bottom:1px solid var(--line)}
td:first-child,th:first-child{text-align:left;width:26%}
.cut{border-top:1px solid var(--line);padding-top:14px}
.key{display:inline-block;width:9px;height:9px;background:#ed7e3c;border-radius:3px;margin:0 6px}
@media(max-width:970px){
 .case{padding:9px 12px;gap:8px}
 .case b{font-size:13px}
 .mix button,#modes button{padding:0 6px}
 .tags{padding:7px 8px}
 #stepsLabel{display:none}
 .meter{gap:7px}.meter span{width:40px}
 .summary{padding:9px 11px}
 .summary strong{font-size:14px}
 .meter b{font-size:11.5px}
}
@media(max-width:760px){
 dialog{max-width:100vw;width:100vw;height:100vh;height:100dvh;max-height:100dvh;border:0;border-radius:0}
 header{padding:10px var(--space)}
 main{padding:9px var(--space);gap:9px}
 .cap{font-size:10px}.case{display:grid;grid-template-columns:1fr;text-align:left;gap:2px;padding:7px 8px}
 .case b{font-size:12.5px}.case span{font-size:11px}.case strong{display:none}
 .pair{gap:8px}
 .label{font-size:12px}
 .label b{font-size:11px;width:20px;line-height:21px}
 .mix button,#modes button{font-size:11.5px;min-height:28px}
 .tags{min-height:38px;padding:5px 8px}
 .summary{padding:7px 10px;gap:2px}
 .summary small,.sub{font-size:11.5px}
 .summary strong{font-size:13px}
 .playback{padding:8px 10px}.transport{gap:4px}
 #clock{font-size:19px}#end{font-size:12px}
 .track{gap:6px;margin-top:4px}.small{font-size:11px}
 .clock{white-space:nowrap}
 #play{min-width:66px}
 button,select{font-size:12px;min-height:34px}
 .playback button{min-width:29px;padding:0 5px}
 footer{padding-bottom:max(12px,env(safe-area-inset-bottom));gap:2px}
 footer small{font-size:10px}
}
@media(max-width:700px) and (orientation:portrait),(max-width:585px){
 .pair{grid-template-columns:1fr;gap:8px}
 .view{height:clamp(122px,min(53vw,calc((100vh - 489px)*.5)),262px);height:clamp(122px,min(53vw,calc((100dvh - 489px)*.5)),262px)}
 article,.playback{border-radius:13px}
 .tags{min-height:36px;padding:4px 9px}
 .summary{min-height:52px}
 .meter span{width:50px}
 .track{display:grid;grid-template-columns:1fr auto;gap:5px}
 .track .sub{display:none}
 #readout{display:none}
 footer{justify-content:center;gap:5px}
 footer .tools{width:100%;justify-content:space-between;order:-1}
}
@media(max-width:600px) and (max-height:768px){
 .cap{display:none}header{padding-block:6px}main{gap:6px;padding-block:6px}
 .summary{min-height:46px;padding-block:5px}
 .tags{min-height:33px;padding-block:2px}
 .pair{gap:5px}
 .case{padding:5px 7px}.transport button{font-size:11px}
 #exit{width:31px;height:31px;min-height:31px}
}
@media(max-width:365px){
 :host{--space:8px}
 .label{font-size:11px}
 .meter span{width:39px}
 .transport select{min-width:47px;padding:0 1px}
 .case b{font-size:12px}
 .case span{font-size:10px}
 .mix button,#modes button{padding:0 5px}
 #play{min-width:45px}
 h2{font-size:16px}#clock{font-size:17px}
 #end{font-size:11px}
}
@media(max-height:720px) and (min-width:700px){
 .cap{display:none}header{padding:9px var(--space)}h2{font-size:21px}
 main{padding-block:9px;gap:8px}
 .playback{padding:8px 14px}.track{margin-top:1px}
 .view{height:clamp(143px,min(25vw,33dvh),273px)}
 .summary{padding:8px 12px}
 footer{padding-bottom:7px}
}
@media(max-height:540px) and (min-width:586px){
 dialog{width:100vw;height:100dvh;max-height:100dvh;border-radius:0;border:0}
 :host{--space:10px}
 .cap,#readout,.summary small,.case strong,#stepsLabel,footer small{display:none}
 header{padding:3px var(--space)}
 h2{font-size:17px;margin:0}
 #exit{min-height:31px;width:31px;height:31px}
 main{padding-block:6px;gap:5px}
 .case{display:flex;gap:6px;align-items:center;min-height:31px;padding:0 7px}
 .case b,.case span{font-size:11px}
 .tags{min-height:32px;padding:2px 7px}
 .label{font-size:11.5px}
 .mix button,#modes button{min-height:23px;padding:0 5px;font-size:11px}
 .view{height:clamp(110px,37dvh,198px)}
 .summary{padding:5px 9px}
 .summary strong{font-size:12px}
 .playback{display:flex;align-items:center;gap:11px;padding:6px 10px}
 .track{flex:1;margin:0}.track .sub,.track .small{display:none}
 .transport button,.transport select{min-height:32px}
 footer{justify-content:end;padding:0 var(--space)}
 .pair{grid-template-columns:1fr 1fr}
}
`
