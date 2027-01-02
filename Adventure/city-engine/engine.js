/* Cidade Aberta engine: a kid-friendly open-world game on a 1:1 map of a real city.
   startCity(city, data, assets) builds everything from a city definition (see osasco/city.js) and the
   map file written by .claude/skills/city-game/scripts/build_city.py. Several cities share this file:
   keep changes backwards compatible and re-run the smoke test for every city that uses it.
   Frame: metres, origin = map centre, +x east, +z south. Heading h: forward = (sin h, cos h). */
import {THREE,createGfx,PLAIN as GPLAIN} from './gfx.js?v=b5e0ade4';
import {FLEET} from './fleet.js?v=b5e0ade4';
import {mountCover,frameHero,PICS} from './cover.js?v=b5e0ade4';
import {createNav,markRings} from './nav.js?v=b5e0ade4';
import * as NATURE from './nature.js?v=b5e0ade4';
import {createLook} from './models.js?v=b5e0ade4';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const sstep=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

/* ================= Page ================= */
const PAGE=`<canvas id="c" tabindex="0"></canvas>
<div id="hud" class="hidden">
 <div class="tl ol"><div id="money"></div><div id="stars"></div></div>
 <div class="tc"><div id="obj"></div><div id="timer" class="ol"></div></div>
 <div class="tr ol"><canvas id="mini" width="340" height="340"></canvas><div id="street"></div><div id="clock"></div><div id="cuias"></div></div>
 <div class="topbtns"><button id="mapBtn" type="button" aria-label="Mapa / Map">🗺</button><button id="pauseBtn" type="button" aria-label="Pausa / Pause">❚❚</button></div>
 <div id="prompt"></div><div id="sub" class="ol" aria-live="polite"></div>
 <div class="br ol hidden" id="vehbox"><div id="speed"></div><div id="vname"></div><div id="radio"></div><div id="stam" class="hidden"><i></i></div></div>
 <div id="touch" class="hidden"><div id="joy"><div id="knob"></div></div>
  <div class="tbtns"><button id="tRadio" type="button">📻</button><button id="tE" type="button">E</button><button id="tRun" type="button">⚡</button><button id="tJump" type="button">⤒</button></div></div>
</div>
<div id="flash"></div><div id="fade"></div><div id="banner" class="ol"></div>
<div id="start" class="hidden"></div>
<div id="dialog" class="screen hidden"><div class="card" role="dialog" aria-modal="true" aria-labelledby="dTitle">
 <div class="giver"><i id="dNum">1</i><div><small id="dWho"></small><h2 id="dTitle"></h2></div></div>
 <p id="dText"></p><p id="dPay" style="font-weight:800;color:var(--ok)"></p>
 <div class="row"><button class="go" id="dGo" type="button" data-t="startM"></button><button class="ghost" id="dNo" type="button" data-t="notNow"></button></div></div></div>
<div id="result" class="screen hidden"><div class="card" role="dialog" aria-modal="true" aria-labelledby="rTitle">
 <h2 id="rTitle"></h2><p id="rText" style="font-weight:800"></p><div class="fact" id="rFact"></div>
 <div class="row"><button class="go" id="rOk" type="button" data-t="ok"></button></div></div></div>
<div id="pause" class="screen hidden"><div class="card" role="dialog" aria-modal="true" aria-labelledby="pTitle">
 <a class="back" href="https://fanfster-labs.github.io/Home/">← Fanfster Labs</a><h2 id="pTitle" data-t="paused"></h2>
 <div class="row"><button class="go" id="resume" type="button" data-t="resume"></button><button class="ghost" id="soundBtn" type="button"></button><button class="ghost" id="assistBtn" type="button"></button><button class="ghost" id="gfxBtn" type="button"></button><button class="ghost" id="abortBtn" type="button" data-t="abort"></button><div class="seg" id="langSeg2"></div></div>
 <h3 style="margin-top:14px;font-size:22px" data-t="missions"></h3><p style="font-size:13px;margin:0;color:var(--soft)" data-t="missionsHint"></p>
 <div class="mlist" id="mlist"></div>
 <h3 style="margin-top:14px;font-size:22px" data-t="controls"></h3><div class="keys" id="keys2"></div>
 <div class="row"><button class="ghost" id="newGame" type="button" data-t="newGame"></button></div></div></div>
<div id="bigmap" class="hidden"><canvas id="mapc" width="1500" height="1500"></canvas><div class="row ol"><span id="mapHintT" data-t="mapHint" style="font-weight:800"></span><button class="ghost" id="mapClose" type="button" data-t="close"></button></div></div>`;

/* Interface text, [Portuguese, English]. A city can override or add keys in city.text. */
const TEXT={
 langLbl:['Idioma','Language'],allKeys:['Todos os controles','All controls'],c1:['Andar e dirigir','Walk and drive'],c2:['Entrar no veículo','Get in or out'],c3:['Pular e frear','Jump and brake'],c4:['Arraste pra olhar','Drag to look'],play:['Jogar','Play'],startM:['Começar missão','Start mission'],notNow:['Agora não','Not now'],ok:['Beleza!','OK!'],
 paused:['Pausado','Paused'],resume:['Continuar','Resume'],abort:['Desistir da missão','Quit mission'],missions:['Missões','Missions'],missionsHint:['Toque numa missão para marcar no mapa.','Tap a mission to mark it on the map.'],
 controls:['Controles','Controls'],newGame:['Novo jogo','New game'],confirmNew:['Apagar todo o progresso e começar de novo?','Erase all progress and start over?'],
 assistOn:['🛟 Ajuda ao dirigir: ligada','🛟 Driving assist: on'],assistOff:['🛟 Ajuda ao dirigir: desligada','🛟 Driving assist: off'],assistTip:['A ajuda ao dirigir está ligada: solte a direção e o veículo segue a rua. Dá para desligar no menu de pausa.','Driving assist is on: let go of the steering and your ride follows the street. You can turn it off in the pause menu.'],soundOn:['🔊 Som ligado','🔊 Sound on'],soundOff:['🔇 Som desligado','🔇 Sound off'],gfx:{auto:['✨ Gráficos: automático','✨ Graphics: auto'],high:['✨ Gráficos: alto','✨ Graphics: high'],medium:['✨ Gráficos: médio','✨ Graphics: medium'],low:['✨ Gráficos: leve','✨ Graphics: light']},mapHint:['Clique ou toque para marcar um destino','Click or tap to set a destination'],close:['Fechar','Close'],
 k1:['Andar / dirigir / pedalar','Walk / drive / pedal'],k2:['Correr · pedalar forte','Run · sprint on the bike'],k3:['Pular · freio de mão','Jump · handbrake'],k4:['Entrar / sair do veículo','Get on / off a vehicle'],k5:['Olhar em volta','Look around'],k6:['Rádio · buzina','Radio · horn'],k7:['Mapa · pausa','Map · pause'],kDrag:['Arrastar','Drag'],space:['Espaço','Space'],
 enter:{car:['E: entrar no carro','E: get in the car'],moto:['E: subir na moto','E: get on the motorcycle'],bike:['E: subir na bicicleta','E: get on the bike'],kombi:['E: entrar na Kombi','E: get in the Kombi van'],fusca:['E: entrar no Fusca','E: get in the Beetle'],pickup:['E: entrar na picape','E: get in the pickup truck'],cyber:['E: entrar na Cybertruck','E: get in the Cybertruck'],horse:['E: montar no cavalo','E: ride the horse'],tractor:['E: subir no trator','E: climb on the tractor'],lorry:['E: entrar no caminhão','E: get in the truck']},
 vname:{car:['Carro','Car'],moto:['Moto','Motorcycle'],bike:['Bicicleta','Bike'],kombi:['Kombi','Kombi van'],fusca:['Fusca','Beetle'],pickup:['Picape','Pickup truck'],cyber:['Cybertruck','Cybertruck'],horse:['Cavalo','Horse'],tractor:['Trator','Tractor'],lorry:['Caminhão','Truck'],police:['Viatura','Police car']},
 slowDown:['Pare para sair','Stop to get out'],noPolice:['Esse é o carro da polícia. Melhor não!','That is the police car. Better not!'],
 helmet:['Capacete na cabeça e partiu!','Helmet on, and off we go!'],wrongVeh:{moto:['Essa missão é de moto!','This mission is for the motorcycle!'],bike:['Essa missão é de bicicleta!','This mission is for the bike!'],car:['Essa missão é de carro!','This mission is for the car!'],kombi:['Essa missão é de Kombi!','This mission is for the Kombi!'],fusca:['Essa missão é de Fusca!','This mission is for the Beetle!']},
 radioOff:['📻 Rádio desligado (R)','📻 Radio off (R)'],radar:[(k,l)=>`Radar! ${k} km/h numa via de ${l}`,(k,l)=>`Speed camera! ${k} km/h in a ${l} zone`],
 hitPed:['Ei! Olha por onde anda!','Hey! Watch where you are going!'],barbeiro:['Ô, barbeiro!','Hey, bad driver!'],knocked:['Ai! Cuidado com os carros!','Ouch! Watch out for the cars!'],
 fined:['MULTADO','FINED'],finedSub:[n=>`A polícia te deu uma multa de ${n}. Devagar na cidade!`,n=>`The police gave you a ${n} ticket. Drive slowly in town!`],lost:['Você despistou a polícia.','You lost the police.'],police:['Polícia','Police'],
 passed:['MISSÃO CUMPRIDA','MISSION PASSED'],failed:['MISSÃO FALHOU','MISSION FAILED'],reward:[n=>`Recompensa: ${n}`,n=>`Reward: ${n}`],rewardUp:[n=>`Recompensa: até ${n}`,n=>`Reward: up to ${n}`],done:['feita','done'],know:['Você sabia?','Did you know?'],
 go:['Já!','Go!'],wp:['Destino marcado','Destination set'],allDone:['Todas as missões feitas!','Every mission done!'],timeUp:['Acabou o tempo!','Time is up!'],
 getIn:{car:['Entre no carro','Get in the car'],moto:['Suba na moto','Get on the motorcycle'],bike:['Suba na bicicleta','Get on the bike'],kombi:['Entre na Kombi','Get in the Kombi van'],fusca:['Entre no Fusca','Get in the Beetle'],pickup:['Entre na picape','Get in the pickup truck'],cyber:['Entre na Cybertruck','Get in the Cybertruck'],horse:['Monte no cavalo','Ride the horse'],tractor:['Suba no trator','Climb on the tractor'],lorry:['Entre no caminhão','Get in the truck']},
 getOut:['Desça do veículo para pegar','Get off the vehicle to pick it up'],aborted:['Você desistiu. Tente de novo quando quiser!','You quit. Try again whenever you like!'],leftRace:['Você saiu da corrida.','You left the race.'],lap:[(l,n,p)=>`Volta ${l}/${n} · posição ${p}º`,(l,n,p)=>`Lap ${l}/${n} · position ${p}`],
 buy:[p=>`E: comprar um lanche (${p})`,p=>`E: buy a snack (${p})`],noMoney:['Faltou dinheiro! Faça uma missão primeiro.','Not enough money! Do a mission first.'],rain:['Começou a garoa!','It started to drizzle!'],hiddenAll:['Você achou todos!','You found them all!'],
 bikeHit:['Cuidado, vai devagar!','Careful, slow down!'],
};

export async function startCity(city,D,assets){
document.body.insertAdjacentHTML('afterbegin',PAGE);
/* city.units 'us': miles, feet and mph on the screen */const US=city.units==='us',KMH=US?2.237:3.6,SPD=US?'mph':'km/h';
const T={...TEXT,...city.text};for(const k of ['enter','vname','getIn'])T[k]={...TEXT[k],...(city.text||{})[k]};
const KEY='cidade-'+city.id;
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(KEY+k);localStorage.setItem(KEY+k,v)}catch(e){return null}};
let saved={};try{const q=store('-save');/* migrate: a city that replaces an older game brings its progress along */saved=q?JSON.parse(q):city.migrate&&city.migrate(k=>localStorage.getItem(k))||{}}catch(e){}
const save=Object.assign({money:0,done:[],found:[]},saved);
const persist=()=>store('-save',JSON.stringify(save));
const LANGS=city.langs||[['pt','Português'],['en','English']];
let lang=store('-lang')||LANGS.some(l=>l[0]===saved.lang)&&saved.lang||LANGS[0][0];
const li=()=>Math.max(0,LANGS.findIndex(l=>l[0]===lang));
const tt=e=>e==null?'':typeof e==='string'?e:e[li()]??e[0];
const t=(k,...a)=>{const v=tt(T[k]);return typeof v==='function'?v(...a):v};
/* currency [before, locale, after], or currencies with one of these per language */
const CUR=city.currency||['R$ ','pt-BR'],fmt=n=>{const c=city.currencies&&city.currencies[li()];return c?c[0]+Math.round(n).toLocaleString(c[1])+(c[2]||''):CUR[0]+Math.round(n).toLocaleString(li()?'en-US':CUR[1])};
/* look of the country: walls, tower (height from which a house is a tower), flat/tile/brick (roof and brick shares), shutters, big (facade of large buildings), noTanks, noWires, whiteLines, stone, plate */
const STY=city.style||{},TOWH=STY.tower||13;
const LOW=matchMedia('(pointer:coarse)').matches;
let R=rng(2822);
document.title=city.title.join(': ');$('c').setAttribute('aria-label','3D '+D.name);

/* ================= Terrain ================= */
const WS=D.size,W0=-WS/2,W1=WS/2;
const u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const HB=new Uint16Array(u8(D.h).buffer),FB=new Uint16Array(u8(D.fh).buffer),CLSP=u8(D.cls);
/* land class per 10 m: 0 built-up, 1 wood, 3 grass, 5 sports pitch, 6 water */
const CW=WS/D.cn,landClass=(x,z)=>{const i=Math.floor((x-W0)/CW),j=Math.floor((z-W0)/CW);if(i<0||j<0||i>=D.cn||j>=D.cn)return 0;const q=j*D.cn+i,b=CLSP[q>>1];return q&1?b&15:b>>4};
function baseH(x,z){const n=D.hn,c=WS/(n-1),u=clamp((x-W0)/c,0,n-1.001),v=clamp((z-W0)/c,0,n-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(p,q)=>HB[q*n+p]/20;return lerp(lerp(g(i,j),g(i+1,j),a),lerp(g(i,j+1),g(i+1,j+1),a),b)}
const F0=-D.fsize/2;
function farH(x,z){const n=D.fn,c=D.fsize/(n-1),u=clamp((x-F0)/c,0,n-1.001),v=clamp((z-F0)/c,0,n-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(p,q)=>FB[q*n+p]/20;return lerp(lerp(g(i,j),g(i+1,j),a),lerp(g(i,j+1),g(i+1,j+1),a),b)}
const HN=500,HC=WS/HN,HM=new Float32Array((HN+1)*(HN+1));
for(let j=0;j<=HN;j++)for(let i=0;i<=HN;i++)HM[j*(HN+1)+i]=baseH(W0+i*HC,W0+j*HC);
function H(x,z){const u=(x-W0)/HC,v=(z-W0)/HC;if(u<0||v<0||u>=HN||v>=HN)return farH(x,z);const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*(HN+1)+i,h10=HM[k+1],h01=HM[k+HN+1];
 if(a+b<=1){const h=HM[k];return h+(h10-h)*a+(h01-h)*b}const h=HM[k+HN+2];return h+(h01-h)*(1-a)+(h10-h)*(1-b)}
function eachNode(x0,x1,z0,z1,f){for(let j=Math.max(0,Math.ceil((z0-W0)/HC));j<=Math.min(HN,Math.floor((z1-W0)/HC));j++)for(let i=Math.max(0,Math.ceil((x0-W0)/HC));i<=Math.min(HN,Math.floor((x1-W0)/HC));i++)f(j*(HN+1)+i,W0+i*HC,W0+j*HC)}
for(const q of city.flat||[]){const l=baseH(q.x,q.z),r0=q.r+q.f;eachNode(q.x-r0,q.x+r0,q.z-r0,q.z+r0,(k,x,z)=>{const d=Math.hypot(x-q.x,z-q.z);if(d<r0)HM[k]+=(l-HM[k])*(1-sstep((d-q.r)/q.f))})}
const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
const bounds=p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);b=Math.max(b,p[i]);c=Math.min(c,p[i+1]);d=Math.max(d,p[i+1])}return [a,b,c,d]};
/* water lies a little under its banks */
const WET=new Uint8Array(HM.length);
const WATER=D.water.map(p=>{const b=bounds(p);let lo=1e9;for(let i=0;i<p.length;i+=2)lo=Math.min(lo,H(p[i],p[i+1]));const big=(b[1]-b[0])*(b[3]-b[2])>40000,y=lo-(big?1.6:.6);eachNode(b[0],b[1],b[2],b[3],(k,x,z)=>{if(inPoly(p,x,z)){WET[k]=1;HM[k]=y-2.5}});return {p,b,y}});
const inWater=(x,z)=>WATER.some(w=>x>w.b[0]&&x<w.b[1]&&z>w.b[2]&&z<w.b[3]&&inPoly(w.p,x,z));

/* ================= Streets ================= */
function resample(p,step,ys){const pts=[];for(let i=0;i<p.length;i+=2)pts.push([p[i],p[i+1]]);let L=0;const cum=[0];for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);cum.push(L)}
 const n=Math.max(1,Math.round(L/step)),o=[];let k=0;for(let i=0;i<=n;i++){const s=L*i/n;while(k<pts.length-2&&cum[k+1]<s)k++;const u=clamp((s-cum[k])/((cum[k+1]-cum[k])||1),0,1),q={x:lerp(pts[k][0],pts[k+1][0],u),z:lerp(pts[k][1],pts[k+1][1],u)};if(ys)q.y=lerp(ys[k],ys[k+1],u);o.push(q)}
 for(let i=1;i<o.length-1;i++){o[i].nx=o[i].x*.5+(o[i-1].x+o[i+1].x)*.25;o[i].nz=o[i].z*.5+(o[i-1].z+o[i+1].z)*.25}for(let i=1;i<o.length-1;i++){o[i].x=o[i].nx;o[i].z=o[i].nz}
 return {samp:o,len:L,step:L/n}}
const ROADS=D.roads.map((r,id)=>{const ys=r.y&&r.y.map((y,i)=>y||baseH(r.p[i*2],r.p[i*2+1]));return {...r,id,name:D.names[r.n||0],...resample(r.p,4,ys)}});
const RG=new Map(),RC=20,rkey=(i,j)=>(i+500)*4000+(j+500);
for(const r of ROADS)r.samp.forEach((s,i)=>{const h=H(s.x,s.z);s.up=s.y!==undefined&&s.y>h+.35;if(!s.up)s.y=h;s.r=r;s.i=i;const a=r.samp[Math.max(0,i-1)],b=r.samp[Math.min(r.samp.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;s.tx=(b.x-a.x)/l;s.tz=(b.z-a.z)/l;const k=rkey(Math.floor(s.x/RC),Math.floor(s.z/RC));let g=RG.get(k);if(!g)RG.set(k,g=[]);g.push(s)});
/* nearest street sample; not = street to ignore, cars = drivable ones only, y = only on that level */
function roadNear(x,z,not,cars,y){let best=1e9,b=null;const i=Math.floor(x/RC),j=Math.floor(z/RC);
 for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const a=RG.get(rkey(i+di,j+dj));if(a)for(const s of a){if(s.r===not||cars&&(s.r.k==='pd'||s.r.k==='cy')||y!==undefined&&Math.abs(s.y-y)>3)continue;const d=(s.x-x)**2+(s.z-z)**2;if(d<best){best=d;b=s}}}
 return {d:Math.sqrt(best),r:b&&b.r,s:b}}
/* distance to the edge of the nearest carriageway other than `not` */
function kerbGap(x,z,not,y){let best=99;const i=Math.floor(x/RC),j=Math.floor(z/RC);for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const a=RG.get(rkey(i+di,j+dj));if(a)for(const s of a){if(s.r===not||y!==undefined&&Math.abs(s.y-y)>2.2)continue;const dx=x-s.x,dz=z-s.z,u=dx*s.tx+dz*s.tz;if(Math.abs(u)>3)continue;const v=Math.abs(dx*s.tz-dz*s.tx)-s.r.w/2;if(v<best)best=v}}return best}
/* SINK: in hilly cities the drawn ground dips a little under the streets, so that it never pokes through them */
const SINK=new Float32Array(HM.length);
{const nw=new Float32Array(HM.length).fill(1e9),ny=new Float32Array(HM.length);
 for(const r of ROADS){const R0=r.w/2+9;for(const s of r.samp){if(s.up)continue;eachNode(s.x-R0,s.x+R0,s.z-R0,s.z+R0,(k,x,z)=>{if(WET[k])return;const e=Math.hypot(x-s.x,z-s.z),d=Math.max(0,e-r.w/2-3)+e*.01;if(d<7&&d<nw[k]){nw[k]=d;ny[k]=s.y}})}}
 for(let k=0;k<HM.length;k++)if(nw[k]<7){HM[k]+=(ny[k]-HM[k])*(1-sstep(nw[k]/7));if(city.hilly&&nw[k]<.6)SINK[k]=.45}
 for(const r of ROADS)for(const s of r.samp){const h=H(s.x,s.z);if(!s.up)s.y=h;else if(s.y<h+.1){s.y=h;s.up=false}s.rise=s.up?s.y-h:0}}
/* small streams of the countryside: a shallow bed under a thread of water, and a culvert where a street crosses */
const STREAMS=(D.streams||[]).map(p=>resample(p,5)),SG=new Set();
for(const r of STREAMS)r.samp.forEach((s,i)=>{const a=r.samp[Math.max(0,i-1)],b=r.samp[Math.min(r.samp.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;s.tx=(b.x-a.x)/l;s.tz=(b.z-a.z)/l;SG.add(Math.round(s.x/6)+','+Math.round(s.z/6))});
if(STREAMS.length){const done=new Set();for(const r of STREAMS)for(const s of r.samp)eachNode(s.x-5,s.x+5,s.z-5,s.z+5,(k,x,z)=>{if(done.has(k)||WET[k]||kerbGap(x,z)<9)return;done.add(k);HM[k]-=.7})}
const inStream=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(SG.has((Math.round(x/6)+i)+','+(Math.round(z/6)+j)))return true;return false};
/* the graph drivers, police and the route finder use */
const NODES=Array.from({length:D.nn},()=>({out:[],x:0,z:0,y:0}));
for(const r of ROADS){const A=NODES[r.a],B=NODES[r.b],p=r.samp[0],q=r.samp[r.samp.length-1];Object.assign(A,{x:p.x,z:p.z});Object.assign(B,{x:q.x,z:q.z});A.y=Math.max(A.y,p.y);B.y=Math.max(B.y,q.y);A.out.push({r,d:1,to:r.b,free:true});B.out.push({r,d:-1,to:r.a,free:!r.o})}
for(const n of NODES)n.deg=n.out.filter(e=>e.r.k!=='cy').length;

/* ---- raised decks: viaducts, bridges and their ramps ---- */
const DG=new Map(),DC=8;
for(const r of ROADS)for(const s of r.samp){if(!s.up)continue;const n=r.samp[Math.min(r.samp.length-1,s.i+1)],p=r.samp[Math.max(0,s.i-1)];s.sl=(n.y-p.y)/((n.i-p.i)*r.step||1);const k=rkey(Math.floor(s.x/DC),Math.floor(s.z/DC));let a=DG.get(k);if(!a)DG.set(k,a=[]);a.push(s)}
function deckAt(x,z,y){let best=-1e9;const i=Math.floor(x/DC),j=Math.floor(z/DC);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=DG.get(rkey(i+a,j+b));if(l)for(const s of l){const dx=x-s.x,dz=z-s.z,u=dx*s.tx+dz*s.tz;if(Math.abs(u)>s.r.step*.75||Math.abs(dx*s.tz-dz*s.tx)>s.r.w/2+.5)continue;const h=s.y+s.sl*u;if(h<=y+1.5&&h>best)best=h}}return best}
/* the surface under something whose feet are at height y */
const ground=(x,z,y)=>Math.max(H(x,z),deckAt(x,z,y));

/* ================= Renderer, sky, materials ================= */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:GPLAIN,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xbcd3e4,150,3600);
const camera=new THREE.PerspectiveCamera(62,1,.3,7000);
const hemi=new THREE.HemisphereLight(0xdfefff,0x8f8a7c,1.25);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2dd,2.4);sun.castShadow=true;sun.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048);
{const c=sun.shadow.camera;c.left=-75;c.right=75;c.top=75;c.bottom=-75;c.near=1;c.far=450}
sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.06;scene.add(sun,sun.target);
const headlight=new THREE.SpotLight(0xfff1c8,0,90,.55,.5,1.2);scene.add(headlight,headlight.target);
const gfx=createGfx({renderer,scene,camera,sun,TEST:location.hash==='#test'}),relief=gfx.relief;Object.assign(gfx.own,city.grade);
/* the low graphics level keeps the simple sky */
const skyU=!GPLAIN?gfx.skyU:{hor:{value:new THREE.Color()},zen:{value:new THREE.Color()},sunD:{value:new THREE.Vector3(0,1,0)},glow:{value:1}};
const sky=gfx.sky||new THREE.Mesh(new THREE.SphereGeometry(6000,24,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;uniform vec3 hor,zen,sunD;uniform float glow;void main(){vec3 d=normalize(v);float h=pow(clamp(d.y,0.,1.),.5);vec3 c=mix(hor,zen,h);float s=max(dot(d,sunD),0.);c+=glow*(vec3(1.,.85,.6)*pow(s,24.)*.25+vec3(1.,.95,.8)*pow(s,900.)*1.5);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));if(GPLAIN){sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)}
const matCache={};
const mat=c=>{if(matCache[c])return matCache[c];const m=new THREE.MeshLambertMaterial({color:c});m.userData.plain=true;return matCache[c]=m};
const plainMat=new THREE.MeshLambertMaterial({vertexColors:true});
const glow=(c,e,i)=>new THREE.MeshLambertMaterial({color:c,emissive:e,emissiveIntensity:i});
const winMat=glow(0x5d7486,0xffc870,0).tune({detail:0}),lampMat=glow(0xfff4d0,0xffe2a0,0),LAMPS=[],headMat=glow(0xfffbe0,0xfff2c0,.2),tailMat=glow(0xb01818,0xff2020,.3),glassMat=mat('#2a3d55');
const sirenR=new THREE.MeshBasicMaterial({color:0xff2a2a}),sirenB=new THREE.MeshBasicMaterial({color:0x2a5aff});
const BOX=new THREE.BoxGeometry(1,1,1),SPH=new THREE.SphereGeometry(1,12,9),CYL=new THREE.CylinderGeometry(1,1,1,12),TOR=new THREE.TorusGeometry(1,.1,6,18);TOR.rotateY(Math.PI/2);
const WHEEL=new THREE.CylinderGeometry(1,1,1,14);WHEEL.rotateZ(Math.PI/2);
function mesh(p,geo,c,x,y,z,sx=1,sy=1,sz=1){const m=new THREE.Mesh(geo,typeof c==='string'?mat(c):c);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const bx=(p,w,h,d,c,x,y,z)=>mesh(p,BOX,c,x,y,z,w,h,d);
const PRISM=(()=>{const g=new THREE.BufferGeometry(),p=[];const A=[-.5,0],B=[.5,0],C=[0,1],v=(q,z)=>[q[0],q[1],z],tri=(a,b,c)=>p.push(...a,...b,...c);
 tri(v(A,.5),v(B,.5),v(C,.5));tri(v(B,-.5),v(A,-.5),v(C,-.5));tri(v(A,-.5),v(A,.5),v(C,.5));tri(v(A,-.5),v(C,.5),v(C,-.5));tri(v(B,.5),v(B,-.5),v(C,-.5));tri(v(B,.5),v(C,-.5),v(C,.5));
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(p.filter((_,i)=>i%3!==1).map(v=>v+.5),2));g.computeVertexNormals();return g})();
function grp(x,z,rot=0,y){const g=new THREE.Group();g.position.set(x,y??H(x,z),z);g.rotation.y=rot;scene.add(g);return g}
/* merge the plain-coloured boxes directly inside every group of an object into one mesh per material */
function bake(root){const gs=[];root.traverse(o=>{if(o.isGroup)gs.push(o)});const v=new THREE.Vector3(),nm=new THREE.Matrix3(),c=new THREE.Color();
 for(const g of gs){const by=new Map();for(const m of [...g.children]){if(!m.isMesh||m.children.length||m.userData.keep)continue;const k=m.material.userData.plain?plainMat:m.material;if(!by.has(k))by.set(k,[]);by.get(k).push(m)}
  for(const [k,l] of by){if(l.length<2&&k!==plainMat)continue;const P=[],N=[],U=[],C=[];for(const m of l){m.updateMatrix();nm.getNormalMatrix(m.matrix);const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry,a=q.attributes;c.copy(m.material.color);for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(m.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);if(a.uv)U.push(a.uv.getX(i),a.uv.getY(i));else U.push(0,0);const e=k.vertexColors&&a.color;C.push(...e?[c.r*e.getX(i),c.g*e.getY(i),c.b*e.getZ(i)]:[c.r,c.g,c.b])}g.remove(m)}
   const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(k.vertexColors)o.setAttribute('color',new THREE.Float32BufferAttribute(C,3));const m=new THREE.Mesh(o,k);m.castShadow=m.receiveShadow=true;g.add(m)}}
 return root}
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;if(rep)x.wrapS=x.wrapT=THREE.RepeatWrapping;return x}
function drawSign(g,text,X,Y,W,Hh,bg,fg){g.fillStyle=bg;g.fillRect(X,Y,W,Hh);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const lines=text.split('\n'),fs=Math.min(Hh*.66/lines.length,W*1.55/Math.max(...lines.map(l=>l.length)));g.font=`800 ${fs}px Nunito, Arial, sans-serif`;lines.forEach((l,i)=>g.fillText(l,X+W/2,Y+Hh/2+(i-(lines.length-1)/2)*fs*1.1,W*.94))}
function sign(p,text,w,h,bg,fg,x,y,z,ry=0){const tex=canvasTex(512,Math.max(32,Math.round(512*h/w)),(g,W,Hh)=>drawSign(g,text,0,0,W,Hh,bg,fg));const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:tex,gfx:{detail:0},roughness:.45,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.12}));m.position.set(x,y,z);m.rotation.y=ry;p.add(m);return m}

/* ================= Colliders ================= */
/* lo..hi is the height range a collider acts in, so that you can pass under a viaduct or over a roof */
const CG=new Map(),CC=16;
function addCol(c,lo=-1e9,hi=1e9){c.lo=lo;c.hi=hi;const b=[c.x-c.r,c.x+c.r,c.z-c.r,c.z+c.r];
 for(let i=Math.floor(b[0]/CC);i<=Math.floor(b[1]/CC);i++)for(let j=Math.floor(b[2]/CC);j<=Math.floor(b[3]/CC);j++){const k=rkey(i,j);let a=CG.get(k);if(!a)CG.set(k,a=[]);a.push(c)}return c}
const circCol=(x,z,r,lo,hi)=>addCol({t:'c',x,z,r},lo,hi);
const obbCol=(x,z,rot,w,d,lo,hi)=>addCol({t:'o',x,z,c:Math.cos(rot),s:Math.sin(rot),hw:w/2,hd:d/2,r:Math.hypot(w,d)/2},lo,hi);
function wallCol(x0,z0,x1,z1,th,lo,hi){const L=Math.hypot(x1-x0,z1-z0);if(L>.05)obbCol((x0+x1)/2,(z0+z1)/2,Math.atan2(x1-x0,z1-z0),th,L+th*.6,lo,hi)}
function boxPush(x,z,x0,x1,z0,z1,r){const px=clamp(x,x0,x1),pz=clamp(z,z0,z1),dx=x-px,dz=z-pz,d2=dx*dx+dz*dz;if(d2>=r*r)return null;
 if(d2>1e-8){const d=Math.sqrt(d2),nx=dx/d,nz=dz/d;return [px+nx*r,pz+nz*r,nx,nz]}
 const l=x-x0,rr=x1-x,tp=z-z0,bt=z1-z,m=Math.min(l,rr,tp,bt);return m===l?[x0-r,z,-1,0]:m===rr?[x1+r,z,1,0]:m===tp?[x,z0-r,0,-1]:[x,z1+r,0,1]}
function resolve(x,z,r,y=H(x,z)){let n=null;
 for(let pass=0;pass<2;pass++){const i0=Math.floor((x-r)/CC),i1=Math.floor((x+r)/CC),j0=Math.floor((z-r)/CC),j1=Math.floor((z+r)/CC);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=CG.get(rkey(i,j));if(a)for(const c of a){if(y<c.lo||y>c.hi)continue;const dx=x-c.x,dz=z-c.z,RR=r+c.r,d2=dx*dx+dz*dz;if(d2>=RR*RR)continue;
   if(c.t==='c'){const d=Math.sqrt(d2)||.001;n={x:dx/d,z:dz/d};x=c.x+n.x*RR;z=c.z+n.z*RR}
   else{const q=boxPush(dx*c.c-dz*c.s,dx*c.s+dz*c.c,-c.hw,c.hw,-c.hd,c.hd,r);if(q){x=c.x+q[0]*c.c+q[1]*c.s;z=c.z-q[0]*c.s+q[1]*c.c;n={x:q[2]*c.c+q[3]*c.s,z:-q[2]*c.s+q[3]*c.c}}}}}}
 const m=22;if(x<W0+m){x=W0+m;n={x:1,z:0}}if(x>W1-m){x=W1-m;n={x:-1,z:0}}if(z<W0+m){z=W0+m;n={x:0,z:1}}if(z>W1-m){z=W1-m;n={x:0,z:-1}}
 return {x,z,n}}
function free(x,z,r,y=H(x,z)){if(Math.abs(x)>W1-24||Math.abs(z)>W1-24)return false;const i0=Math.floor((x-r)/CC),i1=Math.floor((x+r)/CC),j0=Math.floor((z-r)/CC),j1=Math.floor((z+r)/CC);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=CG.get(rkey(i,j));if(a)for(const c of a){if(y<c.lo||y>c.hi)continue;const dx=x-c.x,dz=z-c.z,RR=r+c.r;if(dx*dx+dz*dz>=RR*RR)continue;if(c.t==='c'||boxPush(dx*c.c-dz*c.s,dx*c.s+dz*c.c,-c.hw,c.hw,-c.hd,c.hd,r))return false}}return true}
const RESERVED=[];const reserve=(x,z,r)=>RESERVED.push({x,z,r});
const reservedHit=(x,z,r)=>RESERVED.some(q=>(q.x-x)**2+(q.z-z)**2<(q.r+r)**2);
/* a free place at the kerb nearest to (x,z), off the carriageway unless park is set; h = along the street, face = towards it */
function spot(x,z,o={}){const off=o.off??1.1,clear=o.clear??1,rmax=o.max??140;let best=null,bd=1e9;const c=Math.ceil(rmax/RC),i0=Math.floor(x/RC),j0=Math.floor(z/RC);
 for(let i=i0-c;i<=i0+c;i++)for(let j=j0-c;j<=j0+c;j++)for(const s of RG.get(rkey(i,j))||[]){const r=s.r;if(s.up||r.k==='mw'||r.k==='cy'||r.l||(r.k==='sv'&&!o.service)||s.i<1||s.i>r.samp.length-2)continue;const d=Math.hypot(s.x-x,s.z-z);if(d>rmax||d>bd+14)continue;
  for(const sd of [-1,1]){const u=r.w/2+(o.park?1.2:off),px=s.x+s.tz*sd*u,pz=s.z-s.tx*sd*u,e=Math.hypot(px-x,pz-z);if(e<bd&&free(px,pz,clear)&&!reservedHit(px,pz,clear*.6)&&kerbGap(px,pz,r)>clear*.6&&deckAt(px,pz,1e8)<H(px,pz)+.5){bd=e;best={x:px,z:pz,h:Math.atan2(-s.tx*sd,-s.tz*sd),face:Math.atan2(-s.tz*sd,s.tx*sd),s}}}}
 return best||{x,z,h:0,face:0}}
/* a free place anywhere near (x,z) */
function findFree(x,z,r,rd=0,n=900){for(let k=0;k<n;k++){const a=k*2.4,q=Math.sqrt(k)*1.3,px=x+Math.cos(a)*q,pz=z+Math.sin(a)*q;if(free(px,pz,r)&&!reservedHit(px,pz,r)&&!inWater(px,pz)&&(!rd||kerbGap(px,pz)>rd))return {x:px,z:pz}}return {x,z}}

/* ================= Ground, water ================= */
const texLoad=u=>new Promise(ok=>{const i=new Image();i.onload=()=>{const x=new THREE.Texture(i);x.colorSpace=THREE.SRGBColorSpace;x.flipY=false;x.anisotropy=8;x.needsUpdate=true;ok(x)};i.onerror=()=>ok(null);i.src=u});
const [groundTex,farTex]=await Promise.all([texLoad(assets.ground),texLoad(assets.far)]);
const nr=rng(5);
const detailTex=canvasTex(512,512,(g,W)=>{g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,W,W);for(let i=0;i<24000;i++){const v=nr()<.5?50+nr()*50:150+nr()*80;g.fillStyle=`rgba(${v},${v},${v},.3)`;const s=1+nr()*3;g.fillRect(nr()*W,nr()*W,s,s)}},true);detailTex.colorSpace=THREE.NoColorSpace;
const frostU={value:0};
const terrainMat=new THREE.MeshLambertMaterial({map:groundTex,roughness:.95,gfx:{detail:1,road:true}}),farMat=new THREE.MeshLambertMaterial({map:farTex,vertexColors:true,roughness:1,gfx:{detail:0}});terrainMat.extraKey='terrain';
terrainMat[GPLAIN?'onBeforeCompile':'extra']=sh=>{sh.uniforms.det={value:detailTex};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW;uniform sampler2D det;'+(city.frost?'uniform float frost;':'')).replace('#include <map_fragment>','#include <map_fragment>\nfloat d1=texture2D(det,vW*.21).r,d2=texture2D(det,vW*.037+.3).r;diffuseColor.rgb*=.5+d1*.55+d2*.4;'+(city.frost?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.93),frost*clamp(.45+d1*.7+d2*.35,0.,1.));':''));if(city.frost)sh.uniforms.frost=frostU};
farMat.extraKey='far';/* woods and broken ground on the land around the map */
farMat[GPLAIN?'onBeforeCompile':'extra']=sh=>{sh.uniforms.det={value:detailTex};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvF=position.xz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vF;uniform sampler2D det;').replace('#include <map_fragment>','#include <map_fragment>\nfloat f1=texture2D(det,vF*.0011).r-.5,f2=texture2D(det,vF*.00037+.3).r-.5,f3=texture2D(det,vF*.00013+.6).r-.5;diffuseColor.rgb*=clamp(1.+f1*1.1+f2*1.5+f3*1.3,.4,1.7);')};
let farY=null;const farSpots=[];
{const nN=new Float32Array(HM.length*3);for(let j=0;j<=HN;j++)for(let i=0;i<=HN;i++){const k=j*(HN+1)+i,x=HM[j*(HN+1)+Math.max(0,i-1)]-HM[j*(HN+1)+Math.min(HN,i+1)],z=HM[Math.max(0,j-1)*(HN+1)+i]-HM[Math.min(HN,j+1)*(HN+1)+i],y=2*HC,l=Math.hypot(x,y,z);nN[k*3]=x/l;nN[k*3+1]=y/l;nN[k*3+2]=z/l}
 const Q=50;for(let cj=0;cj<HN;cj+=Q)for(let ci=0;ci<HN;ci+=Q){const P0=[],N=[],U=[],I=[];for(let j=0;j<=Q;j++)for(let i=0;i<=Q;i++){const a=ci+i,b=cj+j,k=b*(HN+1)+a;P0.push(W0+a*HC,HM[k]-SINK[k],W0+b*HC);N.push(nN[k*3],nN[k*3+1],nN[k*3+2]);U.push(a/HN,b/HN);if(i<Q&&j<Q){const q=j*(Q+1)+i;I.push(q,q+Q+1,q+1,q+1,q+Q+1,q+Q+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P0,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const m=new THREE.Mesh(g,terrainMat);m.receiveShadow=true;scene.add(m)}
 /* the land around the map: the real relief, drawn finer, with ridges and gullies on its slopes, bare rock where it is steep and woods between */
 const n0=D.fn,K=LOW?2:3,n=(n0-1)*K+1,c=D.fsize/(n-1),P0=[],U=[],I=[],C=[],ins=(x,z)=>x>W0&&x<W1&&z>W0&&z<W1,F=(i,j)=>FB[clamp(j,0,n0-1)*n0+clamp(i,0,n0-1)]/20,cub=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 const hh=(i,j)=>{const x=i/K,z=j/K,a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b,r=q=>cub(F(a-1,b+q),F(a,b+q),F(a+1,b+q),F(a+2,b+q),u);return u||v?cub(r(-1),r(0),r(1),r(2),v):F(a,b)},G0=n0>1?D.fsize/(n0-1):1;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=F0+i*c,z=F0+j*c,a=Math.round(i/K),b=Math.round(j/K),sl=Math.hypot(F(a+1,b)-F(a-1,b),F(a,b+1)-F(a,b-1))/(2*G0),edge=sstep((Math.max(Math.abs(x),Math.abs(z))-W1)/260),amp=sstep((sl-.07)/.3)*edge,q=NATURE.ridge(x*.0017+5,z*.0017+9,4,5),e=NATURE.fbm(x*.006,z*.006,7,3),h=hh(i,j);
  P0.push(x,h+(ins(x,z)?-30:2)+(q-.4)*amp*230,z);U.push(i/(n-1),j/(n-1));const rock=sstep((sl-.42+(e-.5)*.5)/.22)*.8*edge,wood=sstep((sl-.1)/.18)*(1-rock)*sstep((e-.3)/.25)*.5*edge,s0=Math.max(.7,1+(q-.42)*amp*2.4+(e-.5)*.4*edge),mixT=(k,r,w)=>s0*(k*(1-rock-wood)+r*rock+w*wood);if(city.farLight){const k=1+city.farLight*edge*sstep((sl-.05)/.2);C.push(mixT(k,1.75*k,.75*k),mixT(k*1.08,1.6*k,k),mixT(k*.96,1.55*k,.62*k))}else C.push(mixT(1,1.75,.62),mixT(1,1.6,.86),mixT(1,1.55,.55));
  if(i<n-1&&j<n-1&&!(ins(x,z)&&ins(x+c,z+c))){const q=j*n+i;I.push(q,q+n,q+1,q+1,q+n,q+n+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P0,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();scene.add(new THREE.Mesh(g,farMat));
 farY=(x,z)=>{const u=clamp((x-F0)/c,0,n-1.001),v=clamp((z-F0)/c,0,n-1.001),i=u|0,j=v|0,q=j*n+i,a=u-i,b=v-j,Y=k=>P0[k*3+1];return lerp(lerp(Y(q),Y(q+1),a),lerp(Y(q+n),Y(q+n+1),a),b)};
 /* where the satellite colours are green and dark there are woods: trees go on for a while beyond the map */
 try{const m=farTex.image,cv=document.createElement('canvas');cv.width=m.width;cv.height=m.height;const q=cv.getContext('2d',{willReadFrequently:true});q.drawImage(m,0,0);const px=q.getImageData(0,0,m.width,m.height).data,R=rng(91),N=LOW?9000:26000,A=W1+(LOW?700:1200);
  for(let k=0;k<N&&farSpots.length<(LOW?1200:5000);k++){const x=(R()*2-1)*A,z=(R()*2-1)*A,d=Math.max(Math.abs(x),Math.abs(z))-W1;if(d<14||R()<d/(A-W1)*.7)continue;const i=(Math.floor((z-F0)/D.fsize*m.height)*m.width+Math.floor((x-F0)/D.fsize*m.width))*4,g=px[i+1];if(g<px[i]*1.02||g<px[i+2]*1.08||g>118)continue;const y=farY(x,z);if(y<1)continue;farSpots.push([x,y,z,.8+R()*.6,R()*6.28])}}catch(e){}}
const waterMat=new THREE.MeshLambertMaterial({color:city.waterColor||'#55604a',emissive:'#1b2218',emissiveIntensity:GPLAIN?1:.35,gfx:{water:true}});
for(const w of WATER){const sh=[];for(let i=0;i<w.p.length;i+=2)sh.push(new THREE.Vector2(w.p[i],-w.p[i+1]));const g=new THREE.ShapeGeometry(new THREE.Shape(sh));g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,waterMat);m.position.y=w.y;scene.add(m);gfx.waters.push(m);
 for(let i=0;i<w.p.length;i+=2){const j=(i+2)%w.p.length,x0=w.p[i],z0=w.p[i+1],x1=w.p[j],z1=w.p[j+1],ln=Math.hypot(x1-x0,z1-z0),dn=(()=>{for(let k=0;k<=ln;k+=2.5)if(deckAt(lerp(x0,x1,k/(ln||1)),lerp(z0,z1,k/(ln||1)),1e8)>-1e8)return true;return false})(),n=Math.ceil(ln/(dn?3:12));for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n,xa=lerp(x0,x1,a),za=lerp(z0,z1,a),xb=lerp(x0,x1,b),zb=lerp(z0,z1,b);if(Math.abs(xa)>W1||Math.abs(za)>W1)continue;let dk=-1e9;if(dn)for(const [p,q] of [[0,0],[2.6,0],[-2.6,0],[0,2.6],[0,-2.6]]){const e=deckAt((xa+xb)/2+p,(za+zb)/2+q,1e8);if(e>-1e8)dk=dk>-1e8?Math.min(dk,e):e}wallCol(xa,za,xb,zb,3,-1e9,dk>-1e8?Math.min(w.y+3.6,dk-.5):w.y+3.6)}}}

/* ================= Geometry store: quads collected per map chunk and material ================= */
const _c=new THREE.Color();
function Store(cs){const m=new Map();const S={
 get(x,z,key){const k=Math.floor(x/cs)+','+Math.floor(z/cs)+','+key;let b=m.get(k);if(!b)m.set(k,b={key,p:[],n:[],u:[],c:[],i:[]});return b},
 raw(b,v,uv,col,tri){const [A,B,C]=v,ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2],bx=C[0]-A[0],by=C[1]-A[1],bz=C[2]-A[2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const k=b.p.length/3;_c.set(col);for(let q=0;q<v.length;q++){b.p.push(v[q][0],v[q][1],v[q][2]);b.n.push(nx,ny,nz);b.u.push(uv[q][0],uv[q][1]);b.c.push(_c.r,_c.g,_c.b)}b.i.push(k,k+1,k+2);if(!tri)b.i.push(k,k+2,k+3)},
 quad(o,key,q,col,uv=[[0,0],[1,0],[1,1],[0,1]]){S.raw(S.get(o.x,o.z,key),q.map(p=>o.f(p[0],p[1],p[2])),uv,col)},
 tri(o,key,q,col,uv=[[0,0],[1,0],[.5,1]]){S.raw(S.get(o.x,o.z,key),q.map(p=>o.f(p[0],p[1],p[2])),uv,col,true)},
 cube(o,key,x0,x1,y0,y1,z0,z1,col,s=1/12){const U=l=>[[0,y0*s],[l*s,y0*s],[l*s,y1*s],[0,y1*s]],w=x1-x0,d=z1-z0,Q=S.quad;
  Q(o,key,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],col,U(w));Q(o,key,[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],col,U(w));Q(o,key,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],col,U(d));Q(o,key,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],col,U(d));Q(o,key,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],col,[[0,0],[w*s,0],[w*s,d*s],[0,d*s]])},
 /* gable roof over w x d, ridge along the longer side */
 gable(o,w,d,h,rh,ov,key,col,wallKey,wallCol){const ax=d>w,Pp=(a,y,b)=>ax?[b,y,a]:[a,y,b],L=ax?d:w,B=ax?w:d,l=L/2+ov,b=B/2+ov,e=h-rh*ov/(B/2),T0=h+rh,sl=Math.hypot(b,rh);for(const s of [1,-1]){let q=[Pp(-l*s,e,b*s),Pp(l*s,e,b*s),Pp(l*s,T0,0),Pp(-l*s,T0,0)],uv=[[0,0],[L*.35,0],[L*.35,sl*.45],[0,sl*.45]];if(ax){q=q.reverse();uv=uv.reverse()}S.quad(o,key,q,col,uv);
  let g=[Pp(L/2*s,h,B/2*s),Pp(L/2*s,h,-B/2*s),Pp(L/2*s,T0-.03,0)];if(ax)g=g.reverse();S.tri(o,wallKey,g,wallCol,[[0,.02],[.02,.02],[.01,.03]])}},
 flush(mats,parent=scene,shadow=true){const out=[];for(const b of m.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Int8BufferAttribute(b.n.map(v=>Math.round(v*127)),3,true));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setIndex(b.i);const q=new THREE.Mesh(g,mats[b.key]);q.castShadow=shadow;q.receiveShadow=true;parent.add(q);out.push(q)}m.clear();return out}};return S}
const frame3=(x,y,z,rot)=>{const c=Math.cos(rot),s=Math.sin(rot);return (a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c]};

/* ================= Street surfaces ================= */
function roadTex(kind){return canvasTex(256,512,(g,W,Hh)=>{const rr=rng(kind.length*77+kind.charCodeAt(0)),spk=(n,a,b,al)=>{for(let i=0;i<n;i++){const v=a+rr()*(b-a);g.fillStyle=`rgba(${v},${v*.98},${v*.95},${al})`;g.fillRect(rr()*W,rr()*Hh,1+rr()*2,1+rr()*2)}};
 if(kind==='pd'){g.fillStyle='#c9c4b8';g.fillRect(0,0,W,Hh);for(let y=0;y<Hh/32;y++)for(let x=0;x<W/32;x++){const v=(x+y)%2?186+rr()*18:150+rr()*18;g.fillStyle=`rgb(${v+8},${v},${v-10})`;g.fillRect(x*32+1,y*32+1,30,30)}if(STY.stone){spk(2500,60,230,.12);return}g.fillStyle='rgba(150,60,50,.5)';for(const x of [.1,.84])g.fillRect(W*x,0,W*.06,Hh);spk(4000,60,230,.12)}
 else if(kind==='walk'){g.fillStyle='#b4afa6';g.fillRect(0,0,W,Hh);if(STY.stone){g.strokeStyle='rgba(60,58,56,.4)';g.lineWidth=2;for(let y=0;y<8;y++)for(let x=0;x<3;x++)g.strokeRect(x*86+(y%2)*43-43,y*64,86,64);spk(4000,70,220,.2);return}/* São Paulo style pavement pattern */g.fillStyle='rgba(70,68,66,.35)';for(let y=0;y<8;y++)for(let x=0;x<4;x++)if((x+y)%2){g.beginPath();g.moveTo(x*64,y*64);g.lineTo(x*64+64,y*64);g.lineTo(x*64+64,y*64+64);g.closePath();g.fill()}spk(4000,70,220,.2)}
 else if(kind==='di'){g.fillStyle='#9c7d5c';g.fillRect(0,0,W,Hh);for(let i=0;i<900;i++){const v=rr();g.fillStyle=v<.5?'rgba(96,70,46,.12)':'rgba(206,178,140,.13)';g.beginPath();g.ellipse(rr()*W,rr()*Hh,4+rr()*22,8+rr()*40,0,0,7);g.fill()}for(const x of [.24,.72]){const q=g.createLinearGradient(W*(x-.09),0,W*(x+.13),0);q.addColorStop(0,'rgba(92,68,46,0)');q.addColorStop(.5,'rgba(92,68,46,.42)');q.addColorStop(1,'rgba(92,68,46,0)');g.fillStyle=q;g.fillRect(W*(x-.09),0,W*.22,Hh)}spk(5200,70,215,.25)}
 else if(kind==='pv'){g.fillStyle='#77746f';g.fillRect(0,0,W,Hh);for(let y=0;y<Hh/16;y++)for(let x=-1;x<W/28+1;x++){const v=132+rr()*42;g.fillStyle=`rgb(${v},${v*.98},${v*.94})`;g.fillRect(x*28+(y%2)*14+1,y*16+1,26,14)}spk(3000,60,210,.12)}
 else if(kind==='cy'){g.fillStyle='#a5483c';g.fillRect(0,0,W,Hh);g.fillStyle='#eee';g.fillRect(4,0,8,Hh);g.fillRect(W-12,0,8,Hh);spk(4000,60,200,.15)}
 else{g.fillStyle=kind==='mw'?'#66666a':'#59595c';g.fillRect(0,0,W,Hh);spk(9000,45,135,.3);for(let i=0;i<8;i++){g.fillStyle='rgba(32,33,36,.22)';g.fillRect(rr()*W*.85,rr()*Hh,18+rr()*50,20+rr()*70)}for(let i=0;i<4;i++){const x=rr()*W*.9,y=rr()*Hh;g.fillStyle='#4a4a4c';g.beginPath();g.arc(x+12,y,11,0,7);g.fill();g.strokeStyle='#6b6b6e';g.lineWidth=2;g.stroke()}}},true)}
const rm=(k,f,o={},t=roadTex(k))=>new THREE.MeshLambertMaterial({map:t,gfx:{road:true,detail:.8,relief:relief(t.image,{size:512,depth:k==='pv'||k==='pd'?1.5:k==='walk'?.8:1,rough:.84})},polygonOffset:true,polygonOffsetFactor:-f,polygonOffsetUnits:-f*4,...o});
const roadMats={cy:rm('cy',1),pd:rm('pd',1.5),as:rm('as',2),mw:rm('mw',2.5),walk:rm('walk',1.2),di:rm('di',1.4),pv:rm('pv',1.6)};
const lineMat=(c,f)=>new THREE.MeshLambertMaterial({color:c,gfx:{road:true,detail:.7},roughness:.6,polygonOffset:true,polygonOffsetFactor:-f,polygonOffsetUnits:-f*4}),whiteM=lineMat('#e9e7dd',4),yellowM=lineMat(STY.whiteLines?'#e9e7dd':'#e2b02a',4);
const surf=s=>s.up?s.y:null;
/* strip along samples; off is to the left, positive or negative */
function ribbon(S0,w,yo,o={}){const P0=[],U=[],I=[],N=[],cols=o.cols||1;let acc=0,prev=-1;for(let i=0;i<S0.length;i++){const s=S0[i];if(i)acc+=Math.hypot(s.x-S0[i-1].x,s.z-S0[i-1].z);const c=o.off||0;
  if(o.skip&&o.skip(s.x+s.tz*c,s.z-s.tx*c,s,i)){prev=-1;continue}const k=P0.length/3;for(let q=0;q<=cols;q++){const u=c+w/2-w*q/cols,x=s.x+s.tz*u,z=s.z-s.tx*u,h=H(x,z);P0.push(x,(s.up?Math.max(s.y,h):h)+yo,z);N.push(0,1,0);U.push(q/cols*(o.u||1),acc/(o.v||12))}
  if(prev>=0)for(let q=0;q<cols;q++)I.push(prev+q,prev+q+1,k+q,prev+q+1,k+q+1,k+q);prev=k}return {P0,U,I,N}}
function meshOf(list,m,o={}){const by=new Map();for(const r of list){if(!r.P0.length)continue;const k=Math.floor(r.P0[0]/850)+','+Math.floor(r.P0[2]/850);if(!by.has(k))by.set(k,{P:[],U:[],N:[],I:[]});const b=by.get(k),n=b.P.length/3;for(const v of r.P0)b.P.push(v);for(const v of r.U)b.U.push(v);for(const v of r.N)b.N.push(v);for(const v of r.I)b.I.push(v+n)}
 for(const b of by.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.U,2));g.setIndex(b.I);const q=new THREE.Mesh(g,m);q.receiveShadow=true;q.castShadow=!!o.cast;scene.add(q)}}
const major=r=>r.k==='mw'||r.k==='tr'||r.k==='pr'||r.k==='se',surfKey=r=>r.d?'di':STY.paver&&(r.k==='rs'||r.k==='sv')?'pv':r.k==='cy'||r.k==='pd'?r.k:r.k==='mw'||r.k==='tr'?'mw':'as';
{const L={cy:[],pd:[],di:[],pv:[],as:[],mw:[]},rw=new Array(NODES.length).fill(0),rk=[];for(const r of ROADS){L[surfKey(r)].push(ribbon(r.samp,r.w,r.k==='cy'?.09:.1,{cols:Math.ceil(r.w/(city.hilly?1.8:4)),v:14,u:Math.max(1,Math.round(r.w/8))}));if(r.k!=='cy')for(const n of [r.a,r.b])if(r.w>rw[n]){rw[n]=r.w;rk[n]=surfKey(r)}}
 // round the joints
 NODES.forEach((n,i)=>{if(!rw[i])return;const q=rw[i]/2,P0=[n.x,0,n.z],U=[.5,0],N=[0,1,0],I=[],y=n.y,up=y>H(n.x,n.z)+.35;P0[1]=(up?y:H(n.x,n.z))+.1;for(let k=0;k<14;k++){const a=k/14*Math.PI*2,x=n.x+Math.cos(a)*q,z=n.z+Math.sin(a)*q;P0.push(x,(up?y:H(x,z))+.1,z);U.push(.5+Math.cos(a)*.3,Math.sin(a)*.3);N.push(0,1,0);I.push(0,(k+1)%14+1,k+1)}L[rk[i]].push({P0,U,I,N})});
 for(const k in L)meshOf(L[k],roadMats[k]);if(STREAMS.length)meshOf(STREAMS.map(r=>ribbon(r.samp,2.4,.16,{cols:2,v:6,skip:(x,z)=>Math.abs(x)>W1||Math.abs(z)>W1||kerbGap(x,z)<.6})),waterMat)}
/* pavements, kerbs, lane markings */
{const walks=[],kerbs=[],W=[],Y=[];for(const r of ROADS){const n=r.samp.length;if(['mw','cy','pd','sv'].includes(r.k)||r.l||r.d||STY.verge&&r.k==='tr'){}else for(const sd of [1,-1]){const sk=(x,z,s)=>s.up||kerbGap(x,z,r)<.9;walks.push(ribbon(r.samp,1.9,.2,{off:sd*(r.w/2+.95),v:8,skip:sk}));kerbs.push(ribbon(r.samp,.18,.22,{off:sd*(r.w/2+.02),skip:sk}))}
  if(r.d||STY.paver&&r.k==='rs'||r.len<26||r.w<5.4||r.k==='pd'||r.k==='cy'||r.k==='sv')continue;const m0=NODES[r.a].deg>2?3:0,m1=NODES[r.b].deg>2?3:0,dash=r.samp.filter((s,i)=>i>=m0&&i<n-m1);if(dash.length<3)continue;
  const strip=(arr,off,solid)=>{for(let i=0;i<dash.length-1;i+=solid?dash.length:2){const q=ribbon(solid?dash:dash.slice(i,i+2),.14,.13,{off});arr.push(q)}};
  if(r.o){const lanes=Math.max(1,Math.round(r.w/3.4));for(let k=1;k<lanes;k++)strip(W,-r.w/2+r.w*k/lanes,false);if(major(r)){strip(W,r.w/2-.25,true);strip(W,-r.w/2+.25,true)}}
  else if(major(r)){strip(Y,.14,true);strip(Y,-.14,true)}else strip(Y,0,false)}
 meshOf(walks,roadMats.walk);meshOf(kerbs,mat('#d8d5cc'));meshOf(W,whiteM);meshOf(Y,yellowM)}
/* zebra crossings at their mapped positions */
{const tx=canvasTex(128,64,(g,W,Hh)=>{g.clearRect(0,0,W,Hh);g.fillStyle='#f1efe6';for(let i=0;i<8;i++)g.fillRect(i*16+3,2,9,60)},true),m=new THREE.MeshLambertMaterial({map:tx,gfx:{road:true,detail:.7},roughness:.6,transparent:true,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-26}),L=[];
 for(const [x,z] of D.crossings){const q=roadNear(x,z,null,true);if(!q.s||q.d>6||q.s.up||q.r.k==='sv')continue;const s=q.s,P0=[],U=[],N=[],w=q.r.w-.5;for(const [a,b] of [[-1,-1.7],[1,-1.7],[-1,1.7],[1,1.7]]){const X=x+s.tz*a*w/2+s.tx*b,Z=z-s.tx*a*w/2+s.tz*b;P0.push(X,H(X,Z)+.16,Z);U.push((a+1)/2*w/5,(b>0)?1:0);N.push(0,1,0)}L.push({P0,U,N,I:[0,2,1,1,2,3]})}
 meshOf(L.map(r=>({...r,I:[0,1,2,1,3,2,0,2,1,1,2,3]})),m)}

/* decks: side walls, parapets and pillars */
{const st=Store(425),con='#a7a399';const seen=[];
 for(const r of ROADS){const S0=r.samp;for(let i=0;i<S0.length-1;i++){const a=S0[i],b=S0[i+1];if(!a.up&&!b.up)continue;const ra=a.up?a.y:H(a.x,a.z),rb=b.up?b.y:H(b.x,b.z),rise=Math.max(a.rise,b.rise),open=rise>3,o={x:a.x,z:a.z,f:(x,y,z)=>[x,y,z]};
   for(const sd of [1,-1]){const u=sd*(r.w/2+.3),x0=a.x+a.tz*u,z0=a.z-a.tx*u,x1=b.x+b.tz*u,z1=b.z-b.tx*u,mx=(x0+x1)/2,mz=(z0+z1)/2,my=(ra+rb)/2,joined=kerbGap(mx,mz,r,my)<.8||kerbGap(x0,z0,r,ra)<.5||kerbGap(x1,z1,r,rb)<.5;const bot0=open?ra-1:H(x0,z0)-.6,bot1=open?rb-1:H(x1,z1)-.6,top=joined||rise<.6?.06:.85;
    const q=[[x0,bot0,z0],[x1,bot1,z1],[x1,rb+top,z1],[x0,ra+top,z0]];st.quad(o,'plain',sd>0?q:[...q].reverse(),con);
    if(top>.1){const v=sd*(r.w/2+.02),X0=a.x+a.tz*v,Z0=a.z-a.tx*v,X1=b.x+b.tz*v,Z1=b.z-b.tx*v,p=[[X0,ra,Z0],[X1,rb,Z1],[X1,rb+top,Z1],[X0,ra+top,Z0]];st.quad(o,'plain',sd>0?[...p].reverse():p,'#bab6ac');const t0=[[x0,ra+top,z0],[x1,rb+top,z1],[X1,rb+top,Z1],[X0,ra+top,Z0]];st.quad(o,'plain',sd>0?t0:t0.reverse(),'#c9c5ba')}
    if(!joined&&rise>.6)wallCol(x0,z0,x1,z1,.5,open?Math.min(ra,rb)-1.6:-1e9,Math.max(ra,rb)+2.5)}
   if(open){const w=r.w/2+.3,q=[[a.x+a.tz*w,ra-1,a.z-a.tx*w],[a.x-a.tz*w,ra-1,a.z+a.tx*w],[b.x-b.tz*w,rb-1,b.z+b.tx*w],[b.x+b.tz*w,rb-1,b.z-b.tx*w]];st.quad(o,'plain',q,'#7f7b73');
    if(!seen.some(p=>Math.hypot(p.x-a.x,p.z-a.z)<19)&&roadNear(a.x,a.z,r,false,H(a.x,a.z)).d>9&&!D.rails.some(l=>{for(let k=0;k<l.length-2;k+=2){const x0=l[k],z0=l[k+1],dx=l[k+2]-x0,dz=l[k+3]-z0,u=clamp(((a.x-x0)*dx+(a.z-z0)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(a.x-x0-dx*u,a.z-z0-dz*u)<4)return true}return false})){seen.push(a);if((city.noPillars||[]).some(q=>Math.hypot(q[0]-a.x,q[1]-a.z)<q[2]))continue;const rot=Math.atan2(a.tx,a.tz),gy=H(a.x,a.z),oo={x:a.x,z:a.z,f:frame3(a.x,gy,a.z,rot)},hh=ra-1-gy;st.cube(oo,'plain',-1.1,1.1,-3,hh,-.6,.6,'#9a968c');st.cube(oo,'plain',-r.w*.38,r.w*.38,hh-.9,hh,-.7,.7,'#a29e94');obbCol(a.x,a.z,rot,2.2,1.2,-1e9,ra-2)}}}}
 st.flush({plain:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})})}

/* ================= Buildings ================= */
const vm=(map,o={})=>{const {depth,rough,gloss,...q}=o;return new THREE.MeshLambertMaterial({map,vertexColors:true,gfx:{relief:relief(map.image,{depth,rough,gloss,size:gloss&&!LOW?512:256})},...q})};
const nz=(g,W,Hh,n,al)=>{for(let i=0;i<n;i++){const v=nr()*255;g.fillStyle=`rgba(${v},${v},${v},${al})`;g.fillRect(nr()*W,nr()*Hh,1+nr()*3,1+nr()*3)}};
/* facades: one tile = 4 bays x 4 floors = 12 x 12 m; a second canvas holds the windows that glow at night */
const facMats=[];
function facade(cell,o={}){const W=512,q=128,E=document.createElement('canvas');E.width=E.height=W;const e=E.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,W,W);const GL=document.createElement('canvas');GL.width=GL.height=W;const gz=GL.getContext('2d');gz.fillStyle='#000';gz.fillRect(0,0,W,W);gz.fillStyle='#fff';
 const map=canvasTex(W,W,g=>{g.fillStyle=o.bg||'#f3f1ec';g.fillRect(0,0,W,W);nz(g,W,W,5000,.05);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const win=(X,Y,w,h,fr='#e9e7e0',gl='#46586a')=>{g.fillStyle=fr;g.fillRect(x*q+X-4,y*q+Y-4,w+8,h+8);const gr=g.createLinearGradient(0,y*q+Y,0,y*q+Y+h);gr.addColorStop(0,'#6d8296');gr.addColorStop(1,gl);g.fillStyle=gr;g.fillRect(x*q+X,y*q+Y,w,h);gz.fillRect(x*q+X,y*q+Y,w,h);g.fillStyle=fr;g.fillRect(x*q+X+w/2-1.5,y*q+Y,3,h);if(nr()<(o.lit??.45)){e.fillStyle=['#ffcf7d','#ffe0a8','#ffb95e','#cfe4ff'][Math.floor(nr()*4)];e.globalAlpha=.55+nr()*.45;e.fillRect(x*q+X,y*q+Y,w,h);e.globalAlpha=1}};cell(g,x*q,y*q,win,x,y)}},true);
 const em=new THREE.CanvasTexture(E);em.colorSpace=THREE.SRGBColorSpace;em.wrapS=em.wrapT=THREE.RepeatWrapping;const m=vm(map,{gloss:GL,emissive:0xffffff,emissiveMap:em,emissiveIntensity:0});facMats.push(m);return m}
const BM={
 house:facade((g,X,Y,win,x)=>{if(STY.shutters){win(42,30,44,62);g.fillStyle=x%2?'#5d7a5e':'#8a6a4c';for(const u of [20,90]){g.fillRect(X+u,Y+27,18,68)}g.fillStyle='rgba(0,0,0,.18)';for(const u of [20,90])for(let k=0;k<11;k++)g.fillRect(X+u,Y+30+k*6,18,2);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(X,Y+118,128,6);return}win(36,36,56,48);g.fillStyle='rgba(0,0,0,.10)';g.fillRect(X+28,Y+90,72,6)},{lit:.5}),
 side:facade((g,X,Y,win,x,y)=>{if((x+y*3)%5===1)win(48,40,34,34)},{lit:.4}),
 ...(STY.wood?{wood:facade((g,X,Y,win,x,y)=>{for(let i=0;i<8;i++){const v=nr()*.16;g.fillStyle=`rgba(${i%2?255:0},${i%2?245:0},${i%2?230:0},${v})`;g.fillRect(X+i*16,Y,16,128);g.fillStyle='rgba(30,18,10,.42)';g.fillRect(X+i*16,Y,2,128)}if((x+y)%2===0)win(38,38,52,46,'#f1ece0')},{lit:.5,bg:'#f3eee6'})}:{}),
 aptA:facade((g,X,Y,win,x)=>{g.fillStyle='rgba(0,0,0,.13)';g.fillRect(X,Y+118,128,10);if(x%2){g.fillStyle='rgba(40,40,46,.35)';g.fillRect(X+8,Y+14,112,104);win(20,22,88,70);g.fillStyle='#dcd9d0';g.fillRect(X+6,Y+80,116,36);g.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<9;i++)g.fillRect(X+12+i*12,Y+84,3,28)}else win(34,34,60,52)}),
 aptB:facade((g,X,Y,win)=>{g.fillStyle='rgba(150,95,70,.55)';g.fillRect(X,Y,20,128);g.fillRect(X+108,Y,20,128);win(30,30,68,56);g.fillStyle='rgba(0,0,0,.15)';g.fillRect(X+20,Y+120,88,8)}),
 office:facade((g,X,Y,win)=>{g.fillStyle='#8b99a6';g.fillRect(X,Y,128,128);win(5,12,118,86,'#aeb8c0','#2e4459');g.fillStyle='#c5ccd2';g.fillRect(X,Y+106,128,14)},{lit:.6}),
 glass:facade((g,X,Y,win,x,y)=>{const v=(x*7+y*3)%4;g.fillStyle=['#6f8ea6','#7a99ae','#64839c','#86a3b5'][v];g.fillRect(X,Y,128,128);win(3,6,58,108,'#9fb4c2',['#2c4a63','#35556f','#294459','#3d607a'][v]);win(67,6,58,108,'#9fb4c2',['#35556f','#294459','#3d607a','#2c4a63'][v]);g.fillStyle='rgba(20,32,44,.35)';g.fillRect(X,Y+118,128,10)},{lit:.35}),
 ware:facade((g,X,Y,win,x,y)=>{for(let i=0;i<16;i++){g.fillStyle=i%2?'rgba(0,0,0,.05)':'rgba(255,255,255,.35)';g.fillRect(X+i*8,Y,4,128)}if(y===1)win(8,20,112,28,'#c9ccce','#5a6a76')},{lit:.25,bg:'#dfe1e0'}),
 brick:vm(canvasTex(256,256,(g,W,Hh)=>{g.fillStyle='#b5a99c';g.fillRect(0,0,W,Hh);for(let y=0;y<16;y++)for(let x=-1;x<9;x++){const v=nr()*36;g.fillStyle=`rgb(${176+v},${98+v*.7},${66+v*.5})`;g.fillRect(x*32+(y%2)*16+1,y*16+1,30,13)}},true)),
 tile:vm(canvasTex(256,256,(g,W,Hh)=>{for(let y=0;y<8;y++)for(let x=0;x<12;x++){const v=nr()*50,X=x*W/12,Y=y*32,gr=g.createLinearGradient(X,0,X+W/12,0);gr.addColorStop(0,`rgb(${120+v*.4},${80+v*.3},${66+v*.3})`);gr.addColorStop(.45,`rgb(${215+v},${180+v},${168+v})`);gr.addColorStop(1,`rgb(${112+v*.4},${74+v*.3},${60+v*.3})`);g.fillStyle=gr;g.fillRect(X,Y,W/12+1,32);g.fillStyle='rgba(30,14,8,.5)';g.fillRect(X,Y+29,W/12+1,3)}},true),{side:THREE.DoubleSide}),
 sheet:vm(canvasTex(256,256,(g,W,Hh)=>{for(let x=0;x<W;x++){const v=205+36*Math.sin(x/W*Math.PI*24);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,1,Hh)}for(let i=0;i<50;i++){g.fillStyle='rgba(90,70,50,.10)';g.fillRect(nr()*W,nr()*Hh,4+nr()*22,30+nr()*90)}},true),{side:THREE.DoubleSide}),
 slab:vm(canvasTex(256,256,(g,W,Hh)=>{g.fillStyle='#cfcbc2';g.fillRect(0,0,W,Hh);nz(g,W,Hh,6000,.08);for(let i=0;i<9;i++){g.fillStyle='rgba(50,48,44,.10)';g.beginPath();g.arc(nr()*W,nr()*Hh,14+nr()*36,0,7);g.fill()}},true)),
 plain:plainMat,win:winMat};
/* a row of shops: 4 bays of 3 m, one storey */
{const E=document.createElement('canvas');E.width=512;E.height=128;const e=E.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,512,128);const m=canvasTex(512,128,g=>{g.fillStyle='#d9d5cb';g.fillRect(0,0,512,128);for(let x=0;x<4;x++){const X=x*128;if(x===1||x===2&&false){g.fillStyle='#a9afb3';g.fillRect(X+8,18,112,110);g.fillStyle='rgba(60,66,70,.55)';for(let y=22;y<128;y+=9)g.fillRect(X+8,y,112,2)}else{const gr=g.createLinearGradient(0,18,0,128);gr.addColorStop(0,'#3a4a58');gr.addColorStop(1,'#6b7a86');g.fillStyle=gr;g.fillRect(X+8,18,112,110);for(let k=0;k<7;k++){g.fillStyle=['#d8574a','#e9c04a','#5b9bd1','#8ec06c','#efe7d6'][Math.floor(nr()*5)];g.fillRect(X+14+k*14,70+nr()*20,10,30)}g.fillStyle='#e6e3da';g.fillRect(X+61,18,5,110);e.fillStyle='#ffdca0';e.globalAlpha=.8;e.fillRect(X+8,18,112,110)}}},true);
 const em=new THREE.CanvasTexture(E);em.colorSpace=THREE.SRGBColorSpace;em.wrapS=THREE.RepeatWrapping;BM.shop=vm(m,{emissive:0xffffff,emissiveMap:em,emissiveIntensity:0});facMats.push(BM.shop)}
const SIGNS=city.signs,SCOL=[['#c0392b','#fff'],['#1d6b3a','#fff'],['#f3f1ea','#1f4e8c'],['#f2c230','#5a2010'],['#1f4e8c','#fff'],['#7a2f8c','#ffe9b8'],['#e8632a','#fff']];
BM.sign=new THREE.MeshLambertMaterial({map:canvasTex(1024,2048,g=>{for(let i=0;i<32;i++)drawSign(g,SIGNS[i%SIGNS.length],(i%2)*512,Math.floor(i/2)*128,512,128,...SCOL[i%7])}),emissive:0xffffff,emissiveIntensity:.06});BM.sign.emissiveMap=BM.sign.map;facMats.push(BM.sign);

const BLD=[];{const A=new Int16Array(u8(D.b).buffer);for(let i=0;i<D.nb;i++){const q=A[i*5+4];BLD.push({i,x:A[i*5]/10,z:A[i*5+1]/10,a:A[i*5+2]/10,b:A[i*5+3]/10,an:(q&255)/255*Math.PI-Math.PI/2,h:Math.max(2.8,q>>8)})}for(const [i,h] of D.tall||[])BLD[i].h=h;
 D.bp.forEach(([h,rf,p],k)=>{let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}x/=p.length/2;z/=p.length/2;const b=bounds(p);BLD.push({i:D.nb+k,x:(b[0]+b[1])/2,z:(b[2]+b[3])/2,a:b[1]-b[0],b:b[3]-b[2],an:0,h,poly:p,roofOnly:rf,cx:x,cz:z})})}
/* no house may stand on a street: trim the footprints that the map puts partly on the carriageway */
const TRIM={cut:0,gone:0,poly:0};
for(const b of BLD){if(b.roofOnly)continue;const R0=Math.hypot(b.a,b.b)/2+12,i0=Math.floor((b.x-R0)/RC),i1=Math.floor((b.x+R0)/RC),j0=Math.floor((b.z-R0)/RC),j1=Math.floor((b.z+R0)/RC),L=[];for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const s of RG.get(rkey(i,j))||[])if(!s.up&&s.r.k!=='sv'&&s.r.k!=='cy')L.push(s);if(!L.length)continue;
 if(b.poly){const n=L.filter(s=>inPoly(b.poly,s.x,s.z)).length;if(n&&b.a*b.b<1800){b.skip=true;TRIM.poly++}else if(n)b.over=true;continue}
 let {x,z,a,b:d}=b;const c=Math.cos(-b.an),q=Math.sin(-b.an);let hit=0;for(const s of L){const hw=s.r.w/2+(s.r.k==='pd'?.1:.7),dx=s.x-x,dz=s.z-z,u=dx*c-dz*q,v=dx*q+dz*c,A=a/2,B=d/2,ex=u-clamp(u,-A,A),ez=v-clamp(v,-B,B);if(ex*ex+ez*ez>=hw*hw)continue;hit++;
  const cut=[[A-(u-hw),d,-1,0],[(u+hw)+A,d,1,0],[B-(v-hw),a,0,-1],[(v+hw)+B,a,0,1]].sort((p,o)=>p[0]*p[1]-o[0]*o[1])[0],m=cut[0]+.01;if(cut[2])a-=m;else d-=m;if(a<3||d<3)break;const mu=cut[2]*m/2,mv=cut[3]*m/2;x+=mu*c+mv*q;z+=-mu*q+mv*c}
 if(hit){if(a<3||d<3){b.skip=true;TRIM.gone++}else{Object.assign(b,{x,z,a,b:d});TRIM.cut++}}}
/* a city claims a mapped building: skip = the city models it, or wall/kind/sign to dress it */
const mark=(x,z,o={},min=60)=>{let b=null,d=1e9;for(const q of BLD){if(q.a*q.b<min||q.mark)continue;const e=q.poly&&inPoly(q.poly,x,z)?0:Math.hypot(q.x-x,q.z-z);if(e<d){d=e;b=q}}if(!b)return null;b.mark=true;Object.assign(b,o);return b};
/* the buses and taxis of the city: see fleet.js */
const FL=city.fleet||FLEET[city.id]||{},fleet=k=>{const l=FL[k];if(!l)return k==='taxi'?{id:'t0',body:'#f3f3f0',sign:['TAXI','#ffffff','#1b1c1f']}:undefined;let s=0;for(const q of l)s+=q[1];let x=Math.random()*s;for(const q of l)if((x-=q[1])<0)return q[0];return l[0][0]};
const LK=createLook({canvasTex,low:LOW,busStripe:city.busStripe,THREE,mesh,mat,bake,plainMat,headMat,tailMat,glassMat,lampMat,sirenR,sirenB,SPH}),makePerson=o=>LK.person(o),makeVehicleMesh=(type,color,o)=>LK.vehicle(type,color,o||fleet(type));
/* animals that live in a place: G.addAnimal(kind, look, x, z, {r: how far they wander, h, big}); see updateAnimals */
const ANIM=[],CHIM=[];
function addAnimal(kind,look,x,z,o={}){const a=LK.animal(kind,look);a.phase=Math.random()*6;a.g.position.set(x,H(x,z)+(kerbGap(x,z)<0?.1:0),z);a.g.rotation.y=o.h??Math.random()*6.28;scene.add(a.g);const q={kind,a,g:a.g,x,z,h:a.g.rotation.y,home:{x,z,r:o.r??0},tx:x,tz:z,wait:Math.random()*5,v:0,call:4+Math.random()*20,ai:null,big:kind==='cow'||kind==='horse',far:kind==='cow'||kind==='horse'?LOW?170:270:LOW?80:140,...o.set};ANIM.push(q);return q}
/* plants and stones of nature.js for the city files: G.plant(parent, maker, scale, x, y, z, turn) */
const treeMat=new THREE.MeshLambertMaterial({vertexColors:true}),plant=(p,f,s=1,x=0,y=0,z=0,ry=0,l=LOW?1:2)=>{const m=mesh(p,NATURE.grow(f,l),treeMat,x,y,z,s,s,s);m.rotation.y=ry;return m};
const G={TRIM,LOW,NATURE,plant,treeMat,WATER,makePerson,makeVehicleMesh,FL,addAnimal,ANIM,animal:LK.animal,gait:LK.gait,CHIM,roadMats,STREAMS,W1,THREE,scene,camera,city,D,H,ground,ROADS,NODES,roadNear,kerbGap,mark,BLD,mesh,bx,mat,grp,sign,canvasTex,glow,winMat,lampMat,glassMat,plainMat,BOX,SPH,CYL,TOR,PRISM,WHEEL,Store,BM,frame3,ribbon,meshOf,resample,circCol,obbCol,wallCol,free,findFree,spot,reserve,inPoly,bake,rng,clamp,lerp,tt,tex:drawSign};
if(city.buildings)city.buildings(G);
const GLASSC=['#ffffff','#dfeaf2','#cfe0ea','#e6e2d8','#c9d6dc','#f0e4d4','#d6e6e2'],PASTEL=STY.walls||['#efe3c8','#f6f3ec','#dfe6df','#e9cfa6','#cfdde4','#ecd0c2','#d8d2c2','#f0d99a','#c9d8c0','#e2b99a','#ffffff','#b9cfd8','#d9a58c','#c7c2ba'],TILEC=STY.tiles||['#c07050','#b5664a','#c98260','#a85c44','#b98a74'],SHEETC=['#c9ccce','#b0b4b6','#d8d8d4','#a79a8c'],TOWERC=['#f1ede4','#e6dccb','#dfe3e4','#e9d3bd','#d3c3b0','#f7f5f0','#cfd6da'];
{const st=Store(425),V=[[0,0],[1,0],[1,1],[0,1]];
 for(const b of BLD){if(b.skip)continue;const rr=rng(b.i*131+7);
  if(b.poly){const p=b.poly,n=p.length/2;let lo=1e9,hi=-1e9,ar=0;for(let i=0;i<n;i++){const h=H(p[i*2],p[i*2+1]),j=(i+1)%n;lo=Math.min(lo,h);hi=Math.max(hi,h);ar+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1]}const y=lerp(lo,hi,.6)+.1,top=y+b.h,o={x:b.x,z:b.z,f:(x,Y,z)=>[x,Y,z]};b.y=y;b.face=0;b.w=b.a;b.d=b.b;
   const gl=STY.glass&&b.h>STY.glass,wall=b.wall||(gl?GLASSC:b.h>TOWH?TOWERC:PASTEL)[Math.floor(rr()*7)],key=b.kind||(gl?(rr()<.75?'glass':'office'):b.h>TOWH?(rr()<.5?'aptA':'aptB'):Math.abs(ar/2)>900&&!(STY.big&&b.h>5.5)?(rr()<.75?'ware':'office'):'house');
   const pts=[];for(let i=0;i<n;i++)pts.push(new THREE.Vector2(p[i*2],-p[i*2+1]));const roofB=st.get(b.x,b.z,'slab'),k=roofB.p.length/3;_c.set((STY.polyRoof||['#d6d3cb','#b9b6ae','#c8a893','#dedede'])[Math.floor(rr()*4)]);for(const q of pts){roofB.p.push(q.x,top,-q.y);roofB.n.push(0,1,0);roofB.u.push(q.x/9,q.y/9);roofB.c.push(_c.r,_c.g,_c.b)}for(const f of THREE.ShapeUtils.triangulateShape(pts,[])){const [A,B,C]=f,cr=(pts[B].x-pts[A].x)*(pts[C].y-pts[A].y)-(pts[B].y-pts[A].y)*(pts[C].x-pts[A].x);roofB.i.push(k+A,k+(cr>0?B:C),k+(cr>0?C:B))}
   if(b.roofOnly)for(const f of THREE.ShapeUtils.triangulateShape(pts,[])){roofB.i.push(k+f[0],k+f[2],k+f[1])}
   let acc=0;for(let i=0;i<n;i++){const j=(i+1)%n,x0=p[i*2],z0=p[i*2+1],x1=p[j*2],z1=p[j*2+1],L=Math.hypot(x1-x0,z1-z0),y0=b.roofOnly?top-.7:lo-1.5,q=[[x0,y0,z0],[x1,y0,z1],[x1,top+.5,z1],[x0,top+.5,z0]],uv=[[acc/12,(y0-y)/12],[(acc+L)/12,(y0-y)/12],[(acc+L)/12,(b.h+.5)/12],[acc/12,(b.h+.5)/12]];st.quad(o,b.roofOnly?'plain':key,ar>0?[q[1],q[0],q[3],q[2]]:q,wall,ar>0?[uv[1],uv[0],uv[3],uv[2]]:uv);acc+=L;if(!b.roofOnly)wallCol(x0,z0,x1,z1,.9,-1e9,top)}continue}
  const rn=roadNear(b.x,b.z,null,false),toR=rn.s?Math.atan2(rn.s.x-b.x,rn.s.z-b.z):0,base=-b.an;let best=0,bd=9;for(let k=0;k<4;k++){const e=Math.abs(wrapA(base+k*Math.PI/2-toR));if(e<bd){bd=e;best=k}}
  b.face=wrapA(base+best*Math.PI/2);b.w=best%2?b.b:b.a;b.d=best%2?b.a:b.b;const {w,d}=b,c=Math.cos(b.face),s=Math.sin(b.face);let y=-1e9,lo=1e9;for(const u of [-1,1])for(const v of [-1,1]){const h=H(b.x+u*w/2*c+v*d/2*s,b.z-u*w/2*s+v*d/2*c);y=Math.max(y,h);lo=Math.min(lo,h)}y=lerp(lo,y,.7)+.1;b.y=y;b.lo=lo;b.fx=b.x+s*d/2;b.fz=b.z+c*d/2;
  const o={x:b.x,z:b.z,f:frame3(b.x,y,b.z,b.face)},A=w*d,h=b.h,road=rn.d-d/2-(rn.r?rn.r.w/2:0);b.road=road;b.o=o;obbCol(b.x,b.z,b.face,w+.05,d+.05,-1e9,y+h);
  const tower=h>TOWH&&A<2200,big=!tower&&A>420,front=rn.r&&(major(rn.r)||rn.r.k==='te'||rn.r.k==='pd');b.shop=!b.mark&&!tower&&road<7&&A>38&&(front?rr()<.8:rr()<.13)&&!(big&&A>1500);b.tower=tower;b.big=big;
  const gl=STY.glass&&h>STY.glass,wall=b.wall||(gl?GLASSC[Math.floor(rr()*7)]:tower?TOWERC[Math.floor(rr()*7)]:PASTEL[Math.floor(rr()*14)]);b.wallC=wall;const key=b.kind||(gl?(rr()<.7?'glass':'office'):tower?['aptA','aptB','aptA','office'][Math.floor(rr()*4)]:big?(STY.big&&h>5.5?STY.big:b.shop||rr()<.25?'office':'ware'):!b.shop&&rr()<(STY.brick??.13)?'brick':STY.wood&&!b.shop&&(A<30||rr()<STY.wood)?'wood':'house'),side=key==='house'?'side':key,s2=key==='brick'?1/1.6:1/12,b0=lo-y-1.5,y1=b.shop?3.2:b0;
  const wall1=key==='wood'&&!b.wall?['#b07a4e','#9a6640','#c79a68','#9fb8b0','#d8d0bc','#7f97b0','#b9a98c','#c7b48c'][Math.floor(rr()*8)]:wall;const face=(k,x0,x1,z,Y0,Y1,sx)=>st.quad(o,k,[[x0,Y0,z],[x1,Y0,z],[x1,Y1,z],[x0,Y1,z]],k==='brick'?'#fff':wall1,[[0,Y0*s2],[Math.max(1,Math.round((x1-x0)/3))*3*s2,Y0*s2],[Math.max(1,Math.round((x1-x0)/3))*3*s2,Y1*s2],[0,Y1*s2]]);
  if(b.shop){st.quad(o,'shop',[[-w/2,b0<0?0:b0,d/2],[w/2,0,d/2],[w/2,3.2,d/2],[-w/2,3.2,d/2]],'#fff',[[0,0],[Math.max(1,Math.round(w/3))/4,0],[Math.max(1,Math.round(w/3))/4,1],[0,1]]);st.quad(o,'plain',[[-w/2,b0,d/2],[w/2,b0,d/2],[w/2,0,d/2],[-w/2,0,d/2]],'#8d877c')}
  if(h>y1+.2||!b.shop)face(key,-w/2,w/2,d/2,b.shop?3.2:b0,Math.max(h,b.shop?3.25:0));
  const U=l=>Math.max(1,Math.round(l/3))*3*s2,wc=side==='brick'?'#fff':wall1;st.quad(o,side,[[w/2,b0,-d/2],[-w/2,b0,-d/2],[-w/2,h,-d/2],[w/2,h,-d/2]],wc,[[0,b0*s2],[U(w),b0*s2],[U(w),h*s2],[0,h*s2]]);
  for(const e of [1,-1])st.quad(o,side,[[e*w/2,b0,e*d/2],[e*w/2,b0,-e*d/2],[e*w/2,h,-e*d/2],[e*w/2,h,e*d/2]],wc,[[0,b0*s2],[U(d),b0*s2],[U(d),h*s2],[0,h*s2]]);
  // roof
  const sp=Math.min(w,d),q=rr();b.top=h;const flatRoof=(c0,k='slab')=>{st.quad(o,k,[[-w/2,h,d/2],[w/2,h,d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],c0,[[0,0],[w/9,0],[w/9,d/9],[0,d/9]])};
  if(tower){flatRoof('#bdb9b0');const t0=Math.min(3.6,sp*.3);st.cube(o,'plain',-t0,t0,h,h+3.2,-t0*.8,t0*.8,wall);for(const [x0,x1,z0,z1] of [[-w/2,w/2,d/2-.2,d/2],[-w/2,w/2,-d/2,-d/2+.2],[-w/2,-w/2+.2,-d/2,d/2],[w/2-.2,w/2,-d/2,d/2]])st.cube(o,'plain',x0,x1,h-.1,h+1,z0,z1,wall)}
  else if(big){if(q<.7){const rh=clamp(sp*.09,.8,3.4);st.gable(o,w,d,h,rh,.4,STY.big&&h>5.5?'tile':'sheet',(STY.big&&h>5.5?TILEC:SHEETC)[Math.floor(rr()*4)],'plain',wall);b.top=h+rh}else flatRoof('#d4d1c8')}
  else if(sp<3.4||q<(b.flatK??STY.flat??.3)){flatRoof(['#c9c5bb','#b3aea4','#c4a596'][Math.floor(rr()*3)]);b.flat=true}
  else if(q<(STY.tile??.8)||STY.wood&&key==='wood'){const rh=clamp(sp*.24,.8,2.4);st.gable(o,w,d,h,rh,Math.min(.45,.2+Math.max(0,road)*.1),'tile',TILEC[Math.floor(rr()*5)],'plain',wall1);b.top=h+rh}
  else{const c0=SHEETC[Math.floor(rr()*4)];st.quad(o,'sheet',[[-w/2,h+.05,d/2],[w/2,h+.05,d/2],[w/2,h+.9,-d/2],[-w/2,h+.9,-d/2]],c0,[[0,0],[w*.35,0],[w*.35,1],[0,1]]);b.top=h+.9}
  if(b.smoke||STY.chimneys&&!big&&!tower&&A>36&&rr()<STY.chimneys){const px=w*.3,pz=-d*.22;st.cube(o,'brick',px-.32,px+.32,h-.4,b.top+.7,pz-.32,pz+.32,'#fff');const q=o.f(px,b.top+.8,pz);CHIM.push({x:q[0],y:q[1],z:q[2],acc:rr(),b})}}
 st.flush(BM)}
/* smoke from the chimneys: at night, in the frost, and always from buildings marked smoke:true */
const puffs=[],puffMat=CHIM.length?new THREE.SpriteMaterial({map:canvasTex(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}),color:0xdddddd,transparent:true,opacity:.5,depthWrite:false}):null;
function updateSmoke(dt){if(!puffMat)return;for(const c of CHIM){if(c.cold||!(c.on||c.b.smoke||night>.5||frostK>.4)||Math.abs(c.x-camera.position.x)>200||Math.abs(c.z-camera.position.z)>200)continue;c.acc+=dt;if(c.acc>.55&&puffs.length<(LOW?50:120)){c.acc=0;const s=new THREE.Sprite(puffMat.clone());s.position.set(c.x,c.y,c.z);scene.add(s);puffs.push({s,life:0})}}
 for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.life+=dt;p.s.position.y+=dt*1.4;p.s.position.x+=dt*.6;p.s.scale.setScalar(.8+p.life*.8);p.s.material.opacity=.45*(1-p.life/4);if(p.life>4){scene.remove(p.s);p.s.material.dispose();puffs.splice(i,1)}}}
/* street-level detail (doors, awnings, signs, water tanks) is built around the player only */
const DCELL=64,DET=new Map();for(const b of BLD){if(b.skip||b.poly)continue;const k=Math.floor(b.x/DCELL)+','+Math.floor(b.z/DCELL);let c=DET.get(k);if(!c)DET.set(k,c={x:(Math.floor(b.x/DCELL)+.5)*DCELL,z:(Math.floor(b.z/DCELL)+.5)*DCELL,l:[],m:null});c.l.push(b)}
function buildDetail(c){const st=Store(1e6);for(const b of c.l){const {w,d,o,h}=b,rr=rng(b.i*77+3),z=d/2,pl=(x0,x1,y0,y1,e,col,k='plain',uv)=>st.quad(o,k,[[x0,y0,z+e],[x1,y0,z+e],[x1,y1,z+e],[x0,y1,z+e]],col,uv);
  if(b.shop){const aw=clamp(b.road-.3,.5,1.4);if(rr()<.7)st.cube(o,'plain',-w/2,w/2,2.95,3.1,z,z+aw,['#b5332b','#2f6b3a','#2a5c94','#d8d4c8','#c98f2a','#7a2f8c'][Math.floor(rr()*6)]);const si=Math.floor(rr()*32),sw=Math.min(w*.8,6),sh=sw/4.4,u=(si%2)*.5,v1=1-Math.floor(si/2)/16,v0=v1-1/16;st.cube(o,'plain',-sw/2-.08,sw/2+.08,3.14,3.3+sh,z,z+.14,'#4a4a4c');pl(-sw/2,sw/2,3.22,3.22+sh,.16,'#fff','sign',[[u,v0],[u+.5,v0],[u+.5,v1],[u,v1]])}
  else if(!b.big&&!b.tower){const x=(rr()-.5)*w*.5,g=['#6b3f22','#e8e4da','#3d5a4a','#5a6a7a','#8a2f22'][Math.floor(rr()*5)];if(w>5.5&&b.road<4){const x0=Math.max(-w/2+.2,x-1.4);pl(x0,x0+2.7,0,2.4,.05,g);for(let k=1;k<9;k++)pl(x0+k*.3,x0+k*.3+.05,0,2.4,.08,'rgb(40,40,42)');pl(x0+3,x0+3.95,0,2.1,.06,'#5a3a24')}else{pl(x-.5,x+.5,0,2.15,.05,'#efece4');pl(x-.42,x+.42,0,2.08,.07,g)}
   if(rr()<.3&&h>3){const X=(rr()-.5)*w*.7;st.cube(o,'plain',X-.42,X+.42,2.5,3.05,z,z+.35,'#e9e9e6')}}
  else if(b.tower){pl(-2.4,2.4,0,2.9,.06,'#2f4152','win');st.cube(o,'plain',-3,3,3,3.25,z,z+2.2,'#e6e2d8')}
  else if(w>10){const n=Math.min(4,Math.floor(w/9));for(let k=0;k<n;k++){const X=(k-(n-1)/2)*7.5;pl(X-2.2,X+2.2,0,3.9,.05,'#7d858a');for(let j=1;j<9;j++)pl(X-2.2,X+2.2,j*.43,j*.43+.05,.07,'#5e666b')}}
  // the blue water tank on the roof slab
  if(!STY.noTanks&&b.flat&&w*d>30&&rr()<.75){const X=(rr()-.5)*w*.5,Z=(rr()-.5)*d*.5;st.cube(o,'plain',X-.7,X+.7,h,h+.35,Z-.7,Z+.7,'#a7a298');for(let k=0;k<8;k++){const a=k/8*6.283,e=(k+1)/8*6.283,q=(r,A,Y)=>[X+Math.cos(A)*r,h+Y,Z+Math.sin(A)*r];st.quad(o,'plain',[q(.62,e,.35),q(.62,a,.35),q(.8,a,1.25),q(.8,e,1.25)],'#2f7fc4');st.tri(o,'plain',[q(.8,e,1.25),q(.8,a,1.25),[X,h+1.5,Z]],'#4a98d8')}}}
 c.m=st.flush(BM,scene,true)}
function updateDetail(x,z,all){let n=all?99:1;for(const c of DET.values()){const d=Math.hypot(c.x-x,c.z-z);if(d<150){if(!c.m&&n-->0)buildDetail(c);if(c.m)for(const m of c.m)m.visible=true}else if(c.m){if(d>420){for(const m of c.m){scene.remove(m);m.geometry.dispose()}c.m=null}else for(const m of c.m)m.visible=d<175}}}

/* ================= Railway ================= */
const RAILS=D.rails.map((p,i)=>{const ys=D.railsY&&D.railsY[i],r=resample(p,6,ys||undefined);if(ys)r.samp.forEach(s=>{s.up=s.y>H(s.x,s.z)+.4});return r}).map(r=>{r.samp.forEach((s,i)=>{const a=r.samp[Math.max(0,i-1)],b=r.samp[Math.min(r.samp.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;s.tx=(b.x-a.x)/l;s.tz=(b.z-a.z)/l});return r});
{const RT=new Map();for(const r of RAILS)for(const s of r.samp){s.rr=r;const k=rkey(Math.floor(s.x/10),Math.floor(s.z/10));let a=RT.get(k);if(!a)RT.set(k,a=[]);a.push(s)}
 const gap=(x,z,not)=>{let b=99;const i=Math.floor(x/10),j=Math.floor(z/10);for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++)for(const s of RT.get(rkey(i+p,j+q))||[])if(s.rr!==not)b=Math.min(b,Math.hypot(s.x-x,s.z-z));return b};
 const bal=new THREE.MeshLambertMaterial({map:canvasTex(128,128,(g,W)=>{g.fillStyle='#7d7469';g.fillRect(0,0,W,W);nz(g,W,W,2600,.3);g.fillStyle='#8f8a80';for(let y=0;y<4;y++)g.fillRect(14,y*32+8,100,9)},true),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
 const near=s=>Math.abs(s.x)>W1||Math.abs(s.z)>W1;meshOf(RAILS.map(r=>ribbon(r.samp,3.3,.14,{v:3.2,skip:(x,z,s)=>near(s)})),bal);const st=[];for(const r of RAILS)for(const k of [-.8,.8])st.push(ribbon(r.samp,.11,.3,{off:k,skip:(x,z,s)=>near(s)}));meshOf(st,mat('#b9b4ac'));
 // walls that keep everyone off the tracks, open under the viaducts' decks only to trains
 const W=[];for(const r of RAILS)for(let i=0;i<r.samp.length-1;i++){const a=r.samp[i],b=r.samp[i+1];if(near(a)||a.up||b.up)continue;for(const sd of [1,-1]){const u=sd*3.6,x0=a.x+a.tz*u,z0=a.z-a.tx*u,x1=b.x+b.tz*u,z1=b.z-b.tx*u,mx=(x0+x1)/2,mz=(z0+z1)/2;if(gap(mx,mz,r)<4.6||kerbGap(mx,mz,null,H(mx,mz))<4)continue;const h=H(mx,mz);let top=h+4;/* a low viaduct over the tracks stays open */for(const [px,pz] of [[x0,z0],[mx,mz],[x1,z1]]){const q=roadNear(px,pz);if(q.s&&q.s.up&&q.d<q.r.w/2+3&&q.s.y>h+1.5)top=Math.min(top,q.s.y-1)}wallCol(x0,z0,x1,z1,.6,-1e9,top);W.push([mx,h,mz,Math.atan2(x1-x0,z1-z0),Math.hypot(x1-x0,z1-z0)+.1])}}
 const o=new THREE.Object3D(),fh=STY.railFence||2.1,m=new THREE.InstancedMesh(BOX,mat(STY.railFence?'#8f979c':'#b3aea3'),W.length);W.forEach(([x,y,z,h,l],i)=>{o.position.set(x,y+fh/2-.1,z);o.rotation.set(0,h,0);o.scale.set(STY.railFence?.08:.18,fh,l);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.receiveShadow=true;scene.add(m)}
/* railway bridges: a plain deck with pillars */
for(const r of RAILS)for(let i=0;i<r.samp.length-1;i++){const a=r.samp[i],b=r.samp[i+1];if(!a.up&&!b.up||Math.abs(a.x)>W1||Math.abs(a.z)>W1)continue;const g=grp((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(b.x-a.x,b.z-a.z),(a.y+b.y)/2),l=Math.hypot(b.x-a.x,b.z-a.z);bx(g,4.4,1.1,l+.1,'#a39d92',0,-.5,0).rotation.x=-Math.atan2(b.y-a.y,l);const gy=H(g.position.x,g.position.z),hh=g.position.y-gy;if(i%3===1&&hh>4&&roadNear(a.x,a.z,null,false,gy).d>6)bx(g,3,hh,1.4,'#958f84',0,-hh/2-.6,0);bake(g)}
const TRAINS=[];
/* city.train.freight: an engine at each end and all kinds of wagons between them */
function freightCar(g,i,lv){const n=lv.cars||6;bx(g,2.5,.45,18.6,'#33363a',0,1,0);for(const z of [-6.6,6.6]){bx(g,2.2,.7,3.6,'#26282b',0,.5,z);for(const e of [-1.1,1.1])for(const s of [-1,1])mesh(g,CYL,'#4a4d52',s*.9,.45,z+e,.45,.2,.45).rotation.z=Math.PI/2}
 if(i===0||i===n-1){const d=i?-1:1,c=lv.color||'#1f3f7a',y=lv.color2||'#f2b81d';bx(g,2.1,2.4,12,c,0,2.5,-2.4*d);bx(g,2.9,2.9,3.4,c,0,2.75,5*d);bx(g,2.92,.9,2.2,'#1d2630',0,3.5,5*d);bx(g,2.4,.9,.1,'#1d2630',0,3.5,6.72*d);bx(g,2.2,1.7,2.4,y,0,2.1,7.8*d);bx(g,2.95,.5,18.4,y,0,1.35,0);for(const x of [-.5,.5])bx(g,.3,.3,.1,headMat,x,2.6,9.03*d);for(let k=0;k<4;k++)bx(g,1.6,.3,1.6,'#2b2e33',0,3.8,(1-k*2.4)*d);bx(g,1.1,.18,.5,'#2b2e33',0,4.25,5*d);return}
 const k=i%5,c=['#a8432e','#f08a1d','#8d9296','#2f6b4a','#c9b07a'][k];if(k===2){const t=mesh(g,CYL,'#23262a',0,2.75,0,1.45,17.4,1.45);t.rotation.x=Math.PI/2;mesh(g,CYL,'#3a3e44',0,4.3,0,.5,.5,.5);bx(g,3,.08,.08,'#b9bec3',0,2.75,8.4)}else if(k===4){for(const z of [-5.6,0,5.6])mesh(g,PRISM,'#a8916a',0,1.1,z,2,.8,4);bx(g,2.9,2.7,17.6,c,0,2.9,0);for(let q=-4;q<5;q++)bx(g,3,2.7,.14,'#b39c68',0,2.9,q*2.05)}else{bx(g,2.85,3.1,17.8,c,0,2.85,0);bx(g,2.9,.15,18,'#d8dadb',0,4.45,0);bx(g,2.92,2.6,3,['#7d3222','#ffb04a','','#245239'][k],0,2.75,0);for(let q=-4;q<5;q++)if(q)bx(g,2.95,3,.12,'#5a5f63',0,2.85,q*2)}}
if(D.train.length>3){const path=resample(D.train,5),n=path.samp.length,at=s=>{const f=clamp(s/path.step,0,n-1.001),i=Math.floor(f),u=f-i,a=path.samp[i],b=path.samp[i+1];const x=lerp(a.x,b.x,u),z=lerp(a.z,b.z,u);const Y=D.trainY,w=Y?Y[Math.round(s/path.len*(Y.length-1))]??0:0;return {x,z,y:(w>0?Math.max(w,H(x,z)):H(x,z))+.3,h:Math.atan2(b.x-a.x,b.z-a.z),under:w<0}};
 const stops=(city.stations||[]).map(q=>{let b=0,d=1e9;path.samp.forEach((s,i)=>{const e=Math.hypot(s.x-q.at[0],s.z-q.at[1]);if(e<d){d=e;b=i}});return {...q,s:b*path.step}});
 const lv=city.train||{},mk=()=>{const cars=[];for(let i=0;i<(lv.cars||6);i++){const g=new THREE.Group();if(lv.freight){freightCar(g,i,lv);bake(g);scene.add(g);cars.push(g);continue}bx(g,2.9,2.9,19.4,'#d9dcde',0,2.1,0);bx(g,2.94,.5,19.42,lv.color||'#c4242b',0,1.05,0);bx(g,2.95,.95,18,'#26313c',0,2.45,0);bx(g,2.6,.25,19,'#9aa0a4',0,3.6,0);bx(g,2.5,.6,17,'#33363a',0,.45,0);for(let k=-3;k<4;k++)bx(g,2.98,2.1,1.2,'#eceeef',0,1.75,k*2.7);if(i===0||i===(lv.cars||6)-1){const e=i?-1:1;bx(g,2.5,1.1,.1,'#1d2630',0,2.5,e*9.75);bx(g,.4,.25,.1,headMat,-.9,1.1,e*9.76);bx(g,.4,.25,.1,headMat,.9,1.1,e*9.76)}bake(g);scene.add(g);cars.push(g)}return cars};
 const tr={cars:mk(),s:stops[0]?stops[0].s:0,dir:1,v:0,wait:12,at,len:path.len,stops,next:null,max:lv.speed||17};TRAINS.push(tr);G.train=tr}
function updateTrains(dt){for(const q of TRAINS){const L=q.cars.length*20;
  if(q.wait>0){q.wait-=dt;q.v=0}else{let lim=q.max;const ahead=q.stops.filter(s=>(s.s-q.s)*q.dir>.5&&s!==q.last).sort((a,b)=>(a.s-b.s)*q.dir)[0];if(ahead){const d=Math.abs(ahead.s-q.s);lim=Math.min(lim,Math.sqrt(2*1.1*d)+.4);if(d<1.4){q.wait=city.dwell||14;q.last=ahead;q.here=ahead}}q.v+=clamp(lim-q.v,-3*dt,1.1*dt);q.s+=q.v*q.dir*dt;if(q.v>3)q.here=null;if(q.s>q.len+L){q.dir=-1;q.s=q.len+L;q.wait=10;q.last=null}if(q.s<-L){q.dir=1;q.s=-L;q.wait=10;q.last=null}}
  const pp=playerPos();q.cars.forEach((g,i)=>{const s=q.s-(i-(q.cars.length-1)/2)*20*q.dir;g.visible=s>8&&s<q.len-8;if(!g.visible)return;const p=q.at(s);if(p.under||Math.abs(p.x)>W1+20||Math.abs(p.z)>W1+20||Math.hypot(p.x-pp.x,p.z-pp.z)>1500){g.visible=false;return}g.position.set(p.x,p.y,p.z);g.rotation.y=p.h+(q.dir<0?Math.PI:0)})}}
for(const p of D.platforms){if(p.length<8)continue;const n=p.length/2,b=bounds(p),y=H((b[0]+b[1])/2,(b[2]+b[3])/2)+1.1,sh=[];for(let i=0;i<n;i++)sh.push(new THREE.Vector2(p[i*2],-p[i*2+1]));const g=new THREE.ExtrudeGeometry(new THREE.Shape(sh),{depth:1.6,bevelEnabled:false});g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat('#b9b5ab'));m.position.y=y-1.6;m.receiveShadow=true;scene.add(m)}

/* ================= Landmarks of the city ================= */
/* put a name on a building, on the side that faces the street */
G.signOn=(b,text,w,h,y,bg,fg)=>{if(!b)return;const g=grp(b.x,b.z,0,0);if(b.o){const p=b.o.f(0,y,b.d/2+.22);g.position.set(...p);g.rotation.y=b.face}else{const p=b.poly,n=p.length;let ar=0,best=1e9,o=null;for(let i=0;i<n;i+=2){const j=(i+2)%n;ar+=p[i]*p[j+1]-p[j]*p[i+1]}for(let i=0;i<n;i+=2){const j=(i+2)%n,dx=p[j]-p[i],dz=p[j+1]-p[i+1],l=Math.hypot(dx,dz);if(l<w*.7)continue;const x=(p[i]+p[j])/2,z=(p[i+1]+p[j+1])/2,s=ar>0?1:-1,nx=dz/l*s,nz=-dx/l*s,d=roadNear(x+nx*6,z+nz*6,null,true).d;if(d<best){best=d;o=[x+nx*.25,z+nz*.25,Math.atan2(nx,nz)]}}if(!o)return;g.position.set(o[0],b.y+y,o[1]);g.rotation.y=o[2]}
 bx(g,w+.3,h+.3,.12,'#3a3d42',0,0,-.08);sign(g,text,w,h,bg,fg,0,0,.02);return g};
/* G.fence(points, {solid}): a two-rail wooden fence that keeps everyone out */
const fPosts=[],fRails=[];
function fence(p,o={}){for(let k=0;k+3<p.length;k+=2){const [x0,z0,x1,z1]=p.slice(k,k+4),L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/3));for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n),z=lerp(z0,z1,i/n),y=H(x,z);fPosts.push([x,y+.6,z,i%7*.1,.13,1.4,.13]);if(i<n){const a=lerp(x0,x1,(i+1)/n),b=lerp(z0,z1,(i+1)/n),y1=H(a,b),l=Math.hypot(a-x,b-z);for(const e of [.55,1.05])fRails.push([(x+a)/2,(y+y1)/2+e,(z+b)/2,Math.atan2(a-x,b-z),.08,.11,Math.hypot(l,y1-y)+.05,-Math.atan2(y1-y,l)])}}if(o.solid!==false)wallCol(x0,z0,x1,z1,.5,-1e9,Math.max(H(x0,z0),H(x1,z1))+1.6)}}
G.fence=fence;if(city.landmarks)city.landmarks(G);

/* ================= Street furniture ================= */
const CULL=[];/* street furniture is only drawn within reach */
const instBox=(list,m,geo=BOX,cast=false)=>{if(!list.length)return;const o=new THREE.Object3D(),by=new Map();for(const q of list){const k=Math.floor(q[0]/600)+','+Math.floor(q[2]/600);if(!by.has(k))by.set(k,[]);by.get(k).push(q)}for(const l of by.values()){const im=new THREE.InstancedMesh(geo,m,l.length);l.forEach(([x,y,z,h,sx,sy,sz,rx=0],i)=>{o.position.set(x,y,z);o.rotation.set(rx,h,0,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.computeBoundingSphere();im.castShadow=cast;scene.add(im);CULL.push(im)}};
{const V=[];if(STY.wire)for(const r of ROADS){if(!(r.d||r.k==='tr')||r.len<60)continue;for(const sd of [1,-1]){let pv=null;for(let i=2;i<r.samp.length-2;i++){const s=r.samp[i],o=sd*(r.w/2+(r.k==='tr'?8:3.4)),x=s.x+s.tz*o,z=s.z-s.tx*o;if(Math.hypot(x-STY.wire[0],z-STY.wire[1])<STY.wire[2]||kerbGap(x,z,r)<5||!free(x,z,3.4)||reservedHit(x,z,2)||Math.abs(x)>W1-8||Math.abs(z)>W1-8){pv=null;continue}const y=H(x,z);fPosts.push([x,y+.55,z,i%7*.1,.11,1.3,.11]);if(pv)for(const k of [.4,.8,1.12])V.push(pv[0],pv[1]+k,pv[2],x,y+k,z);pv=[x,y,z]}}}
 if(V.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x77736a,transparent:true,opacity:.55})))}instBox(fPosts,mat('#75614c'),BOX,true);instBox(fRails,mat('#8a6b4c'),BOX,true)}
/* traffic lights: two opposite groups take turns; drivers stop at red */
const SIG=[0,1].map(()=>['#ff2a1f','#ffc21f','#29e06a'].map(c=>{const m=new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:0});return m}));
const SIGN=new Set();
const sigGroup=(tx,tz)=>{const a=((Math.atan2(tx,tz)-(city.gridAngle||0))%Math.PI+Math.PI)%Math.PI;return a>Math.PI/4&&a<Math.PI*.75?1:0};
const sigState=g=>{const p=(time+(g?11:0))%22;return p<8.2?2:p<10?1:0};
{const poles=[],arms=[],heads=[],L=[[[],[],[]],[[],[],[]]];for(const [x,z] of D.signals){let b=-1,d=28;NODES.forEach((n,i)=>{const e=Math.hypot(n.x-x,n.z-z);if(e<d&&n.deg>2&&n.out.some(q=>major(q.r)||q.r.k==='te')){d=e;b=i}});if(b>=0)SIGN.add(b)}
 for(const i of SIGN){const n=NODES[i];for(const e of n.out){const r=e.r;if(['cy','pd','sv','mw'].includes(r.k)||r.len<24)continue;const rev=NODES[e.to].out.some(q=>q.r===r&&q.to===i&&q.free);if(!rev)continue;const k=e.d>0?Math.min(3,r.samp.length-1):Math.max(0,r.samp.length-4),s=r.samp[k];if(s.up)continue;const tx=-s.tx*e.d,tz=-s.tz*e.d,u=r.w/2+.9,x=s.x-tz*u,z=s.z+tx*u;if(!free(x,z,.3)||kerbGap(x,z,r)<.4)continue;const y=H(x,z),h=Math.atan2(tx,tz),g=sigGroup(tx,tz),X=x+tz*1.7,Z=z-tx*1.7;poles.push([x,y+2.7,z,0,.09,5.4,.09]);arms.push([x+tz*.9,y+5.2,z-tx*.9,h,1.9,.09,.09]);heads.push([X,y+4.75,Z,h,.36,1.05,.3]);for(let c=0;c<3;c++)L[g][c].push([X-tx*.17,y+5.08-c*.33,Z-tz*.17,h,.13,.13,.06]);circCol(x,z,.18,-1e9,y+5)}}
 instBox(poles,mat('#4c5054'),CYL,true);instBox(arms,mat('#4c5054'));instBox(heads,mat('#1d1f22'));for(const g of [0,1])for(let c=0;c<3;c++)instBox(L[g][c],SIG[g][c],SPH)}
function updateSignals(){for(const g of [0,1]){const s=sigState(g);for(let c=0;c<3;c++)SIG[g][c].emissiveIntensity=(2-c)===(2-({2:2,1:1,0:0})[s])?1.6:.0;for(let c=0;c<3;c++)SIG[g][c].color.setScalar(0).lerp(_c.set(['#ff2a1f','#ffc21f','#29e06a'][c]),c===s?1:.22)}}
/* power poles with their tangle of wires, and street lamps */
{const P0=[],C=[],A=[],Lm=[],V=[],plates=[];const used=new Map(),near=(x,z)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of used.get(rkey(Math.floor(x/14)+i,Math.floor(z/14)+j))||[])if(Math.hypot(q[0]-x,q[1]-z)<13)return true;return false};
 for(const r of ROADS){if(!['rs','te','se','pr'].includes(r.k)||r.l||r.len<34)continue;let pv=null;for(let i=3;i<r.samp.length-2;i+=8){const s=r.samp[i],o=r.w/2+.75,x=s.x+s.tz*o,z=s.z-s.tx*o;if(s.up||!free(x,z,.25)||kerbGap(x,z,r)<.5||near(x,z)){pv=null;continue}const y=H(x,z),k=rkey(Math.floor(x/14),Math.floor(z/14));if(!used.has(k))used.set(k,[]);used.get(k).push([x,z]);const h=Math.atan2(s.tx,s.tz),c=[x,y,z,s.tx,s.tz];P0.push([x,y+4.2,z,0,.14,8.6,.14]);C.push([x,y+7.8,z,h,1.9,.12,.1]);A.push([x-s.tz*1,y+6.9,z+s.tx*1,h,2,.06,.06]);Lm.push([x-s.tz*2.1,y+6.85,z+s.tx*2.1,h,.6,.1,.24]);circCol(x,z,.17,-1e9,y+8);
   if(pv)for(const [hh,q] of [[7.9,-.8],[7.9,.8],[6.4,.1],[6.1,.05],[5.9,.12]]){const a=[pv[0]+pv[4]*q,pv[1]+hh,pv[2]-pv[3]*q],b=[x+s.tz*q,y+hh,z-s.tx*q];let p=a;for(let e=1;e<=4;e++){const u=e/4,m=[lerp(a[0],b[0],u),lerp(a[1],b[1],u)-(hh<7?.75:.45)*4*u*(1-u),lerp(a[2],b[2],u)];V.push(...p,...m);p=m}}pv=c}}
 if(STY.noWires)V.length=C.length=0;
 instBox(P0,mat('#a8a49b'),new THREE.CylinderGeometry(.8,1.1,1,7),true);instBox(C,mat('#6b5a48'));instBox(A,mat('#8f9396'));instBox(Lm,lampMat);for(const l of [Lm])for(const q of l)LAMPS.push(q);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x222426,transparent:true,opacity:.7})));
 // tall lamps along the viaducts and expressways
 const q0=[],q1=[],q2=[];for(const r of ROADS){if(!['mw','tr','pr'].includes(r.k)||r.len<30)continue;for(let i=4;i<r.samp.length-1;i+=9){const s=r.samp[i];if(!s.up&&r.k==='pr')continue;const u=r.w/2+(s.up?.3:1.2),x=s.x+s.tz*u,z=s.z-s.tx*u;if(kerbGap(x,z,r,s.y)<.2)continue;const y=s.up?s.y:H(x,z),h=Math.atan2(s.tx,s.tz);q0.push([x,y+4.6,z,0,.1,9.2,.1]);q1.push([x-s.tz*1.1,y+9.1,z+s.tx*1.1,h,2.4,.08,.08]);q2.push([x-s.tz*2.3,y+9.05,z+s.tx*2.3,h,.8,.12,.3])}}
 instBox(q0,mat('#9ea3a6'),CYL);instBox(q1,mat('#9ea3a6'));instBox(q2,lampMat);for(const q of q2)LAMPS.push(q);
 // bus stops at their mapped places
 const b0=[],b1=[],b2=[];for(const [x,z] of D.bus){const p=spot(x,z,{off:1.35,clear:.9,max:22});if(!p.s||reservedHit(p.x,p.z,1.5))continue;const y=H(p.x,p.z),h=p.face,c=Math.cos(h),s=Math.sin(h);b0.push([p.x,y+2.55,p.z,h,3.6,.1,1.6]);b1.push([p.x-s*.6,y+1.4,p.z-c*.6,h,3.4,1.9,.06]);for(const k of [-1.6,1.6])b2.push([p.x+k*c-s*.6,y+1.25,p.z-k*s-c*.6,h,.09,2.6,.09]);b2.push([p.x-s*.4,y+.5,p.z-c*.4,h,2.6,.08,.4]);reserve(p.x,p.z,2.4);obbCol(p.x-s*.6,p.z-c*.6,h,3.5,.3)}
 instBox(b0,mat('#c23b30'),BOX,true);instBox(b1,mat('#8fb0bf'));instBox(b2,mat('#5a5f63'));
 // lattice towers of the power lines
 const t0=[],t1=[];for(const [x,z] of D.pylons){if(!free(x,z,1.5))continue;const y=H(x,z);for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])t0.push([x+a*1.3,y+15,z+b*1.3,Math.atan2(a,b),.16,31,.16,-.075]);for(const [h,w] of [[20,11],[24,9],[28,7]])t1.push([x,y+h,z,.6,w,.25,.25]);for(let k=2;k<28;k+=4)t1.push([x,y+k,z,k,3.4-k*.09,.1,.1]);circCol(x,z,2.2)}instBox(t0,mat('#9aa1a5'));instBox(t1,mat('#9aa1a5'))}
/* street-name plates are painted when Bob gets close */
const cap=city.shortName||(s=>s.replace(/^Avenida /,'Av. ').replace(/^Rodovia Presidente /,'Rod. ').replace(/^Viaduto (Presidente|Deputado|Doutor) /,'Vd. '));
const PLATES=[];{const seen={};for(const r of ROADS){if(!r.name||['mw','pd','cy'].includes(r.k)||r.l||r.samp.length<5)continue;for(const e of [Math.min(3,r.samp.length-1),Math.max(0,r.samp.length-4)]){const s=r.samp[e],u=-(r.w/2+.8),x=s.x+s.tz*u,z=s.z-s.tx*u,k=r.name+Math.floor(x/90)+','+Math.floor(z/90);if(s.up||seen[k]||!free(x,z,.2)||kerbGap(x,z,r)<.4)continue;seen[k]=1;PLATES.push({x,z,h:Math.atan2(s.tx,s.tz)+Math.PI/2,n:cap(r.name),g:null})}}}
function updatePlates(x,z){for(const p of PLATES){const d=Math.abs(p.x-x)+Math.abs(p.z-z);if(d<90&&!p.g){const g=p.g=grp(p.x,p.z,p.h);mesh(g,CYL,'#8f9396',0,1.4,0,.04,2.8,.04);sign(g,p.n,1.9,.4,...(STY.plate||['#1f4e8c','#fff']),0,2.6,.05);sign(g,p.n,1.9,.4,...(STY.plate||['#1f4e8c','#fff']),0,2.6,-.05,Math.PI)}else if(d>150&&p.g){p.g.traverse(m=>{if(m.isMesh&&m.material.map){m.material.map.dispose();m.material.dispose();m.geometry.dispose()}});scene.remove(p.g);p.g=null}}}

/* ================= Trees ================= */
/* the trees of Countryball Hotel (nature.js), at the size of real ones: b broadleaf, y r ipê in flower, p palm, o olive, c cypress, u umbrella pine, s spruce,
   a araucaria, n plantation pine, g orange tree; undergrowth: h bush, w flowers, e fern, k rock. [maker, scale, colour from far away, far shape] */
const TK=(()=>{const t=(lo,hi,seed,s)=>k=>NATURE.tree(k,0,0,s,{lo,hi,seed}),at=(f,s)=>k=>f(k,s),R=NATURE.farRound(1),R0=NATURE.farRound(0),sp=NATURE.farSpire;return{
 b0:[t('#2F7A34','#8CCB55',1,2.05),1,'#5f9440',R,R0],b1:[t('#27692F','#74B548',2,2.25),1,'#4f8738',R,R0],b2:[t('#3F7D3A','#A5CF5C',3,2.45),1,'#6d9c48',R,R0],
 y:[t('#C48A12','#FFE14A',4,2.1),1,'#e0b52c',R,R0],r:[t('#B5487F','#FFB0D6',5,2.1),1,'#d67aae',R,R0],p:[NATURE.palm,1.08,'#5f8f40',NATURE.farFlat(8.3,2.6,.35)],
 o:[NATURE.olive,1.05,'#8b9a72',R,R0,.55],c:[NATURE.cypress,1.02,'#3f6b3c',sp(12,1.3)],u:[NATURE.umbrella,1.02,'#5c8a48',NATURE.farFlat(8.9,3.6,.32)],s:[NATURE.fir('#1E4A3C','#4A8560',city.treeSnow||0),1.42,'#3f7355',sp(10.5,3)],
 a0:[NATURE.araucaria(0),1,'#4d7a42',NATURE.farFlat(15,5,.3)],a1:[NATURE.araucaria(1),1,'#4d7a42',NATURE.farFlat(18,5,.3)],n:[NATURE.plantation,1,'#467046',sp(14,2.6,1)],g:[NATURE.orange,1,'#4a7a36',R,R0,.45],
 h:[k=>NATURE.bush(k,0,0,1.25,'#4C9F55')],w:[NATURE.bloom],e:[NATURE.fern],k:[NATURE.rock(city.rock||'#8a8578')]}})(),TG={},tgeo=k=>TG[k]||(TG[k]=NATURE.grow(TK[k][0],0)),fgeo=(k,l)=>{const f=l&&TK[k][4]||TK[k][3],n='far'+k+(l?0:1);return TG[n]||(TG[n]=f._g||(f._g=NATURE.grow(f,0)))};
const TCH=120,TN=Math.ceil(WS/TCH),TC=[];
{const put=(x,z,k,s,r,t0)=>{const ci=Math.floor((x-W0)/TCH),cj=Math.floor((z-W0)/TCH);if(ci>=0&&cj>=0&&ci<TN&&cj<TN)TC[cj*TN+ci].list.push({x,z,k,s,r,t:t0})};
 for(let j=0;j<TN;j++)for(let i=0;i<TN;i++)TC.push({x:W0+(i+.5)*TCH,z:W0+(j+.5)*TCH,list:[],near:null,far:null});
 /* city.groves: rectangles [x0,z0,x1,z1] planted with orange trees in rows */const inGrove=(x,z)=>(city.groves||[]).some(g=>x>g[0]&&x<g[2]&&z>g[1]&&z<g[3]);for(const [x0,z0,x1,z1] of city.groves||[])for(let x=x0+4,i=0;x<x1;x+=LOW?16:8,i++)for(let z=z0+3;z<z1;z+=6)if(kerbGap(x,z)>3&&free(x,z,1.6)&&!reservedHit(x,z,1.5)&&!inWater(x,z))put(x,z,'g',.9+(i*7+z*3)%5*.05,z,.5);
 const kinds=city.trees||['b0','b1','b2','b0','b1','y','r','p'];const rr=rng(77);
 for(let j=0;j<D.cn;j++)for(let i=0;i<D.cn;i++){const x=W0+(i+.1+rr()*.8)*CW,z=W0+(j+.1+rr()*.8)*CW,u=rr(),w=rr(),c=landClass(x,z);if(inGrove(x,z))continue;const own=city.treeAt?city.treeAt(x,z,c,u,w):undefined;if(own===null)continue;if(own===undefined&&!(c===1&&u<.62||c===3&&u<.1)){/* undergrowth */if(!city.noBush&&(c===1&&u<(LOW?.74:.86)||c===3&&u<.16)&&kerbGap(x,z)>1.6&&free(x,z,1.2)&&!reservedHit(x,z,1.2)&&deckAt(x,z,1e8)<=-1e8&&!inWater(x,z)&&!(STREAMS.length&&inStream(x,z)))put(x,z,c===3?'hhw'[Math.floor(w*3)]:'heehwkhe'[Math.floor(w*8)],.7+w*7%1*.6,w*40,u*7%1);continue}if(STREAMS.length&&inStream(x,z))continue;if(kerbGap(x,z)<2.4||!free(x,z,2.2)||reservedHit(x,z,1.5)||deckAt(x,z,1e8)>-1e8||inWater(x,z))continue;put(x,z,own||(c===1?(city.woods?city.woods[Math.floor(w*city.woods.length)]:'b'+Math.floor(w*3)):kinds[Math.floor(w*kinds.length)]),.75+rr()*.5,rr()*6.28,rr())}
 for(const r of ROADS){if(!['rs','te','se','pr'].includes(r.k)||r.l)continue;for(const sd of [1,-1])for(let i=4;i<r.samp.length-3;i+=5+Math.floor(rr()*9)){const s=r.samp[i],o=sd*(r.w/2+1),x=s.x+s.tz*o,z=s.z-s.tx*o;if(rr()<.5||s.up||!free(x,z,.8)||kerbGap(x,z,r)<1||reservedHit(x,z,1.2))continue;put(x,z,kinds[Math.floor(rr()*kinds.length)],.5+rr()*.3,rr()*6.28,rr())}}}
const nearTrees=NATURE.createNearLayer({scene,material:treeMat,kinds:Object.fromEntries(Object.entries(TK).map(([k,v])=>[k,v[0]])),level:LOW?1:2,radius:LOW?38:62,max:LOW?36:110});
{const o=new THREE.Object3D(),ZERO=new THREE.Matrix4().makeScale(0,0,0),UNDER='hwek',tone=q=>{const v=.82+((q.t*97)%1)*.36;return new THREE.Color(v,v,v*.94)};
 const inst=(geo,l,f,c)=>{const m=new THREE.InstancedMesh(geo,treeMat,l.length);l.forEach((q,i)=>{m.setMatrixAt(i,f(q,i,m));m.setColorAt(i,c?tone(q).multiply(c):tone(q))});m.computeBoundingSphere();scene.add(m);return m},mx=(q,y)=>{const S=q.s*(TK[q.k][1]||1);o.position.set(q.x,H(q.x,q.z)-y,q.z);o.rotation.set(0,q.r,0);o.scale.set(S,S*(.9+((q.r*3)%1)*.25),S);o.updateMatrix();return o.matrix};
 for(const c of TC)for(const q of c.list)if(!UNDER.includes(q.k))circCol(q.x,q.z,.35*q.s,-1e9,H(q.x,q.z)+5);else if(q.k==='k')circCol(q.x,q.z,1.1*q.s,-1e9,H(q.x,q.z)+1);
 /* light copies for the whole neighbourhood; nearTrees swaps the closest ones for the full models */
 var treeNear=c=>{c.near=[];const by={};for(const q of c.list)(by[q.k]=by[q.k]||[]).push(q);for(const k in by){const m=inst(tgeo(k),by[k],(q,i,im)=>{q.m=mx(q,UNDER.includes(k)?.08:.15).clone();q.c=tone(q);q.hide=on=>{im.setMatrixAt(i,on?ZERO:q.m);im.instanceMatrix.needsUpdate=true};nearTrees.add(q);return q.m});m.castShadow=!UNDER.includes(k);m.receiveShadow=true;c.near.push(m)}};
 var treeFar=(c,l)=>{const a=[],by={};for(const q of c.list)if(!UNDER.includes(q.k))(by[q.k]=by[q.k]||[]).push(q);for(const k in by)a.push(inst(fgeo(k,l),by[k],q=>{const f=q.s*(TK[k][5]||1);o.position.set(q.x,H(q.x,q.z),q.z);o.rotation.set(0,q.r,0);o.scale.setScalar(f);o.updateMatrix();return o.matrix},new THREE.Color(TK[k][2])));return a}}
if(farSpots.length){const o=new THREE.Object3D(),col=new THREE.Color(),by={},w=(city.woods||['b0','b1','b2']).filter(k=>'busca'.includes(k[0]));farSpots.forEach((q,i)=>{const k=w[i%w.length]||'b0';(by[k+Math.floor((Math.atan2(q[2],q[0])+Math.PI)*.9549)]??=[]).push(q)});for(const K in by){const k=K.slice(0,-1),l=by[K],m=new THREE.InstancedMesh(fgeo(k,1),treeMat,l.length);l.forEach((q,i)=>{o.position.set(q[0],q[1]-.6,q[2]);o.rotation.set(0,q[4],0);o.scale.setScalar(q[3]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.set(TK[k][2]).multiplyScalar(.75+q[3]*.3))});m.computeBoundingSphere();scene.add(m)}}
const TNEAR=LOW?140:220,TMID=LOW?0:480,TFAR=1100;
function updateTrees(x,z,all){let n=all?99:1,f=all?999:3;const show=(l,on)=>{if(l)for(const m of l)m.visible=on};for(const c of TC){const d=Math.hypot(c.x-x,c.z-z),wn=d<TNEAR;if(wn&&!c.near&&n>0){n--;treeNear(c)}const near=wn&&c.near,wf=!near&&d<TFAR,l=d>TMID?1:0;if(wf&&!(l?c.far:c.mid)&&f>0){f--;if(l)c.far=treeFar(c,1);else c.mid=treeFar(c,0)}show(c.near,!!near);const m=wf&&(l?c.far||c.mid:c.mid||c.far);show(c.far,m===c.far&&!!m);show(c.mid,m===c.mid&&!!m)}nearTrees.update(x,z)}

/* clouds, stars, rain */
const clouds=[];for(let i=0;i<18;i++){const g=new THREE.Group(),cm=new THREE.MeshLambertMaterial({color:'#fff',emissive:'#fff',emissiveIntensity:.35,transparent:true,opacity:.84,fog:false});for(let k=0;k<6;k++){const m=new THREE.Mesh(SPH,cm);m.scale.set(80+R()*70,18+R()*14,55+R()*40);m.position.set(k*62-160,R()*16,R()*60);g.add(m)}g.position.set((R()*2-1)*3600,1000+R()*260,(R()*2-1)*3600);scene.add(g);if(!GPLAIN)g.visible=false;clouds.push({g,m:cm})}
const starPts=(()=>{const p=[];for(let i=0;i<500;i++){const a=R()*Math.PI*2,e=Math.asin(R()*.95+.05);p.push(Math.cos(a)*Math.cos(e)*5000,Math.sin(e)*5000,Math.sin(a)*Math.cos(e)*5000)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false,transparent:true,opacity:0,depthWrite:false}));m.frustumCulled=false;scene.add(m);gfx.hide.push(m);return m})();
const RN=900,rainPos=new Float32Array(RN*6);for(let i=0;i<RN;i++){const x=(R()-.5)*60,y=R()*26,z=(R()-.5)*60;rainPos.set([x,y,z,x+.05,y+.55,z],i*6)}
const rainL=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(rainPos,3));const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcfdbe6,transparent:true,opacity:0,depthWrite:false}));m.frustumCulled=false;scene.add(m);gfx.hide.push(m);return m})();

/* ================= Characters ================= */
const POSE={car:null,horse:{kind:'horse',y:1.58,leg:-1.0,arm:-.75,lean:.04,spread:.62},tractor:{kind:'tractor',leg:-1.3,arm:-1.0,lean:.02,spread:.12},moto:{kind:'moto',y:.92,leg:-1.15,arm:-1.05,lean:.18,spread:.28},bike:{kind:'bike',y:.92,leg:-.7,arm:-1.1,lean:.42,spread:.1},vespa:{kind:'vespa',y:.92,leg:-1.3,arm:-1,lean:.06,spread:.12}};
/* where the rider sits: [height, forward] */
const SEAT={bike:[.02,-.24],horse:[.7,-.06],tractor:[.44,-.72]},sit=(p,type)=>{const [y,z]=SEAT[type]||[-.02,-.32];p.g.position.set(0,y,z);p.g.rotation.set(0,0,0)};
/* ways of getting about that count as going on foot: any street, any direction */
const light=v=>!!(v.p.pedal||v.p.animal),lightT=k=>!k||k==='bike'||k==='horse';
function animPerson(p,dt,speed,pose,crank){limbs(p,dt,speed,pose);LK.knees(p,pose,speed,crank)}
function limbs(p,dt,speed,pose){if(pose){p.hips.rotation.x=pose.lean;p.legL.rotation.x=p.legR.rotation.x=pose.leg-pose.lean;p.legL.rotation.z=-pose.spread;p.legR.rotation.z=pose.spread;p.armL.rotation.x=p.armR.rotation.x=pose.arm;p.hips.position.y=.92;return}
 p.hips.rotation.x=0;p.legL.rotation.z=p.legR.rotation.z=0;p.phase+=dt*(speed>.2?3+speed*1.6:0);const a=speed>.2?Math.min(.9,.25+speed*.11):0,s=Math.sin(p.phase)*a;p.legL.rotation.x=s;p.legR.rotation.x=-s;p.armL.rotation.x=-s*.8;p.armR.rotation.x=s*.8;p.hips.position.y=.92+(speed>.2?Math.abs(Math.cos(p.phase))*.05:0)}

/* ================= Vehicles ================= */
const VT={car:{max:30,acc:9,brake:18,rev:6,turn:2.1,off:.7,len:4,wid:1.8,rad:5.4,cam:8,eng:44},fusca:{max:25,acc:7,brake:15,rev:6,off:.75,len:3.9,wid:1.7,rad:5.2,cam:7.6,eng:36},kombi:{max:23,acc:6,brake:14,rev:5,off:.75,len:4.4,wid:1.85,rad:5.8,cam:9,eng:33},horse:{max:12,acc:7,brake:12,rev:2,off:1,len:2.4,wid:.9,rad:3,cam:6.4,animal:true},tractor:{max:10,acc:4,brake:10,rev:3,off:1,len:3.4,wid:1.9,rad:4.2,cam:7.5,eng:27,open:true},lorry:{max:22,acc:5.5,brake:13,rev:4,off:.8,len:8.3,wid:2.5,rad:7.5,cam:12,eng:26},logtruck:{max:18,len:8.5,wid:2.5},
 moto:{max:33,acc:12,brake:19,rev:2,off:.62,len:2.1,wid:.8,rad:4,cam:6.4,two:true,eng:72},bike:{max:9.5,acc:5,brake:12,rev:1.5,off:.8,len:1.8,wid:.6,rad:2.6,cam:5.4,two:true,pedal:true},
 vespa:{max:25,acc:9.5,brake:17,rev:2,off:.62,len:1.8,wid:.7,rad:3.4,cam:6.2,two:true,eng:84},ape:{max:16.5,acc:5,brake:13,rev:4,off:.75,len:3.1,wid:1.5,rad:4.2,cam:7.4,eng:62},cinque:{max:24,acc:7,brake:15,rev:6,off:.72,len:3,wid:1.4,rad:4.4,cam:7,eng:48},
 cyber:{max:33,acc:12,brake:18,rev:7,off:.85,len:5.6,wid:2.05,rad:6.2,cam:9.4,eng:62},
 pickup:{max:28,acc:7.5,brake:16,rev:6,off:.88,len:5,wid:1.95,rad:6,cam:9,eng:38},
 police:{max:27.5,acc:9,brake:16,rev:7,off:.75,len:4.3,wid:1.85,rad:5.2,cam:8},taxi:{max:30,len:4,wid:1.8,cam:8,eng:44,p:1},bus:{max:15,len:11.5,wid:2.6},truck:{max:20,len:8.5,wid:2.5}};
const vehicles=[],UP=new THREE.Vector3(0,1,0),_n=new THREE.Vector3(),_qa=new THREE.Quaternion(),_qy=new THREE.Quaternion();
function orient(obj,o,dt,roll=0){const e=1.2,{x,z}=o,y=o.y;_n.set(ground(x-e,z,y)-ground(x+e,z,y),2*e,ground(x,z-e,y)-ground(x,z+e,y));if(Math.abs(_n.x)>1.6)_n.x=0;if(Math.abs(_n.z)>1.6)_n.z=0;_n.normalize();_qa.setFromUnitVectors(UP,_n);_qy.setFromAxisAngle(UP,o.h);_qa.multiply(_qy);if(roll){_qy.setFromAxisAngle(new THREE.Vector3(0,0,1),roll);_qa.multiply(_qy)}if(dt<=0)o.q.copy(_qa);else o.q.slerp(_qa,Math.min(1,dt*10));obj.quaternion.copy(o.q)}
const VCOL={car:'#c8302c',fusca:'#6fb3d8',kombi:'#d9572b',moto:'#d12f2f',vespa:'#8fc7b5',ape:'#7fa9c4',cinque:'#e9d9a0',bike:'#1f8a5a',pickup:'#2f5f8e',cyber:'#b7bcc2',tractor:'#2f8a3c',lorry:'#c9a12b',horse:'#7a4a2a',police:'#fff'};
function spawnVehicle(type,x,z,h,color,y){const p=VT[type],m=makeVehicleMesh(type,color||VCOL[type]);scene.add(m.g);const v={type,p,x,z,y:y??H(x,z),h,speed:0,steer:0,jy:0,vy:0,m,q:new THREE.Quaternion(),driver:null,impact:0,stam:100,boost:false,ai:null,lean:0};vehicles.push(v);syncVehicle(v,0);return v}
function removeVehicle(v){scene.remove(v.m.g);const i=vehicles.indexOf(v);if(i>=0)vehicles.splice(i,1)}
function syncVehicle(v,dt){const g=ground(v.x,v.z,v.y);v.y=g<v.y-1.2?Math.max(g,v.y-9*dt):g;v.m.g.position.set(v.x,v.y+v.jy+.1,v.z);const idle=v.p.two&&!v.driver&&!v.ai;const want=v.p.two?(idle?.16:clamp(v.steer*Math.min(1,Math.abs(v.speed)/9)*.6,-.6,.6)):0;v.lean+=(want-v.lean)*Math.min(1,dt*7||1);orient(v.m.g,v,dt,v.lean);
 for(const w of v.m.wheels){w.m.rotation.x+=v.speed/w.r*dt;if(w.front)w.piv.rotation.y=-v.steer*(v.p.two?.3:.45)}const c=v.m.g.userData.crank;if(c&&v.driver){c.rotation.x+=v.speed*.9*dt;if(P.veh===v)LK.knees(P.mesh,POSE.bike,0,c.rotation.x)}
 const hs=v.m.horse;if(hs&&v.m.g.visible){const p0=hs.phase;v.m.g.position.y+=LK.gait(hs,dt,v.speed,time);if(v.driver==='player'&&Math.floor(p0/Math.PI)!==Math.floor(hs.phase/Math.PI))noise(.05,.3,700+Math.random()*300)}}
function vCircles(o){const p=o.p;if(p.two)return [[o.x,o.z,.5]];const fx=Math.sin(o.h),fz=Math.cos(o.h),r=p.wid*.5+.05;if(p.len>7){const a=[];for(let k=-2;k<=2;k++)a.push([o.x+fx*p.len*.2*k,o.z+fz*p.len*.2*k,r]);return a}const off=p.len*.28;return [[o.x+fx*off,o.z+fz*off,r],[o.x-fx*off,o.z-fz*off,r]]}
function stepVehicle(v,thr,str,hb,dt){const p=v.p;v.hbk=hb;let s=v.speed;const rn=roadNear(v.x,v.z,null,false,v.y);v.onRoad=rn.r&&rn.d<rn.r.w/2+1.4;let maxS=p.max*(v.onRoad?1:p.off);if(v.boost)maxS*=p.animal?1.3:1.42;
 if(thr>.05)s+=(s<-.3?p.brake:p.acc*(1-Math.max(0,s)/(maxS*1.15)))*thr*dt;else if(thr<-.05)s-=(s>.3?p.brake:p.acc*.7)*(-thr)*dt;else s-=Math.sign(s)*Math.min(Math.abs(s),(p.pedal?1.4:1.8)*dt);
 if(hb)s-=Math.sign(s)*Math.min(Math.abs(s),p.brake*1.1*dt);if(s>maxS)s=Math.max(maxS,s-8*dt);if(s<-p.rev)s=-p.rev;const fx=Math.sin(v.h),fz=Math.cos(v.h);
 const sl=clamp((ground(v.x+fx*1.5,v.z+fz*1.5,v.y+.5)-ground(v.x-fx*1.5,v.z-fz*1.5,v.y+.5))/3,-.35,.35);if(Math.abs(s)>.4||thr)s-=sl*9.8*(p.pedal?.3:.35)*dt;
 const back=Math.abs(str)<Math.abs(v.steer)||str*v.steer<0,rate=(v.soft?.62:1)*(back?6.5:(p.two?4.2:3.3)/(1+Math.abs(s)*.035))*dt;v.steer+=v.type==='police'?(str-v.steer)*Math.min(1,dt*8):clamp(str-v.steer,-rate,rate);
 const sp=Math.abs(s),gmax=(v.type==='kombi'||v.type==='ape'?7.5:v.type==='police'?11:9.8)*(hb?1.35:1),yr=v.steer*Math.min(sp/p.rad,gmax/Math.max(sp,1))*(s>=0?1:-1);v.h=wrapA(v.h-yr*dt);v.speed=s;v.x+=Math.sin(v.h)*s*dt;v.z+=Math.cos(v.h)*s*dt;collideVehicle(v)}
function collideVehicle(v){const fx=Math.sin(v.h),fz=Math.cos(v.h);let hitN=null;for(const [cx,cz,r] of vCircles(v)){const q=resolve(cx,cz,r,v.y);if(q.n){v.x+=q.x-cx;v.z+=q.z-cz;hitN=q.n}}
 for(const l of [vehicles,traffic])for(const o of l){if(o===v||o.ghost>0||Math.abs(o.x-v.x)>14||Math.abs(o.z-v.z)>14||Math.abs(o.y-v.y)>2.5)continue;for(const [ax,az,ar] of vCircles(v))for(const [b0,b1,br] of vCircles(o)){const dx=ax-b0,dz=az-b1,d=Math.hypot(dx,dz),m=ar+br;if(d<m&&d>.001){const nx=dx/d,nz=dz/d,pen=m-d,share=o.isTraffic?1:.5;v.x+=nx*pen*share;v.z+=nz*pen*share;if(!o.isTraffic){o.x-=nx*pen*.5;o.z-=nz*pen*.5}else if(Math.abs(v.speed)>4){if(o.bump>0)o.ghost=4;else o.hit=1;o.bump=5}/* a second bump lets you squeeze past */hitN={x:nx,z:nz,veh:o}}}}
 if(hitN){const into=-(fx*hitN.x+fz*hitN.z)*Math.sign(v.speed);if(into>.3){const b=Math.abs(v.speed);v.speed*=into>.7?-.15:.6;const imp=b-Math.abs(v.speed);if(imp>v.impact)v.impact=imp;v.hitVeh=hitN.veh||null}}}

/* ================= Bob ================= */
const START=city.start.exact?{x:city.start.at[0],z:city.start.at[1],face:0}:spot(...city.start.at,{off:1.1,clear:.5});/* exact: stand right there, not beside the nearest street */reserve(START.x,START.z,2);
const P={x:START.x,z:START.z,y:0,vy:0,yaw:city.start.look?Math.atan2(city.start.look[0]-START.x,city.start.look[1]-START.z):START.face,mode:'foot',veh:null,speed:0,down:0,air:false,snack:0,mesh:makePerson(city.hero.look)};scene.add(P.mesh.g);P.y=H(P.x,P.z);
const cam={yaw:P.yaw,pitch:.3,lastDrag:-9,shake:0,pos:new THREE.Vector3(),look:new THREE.Vector3(),init:false,near:1};
function playerPos(){return P.mode==='veh'?P.veh:P}
function enterVehicle(v){P.mode='veh';P.veh=v;v.driver='player';v.speed=0;const on=v.p.two||v.p.animal||v.p.open;P.mesh.g.visible=!!on;if(on){v.m.g.add(P.mesh.g);sit(P.mesh,v.type);P.mesh.hel.visible=!!v.p.two;animPerson(P.mesh,0,0,POSE[v.type]);if(v.p.two&&!P.helSaid){P.helSaid=true;say('🪖 '+city.hero.name,t('helmet'),2200)}}cam.yaw=v.h;sfx(v.p.animal?'neigh':'door')}
function exitVehicle(force){const v=P.veh;if(!v)return;if(!force&&Math.abs(v.speed)>4){say(null,t('slowDown'),1500);return false}const fx=Math.sin(v.h),fz=Math.cos(v.h);let pl=null;for(const sd of [1,-1]){const d=v.p.wid/2+.8,x=v.x+fz*sd*d,z=v.z-fx*sd*d,q=resolve(x,z,.42,v.y);if(!q.n||Math.hypot(q.x-x,q.z-z)<.3){pl=q;break}}if(!pl)pl=resolve(v.x-fx*(v.p.len/2+1),v.z-fz*(v.p.len/2+1),.42,v.y);
 if(P.mesh.g.parent===v.m.g){v.m.g.remove(P.mesh.g);scene.add(P.mesh.g);P.mesh.hel.visible=false}P.mesh.g.visible=true;P.x=pl.x;P.z=pl.z;P.y=ground(P.x,P.z,v.y);P.yaw=v.h;P.mode='foot';v.driver=null;P.veh=null;v.boost=false;if(!v.p.animal)sfx('door');return true}
function nearestFreeVehicle(){let best=null,bd=1e9;for(const v of vehicles){if(v.driver||v.ai==='race'||Math.abs(v.y-P.y)>2)continue;const d=Math.hypot(v.x-P.x,v.z-P.z)-(v.p.wid*.5+v.p.len*.15);if(d<bd){bd=d;best=v}}return bd<2.2?best:null}
function interact(){if(state!=='play')return;if(P.mode==='veh'){if(active&&active.m.noExit)return;exitVehicle(false);return}if(P.down>0)return;const s=atShop();if(s){buySnack(s);return}const v=nearestFreeVehicle();if(!v)return;if(v.type==='police'){say(null,t('noPolice'),1800);return}enterVehicle(v)}

/* ================= Traffic on the real street graph ================= */
const traffic=[],SPEED={mw:21,tr:15,pr:12.5,se:10.5,te:9,rs:7.5};
const drivable=r=>SPEED[r.k]!==undefined;
const MIX=city.traffic||[['car',10],['fusca',1],['kombi',1],['moto',4],['bus',2],['truck',1]],CCOL=['#d8dadb','#c9ccd0','#2a2c30','#8d9296','#f2f2f0','#a83228','#2f5f9e','#7a8f6a','#5a3b36','#e0dccf'];
const pick=(l,r=Math.random())=>{let s=0;for(const q of l)s+=q[1];r*=s;for(const q of l)if((r-=q[1])<0)return q[0];return l[0][0]};
/* a random street sample between d0 and d1 metres from the player */
function ringSample(d0,d1,ok){const p=playerPos();for(let k=0;k<40;k++){const a=Math.random()*6.283,d=d0+Math.random()*(d1-d0),g=RG.get(rkey(Math.floor((p.x+Math.cos(a)*d)/RC),Math.floor((p.z+Math.sin(a)*d)/RC)));if(!g)continue;const s=g[Math.floor(Math.random()*g.length)];if(ok(s))return s}return null}
const laneOf=(r,o)=>r.o?(r.w>=7?(o.lane-.5)*r.w*.46:0):Math.max(r.w/4,1.35);
function aim(o){const r=o.r,f=clamp(o.s/r.step,0,r.samp.length-1.001),i=Math.floor(f),u=f-i,a=r.samp[i],b=r.samp[i+1],L=laneOf(r,o),tx=lerp(a.tx,b.tx,u)*o.d,tz=lerp(a.tz,b.tz,u)*o.d;return {x:lerp(a.x,b.x,u)-tz*L,z:lerp(a.z,b.z,u)+tx*L,y:lerp(a.y,b.y,u),tx,tz}}
let closed=false;/* streets closed for a race */
const hideT=o=>{o.m.g.visible=false;o.x=o.z=1e6;o.speed=0};
/* city.quiet: names of streets with little traffic, such as a long dead end */
const calm=r=>r.d||!!city.quiet&&city.quiet.includes(r.name);
function newTraffic(o){let dirt=0;for(const q of traffic)if(q!==o&&q.m.g.visible&&q.r&&calm(q.r))dirt++;/* country roads stay quiet */const s=ringSample(o.fresh?35:120,LOW?200:270,s=>drivable(s.r)&&s.r.len>20&&(!calm(s.r)||dirt<3)&&(o.type!=='bus'||['se','pr','tr'].includes(s.r.k))&&(o.type!=='truck'&&o.type!=='logtruck'||major(s.r))&&!traffic.some(q=>q!==o&&q.m.g.visible&&Math.hypot(q.x-s.x,q.z-s.z)<16)&&!vehicles.some(q=>Math.hypot(q.x-s.x,q.z-s.z)<12));if(!s||closed){hideT(o);return false}
 o.r=s.r;o.d=s.r.o||Math.random()<.5?1:-1;o.s=s.i*s.r.step;o.lane=Math.random()<.5?0:1;const a=aim(o);o.x=a.x;o.z=a.z;o.y=a.y;o.h=Math.atan2(a.tx,a.tz);o.speed=SPEED[o.r.k]*.5;o.block=0;o.hit=0;o.m.g.visible=true;o.fresh=false;orient(o.m.g,o,0);return true}
function addTraffic(type,color,rider){const m=makeVehicleMesh(type,color||(type==='bus'?city.busColor||'#2f7d4f':type==='moto'?['#c62b2b','#222','#2f5f9e'][Math.floor(R()*3)]:type==='fusca'?['#6fb3d8','#e8d9a8','#b8463a','#7fae7a'][Math.floor(R()*4)]:type==='vespa'?['#8fc7b5','#d8483c','#f0e4c0','#6f9fc4'][Math.floor(R()*4)]:type==='cinque'?['#e9d9a0','#b8d0c0','#c8443a','#9fc0d8','#f3f0e6'][Math.floor(R()*5)]:type==='ape'?['#7fa9c4','#8fae7a','#e6e0cc'][Math.floor(R()*3)]:type==='tractor'?'#2f8a3c':type==='cyber'?(R()<.8?'#b7bcc2':'#2a2c30'):type==='logtruck'?['#b8392c','#e8e6de','#e0a11b'][Math.floor(R()*3)]:CCOL[Math.floor(R()*10)]));if(VT[type].two){const p=makePerson({shirt:['#c62b2b','#333','#2f8a4c'][Math.floor(R()*3)],pants:'#2f3440',helmet:['#222','#c62b2b','#eee'][Math.floor(R()*3)],bag:type==='moto'&&R()<.6?'#d33a2c':null,...rider});sit(p,type);p.hel.visible=true;animPerson(p,0,0,POSE[type]);m.g.add(p.g)}scene.add(m.g);const o={isTraffic:true,type,p:VT[type],m,x:0,z:0,y:0,h:0,q:new THREE.Quaternion(),speed:0,steer:0,s:0,d:1,r:null,lane:0,fresh:true,k:.85+R()*.25,p0:0};traffic.push(o);return o}
function nextEdge(o){const n=o.d>0?o.r.b:o.r.a,a=aim(o),l=NODES[n].out.filter(e=>e.free&&e.r!==o.r&&drivable(e.r)&&(e.r.len>8||NODES[e.to].out.length>1));if(!l.length)return false;const w=l.map(e=>{const s=e.d>0?e.r.samp[0]:e.r.samp[e.r.samp.length-1],c=(s.tx*a.tx+s.tz*a.tz)*e.d;return [e,Math.max(.02,(c>.8?3:c>-.2?1:.05)*(e.r.k===o.r.k?2:major(e.r)?1:.5)*((o.type==='bus'||o.type==='logtruck')&&!major(e.r)?.05:1)*(!e.r.d&&calm(e.r)?.05:1))]});const e=pick(w);o.r=e.r;o.d=e.d;o.s=e.d>0?0:e.r.len;return true}
function updateTraffic(dt){const pp=playerPos();for(const o of traffic){if(!o.r||!o.m.g.visible){if(Math.random()<dt*2||o.fresh)newTraffic(o);continue}const dp=Math.hypot(o.x-pp.x,o.z-pp.z);if(dp>(LOW?260:340)){newTraffic(o);continue}
  let a=aim(o);let dx=a.x-o.x,dz=a.z-o.z,D0=Math.hypot(dx,dz);const lead=clamp(3+o.speed*.45,3.5,9)+(o.p.len>7?3:0);
  let guard=0;while(D0<lead&&guard++<6){o.s+=o.d*1.2;if(o.s<0||o.s>o.r.len){if(!nextEdge(o)){o.fresh=dp>60;if(dp>60){newTraffic(o);break}o.d*=-1;if(o.r.o){hideT(o);break}o.s=clamp(o.s,0,o.r.len)}}a=aim(o);dx=a.x-o.x;dz=a.z-o.z;D0=Math.hypot(dx,dz)}if(!o.m.g.visible)continue;
  if(D0>30){newTraffic(o);continue}const want=Math.atan2(dx,dz),df=wrapA(want-o.h);let tgt=SPEED[o.r.k]*o.k*(o.r.l?.7:1)*(o.p.len>7?.8:1);tgt=Math.min(tgt,Math.max(2.6,tgt*(1-Math.abs(df)*1.1)));const fx=Math.sin(o.h),fz=Math.cos(o.h),half=o.p.len/2;let gap=99,pl=false;o.by=null;
  if(o.ghost>0)o.ghost-=dt;if(o.bump>0)o.bump-=dt;const see=(q,w,isP)=>{if(o.ghost>0&&isP&&q!==P)return;const ex=q.x-o.x,ez=q.z-o.z;if(Math.abs(ex)>26||Math.abs(ez)>26||Math.abs((q.y??o.y)-o.y)>2.5)return;const ah=ex*fx+ez*fz,la=Math.abs(ex*fz-ez*fx);if(ah>0&&la<w){const g=ah-half-(q.p?q.p.len*.45:.4);if(g<gap){gap=g;pl=isP;o.by=q}}};
  see(pp,1.75,true);for(const v of vehicles)if(v!==pp)see(v,1.6,true);if(!(o.block>7))for(const q of traffic)if(q!==o&&q.m.g.visible)see(q,1.45);for(const p of peds)if(p.on&&p.down<=0)see(p,1.35);
  // red light
  const end=o.d>0?o.r.b:o.r.a,left=o.d>0?o.r.len-o.s:o.s;if(SIGN.has(end)&&left<16){const st=sigState(sigGroup(a.tx,a.tz)),stop=left+D0-half-11;if(st<2&&stop>-3&&stop<12&&(o.by=o.by||'light'))gap=Math.min(gap,Math.max(.0,stop)+1.2)}
  if(gap<22)tgt=Math.min(tgt,Math.max(0,(gap-1.8)*.85));if(o.hit>0){o.hit-=dt;tgt=0}o.speed+=clamp(tgt-o.speed,-16*dt,3.2*dt);if(o.speed<.25&&gap<4){o.block+=dt;if(pl&&o.block>5){o.ghost=4;o.block=0}/* squeeze past a standing vehicle instead of waiting forever */else if(o.block>10)o.block=0;if(pl&&o.block>4&&!o.honk){o.honk=1;if(dp<30)sfx('horn')}}else{o.block=Math.max(0,o.block-dt);if(o.speed>2)o.honk=0}
  o.steer=clamp(-df*1.6,-1,1);o.h=wrapA(o.h+clamp(df,-1,1)*Math.min(1,dt*clamp(o.speed*.55,.4,4.5)));o.x+=Math.sin(o.h)*o.speed*dt;o.z+=Math.cos(o.h)*o.speed*dt;const g=ground(o.x,o.z,o.y+.6);o.y=Math.abs(g-o.y)>1.6&&Math.abs(a.y-o.y)<2?lerp(o.y,a.y,Math.min(1,dt*4)):g;
  if(dp<230||Math.random()<.2){o.m.g.position.set(o.x,o.y+.1,o.z);orient(o.m.g,o,dt,o.p.two?clamp(-df,-.35,.35)*Math.min(1,o.speed/6):0);if(dp<90)for(const w of o.m.wheels){w.m.rotation.x+=o.speed/w.r*dt;if(w.front)w.piv.rotation.y=clamp(df,-.5,.5)}}}}

/* ================= People on the pavements ================= */
const peds=[];const PL=[{shirt:'#b8392c',pants:'#2f3a55'},{shirt:'#e8d07a',pants:'#4a4a55',hair:'#222',long:true},{shirt:'#3b6fd1',pants:'#6d6a5f',cap:'#d33a2c'},{shirt:'#f0b8a8',pants:'#333',hair:'#5a3a22',long:true},{shirt:'#2f8a4c',pants:'#27303f',curly:true,skin:'#7a4c30',hair:'#1a1412'},{shirt:'#8c5bc9',pants:'#222',hair:'#c9a060',long:true},{shirt:'#f4f4f0',pants:'#55606e',skin:'#9a6640',hair:'#181310'},{shirt:'#e8742a',pants:'#2b2b30',skin:'#6b412a',curly:true,hair:'#15100d',backpack:'#2a5c94'},{shirt:'#222831',pants:'#7a7466',hair:'#d8d8d4'},{shirt:'#5fb0c9',pants:'#e6e0d2',skin:'#c48a5c'}];
for(let i=0;i<(LOW?18:32);i++){const look=PL[i%PL.length],m=makePerson(look);scene.add(m.g);m.g.visible=false;peds.push({m,on:false,x:0,z:0,y:0,h:0,down:0,talk:3,speed:1,r:null})}
function placePed(p,near){const s=ringSample(near?6:45,near?90:115,s=>!s.up&&['rs','te','se','pr','pd'].includes(s.r.k)&&!s.r.l&&s.r.len>24&&(s.r.k==='pd'||s.r.k!=='rs'||Math.random()<.45));if(!s)return;const r=s.r,sd=Math.random()<.5?1:-1,o=r.k==='pd'?(Math.random()-.5)*(r.w-2.4):sd*(r.w/2+.95+Math.random()*.4),x=s.x+s.tz*o,z=s.z-s.tx*o;if(!free(x,z,.3)||r.k!=='pd'&&kerbGap(x,z,r)<.5||reservedHit(x,z,.6))return;Object.assign(p,{on:true,r,o,i:s.i,u:0,d:Math.random()<.5?1:-1,x,z,y:H(x,z),speed:.9+Math.random()*.6,down:0,talk:2+Math.random()*4});p.h=Math.atan2(s.tx*p.d,s.tz*p.d);p.m.g.visible=true;p.m.g.rotation.set(0,p.h,0)}
function updatePeds(dt){const pp=playerPos();for(const p of peds){if(!p.on){if(Math.random()<dt*6)placePed(p);continue}const d=Math.hypot(p.x-pp.x,p.z-pp.z);if(d>140){p.on=false;p.m.g.visible=false;continue}
  if(p.down>0){p.down-=dt;p.m.g.rotation.x=-Math.PI/2*Math.min(1,p.down*2);if(p.down<=0)p.m.g.rotation.x=0;continue}
  const S0=p.r.samp;p.u+=p.speed*dt/p.r.step;let i=p.i+(p.d>0?0:-1);if(p.u>=1){p.u=0;p.i+=p.d;i=p.i+(p.d>0?0:-1)}if(p.i<=1&&p.d<0||p.i>=S0.length-2&&p.d>0){p.d*=-1;p.u=0;continue}const a=S0[p.i],b=S0[p.i+p.d];if(!b){p.on=false;continue}const nx=lerp(a.x+a.tz*p.o,b.x+b.tz*p.o,p.u),nz_=lerp(a.z-a.tx*p.o,b.z-b.tx*p.o,p.u);if((!free(nx,nz_,.22)||d<60&&vehicles.some(v=>Math.abs(v.x-nx)<2&&Math.abs(v.z-nz_)<2&&vCircles(v).some(c=>Math.hypot(c[0]-nx,c[1]-nz_)<c[2]+.25))||p.r.k!=='pd'&&kerbGap(nx,nz_,p.r)<.2)&&p.u<.3){p.d*=-1;p.u=0;p.stuck=(p.stuck||0)+1;if(p.stuck>4){p.stuck=0;p.on=false;p.m.g.visible=false}continue}
  p.x=nx;p.z=nz_;p.y=H(nx,nz_)+(p.r.k==='pd'?.1:.2);const h=Math.atan2((b.x-a.x),(b.z-a.z));p.h+=wrapA(h-p.h)*Math.min(1,dt*5);p.m.g.position.set(p.x,p.y,p.z);p.m.g.rotation.y=p.h;animPerson(p.m,dt,p.speed);
  if(d<40)for(const l of [vehicles,traffic])for(const v of l){if(Math.abs(v.speed)<3||Math.abs(v.x-p.x)>8||Math.abs(v.z-p.z)>8)continue;for(const [cx,cz,r] of vCircles(v))if(Math.hypot(cx-p.x,cz-p.z)<r+.4){p.down=3;sfx('thud');if(v.driver==='player'){addStar(1);say('🙍',t('hitPed'),2200)}break}}
  p.talk-=dt;if(p.talk<=0&&P.mode==='foot'&&d<2.8&&!subBusy()){p.talk=25;say('🙂',tt(city.speech[Math.floor(Math.random()*city.speech.length)]),3200)}}}

/* ================= Audio ================= */
let AC=null,master,engOsc,engGain,engFilt,sirOsc,sirGain,radioOut,noiseBuf,rainGain;let soundOn=store('-sound')!=='0';
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 master=AC.createGain();master.gain.value=soundOn?.7:0;master.connect(AC.destination);
 engOsc=AC.createOscillator();engOsc.type='sawtooth';engFilt=AC.createBiquadFilter();engFilt.type='lowpass';engFilt.frequency.value=380;engGain=AC.createGain();engGain.gain.value=0;engOsc.connect(engFilt).connect(engGain).connect(master);engOsc.start();
 sirOsc=AC.createOscillator();sirOsc.type='square';const sf=AC.createBiquadFilter();sf.type='lowpass';sf.frequency.value=1600;sirGain=AC.createGain();sirGain.gain.value=0;sirOsc.connect(sf).connect(sirGain).connect(master);sirOsc.start();
 radioOut=AC.createGain();radioOut.gain.value=.14;radioOut.connect(master);
 noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const rs=AC.createBufferSource(),rf=AC.createBiquadFilter();rs.buffer=noiseBuf;rs.loop=true;rf.type='highpass';rf.frequency.value=2500;rainGain=AC.createGain();rainGain.gain.value=0;rs.connect(rf).connect(rainGain).connect(master);rs.start()}
function tone(f,dur,type='sine',vol=.2,when=0,f2){if(!AC)return;const t0=AC.currentTime+when;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.01);g.gain.exponentialRampToValueAtTime(.001,t0+dur);o.connect(g).connect(master);o.start(t0);o.stop(t0+dur+.05)}
function noise(dur,vol,freq,when=0){if(!AC)return;hit(AC.currentTime+when,freq,dur,vol,master)}
function hit(t0,freq,dur,vol,out,type='bandpass'){const s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=AC.createGain();g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+dur);s.connect(f).connect(g).connect(out);s.start(t0,Math.random()*.5);s.stop(t0+dur+.02)}
function sfx(k){if(!AC)return;
 if(k==='ding'){tone(880,.15,'sine',.25);tone(1320,.3,'sine',.25,.1)}
 else if(k==='pass')[523,659,784,1047].forEach((f,i)=>tone(f,.35,'triangle',.25,i*.12));
 else if(k==='fail')[392,330,262].forEach((f,i)=>tone(f,.4,'triangle',.22,i*.18));
 else if(k==='thud'){noise(.25,.6,150);tone(90,.25,'sine',.4)}
 else if(k==='door')noise(.08,.4,600);
 else if(k==='horn'){tone(415,.35,'square',.12);tone(520,.35,'square',.1)}
 else if(k==='bell'){tone(2100,.25,'sine',.16);tone(2100,.4,'sine',.16,.14)}
 else if(k==='whistle'){tone(1500,.18,'sine',.14,0,2100);tone(2100,.25,'sine',.14,.2,1400)}
 else if(k==='flash'){tone(1800,.12,'square',.1);tone(1800,.12,'square',.1,.18)}
 else if(k==='nav'){tone(784,.1,'sine',.16);tone(988,.16,'sine',.16,.11)}
 else if(k==='beep')tone(660,.15,'square',.12);
 else if(k==='go')tone(990,.5,'square',.14);
 else if(k==='bark'){tone(420,.09,'sawtooth',.16,0,210);tone(460,.1,'sawtooth',.16,.17,220)}
 else if(k==='neigh'){for(let i=0;i<7;i++)tone(900-i*62+(i%2)*90,.09,'sawtooth',.07,i*.075,820-i*66);noise(.3,.12,1500,.5)}
 else if(k==='moo'){tone(172,.95,'sawtooth',.13,0,118);tone(174,.95,'triangle',.16,.02,120)}
 else if(k==='honk'){tone(420,.14,'sawtooth',.1,0,560);tone(400,.2,'sawtooth',.1,.18,300)}
 else if(k==='jingle')[784,784,988,784,659,587].forEach((f,i)=>tone(f,.16,'square',.05,i*.17));
 else if(k==='train'){tone(311,1,'sawtooth',.07);tone(370,1,'sawtooth',.07);tone(466,1,'sawtooth',.06)}
}
/* radio: three small generated stations, nothing recorded */
const midi=n=>440*Math.pow(2,(n-69)/12);
function rNote(t0,n,dur,vol,kind){const g=AC.createGain();g.connect(radioOut);
 if(kind==='acc'){g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.015);g.gain.setValueAtTime(vol,t0+dur*.75);g.gain.linearRampToValueAtTime(0,t0+dur);const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2300;f.connect(g);for(const dt of [-8,8]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=midi(n);o.detune.value=dt;o.connect(f);o.start(t0);o.stop(t0+dur+.02)}}
 else{g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+dur);const o=AC.createOscillator();o.type=kind==='ep'?'sine':'triangle';o.frequency.value=midi(n);o.connect(g);o.start(t0);o.stop(t0+dur+.02)}}
const mel=(seed,n,len,tones,p)=>{const r=rng(seed);return Array.from({length:n},(_,b)=>Array.from({length:len},(_,s)=>r()<(s%2?p*.6:p)?tones[b%tones.length][Math.floor(r()*tones[b%tones.length].length)]:0))};
const TUNES={
 samba:{bpm:100,len:16,mel:mel(12,8,16,[[72,76,79,83],[69,72,76,81],[74,77,81],[71,74,77,79]],.34),ch:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]],root:[48,45,50,43],
  play(t0,s,b,st,q){if(s%8===0)rNote(t0,q.root[b%4]-(s?5:0),.35,.5,'bass');if([0,3,6,10,12].includes(s))q.ch[b%4].forEach(n=>rNote(t0,n,.16,.1,'pl'));hit(t0,6500,.05,s%4===0?.16:.09,radioOut);if(s===4||s===12)hit(t0,120,.22,.7,radioOut,'lowpass');if([2,5,7,10,13,15].includes(s))hit(t0,1700,.05,.16,radioOut)}},
 lofi:{bpm:76,len:16,mel:mel(41,8,16,[[72,76,79],[74,77,81],[71,74,79],[69,72,76]],.16),ch:[[57,60,64,67],[62,65,69,72],[55,59,62,65],[60,64,67,71]],root:[45,50,43,48],
  play(t0,s,b,st,q){if(s===0||s===10)rNote(t0,q.root[b%4]-12,.7,.5,'bass');if(s===0)q.ch[b%4].forEach(n=>rNote(t0,n,2.4,.13,'ep'));if(s===0||s===7||s===10)hit(t0,110,.2,.8,radioOut,'lowpass');if(s===4||s===12)hit(t0,1800,.14,.28,radioOut);if(s%2===0)hit(t0+(s%4?st*.25:0),7500,.04,.08,radioOut)}},
 forro:{bpm:150,len:8,mel:mel(77,8,8,[[67,71,74,77,79],[72,76,79],[67,71,74,77],[74,69,66,72]],.6),ch:[[55,59,62],[60,64,67],[55,59,62],[57,60,66]],root:[43,48,43,38],
  play(t0,s,b,st,q){if(s===0||s===3)hit(t0,95,.28,.9,radioOut,'lowpass');if(s===6)hit(t0,900,.06,.3,radioOut);if(s%2===0)rNote(t0,96,.12,.05,'ep');if(s===0)rNote(t0,q.root[b%4],.3,.5,'bass');if(s===2||s===6)q.ch[b%4].forEach(n=>rNote(t0,n,st*1.3,.06,'acc'))},lead:'acc'},
 reggae:{bpm:74,len:16,mel:mel(33,8,16,[[69,72,76],[67,71,74],[65,69,72],[67,71,74,79]],.2),ch:[[57,60,64],[55,59,62],[53,57,60],[55,59,62]],root:[45,43,41,43],
  play(t0,s,b,st,q){const r=q.root[b%4]-12;if(s%8===4){q.ch[b%4].forEach(n=>rNote(t0,n+12,.11,.11,'pl'));hit(t0,4200,.04,.1,radioOut)}if([2,6,10,14].includes(s))q.ch[b%4].forEach(n=>rNote(t0,n,st*.8,.025,'acc'));if(s===8){hit(t0,105,.24,.85,radioOut,'lowpass');hit(t0,1900,.1,.26,radioOut)}if(s%4===2)hit(t0,7600,.035,.08,radioOut);const k={0:0,3:0,6:7,10:5,12:7,14:0}[s];if(k!==undefined)rNote(t0,r+k+12,.34,.5,'bass')}},
 vanerao:{bpm:150,len:8,mel:mel(77,8,8,[[67,71,74,79],[66,69,72,74],[66,69,72,78],[67,71,74],[67,72,76,79],[67,71,74,79],[66,69,74,78],[67,71,74]],.72),ch:[[55,59,62],[54,57,60],[54,57,60],[55,59,62]],root:[43,38,38,43],
  play(t0,s,b,st,q){if(s===0)rNote(t0,q.root[b%4],.3,.5,'bass');if(s===4)rNote(t0,q.root[b%4]+7,.3,.45,'bass');if(s===2||s===6){q.ch[b%4].forEach(n=>rNote(t0,n,st*1.4,.06,'acc'));hit(t0,3600,.05,.14,radioOut)}if(s===0||s===4)hit(t0,110,.14,.45,radioOut,'lowpass')},lead:'acc'},
 viola:{bpm:84,len:16,mel:mel(5,8,16,[[0]],0),ch:[[50],[45],[45],[50],[43],[50],[45],[50]],root:[50,45,45,50,43,50,45,50],
  play(t0,s,b,st,q){const r=q.root[b%8];if(s===0||s===8)rNote(t0,r-12,.8,.5,'bass');if(s%2===0){const n=r+[0,7,12,16,12,7,16,12][s/2];rNote(t0,n,.7,.22,'pl');rNote(t0,n+12,.6,.1,'pl')}if(s===4||s===12){rNote(t0,r+19,.9,.12,'pl');rNote(t0,r+23,.9,.1,'pl')}}},
 tarantella:{bpm:132,len:6,div:3,mel:mel(63,8,6,[[69,72,76,81],[69,72,76],[71,74,77,80],[68,71,76,77]],.86),ch:[[57,60,64],[57,60,64],[59,62,65],[56,59,64]],root:[45,45,50,40],
  play(t0,s,b,st,q){if(s%3===0)rNote(t0,q.root[b%4]-(s?5:0),.22,.5,'bass');if(s%3===2)q.ch[b%4].forEach(n=>rNote(t0,n,st*.9,.05,'acc'));hit(t0,7200,.045,s%3===0?.22:.1,radioOut);if(s%3===0)hit(t0,220,.09,.35,radioOut,'lowpass')},lead:'acc'},
 country:{bpm:112,len:8,mel:mel(57,8,8,[[67,71,74,76],[72,76,79],[67,71,74,79],[69,72,74,78]],.62),ch:[[55,59,62],[60,64,67],[55,59,62],[57,62,66]],root:[43,48,43,38],
  play(t0,s,b,st,q){if(s===0||s===4)rNote(t0,q.root[b%4]-(s?5:0),.32,.5,'bass');if(s%4===2)q.ch[b%4].forEach(n=>rNote(t0,n,.14,.1,'pl'));if(s%2===1)rNote(t0,q.ch[b%4][(s>>1)%3]+12,.1,.07,'pl');hit(t0,5200,.05,s%4===2?.2:.07,radioOut);if(s%4===0)hit(t0,110,.14,.45,radioOut,'lowpass')},lead:'pl'},
 disco:{bpm:118,len:16,mel:mel(29,8,16,[[72,76,79],[74,77,81],[71,74,79],[72,76,81]],.3),ch:[[60,64,67],[62,65,69],[59,62,67],[57,60,64]],root:[36,38,43,45],
  play(t0,s,b,st,q){if(s%4===0)hit(t0,105,.18,.8,radioOut,'lowpass');if(s%4===2){hit(t0,7800,.07,.16,radioOut);rNote(t0,q.root[b%4]+12,.16,.42,'bass')}else if(s%2===0)rNote(t0,q.root[b%4],.16,.42,'bass');if(s===4||s===12)hit(t0,1700,.12,.26,radioOut);if([0,6,10].includes(s))q.ch[b%4].forEach(n=>rNote(t0,n,.2,.08,'pl'))}}};
const STATIONS=[null,...(city.radio||[['samba','Rádio Samba'],['lofi','Rádio Lo-fi'],['forro','Rádio Forró']])];
let radioIx=1,radioNext=0,radioStep=0;
function radioTick(){if(!AC||radioIx===0||state!=='play'||P.mode!=='veh'||P.veh.p.two||P.veh.p.animal){radioNext=0;return}
 const now=AC.currentTime,q=TUNES[STATIONS[radioIx][0]];if(radioNext<now)radioNext=now+.05;
 while(radioNext<now+.2){const st=60/q.bpm/(q.div||(q.len===8?2:4)),b=Math.floor(radioStep/q.len),s=radioStep%q.len;q.play(radioNext,s,b,st,q);const m=q.mel[b%8][s];if(m)rNote(radioNext,m,st*1.8,q.lead?.09:.15,q.lead||'ep');radioNext+=st;radioStep++}}

/* ================= HUD helpers ================= */
let subQ=[],subT=0;
function say(who,text,ms=3000){if(!text)return;if(subQ.length>3)subQ.length=1;subQ.push({who,text,ms});if(subQ.length===1){subT=0;showSub()}}
function showSub(){const s=subQ[0];$('sub').innerHTML=s?(s.who?`<b>${esc(s.who)}:</b> `:'')+esc(s.text):''}
const subBusy=()=>subQ.length>0;
let bannerT=0;
function banner(title,sub,color='#FFD45C',ms=3200){const b=$('banner');b.innerHTML=`<h2 style="color:${color}">${esc(title)}</h2>${sub?`<p>${esc(sub)}</p>`:''}`;b.classList.remove('show');void b.offsetWidth;b.classList.add('show');bannerT=ms/1000}
let stars=0,policeV=null,bustT=0,loseT=0,radarCD=0;
function addStar(n){stars=Math.min(3,stars+n);loseT=0}
function addMoney(n){save.money=Math.max(0,save.money+n);persist()}
const hudCache={};function setText(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v}}
function setHTML(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).innerHTML=v}}
const BLUE='#5ab0ff',YEL='#FFD45C',GRN='#7CE07C',ORG='#ff9b3d',PUR='#c77dff';

/* ================= Route finder (A* on the street graph) ================= */
const RSP={mw:20,tr:15,pr:12,se:10,te:9,rs:7,sv:3.5,pd:4,cy:4};
/* free = on foot or by bike: any direction and also the pedestrian streets */
/* streets that something solid stands on (a passage through a building, say): the route finder avoids them */
let shut=null;
function route(a,b,walk,both){const okR=r=>walk?r.k!=='mw'&&r.k!=='tr':r.k!=='pd'&&r.k!=='cy';
 const nearS=(p)=>{let best=1e9,o=null;const c=14,i0=Math.floor(p.x/RC),j0=Math.floor(p.z/RC);for(let rr=1;rr<=c&&!o;rr+=2)for(let i=i0-rr;i<=i0+rr;i++)for(let j=j0-rr;j<=j0+rr;j++)for(const s of RG.get(rkey(i,j))||[]){if(!okR(s.r))continue;const d=Math.hypot(s.x-p.x,s.z-p.z)+Math.abs(s.y-(p.y??H(p.x,p.z)))*4;if(d<best){best=d;o=s}}return o};
 const A=nearS(a),B=nearS(b);if(!A||!B)return null;if(!shut){shut=new Set();for(const r of ROADS){const q=r.k==='cy'||r.k==='pd'?.35:.6,o=Math.max(0,r.w/2-q);if(r.samp.some(s=>Math.abs(s.x)<W1-30&&Math.abs(s.z)<W1-30&&[0,.5,-.5,1,-1].every(k=>!free(s.x+s.tz*o*k,s.z-s.tx*o*k,q,s.y))))shut.add(r)}}
 const cost=(r,l)=>l/(walk?6:RSP[r.k])*(shut.has(r)?40:1);
 const part=(s,to)=>{const r=s.r,l=r.samp;return to===r.b?l.slice(s.i):l.slice(0,s.i+1).reverse()};
 const same=A.r===B.r&&(walk||both||!A.r.o||B.i>=A.i)?(B.i>=A.i?A.r.samp.slice(A.i,B.i+1):A.r.samp.slice(B.i,A.i+1).reverse()):null;if(same&&same.length*A.r.step<400)return same;
 const g=new Map(),from=new Map(),heap=[],push=(n,c)=>{const f=c+Math.hypot(NODES[n].x-B.x,NODES[n].z-B.z)/(walk?6:20);heap.push([f,n,c]);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const t0=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}return t0};
 const st=(n,l)=>{const c=cost(A.r,l);if(c<(g.get(n)??1e9)){g.set(n,c);from.set(n,null);push(n,c)}};st(A.r.b,(A.r.samp.length-1-A.i)*A.r.step);if(walk||both||!A.r.o)st(A.r.a,A.i*A.r.step);
 const ends=new Map();if(walk||both||!B.r.o)ends.set(B.r.b,(B.r.samp.length-1-B.i)*B.r.step);ends.set(B.r.a,Math.min(ends.get(B.r.a)??1e9,B.i*B.r.step));
 let best=1e9,end=null;while(heap.length){const [f,n,c]=pop();if(f>=best)break;if(c>g.get(n))continue;if(ends.has(n)){const q=c+cost(B.r,ends.get(n));if(q<best){best=q;end=n}}for(const e of NODES[n].out){if(!okR(e.r)||!walk&&!both&&!e.free)continue;const q=c+cost(e.r,e.r.len)*(both&&!e.free?6:1)+(walk?0:1.2);if(q<(g.get(e.to)??1e9)){g.set(e.to,q);from.set(e.to,[n,e]);push(e.to,q)}}}
 if(same&&cost(A.r,same.length*A.r.step)<=best)return same;/* straight along one long road */
 if(end===null)return null;const seq=[];let n=end;while(from.get(n)){const [p,e]=from.get(n);seq.push(e);n=p}let out=part(A,n);for(const e of seq.reverse())out=out.concat(e.d>0?e.r.samp:[...e.r.samp].reverse());return out.concat(part(B,end).reverse())}
const pathLen=p=>{let l=0;if(p)for(let i=1;i<p.length;i++)l+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);return l};
let gps=null,gpsT=0,waypoint=null;
/* turn-by-turn directions to a place picked on the map (waypoint.nav) */
markRings(ROADS);
const nets={},netOf=walk=>nets[walk]||(nets[walk]=(()=>{const u=NODES.map((_,i)=>i),f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i};for(const r of ROADS)if(okRoad(r,walk))u[f(r.a)]=f(r.b);return f})());
const isCar=()=>P.mode==='veh'&&!light(P.veh),okRoad=(r,walk)=>walk?r.k!=='mw'&&r.k!=='tr':r.k!=='pd'&&r.k!=='cy',meet=(a,b)=>a.a===b.a||a.a===b.b?a.a:a.b;
const nav=createNav({us:US,THREE,scene,lift:.2,lang:()=>lang,box:document.querySelector('.tc'),sfx,say,short:cap,route,
 pos:()=>{const q=playerPos(),c=P.mode==='veh';return {x:q.x,z:q.z,y:q.y,h:c?q.h:P.yaw,v:c?q.speed:0,mode:!c?'foot':isCar()?'car':'bike'}},
 /* from = only streets that join up with this one */
 snap:(x,z,walk,from)=>{let b=1e9,o=null;const g=from&&netOf(walk);for(const r of ROADS)if(okRoad(r,walk)&&(!g||g(r.a)===g(from.r.a)))for(const s of r.samp){const d=(s.x-x)**2+(s.z-z)**2;if(d<b){b=d;o=s}}return o},
 open:(x,z)=>free(x,z,.4),
 choice:(a,b,walk)=>NODES[meet(a,b)].out.filter(e=>okRoad(e.r,walk)&&(walk||e.r.k!=='sv'||a.k==='sv'||b.k==='sv')).length>2,
 exits:(ring,to)=>{let n=0;for(const r of ring){const l=NODES[r.b].out.filter(e=>e.free&&!e.r.ring&&okRoad(e.r));n+=l.length?1:0;if(l.some(e=>e.r===to))return n}return 0},
 stop:()=>{waypoint=null;gps=null;nav.clear();if(state==='map')drawBigMap()}});
/* on a bridge or a viaduct the place is up on the deck */
function goTo(x,z){let b=225,y;for(const r of ROADS)for(const s of r.samp){const d=(s.x-x)**2+(s.z-z)**2;if(d<b){b=d;y=s.y}}waypoint={x,z,y,nav:true};gpsT=0;updateGps(0)}
function updateGps(dt){if(waypoint&&waypoint.nav){if(nav.update(dt,waypoint)){waypoint=null;gps=null;gpsT=0}else gps=nav.line();return}findGps(dt);nav.guide(dt,active&&active.m.line?active.m.line():gps,!!(active&&active.m.line))}
function findGps(dt){gpsT-=dt;if(gpsT>0)return;gpsT=1;const pp=playerPos(),w=P.mode==='foot'||light(P.veh),l=active?(active.m.noGps?[]:active.m.targets(active.d).filter(q=>!q.quiet)):waypoint?[waypoint]:[];
 // the quickest of the nearest three
 gps=null;let b=1e9;const near3=l.map(q=>[Math.hypot(q.x-pp.x,q.z-pp.z),q]).sort((a,c)=>a[0]-c[0]).slice(0,3);if(!near3.length||near3[0][0]<18)return;for(const [d,q] of near3){if(d>=b)continue;const r=route(pp,q,w),e=r?pathLen(r):1e9;if(e<b){b=e;gps=r}}}

/* ================= Markers ================= */
const markerPool=[];
const ringGeo=new THREE.CylinderGeometry(2.4,2.4,1.6,28,1,true),beamGeo=new THREE.CylinderGeometry(.5,.5,110,8,1,true);
function numTex(label,color){return canvasTex(128,128,g=>{g.fillStyle=color;g.beginPath();g.arc(64,64,56,0,7);g.fill();g.lineWidth=8;g.strokeStyle='#1E2A3B';g.stroke();g.fillStyle='#1E2A3B';g.font='800 64px "Baloo 2", Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(label,64,70)})}
const texCache={};
function getMarker(i){if(markerPool[i])return markerPool[i];const g=new THREE.Group();const mr=new THREE.MeshBasicMaterial({color:0xffd45c,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}),mb=new THREE.MeshBasicMaterial({color:0xffd45c,transparent:true,opacity:.2,depthWrite:false,fog:false});
 const ring=new THREE.Mesh(ringGeo,mr);ring.position.y=.8;const beam=new THREE.Mesh(beamGeo,mb);beam.position.y=55;const sp=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false}));sp.scale.set(2.2,2.2,1);sp.position.y=4.5;g.add(ring,beam,sp);scene.add(g);return markerPool[i]={g,mr,mb,sp,key:''}}
function setMarkers(list){list.forEach((m,i)=>{const o=getMarker(i);o.g.visible=true;o.g.position.set(m.x,m.y??H(m.x,m.z),m.z);o.mr.color.set(m.c);o.mb.color.set(m.c);const r=m.r||2.4;o.g.children[0].scale.set(r/2.4,1,r/2.4);o.g.children[1].visible=!m.quiet;
  const key=(m.label||'')+m.c;if(o.key!==key){o.key=key;if(m.label){texCache[key]=texCache[key]||numTex(m.label,m.c);o.sp.material.map=texCache[key];o.sp.material.needsUpdate=true;o.sp.visible=true}else o.sp.visible=false}
  const d=Math.hypot(m.x-camera.position.x,m.z-camera.position.z);o.sp.scale.setScalar(d<16?clamp(d*.14,.5,2.2):clamp(d*.035,2.2,9));o.sp.position.y=4.5+Math.sin(time*2.5)*.3;if(d>400)o.sp.visible=false;else o.sp.visible=!!m.label});
 for(let i=list.length;i<markerPool.length;i++)markerPool[i].g.visible=false}

/* ================= Missions ================= */
let active=null,raceFreeze=false,clockH=city.clock??9;
const inV=type=>P.mode==='veh'&&P.veh.type===type;
const near=(x,z,r)=>{const p=playerPos();return Math.hypot(p.x-x,p.z-z)<r};
function parkAt(x,z,type){const two=VT[type].two,s=spot(x,z,two?{off:1,clear:.8}:{park:true,clear:1.15});return {x:s.x,z:s.z,h:two?s.h+.5:s.h}}
/* carAt: [x, z] = at the kerb there; [x, z, heading] = right there, in a yard or a field */
const carSpot=o=>{const [x,z,h]=o.carAt||o.at;if(h===undefined)return parkAt(x,z,o.vehicle);const s=findFree(x,z,VT[o.vehicle].len*.45,.4);reserve(s.x,s.z,2);return {...s,h}};
const offRoad=(x,z,r=.9,gap=.6)=>{const s=findFree(x,z,r,gap),q=roadNear(s.x,s.z).s;return {...s,h:0,face:q?Math.atan2(q.x-s.x,q.z-s.z):0}};
function ensureVehicle(type,q){let v=vehicles.find(o=>o.type===type&&!o.name&&!o.driver&&!o.ai&&Math.hypot(o.x-q.x,o.z-q.z)<35);if(!v){for(const o of [...vehicles])if(!o.driver&&!o.ai&&Math.hypot(o.x-q.x,o.z-q.z)<3.5)removeVehicle(o);v=spawnVehicle(type,q.x,q.z,q.h,q.color)}v.keep=true;return v}
const PACE={horse:8,tractor:6.6,lorry:8.2,pickup:8.6,cyber:9,vespa:9.5,ape:6.8,cinque:8.5,foot:4.2,bike:6.2,car:9,fusca:8.5,kombi:8,moto:10.5};
/* seconds a careful player needs for a tour */
const legLen=(a,b,w)=>pathLen(route(a,b,w))||Math.hypot(a.x-b.x,a.z-b.z)*1.4;
function tourTime(o,from,stops,end){const w=lightT(o.vehicle),r=[...stops];let l=0,p=from;while(r.length){let i=0,d=legLen(p,r[0],w);if(!o.order)for(let k=1;k<r.length;k++){if(Math.hypot(r[k].x-p.x,r[k].z-p.z)>=d)continue;const e=legLen(p,r[k],w);if(e<d){d=e;i=k}}l+=d;p=r.splice(i,1)[0]}if(end)l+=legLen(p,end,w);o.tour=l;return Math.ceil((l/PACE[o.vehicle||'bike']*(o.slack||1.35)+25+stops.length*7)/10)*10}
const missionCar=(o,d)=>{if(o.vehicle&&!inV(o.vehicle)){d.v=ensureVehicle(o.vehicle,o.car)}};
const notIn=o=>o.vehicle&&!inV(o.vehicle);
const carT=(o,d)=>{if(!d.v||!vehicles.includes(d.v)||d.v.driver&&d.v.driver!=='player')d.v=ensureVehicle(o.vehicle,o.car);return [{x:d.v.x,z:d.v.z,y:d.v.y,c:BLUE,r:1.8}]};
const getInText=o=>tt(T.getIn[o.vehicle]);
const standPerson=(look,x,z,h)=>{const p=makePerson(look);p.g.position.set(x,H(x,z)+.2,z);p.g.rotation.y=h;scene.add(p.g);return p};
/* Drive or ride to one or more stops. o: vehicle, stops:[{at,who,say,person,ms,prop}], end, order, heat, fragile, time|slack, go, back.
   steps:[{go,seek}] makes chapters: every stop has step:n (list them in order) and a chapter opens when the one before is done; icon shows what is still missing;
   same:i is the place of stop i again; seek:{near,help,say,words} hides the place until the player is close or `help` seconds have gone by. */
const stepOf=(o,m,d)=>o.steps&&d.left.length?m.S[d.left[0]].step:-1,openStops=(o,m,d)=>o.steps?d.left.filter(i=>m.S[i].step===stepOf(o,m,d)):o.order?[d.left[0]]:[...d.left];
function trip(o){return {...o,
 prep(){this.car=o.car=o.vehicle&&carSpot(o);const f=q=>{const s=q.loose?offRoad(...q.at):spot(...q.at,{off:1,clear:.55,max:160});if(q.face!==undefined)s.face=q.face;reserve(s.x,s.z,1.4);if(q.prop){const g=grp(s.x+Math.cos(s.face)*1.5,s.z-Math.sin(s.face)*1.5,s.face);q.prop(G,g);bake(g)}return {...q,x:s.x,z:s.z,face:s.face}};this.S=[];for(const q of o.stops)this.S.push(q.same===undefined?f(q):{...this.S[q.same],person:null,prop:null,...q});if(o.end)this.E=f(o.end)},
 start(d){d.left=this.S.map((_,i)=>i);if(!o.time){d.time=tourTime(o,this.g,this.S,this.E)}else d.time=o.time;d.T0=d.time;d.cargo=100;d.cd=0;missionCar(o,d);
  d.p=this.S.map(s=>s.person?standPerson(s.person,s.x,s.z,s.face):null);if(o.onStart)o.onStart(d,this)},
 update(d,dt){d.time-=dt;d.cd-=dt;if(o.onUpdate){const r=o.onUpdate(d,dt,this);if(r)return r}if(d.time<=0)return {ok:false};const R0=o.radius||6.5;
  if(o.fragile&&d.cd<=0&&inV(o.vehicle)&&P.veh.impact>3){d.cargo-=(P.veh.impact-2)*(o.fragile.k||4);d.cd=2;say(o.fragile.icon,tt(o.fragile.hit),1600);if(d.cargo<=0)return {ok:false,why:o.fragile.why}}
  if(o.steps&&d.left.length){const k=stepOf(o,this,d),w=o.steps[k].seek;if(k!==d.step){d.step=k;d.sk=0;d.seen=!w}if(!d.seen){d.sk+=dt;const q=this.S[d.left[0]];if(near(q.x,q.z,w.near)||d.sk>w.help){d.seen=true;gpsT=0;say('👀',tt(w.say),3500)}}}
  if(notIn(o))return;const slow=P.mode==='foot'||Math.abs(P.veh.speed)<6;
  if(d.left.length){for(const i of openStops(o,this,d)){const s=this.S[i];if(slow&&near(s.x,s.z,R0)){d.left.splice(d.left.indexOf(i),1);sfx('ding');if(s.say)say(s.who||'🙂',tt(s.say),s.ms||2800);if(d.p[i]){if(s.stay){d.p[i].armR.rotation.x=-2.6}else{scene.remove(d.p[i].g);d.p[i]=null}}break}}if(!d.left.length&&!this.E)return this.win(d)}
  else if(slow&&near(this.E.x,this.E.z,R0))return this.win(d)},
 win(d){if(o.fragile)d.pay=Math.round(o.pay*(.4+.6*d.cargo/100)/5)*5;return {ok:true}},
 objective(d){if(notIn(o))return getInText(o)+(o.heat?' · '+this.heat(d):'');if(o.steps&&d.left.length){const l=openStops(o,this,d),k=stepOf(o,this,d),st=o.steps[k],all=this.S.filter(q=>q.step===k).length;let s=tt(st.go);if(all>1)s+=` · ${all-l.length}/${all} · `+l.map(i=>this.S[i].icon||'').join(' ');if(st.seek&&!d.seen){const q=this.S[l[0]],p=playerPos(),e=Math.hypot(q.x-p.x,q.z-p.z);s+=' · '+tt(st.seek.words[e<300?2:e<800?1:0])}return s}
  const n=this.S.length-d.left.length;let s=d.left.length?tt(o.go)+(this.S.length>1?` · ${n}/${this.S.length}`:''):tt(o.end?o.end.go:o.go);if(o.heat)s+=' · '+this.heat(d);if(o.fragile)s+=` · ${o.fragile.icon} ${Math.max(0,Math.round(d.cargo))}%`;return s},
 heat:d=>`${tt(o.heat.label)} ${Math.round(lerp(o.heat.min,o.heat.from,d.time/d.T0))} °C`,
 timer:o.heat?null:d=>d.time,
 targets(d){if(notIn(o))return carT(o,d);if(!d.left.length)return this.E?[{x:this.E.x,z:this.E.z,c:YEL,r:4}]:[];if(o.steps&&o.steps[stepOf(o,this,d)].seek&&!d.seen)return [];return openStops(o,this,d).map(i=>({x:this.S[i].x,z:this.S[i].z,c:o.end?GRN:YEL,r:3.5}))},
 cleanup(d,ok){(d.p||[]).forEach(p=>p&&(ok?setTimeout(()=>scene.remove(p.g),9000):scene.remove(p.g)));if(o.onEnd)o.onEnd(d,ok)}}}
/* Pick things up, then bring them somewhere. o: items:[{at,name,make}], vehicle, foot, end, go */
function collect(o){return {...o,
 prep(){this.car=o.car=o.vehicle&&carSpot(o);this.I=o.items.map(q=>{const s=q.loose?findFree(...q.at,.9,.8):spot(...q.at,{off:1.1,clear:.6,max:160});reserve(s.x,s.z,1.3);return {...q,x:s.x,z:s.z}});if(o.end){const s=o.end.loose?offRoad(...o.end.at,1.6):spot(...o.end.at,{off:1,clear:.55});this.E={...o.end,x:s.x,z:s.z}}else this.E=this.g},
 start(d){missionCar(o,d);d.time=o.time||tourTime(o,this.g,this.I,this.E);d.got=0;d.cd=0;d.items=this.I.map(q=>{const g=grp(q.x,q.z,0,H(q.x,q.z)+.15);q.make(G,g);return {...q,g}});if(o.onStart)o.onStart(d,this)},
 update(d,dt){d.time-=dt;d.cd-=dt;if(d.time<=0)return {ok:false};for(const it of d.items){if(it.got)continue;if(!o.flat)it.g.rotation.y+=dt*1.5;if(notIn(o))continue;if(near(it.x,it.z,P.mode==='veh'?4.6:2.2)){if(o.foot&&P.mode==='veh'&&!light(P.veh)){if(d.cd<=0){say(null,t('getOut'),1500);d.cd=3}continue}if(P.mode==='veh'&&Math.abs(P.veh.speed)>12)continue;it.got=true;scene.remove(it.g);d.got++;sfx('ding');if(o.onPick)o.onPick(d,it);if(it.name)say(it.icon||'✔',tt(it.name),1700)}}
  if(d.got>=d.items.length&&!notIn(o)&&near(this.E.x,this.E.z,6))return {ok:true}},
 objective(d){return notIn(o)?getInText(o):d.got<d.items.length?`${tt(o.go)} · ${d.got}/${d.items.length}`:tt(o.back)},timer:d=>d.time,
 targets(d){return notIn(o)?carT(o,d):d.got<d.items.length?d.items.filter(i=>!i.got).map(i=>({x:i.x,z:i.z,c:GRN,r:1.3})):[{x:this.E.x,z:this.E.z,c:YEL,r:3.5}]},
 cleanup(d,ok){d.items.forEach(i=>scene.remove(i.g));if(o.onEnd)o.onEnd(d,ok)}}}
/* Race a loop of streets. o: vehicle, path:[[x,z]...], laps, rivals:[{speed,look,color}] */
function race(o){return {...o,noGps:true,noExit:true,
 prep(){if(o.oval){const {x,z,rx,rz}=o.oval,n=Math.round(Math.PI*(rx+rz)/4),L=[];for(let i=0;i<n;i++){const a=-Math.PI/2+i/n*Math.PI*2;L.push({x:x+rx*Math.cos(a),z:z+rz*Math.sin(a),h:Math.atan2(-rx*Math.sin(a),rz*Math.cos(a))})}let len=0;L.forEach((s,i)=>{s.y=H(s.x,s.z);const q=L[(i+1)%n];len+=Math.hypot(q.x-s.x,q.z-s.z)});this.L=L;this.n=n;this.step=len/n;return}let L=[];const p=o.path.map(q=>({x:q[0],z:q[1]}));for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],r=route(a,b,lightT(o.vehicle),!lightT(o.vehicle))||[];L=L.concat(L.length?r.slice(1):r)}
  // drop out-and-back spurs, then resample evenly
  for(let i=1;i<L.length-1;){if(Math.hypot(L[i+1].x-L[i-1].x,L[i+1].z-L[i-1].z)<1.5&&L.length>8){L.splice(i,2);i=Math.max(1,i-1)}else i++}
  const pts=[],ys=[];for(const s of [...L,L[0]]){if(pts.length&&Math.hypot(s.x-pts[pts.length-2],s.z-pts[pts.length-1])<.8)continue;pts.push(s.x,s.z);ys.push(s.y)}
  const q=resample(pts,4,ys);let S0=q.samp.slice(0,-1);const n=S0.length;for(let k=0;k<2;k++)S0=S0.map((s,i)=>{const a=S0[(i+n-1)%n],b=S0[(i+1)%n];return {x:(a.x+b.x)/4+s.x/2,z:(a.z+b.z)/4+s.z/2,y:s.y}});this.L=S0;this.step=q.len/n;this.n=n;S0.forEach((s,i)=>{const a=S0[(i+n-1)%n],b=S0[(i+1)%n];s.h=Math.atan2(b.x-a.x,b.z-a.z)})},
 pt(k,off){const n=this.n,f=((k%n)+n)%n,i=Math.floor(f),u=f-i,a=this.L[i],b=this.L[(i+1)%n],h=a.h+wrapA(b.h-a.h)*u;return {x:lerp(a.x,b.x,u)-Math.cos(h)*off,z:lerp(a.z,b.z,u)+Math.sin(h)*off,y:lerp(a.y,b.y,u),h}},
 start(d){if(P.mode==='veh')exitVehicle(true);closed=true;traffic.forEach(hideT);const s=this.pt(1,-1.6);for(const v of [...vehicles])if(!v.ai&&Math.hypot(v.x-s.x,v.z-s.z)<14)removeVehicle(v);const v=spawnVehicle(o.vehicle,s.x,s.z,s.h,o.color||'#ffcf33',s.y);v.ai='race';enterVehicle(v);v.ai='race';d.v=v;cam.yaw=s.h;cam.init=false;d.k=1;d.lap=0;d.count=3.99;d.beep=4;raceFreeze=true;
  d.r=o.rivals.map((q,i)=>{const m=makeVehicleMesh(o.vehicle,q.color),p=makePerson({...q.look,helmet:q.color});p.hel.visible=!!VT[o.vehicle].two;sit(p,o.vehicle);animPerson(p,0,0,POSE[o.vehicle]);m.g.add(p.g);scene.add(m.g);return {m,p,k:1+(i-1)*1.1,off:q.off??.2+i*1.5,sp:q.speed,x:0,z:0,y:0,h:0,q:new THREE.Quaternion(),isR:true}});d.r.forEach(r=>this.put(r,0))},
 put(r,dt){const p=this.pt(r.k,r.off);r.x=p.x;r.z=p.z;r.y=ground(p.x,p.z,p.y+.5);r.h=p.h;r.m.g.position.set(r.x,r.y+.1,r.z);orient(r.m.g,r,dt,0)},
 update(d,dt){if(d.count>0){d.count-=dt;const c=Math.ceil(d.count);if(c<d.beep){d.beep=c;if(c>0){sfx('beep');banner(String(c),'',YEL,800)}else{sfx('go');banner(t('go'),'',GRN,900);raceFreeze=false}}return}
  const pp=playerPos(),n=this.n;let bk=d.k,bd=1e9;for(let j=-4;j<=14;j++){const q=this.L[(((Math.floor(d.k)+j)%n)+n)%n],e=Math.hypot(q.x-pp.x,q.z-pp.z)+Math.abs(q.y-pp.y)*2;if(e<bd){bd=e;bk=Math.floor(d.k)+j}}if(bd<(o.wide||12))d.k=bk;d.off=bd>16;const tot=n*o.laps;let pos=1;
  for(const r of d.r){const gap=(r.k-d.k)*this.step,v=r.sp*(gap>45?.86:gap<-45?1.06:1);r.k+=v/this.step*dt;if(r.k>d.k)pos++;this.put(r,dt);if(r.m.horse)r.m.g.position.y+=LK.gait(r.m.horse,dt,v,time);for(const w of r.m.wheels)w.m.rotation.x+=v/w.r*dt;if(r.m.g.userData.crank){r.m.g.userData.crank.rotation.x+=v*dt;LK.knees(r.p,POSE.bike,0,r.m.g.userData.crank.rotation.x)}
   const dx=pp.x-r.x,dz=pp.z-r.z,e=Math.hypot(dx,dz);if(e<1&&e>.01){pp.x+=dx/e*(1-e);pp.z+=dz/e*(1-e)}if(r.k>=tot)d.lost=(d.lost||0)+1}
  d.pos=pos;if(d.k>=tot-1)return {ok:pos===1};if(d.r.some(r=>r.k>=tot+25/this.step))return {ok:false}},
 objective(d){return t('lap',Math.min(o.laps,Math.floor(Math.max(0,d.k)/this.n)+1),o.laps,d.pos||1)},
 targets(d){const g=Math.max(6,Math.round(90/this.step)),k=Math.min((Math.floor((d.k+2)/g)+1)*g,this.n*o.laps),p=this.pt(k,0);return [{x:p.x,z:p.z,y:p.y,c:YEL,r:5}]},
 line(){return this.L},
 cleanup(d){raceFreeze=false;closed=false;d.r.forEach(r=>scene.remove(r.m.g));d.v.ai=null}}}

/* a stall on wheels with a parasol */
function stallMesh(g,text,col='#c0392b'){bx(g,2.2,.9,1,col,0,.95,0);bx(g,2.3,.08,1.1,'#e9e9e6',0,1.43,0);bx(g,2.2,.42,.05,'#bcd4de',0,1.68,.5);for(const s of [-1,1]){bx(g,.05,.75,.05,'#8d9296',s*1.08,1.8,.48);bx(g,.05,.75,.05,'#8d9296',s*1.08,1.8,-.48);mesh(g,WHEEL,'#1f1f22',s*1,.3,0,.12,.3,.3)}bx(g,2.4,.06,1.3,'#f3f1ea',0,2.2,0);bx(g,.4,.18,.3,'#c9ccce',-.6,1.55,-.1);bx(g,.09,.2,.09,'#d1332a',.2,1.56,.2);bx(g,.09,.2,.09,'#f2c230',.4,1.56,.2);mesh(g,CYL,'#9aa0a4',.95,1.9,-.65,.03,2.2,.03);const c=new THREE.ConeGeometry(1.7,.6,8);mesh(g,c,'#f2c230',.4,3.1,-.4);sign(g,text,2.1,.5,'#fff3d0','#a3241c',0,.98,.51)}
Object.assign(G,{traffic,resolve,wrapA,stepVehicle,removeVehicle,exitVehicle,enterVehicle,inV,near,standPerson,nameTag,fence,subBusy,COL:{BLUE,YEL,GRN,ORG},active:()=>active,missions:()=>MISSIONS,clock:h=>h===undefined?clockH:clockH=h,freeze:v=>{frostHold=v},trip,collect,race,makePerson,animPerson,makeVehicleMesh,spawnVehicle,ensureVehicle,vehicles,playerPos,P,TRAINS,say,sfx,banner,addMoney,addStar,setClosed:v=>{closed=v},route,pathLen,stallMesh,ringSample,save,t});
const MISSIONS=city.missions(G);
const PEOPLE=[];
MISSIONS.forEach((m,i)=>{m.num=m.num||String(i+1);const s=m.loose?offRoad(...m.at,1.2):spot(...m.at,{off:1,clear:.7});if(m.face!==undefined)s.face=m.face;reserve(s.x,s.z,2.6);const px=s.x-Math.sin(s.face)*.2,pz=s.z-Math.cos(s.face)*.2;m.p=standPerson(m.look||{},px,pz,s.face);circCol(px,pz,.35);m.g={x:px+Math.sin(s.face)*1.5,z:pz+Math.cos(s.face)*1.5};m.w=R()*6;if(m.prop){const g=grp(px+Math.cos(s.face)*2.1,pz-Math.sin(s.face)*2.1,s.face);m.prop(G,g);bake(g)}});
MISSIONS.forEach(m=>m.prep&&m.prep());
function startMission(m){waypoint=null;active={m,d:{}};m.start(active.d);gpsT=0;sfx('ding');banner(tt(m.title),'',YEL,2200)}
function endMission(ok,why){const m=active.m,d=active.d;active=null;gps=null;gpsT=0;if(m.cleanup)m.cleanup(d,ok);for(const v of vehicles)v.keep=false;
 if(ok){const pay=d.pay||m.pay;addMoney(pay);if(!save.done.includes(m.id))save.done.push(m.id);persist();sfx('pass');confetti();banner(t('passed'),'+'+fmt(pay),YEL,3500);
  setTimeout(()=>{if(state!=='play'||active)return;$('rTitle').textContent=tt(m.title);$('rText').textContent=t('reward',fmt(pay));$('rFact').innerHTML='<b>'+esc(t('know'))+'</b> '+esc(tt(m.fact));setState('result');if(save.done.length===MISSIONS.length&&!save.allSaid){save.allSaid=true;persist();setTimeout(()=>say('⭐',t('allDone'),6000),400)}},1600)}
 else{sfx('fail');banner(t('failed'),tt(why||m.failWhy||T.timeUp),'#FF8A7A',4000)}}

/* ================= Shops, hidden things, pet, street vendor ================= */
/* shop.make(G) builds the city's own shops and returns [{x,z}], the places where to stand; shop.places puts stalls by the street */
const SHOPS=city.shop&&city.shop.make?city.shop.make(G):(city.shop?city.shop.places:[]).map((q,i)=>{const s=spot(...q,{off:1.05,clear:.75,max:90});reserve(s.x,s.z,2.6);const g=grp(s.x,s.z,s.face,H(s.x,s.z)+.2),p=makePerson({...PL[(i*3)%PL.length],apron:'#f4f4f0',cap:'#f4f4f0'});stallMesh(g,tt(city.shop.sign),['#c0392b','#1d6b3a','#1f4e8c'][i%3]);p.g.position.set(-.3,0,-1);g.add(p.g);bake(g);obbCol(s.x,s.z,s.face,2.3,1.1,-1e9,H(s.x,s.z)+3);return {x:s.x,z:s.z,g}});
function atShop(){if(P.mode!=='foot')return null;return SHOPS.find(s=>Math.hypot(s.x-P.x,s.z-P.z)<2.6)}
function buySnack(){const c=city.shop;if(P.snack>40)return say('👩‍🍳',tt(c.full),2200);if(save.money<c.price){if(!c.free)return say('👩‍🍳',t('noMoney'),2200);P.snack=75;sfx('ding');return say('👩‍🍳',tt(c.free),3400)}addMoney(-c.price);P.snack=75;sfx('ding');say('👩‍🍳',tt(c.lines[Math.floor(Math.random()*c.lines.length)]),3400)}
const HID=[];{const h=city.hidden;if(h)h.spots.forEach((q,i)=>{const s=findFree(q[0],q[1],.8,.5);reserve(s.x,s.z,1);if(save.found.includes(i))return;const g=grp(s.x,s.z,0,H(s.x,s.z)+.2),c=new THREE.Group();g.add(c);h.make(G,c);HID.push({i,g,c,x:s.x,z:s.z})})}
const pet=city.pet?(()=>{const m=LK.animal('dog',{belly:'#ecd9b8',...city.pet}),g=m.g;scene.add(g);const hn=city.pet.haunts,q=hn?hn[Math.floor(Math.random()*hn.length)]:[START.x+3,START.z+3],s=findFree(q[0],q[1],.5);if(city.pet.tag)nameTag(g,city.pet.name,1.35);return {g,m,x:s.x,z:s.z,y:H(s.x,s.z),h:0,v:0,on:false}})():null;
/* animals wander around their home, graze, and step out of the way; ai(q,dt,d) may return {x,z,v} to steer one */
function updateAnimals(dt){const pp=playerPos();for(const q of ANIM){const dx=q.x-pp.x,dz=q.z-pp.z,d=Math.hypot(dx,dz);q.g.visible=d<q.far;if(d>q.far&&!q.ai)continue;let vx=0,vz=0,v=0;const c=q.ai&&q.ai(q,dt,d),shy=q.big?0:3;
  if(c){vx=c.x;vz=c.z;v=c.v}else if(d<shy&&d>.01){vx=dx/d;vz=dz/d;v=2.2;q.wait=0}else if(q.home.r){q.wait-=dt;if(q.wait<=0){q.wait=4+Math.random()*7;const a=Math.random()*6.28,r=Math.random()*q.home.r;q.tx=q.home.x+Math.cos(a)*r;q.tz=q.home.z+Math.sin(a)*r}const ex=q.tx-q.x,ez=q.tz-q.z,l=Math.hypot(ex,ez);if(l>1&&q.wait<3.5){vx=ex/l;vz=ez/l;v=q.big?.8:.6}}
  q.v+=clamp(v-q.v,-9*dt,5*dt);const R0=q.big?.8:.25;if(q.v>.05){if(v)q.h+=wrapA(Math.atan2(vx,vz)-q.h)*Math.min(1,dt*4);q.x+=(v?vx:Math.sin(q.h))*q.v*dt;q.z+=(v?vz:Math.cos(q.h))*q.v*dt;const r=resolve(q.x,q.z,R0);q.x=r.x;q.z=r.z}
  if(q.big){for(const o of ANIM)if(o!==q&&o.big){const ox=q.x-o.x,oz=q.z-o.z,e=Math.hypot(ox,oz);if(e<1.8&&e>.01){q.x+=ox/e*(1.8-e)*.5;q.z+=oz/e*(1.8-e)*.5}}const m=P.mode==='veh'?P.veh.p.wid/2+1:1;if(d<m&&d>.01){if(P.mode==='foot'){P.x-=dx/d*(m-d);P.z-=dz/d*(m-d)}else{q.x+=dx/d*(m-d);q.z+=dz/d*(m-d)}}}
  const gz=q.kind!=='beaver'&&q.v<.05&&d>5&&Math.sin(time*.21+q.home.x)>-.35?(q.kind==='goose'?1.5:1):0;q.a.graze=(q.a.graze||0)+(gz-(q.a.graze||0))*Math.min(1,dt*1.6);
  LK.gait(q.a,dt,q.v,time);q.g.position.set(q.x,H(q.x,q.z)+(roadNear(q.x,q.z).d<4?.1:0),q.z);q.g.rotation.y=q.h;q.call-=dt;if(q.call<0){q.call=12+Math.random()*30;if(d<24)sfx({cow:'moo',horse:'neigh',goose:'honk'}[q.kind]||'')}}}
function nameTag(p,text,y){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(256,64,(g,W,Hh)=>{g.font='800 38px Nunito, Arial';g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.strokeStyle='rgba(30,42,59,.9)';g.strokeText(text,W/2,Hh/2);g.fillStyle='#fff';g.fillText(text,W/2,Hh/2)}),depthWrite:false}));s.scale.set(2.4,.6,1);s.position.y=y;p.add(s);return s}
function updatePet(dt){if(!pet)return;const pq=playerPos(),pp={x:pq.x-Math.cos(cam.yaw)*1.5,z:pq.z+Math.sin(cam.yaw)*1.5,y:pq.y},hide=P.mode==='veh'&&!light(P.veh);if(hide&&pet.on){pet.g.visible=false;pet.away=true;return}
 if(pet.away){pet.away=false;const s=findFree(pp.x-Math.sin(cam.yaw)*3,pp.z-Math.cos(cam.yaw)*3,.4);pet.x=s.x;pet.z=s.z;pet.y=pp.y}pet.g.visible=true;const dx=pp.x-pet.x,dz=pp.z-pet.z,d=Math.hypot(dx,dz);
 if(!pet.on){if(d<5){pet.on=true;sfx('bark');say('🐕',tt(city.pet.hello),4200)}}else if(d>38){pet.away=true}
 const tv=pet.on&&d>.8?Math.min(11,.8+(d-.6)*2.4):0;pet.v+=clamp(tv-pet.v,-20*dt,12*dt);if(pet.v>.2){pet.h+=wrapA(Math.atan2(dx,dz)-pet.h)*Math.min(1,dt*8);const r=resolve(pet.x+Math.sin(pet.h)*pet.v*dt,pet.z+Math.cos(pet.h)*pet.v*dt,.25,pet.y);pet.x=r.x;pet.z=r.z}pet.y=ground(pet.x,pet.z,pet.y);const hop=LK.gait(pet.m,dt,pet.v>.2?pet.v:0,time);pet.m.tail.rotation.z=Math.sin(time*11)*.6;pet.g.position.set(pet.x,pet.y+hop+lift(pet.x,pet.z,pet.y),pet.z);pet.g.rotation.y=pet.h}
for(let i=0;i<(city.trafficN?(LOW?city.trafficN[1]:city.trafficN[0]):LOW?16:32);i++)addTraffic(MIX[0]&&pick(MIX,R()));
const vendor=city.vendor?(()=>{const o=addTraffic(city.vendor.type||'kombi',city.vendor.color,city.vendor.rider);o.cd=6;o.k=.6;if(city.vendor.rider)return o;const g=new THREE.Group();bx(g,.5,.4,.6,'#d8d8d4',-.4,2.15,.7);bx(g,.5,.4,.6,'#d8d8d4',.4,2.15,.7);sign(g,tt(city.vendor.sign),2.6,.5,'#f2c230','#5a2010',.93,1.05,-.4,Math.PI/2);sign(g,tt(city.vendor.sign),2.6,.5,'#f2c230','#5a2010',-.93,1.05,-.4,-Math.PI/2);o.m.g.add(g);o.cd=6;o.k=.6;return o})():null;
function updateVendor(dt){if(!vendor)return;vendor.cd-=dt;const pp=playerPos();if(vendor.cd<=0&&vendor.m.g.visible&&!subBusy()&&Math.hypot(vendor.x-pp.x,vendor.z-pp.z)<(city.vendor.range||42)){vendor.cd=45;sfx(city.vendor.sound||'jingle');say(city.vendor.icon||'📢',tt(city.vendor.lines[Math.floor(Math.random()*city.vendor.lines.length)]),4200)}}
/* parked vehicles: a few at fixed places, others appear in the streets around Bob */
for(const [type,x,z,c] of city.parked||[]){const q=parkAt(x,z,type);if(!vehicles.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<4)){const v=spawnVehicle(type,q.x,q.z,q.h,c);v.home=true}}
let parkT=0;const PCOL=['#c8302c','#2f5f9e','#e9e9e4','#2a2c30','#f2c230','#2f8a4c'];
function updateParked(dt){parkT-=dt;if(parkT>0)return;parkT=.6;const pp=playerPos();let n=0;const by={};for(const v of [...vehicles]){const d=Math.hypot(v.x-pp.x,v.z-pp.z);if(d<150){n++;by[v.type]=(by[v.type]||0)+1}if(d>380&&!v.driver&&!v.ai&&!v.home&&!v.keep)removeVehicle(v)}if(n>=10)return;
 const mixP=city.parkMix||['car','moto','bike','fusca','car','kombi'],type=!by.bike?'bike':!by.moto?'moto':!by.car?'car':mixP[Math.floor(Math.random()*mixP.length)],s=ringSample(40,125,s=>!s.up&&['rs','te','se'].includes(s.r.k)&&!s.r.l&&s.i>3&&s.i<s.r.samp.length-4);if(!s)return;const two=VT[type].two,sd=!s.r.o&&Math.random()<.5?-1:1,u=s.r.w/2+1.2,x=s.x+s.tz*sd*u,z=s.z-s.tx*sd*u,h=Math.atan2(-s.tx*sd,-s.tz*sd);if(!free(x,z,two?.7:1.1)||reservedHit(x,z,2.4)||kerbGap(x,z,s.r)<1.2||vehicles.some(v=>Math.hypot(v.x-x,v.z-z)<6))return;if(!two&&(!free(x+Math.sin(h)*1.3,z+Math.cos(h)*1.3,1)||!free(x-Math.sin(h)*1.3,z-Math.cos(h)*1.3,1)))return;spawnVehicle(type,x,z,two?h+.5:h,PCOL[Math.floor(Math.random()*6)])}

/* ================= Speed cameras & police ================= */
const RADARS=(city.radars||[]).map(([x,z,lim])=>{const q=roadNear(x,z,null,true);if(!q.s||q.s.up)return null;const s=q.s,o=q.r.w/2+.9,X=s.x+s.tz*o,Z=s.z-s.tx*o,g=grp(X,Z,Math.atan2(s.tx,s.tz));mesh(g,CYL,'#666',0,1.6,0,.1,3.2,.1);bx(g,.6,.8,.5,'#f2c230',0,3.2,0);bx(g,.3,.3,.06,'#222',0,3.2,.27);
 const tx=canvasTex(64,64,c=>{c.fillStyle='#fff';c.beginPath();c.arc(32,32,30,0,7);c.fill();c.lineWidth=8;c.strokeStyle='#d21f26';c.stroke();c.fillStyle='#111';c.font='800 26px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(lim),32,34)}),m=new THREE.Mesh(new THREE.CircleGeometry(.5,20),new THREE.MeshLambertMaterial({map:tx,side:THREE.DoubleSide}));m.position.set(0,2.3,.12);g.add(m);circCol(X,Z,.25);return {x:s.x,z:s.z,y:s.y,lim}}).filter(Boolean);
let policeStuck=0,policeRev=0,policeLeaveT=0,policePath=null,policeT=0;
function updatePolice(dt){const pp=playerPos();
 if(stars>0&&!policeV){const s=ringSample(80,150,s=>drivable(s.r)&&!s.up&&s.r.len>20);if(!s)return;policeV=spawnVehicle('police',s.x,s.z,Math.atan2(s.tx,s.tz));policeV.ai='chase';bustT=loseT=0;policePath=null;say('🚓',t('police'),1200)}
 if(!policeV)return;const v=policeV,dx=pp.x-v.x,dz=pp.z-v.z,d=Math.hypot(dx,dz);let thr=0,str=0;
 if(v.ai==='chase'){policeT-=dt;if(policeT<=0){policeT=.7;policePath=d>16?route(v,pp,true):null}let ax=pp.x,az=pp.z;if(policePath){let bi=0,bd=1e9;policePath.forEach((s,i)=>{const e=Math.hypot(s.x-v.x,s.z-v.z);if(i<14&&e<bd){bd=e;bi=i}});const q=policePath[Math.min(policePath.length-1,bi+2+Math.round(Math.abs(v.speed)*.12))];if(q){ax=q.x;az=q.z}}
  const diff=wrapA(Math.atan2(ax-v.x,az-v.z)-v.h);str=clamp(-diff*2.2,-1,1);const lim=lerp(26,6,Math.min(1,Math.abs(diff)*1.3));thr=d>9?(Math.abs(v.speed)<lim?1:-.6):d>5?.2:-.3;
  if(Math.abs(v.speed)<1.2&&thr>0)policeStuck+=dt;else policeStuck=0;if(policeStuck>1.4){policeRev=1.2;policeStuck=0}if(policeRev>0){policeRev-=dt;thr=-1;str=-str}
  const ps=P.mode==='veh'?Math.abs(P.veh.speed):P.speed;if(d<8&&ps<2.6)bustT+=dt;else bustT=Math.max(0,bustT-dt);
  if(bustT>1.4){const fine=50*stars;addMoney(-fine);banner(t('fined'),t('finedSub',fmt(fine)),BLUE,3500);sfx('fail');stars=0}
  loseT=d>140?loseT+dt:Math.max(0,loseT-dt*.5);if(loseT>10){stars=0;say('🚓',t('lost'),2500)}if(stars===0){v.ai='leave';policeLeaveT=0}}
 else{policeLeaveT+=dt;const rn=roadNear(v.x,v.z,null,true,v.y);let want=Math.atan2(-dx,-dz);if(rn.s){const h=Math.atan2(rn.s.tx,rn.s.tz);want=Math.abs(wrapA(h-want))<Math.PI/2?h:h+Math.PI}str=clamp(-wrapA(want-v.h)*2,-1,1);thr=.5;if(d>120||policeLeaveT>12){removeVehicle(v);policeV=null;return}}
 stepVehicle(v,thr,str,false,dt);const sr=v.m.g.userData.sir;if(sr){const on=v.ai==='chase',b=Math.floor(performance.now()/250)%2;sr[0].visible=!on||b===0;sr[1].visible=!on||b===1}}

/* ================= Map ================= */
const MS=LOW?.55:.8,MAPC=document.createElement('canvas');MAPC.width=MAPC.height=Math.round(WS*MS);
const w2m=(x,z)=>[(x-W0)*MS,(z-W0)*MS];
{const g=MAPC.getContext('2d'),W=MAPC.width;g.fillStyle='#8d9a7a';g.fillRect(0,0,W,W);if(groundTex)g.drawImage(groundTex.image,0,0,W,W);g.fillStyle='rgba(120,140,110,.3)';g.fillRect(0,0,W,W);
 g.save();g.scale(MS,MS);g.translate(-W0,-W0);g.lineCap='round';g.lineJoin='round';const poly=(p,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);g.closePath();g.fill()};
 for(const p of D.parks||[])poly(p.p||p,'rgba(96,160,80,.55)');for(const p of D.water)poly(p,'#4f8fb8');for(const r of STREAMS){g.strokeStyle='#4f8fb8';g.lineWidth=2.6;g.beginPath();r.samp.forEach((s,i)=>i?g.lineTo(s.x,s.z):g.moveTo(s.x,s.z));g.stroke()}
 for(const b of BLD){if(b.skip)continue;if(b.poly){poly(b.poly,'#d9c3a4');continue}g.save();g.translate(b.x,b.z);g.rotate(-b.face);g.fillStyle=b.tower?'#e6b58c':'#cdb59a';g.fillRect(-b.w/2,-b.d/2,b.w,b.d);g.restore()}
 for(const r of RAILS){g.strokeStyle='#3a3d44';g.lineWidth=2.6;g.beginPath();r.samp.forEach((s,i)=>i?g.lineTo(s.x,s.z):g.moveTo(s.x,s.z));g.stroke()}
 const line=(l,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();l.forEach((s,i)=>i?g.lineTo(s.x,s.z):g.moveTo(s.x,s.z));g.stroke()},ord=['cy','pd','sv','rs','te','se','pr','tr','mw'],rs=[...ROADS].sort((a,b)=>ord.indexOf(a.k)-ord.indexOf(b.k));for(const r of rs)if(r.k!=='cy')line(r.samp,'rgba(30,34,42,.6)',r.w+3);for(const r of rs)line(r.samp,r.d?'#dcb98a':{mw:'#ff9b5a',tr:'#ffb14d',pr:'#ffc94d',se:'#ffe08a',te:'#fff',rs:'#fff',sv:'#dcd8cc',pd:'#e9c9b0',cy:'#c9604f'}[r.k],r.k==='cy'?2:r.w+.5);g.restore()}
const mini=$('mini'),mctx=mini.getContext('2d');
function mapTargets(){if(active)return active.m.targets(active.d);return MISSIONS.map(m=>({x:m.g.x,z:m.g.z,c:save.done.includes(m.id)?GRN:YEL,label:m.num,quiet:save.done.includes(m.id)}))}
const guideLine=()=>active&&active.m.line&&!(waypoint&&waypoint.nav)?[...active.m.line(),active.m.line()[0]]:gps;
const icons=()=>[...SHOPS.map(s=>[s.x,s.z,city.shop.icon]),...(pet&&!pet.on?[[pet.x,pet.z,'🐕']]:[])];
function strokeRoute(g,k,f){const l=guideLine();if(!l||l.length<2)return;for(const [c,w] of [['#1E2A3B',9],[active&&active.m.line&&!(waypoint&&waypoint.nav)?'#ffd45c':'#b06bff',5.5]]){g.strokeStyle=c;g.lineWidth=w*k;g.lineCap=g.lineJoin='round';g.beginPath();l.forEach((s,i)=>{const [a,b]=f(s.x,s.z);i?g.lineTo(a,b):g.moveTo(a,b)});g.stroke()}}
function drawMini(){const W=mini.width,C=W/2,zoom=W/(P.mode==='veh'?430:340),pp=playerPos(),phi=-Math.PI/2-Math.atan2(Math.cos(cam.yaw),Math.sin(cam.yaw));
 mctx.save();mctx.clearRect(0,0,W,W);mctx.beginPath();mctx.arc(C,C,C,0,7);mctx.clip();mctx.fillStyle='#6d7a62';mctx.fillRect(0,0,W,W);mctx.translate(C,C);mctx.rotate(phi);mctx.save();mctx.scale(zoom/MS,zoom/MS);const [px,py]=w2m(pp.x,pp.z);mctx.drawImage(MAPC,-px,-py);mctx.restore();strokeRoute(mctx,1.1,(x,z)=>[(x-pp.x)*zoom,(z-pp.z)*zoom]);mctx.restore();
 const cs=Math.cos(phi),sn=Math.sin(phi),toM=(x,z)=>{const dx=(x-pp.x)*zoom,dz=(z-pp.z)*zoom;return [dx*cs-dz*sn,dx*sn+dz*cs]};
 const dot=(x,z,col,label,small)=>{let [a,b]=toM(x,z);const l=Math.hypot(a,b),lim=C-14;let edge=false;if(l>lim){a*=lim/l;b*=lim/l;edge=true}mctx.fillStyle=col;mctx.strokeStyle='#1E2A3B';mctx.lineWidth=3;mctx.beginPath();mctx.arc(C+a,C+b,edge?8:small?6:11,0,7);mctx.fill();mctx.stroke();if(label&&!edge){mctx.fillStyle='#1E2A3B';mctx.font='800 15px Nunito, Arial';mctx.textAlign='center';mctx.textBaseline='middle';mctx.fillText(label,C+a,C+b+1)}};
 mctx.font='18px sans-serif';mctx.textAlign='center';mctx.textBaseline='middle';for(const [x,z,i] of icons()){const [a,b]=toM(x,z);if(Math.hypot(a,b)<C-12)mctx.fillText(i,C+a,C+b)}
 for(const v of vehicles)if(!v.driver&&!v.ai){const [a,b]=toM(v.x,v.z);if(Math.hypot(a,b)<C-8){mctx.fillStyle='#5ab0ff';mctx.beginPath();mctx.arc(C+a,C+b,3.5,0,7);mctx.fill()}}
 if(policeV)dot(policeV.x,policeV.z,(Math.floor(performance.now()/250)%2)?'#ff3a3a':'#3a6aff','',true);
 for(const m of mapTargets())dot(m.x,m.z,m.c,m.label,!m.label&&(m.r||2)<1.5);if(active&&active.d.r)for(const r of active.d.r)if(r.isR)dot(r.x,r.z,'#fff','',true);if(waypoint)dot(waypoint.x,waypoint.z,PUR,'',false);
 const hd=P.mode==='veh'?P.veh.h:P.yaw,ang=phi+Math.atan2(Math.cos(hd),Math.sin(hd));mctx.save();mctx.translate(C,C);mctx.rotate(ang);mctx.fillStyle='#fff';mctx.strokeStyle='#1E2A3B';mctx.lineWidth=3;mctx.beginPath();mctx.moveTo(14,0);mctx.lineTo(-9,-9);mctx.lineTo(-4,0);mctx.lineTo(-9,9);mctx.closePath();mctx.fill();mctx.stroke();mctx.restore();
 mctx.fillStyle='#fff';mctx.strokeStyle='#1E2A3B';mctx.lineWidth=4;mctx.font='800 20px "Baloo 2", Arial';const a=phi-Math.PI/2,nx=C+Math.cos(a)*(C-16),ny=C+Math.sin(a)*(C-16);mctx.strokeText('N',nx,ny);mctx.fillText('N',nx,ny)}
const mapc=$('mapc'),bctx=mapc.getContext('2d');
function drawBigMap(){const W=mapc.width,k=W/MAPC.width,g=bctx;g.drawImage(MAPC,0,0,W,W);strokeRoute(g,1,(x,z)=>w2m(x,z).map(v=>v*k));g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';g.font='24px sans-serif';for(const [x,z,i] of icons()){const [a,b]=w2m(x,z);g.fillText(i,a*k,b*k+8)}
 g.font='800 30px Nunito, Arial';for(const [x,z,n,dy=0] of city.places||[]){const [a,b]=w2m(x,z);g.lineWidth=7;g.strokeStyle='rgba(10,16,30,.85)';g.strokeText(tt(n),a*k,b*k-26+dy);g.fillStyle='#fff';g.fillText(tt(n),a*k,b*k-26+dy)}
 const dot=(x,z,col,label,r=15)=>{const [a,b]=w2m(x,z);g.fillStyle=col;g.strokeStyle='#1E2A3B';g.lineWidth=3;g.beginPath();g.arc(a*k,b*k,r,0,7);g.fill();g.stroke();if(label){g.fillStyle='#1E2A3B';g.font='800 22px Nunito, Arial';g.fillText(label,a*k,b*k+8)}};
 for(const m of mapTargets())dot(m.x,m.z,m.c,m.label,m.label?23:11);if(waypoint)dot(waypoint.x,waypoint.z,PUR,'',16);
 const pp=playerPos(),hd=P.mode==='veh'?P.veh.h:P.yaw,[a,b]=w2m(pp.x,pp.z);g.save();g.translate(a*k,b*k);g.rotate(Math.atan2(Math.cos(hd),Math.sin(hd)));g.fillStyle='#fff';g.strokeStyle='#1E2A3B';g.lineWidth=3;g.beginPath();g.scale(1.8,1.8);g.moveTo(13,0);g.lineTo(-8,-8);g.lineTo(-3,0);g.lineTo(-8,8);g.closePath();g.fill();g.stroke();g.restore();
 const on=!!(waypoint&&waypoint.nav);$('mapHintT').textContent=on?'🏁 '+nav.summary():t('mapHint');const c=$('mapClose');c.textContent=t(on?'go':'close');c.className=on?'go':'ghost'}
mapc.addEventListener('pointerdown',e=>{const r=mapc.getBoundingClientRect(),b=4,x=(e.clientX-r.left-b)/(r.width-2*b)*WS+W0,z=(e.clientY-r.top-b)/(r.height-2*b)*WS+W0;if(waypoint&&Math.hypot(waypoint.x-x,waypoint.z-z)<30){waypoint=null;gps=null;gpsT=0;updateGps(0)}else goTo(x,z);drawBigMap()});

/* ================= Input ================= */
const keys={};let jumpEdge=false;const isTouch=LOW;
addEventListener('keydown',e=>{if(state==='start')return;const c=e.code;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c)&&state==='play')e.preventDefault();
 if(e.repeat)return;keys[c]=true;initAudio();
 if(c==='Escape'||c==='KeyP'){if(state==='play')setState('pause');else if(state==='pause'||state==='map')setState('play');return}
 if(c==='KeyM'){if(state==='play')setState('map');else if(state==='map')setState('play');return}
 if(state!=='play')return;if(c==='KeyE'||c==='KeyF')interact();if(c==='Space')jumpEdge=true;if(c==='KeyR')cycleRadio();if(c==='KeyH')honk()});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='play'&&!TEST)setState('pause')});
function honk(){sfx(P.mode==='foot'?'whistle':P.veh.p.animal?'neigh':P.veh.type==='bike'?'bell':'horn')}
function cycleRadio(){if(P.mode!=='veh'||P.veh.p.two||P.veh.p.animal)return honk();radioIx=(radioIx+1)%STATIONS.length;radioStep=0}
let drag=null;
canvas.addEventListener('pointerdown',e=>{initAudio();if(state!=='play')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;cam.yaw-=dx*.006;cam.pitch=clamp(cam.pitch+dy*.004,.02,1.2);cam.lastDrag=performance.now()/1000});
const endDrag=e=>{if(drag&&drag.id===e.pointerId)drag=null};canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
canvas.addEventListener('wheel',e=>{cam.zoom=clamp((cam.zoom||1)+e.deltaY*.001,.6,1.8)},{passive:true});
const joy={x:0,y:0,id:null},tRun={on:false},tJump={on:false};
{const J=$('joy'),K=$('knob'),mv=e=>{const r=J.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=-y;K.style.transform=`translate(${x*40}px,${y*40}px)`};
 J.addEventListener('pointerdown',e=>{initAudio();joy.id=e.pointerId;J.setPointerCapture(e.pointerId);mv(e)});J.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)mv(e)});
 const up=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;K.style.transform=''};J.addEventListener('pointerup',up);J.addEventListener('pointercancel',up);
 $('tE').addEventListener('pointerdown',e=>{e.preventDefault();initAudio();interact()});$('tRadio').addEventListener('pointerdown',e=>{e.preventDefault();cycleRadio()});
 const hold=(id,o)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();o.on=true;b.classList.add('on');if(o===tJump)jumpEdge=true});const u=()=>{o.on=false;b.classList.remove('on')};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('pointerleave',u)};hold('tRun',tRun);hold('tJump',tJump)}
function axes(){let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),iy=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);if(joy.id!==null){ix=P.mode==='veh'?Math.sign(joy.x)*Math.abs(joy.x)**1.6:joy.x;iy=joy.y}return {ix,iy,run:keys.ShiftLeft||keys.ShiftRight||tRun.on,hb:keys.Space||tJump.on}}

/* ================= Player update ================= */
/* pavements and streets are drawn slightly above the terrain */
function lift(x,z,y){const q=roadNear(x,z,null,false,y);if(!q.r)return 0;const e=q.d-q.r.w/2;return e<0?.1:e<1.95&&!['mw','cy','pd','sv'].includes(q.r.k)&&!q.r.l&&!q.r.d&&!(STY.verge&&q.r.k==='tr')?.2:0}
/* Driving assistance (pause menu, on by default): calmer steering at speed; when the player lets go of the steering the vehicle
   follows its own side of the street; it slows down behind other vehicles and before sharp bends. Steering always wins at once. */
let assistOn=store('-assist')!=='0',assistW=0;
/* the point `ahead` metres further along the street, on our side of it; null when the street is not clear (a corner to choose, off the road) */
function laneAhead(v,ahead){const q=roadNear(v.x,v.z,null,false,v.y);if(!q.s||!drivable(q.r)&&q.r.k!=='cy'||q.d>q.r.w/2+.8)return null;let r=q.r,i=q.s.i;const fx=Math.sin(v.h),fz=Math.cos(v.h),c0=q.s.tx*fx+q.s.tz*fz;if(Math.abs(c0)<.78)return null;let d=c0>0?1:-1;
 const off=(v.x-q.s.x)*-q.s.tz*d+(v.z-q.s.z)*q.s.tx*d,side=r=>r.o||r.k==='cy'?clamp(off,-r.w/2+1.3,r.w/2-1.3):v.p.pedal?Math.max(r.w/2-1.1,.8):Math.max(r.w/4,1.35);
 let left=ahead,s=r.samp[i];for(let g=0;g<60&&left>0;g++){let j=i+d;if(j<0||j>=r.samp.length){const n=d>0?r.b:r.a;let b=null,bc=.72;for(const e of NODES[n].out){if(e.r===r||!drivable(e.r)&&e.r.k!=='cy'||!e.r.samp.length)continue;const p=e.d>0?e.r.samp[0]:e.r.samp[e.r.samp.length-1],c=(p.tx*s.tx+p.tz*s.tz)*e.d*d;if(c>bc){bc=c;b=e}}if(!b)return null;r=b.r;d=b.d;i=d>0?0:r.samp.length-1;j=i}else i=j;const p=r.samp[j];left-=Math.hypot(p.x-s.x,p.z-s.z);s=p}
 const L=side(r);return {x:s.x-s.tz*d*L,z:s.z+s.tx*d*L,h:Math.atan2(s.tx*d,s.tz*d)}}
function assist(v,thr,str,dt){v.soft=assistOn;if(!assistOn)return [thr,str];const s=Math.abs(v.speed),mine=Math.abs(str)>.1;str*=1/(1+Math.max(0,s-3)*.05);assistW=mine||s<1.5||v.speed<0?0:Math.min(1,assistW+dt*2.2);if(v.speed<1.5)return [thr,str];
 if(assistW>0){const a=laneAhead(v,4+s*.55);if(a){const df=wrapA(Math.atan2(a.x-v.x,a.z-v.z)-v.h);if(Math.abs(df)<.75)str=assistW*clamp(-df*1.7,-.6,.6)}}
 if(thr>0){let cap=99;const far=laneAhead(v,8+s*1.3);if(!far&&!v.p.pedal&&laneAhead(v,3))cap=12;/* the street ends or splits: arrive at a speed that lets you turn */if(far&&!v.p.pedal){const bend=Math.abs(wrapA(far.h-v.h));if(bend>.5)cap=Math.max(7,20-bend*11)}
  /* something slower right in front: ease off, but never quite stop, so that nobody gets stuck behind a parked van */
  const fx=Math.sin(v.h),fz=Math.cos(v.h);if(!mine)for(const l of [traffic,vehicles])for(const o of l){if(o===v||o.ghost>0||l===traffic&&!o.m.g.visible)continue;const ex=o.x-v.x,ez=o.z-v.z,ah=ex*fx+ez*fz;if(ah<=0||ah>34||Math.abs(o.y-v.y)>2.5||Math.abs(ex*fz-ez*fx)>(v.p.wid+o.p.wid)/2+.15||wrapA(o.h-v.h)**2>2.5&&o.speed>1)continue;const gap=ah-(v.p.len+o.p.len)/2;cap=Math.min(cap,Math.max(2.5,Math.abs(o.speed)+(gap-2)*.6))}
  if(s>cap+3)thr=-.7;else if(s>cap)thr=0}
 return [thr,str]}
let lastPrompt='',liftY=0;
function updatePlayer(dt){const {ix,iy,run,hb}=axes();P.snack=Math.max(0,P.snack-dt);
 if(P.mode==='foot'){const g=P.mesh;
  if(P.down>0){P.down-=dt;g.g.rotation.x=-Math.PI/2*Math.min(1,P.down*2);if(P.down<=0)g.g.rotation.x=0;P.speed=0}
  else{const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),mx=fx*iy-fz*ix,mz=fz*iy+fx*ix,mag=Math.min(1,Math.hypot(mx,mz));P.moveFwd=Math.max(0,iy);
   if(mag>.05)P.yaw+=wrapA(Math.atan2(mx,mz)-P.yaw)*Math.min(1,dt*12);const tgt=mag>.05?(run?(P.snack>0?9:6.8):3.5)*mag:0;P.speed+=clamp(tgt-P.speed,-20*dt,14*dt);P.x+=Math.sin(P.yaw)*P.speed*dt;P.z+=Math.cos(P.yaw)*P.speed*dt;if(jumpEdge&&!P.air){P.vy=5.6;P.air=true}}
  const gr=ground(P.x,P.z,P.y);if(!P.air&&gr<P.y-1.2){P.air=true;P.vy=0}if(P.air){P.vy-=15*dt;P.y+=P.vy*dt;if(P.y<=gr){P.y=gr;P.air=false;P.vy=0}}else P.y=gr;
  let r=resolve(P.x,P.z,.42,P.y);P.x=r.x;P.z=r.z;
  for(const l of [vehicles,traffic])for(const v of l){if(v.ghost>0||Math.abs(v.x-P.x)>12||Math.abs(v.z-P.z)>12||Math.abs(v.y-P.y)>2)continue;for(const [cx,cz,cr] of vCircles(v)){const dx=P.x-cx,dz=P.z-cz,d=Math.hypot(dx,dz),m=cr+.42;if(d<m&&d>.001){P.x+=dx/d*(m-d);P.z+=dz/d*(m-d);if(Math.abs(v.speed)>4&&P.down<=0){P.down=2.2;sfx('thud');say('🤕',t('knocked'),1800);P.x+=dx/d*1.5;P.z+=dz/d*1.5}}}}
  r=resolve(P.x,P.z,.42,P.y);P.x=r.x;P.z=r.z;liftY+=(lift(P.x,P.z,P.y)-liftY)*Math.min(1,dt*14);g.g.position.set(P.x,P.y+liftY,P.z);g.g.rotation.y=P.yaw;animPerson(g,dt,P.speed);
  const v=nearestFreeVehicle();setPrompt(atShop()?t('buy',fmt(city.shop.price)):v&&P.down<=0?tt(T.enter[v.type==='police'?'car':v.type]):'')}
 else{const v=P.veh;let thr=iy,str=ix;if(raceFreeze){thr=0;str=0}if(v.p.pedal||v.p.animal){v.boost=run&&v.stam>2&&thr>0&&!raceFreeze;v.stam=clamp(v.stam+(v.boost?(P.snack>0?-10:-20):11)*dt,0,100)}
  [thr,str]=assist(v,thr,str,dt);stepVehicle(v,thr,str,hb,dt);if(assistOn&&v.speed>3&&!subBusy()&&!store('-tip')){store('-tip','1');say('🛟',t('assistTip'),6500)}
  if(v.impact>3){sfx('thud');cam.shake=Math.min(.6,v.impact*.06);const hv=v.hitVeh;if(hv&&hv===policeV){if(v.impact>8)addStar(1)}else if(hv&&hv.isTraffic&&v.impact>6){addStar(1);say('😠',t('barbeiro'),2000)}else if(v.p.pedal&&!subBusy())say('🚲',t('bikeHit'),1500)}
  setPrompt('');radarCD-=dt;if(!light(v)&&radarCD<=0)for(const q of RADARS){const k=Math.round(Math.abs(v.speed)*KMH);if(Math.hypot(v.x-q.x,v.z-q.z)<9&&Math.abs(v.y-q.y)<3&&k>q.lim+5){radarCD=5;$('flash').style.transition='none';$('flash').style.opacity=.85;requestAnimationFrame(()=>{$('flash').style.transition='opacity .6s';$('flash').style.opacity=0});sfx('flash');addStar(1);say('📸',t('radar',k,q.lim),2600)}}}
 jumpEdge=false}
function setPrompt(s){if(s!==lastPrompt){lastPrompt=s;$('prompt').textContent=s}}

/* ================= Camera: slides in front of walls instead of going through them ================= */
function camHit(x,y,z){if(y<H(x,z)+.35)return true;const a=CG.get(rkey(Math.floor(x/CC),Math.floor(z/CC)));if(a)for(const c of a){if(y<c.lo||y>c.hi+.4)continue;const dx=x-c.x,dz=z-c.z;if(c.t==='c'){if(c.r>1.2&&dx*dx+dz*dz<c.r*c.r)return true}else if(c.hw>.36&&c.hd>.36&&Math.abs(dx*c.c-dz*c.s)<c.hw+.3&&Math.abs(dx*c.s+dz*c.c)<c.hd+.3)return true}return false}
function updateCamera(dt){const now=performance.now()/1000;let tx,ty,tz,dist;
 if(P.mode==='veh'){const v=P.veh;tx=v.x;tz=v.z;ty=v.y+v.jy+(v.p.animal?2.5:v.p.two?1.75:1.9);dist=(v.p.cam||8)*(1+Math.abs(v.speed)*.008);if(now-cam.lastDrag>1.4){if(Math.abs(v.speed)>1)cam.yaw+=wrapA(v.h-cam.yaw)*Math.min(1,dt*2.8);cam.pitch+=(.24-cam.pitch)*Math.min(1,dt*1.5)}}
 else{tx=P.x;tz=P.z;ty=P.y+1.7;dist=5.4;if(now-cam.lastDrag>1.4&&P.moveFwd>.1&&P.speed>.5)cam.yaw+=wrapA(P.yaw-cam.yaw)*Math.min(1,dt*1.4*P.moveFwd)}
 dist*=cam.zoom||1;const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),ux=-Math.sin(cam.yaw)*cp,uz=-Math.cos(cam.yaw)*cp;let k=.5;const dk=deckAt(tx,tz,ty+30)>ty+1?1:0;for(;k<dist;k+=.35){const X=tx+ux*k,Y=ty+sp*k,Z=tz+uz*k;if(camHit(X,Y,Z))break;if(dk&&Y>ty+2.6)break;if(!dk&&deckAt(X,Z,Y)>Y-.4&&deckAt(X,Z,ty)<ty-3)break}
 const want=Math.max(1.1,Math.min(dist,k-.35));if(!cam.init){cam.d=want;cam.t=new THREE.Vector3(tx,ty,tz)}cam.d+=(want-cam.d)*Math.min(1,dt*(want<cam.d?18:3));cam.t.lerp(_n.set(tx,ty,tz),cam.init?Math.min(1,dt*18):1);if(cam.t.distanceTo(_n)>12)cam.t.copy(_n);cam.init=true;
 camera.position.set(cam.t.x+ux*cam.d,cam.t.y+sp*cam.d,cam.t.z+uz*cam.d);if(cam.shake>0){cam.shake=Math.max(0,cam.shake-dt*1.5);camera.position.x+=(Math.random()-.5)*cam.shake;camera.position.y+=(Math.random()-.5)*cam.shake}
 cam.look.set(cam.t.x-ux*.5,cam.t.y+.25,cam.t.z-uz*.5);camera.lookAt(cam.look)}

/* ================= Sky, time, drizzle ================= */
const skyNight=new THREE.Color('#0b1430'),skyDay=new THREE.Color('#3f86cf'),hzDay=new THREE.Color('#c9d6de'),hzNight=new THREE.Color('#2a2c44'),_hz=new THREE.Color(),skyDusk=new THREE.Color('#f0a070'),skyRain=new THREE.Color('#9aa5ae'),_sc=new THREE.Color();
let wetK=0,fxT=0,night=0,frostK=0,frostHold=false,snowK=0,rainK=0,rainWant=0,rainT=140;
/* city.frost: the fields turn white at night; G.freeze(true) brings a cold front with snow until the next morning */
const snowP=city.frost?(()=>{const n=LOW?700:1600,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(R()-.5)*90;p[i*3+1]=R()*40;p[i*3+2]=(R()-.5)*90}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.22,transparent:true,opacity:0,depthWrite:false}));m.frustumCulled=false;m.visible=false;scene.add(m);return m})():null;
function updateFrost(dt){if(!snowP)return;if(frostHold&&!active&&clockH>9.5&&clockH<17)frostHold=false;const k=Math.min(1,dt*.25);frostK+=((frostHold?1:clockH>22.5||clockH<7.5?.6:0)-frostK)*k;snowK+=((frostHold?1:0)-snowK)*k;frostU.value=frostK;farMat.emissive.setScalar(frostK*.16*(1.1-night));
 snowP.visible=snowK>.03;if(snowP.visible){snowP.material.opacity=snowK*.9;const p=snowP.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*(2+(i%5)*.3);if(y<0)y+=40;p.setXY(i,p.getX(i)+Math.sin(i+time*.7)*dt*.5,y)}p.needsUpdate=true;snowP.position.set(camera.position.x,camera.position.y-15,camera.position.z)}}
function updateSky(dt){clockH=(clockH+dt/60)%24;updateFrost(dt);
 if(city.rain){rainT-=dt;if(rainT<=0){rainWant=rainWant?0:1;rainT=rainWant?60+Math.random()*50:180+Math.random()*240;if(rainWant&&state==='play')say('🌧',t('rain'),2600)}}rainK+=(rainWant-rainK)*Math.min(1,dt*.3);
 const e=Math.sin((clockH-6)/12*Math.PI),day=sstep((e+.12)/.42),tw=clamp(1-Math.abs(e)/.3,0,1);night=1-day;
 _sc.copy(skyNight).lerp(skyDay,day).lerp(skyDusk,tw*.45).lerp(skyRain,Math.max(rainK*.75,snowK*.4)*day);skyU.zen.value.copy(_sc);_hz.copy(hzNight).lerp(hzDay,day).lerp(skyDusk,tw*.55).lerp(skyRain,rainK*.6*day);skyU.hor.value.copy(_hz);skyU.glow.value=day*(1-rainK);if(!GPLAIN){const k=gfx.post?1.12:1;_hz.multiplyScalar(k);skyU.zen.value.multiplyScalar(gfx.post?.82:1);skyU.hor.value.copy(_hz)}scene.fog.color.copy(_hz);sky.position.copy(camera.position);starPts.position.copy(camera.position);
 scene.fog.near=lerp(80,170,day)-rainK*110;scene.fog.far=lerp(2400,4600,day)-rainK*2300;hemi.intensity=(.62+.72*day)*(GPLAIN?1:lerp(1.7,.34,day));hemi.color.setHSL(.58,.4,.6+.3*day);
 const pp=playerPos(),a=(clockH-6)/12*Math.PI,gy=pp.y;
 if(day>.02){sun.intensity=2.4*day*(1-rainK*.7);sun.color.setHSL(.09,.6+tw*.3,.8+.15*day-tw*.15);sun.position.set(pp.x+Math.cos(a)*160,gy+Math.max(Math.sin(a),.12)*170,pp.z-95);skyU.sunD.value.set(Math.cos(a)*160,Math.max(Math.sin(a),-.1)*170,-95).normalize()}else{sun.intensity=.55;sun.color.set('#8fa8ff');sun.position.set(pp.x+60,gy+170,pp.z+40)}
 sun.target.position.set(pp.x,gy,pp.z);lampMat.emissiveIntensity=night*1.8;winMat.emissiveIntensity=night*.9;headMat.emissiveIntensity=.2+night*1.3+rainK*.5;tailMat.emissiveIntensity=.3+night;wetK=rainK>wetK?rainK:Math.max(rainK,wetK-dt*.03);if(!GPLAIN){const e0=Math.max(day,.001);gfx.U.gTime.value+=dt;gfx.U.gWet.value=wetK*(1-snowK);skyU.night.value=night;skyU.cover.value=Math.max(rainK,snowK*.8);skyU.sunC.value.setHSL(.085-tw*.03,.55+tw*.4,.82-tw*.2);lampMat.emissiveIntensity=night*3.4;headMat.emissiveIntensity=.2+night*3+rainK;tailMat.emissiveIntensity=.35+night*2;gfx.grade(night,tw*day,rainK,snowK);gfx.lightFromSky(clockH,rainK,snowK)}for(const m of facMats)m.emissiveIntensity=(m===BM.sign?.06:0)+night*.85;
 starPts.material.opacity=night*(1-rainK)*.7;clouds.forEach(c=>{c.g.position.x+=dt*3;if(c.g.position.x>3900)c.g.position.x=-3900;c.m.emissiveIntensity=.1+.4*day-rainK*.2;c.m.color.setHSL(0,0,(.3+.7*day)*(1-rainK*.35))});
 rainL.visible=rainK>.03;if(rainL.visible){rainL.material.opacity=rainK*.42;for(let i=0;i<RN;i++){let y=rainPos[i*6+1]-dt*(13+i%5);if(y<0)y+=26;rainPos[i*6+1]=y;rainPos[i*6+4]=y+.45}rainL.geometry.attributes.position.needsUpdate=true;rainL.position.set(camera.position.x,camera.position.y-9,camera.position.z)}
 if(P.mode==='veh'&&night>.3&&!P.veh.p.animal){const v=P.veh,fx=Math.sin(v.h),fz=Math.cos(v.h),y=v.y+1;headlight.intensity=(v.p.pedal?25:70)*night;headlight.position.set(v.x+fx*2,y,v.z+fz*2);headlight.target.position.set(v.x+fx*20,y-2,v.z+fz*20)}else headlight.intensity=0;gfx.headBeam(headlight.position,headlight.target.position,P.mode==='veh'?clamp(headlight.intensity/70,0,1)*(.2+wetK*.1):0)}

/* ================= Particles: what throws up dust, spray, smoke, sparks, leaves ================= */
const LEAF=['#7d9a3c','#a8903a','#8f6a34','#5f8a3a'],CONF=['#ff5a4f','#ffd45c','#5bd17a','#5bb4ff','#c58bff'],rnd=(a,b)=>a+Math.random()*(b-a),one=l=>l[Math.floor(Math.random()*l.length)];
const snowy=()=>snowK>.4;
function vehicleFx(v,dt,mine){const sp=Math.abs(v.speed||0);if(sp<3&&!mine)return;const sx=Math.sin(v.h),sz=Math.cos(v.h),L=v.p?v.p.len/2:2,W=v.p?v.p.wid/2:.8,bk=v.speed<0?-1:1;let rate=0,kind='';
 if(sp>3){const rn=roadNear(v.x,v.z,null,false,v.y),on=rn.r&&rn.d<rn.r.w/2+1.4;if(wetK>.25&&!snowy()){kind='spray';rate=sp*5*wetK}else if(!on||rn.r.d){kind='dust';rate=Math.min(70,sp*5)}}
 if(mine&&v.hbk&&sp>6&&!(v.p.pedal||v.p.animal)&&kind!=='spray'){kind='tyre';rate=80}
 v.fxA=(v.fxA||0)+rate*dt*(LOW?.5:1);while(v.fxA>1){v.fxA--;const sd=(Math.random()<.5?-1:1)*rnd(.55,1.05),b=L*.72*bk+rnd(0,sp*.035)*bk,x=v.x-sx*b+sz*W*.8*sd,z=v.z-sz*b-sx*W*.8*sd,y=v.y+rnd(.08,.2);
  if(kind==='spray')gfx.emit(x,y,z,'#c9d6de',{v:[-sx*sp*.18*bk+rnd(-.8,.8),rnd(.8,2.2),-sz*sp*.18*bk+rnd(-.8,.8)],life:rnd(.3,.65),s0:.3,s1:1.5,a:.11,g:3.5,weak:true});
  else if(kind==='dust')gfx.emit(x,y,z,snowy()?'#eef3f8':'#b99c78',{v:[rnd(-.5,.5),rnd(.3,1.1),rnd(-.5,.5)],life:rnd(.8,1.9),s0:.6,s1:3.2,a:.13,drag:1,weak:true});
  else gfx.emit(x,y,z,'#d9dbde',{v:[rnd(-.4,.4),rnd(.3,.9),rnd(-.4,.4)],life:rnd(.6,1.4),s0:.5,s1:2.6,a:.15,drag:1})}
 if(mine&&!(v.p.pedal||v.p.animal)&&sp<9&&Math.random()<dt*16)gfx.emit(v.x-sx*(L+.1)+sz*W*.5,v.y+.32,v.z-sz*(L+.1)-sx*W*.5,'#b9bcc0',{v:[-sx*.7,.25,-sz*.7],life:1.3,s0:.1,s1:.6,a:.05,drag:1,weak:true})}
function updateFx(dt){if(GPLAIN)return;const pp=playerPos(),gy=pp.y;
 if(P.mode==='veh'){const v=P.veh;vehicleFx(v,dt,true);if(v.impact>3)for(let i=0;i<Math.min(16,v.impact*1.6);i++){const a=Math.random()*6.28,s=rnd(1.5,5);gfx.emit(v.x+Math.sin(v.h)*v.p.len*.45*Math.sign(v.speed||1),v.y+.6,v.z+Math.cos(v.h)*v.p.len*.45*Math.sign(v.speed||1),'#ffb347',{v:[Math.cos(a)*s,rnd(1,4),Math.sin(a)*s],life:rnd(.25,.6),s0:.09,s1:.03,a:1,g:9,glow:1,hdr:5})}}
 else if(P.speed>4&&!P.air&&Math.random()<dt*9)gfx.emit(P.x,P.y+.06,P.z,wetK>.3?'#c9d6de':'#c4b49c',{v:[rnd(-.4,.4),.45,rnd(-.4,.4)],life:.6,s0:.14,s1:.6,a:.18,drag:1,weak:true});
 for(const o of traffic)if(o.m.g.visible&&o.speed>3&&Math.abs(o.x-pp.x)<70&&Math.abs(o.z-pp.z)<70){vehicleFx(o,dt*.6)}
 /* rain on the ground */
 if(rainK>.2&&!snowy()){fxT+=dt*rainK*(LOW?50:130);while(fxT>1){fxT--;const a=Math.random()*6.28,q=Math.sqrt(Math.random())*17+1,x=pp.x+Math.sin(cam.yaw)*7+Math.cos(a)*q,z=pp.z+Math.cos(cam.yaw)*7+Math.sin(a)*q,y=ground(x,z,gy+2);gfx.emit(x,y+.14,z,'#dfe8ef',{v:[0,.9,0],life:.2,s0:.05,s1:.2,a:.4,g:5,weak:true})}}
 /* what floats in the air: pollen in the low sun, fireflies on warm nights, leaves under the trees */
 const cold=frostK>.2||snowK>.1;
 if(rainK<.2&&!cold){if(night<.35&&Math.random()<dt*(LOW?4:9)){const a=Math.random()*6.28,q=rnd(2,16);gfx.emit(pp.x+Math.cos(a)*q,gy+rnd(.4,4),pp.z+Math.sin(a)*q,'#fff0cf',{v:[.25,.03,.1],life:rnd(4,7),s0:.045,a:.3,glow:1,sway:.25,weak:true})}
  if(night>.7&&Math.random()<dt*5){const a=Math.random()*6.28,q=rnd(5,30),x=pp.x+Math.cos(a)*q,z=pp.z+Math.sin(a)*q,c=landClass(x,z);if((c===1||c===3)&&kerbGap(x,z)>2)gfx.emit(x,H(x,z)+rnd(.4,2),z,'#d8ff6a',{life:rnd(2,4.5),s0:.1,a:1,glow:1,hdr:3,sway:.6,weak:true})}}
 if(Math.random()<dt*(cold?1:4)){const ci=Math.floor((pp.x-W0)/TCH),cj=Math.floor((pp.z-W0)/TCH),c=TC[cj*TN+ci];if(c&&c.list.length){const q=one(c.list);if(Math.hypot(q.x-pp.x,q.z-pp.z)<45&&q.k!=='c'&&q.k!=='s'){const y=H(q.x,q.z);gfx.emit(q.x+rnd(-1.6,1.6),y+rnd(2.2,4)*q.s,q.z+rnd(-1.6,1.6),one(LEAF),{v:[.45,-.55,.2],life:7,s0:.17,a:.95,flat:true,sway:.7,floor:y+.12,weak:true})}}}
 gfx.particles(dt)}
function confetti(){const p=playerPos();for(let i=0;i<(LOW?60:150);i++){const a=Math.random()*6.28,s=rnd(.6,4);gfx.emit(p.x+Math.cos(a)*.5,p.y+2.2,p.z+Math.sin(a)*.5,CONF[i%5],{v:[Math.cos(a)*s,rnd(3.5,8),Math.sin(a)*s],life:rnd(2.4,4),s0:.16,a:1,g:4.6,drag:.9,flat:true,sway:.5,floor:p.y+.1})}}

/* ================= Engine and siren sound ================= */
let sirT=0,sirHi=false;
function updateAudio(){if(!AC)return;const t0=AC.currentTime;if(P.mode==='veh'&&!light(P.veh)&&state==='play'){const v=P.veh,s=Math.abs(v.speed),b=v.p.eng||44;engOsc.frequency.setTargetAtTime(b+(s%11)*3+s*2.2+(axes().iy?8:0),t0,.08);engFilt.frequency.setTargetAtTime(300+s*22,t0,.1);engGain.gain.setTargetAtTime(.065,t0,.1)}else engGain.gain.setTargetAtTime(0,t0,.1);
 rainGain.gain.setTargetAtTime(state==='play'?rainK*.05:0,t0,.3);if(policeV&&policeV.ai==='chase'&&state==='play'){const pp=playerPos(),d=Math.hypot(policeV.x-pp.x,policeV.z-pp.z);sirGain.gain.setTargetAtTime(clamp(.08*(1-d/180),0,.08),t0,.1);const h=Math.floor(t0/.45)%2===0;if(h!==sirHi){sirHi=h;sirOsc.frequency.setValueAtTime(h?960:680,t0)}}else sirGain.gain.setTargetAtTime(0,t0,.1);radioTick()}

/* ================= HUD ================= */
function updateHUD(dt){setText('money',fmt(save.money));setHTML('stars','<b>'+'★'.repeat(stars)+'</b><i>'+'★'.repeat(3-stars)+'</i>');$('stars').classList.toggle('flash',!!(policeV&&policeV.ai==='chase'));
 const hh=Math.floor(clockH),mm=Math.floor((clockH-hh)*6)*10;setText('clock',(snowK>.4?'❄ ':rainK>.5?'🌧 ':'')+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0'));
 {const p=playerPos(),q=roadNear(p.x,p.z,null,false,p.y);setText('street',q.r&&q.r.name&&q.d<q.r.w/2+8?cap(q.r.name):'')}if(city.hidden)setText('cuias',`${city.hidden.icon} ${save.found.length}/${city.hidden.spots.length}`);
 setText('obj',active?active.m.objective(active.d):'');const tm=active&&active.m.timer?Math.max(0,active.m.timer(active.d)):null;setText('timer',tm===null?'':Math.floor(tm/60)+':'+String(Math.floor(tm%60)).padStart(2,'0'));$('timer').classList.toggle('low',tm!==null&&tm<30);
 const vb=$('vehbox');if(P.mode==='veh'){vb.classList.remove('hidden');const v=P.veh;setHTML('speed',Math.round(Math.abs(v.speed)*KMH)+`<small>${SPD}</small>`);setText('vname',tt(T.vname[v.type]));setText('radio',v.p.two||v.p.animal?'':radioIx?'📻 '+STATIONS[radioIx][1]:t('radioOff'));$('stam').classList.toggle('hidden',!light(v));if(light(v))$('stam').firstChild.style.width=v.stam+'%'}else vb.classList.add('hidden');
 if(subQ.length){subT+=dt*1000;if(subT>subQ[0].ms){subQ.shift();subT=0;showSub()}}if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').innerHTML=''}}

/* ================= World update ================= */
let giverLock=null,time=0;
function update(dt){time+=dt;updateSignals();updatePlayer(dt);
 for(const v of vehicles)if(!v.driver&&v!==policeV&&Math.abs(v.speed)>.05)stepVehicle(v,0,0,true,dt);
 updatePolice(dt);updateTraffic(dt);updatePeds(dt);updateTrains(dt);updatePet(dt);updateAnimals(dt);updateSmoke(dt);updateVendor(dt);updateParked(dt);if(city.update)city.update(G,dt,time);for(const v of vehicles)syncVehicle(v,dt);
 const pp=playerPos();
 if(active){const r=active.m.update(active.d,dt);if(r)endMission(r.ok,r.why);if(active&&active.m.noExit&&P.mode!=='veh')endMission(false,T.leftRace)}
 else{const slow=P.mode==='foot'||Math.abs(P.veh.speed)<6;for(const m of MISSIONS)if(slow&&giverLock!==m.id&&Math.hypot(pp.x-m.g.x,pp.z-m.g.z)<(P.mode==='foot'?2.4:4.6)){giverLock=m.id;openDialog(m);break}}
 if(giverLock&&!active){const m=MISSIONS.find(q=>q.id===giverLock);if(Math.hypot(pp.x-m.g.x,pp.z-m.g.z)>8)giverLock=null}
 for(const m of MISSIONS){const d=Math.hypot(pp.x-m.g.x,pp.z-m.g.z);m.p.g.visible=d<260;if(d<40){m.w+=dt;m.p.armR.rotation.x=d<18?-2.5:0;m.p.armR.rotation.z=d<18?Math.sin(m.w*7)*.35:0}}
 if(waypoint&&!waypoint.nav&&Math.hypot(pp.x-waypoint.x,pp.z-waypoint.z)<12){waypoint=null;gps=null}
 for(let i=HID.length-1;i>=0;i--){const c=HID[i],d=Math.hypot(pp.x-c.x,pp.z-c.z);c.g.visible=d<220;c.c.rotation.y+=dt*2;c.c.position.y=.5+Math.sin(time*3)*.12;if(d<2.6){scene.remove(c.g);HID.splice(i,1);save.found.push(c.i);addMoney(20);sfx('ding');banner(tt(city.hidden.name)+` ${save.found.length}/${city.hidden.spots.length}`,'+'+fmt(20),GRN,2200);if(save.found.length===1)say(city.hidden.icon,tt(city.hidden.first),5000);else if(!HID.length)say(city.hidden.icon,t('hiddenAll'),4000)}}
 updateFx(dt);for(const v of vehicles){v.impact=0;v.hitVeh=null}
 updateGps(dt);const ml=[...mapTargets()];if(waypoint)ml.push({x:waypoint.x,y:waypoint.y,z:waypoint.z,c:PUR});setMarkers(ml);
 updateSky(dt);streamT-=dt;if(streamT<=0){streamT=.12;updateTrees(pp.x,pp.z);updateDetail(pp.x,pp.z);updatePlates(pp.x,pp.z);gfx.lampBeams(LAMPS,pp.x,pp.z,night);for(const v of vehicles)v.m.g.visible=Math.hypot(v.x-pp.x,v.z-pp.z)<420;for(const m of CULL){const b=m.boundingSphere;m.visible=Math.hypot(b.center.x-pp.x,b.center.z-pp.z)-b.radius<(LOW?260:520)}for(const s of SHOPS)s.g.visible=Math.hypot(s.x-pp.x,s.z-pp.z)<260}}
let streamT=0;

/* ================= Screens ================= */
let state='start';
function setState(s){state=s;for(const id of ['start','dialog','pause','result'])$(id).classList.toggle('hidden',id!==s);$('bigmap').classList.toggle('hidden',s!=='map');$('hud').classList.toggle('hidden',s==='start');if(s==='map')drawBigMap();if(s==='pause')buildPause();const f={dialog:'dGo',result:'rOk',pause:'resume'}[s];if(f)$(f).focus({preventScroll:true});else if(s==='play')canvas.focus({preventScroll:true});if(s!=='play'){for(const k in keys)keys[k]=false;drag=null}}
let dlgM=null;
function openDialog(m){dlgM=m;$('dNum').textContent=m.num;$('dWho').textContent=tt(m.who);$('dTitle').textContent=tt(m.title);$('dText').textContent=tt(m.intro);$('dPay').textContent=t(m.fragile?'rewardUp':'reward',fmt(m.pay))+(save.done.includes(m.id)?' · ✓ '+t('done'):'');setState('dialog')}
$('dGo').onclick=()=>{setState('play');startMission(dlgM)};$('dNo').onclick=$('rOk').onclick=$('resume').onclick=$('mapClose').onclick=()=>setState('play');$('pauseBtn').onclick=()=>setState('pause');$('mapBtn').onclick=()=>setState('map');
$('abortBtn').onclick=()=>{setState('play');if(active)endMission(false,T.aborted)};
$('soundBtn').onclick=()=>{soundOn=!soundOn;store('-sound',soundOn?'1':'0');initAudio();if(master)master.gain.value=soundOn?.7:0;$('soundBtn').textContent=t(soundOn?'soundOn':'soundOff')};
/* light and the other levels build different surfaces: then the page starts again, unless a mission is running */
$('gfxBtn').onclick=()=>{const L=['auto','high','medium','low'],again=gfx.choose(L[(L.indexOf(gfx.choice)+1)%4]);buildPause();clearTimeout(gfxT);if(again&&!active)gfxT=setTimeout(()=>{persist();location.reload()},1600)};let gfxT=0;
$('newGame').onclick=()=>{if(confirm(t('confirmNew'))){store('-save','{}');location.reload()}};
$('assistBtn').onclick=()=>{assistOn=!assistOn;store('-assist',assistOn?'1':'0');buildPause()};
function buildPause(){$('assistBtn').textContent=t(assistOn?'assistOn':'assistOff');$('assistBtn').setAttribute('aria-pressed',assistOn);$('gfxBtn').textContent=tt(T.gfx[gfx.choice]);$('soundBtn').textContent=t(soundOn?'soundOn':'soundOff');$('abortBtn').classList.toggle('hidden',!active);
 $('mlist').innerHTML=MISSIONS.map(m=>`<button type="button" data-m="${m.id}" class="${save.done.includes(m.id)?'done':''}"><i>${save.done.includes(m.id)?'✓':m.num}</i><span>${esc(tt(m.title))}<small>${esc(tt(m.who))} · ${esc(fmt(m.pay))}</small></span></button>`).join('');
 $('mlist').querySelectorAll('button').forEach(b=>b.onclick=()=>{const m=MISSIONS.find(q=>q.id===b.dataset.m);goTo(m.g.x,m.g.z);setState('map')})}
function keyRows(){return (isTouch?[['◯','k1'],['⚡','k2'],['⤒','k3'],['E','k4'],[t('kDrag'),'k5'],['📻','k6']]:[['W A S D · ↑ ← ↓ →','k1'],['Shift','k2'],[t('space'),'k3'],['E · F','k4'],[t('kDrag'),'k5'],['R · H','k6'],['M · Esc','k7']]).map(([k,v])=>`<b>${esc(k)}</b><span>${esc(t(v))}</span>`).join('')}
/* the start screen: see cover.js and "cover" in a city.js */
const CV=city.cover||{},cover=mountCover($('start'),{...CV,title:esc(city.title[1]),langs:LANGS,home:'https://fanfster-labs.github.io/Home/',touch:isTouch});let coverL=null;
const coverText=()=>{cover.set({place:tt(CV.place||city.title[0]),line:tt(CV.line||T.sub),play:tt(CV.play||T.play),more:t('allKeys'),close:t('close'),
  how:[[PICS.move,t('c1')],[PICS.enter,t('c2')],[PICS.jump,t('c3'),t('space')],[PICS.look,t('c4')]],all:`<p>${esc(t('intro'))}</p><div class="keys">${keyRows()}</div><p class="cred">${esc(t('credits'))}</p>`});coverL=cover.layout()};
$('langSeg2').innerHTML=LANGS.map(([k,n])=>`<button type="button" data-l="${k}">${esc(n)}</button>`).join('');
for(const id of ['langSeg','langSeg2']){$(id).querySelectorAll('button').forEach(b=>b.onclick=()=>{lang=b.dataset.l;store('-lang',lang);applyLang()})}
function applyLang(){document.documentElement.lang=lang==='pt'?'pt-BR':lang;document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));document.querySelectorAll('[data-l]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lang));$('keys2').innerHTML=keyRows();coverText();for(const k in hudCache)delete hudCache[k];lastPrompt='-';if(state==='pause')buildPause()}
$('playBtn').onclick=()=>{initAudio();setState('play');endCover();cam.init=false;if(isTouch){document.body.classList.add('touch');$('touch').classList.remove('hidden')}if(!save.done.length){const m=MISSIONS[0];waypoint={x:m.g.x,z:m.g.z};gpsT=0;say('👋',t('welcome'),6500)}};
applyLang();

/* The hero waves beside the dog and a parked vehicle where the game begins. cover.view: face (heading from the hero to
   the camera), veh [type, left, behind, turn, colour], up (how high the camera is), hour (light of the picture; the game itself begins at city.clock) */
const VW=CV.view||{},FACE=VW.face??P.yaw+2.7,calmCam=matchMedia('(prefers-reduced-motion:reduce)').matches;
const hour0=clockH;if(VW.hour)clockH=VW.hour;
const coverAt=(l,b,f=FACE)=>({x:P.x-Math.cos(f)*l-Math.sin(f)*b,z:P.z+Math.sin(f)*l-Math.cos(f)*b});
if(VW.veh){const [type,l,b,turn,c]=VW.veh,q=coverAt(l,b),near=vehicles.filter(v=>Math.hypot(v.x-q.x,v.z-q.z)<(VT[v.type].len+VT[type].len)/2+.4);near.forEach(removeVehicle);/* it takes the place of a parked one */spawnVehicle(type,q.x,q.z,FACE+turn,c).home=true}
if(pet&&!city.pet.haunts){const q=coverAt(1.15,-.55);pet.x=q.x;pet.z=q.z;pet.h=FACE-.5;pet.y=H(q.x,q.z)}
function stageCover(dt){const L=coverL||(coverL=cover.layout()),up=L.w<L.h,fov=up?50:42,f=FACE+(calmCam?0:Math.sin(time*.22)*.06),q=frameHero(L,fov,2.4,up?.9:.84,L.h<=520?.575:.7),m=P.mesh,y=H(P.x,P.z)+lift(P.x,P.z,P.y);
 m.g.position.set(P.x,y,P.z);m.g.rotation.set(0,FACE+.12,0);animPerson(m,dt,0);m.armR.rotation.x=-2.75;m.armR.rotation.z=.08+(calmCam?0:Math.sin(time*5)*.2*Math.max(0,Math.sin(time*.9)+.35));
 if(pet){const o=coverAt(up?.95:1.15,-.55);pet.g.visible=true;for(const c of pet.g.children)if(c.isSprite)c.visible=false;const hop=LK.gait(pet.m,dt,0,time);pet.m.tail.rotation.z=calmCam?0:Math.sin(time*11)*.6;pet.g.position.set(o.x,H(o.x,o.z)+lift(o.x,o.z,y)+hop,o.z);pet.g.rotation.y=FACE-.5}
 const cx=P.x+Math.sin(f)*q.d,cz=P.z+Math.cos(f)*q.d,cy=Math.max(y+(VW.up||1.15),H(cx,cz)+.6),p=Math.atan2(y+1.15-cy,q.d)-q.pitch,h=f+Math.PI+q.yaw;camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(cx,cy,cz);camera.lookAt(cx+Math.sin(h)*Math.cos(p),cy+Math.sin(p),cz+Math.cos(h)*Math.cos(p));
 for(const b of peds)if(b.on&&Math.hypot(b.x-cx,b.z-cz)<q.d+1.5){b.on=false;b.m.g.visible=false}
 for(const o of markerPool)o.g.visible=false;updateTrees(P.x,P.z)}
function endCover(){if(pet)for(const c of pet.g.children)if(c.isSprite)c.visible=true;clockH=hour0;P.mesh.armR.rotation.z=0;resize()}

/* ================= Loop ================= */
function resize(){const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.fov=w<h?74:62;camera.updateProjectionMatrix();gfx.resize(w,h);coverL=null}
addEventListener('resize',resize);resize();cover.ready.then(()=>coverL=null);
let last=performance.now(),miniT=0;
const TEST=location.hash==='#test';
function frame(now){if(!TEST||!window.__city.manual)requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);const ms=now-last;last=now;step(dt);gfx.watch(ms,state==='play');draw(dt)}
const draw=dt=>gfx.draw({focus:playerPos(),speed:state==='play'&&P.mode==='veh'?Math.abs(P.veh.speed):0},dt);
function step(dt){if(state==='play'){update(dt);updateCamera(dt);miniT-=dt;if(miniT<=0){drawMini();miniT=1/20}updateHUD(dt)}
 else if(state==='start'){time+=dt;stageCover(dt);updateSky(0);updateSignals();updateTraffic(dt);updatePeds(dt);updateTrains(dt)}
 else if(state==='result'||state==='dialog')updateHUD(0);updateAudio()}
if(document.fonts&&document.fonts.ready)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);
for(let i=0;i<3;i++){updateTrees(P.x,P.z,true);updateDetail(P.x,P.z,true)}updateSignals();
/* for the smoke test: open the page with #test */
if(TEST)window.__city={TC:()=>TC,nearTrees,info:()=>({...renderer.info.render,tex:renderer.info.memory.textures}),FAR:()=>{const n=D.fn,o=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)o.push([F0+i*D.fsize/(n-1),FB[j*n+i]/20,F0+j*D.fsize/(n-1)]);return o},gfx,draw,wet(v){wetK=v},ANIM,pet,frost:()=>[frostK,snowK],THREE,makePerson,makeVehicleMesh,animPerson,POSE,G,P,MISSIONS,ROADS,NODES,TRAINS,traffic,peds,vehicles,cam,save,renderer,scene,camera,keys,route,pathLen,nav,goTo,SHOPS,HID,RADARS,H,ground,startMission,endMission,enterVehicle,exitVehicle,setState,update,step,spawnVehicle,free,
 assist:()=>assistOn,get state(){return state},get waypoint(){return waypoint},get active(){return active},get stars(){return stars},setLang(l){lang=l;applyLang()},setTime(h){clockH=h},setRain(v){rainWant=rainK=v;rainT=99},
 to(x,z,yaw){if(P.mode==='veh')exitVehicle(true);P.x=x;P.z=z;P.y=ground(x,z,1e3);P.air=false;if(yaw!==undefined)P.yaw=cam.yaw=yaw;cam.init=false;updateTrees(x,z,true);updateDetail(x,z,true);updatePlates(x,z)}};
setState('start');requestAnimationFrame(frame);
}
