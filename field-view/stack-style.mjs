export const css=`
:host{all:initial;overflow-wrap:anywhere;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","Apple SD Gothic Neo","Hiragino Kaku Gothic ProN",system-ui,sans-serif;
 --ink:#183342;--sub:#516a79;--weak:#627987;--bg:#fff;--soft:#f0f5f6;--edge:#dbe6e9;--sea:#056f63;--mist:#e3f4ef;
 --a:#168574;--b:#326ccd;--orange:#b05b1f;--before:#789199;--after:#169786;--gain:#0f9681;--floor:#e7eff3;--hair:#9aafb8}
:host([data-dark]){--ink:#ecf7fc;--sub:#bacfd7;--weak:#a2bbc8;--bg:#15252f;--soft:#203743;--edge:#344b56;--sea:#6de2c6;
 --mist:#163e40;--a:#58c9af;--b:#92b4ff;--orange:#f5af66;--before:#8ea5b0;--after:#48c7b2;--gain:#4ed3be;--floor:#0d202c;--hair:#456070}
:host([lang=ja]) h1,:host([lang=ja]) .note{word-break:normal;line-break:strict}
*{box-sizing:border-box;margin:0;letter-spacing:-.012em}
[hidden]{display:none!important}
dialog{margin:auto;background:var(--bg);border:1px solid var(--edge);border-radius:22px;overflow:auto;width:min(1240px,calc(100vw - 38px));
 max-width:none;max-height:calc(100dvh - 24px);color:var(--ink);font-size:14px;line-height:1.45;font-weight:500;
 box-shadow:0 28px 100px #081e3344;padding:clamp(15px,2vw,26px);overscroll-behavior:contain;scrollbar-width:thin}
dialog::backdrop{background:#071c2ea8;backdrop-filter:blur(5px)}
h1{font-size:clamp(20px,2vw,27px);font-weight:750;word-break:keep-all;letter-spacing:-.047em}
h2{font-size:16px;font-weight:720}
a{color:var(--sea);text-decoration:underline;text-underline-offset:2px}
small{font-size:12px;color:var(--sub)}
button{user-select:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;color:inherit;border:0;border-radius:9px;background:none;
 font:inherit;line-height:1.23;font-weight:640;min-height:36px;padding:5px 12px;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--b);outline-offset:2px}
@media(hover:hover){button:hover{background:var(--soft);filter:brightness(.96)}}
header,footer,.row,.top,.spread,.metric,.time,.selectors,.switch,.controls,.line,.head{display:flex;align-items:center}
header,footer,.spread,.head,.metric{justify-content:space-between;gap:10px}
header small{letter-spacing:.03em;color:var(--sea);font-weight:680}
#exit{font-size:23px;font-weight:400;background:var(--soft);border-radius:50%;height:37px;width:37px;flex:none}
#floors{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:17px 0 12px}
#floors button{justify-content:space-between;gap:5px;text-align:left;min-height:53px;border:1px solid var(--edge);border-radius:12px}
#floors strong{font-size:15px;white-space:nowrap}
#floors button[aria-pressed=true]{color:var(--sea);background:var(--mist);border-color:var(--sea);box-shadow:inset 0 0 0 .5px var(--sea)}
#floors button[aria-pressed=true] small{color:var(--sea)}
#floors small{font-weight:550}
#floors i{margin-left:5px;font-style:normal;font-weight:570;color:var(--weak);font-size:11px}
.main{display:grid;grid-template-columns:minmax(0,1.88fr) minmax(325px,1fr);gap:18px}
.main>section{min-width:0}
.viewport{position:relative;border-radius:15px;min-height:clamp(364px,51svh,548px);overflow:hidden;
 background:radial-gradient(ellipse at 50% 20%,var(--soft),var(--floor) 82%)}
#space{width:100%;height:100%;touch-action:none;inset:0;position:absolute;cursor:grab;display:block}
#space:active{cursor:grabbing}
#pins,.top,.caption{position:absolute;inset:0;pointer-events:none}
.top{inset:12px 12px auto 12px;gap:6px;justify-content:space-between}
.caption{inset:auto 12px 12px 12px;display:flex;gap:8px;align-items:center;justify-content:space-between}
.caption small,.top small,.controls,.selectors,.pin{box-shadow:0 2px 8px #09212e1b}
.caption small,.top small{background:var(--bg);padding:5px 8px;border-radius:7px;font-weight:600}
.caption small{display:flex;align-items:center;gap:7px}
.caption i{width:9px;height:9px;border-radius:3px;display:inline-block;background:var(--a)}
.caption i:nth-child(2){background:var(--b)}
.caption i:nth-child(3){background:#e69757}
.selectors,.switch{padding:3px;gap:2px;background:var(--soft);border-radius:10px}
.selectors{background:var(--bg);pointer-events:auto}
.selectors button,.switch button{font-size:12px;padding:7px 11px;min-height:30px;white-space:nowrap;border-radius:7px}
.selectors [aria-pressed=true],.switch [aria-pressed=true]{background:var(--ink);color:var(--bg)}
.controls{position:absolute;right:12px;top:50%;transform:translateY(-50%);flex-direction:column;background:var(--bg);border-radius:10px;overflow:hidden}
.controls button{font-size:20px;width:36px;font-weight:500;border-radius:0}
.controls button+button{border-top:1px solid var(--edge)}
.pin{pointer-events:none;transform:translate(-50%,-100%);position:absolute;background:#163249;color:white;padding:4px 8px;
 font-weight:670;font-size:12px;white-space:nowrap;line-height:1.17;border-radius:6px;min-height:25px}
button.pin{pointer-events:auto;border:1px solid var(--edge);background:var(--bg);color:var(--sub);min-width:40px}
.pin.hot{background:var(--sea);color:var(--bg)}
.pin[data-id=A]{background:#047365}.pin[data-id=B]{background:#285baf}.pin[data-id=target]{background:#a14811;color:white}
aside{display:flex;flex-direction:column;min-width:0;gap:14px;justify-content:center;padding:5px 6px}
#phase{color:var(--sea);background:var(--mist);padding:4px 9px;font-size:12px;border-radius:7px;font-weight:720}
.focus{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 9px;color:var(--sea);font-size:32px;font-weight:750;letter-spacing:-.06em;font-variant-numeric:tabular-nums}
.focus span{letter-spacing:-.05em}.focus span:first-child{color:var(--sub);font-size:.8em}
.focus i{font-style:normal;font-size:.72em;font-weight:500;color:var(--weak)}
#clock{min-width:44px;font-size:14px;font-variant-numeric:tabular-nums}
#angle{font-weight:600;font-size:13px}
#pathTime{font-size:12.5px;color:var(--sub);margin-bottom:2px}
.line{gap:8px;margin-top:6px;font-size:12px;color:var(--sub);min-height:18px}
.line>span{width:54px}
.lane{flex:1;position:relative;height:12px;border-radius:3px;background:var(--soft)}
.lane>i{position:absolute;height:100%;background:var(--before);border-radius:2px}
.lane.new>i{background:var(--after)}
.lane>b{position:absolute;height:calc(100% + 6px);width:2px;top:-3px;left:var(--pos);background:var(--ink);box-shadow:0 0 0 1px var(--bg);border-radius:2px}
.time{gap:10px;margin-top:11px}
.time input{width:20px;flex:1;accent-color:var(--sea);height:34px;cursor:pointer}
#play{background:var(--ink);color:var(--bg);min-height:36px;width:36px;flex:none;border-radius:50%;font-size:14px;letter-spacing:0;padding:0}
.stats{border-block:1px solid var(--edge);padding:9px 0}
.metric{padding:4px 0;color:var(--sub);font-size:13px}
.metric strong{font-size:14px;white-space:nowrap;color:var(--ink);font-variant-numeric:tabular-nums}
.metric .negative{color:var(--orange)}
.note{font-size:13px;color:var(--sub);line-height:1.52;word-break:keep-all}
#open{width:100%;background:var(--sea);color:var(--bg);min-height:44px;font-size:14px}
footer{margin-top:14px;flex-wrap:wrap;row-gap:4px}
footer small{font-size:11.5px;line-height:1.55}
@media(max-width:1000px){
 .main{gap:12px;grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr)}
 #floors button{padding:7px 9px}#floors i{display:none}.top small{display:none}
 aside{gap:11px}
}
@media(max-width:860px) and (min-height:900px){
 .main{display:block}.viewport{min-height:44svh}
 aside{display:grid;grid-template-columns:1fr 1fr;gap:12px 22px;padding:15px 3px 2px}
 .summary{grid-column:1;grid-row:2}.head{grid-column:1;grid-row:1}.chart{grid-column:1;grid-row:3/5}
 .stats{grid-column:2;grid-row:1/3}.note,#open{grid-column:2}
}
@media(max-width:740px){
 dialog{width:calc(100vw - 10px);padding:12px;max-height:calc(100dvh - 10px);border-radius:15px}
 h1{font-size:18px;margin-top:3px;line-height:1.24}header small{font-size:10.5px}
 #exit{width:33px;min-height:33px;height:33px}
 #floors{gap:5px;margin:10px 0 7px}
 #floors button{flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:47px;padding:5px 2px;border-radius:9px}
 #floors button strong{font-size:13px}#floors small{font-size:10px}
 .main{display:block}.viewport{min-height:clamp(220px,34svh,415px);border-radius:11px}
 aside{gap:9px;padding:10px 2px 0;display:flex}
 .summary{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
 .focus{font-size:26px}.focus span:first-child{font-size:20px}#pathTime{font-size:12px;margin:0}
 .selectors button,.switch button{font-size:11.5px;padding:4px 8px;min-height:28px}
 #angle,.metric,.note{font-size:12px}.note{line-height:1.4}.metric strong{font-size:13px}
 .stats{padding:6px 0}.metric{padding:2px 0}
 .controls{right:7px}.controls button{width:30px;min-height:31px;font-size:17px}.top{inset:7px 7px auto}
 .caption{inset:auto 7px 7px;gap:4px}.caption small{font-size:10px;padding:4px 5px;gap:4px}
 .line{margin-top:2px}.lane{height:9px}.time{margin-top:5px}
 .time input{height:28px}.time #play{min-height:31px;width:31px}
 #open{min-height:39px;font-size:13px}footer{margin-top:10px}footer small{font-size:10.5px}
}
@media(max-width:740px) and (min-height:776px){
 aside{gap:7px}.summary{row-gap:3px}.stats{padding:4px 0}footer{margin-top:8px}
}
@media(max-width:360px),(max-width:740px) and (max-height:775px){
 h1{font-size:16px}.viewport{min-height:219px}
 .selectors button,.switch button{font-size:11px;padding-inline:6px}.pin{font-size:10px;min-height:21px;padding:3px 5px}button.pin{min-width:30px}
 #floors button strong{font-size:12px}#floors button small{font-size:9.5px}
 aside{gap:6px}.note{font-size:11.5px}
}
@media(max-height:755px) and (min-width:741px){
 aside{gap:9px}.viewport{min-height:344px}.main{gap:13px}
 header small,footer small{font-size:11px}#floors{margin:11px 0 9px}#floors button{min-height:44px}
 .focus{font-size:27px}.stats{padding:6px 0}footer{margin-top:9px}
}
`
