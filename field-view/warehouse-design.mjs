import {studyBase} from './study-base.mjs'

export const style=studyBase+`
#bay{padding:18px 22px 15px}
.shell,.row,.buttons,.topline,.ctrl,.topics,.switch,.axis,.credits,.links,.comparison{display:flex;align-items:center;gap:7px}
.topline,.shell,.row,.axis,.credits{justify-content:space-between}
.shell{gap:16px;margin-bottom:15px}
.topline{flex:1 1 auto;gap:5px}
.micro{font-size:11px;letter-spacing:.065em;font-weight:760;color:var(--tone)}
h1{font-size:clamp(20px,1.5vw,25px);letter-spacing:-.047em;line-height:1.34;margin-top:3px;text-wrap:balance}
.topics{gap:3px;padding:4px;border-radius:12px;background:var(--wash)}
.topics button{flex:auto;background:transparent;border-color:transparent;color:var(--muted);min-height:33px;padding:6px 10px}
.topics button[aria-pressed=true]{background:var(--paper);color:var(--tone);border-color:var(--line);box-shadow:0 2px 5px #19364710}
.topics button:hover{color:var(--tone)}
.story{border-radius:13px;background:var(--wash);min-height:77px;padding:12px 15px;gap:18px}
.story strong{display:block;font-size:17px;letter-spacing:-.035em;text-wrap:pretty}
.story p{margin-top:3px;color:var(--muted);font-size:13px;word-break:keep-all;overflow-wrap:anywhere}
#explore{flex:none;color:var(--tone);border-color:var(--tone)}
.sides,.stills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;margin:13px 0 10px}
.cap{min-height:34px;margin-bottom:6px;gap:4px}
.cap b,.cap h2{font-size:14px;letter-spacing:-.016em}
.cap b span{font-size:12px;color:var(--muted)}
.cap button,.switch button,.credits button{padding:6px 10px;min-height:32px;font-size:12px}
.switch{gap:4px}
#follow{display:flex;align-items:center}
.panel{position:relative;isolation:isolate;background:var(--wash);border-radius:13px;overflow:hidden;height:clamp(216px,min(26vw,36dvh),312px);border:1px solid var(--line)}
#left{background:#172934}
#feed,#world{width:100%;height:100%;display:block;outline-offset:-5px}
#feed{object-fit:contain}
#world{touch-action:none;cursor:grab}
#world:active{cursor:grabbing}
.pin,.floating,.lensControl{position:absolute;pointer-events:none;z-index:1}
#pins{position:absolute;inset:0;pointer-events:none}
.pin{font:770 12px/20px system-ui;background:#036c62;color:white;box-shadow:0 1px 2px #0c253951;border-radius:7px;border:1px solid #ffffffbc;text-align:center;min-width:23px;height:22px;padding:0 4px;transform:translate(-50%,-100%)}
.pin[data-key=D]{background:#2757b1}
.pin[data-key=C]{background:#243b56}
.pin i{position:absolute;background:currentColor;height:var(--stem,9px);width:1.75px;left:50%;top:100%;opacity:.89;box-shadow:1px 0 1px #1c344a6b}
.floating{background:#172a3ddc;color:white;border-radius:7px;left:9px;bottom:9px;line-height:1.38;font-size:12px;padding:5px 8px;font-weight:650;max-width:70%}
.floating.alert{background:#853609e8}
.lensControl{right:9px;bottom:9px;display:flex;gap:2px;pointer-events:auto;background:var(--paper);padding:2px;border-radius:9px;box-shadow:0 1px 8px #14263327}
.lensControl button{min-height:30px;min-width:31px;padding:0;font-size:18px;border-color:transparent;background:transparent}
.lensControl button:hover{color:var(--tone);background:var(--pale)}
.foot{min-height:41px;gap:6px;margin-top:4px}
#relation,#hit{font-size:12px;color:var(--muted);font-weight:690;line-height:1.2}
#hit[data-hit=yes],#relation[data-hit=yes]{color:var(--tone)}
#relation[data-hit=no]{color:var(--rust)}
.detection{display:flex;align-items:center;gap:7px}
.detection span{color:var(--muted);font-size:12px}
.key{display:inline;width:10px;height:10px;border-radius:3px}
.tape{border:1px solid var(--line);border-radius:15px;padding:13px 15px;background:var(--paper);display:grid;grid-template-columns:auto 1fr auto;gap:17px;align-items:center}
.clock{font-weight:660;color:var(--muted);font-size:12px;white-space:nowrap}
.clock output{display:block;font-size:28px;letter-spacing:-.048em;font-weight:750;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.2}
.plot{position:relative;display:grid;grid-template-columns:48px 1fr;column-gap:9px;align-items:center;row-gap:4px;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}
.rail{grid-column:2;position:relative;display:grid;gap:4px}
.rail canvas{width:100%;height:11px;display:block;border-radius:4px}
#railLabel{display:grid;gap:4px;font-weight:700;line-height:11px;text-align:right}
#time{display:block;opacity:0;position:absolute;left:-7px;top:-10px;width:calc(100% + 14px);height:calc(100% + 21px);z-index:3}
.rail:focus-within{outline:2px solid var(--sky);outline-offset:4px;border-radius:4px}
#cursor{position:absolute;left:0;top:-5px;width:2px;height:38px;background:var(--ink);box-shadow:0 0 0 1px var(--paper);pointer-events:none}
#cursor:before{content:"";display:block;width:9px;height:9px;border-radius:50%;margin:-3px 0 0 -3.5px;background:var(--ink);box-shadow:0 0 0 1px var(--paper)}
.axis{grid-column:2;margin-top:1px}
#play{min-width:88px;min-height:42px;font-size:14px}
.ctrl select{padding:7px 4px}
#all{padding:7px}
.credits{font-size:12px;margin-top:10px;gap:8px}
.keys{display:flex;align-items:center;gap:9px;color:var(--muted);font-weight:600;flex-wrap:wrap}
.keys span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.keys .key{background:var(--swatch)}
.credits .buttons{gap:4px}
.credits button{min-height:30px}
dialog.proof{width:min(924px,calc(100vw - 34px));border-radius:17px}
.proof>.row{position:sticky;top:0;background:var(--paper);padding:14px 21px;z-index:4;border-bottom:1px solid var(--line)}
.proof h2{font-size:19px;letter-spacing:-.037em}
#proofBody{padding:16px 21px 18px}
#proofBody p,.prooftip{color:var(--muted);font-size:14px;line-height:1.62;word-break:keep-all;overflow-wrap:anywhere}
.stills h3{display:flex;gap:8px;align-items:center;margin:0 0 6px}
.stills h3 span{font-size:13px;color:var(--muted)}
.stills canvas{width:100%;aspect-ratio:1.29;object-fit:contain;display:block;border-radius:10px;background:var(--wash)}
.prooftip{font-size:12px;min-height:30px;margin:6px 0 0}
.method{display:grid;grid-template-columns:1fr 1fr;gap:15px 21px}
.method h3{font-size:15px;margin:0 0 5px}
.links{grid-column:1/-1;gap:26px;margin:4px 0 0}
.comparison{justify-content:flex-end;margin-top:13px}
.samples{display:grid;grid-template-columns:repeat(2,1fr);gap:4px 12px;margin-top:15px}
.samples button{display:grid;text-align:left;grid-template-columns:64px 1fr 120px;align-items:center;gap:4px;font-variant-numeric:tabular-nums}
.samples i{display:block;border-radius:4px;height:7px;background:var(--wash)}
.samples i b{display:block;border-radius:5px;height:100%;background:var(--tone)}
.samples .high i b{background:#e76826}
.samples strong{text-align:right;font-size:12px;color:var(--tone)}
.samples .high strong,.samples .na strong{color:var(--rust)}

.wipeTools{display:flex;align-items:center;gap:12px;margin:12px 0 4px}
.wipeTools #wipe{flex:auto;max-width:380px;padding:5px 0}
.stills canvas{aspect-ratio:4/3;height:auto;object-fit:contain}
@media(max-width:1020px){
  #bay{padding:14px}
  .shell{position:relative;align-items:stretch;flex-direction:column;gap:10px;margin-bottom:10px}
  .shell>.close{position:absolute;right:0;top:0}
  .shell .title{padding-right:43px}
  .topics button{flex:1}
  .story{min-height:73px;padding:8px 12px}
  .sides{gap:11px;margin:9px 0}
  .cap button,.switch button{padding:5px 7px}
  .panel{height:clamp(190px,26vw,260px)}
  .foot{margin-top:2px}
  .tape{padding:10px;gap:10px}
  .clock output{font-size:24px}
  .ctrl,.buttons,.switch{gap:3px}
  #hit,#relation{font-size:11.5px}
  .credits{gap:5px;margin-top:6px}
}
@media(max-width:821px){
  dialog{width:calc(100vw - 16px);max-height:calc(100dvh - 14px);border-radius:16px}
  #bay{padding:11px}
  #inputLabel,.cap b span{display:none}
  .credits{font-size:11px}
  .cap b,.cap h2{font-size:13px}
  .keys{gap:6px}
  .foot .switch button{font-size:11px}
  #relation{white-space:normal}
}
@media(max-width:699px){
  dialog{width:100%;border-radius:0;border:0;max-height:100dvh}
  dialog.proof{width:calc(100vw - 14px);max-height:calc(100dvh - 12px)}
  #bay{padding:max(10px,env(safe-area-inset-top)) 11px max(10px,env(safe-area-inset-bottom))}
  .micro{font-size:10px;letter-spacing:.02em}
  h1{font-size:18px}
  .shell{gap:8px;margin-bottom:7px}
  .topics{padding:3px;gap:2px}
  .topics button{font-size:11.5px;padding:5px 4px;white-space:normal;word-break:keep-all;line-height:1.15;min-height:34px}
  .topics.times button{font-size:11px;padding:4px 3px;min-height:32px;white-space:nowrap}
  .story{gap:6px;padding:8px 10px;min-height:64px}
  .story strong{font-size:13.5px;line-height:1.26}
  .story p{font-size:11.8px;line-height:1.32}
  #explore{font-size:11.5px;white-space:normal;padding:6px;max-width:85px;min-height:39px}
  .sides,.stills{grid-template-columns:1fr;gap:3px;margin:6px 0}
  .sides section{position:relative}
  .cap{min-height:31px;margin:0 0 3px}
  .cap button,.switch button{min-height:30px;padding:4px 8px;font-size:12px}
  .panel{height:clamp(138px,min(52vw,21.6dvh),254px);border-radius:10px}
  #right{height:clamp(165px,min(58vw,24dvh),282px)}
  .foot{margin:1px 0;min-height:31px}
  #inputLabel{display:none}
  .foot .switch button{min-height:30px;font-size:11.5px}
  .floating{bottom:5px;left:5px;padding:3px 5px;font-size:11px}
  .lensControl{right:5px;bottom:5px;gap:1px}
  .lensControl button{min-height:31px}
  .tape{position:sticky;z-index:3;bottom:0;box-shadow:0 -3px 12px #0b24320a;display:flex;flex-wrap:wrap;gap:9px 5px;padding:8px;justify-content:space-between}
  .clock{display:flex;gap:5px;align-items:baseline;font-size:11px}
  .clock output{font-size:19px}
  .plot{order:-1;flex-basis:100%;grid-template-columns:31px 1fr;row-gap:2px;column-gap:8px}
  .axis{font-size:10px}
  .ctrl{margin-left:auto}
  .ctrl select,.ctrl button,#all{font-size:12px;min-height:34px;padding:5px}
  #play{min-width:66px;min-height:35px;font-size:12px}
  .credits{flex-direction:column;align-items:stretch;gap:6px;margin-top:7px}
  .credits .buttons{display:grid;grid-template-columns:repeat(3,1fr)}
  .credits button{font-size:11.5px;white-space:normal;min-height:35px;padding:6px}
  .keys{justify-content:center;font-size:10.5px}
  .proof>.row{padding:10px 12px}
  #proofBody{padding:10px 13px 14px}
  .method,.samples{grid-template-columns:1fr}
  .stills h3{font-size:13px;margin:0 0 3px}
  .stills canvas{max-height:26dvh}
  .stills .prooftip{min-height:19px;margin-top:3px;font-size:11px}
  #proofBody p{font-size:13px}
  .comparison{justify-content:center}
}
@media(max-width:699px){
  .wipeTools{display:grid;grid-template-columns:auto 1fr;gap:2px 5px;margin-top:6px}
  .wipeTools .switch{justify-content:flex-end}
  .wipeTools button{min-height:32px;font-size:11.5px;padding:5px 7px}
  .wipeTools #wipe{grid-column:1/-1;width:100%;max-width:none;padding:3px 0}
  .stills canvas{max-height:22.8dvh}
  #bay .panel{height:clamp(131px,min(52vw,18.8dvh),243px)}
  #bay #right{height:clamp(148px,min(57vw,20.7dvh),280px)}
  .credits .buttons button{padding:4px 6px;min-height:31px}
}
@media(max-width:375px){
  #bay{padding-left:7px;padding-right:7px}
  #relation{font-size:11px}
  .topics button{font-size:11px}
  .cap button,.switch button{padding:4px 6px}
  .clock{display:block;font-size:10px}
  .clock output{font-size:16px}
  .ctrl select,.ctrl button,#all{font-size:11px}
}
@media(min-width:700px) and (max-height:800px){
  #bay{padding:11px 14px}
  .panel{height:clamp(169px,min(26vw,35dvh),276px)}
  .shell{margin-bottom:9px}
  .story{min-height:65px;padding:8px 12px}
  .story strong{font-size:15px}
  .sides{margin:8px 0}
  .foot{min-height:35px}
  .credits{margin-top:6px}
  .tape{padding:10px 12px}
}
@media(min-width:700px) and (max-height:520px){
  dialog{width:100%;max-height:100dvh;border:0;border-radius:0}
  #bay{padding:5px 8px}
  .shell{flex-direction:row;align-items:center;gap:5px;margin-bottom:4px}
  .micro,.story p,.clock>span,.cap b span{display:none}
  h1{font-size:14px}
  .shell .close{position:static;width:30px;min-height:30px;height:30px;font-size:18px}
  .shell .title{padding:0;max-width:28%}
  .topics{padding:1px;gap:1px}
  .topics button{padding:4px 6px;font-size:11.5px;min-height:30px}
  .story{padding:2px 8px;min-height:34px}
  .story strong{font-size:13px}
  .story button{font-size:11px;padding:3px 8px;min-height:27px}
  .sides{margin:2px 0}
  .cap,.foot{min-height:28px;margin:1px 0}
  .cap button,.foot button,.foot .switch button{padding:4px 6px;font-size:11.5px;min-height:27px}
  .panel{height:clamp(125px,calc(100dvh - 236px),218px)}
  .tape{padding:4px 8px;gap:10px}
  .clock output{font-size:19px}
  #play,#all,.ctrl select{font-size:11.5px;min-height:32px}
  .credits{margin-top:3px}
  .credits button{font-size:11px;min-height:27px;padding:4px 7px}
}
#compact{display:none}
@media(max-width:699px) and (max-height:819px){
  #compact{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:7px 0 3px}
  #compact button{font-size:12px;min-height:33px}
  .sides{margin-top:3px}
  [data-pane=film] .sides section:nth-child(2),[data-pane=twin] .sides section:first-child{display:none}
  #bay .panel,#bay #right{height:clamp(141px,min(63vw,calc(100dvh - 503px)),324px)}
  .tape{position:relative;box-shadow:none}
  .story strong{font-size:13.5px}
  .story p{font-size:11.5px}
  .credits{gap:5px}
  .credits .buttons button{font-size:11.5px;min-height:33px}
}
@media(max-width:699px) and (max-height:710px){
  .proof>.row{padding:5px 11px}
  #proofBody{padding:6px 9px}
  #proofBody p{font-size:12px;line-height:1.39}
  .stills canvas{max-height:21dvh}
  .prooftip{line-height:1.26}
  .comparison{margin-top:6px}
}
@media(min-width:700px) and (max-height:520px){
  .proof>.row{padding:4px 10px}
  .proof>.row h2{font-size:15px}
  .proof>.row button{min-height:26px;height:26px;width:26px}
  #proofBody{padding:5px 10px}
  #proofBody .times{float:left;width:46%}
  .wipeTools{margin:0 0 0 auto;gap:5px;width:53%;height:32px}
  .wipeTools .switch button,.wipeTools button,#proofBody .times button{min-height:28px;padding:5px;font-size:11px}
  .stills{margin:2px 0}
  .stills h3{margin:0 0 1px;font-size:12px}
  .stills canvas{max-height:calc(100dvh - 195px)}
  .stills .prooftip{margin-top:2px;font-size:11px;min-height:14px}
  #proofBody p{font-size:11.5px}
  .stills+p{display:inline-block;max-width:73%}
  .comparison{float:right;margin-top:1px}
  .comparison button{min-height:28px;font-size:11.5px}
}
@media(prefers-reduced-motion:no-preference){
  #bay[open],#proof[open]{animation:open .18s ease-out}
  button{transition:border-color .14s,background .14s,color .14s}
  @keyframes open{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
}
`
