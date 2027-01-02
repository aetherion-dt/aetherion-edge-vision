export const studyBase=`
:host{color-scheme:light;--ink:#142c37;--muted:#4f6674;--line:#d4e0e5;--paper:#fff;--wash:#eef4f6;--tone:#006e62;--pale:#e0f5ee;--sky:#2254b0;--cloud:#eaf2ff;--rust:#9c410a;--amber:#fff0db;--grey:#b9c8ce;font:500 14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:var(--ink)}
:host([data-dark]){color-scheme:dark;--ink:#f0f6fc;--muted:#b4c8d0;--line:#364c5b;--paper:#112630;--wash:#1a343f;--tone:#75e2c7;--pale:#0f413f;--sky:#a5c9ff;--cloud:#223e65;--rust:#ffbd8f;--amber:#512f22;--grey:#536c7a}
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
button,select,input{margin:0;font:inherit;cursor:pointer;color:inherit;line-height:1.18;letter-spacing:-.015em;accent-color:var(--tone)}
button,select{background:var(--paper);border:1px solid var(--line);padding:7px 11px;min-height:36px;font-weight:670;font-size:13px;white-space:nowrap;border-radius:9px}
button:hover,select:hover,button[aria-pressed=true]{color:var(--tone);background:var(--pale);border-color:var(--tone)}
button.primary{color:white;background:#056e63;border-color:#056e63}
button:disabled{opacity:.46;cursor:default}
:focus-visible{outline:3px solid var(--sky);outline-offset:2px}
a{color:var(--tone);text-underline-offset:3px}
h1,h2,h3,p,figure{margin:0}
button.close{border-radius:50%;width:39px;height:39px;padding:0;font-size:24px;line-height:1;font-weight:450;flex:0 0 auto}
dialog{overscroll-behavior:contain;max-height:calc(100dvh - 22px);width:min(1184px,calc(100vw - 34px));max-width:none;overflow:auto;background:var(--paper);color:inherit;padding:0;border:1px solid var(--line);border-radius:21px;box-shadow:0 23px 85px #0d24375e;margin:auto;letter-spacing:-.014em;line-height:1.43;font:inherit}
dialog::backdrop{background:#112638b2;backdrop-filter:blur(5px)}
`
