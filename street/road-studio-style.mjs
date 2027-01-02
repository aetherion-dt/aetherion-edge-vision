export const artStyle=`
#atelier{--inset:clamp(12px,2.15vw,38px);margin:0;border:none;border-radius:0;width:100vw;height:100dvh;max-height:none;max-width:none;overflow:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#atelier[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#artTools,#artLine,#artSelection,.artHeading{display:flex;gap:8px;align-items:center}
#artTools{padding:10px var(--inset);background:var(--paper);z-index:1}

.autoOrbit{position:absolute;z-index:2;border-radius:999px;min-height:38px;font-size:12.5px;padding:6px 13px 6px 10px;box-shadow:0 3px 12px #082c4924;gap:7px;white-space:nowrap;backdrop-filter:blur(14px)}
.autoOrbit,.autoOrbit:hover,.autoOrbit[aria-pressed=true]{background:#0c192dd9;border:1px solid #ffffff47;color:#fff}
.autoOrbit[aria-pressed=true] svg{color:#84eedc}
.autoOrbit i{display:inline-block;width:0;height:0;border-left:8px solid currentColor;border-block:5px solid transparent;margin-left:2px}
.autoOrbit[aria-pressed=true] i{height:11px;width:8px;border:0;border-left:3px solid currentColor;border-right:3px solid currentColor}
#artOrbit{bottom:14px;right:var(--inset)}
#atelier[data-full=true] #artOrbit{right:calc(var(--inset) + 55px);bottom:21px}
#rideOrbit{top:14px;left:50%;transform:translateX(-50%)}
@media(max-width:810px){
 .autoOrbit{font-size:11.5px;padding:4px 9px;gap:4px;min-height:35px}
 #rideOrbit{top:8px;left:54%}
 #artOrbit{bottom:8px;right:8px}
}
@media(max-width:455px){
 #rideOrbit{left:56%}
 #atelier[data-camera=orbit] #artCorner{right:110px;line-height:1.32}
}
@media(max-width:369px){
 .autoOrbit span{display:none}
 #atelier[data-camera=orbit] #artCorner{right:66px}
}
@media(max-height:475px){#rideOrbit span{display:none}}
#artBase{position:absolute;z-index:1;right:var(--inset);bottom:13px;display:flex;align-items:center;gap:4px;background:#0c192dbf;color:white;backdrop-filter:blur(14px);padding:4px;border-radius:12px}
#artBase span{font-size:12px;font-weight:580;padding:0 6px}
#artBase button{background:none;border-color:transparent;color:#fff;font-size:12.5px;min-height:34px}
#artBase button[aria-pressed=true]{background:#fff;color:#142c37}
#atelier[data-full=true] #artBase{display:none}
@media(max-width:710px){#artBase{bottom:9px;right:8px}#artBase span{display:none}#artBase button{font-size:12px;padding-inline:8px}}
@media(max-width:374px){#atelier[data-camera=fixed] #artCorner{width:130px;line-height:1.2}}
#artExposure{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
#atelier[data-camera=fixed] #world{cursor:move}
#artTools h2{font-size:18px;letter-spacing:-.032em;margin-left:6px;white-space:nowrap}
#artTools button,#artLine button,#artRestore,#artDismiss{height:38px;min-height:38px;min-width:38px;gap:6px;padding:0 9px}
#artTools button:not(:has(span)),#artLine button:not(:has(span)),#artRestore,#artDismiss{padding:0}
#artBack{padding-left:5px!important}
#artLook,#artRate{height:38px;padding:0 7px}
.artModes{margin-left:auto;display:flex;flex:none;align-items:center;background:var(--wash);padding:2px;gap:3px;border-radius:11px}
#artTools .artModes button{border-color:transparent;background:none;color:var(--muted);height:34px;min-height:34px}
#artTools .artModes button[aria-pressed=true]{border-color:var(--line);background:var(--paper);color:var(--tone);box-shadow:0 2px 5px #192d4121}
#artPane{outline:none;position:relative;isolation:isolate;min-height:0;background:#1b3042;overflow:hidden;user-select:none}
#artHeads{display:flex;position:absolute;inset:16px var(--inset) auto;justify-content:space-between;gap:7px;pointer-events:none}
#artHeads button,#artRestore{background:rgba(10,22,44,.8);border-color:#ffffff4d;color:white;backdrop-filter:blur(13px);border-radius:100px;pointer-events:auto;font-size:14px;box-shadow:0 2px 9px #13213414}
#artHeads button{padding:6px 14px 6px 6px;gap:9px;max-width:48%;letter-spacing:-.012em}
#artHeads button span{overflow:hidden;text-overflow:ellipsis}
#artHeads button b{flex:none;border-radius:50%;width:26px;height:26px;line-height:26px;color:#fff;background:#ffffff25;font:700 13px/26px system-ui}
#artHeads button[aria-pressed=true]{border-color:white;background:#11223bf0;outline:1px solid #fff8}
#artHeads button[aria-pressed=true] b{background:#f1faff;color:#143042}
@media(max-width:1070px){#artFilm span{display:none}}
@media(max-width:900px),(max-height:510px){#artHeads button::after{flex:none;content:'';margin-top:-3px;border:solid currentColor;border-width:0 1.8px 1.8px 0;transform:rotate(45deg);width:6px;height:6px;opacity:.82}}
#atelier[data-split=false] #artHeads button{padding-left:14px;max-width:none}
#atelier[data-split=false] #artHeads b{display:none}
#artSplit{position:absolute;inset:0 auto 0 50%;width:44px;transform:translateX(-50%);cursor:ew-resize;touch-action:none;display:grid;place-items:center}
#artSplit:before{position:absolute;height:100%;width:2px;content:"";background:white;box-shadow:0 0 5px #0005}
#artSplit i{position:absolute;top:37%;transform:translateY(-50%);display:grid;place-items:center;border-radius:50%;background:white;box-shadow:0 2px 10px #03283538;color:#0f3445;width:37px;height:37px;pointer-events:none}
#artSplit:hover i{background:#e3fff8}
#artSplit:focus-visible{outline:none}
#artSplit:focus-visible i{outline:3px solid #148591}
#artWait{position:absolute;inset:0;display:grid;place-content:center;color:white;background:#102432ce}
#artCorner{position:absolute;bottom:0;left:0;right:0;pointer-events:none;padding:24px var(--inset) 11px;color:white;background:linear-gradient(transparent,#101f3aa6);font-size:12px;font-weight:600;text-shadow:0 1px 4px #16395399}
#artDock{width:100%;max-width:1480px;margin:0 auto;padding:10px var(--inset) 13px}
#artLine{gap:13px}
#artLine #artPlay{background:var(--ink);border-color:var(--ink);color:var(--paper);border-radius:50%;width:40px;height:40px}
#artTime,#artEnd{font:660 14px/1.3 ui-monospace,monospace;letter-spacing:-.025em}
#artEnd{color:var(--muted);font-weight:500}
#artSlider{flex:1;height:34px;appearance:none;background:transparent;touch-action:none}
#artSlider::-webkit-slider-runnable-track{height:5px;border-radius:5px;background:linear-gradient(to right,var(--tone) var(--fill),var(--line) var(--fill))}
#artSlider::-moz-range-track{height:5px;border-radius:5px;background:linear-gradient(to right,var(--tone) var(--fill),var(--line) var(--fill))}
#artSlider::-webkit-slider-thumb{appearance:none;width:16px;height:16px;margin-top:-5.5px;background:var(--tone);border:2px solid var(--paper);box-shadow:0 0 0 1px var(--tone);border-radius:50%}
#artGrid{display:none}
#artSelection{font-weight:560;font-size:12.5px;margin:9px 0 5px;color:var(--muted);gap:11px}
#artOn{font-weight:730;color:var(--tone)}
#artRail{position:relative;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:clamp(5px,.78vw,11px)}
#artRail button{gap:0;flex-direction:column;position:relative;padding:3px 3px 4px;border-radius:12px;font-size:12px;background:none;border:1px solid transparent;color:var(--muted);touch-action:manipulation}
#artRail button:hover{background:var(--wash);color:var(--ink)}
#artRail img{display:block;width:100%;height:clamp(46px,7.6dvh,84px);object-fit:cover;border-radius:8px}
#artRail b{position:absolute;top:8px;left:8px;width:21px;height:21px;font:750 11px/21px system-ui;color:white;border-radius:50%;background:#12263cd6}
#artRail span{padding:5px 0 0}
#artRail button[aria-pressed=true]{color:var(--tone);background:var(--pale);border-color:var(--tone);box-shadow:inset 0 0 0 1px var(--tone)}
#artRail button[aria-pressed=true] b{background:white;color:#102836}
.artHeading{justify-content:space-between;margin-bottom:8px}
#artAbout{width:min(470px,calc(100% - 24px));padding:20px;font-size:14px}
#artAbout p{line-height:1.62;color:var(--muted);margin-top:13px}
#artAbout p:last-child{font-size:12.5px;border-top:1px solid var(--line);padding-top:13px}
#artFloat{display:none;position:absolute;bottom:18px;right:var(--inset);width:45px;height:45px;border-radius:50%;border-color:#fff7;background:#10283fbd;color:white;backdrop-filter:blur(12px)}
#artRestore{display:none;position:absolute;right:var(--inset);top:15px}
#atelier[data-full=true]{grid-template-rows:1fr}
#atelier[data-full=true] :is(#artTools,#artDock,#artHeads,#artCorner){display:none}
#atelier[data-full=true] :is(#artRestore,#artFloat){display:flex}
@media(max-width:900px),(max-height:510px) and (orientation:landscape){
 #artTools h2{display:none}
 #artGrid{display:flex}
 #artLine{gap:9px}
 #artDock{padding:8px 0}
 #artLine,#artSelection{padding:0 var(--inset)}
 #artRail{grid-template-columns:repeat(9,minmax(94px,14.5%));overflow:auto;scrollbar-width:none;overscroll-behavior-x:contain;padding:0 var(--inset) 1px;scroll-padding:0 var(--inset);scroll-snap-type:x proximity}
 #artRail button{scroll-snap-align:start}
 #artRail img{height:clamp(45px,7.5dvh,64px)}
 #atelier[data-grid=true] #artRail{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 10px);transform:translateX(-50%);width:min(448px,94vw);grid-template-columns:repeat(3,1fr);background:var(--paper);padding:10px;border:1px solid var(--line);border-radius:16px;max-height:65dvh;box-shadow:0 8px 42px #0f254266;scroll-snap-type:none}
 #atelier[data-grid=true] #artRail img{height:min(8.5dvh,67px)}
}
@media(max-width:670px){
 #artTools{padding:6px 9px;gap:5px}
 #artTools button{min-width:35px;padding:0 6px}
 #artTools .artModes{margin:auto}
 #artTools #artLook{min-width:0;flex-shrink:2}
 #atelier[data-camera=fixed] #artReset{display:none}
 .artModes button span,#artSwap span,#artEnd,#artBack span{display:none}
 #artBack{padding:0!important}
 #artLook{font-size:12px;max-width:112px}
 #artFilm{display:none}
 #artHeads{inset:12px 10px auto}
 #artHeads button{font-size:12px;padding:5px 10px 5px 5px;gap:6px}
 #artHeads button b{height:22px;width:22px;font-size:11px;line-height:22px}
 #artCorner{font-size:10.5px;padding-bottom:8px}
 #artLine{gap:8px}
 #artLine button{width:36px}
 #artTime{font-size:13px}
 #artRate{font-size:12px;padding:0 3px}
 #artSelection{font-size:11.5px;gap:7px;margin:8px 0 4px}
 #artSplit i{width:34px;height:34px}
}
@media(max-width:420px){
 #artTools .artModes button{padding:0 5px}
 #drive #subject{max-width:103px}
 #drive .task button{padding-inline:5px}
}
@media(max-width:370px){
 #drive header #subject{max-width:86px}
 #drive .task button{padding-inline:4px;font-size:11px}
 #artHeads button{font-size:11.5px;gap:4px}
 #artTools button{min-width:31px}
 #artTools .artModes button{min-width:30px}
 #artTools #artLook{font-size:11.5px;padding-inline:4px;max-width:91px}
 #artTools{gap:4px}
 #artHint{white-space:normal}
 #artLine{gap:6px}
 #artLine button{min-width:33px;width:33px}
}
@media(max-height:695px){
 #artTools{padding-block:4px}
 #artDock{padding-block:5px}
 #artSelection{display:none}
 #artRail{margin-top:4px}
 #artRail img{height:45px}
 #artRail button{font-size:11px}
 #artHeads{top:9px}
}
@media(max-height:510px) and (orientation:landscape){
 #atelier{grid-template-rows:auto minmax(0,1fr) auto}
 #artTools{padding-block:2px}
 #artTools h2,.artModes button span,#artSwap span,#artBack span{display:none}
 #artGrid{display:flex}
 #artDock{padding-block:4px}
 #artRail{display:none}
 #atelier[data-grid=true] #artRail{display:grid;grid-template-columns:repeat(5,1fr);width:min(630px,97vw)}
 #artCorner{font-size:10px;padding-bottom:6px}
}
`
