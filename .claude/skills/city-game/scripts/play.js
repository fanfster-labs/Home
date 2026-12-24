#!/usr/bin/env node
/* Drive a city game in headless Chromium.
   node play.js Adventure/osasco.html [--three path/to/three.module.js] [--out dir] [--script file.js] [--mobile] [--shots]
   Without --script it runs the smoke test: start screen, both languages, every mission started and completed, every vehicle driven.
   --script: a file exporting async (page, {shot, out}) => {...}; the page has window.__city (see the end of engine.js).
   --three: a local copy of three.module.js, for machines that cannot reach jsdelivr (npm pack three@0.170.0). */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const av=process.argv.slice(2),opt=k=>{const i=av.indexOf('--'+k);return i<0?null:av[i+1]},has=k=>av.includes('--'+k);
const file=path.resolve(av[0]),root=path.resolve(path.dirname(file)),out=opt('out')||'.';fs.mkdirSync(out,{recursive:true});
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(k=>srv.listen(0,'127.0.0.1',k));const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await b.newPage(has('mobile')?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:+(opt('w')||1100),height:+(opt('h')||650)},deviceScaleFactor:+(opt('dpr')||1)});const bad=[];
 page.on('pageerror',e=>bad.push('pageerror '+(e.stack||e)));page.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))bad.push('console '+m.text())});
 if(opt('three'))await page.route('**/three.module.js',r=>r.fulfill({path:opt('three'),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 await page.route('**/fonts.g*/**',r=>r.abort());
 const t0=Date.now();await page.goto(`http://127.0.0.1:${srv.address().port}/${path.basename(file)}#test`);
 try{await page.waitForFunction(()=>window.__city&&!document.getElementById('loading')||/could not start/.test(document.body.innerText),null,{timeout:150000})}catch(e){bad.push('did not load')}
 console.log('loaded in',Date.now()-t0,'ms');
 const shot=async n=>{await page.evaluate(()=>{const c=window.__city;c.renderer.render(c.scene,c.camera)});await page.screenshot({path:path.join(out,n+'.png')})};
 if(!bad.length||has('force')){await page.evaluate(()=>{window.__city.manual=true;/* run n seconds of game time without drawing */window.run=(s,f)=>{const c=window.__city;for(let i=0;i<s*30;i++){c.step(1/30);if(f&&f(c))return i/30}return s}});
  try{if(opt('script'))await require(path.resolve(opt('script')))(page,{shot,out});else await smoke(page,shot,bad)}catch(e){bad.push('script '+e.stack)}}
 bad.forEach(e=>console.log('PROBLEM',e));console.log(bad.length?'FAILED':'OK');await b.close();srv.close();process.exitCode=bad.length?1:0})();
async function smoke(page,shot,bad){const S=has('shots');if(S)await shot('start');
 for(const l of ['en','pt']){const miss=await page.evaluate(l=>{__city.setLang(l);return [...document.querySelectorAll('[data-t]')].filter(e=>!e.textContent.trim()).map(e=>e.dataset.t)},l);if(miss.length)bad.push(`empty text in ${l}: ${miss}`)}
 await page.click('#playBtn');await page.evaluate(()=>run(2));
 const veh=await page.evaluate(()=>{const c=__city,o={};for(const t of ['car','moto','bike','kombi','fusca','pickup','horse','tractor','lorry']){const ok=k=>c.ROADS.find(r=>k.includes(r.k)&&!r.d&&r.len>150&&!r.samp.some(s=>s.up)),r=ok(['pr','se'])||ok(['te','rs']),s=r.samp[3];c.G.setClosed(true);c.traffic.forEach(q=>{q.m.g.visible=false;q.x=q.z=1e6});const v=c.spawnVehicle(t,s.x,s.z,Math.atan2(s.tx,s.tz),null,s.y);c.enterVehicle(v);c.keys.KeyW=true;run(5);c.keys.KeyW=false;o[t]=Math.round(Math.hypot(v.x-s.x,v.z-s.z));c.exitVehicle(true);c.G.removeVehicle(v)}c.G.setClosed(false);return o});console.log('metres driven in 5 s',veh);for(const k in veh)if(veh[k]<15)bad.push(k+' hardly moves');
 const ms=await page.evaluate(()=>__city.MISSIONS.map(m=>m.id));
 for(const id of ms){const r=await page.evaluate(id=>{const c=__city,m=c.MISSIONS.find(q=>q.id===id);c.setState('play');c.to(m.g.x+12,m.g.z);c.startMission(m);const d=c.active.d;let guard=0;const T0=d.time;const texts=[c.active.m.objective(d)];
   while(c.active&&guard++<200){if(m.L){run(4.2);for(let k=0;k<m.n*m.laps+4&&c.active;k+=3){const p=m.pt(k,0);c.P.veh.x=p.x;c.P.veh.z=p.z;c.P.veh.y=p.y;c.P.veh.h=p.h;c.step(1/30)}break}
    if(d.herd&&(c.P.mode==='veh'||!d.v)){d.herd.forEach(q=>{q.x=q.home.x-60;q.pen=true});c.step(1/30);continue}
    const g=m.targets(d)[0]||(m.steps&&d.left.length?m.S[d.left[0]]:null);if(!g)break;if(c.P.mode==='foot'&&d.v&&g.x===d.v.x){c.to(g.x+1,g.z);c.enterVehicle(d.v);continue}if(c.P.mode==='veh'){c.P.veh.x=g.x;c.P.veh.z=g.z;c.P.veh.y=c.H(g.x,g.z);c.P.veh.speed=0}else c.to(g.x,g.z);c.step(1/30);if(c.active)texts.push(m.objective(d))}
   const ok=c.save.done.includes(id);if(c.active)c.endMission(false);if(c.P.mode==='veh')c.exitVehicle(true);c.setState('play');return {ok,T0,texts:[...new Set(texts)].slice(0,3)}},id);console.log(id,JSON.stringify(r));if(!r.ok)bad.push('mission not completable: '+id)}
 if(S){await page.waitForTimeout(1800);await page.evaluate(()=>{__city.setState('map')});await shot('map')}}
