/* The start screen of the games: the live 3D scene, the title on a sign that belongs to the place, and a coloured
   band with the picture controls and the play button. Used by every city (engine.js) and by Countryball Coaster and
   Diplomats. mountCover(element, options) fills the element and returns {set, layout}:
   set(text) writes the texts {place, line, more, play, how, all}, layout() says which part of the screen shows the scene. */
const CSS=`
.cover{position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;pointer-events:none;color:#fff;font:700 16px/1.35 Nunito,system-ui,sans-serif;overflow:hidden}
.cover *,.cv-all *{box-sizing:border-box;min-width:0}.cover button,.cover a,.cv-all button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation;text-decoration:none;box-shadow:none;border-radius:0}
.cover button,.cover a,.cv-band{pointer-events:auto}.cover :focus-visible,.cv-all :focus-visible{outline:3px solid #fff;outline-offset:3px}
.cv-scene{flex:1;min-height:0;position:relative}
.cv-top{position:absolute;top:max(14px,env(safe-area-inset-top));right:max(16px,env(safe-area-inset-right));display:flex;gap:8px}
.cover .cv-pill{min-height:44px;padding:0 14px;border-radius:999px;background:rgba(15,20,28,.8);display:flex;align-items:center}
.cover .cv-lang{padding:4px}.cover .cv-lang button{min-height:36px;min-width:40px;padding:0 10px;border-radius:999px}.cover .cv-lang [aria-pressed=true]{background:#fff;color:#111}
.cover .cv-logo{gap:8px;padding:0 15px 0 11px;font:700 17px/1 'Baloo 2',Nunito,sans-serif}.cv-logo svg{height:27px;width:auto;flex:none}.cv-logo span{padding-top:.14em;white-space:nowrap}.cv-logo b{font-weight:inherit;color:#ff9b7d}
.cv-sign{position:absolute;left:max(clamp(16px,4vw,60px),env(safe-area-inset-left));top:0;padding-top:clamp(20px,5vh,46px)}
.cv-sign:before,.cv-sign:after{content:"";position:absolute;top:0;height:clamp(24px,6vh,54px);width:7px;background:linear-gradient(90deg,#8d9398,#dfe3e6 45%,#767c81)}.cv-sign:before{left:15%}.cv-sign:after{right:15%}
.cv-pl{position:relative;z-index:1;width:max-content;box-shadow:0 10px 24px rgba(0,0,0,.35);padding:.9em 1.5em .75em;font-size:clamp(16px,1.9vw,26px);line-height:1.25}
.cover .cv-pl h1{margin:0;line-height:1;font:inherit;line-height:.98;color:inherit;font-size:calc(var(--h,3.4em)*var(--k,1))}.cover .cv-pl p{margin:.25em 0 0}
/* street plate, highway sign, lit snack bar, farm board, marble, saloon board, yacht club, brown tourist sign, bus display */
.cv-plate{background:#0b4ea2;border:4px solid #fff;border-radius:10px;font-family:"Barlow Condensed",sans-serif;font-weight:700;--h:4.5em}.cv-plate p{font-weight:600}.cover .cv-plate h1{line-height:1.12;margin-top:-.1em}
.cv-highway{background:#00693e;border:4px solid #fff;border-radius:16px;font-family:Overpass,sans-serif;font-weight:800;--h:3.3em}.cv-highway p{font-weight:700}.cv-highway p:before{content:"";display:inline-block;width:.95em;height:1em;margin-right:.6em;vertical-align:-.1em;background:#fff;clip-path:polygon(50% 0,100% 50%,68% 50%,68% 100%,32% 100%,32% 50%,0 50%)}
.cv-snack{background:#ffd23f;color:#b3161b;border:7px solid #b3161b;border-radius:20px;font-family:"Lilita One",sans-serif;box-shadow:inset 0 0 0 3px #fff3c4,inset 0 0 44px #fff0a8,0 10px 24px rgba(0,0,0,.35);--h:4em}.cv-snack p{font:800 .85em/1.3 Nunito,sans-serif;color:#5a0c10}
.cv-farm{background:linear-gradient(rgba(40,18,6,.55) 2px,transparent 2px) 0 0/100% 33.4%,repeating-linear-gradient(178deg,#7d4f2b 0 7px,#76492710 7px 9px,#855632 9px 17px);background-color:#7a4c29;color:#ffe9c0;border-radius:4px;font-family:"Bree Serif",serif;text-shadow:0 2px 0 #33190a,0 -1px 0 #33190a;--h:2.9em}.cv-farm p{text-shadow:0 1px 0 #33190a}
.cv-marble{background:linear-gradient(115deg,transparent 30%,rgba(120,126,135,.22) 31%,transparent 34% 62%,rgba(120,126,135,.18) 63%,transparent 67%),#f1efea;color:#23252a;border-radius:2px;font-family:Cinzel,serif;font-weight:700;box-shadow:inset 0 0 0 1px #fff,inset 0 0 0 9px #f1efea,inset 0 0 0 10px #a9a7a2,0 10px 24px rgba(0,0,0,.35);--h:2.7em}.cv-marble p{font-weight:600}
.cv-saloon{background:#b3202a;color:#fff3dc;border:3px solid #fff3dc;outline:9px solid #7d121a;border-radius:3px;margin:9px 0 0 9px;font-family:Rye,serif;--h:3.3em}.cover .cv-saloon h1{line-height:1.15;margin-top:-.08em}.cv-saloon p{font:800 .9em/1.3 Nunito,sans-serif}
.cv-yacht{background:#12305c;color:#fff;border:6px double #f3e3bd;border-radius:999px;padding:1em 2.6em .9em;text-align:center;font-family:"Josefin Sans",sans-serif;font-weight:700;--h:2.7em}.cv-yacht h1{padding-top:.14em}
.cv-tourist{background:#6a3a16;border:4px solid #fff;border-radius:12px;font-family:Overpass,sans-serif;font-weight:800;--h:3em}.cv-tourist p{font-weight:700}.cv-tourist p:before{content:"";display:inline-block;width:1.6em;height:1em;margin-right:.5em;vertical-align:-.1em;background:#fff;clip-path:polygon(0 100%,30% 30%,38% 12%,58% 12%,68% 34%,78% 22%,100% 100%)}
.cv-bus{background:#0c0d10;color:#ffb11f;border:8px solid #2b2e34;border-radius:12px;font-family:"Jersey 10",monospace;--h:3.9em;text-shadow:0 0 14px rgba(255,150,0,.55)}.cv-bus h1{text-transform:uppercase;line-height:.8!important}.cv-bus p{font-size:1.2em;line-height:1}
.cv-bus:after{content:"";position:absolute;inset:0;background:linear-gradient(#0c0d10 1px,transparent 1px) 0 0/4px 4px,linear-gradient(90deg,#0c0d10 1px,transparent 1px) 0 0/4px 4px;opacity:.38}
.cv-ticket{background:#ffd23f;color:#7a1020;padding:.9em 2.4em .8em 1.7em;font-family:"Lilita One",sans-serif;clip-path:polygon(0 0,100% 0,100% 40%,97% 50%,100% 60%,100% 100%,0 100%,0 60%,3% 50%,0 40%);--h:3.1em}.cv-ticket p{font:800 .8em/1.3 Nunito,sans-serif;border-top:3px dashed #7a1020;margin-top:8px!important;padding-top:6px}
.cv-passport{background:#1d2f6f;color:#ffe08a;border-left:10px solid #14224f;border-radius:8px 18px 18px 8px;font-family:"Lilita One",sans-serif;--h:3.1em}.cv-passport p{font:800 .8em/1.3 Nunito,sans-serif;margin-top:8px!important}
/* the band */
.cv-band{flex:none;background:var(--band);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 28px;align-items:center;padding:16px max(16px,4vw,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,4vw,env(safe-area-inset-left))}
.cv-line{grid-column:1/-1;font-size:clamp(17px,1.7vw,23px);font-weight:900;display:flex;justify-content:space-between;gap:20px;align-items:baseline}
.cover .cv-more{font-size:15px;font-weight:700;text-decoration:underline;text-underline-offset:4px;white-space:nowrap;padding:8px 0}
.cv-how{display:flex;gap:clamp(18px,3.2vw,52px);align-items:flex-end;margin:0;padding:0;list-style:none}.cv-how li{display:flex;flex-direction:column;align-items:center;gap:7px;font-size:15px;line-height:1.3;text-align:center}
.cv-pic{height:66px;display:flex;align-items:flex-end}.cv-pic svg{height:60px;width:auto}
.cv-k{display:inline-grid;place-items:center;min-width:31px;height:31px;padding:0 8px;border-radius:7px;background:#fff;color:#1b2430;font-size:15px;font-weight:900;box-shadow:0 3px 0 rgba(0,0,0,.35)}.cv-sp{width:104px}
.cv-wasd{display:grid;grid-template-columns:repeat(3,31px);gap:4px}.cv-wasd .cv-k{padding:0;min-width:0}.cv-wasd .cv-k:first-child{grid-column:2}.cv-wasd .cv-k:nth-child(2){grid-row:2;grid-column:1}.cv-wasd .cv-k:nth-child(n+3){grid-row:2}
.cover .cv-go{background:var(--btn);color:var(--ink);border-radius:18px;min-height:84px;padding:0 clamp(26px,3.4vw,52px);font:900 clamp(24px,2.7vw,38px)/1.05 Nunito,sans-serif;box-shadow:0 7px 0 rgba(0,0,0,.35);display:flex;align-items:center;gap:.5em;justify-content:center}
.cover .cv-go:before{content:"";flex:none;width:.72em;height:.86em;background:currentColor;clip-path:polygon(0 0,100% 50%,0 100%)}.cover .cv-go:active{transform:translateY(5px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
.cover.cv-round .cv-go{font-family:"Lilita One",sans-serif;font-weight:400}
.cv-all{border:0;border-radius:16px;background:var(--band);color:#fff;padding:24px 28px;max-width:min(600px,92vw);max-height:88vh;overflow:auto;font:700 16px/1.4 Nunito,system-ui,sans-serif}.cv-all::backdrop{background:rgba(0,0,0,.55)}.cv-all h2{margin:0 0 10px;font:900 26px/1.1 Nunito,sans-serif}.cv-all p{margin:0 0 16px}.cv-all .cred{font-size:13px;color:inherit;opacity:.85;margin:16px 0}
.cv-all .keys{display:grid;grid-template-columns:auto 1fr;gap:9px 16px;align-items:center;margin:0;font-size:inherit}.cv-all .keys b{background:#fff;color:#1b2430;border:0;border-radius:7px;padding:3px 9px;font-weight:900;text-align:center}
.cv-all .cv-x{background:var(--btn);color:var(--ink);border-radius:12px;min-height:48px;padding:0 24px;font-weight:900}
@keyframes cvDrop{from{transform:translateY(-120%)}}@media(prefers-reduced-motion:no-preference){.cv-sign{animation:cvDrop .6s .15s cubic-bezier(.3,1.4,.5,1) backwards}}
/* phone on its side */
@media(max-height:520px){.cv-band{padding-top:8px;padding-bottom:max(10px,env(safe-area-inset-bottom));gap:2px 20px}.cv-line{position:absolute;right:max(16px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 50px)}.cv-line span{display:none}.cover .cv-more{background:rgba(15,20,28,.8);border-radius:999px;padding:0 14px;min-height:44px}.cv-how{gap:26px}.cv-how li{font-size:14px;gap:2px}.cv-pic{height:46px}.cv-pic svg{height:44px}.cover .cv-go{min-height:60px;font-size:24px}.cv-pl{font-size:15px;padding-top:.6em;padding-bottom:.5em}.cv-top{top:max(8px,env(safe-area-inset-top))}.cv-sign{padding-top:18px}}
/* phone upright */
@media(max-width:620px){.cv-band{grid-template-columns:minmax(0,1fr)}.cv-line{font-size:17px;flex-direction:column;gap:0}.cv-how{justify-content:space-between;gap:8px}.cv-how li{flex:1 1 0}.cv-pic svg{height:54px}.cover .cv-go{width:100%;min-height:68px}.cv-top{top:auto;bottom:12px;right:12px}.cv-sign{left:16px}}
`;
const svg=(w,b)=>`<svg viewBox="0 0 ${w} 60" aria-hidden="true">${b}</svg>`,k=s=>`<span class="cv-k">${s}</span>`;
const look=svg(84,'<path d="M4 30 18 18v8h48v-8l14 12-14 12v-8H18v8z" fill="rgba(255,255,255,.45)"/><circle cx="42" cy="30" r="13" fill="#fff"/>');
/* pictures of the controls: [with a keyboard, on a touch screen] */
export const PICS={
 move:[`<span class="cv-wasd">${['W','A','S','D'].map(k).join('')}</span>`,svg(60,'<circle cx="30" cy="30" r="27" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="3"/><circle cx="36" cy="22" r="13" fill="#fff"/>')],
 enter:[k('E'),svg(60,'<circle cx="30" cy="30" r="25" fill="#fff"/><text x="30" y="40" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="28" fill="#1b2430">E</text>')],
 jump:[s=>`<span class="cv-k cv-sp">${s}</span>`,svg(60,'<circle cx="30" cy="30" r="25" fill="#fff"/><path d="M30 14 43 29h-8v9H25v-9h-8zM18 42h24v4H18z" fill="#1b2430"/>')],
 look:[look,look]};
/* the logo of the home page: Fanfan the elephant and the name */
const FANFAN='<svg viewBox="24 50 152 140" aria-hidden="true"><g fill="#aab4c0" stroke="#1f242b" stroke-width="6" stroke-linejoin="round"><path d="M62 64v60l-32-8V72zM138 64v60l32-8V72z"/><path d="M72 56h56l10 10v56l-10 10h-12v26H84v-26H72l-10-10V66zM90 162h20v18l-4 4H94l-4-4z"/></g><path d="M56 80v28l-16-6V86zM144 80v28l16-6V86z" fill="#5f6b7a"/><path d="M74 99l10-9 10 9M106 99l10-9 10 9" fill="none" stroke="#1f242b" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function mountCover(el,{style='plate',title,band='#0a3f86',btn='#ffd23f',ink='#1b2430',round,langs,home,touch,extra=''}){
 if(!document.getElementById('cvCss')){const s=document.createElement('style');s.id='cvCss';s.textContent=CSS;document.head.append(s)}
 el.className='cover hidden'+(round?' cv-round':'');
 el.innerHTML=`<div class="cv-scene"><div class="cv-sign"><div class="cv-pl cv-${style}"><h1 id="stTitle">${title}</h1><p></p></div></div><div class="cv-top">${langs?`<div class="cv-pill cv-lang" id="langSeg" role="group">${langs.map(([c,n])=>`<button type="button" data-l="${c}" aria-label="${n}" title="${n}">${c.toUpperCase()}</button>`).join('')}</div>`:''}<a class="cv-pill cv-logo" href="${home}">${FANFAN}<span>Fanfster <b>Labs</b></span></a></div></div>
 <div class="cv-band"><div class="cv-line"><span></span><button type="button" class="cv-more"></button></div><div class="cv-mid">${extra||'<ul class="cv-how"></ul>'}</div><button type="button" class="cv-go" id="playBtn"></button></div>`;
 const all=document.createElement('dialog'),q=s=>el.querySelector(s);all.className='cv-all';el.after(all);
 for(const e of [el,all])for(const [n,v] of [['--band',band],['--btn',btn],['--ink',ink]])e.style.setProperty(n,v);
 q('.cv-more').onclick=()=>all.showModal();all.onclick=e=>{if(e.target===all||e.target.closest('.cv-x'))all.close()};
 const sign=q('.cv-sign'),pl=q('.cv-pl'),h1=q('h1');
 /* long names shrink until the sign leaves room for the hero */
 function layout(){const w=innerWidth,h=innerHeight,up=w<=620&&h>w;pl.style.setProperty('--k',1);pl.style.width='';const max=up?w-32:w*(h<=520?.44:.46);pl.style.width='max-content';h1.style.width='max-content';const room=max-(pl.offsetWidth-pl.clientWidth)-parseFloat(getComputedStyle(pl).paddingLeft)-parseFloat(getComputedStyle(pl).paddingRight);if(h1.offsetWidth>room)pl.style.setProperty('--k',room/h1.offsetWidth*.985);h1.style.width='';if(pl.offsetWidth>max)pl.style.width=max+'px';
  return {w,h,up,top:up?sign.offsetTop+sign.offsetHeight:0,bottom:h-q('.cv-band').offsetHeight-(up?46:0)}}
 function set(t){if(t.title)h1.innerHTML=t.title;q('.cv-pl p').textContent=t.place;q('.cv-line span').textContent=t.line;const m=q('.cv-more');m.textContent=t.more||'';m.hidden=!t.more;q('.cv-go').textContent=t.play;
  if(t.how)q('.cv-how').innerHTML=t.how.map(([p,n,a])=>`<li><span class="cv-pic">${typeof p[touch?1:0]==='function'?p[0](a):p[touch?1:0]}</span>${n}</li>`).join('');if(t.more)all.innerHTML=`<h2>${t.more}</h2>${t.all}<button type="button" class="cv-x">${t.close}</button>`}
 return {el,set,layout,ready:document.fonts?document.fonts.ready:Promise.resolve()}}
/* how a hero stands on the free part of the screen: distance and angles for a camera that puts a figure of this
   height at fx (0 to 1, across) and in the middle of the scene, with its full height inside */
export function frameHero(L,fov,tall,fill,fx){const t=Math.tan(fov*Math.PI/360),area=Math.max(60,L.bottom-L.top),cy=(L.top+L.bottom)/2,asp=L.w/L.h;
 let d=tall/(fill*area/L.h*2*t);d=Math.max(d,tall*.62/(.5*asp*2*t));return {d,yaw:Math.atan((fx*2-1)*t*asp),pitch:Math.atan((1-2*cy/L.h)*t)}}
