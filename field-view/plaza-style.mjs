export const rules=`
:host{all:initial;--ink:#112b38;--sub:#536b77;--muted:#728796;--bg:white;--pane:#f1f5f6;--edge:#d5e1e5;--sea:#087563;
--mint:#e0f3ed;--go:#076e60;--btn:#fff;--blue:#2b5cc8;--faint:#e8eef8;--alert:#ac4a1d;--warm:#fff1e3;--sky:#ecf2f4;
font: 14px/1.45 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","Apple SD Gothic Neo",system-ui,sans-serif;
font-variant-numeric:tabular-nums;font-feature-settings:'tnum';color-scheme:light}
:host([data-dark]){--ink:#e9f5fc;--sub:#b5c9d5;--muted:#92aabe;--bg:#11212d;--pane:#1c3241;--edge:#334a59;
--sea:#69e1c3;--mint:#143f40;--go:#8ce7d0;--btn:#0d302b;--blue:#93b7ff;--faint:#23354c;--alert:#ffac78;
--warm:#412d25;--sky:#172c3b;color-scheme:dark}
*{box-sizing:border-box;margin:0}
[hidden]{display:none!important}
dialog{background:var(--bg);color:var(--ink);margin:auto;max-width:none;max-height:calc(100dvh - 28px);width:min(1296px,calc(100vw - 32px));border-radius:20px;
border:1px solid var(--edge);box-shadow:0 12px 74px #09283a32;padding:clamp(15px,1.6vw,25px);
overflow:auto;overscroll-behavior:contain;letter-spacing:-.01em;line-height:1.38;word-break:keep-all;overflow-wrap:anywhere}
:host([lang=ja]) dialog{word-break:normal;line-break:strict}
dialog::backdrop{background:#071b2aaa;backdrop-filter:blur(6px)}
button,summary,input{color:inherit;font:inherit;cursor:pointer;touch-action:manipulation;letter-spacing:inherit}
button{border:none;background:none;display:inline-flex;align-items:center;justify-content:center;min-height:35px;
padding:6px 11px;border-radius:9px;font-size:13px;font-weight:650;gap:5px;line-height:1.22;-webkit-tap-highlight-color:transparent}
a{color:var(--sea);text-decoration-thickness:1px;text-underline-offset:3px}
button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible,canvas:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
button:disabled{opacity:.46;cursor:default}
@media(hover:hover){button:not(:disabled):hover{background:var(--edge);filter:brightness(.97)}}
header,.between,.time,.strip,.pill,.tabs,.tools,.heading,.head,.status,footer,.quant,.pair,.track,.titlebar{display:flex;align-items:center}
header,.between,footer,.head,.quant,.status,.titlebar{justify-content:space-between;gap:10px}
h1{font-size:clamp(19px,1.68vw,24px);letter-spacing:-.045em;line-height:1.33;font-weight:735}
header{gap:14px;margin-bottom:15px}
header>div:first-child{flex:auto}
#close{font-size:24px;border-radius:50%;width:36px;height:36px;font-weight:400;flex:none;background:var(--pane)}
.kicker,.head b{font-weight:660;letter-spacing:.01em;color:var(--sea);font-size:12px;line-height:1.28}
.kicker{margin-bottom:4px}
.tabs{gap:2px;background:var(--pane);border-radius:11px;padding:3px}
.tabs button{color:var(--sub)}
button[aria-pressed=true],.tabs button[aria-pressed=true]{color:var(--sea);background:var(--mint)}
.tabs button[aria-pressed=true]{background:var(--bg);box-shadow:0 1px 5px #15334616}
#choose{flex:none}
#robot small{white-space:nowrap}
#gesture{flex:1.6;text-align:center}
h1:focus{outline:none}
@media(max-width:940px){#gesture{display:none}}
#robot small{font-size:10px;border-radius:4px;padding:2px 4px;background:var(--faint);color:var(--blue)}
#choose #robot[aria-pressed=true]{color:var(--blue)}
.panels{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}
.stage{min-width:0;position:relative;border:1px solid var(--edge);border-radius:13px;overflow:hidden;isolation:isolate}
.head{min-height:43px;padding:5px 9px 5px 13px;gap:6px}
.head b{color:var(--ink);font-size:13px;line-height:1.2}
.head small{color:var(--sub);font-size:11px;margin-left:7px}
.head .tabs{background:none;gap:3px;padding:0}
.head button,#crop{min-height:32px;padding:4px 8px;font-size:12px}
.head button[aria-pressed=true]{background:var(--mint);box-shadow:none}
#picked{font-weight:620;color:var(--sea);font-size:12px}
#crop{margin-left:auto;color:var(--sea);flex:none}
.screen{position:relative;aspect-ratio:16/9;background:var(--sky);overflow:hidden;isolation:isolate}
#filmPane{background:#152732}
.screen canvas{display:block;width:100%;height:100%;position:absolute;inset:0}
#raster{cursor:crosshair;touch-action:manipulation}
#spatial{cursor:grab;touch-action:none;outline-offset:-3px}
#spatial:active{cursor:grabbing}
.pin{position:absolute;border-radius:6px;pointer-events:none;padding:3px 7px;background:#084d42ee;color:white;font-size:11px;font-weight:740;
line-height:1.3;transform:translate(-50%,-100%) translateY(-14px);box-shadow:0 1px 4px #10203022;white-space:nowrap;z-index:1}
.pin:after{content:'';position:absolute;left:50%;top:100%;height:14px;width:2px;background:inherit;transform:translateX(-50%)}
.pin.blue{background:#244fbe}
.pin.pick{background:#934178}
.tools{position:absolute;right:10px;bottom:9px;flex-direction:column;gap:1px;background:color-mix(in srgb,var(--bg) 93%, transparent);
color:var(--ink);border:1px solid var(--edge);border-radius:10px;box-shadow:0 1px 12px #19344213;overflow:hidden;z-index:2}
.tools button{font-size:18px;font-weight:560;line-height:1;min-width:34px;min-height:33px;padding:0}
#notSeen,#surveyInfo,#notice{position:absolute;bottom:10px;left:10px;color:white;font-weight:660;
border-radius:7px;background:#102131de;font-size:12px;line-height:1.35;padding:6px 10px;max-width:calc(100% - 73px);pointer-events:none}
#notSeen{background:#7f371df2}
#notice{background:#264baedb}
.quant{height:66px;padding:9px 14px;gap:14px}
.value{display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:10px;min-width:0}
.value span{font-size:12px;color:var(--sub);line-height:1.22}
.value strong{font-size:clamp(17px,1.75vw,23px);line-height:1.2;white-space:nowrap;letter-spacing:-.026em}
#vRight{color:var(--sea)}
.graph{display:block;width:clamp(70px,12vw,174px);height:37px;min-width:0;flex-shrink:1}
.time{gap:13px;margin:11px 0 8px}
#toggle,.alt{background:var(--go);color:var(--btn);flex:none}
#toggle{min-height:42px;min-width:80px}
#toggle:hover,.alt:hover{background:var(--go)}
.time #clock{font-size:16px;letter-spacing:-.012em;font-weight:720;line-height:1.2;min-width:64px;white-space:nowrap}
.time #clock small{display:block;color:var(--sub);font-size:11px;font-weight:600;margin-top:2px}
.time .tabs button{padding:0 9px;font-size:15px;min-height:33px;min-width:32px}
.line{position:relative;flex:1;height:44px}
.line .track{position:absolute;width:calc(100% - 12px);left:6px;top:12px;bottom:12px;border-radius:5px;overflow:hidden;
background:repeating-linear-gradient(140deg,var(--pane),var(--pane) 4px,var(--edge) 4px,var(--edge) 6px)}
.track span{height:100%;position:absolute;background:color-mix(in srgb,var(--sea) 67%,var(--bg))}
.track span.type2{background:color-mix(in srgb,var(--blue) 74%,var(--bg))}
.track span.type3{background:color-mix(in srgb,var(--alert) 73%,var(--bg))}
#cursor{position:absolute;left:0;top:5px;bottom:5px;width:3px;background:var(--ink);border-radius:2px;box-shadow:0 0 0 1px var(--bg);transform:translateX(-50%);z-index:1;pointer-events:none}
input[type=range]{position:absolute;-webkit-appearance:none;appearance:none;opacity:.001;top:0;width:100%;height:44px;z-index:2;touch-action:pan-y;cursor:ew-resize}
input::-webkit-slider-thumb{appearance:none;width:12px;height:34px}
.line:focus-within{outline:2px solid var(--sea);outline-offset:2px;border-radius:6px}
.status{border-radius:12px;background:var(--pane);padding:11px 13px;min-height:74px;gap:18px}
.status[data-tone=gap]{background:var(--warm)}
.status[data-tone=gap] #call{color:var(--alert)}
.status[data-tone=b]{background:var(--faint)}
.status[data-tone=b] #call{color:var(--blue)}
#call{font-size:14px;color:var(--sea);font-weight:720;margin-bottom:3px}
#detail{font-size:13px;line-height:1.45;color:var(--sub)}
#jump,#drive{display:flex;align-items:center;gap:5px;flex:none}
#jump button,#drive button{background:var(--bg);border:1px solid var(--edge);padding:7px 11px}
#jump button:first-child,#drive button[aria-pressed=true]{color:var(--btn);background:var(--go);border-color:var(--go)}
footer{gap:12px;align-items:flex-start;font-size:11px;margin-top:13px;line-height:1.4;color:var(--sub)}
#citation{flex:0 0 auto}
#panel{flex:1;min-width:0}
#panel[open]{font-size:13px}
summary{font-weight:650;font-size:12px;color:var(--sea)}
details section{margin-top:12px;display:grid;gap:9px}
h3{font-size:13px;color:var(--ink)}
.meta{margin-top:6px}
#pointLine{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:10px;border:1px solid #b45491;
color:var(--ink);border-radius:10px;padding:4px 10px 4px 14px;font-size:13px}
#pointLine button{color:#bc4a8f;flex:none}
#legend{display:flex;gap:10px;align-items:center;justify-content:flex-start;font-size:11px;color:var(--sub);margin-top:8px;flex-wrap:wrap}
#legend span{display:inline-flex;gap:5px;align-items:center}
#legend i{width:9px;height:9px;border-radius:3px}
#legend #rig{margin-left:auto}
@media(max-width:1070px){
  #choose button{padding:6px 9px}
  h1{font-size:18px}
  .status{gap:10px}
  .value{display:flex;flex-direction:column;gap:1px}
  .value strong{font-size:18px}
  .value span{font-size:11px}
  #jump button,#drive button{font-size:12px}
  #jump,#drive{flex-wrap:wrap;justify-content:flex-end;flex:0 0 auto}
  #sourceHead small{display:none}
}
@media(max-width:940px){
  header{display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:10px}
  #choose{grid-row:2;grid-column:span 2}
  #choose button{flex:1}
  .status{display:grid;min-height:108px}
  #jump,#drive{justify-content:flex-start}
  #jump button,#drive button{flex:1;min-height:38px}
  .head b{font-size:12px}
  .head button{font-size:11px;padding:6px}
  .panels{gap:10px}
  .quant{height:61px;padding:7px 10px}
  .tools{bottom:6px;right:6px}
  .tools button{min-width:31px;min-height:31px}
  .kicker{font-size:11px}
}
@media(max-width:730px) and (min-width:641px){
  .head{padding:5px}
  .head .tabs{gap:1px}
  #sceneHead{font-size:0}
  #sceneHead:before{content:'3D';font-size:12px}
  #choose button{min-height:38px}
  #rig{width:100%;font-size:10px}
}
@media(max-width:640px){
  dialog{width:100vw;max-height:100dvh;padding:12px max(12px,env(safe-area-inset-left)) max(14px,env(safe-area-inset-bottom));border:0;border-radius:0}
  .kicker{letter-spacing:0;font-size:10px;margin-bottom:2px}
  h1{font-size:16px;line-height:1.22}
  header{gap:7px;margin-bottom:9px}
  #choose{gap:0}
  #choose button{font-size:11px;padding:6px;min-height:33px}
  #robot small{font-size:9px;padding:2px 3px}
  #choose #robot{flex:1.27;gap:4px}
  .screen#modelPane{max-height:clamp(128px,calc(100dvh - 565px),56.25vw);width:100%;aspect-ratio:unset;height:calc(56.25vw - 15px)}
  #choose button{line-height:1.14}
  #choose #robot small{flex-shrink:0}
  .panels{grid-template-columns:minmax(0,1fr);gap:7px}
  .stage{border-radius:10px;display:grid;grid-template-columns:1fr auto;align-items:center}
  .screen{grid-column:1/-1;grid-row:2;max-height:unset}
  .head{grid-column:1;gap:2px;min-height:37px;padding:2px 0 2px 8px;justify-content:flex-start}
  #sceneHead{display:none}
  .head .tabs{gap:0}
  .head button,#crop{font-size:11px;padding:5px 6px;min-height:30px}
  #crop{margin-left:2px;padding:4px 5px}
  .quant{grid-column:2;grid-row:1;gap:5px;height:auto;padding:2px 8px 2px 0}
  .value{flex-direction:row;align-items:baseline;gap:5px}
  .value span{font-size:10px}
  .value strong{font-size:14px}
  .graph{display:none}
  #notSeen,#surveyInfo,#notice{font-size:11px;padding:4px 8px;bottom:6px;left:6px}
  #close{font-size:21px;height:33px;width:33px}
  .time{margin:4px 0;gap:8px}
  .time #clock{min-width:48px;font-size:14px}
  .time #clock small{font-size:9px}
  #toggle{font-size:12px;min-width:49px;min-height:38px}
  .time .tabs{gap:0;padding:2px}
  .time .tabs button{min-width:28px;padding:0 5px}
  .status{padding:9px 10px;min-height:110px;gap:6px}
  #call{font-size:13px;margin:0 0 2px}
  #detail{font-size:12px}
  #jump,#drive{flex-wrap:nowrap}
  #jump button,#drive button{font-size:11px;padding:6px 4px}
  footer{flex-wrap:wrap;font-size:10px;gap:6px}
  #panel{flex-basis:100%}
  #legend{gap:5px 9px;margin-top:6px;font-size:10px}
  #legend #rig{margin:0;width:100%}
}
@media(max-width:382px){
  #choose button{font-size:10.5px;padding:4px 3px}
  .value span{display:none}
  #choose #robot{flex:1.4}
  #choose #robot small{display:none}
  .screen#modelPane{max-height:clamp(127px,calc(100dvh - 552px),56.25vw)}
  .head button{font-size:10px}
  #detail{font-size:11px}
  .time{gap:5px}
  .tools button{min-height:29px}
  h1{font-size:15px}
}
@media(max-height:650px) and (min-width:641px){
  dialog{padding:11px 15px;max-height:100dvh}
  .head{min-height:35px;padding:2px 6px}
  header{margin-bottom:9px}
  .time{margin:4px 0}
  .quant{height:42px;padding:3px 10px}
  .quant .value{flex-direction:row;align-items:baseline;gap:6px}
  .quant .value strong{font-size:16px}
  .quant .graph{height:28px}
  .status{padding:8px 10px;min-height:59px;gap:6px}
  .status[data-tone]{display:flex}
  #jump,#drive{flex:0 0 42%}
  footer{margin-top:6px}
}

@media (min-width:941px) and (max-height:790px){
  dialog{max-height:calc(100dvh - 12px);padding:12px 16px}
  header{margin-bottom:9px}
  .status{padding:7px 12px;min-height:60px}
  .head{min-height:38px;padding:3px 8px}
  .quant{height:48px}
  .graph{height:32px}
  .time{margin:5px 0}
  footer{margin-top:8px}
}
@media(max-width:640px) and (max-height:800px){
  .status{min-height:104px}
  header{margin-bottom:6px}
  #legend{margin-top:3px;gap:1px 7px}
  #legend #rig{margin-left:auto;width:auto}
  .screen#modelPane{max-height:clamp(131px,calc(100dvh - 594px),56.25vw)}
  .time{margin:1px 0}
  .head{min-height:33px}
  .value span{font-size:9.6px}
  #detail{font-size:11.5px}
}
@media(min-width:550px) and (max-height:510px) and (orientation:landscape) {
  dialog{width:100vw;max-height:100dvh;padding:4px max(9px,env(safe-area-inset-left)) 6px;border:0;border-radius:0}
  .kicker,.graph,.head small,#sourceHead small,#gesture,#rig{display:none!important}
  header{display:flex;min-height:35px;gap:10px;margin-bottom:4px}
  h1{font-size:14px;line-height:1.15;letter-spacing:-.03em}
  #choose{gap:1px;flex:0 0 auto;padding:2px}
  #choose button{font-size:11px;min-height:30px;padding:4px 8px;flex:none}
  #choose #robot{flex:none}
  #close{width:29px;height:29px;min-height:29px;font-size:20px}
  .panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
  .stage{display:grid;grid-template-columns:1fr auto;align-items:center;border-radius:10px}
  .head{grid-row:1;grid-column:1;min-height:32px;padding:1px 4px;gap:2px;justify-content:flex-start}
  .head button,#crop{font-size:11px;min-height:28px;padding:4px 5px;margin-left:1px}
  .head .tabs{gap:0}
  .quant{grid-row:1;grid-column:2;padding:0 8px 0 1px;height:30px}
  .quant .value{display:flex;flex-direction:row;align-items:baseline;gap:4px}
  .quant .value strong{font-size:14px}
  .quant .value span{font-size:10px}
  #sceneHead{display:none}
  .screen,.screen#modelPane{grid-row:2;grid-column:1/-1;width:100%;max-height:none;aspect-ratio:auto;height:min(calc(28vw - 10px),max(117px,calc(100dvh - 202px)))}
  #raster{max-width:max(208px,calc((100dvh - 202px)*16/9));margin:auto}
  #legend{font-size:10px;line-height:1;margin-top:4px;gap:7px}
  #notSeen,#surveyInfo,#notice{font-size:10px;bottom:5px;left:5px;padding:3px 5px}
  .time{margin:1px 0;gap:7px}
  .line,.time,input[type=range]{height:38px}
  .line .track{top:10px;bottom:10px}
  #toggle,.time .tabs button{min-height:31px;font-size:12px}
  .time #clock{font-size:12px}
  .time #clock small{font-size:9px}
  .status,.status[data-tone]{padding:5px 9px;display:flex;min-height:57px;gap:5px}
  #jump,#drive{gap:4px;flex:0 0 auto;flex-wrap:nowrap}
  #jump button,#drive button{font-size:11px;padding:5px 7px;min-height:31px;flex:none}
  #call{font-size:12px;line-height:1.18;margin-bottom:2px}
  #detail{font-size:10.5px;line-height:1.22}
  .tools{right:5px;bottom:5px}
  .tools button{min-width:29px;min-height:29px}
  footer{margin-top:5px;font-size:10px;flex-wrap:nowrap}
  #panel{flex-basis:auto}
  .pin{font-size:10px}
}
@media (min-width:550px) and (max-width:740px) and (max-height:510px) {
  .quant .value span,#robot small{display:none}
  #choose button{padding:4px 6px;font-size:10.5px}
  h1{font-size:12px}
  #jump button,#drive button{font-size:10px;padding:4px 6px}
}

`
