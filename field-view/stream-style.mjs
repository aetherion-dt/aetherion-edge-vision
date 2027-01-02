export const streamStyle=`
:host{font:14px/1.4 -apple-system,BlinkMacSystemFont,"Pretendard Variable","Noto Sans KR","Hiragino Sans",sans-serif;color:#102c38;
 --base:#f7faf9;--card:#fff;--ink:#112a38;--muted:#476373;--line:#d7e3e4;--a:#00675c;--tint:#e1f5f0;--sky:#195c9d;
 --hot:#a23d11;--warm:#ffeddd;--pos:clamp(13px,1.8vw,24px);letter-spacing:-.012em;word-break:keep-all;overflow-wrap:anywhere}
:host([data-dark]){--base:#0d202d;--card:#162f3e;--ink:#effaff;--muted:#b6cbd5;--line:#344f5b;--a:#7aecd5;--sky:#b4daff;
 --hot:#ffbf89;--warm:#52311c;--tint:#184342;color-scheme:dark}
:host([lang=ja]){word-break:normal}
*{box-sizing:border-box}
[hidden]{display:none!important}
dialog{color:var(--ink);padding:0;width:min(1152px,97vw);border:1px solid var(--line);margin:auto;
 background:var(--base);max-height:97dvh;max-width:100vw;inset:0;position:fixed;border-radius:20px;overflow:auto;overscroll-behavior:contain;
 font-variant-numeric:tabular-nums;outline:none;box-shadow:0 24px 90px #041c2770}
dialog::backdrop{background:#061e30b0;backdrop-filter:blur(6px)}
h2,h3,p{margin:0}
h2{font-size:clamp(19px,2.15vw,24px);line-height:1.28;letter-spacing:-.037em}
h3{font-size:14px}
button,input,select{cursor:pointer;touch-action:manipulation;font:inherit;color:inherit}
button,select{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:4px 10px;
 min-height:34px;font-size:12.5px;font-weight:650;line-height:1.3;letter-spacing:inherit}
button:hover,select:hover{border-color:var(--a)}
button[aria-pressed=true]{background:var(--tint);color:var(--a);border-color:var(--a)}
button:disabled{opacity:.52;cursor:default}
button:focus-visible,input:focus-visible,select:focus-visible,canvas:focus-visible,a:focus-visible{outline:3px solid #478df9;outline-offset:2px}
button.primary{background:#006e63;color:#fff;border-color:#006e63;font-weight:730}
button.primary:hover{background:#00564f}
a{color:var(--a)}
header,.row,footer,.top{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{background:var(--card);padding:15px var(--pos);border-bottom:1px solid var(--line)}
header small{display:block;font-size:11px;font-weight:730;letter-spacing:.095em;color:var(--a);margin-bottom:3px}
#leave,#ret{width:39px;min-width:39px;height:39px;padding:0;border-radius:50%;font:24px/1 system-ui}
.row{gap:5px}
main{padding:12px var(--pos);display:grid;gap:12px}
.bar{display:flex;align-items:center;justify-content:space-between;gap:9px}
.bar strong{color:var(--a)}
.bar span{color:var(--muted);font-size:12px;text-align:right}
.bar b{font-size:12.5px}
#feedFrame{position:relative;overflow:hidden;background:#182d40;border-radius:11px;aspect-ratio:1280/192;margin-top:6px}
canvas{display:block;width:100%;height:100%}
#feedFrame canvas{position:absolute;inset:0}
#pulse{font:600 11px ui-monospace,SFMono-Regular,monospace}
#elapsed{font-size:23px;line-height:1.05;font-weight:750;white-space:nowrap;letter-spacing:-.038em}
.time{display:grid;gap:2px;min-width:97px}
.time small{font-size:11px;color:var(--muted);font-weight:660}
#stage{position:relative;flex:1;min-height:clamp(212px,30dvh,308px);overflow:hidden;background:#112937;border-radius:11px}
#scene,#ink{position:absolute;inset:0}
#scene{touch-action:none;cursor:grab}
#scene:focus-visible{outline-offset:-4px}
#scene:active{cursor:grabbing}
#ink{pointer-events:none}
#reset{position:absolute;right:8px;bottom:8px;min-height:30px;background:#faffffde;color:#163548;border:0}
#mask{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--sky);font-weight:660}
#mask[data-gap]{color:var(--hot)}
#mask:before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor;display:inline-block}
.pair{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(288px,1fr);gap:14px}
.left,.right{display:flex;flex-direction:column;gap:8px;min-width:0}
.tabs{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.tabs button{font-size:12px;padding:5px 10px}
#picks{display:grid;gap:7px;grid-template-rows:repeat(3,minmax(0,1fr));flex:1}
#picks button{display:grid;text-align:left;grid-template-columns:clamp(84px,9.8vw,119px) minmax(0,1fr);
 gap:12px;align-items:stretch;padding:5px;border-radius:12px}
.crop{position:relative;background:#102337;overflow:hidden;border-radius:8px;min-height:54px}
.crop canvas{position:absolute;inset:0}
.result{display:grid;align-content:center;gap:4px}
.result strong{font-size:14px;line-height:1.28}
.result b{font-size:12px;line-height:1.23;font-weight:570;color:var(--muted)}
.result b[data-lost]{color:var(--hot)}
#tips{font-size:12px;line-height:1.37;min-height:2.74em;color:var(--muted)}
#tips em{font-style:normal;font-weight:660;color:var(--a)}
#scrub{display:grid;align-items:center;grid-template-columns:auto 1fr auto;gap:16px;background:var(--card);
 border:1px solid var(--line);padding:11px 16px;border-radius:12px}
#line{--frac:0%;position:relative;height:45px;min-width:0;display:grid;grid-template-rows:1fr 1fr;gap:4px}
#stepRange{margin:0;position:absolute;inset:0;height:100%;width:100%;opacity:.002;touch-action:pan-y;z-index:2}
#line:focus-within{outline:2px solid var(--a);outline-offset:3px}
.rail{display:grid;grid-template-columns:58px 1fr 73px;gap:7px;align-items:center}
.rail>span{position:relative;display:block;height:10px;background:var(--line);border-radius:3px}
.rail canvas{position:absolute;border-radius:3px;inset:0}
.rail .thumb{position:absolute;left:var(--frac);width:2px;top:-4px;bottom:-4px;box-shadow:0 0 0 1px var(--card);background:var(--ink)}
.rail small{font-size:11px;color:var(--muted);font-weight:690;text-align:right}
.rail b{white-space:nowrap;font-size:12px}
#stepRange{left:65px;right:auto;width:calc(100% - 145px);appearance:none;-webkit-appearance:none;background:transparent}
#stepRange::-webkit-slider-thumb{-webkit-appearance:none;width:1px;height:42px}
#stepRange::-moz-range-thumb{width:1px;height:42px}
#run{min-width:94px}
#transport{display:flex;align-items:center;gap:5px}
#transport button,#transport select{min-height:39px}
#back1,#next1{width:34px;font:22px system-ui;padding:0}
footer{border-top:1px solid var(--line);padding:10px var(--pos);line-height:1.35}
footer span{color:var(--muted);font-size:11.5px;flex:1}
footer .row{flex-shrink:0}
#report{padding:var(--pos);display:grid;gap:14px;max-width:860px;margin:auto}
#report p{font-size:14px;color:var(--muted);line-height:1.55}
#report p strong{color:var(--ink)}
table{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed;text-align:right}
th,td{padding:10px 6px;border-bottom:1px solid var(--line)}
th{line-height:1.3;color:var(--a)}
th:first-child,td:first-child{text-align:left}
#nextGap{color:var(--hot);min-width:74px}
#numerical{color:var(--sky)}
#credits{font-size:12px!important}
#spinner{padding:8px 12px;color:var(--a);background:var(--tint);font-size:13px;text-align:center}
@media(min-width:861px) and (max-height:810px){
 header{padding-block:9px}main{padding-block:8px;gap:8px}footer{padding-block:7px}
 #feedFrame{width:min(100%,133dvh);margin:5px auto 0}
 #stage{min-height:200px}
 #scrub{padding-block:6px}.crop{min-height:49px}
}
@media(max-width:860px){
 dialog{width:100%;max-height:100dvh;border-radius:0;border:none}
 header{padding-block:12px}
 main{gap:9px;padding-block:10px}
 .pair{grid-template-columns:minmax(0,1fr)}
 .left,.right{gap:7px}
 .right{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
 #picks{display:grid;grid-template-rows:1fr;grid-template-columns:repeat(3,minmax(0,1fr))}
 #picks button{grid-template-columns:1fr;gap:5px;text-align:center}
 .crop{min-height:clamp(52px,9dvh,89px)}
 .result{gap:2px}.result b{font-size:11.5px}.result strong{font-size:13px}
 #tips{min-height:0}#stage{min-height:clamp(206px,29dvh,345px)}
 #scrub{padding:10px 11px;gap:9px}.rail{grid-template-columns:53px 1fr 59px}
 #stepRange{left:60px;width:calc(100% - 126px)}
 #transport{gap:4px}
}
@media(max-width:620px){
 :host{--pos:11px}header{padding-block:10px}header small{font-size:10px}
 h2{font-size:18px}h3{font-size:12px}
 #leave,#ret{width:34px;height:34px;min-width:34px}
 button,select{font-size:12px;padding:4px 7px;min-height:34px}
 .tabs button{font-size:11.8px;padding:4px 8px}.tabs{gap:3px}
 .bar span,.bar b,#pulse{font-size:10.7px}
 .bar{gap:5px}.pair{gap:7px}main{gap:7px;padding-block:8px}
 #stage{min-height:clamp(148px,23dvh,245px)}
 #pulse{white-space:nowrap}.top{gap:6px}
 #mask{font-size:11px}
 #tips{display:none}
 #feedFrame{border-radius:7px;margin-top:4px}
 #scrub{grid-template-columns:auto 1fr;gap:6px 9px;padding:7px 9px}
 #line{grid-row:2;grid-column:1/-1;height:38px;gap:3px}
 #picks{gap:5px}
 #picks button{padding:3px 3px 6px;gap:5px;border-radius:9px}
 .crop{min-height:clamp(46px,7.1dvh,78px);border-radius:6px}
 .result strong{font-size:12.5px}.result b{font-size:10.5px;min-height:1.3em}
 .result span{display:none}
 #elapsed{font-size:21px}
 .time{min-width:70px}
 #transport{grid-column:2;grid-row:1;justify-content:end}
 #transport button,#transport select{min-height:34px}
 #transport select{min-width:46px;padding:3px}
 #run{min-width:72px}
 footer{display:grid;grid-template-columns:1fr;gap:7px;padding-block:9px}
 footer span{line-height:1.35;font-size:11px}
 footer .row{justify-content:stretch}
 footer .row button{flex:1}
 table{font-size:11px}th,td{padding:8px 2px}#report{gap:10px}#report p{font-size:12.5px}
}
@media(max-width:369px){
 h2{font-size:16px}#run{min-width:56px}#transport button,#transport select{font-size:11.5px}
 .tabs button{padding-inline:6px;font-size:11px}
 #back1,#next1{width:29px}.time{min-width:62px}
 .bar b,.bar span,#pulse{font-size:10px}
 #elapsed{font-size:18px}#stage{min-height:146px}
 #picks .result b{font-size:10px}.result strong{font-size:11px}.crop{min-height:40px}
}
@media (orientation:landscape) and (max-height:560px) and (min-width:560px){
 :host{--pos:10px}
 dialog{width:100%;max-height:100dvh;border-radius:0;border:none}
 h2{font-size:16px;line-height:1.15}
 header{padding-block:4px}
 header>div{display:flex;align-items:baseline;gap:12px}
 header small{letter-spacing:.01em;font-size:10.5px;margin:0}
 #leave,#ret{height:31px;width:31px;min-width:31px;min-height:31px}
 main{grid-template-columns:minmax(0,1.26fr) minmax(0,1fr);grid-template-rows:auto 1fr auto;padding-block:5px;gap:5px 10px}
 .pair{display:contents}
 .left{grid-row:1/3;grid-column:1;gap:4px}
 .right{grid-column:2;grid-row:2;gap:4px}
 main>div:first-child{grid-column:2;grid-row:1}
 #feedFrame{width:100%;margin:3px 0 0;border-radius:6px}
 .bar b,.bar span,#pulse{font-size:10px}
 #stage{min-height:clamp(140px,42dvh,238px);border-radius:9px}
 #tips{display:none}
 #picks{display:grid;grid-template-rows:repeat(3,minmax(0,1fr));grid-template-columns:1fr;gap:3px}
 #picks button{grid-template-columns:clamp(60px,9vw,94px) minmax(0,1fr);gap:7px;text-align:left;
  padding:2px 4px 2px 2px;min-height:31px;border-radius:7px}
 .result{display:flex;align-items:center;justify-content:space-between;gap:3px}
 .result strong{font-size:11.5px;flex-shrink:0}
 .result b{text-align:right;font-size:10.5px}
 .crop{min-height:29px;border-radius:4px}
 .tabs button,#nextGap,#transport button,#transport select,#reset,footer button{min-height:29px;font-size:11.5px;padding:3px 7px}
 #transport #next1,#transport #back1{font-size:18px;padding:0}
 #nextGap{min-width:auto}
 #mask{font-size:10.5px}
 h3{font-size:11.5px}
 #scrub{grid-row:3;grid-column:1/-1;grid-template-columns:74px minmax(0,1fr) auto;gap:8px;padding:5px 9px}
 #line{grid-row:1;grid-column:2;height:32px}
 #transport{grid-row:1;grid-column:3}
 #elapsed{font-size:18px}
 .time{min-width:68px;gap:0}
 .time small{font-size:10px}
 .rail > span{height:8px}
 #run{min-width:74px}
 footer{padding-block:5px;display:flex;align-items:center}
 footer .row button{flex:initial}
 footer span{font-size:10.5px}
}
@media (orientation:landscape) and (max-height:403px) and (min-width:560px){
 #stage{min-height:137px}
 .tabs button,#nextGap,#transport button,#transport select,#reset,footer button{min-height:27px;padding-block:2px}
 .crop{min-height:26px}
 #picks button{min-height:29px}
}
@media (orientation:landscape) and (max-height:560px) and (max-width:730px) and (min-width:560px){
 header small,.result span{display:none}
 main{grid-template-columns:minmax(0,1.18fr) minmax(0,1fr)}
 .tabs button{padding:3px 5px;font-size:10.5px}
 .rail{grid-template-columns:43px minmax(0,1fr) 50px;gap:3px}
 .rail small,.rail b{font-size:10px}
 #stepRange{left:46px;width:calc(100% - 99px)}
 #transport{gap:3px}#transport button,#transport select{padding-inline:5px}
 footer .row button{white-space:nowrap}
 #mask{max-width:54px}
}
@media(prefers-reduced-motion:reduce){*{animation:none;transition:none}}
`
