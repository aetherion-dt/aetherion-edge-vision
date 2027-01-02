export const lensCSS=`
:host{--bg:#f2f6f6;--ink:#112f40;--cap:#526977;--tile:#fff;--line:#d3e0e3;--wash:#e3f4f0;
 --a:#006e60;--z:#2455b1;--t:#a34a14;--warn:#ac4312;--pill:#102f40;--inverse:white;
 --space:clamp(12px,2vw,26px);--r:14px;
 text-align:left;word-break:keep-all;overflow-wrap:anywhere;
 font:14px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI","Apple SD Gothic Neo","Hiragino Sans",sans-serif;
 letter-spacing:-.014em}
:host([lang=ja]){word-break:normal;line-break:strict}
:host([data-dark]){--bg:#0d1b27;--ink:#eef6fb;--cap:#b6c9d0;--tile:#172b3b;--line:#344b5c;--wash:#173f40;
 --a:#70e3c5;--z:#a9c2ff;--t:#ffbb76;--warn:#ffad6b;--pill:#a9f3e3;--inverse:#12303d;color-scheme:dark}
*{box-sizing:border-box}
[hidden]{display:none!important}
dialog{color:var(--ink);background:var(--bg);padding:0;width:min(1270px,97vw);max-width:none;
 height:fit-content;max-height:97vh;max-height:97dvh;outline:0;margin:auto;inset:0;position:fixed;
 overscroll-behavior:contain;overflow:auto;border-radius:20px;border:1px solid var(--line);box-shadow:0 27px 80px #05182155}
dialog::backdrop{background:#102131aa;backdrop-filter:blur(7px)}
h1,h2,h3,p{margin:0;padding:0}
h1{font-size:clamp(21px,2vw,27px);letter-spacing:-.045em;font-weight:770;line-height:1.3}
h2{font-size:15px;line-height:1.28;letter-spacing:-.018em}
h3{font-size:17px;margin-top:18px}
small{font-size:12px;line-height:1.4;color:var(--cap)}
button,select,input{font:inherit;letter-spacing:inherit;color:inherit;cursor:pointer;min-width:0;accent-color:var(--a);touch-action:manipulation}
button,select{display:inline-flex;align-items:center;justify-content:center;color:var(--ink);background:var(--tile);font-size:13px;
 min-height:35px;padding:6px 12px;font-weight:680;border:1px solid var(--line);border-radius:9px;white-space:nowrap;gap:5px}
select{display:block;min-width:62px;padding-inline:6px;color:var(--ink)}
button:is(:hover,:focus-visible):enabled{border-color:var(--a);color:var(--a)}
button[aria-pressed=true],button.primary{color:var(--inverse);border-color:var(--pill);background:var(--pill)}
button[aria-pressed=true]:is(:focus-visible,:hover):enabled,button.primary:is(:focus-visible,:hover):enabled{color:var(--inverse)}
button:disabled{opacity:.48;cursor:auto}
:focus-visible{outline:3px solid var(--a);outline-offset:2px}
a{color:inherit;text-underline-offset:2px}
span,b,output,small,button{font-variant-numeric:tabular-nums}
header,nav,.legend,.header,.state,.options,.pair,.steps,.status,.side,.mini,footer,.tools,.reason,.choice,.path,.key,.stamp,.data,.stat,.bench{display:flex;align-items:center;gap:8px}
header,.header,.status,footer,.path,.stat,.reason{justify-content:space-between}
header{padding:16px var(--space);background:var(--tile);border-bottom:1px solid var(--line)}
.brand{font-size:11.5px;color:var(--a);letter-spacing:.09em;font-weight:770;margin-bottom:3px;display:flex;align-items:center;gap:9px}
.brand:before{content:"";width:22px;height:11px;background:linear-gradient(90deg,var(--a) 28%,transparent 28% 36%,var(--z) 36% 64%,transparent 64% 72%,var(--t) 72%);border-radius:3px}
nav{margin-left:auto;gap:6px}
#exit{width:38px;height:38px;font-size:23px;padding:0;background:var(--bg);border-radius:50%;color:var(--cap);margin-left:10px;flex:none}
main{padding:13px var(--space) 0}
.pair{align-items:stretch;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
article,.reason,.steps,.path{border:1px solid var(--line);border-radius:var(--r);background:var(--tile);min-width:0;overflow:hidden}
article{display:flex;flex-direction:column}
.header{padding:8px 12px;min-height:53px;gap:6px}
.header h2{color:var(--ink)}
.header small{font-size:12px;letter-spacing:0}
.options{gap:2px;background:var(--bg);border-radius:9px;padding:3px}
.options button{border:1px solid transparent;min-height:27px;padding:5px 10px;font-size:12px;line-height:1.13;background:transparent;color:var(--cap);border-radius:6px}
.options button[aria-pressed=true]{background:var(--tile);box-shadow:0 1px 5px #08294417;color:var(--a)}
.options button[aria-pressed=true]:is(:hover,:focus-visible):enabled{color:var(--a)}
#W:before,#T:before,#Z:before,.symbol:before{content:"";width:7px;height:7px;display:inline-block;border-radius:50%;flex:none}
#W:before,.symbol.w:before{background:var(--a)}
#Z:before,.symbol.z:before{background:var(--z)}
#T:before,.symbol.t:before{background:var(--t)}
.view{position:relative;height:clamp(205px,min(26vw,39vh),359px);height:clamp(205px,min(26vw,39dvh),359px);isolation:isolate;overflow:hidden}
canvas{display:block;position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;outline-offset:-4px}
#space{touch-action:none;cursor:grab}
#space:active{cursor:grabbing}
.map{background:radial-gradient(ellipse at 63% 10%,var(--tile),var(--line))}
.tools{position:absolute;right:12px;bottom:12px;gap:3px}
.tools button{min-width:32px;border-radius:8px;font-weight:700;min-height:32px;padding:3px 8px}
#inspect{position:absolute;right:10px;bottom:10px;box-shadow:0 2px 8px #14282c29}
#cameraNote{position:absolute;left:9px;bottom:10px;background:#11283cdd;color:#f5fafa;
 padding:4px 9px;border-radius:6px;font-size:11px;font-weight:640}
.status{padding:11px 13px;min-height:59px}
.status small{display:block}
.status strong{font-size:18px;letter-spacing:-.032em;font-weight:730}
#sample{font-size:13px;color:var(--a);font-weight:730}
.status .legend{gap:4px}
.symbol{display:flex;gap:5px;align-items:center;padding:7px 9px;background:var(--bg);border-radius:7px;font-weight:730;font-size:12px}
.symbol[data-lit=no]{color:var(--cap);font-weight:500}
.symbol[data-lit=no]:before{background:none;outline:1px solid var(--cap);width:6px;height:6px}
.reason{padding:12px 16px;gap:22px;margin-top:12px;align-items:center}
.reason h2{font-size:18px;letter-spacing:-.035em;line-height:1.32;margin:0 0 3px}
.reason p{font-size:13px;color:var(--cap)}
.reason .prompt{min-width:0;flex:1}
.data{align-items:center;gap:10px}
.data div{min-width:73px;text-align:right;line-height:1.34}
.data strong{font-size:24px;font-weight:720;letter-spacing:-.025em;display:block}
.data div:last-child strong{color:var(--a)}
.data div.warn strong{color:var(--warn)}
.data i{font-style:normal;color:var(--cap);font-size:16px}
.data small{display:block}
.steps,.path{margin-top:10px;min-height:56px;padding:9px 13px}
.stamp{flex:1}
.steps .key{gap:6px;flex:auto;display:grid;grid-template-columns:repeat(6,1fr)}
.steps button{min-width:0}
.steps strong{flex:none;font-weight:670;font-size:13px}
.choice{flex-wrap:wrap}
#play{min-width:92px}
#prev,#next{padding-inline:10px}
#scrub{flex:auto;min-width:66px;position:relative}
#time{width:100%;margin:0;height:29px;display:block;position:relative;z-index:2;opacity:0}
#needle{height:100%;width:2px;position:absolute;top:0;background:var(--ink);border-radius:9px}
#needle:before{content:"";position:absolute;left:-5px;top:50%;width:12px;height:12px;transform:translateY(-50%);background:var(--ink);border-radius:50%;border:2px solid var(--tile);box-sizing:border-box}
#scrub:has(:focus-visible){outline:2px solid var(--a);outline-offset:3px}
#tracks{position:absolute;inset:1px 7px;display:grid;gap:3px;grid-template-rows:repeat(3,1fr)}
#tracks i{height:100%;display:block;border-radius:5px}
#counter{font-weight:730;font-size:14px;min-width:73px}
footer{padding:12px var(--space) 15px;color:var(--cap);gap:12px}
footer small{font-size:11.5px}
footer button{flex:none}
#method{max-width:860px;margin:auto;padding:0 var(--space) 23px}
#method p{font-size:14px;line-height:1.62;margin:7px 0;color:var(--cap)}
#method h2{font-size:21px;margin:18px 0}
#method table{width:100%;text-align:right;table-layout:fixed;border-collapse:collapse;font-size:14px;margin:14px 0}
#method th,#method td{padding:8px;border-bottom:1px solid var(--line)}
#method th:first-child,#method td:first-child{text-align:left}
#back{margin-top:15px}
@media(max-height:770px) and (min-width:900px){
 .view{height:clamp(180px,35dvh,273px)}
 header{padding-block:10px}
 h1{font-size:22px}
 main{padding-top:8px}
 .header{min-height:43px;padding:5px 10px}
 .status{padding-block:6px;min-height:50px}
 .reason,.steps,.path{margin-top:8px;padding-block:7px}
 .reason{min-height:65px}
 footer{padding-block:8px}
}
@media(max-width:1050px){
 header{flex-wrap:wrap;gap:6px}
 h1{font-size:22px}
 nav{order:4;width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
 .options button{padding-inline:6px}
 .header h2{font-size:14px}
 .status strong{font-size:16px}
 .data div{min-width:53px}
 .reason{gap:13px}
 .status{padding:7px 10px;flex-wrap:wrap;min-height:54px}
 .pair{gap:8px}
 .header small{font-size:11px}
 .header{padding-inline:9px;flex-wrap:wrap}
 .reason p{font-size:12.5px}
 .legend{gap:4px}
 .symbol{font-size:11.5px;padding:6px 7px}
}
@media(max-width:780px){
 .status small{font-size:11px}
 .status strong{font-size:14px}
 .header .aux,#cameraNote{display:none}
 .reason h2{font-size:16px}
 .data{gap:6px}
 .data strong{font-size:21px}
 .reason .prompt p{font-size:12px}
 .tools{right:7px;bottom:7px}
 .tools button{min-height:30px;min-width:29px;padding:3px 6px}
 .steps{gap:5px}
 .steps button{padding:4px}
}
`
export const smallCSS=`
@media(max-width:698px) and (min-height:490px),(max-width:555px){
 dialog{inset:0;width:100vw;max-height:100vh;max-height:100dvh;border:0;border-radius:0;height:100%}
 header{padding:10px 11px 9px;column-gap:3px}
 header .topic{flex:1}
 h1{font-size:clamp(17px,5.2vw,21px)}
 .brand{font-size:10.5px}
 #exit{width:33px;height:33px;margin-left:4px}
 nav{margin-top:3px}
 nav button{font-size:12px;min-height:34px;white-space:normal;line-height:1.14;padding:5px 3px}
 main{padding:8px}
 .pair{grid-template-columns:1fr;gap:7px}
 .view{height:clamp(135px,min(55vw,calc((100dvh - 465px)/2)),244px)}
 .header{padding:4px 8px;min-height:39px;gap:2px}
 .header h2{font-size:13px}
 .options{padding:2px;gap:1px}
 .options button{font-size:11.5px;min-height:28px;padding-inline:7px}
 .options button:before{display:none!important}
 .status{padding:4px 8px;min-height:34px;flex-wrap:nowrap}
 .status strong{font-size:13px}
 .status small{font-size:10.5px;line-height:1.2}
 #sample{font-size:12px}
 .status .legend{gap:3px}
 .symbol{padding:5px 6px;gap:4px;font-size:11.5px}
 #target{min-height:29px;font-size:12px}
 #inspect{right:7px;bottom:7px;min-height:30px;font-size:12px}
 .status p{line-height:1.18}
 .reason{display:grid;gap:5px;margin-top:7px;padding:9px 11px}
 .reason h2{font-size:16px;margin:0}
 .data{justify-content:space-between}
 .data div{display:flex;align-items:center;gap:5px;min-width:0}
 .data small{font-size:11px}
 .data strong{font-size:17px}
 .steps,.path{padding:5px 6px;min-height:44px;margin-top:7px;gap:3px}
 .steps .key{gap:2px}
 .steps strong{display:none}
 button{font-size:12px}
 .steps .key button{font-size:12px}
 .choice{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:4px}
 .choice button{padding:5px 4px}
 #counter{font-size:13px;min-width:39px}
 #play{min-width:63px;font-size:12px;padding:6px}
 #prev,#next{padding-inline:7px}
 footer{padding:4px 10px max(11px,env(safe-area-inset-bottom))}
 footer small{font-size:10.5px}
 #method th,#method td{padding:7px 3px;font-size:12px}
}
@media(max-height:490px) and (min-width:556px){
 dialog{max-height:100dvh;width:100vw;border:0;border-radius:0}
 header{padding:5px 9px;flex-wrap:nowrap}
 header .brand,header h1,.header small,.header h2,#cameraNote,.status small{display:none}
 nav{order:0}
 nav button{padding:3px 6px;min-height:29px;font-size:12px}
 #exit{width:29px;height:29px;min-height:29px;margin-left:2px}
 .view{height:clamp(130px,min(26vw,calc(100dvh - 206px)),223px)}
 main{padding:3px 7px}
 .header{padding:3px 6px;min-height:31px;justify-content:center}
 .header button{font-size:12px;min-height:24px;padding:3px 6px}
 .status{padding:3px 5px;min-height:31px;gap:3px}
 .status strong{font-size:12px}
 #target{font-size:11px;min-height:23px}
 .symbol{font-size:10.5px;padding:4px}
 .steps,.path{min-height:36px;padding:4px 8px;margin-top:4px}
 .steps button,.path button,#inspect{min-height:26px;font-size:11px}
 .reason{padding:5px 8px;margin-top:4px;gap:10px}
 .reason h2{font-size:14px;margin-bottom:1px}
 .reason .prompt p{font-size:11px;line-height:1.18}
 .data small{font-size:10px}
 .data strong{font-size:16px}
 footer{padding:5px 10px}
}
@media(prefers-reduced-motion:reduce){*{animation:none;transition:none}}
`
