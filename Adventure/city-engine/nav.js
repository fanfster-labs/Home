/* Turn-by-turn directions for the open-world games: turns a route into instructions and shows the next one in a panel.
   A route is a list of points {x,z,tx,tz,r} where r is the street {name,k,ring?}. Frame: +x east, +z south; heading h: forward = (sin h, cos h), so a growing heading is a left turn.
   createNav(o), o = {
     lang(), locale?,               current language code (pt, en, it, fr)
     pos()                          {x,z,y,h,v,mode:'foot'|'bike'|'car'}
     route(from,to,walk)            the list of points, or null
     snap(x,z,walk,from?)           the nearest street point (that can be reached from the street point `from`)
     open(x,z)                      can somebody stand there? (not water, not inside a building)
     choice(r1,r2,walk,point)       is there more than one way to go where r1 meets r2?
     exits?(list of ring streets)   which exit of the roundabout this is
     short?(name), sfx(kind), say(icon,text,ms), box (element the panel goes in), THREE, scene, lift (height of the arrows above the street line), stop() (the player pressed ✕) } */
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a},DEG=180/Math.PI;
const PT=n=>/^(Rua|Av|Travessa|Praça|Rod|Alameda|Estrada|Via\b|Ponte|Passarela|BR|SC|SP|Marginal|Servidão)/.test(n)?'na '+n:/^(Viaduto|Vd|Largo|Beco|Corredor|Túnel|Calçadão|Acesso)/.test(n)?'no '+n:'em '+n;
const IT=n=>/^(Via|Viale|Corso|Piazza|Piazzale|Piazzetta|Vico|Vicolo|Largo|Contrada|Salita|Discesa|Traversa)\b/.test(n)?'in '+n:'su '+n;
const TX={
 en:{turn:{slight:['Keep left','Keep right'],turn:['Turn left','Turn right'],sharp:['Turn sharp left','Turn sharp right'],uturn:['Make a U-turn','Make a U-turn']},on:n=>' onto '+n,path:' onto the path',dirt:' onto the dirt road',
  exit:n=>`At the roundabout, take exit ${n}`,dest:['Your destination is on the left','Your destination is on the right','Your destination is straight ahead'],around:'Turn around',direct:'Go towards the purple light',park:'Get out here and walk to the purple light',last:['Follow the street to its end, then walk','Then go towards the purple light'],arrived:'You have arrived!',again:'New route',now:'Now',then:'then',left:d=>`${d} to go`,stop:'Stop directions'},
 fr:{turn:{slight:['Reste à gauche','Reste à droite'],turn:['Tourne à gauche','Tourne à droite'],sharp:['Tourne franchement à gauche','Tourne franchement à droite'],uturn:['Fais demi-tour','Fais demi-tour']},on:n=>' sur '+n,path:' sur le sentier',dirt:' sur le chemin de terre',
  exit:n=>`Au rond-point, prends la ${n===1?'1re':n+'e'} sortie`,dest:['Ta destination est à gauche','Ta destination est à droite','Ta destination est tout droit'],around:'Fais demi-tour',direct:'Va vers la lumière mauve',park:'Descends ici et marche vers la lumière mauve',last:['Suis la rue jusqu’au bout, puis marche','Ensuite, va vers la lumière mauve'],arrived:'Tu es arrivé à destination!',again:'Nouveau trajet',now:'Maintenant',then:'puis',left:d=>`Encore ${d}`,stop:'Arrêter le guidage'},
 it:{turn:{slight:['Tieni la sinistra','Tieni la destra'],turn:['Gira a sinistra','Gira a destra'],sharp:['Gira stretto a sinistra','Gira stretto a destra'],uturn:['Fai inversione','Fai inversione']},on:n=>' '+IT(n),path:' sul sentiero',dirt:' sulla strada sterrata',
  exit:n=>`Alla rotonda prendi la ${n}ª uscita`,dest:['La destinazione è a sinistra','La destinazione è a destra','La destinazione è dritto davanti a te'],around:'Torna indietro',direct:'Vai verso la luce viola',park:'Scendi qui e cammina verso la luce viola',last:['Segui la strada fino in fondo, poi cammina','Poi vai verso la luce viola'],arrived:'Sei a destinazione!',again:'Nuovo percorso',now:'Adesso',then:'poi',left:d=>`Mancano ${d}`,stop:'Ferma le indicazioni'},
 es:{turn:{slight:['Mantente a la izquierda','Mantente a la derecha'],turn:['Gira a la izquierda','Gira a la derecha'],sharp:['Gira cerrado a la izquierda','Gira cerrado a la derecha'],uturn:['Da la vuelta en U','Da la vuelta en U']},on:n=>' en '+n,path:' por el sendero',dirt:' por el camino de tierra',
  exit:n=>`En la rotonda, toma la salida ${n}`,dest:['Tu destino está a la izquierda','Tu destino está a la derecha','Tu destino está justo enfrente'],around:'Da la vuelta',direct:'Ve hacia la luz morada',park:'Bájate aquí y camina hacia la luz morada',last:['Sigue la calle hasta el final y luego camina','Luego ve hacia la luz morada'],arrived:'¡Llegaste!',again:'Nueva ruta',now:'Ahora',then:'luego',left:d=>`Faltan ${d}`,stop:'Detener las indicaciones'},
 pt:{turn:{slight:['Mantenha-se à esquerda','Mantenha-se à direita'],turn:['Vire à esquerda','Vire à direita'],sharp:['Vire bem à esquerda','Vire bem à direita'],uturn:['Faça o retorno','Faça o retorno']},on:n=>' '+PT(n),path:' no caminho de pedestres',dirt:' na estrada de chão',
  exit:n=>`Na rotatória, pegue a ${n}ª saída`,dest:['Seu destino está à esquerda','Seu destino está à direita','Seu destino está logo em frente'],around:'Dê meia-volta',direct:'Vá até a luz roxa',park:'Desça aqui e vá a pé até a luz roxa',last:['Siga a rua até o fim e depois vá a pé','Depois vá até a luz roxa'],arrived:'Você chegou!',again:'Nova rota',now:'Agora',then:'depois',left:d=>`Faltam ${d}`,stop:'Parar a navegação'}};
const CSS=`#nav{display:flex;align-items:center;gap:10px;background:rgba(74,32,120,.93);color:#fff;border:3px solid #fff;border-radius:18px;padding:6px 8px 6px 10px;text-shadow:none;box-shadow:0 5px 0 rgba(0,0,0,.3);max-width:100%;text-align:left}
#nav svg{flex:none;width:52px;height:52px}#nav .tx{flex:1;line-height:1.15}#nav b{display:block;font:800 24px/1 'Baloo 2',sans-serif;color:#FFD45C}#nav span{display:block;font-weight:800;font-size:16px}#nav small{display:block;font-weight:700;font-size:12px;opacity:.85;margin-top:2px}
#nav button{flex:none;width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.7);background:transparent;color:#fff;font-size:16px;padding:0;pointer-events:auto}
@media (min-width:641px) and (max-width:1100px){.tc{left:calc(50vw - 90px);max-width:calc(100vw - 420px)}}
@media (max-width:640px){.tc{width:94vw}#nav{align-self:flex-start;max-width:calc(100vw - 160px);gap:6px;padding:5px 6px}#nav svg{width:36px;height:36px}#nav b{font-size:20px}#nav span{font-size:13px}#nav button{width:40px;height:40px}}
@media (max-height:480px){#nav{padding:3px 6px 3px 8px}#nav svg{width:38px;height:38px}#nav b{font-size:19px}#nav span{font-size:14px}#nav small{font-size:11px;margin:0}}`;
/* an arrow that bends by `a` radians (positive = left) */
function arrow(a,kind){const S='<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">';
 if(kind==='flag')return '<path d="M24 50V18" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M16 8h24v18H16z" fill="#FFD45C" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>';
 if(kind==='uturn'){const m=a>0?'':' transform="translate(56 0) scale(-1 1)"';return `<g${m}>${S}<path d="M38 50V22a10 10 0 0 0-20 0v14"/><path d="M9 29l9 9 9-9"/></g></g>`}
 const dx=-Math.sin(a),dy=-Math.cos(a),ring=kind==='ring',cx=28,cy=ring?28:30,L=ring?22:20,q=ring?10:0,x=cx+dx*L,y=cy+dy*L,hd=(s)=>{const b=Math.atan2(dy,dx)+Math.PI+s*.72;return `${(x+Math.cos(b)*12).toFixed(1)} ${(y+Math.sin(b)*12).toFixed(1)}`};
 return `${S}${ring?`<circle cx="28" cy="28" r="9" stroke-width="4" stroke="#FFD45C"/><path d="M28 52V39"/>`:kind==='free'?'':'<path d="M28 51V30"/>'}<path d="M${(cx+dx*q).toFixed(1)} ${(cy+dy*q).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}"/><path d="M${hd(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${hd(-1)}"/></g>`}

/* find the one-way loops that are roundabouts and mark their streets with r.ring */
export function markRings(roads){const out=new Map();for(const r of roads)if(r.o){let a=out.get(r.a);if(!a)out.set(r.a,a=[]);a.push(r)}let n=0;
 for(const r of roads){if(!r.o||r.ring||r.len>180)continue;const go=(l,L)=>{const e=l[l.length-1];if(e.b===r.a){let A=0;const p=l.flatMap(q=>q.p);for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;A+=p[i]*p[j+1]-p[j]*p[i+1]};if(2*Math.PI*Math.abs(A)/L/L>.8){n++;for(const q of l)q.ring=n;return true}return false}
   if(l.length>9)return false;for(const q of out.get(e.b)||[])if(!l.includes(q)&&L+q.len<200&&go([...l,q],L+q.len))return true;return false};go([r],r.len)}return n}

/* the list of instructions along a route: {i, last, kind, side (0 left, 1 right), a, name, path, exit} */
export function maneuvers(p,cum,o,h0,walk){const n=p.length,J=[];for(let i=1;i<n;i++)if(p[i].r!==p[i-1].r)J.push(i);
 const at=(i,d)=>{let j=i;if(d<0)while(j>0&&cum[i]-cum[j]<-d)j--;else while(j<n-1&&cum[j]-cum[i]<d)j++;return j},hd=(a,b)=>Math.atan2(p[b].x-p[a].x,p[b].z-p[a].z);
 const gs=[];for(const i of J){const g=gs[gs.length-1],ring=p[i].r.ring||0,was=p[i-1].r.ring||0;if(g&&g.ring&&was===g.ring){g.last=i;g.l.push(i);if(!ring)g.shut=true;continue}if(g&&!g.ring&&!ring&&!g.shut&&cum[i]-cum[g.last]<15){g.last=i;g.l.push(i)}else gs.push({i,last:i,l:[i],ring})}
 const out=[];
 const add=(i,last,l,ring,win,min=30)=>{const b=at(i,-win),e=at(last,win);if(e===last)return 0;const hi=cum[i]<3?h0:hd(b,i),ho=hd(last,e);let sum=0,pv=hi;for(let k=i;k<e;k++){if(cum[k+1]-cum[k]<.3)continue;const q=hd(k,k+1);sum+=wrap(q-pv);pv=q}
  let a=wrap(ho-hi);const d=Math.abs(a)*DEG;if(d>150&&Math.sign(sum)!==Math.sign(a))a=-a;
  let kind=d<min?null:d<55?'slight':d<130?'turn':d<158?'sharp':'uturn';let ex=0;if(ring&&!walk&&o.exits){ex=o.exits(l.map(k=>p[k-1].r).slice(1),p[last].r);if(ex)kind='exit'}
  if(!kind)return d;const from=p[i-1].r,choice=ring||l.some(k=>o.choice(p[k-1].r,p[k].r,walk,p[k]));if(!choice)return d;
  const nx=J.find(k=>k>last+0&&gs.some(g=>g.i===k)),stop=nx?cum[nx]:1e9;let name='';for(let k=last;k<n&&cum[k]-cum[last]<45&&cum[k]<=stop;k++)if(p[k].r.name){name=p[k].r.name;break}
  if(kind==='slight'&&name&&name===from.name)return d;
  out.push({i,last,kind,side:a>0?0:1,a,name,path:name?'':{cy:'path',pd:'path',path:'path',dirt:'dirt',track:'dirt'}[p[last].r.k]||'',exit:ex});return d};
 for(const g of gs){const m=out.length;add(g.i,g.last,g.l,g.ring,12);/* left and at once right again: two turns, not "straight on" */
  if(out.length===m&&!g.ring&&g.l.length>1)for(const k of g.l)add(k,k,[k],0,6,60)}
 return out.filter((m,i)=>i===0||m.i>=out[i-1].i)}

export function createNav(o){const L=()=>TX[o.lang()]||TX.en,short=o.short||(s=>s);
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const el=document.createElement('div');el.id='nav';el.className='hidden';el.innerHTML='<svg viewBox="0 0 56 56" aria-hidden="true"></svg><div class="tx"><b></b><span aria-live="polite"></span><small></small></div><button type="button">✕</button>';o.box.prepend(el);
 const [svg,tx,btn]=el.children,[big,txt,sml]=tx.children;btn.onclick=()=>o.stop();
 const cache={};const put=(k,e,p,v)=>{if(cache[k]!==v){cache[k]=v;e[p]=v}};
 const dist=d=>{if(o.us){const f=d*3.281;return f<950?Math.max(20,Math.round(f/(f<300?20:50))*(f<300?20:50))+' ft':(d/1609.34).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+' mi'}const q=d<20?Math.max(5,Math.round(d/5)*5):d<300?Math.round(d/10)*10:Math.round(d/50)*50;return q<1000?q+' m':(d/1000).toLocaleString(o.lang()==='pt'?'pt-BR':o.lang(),{minimumFractionDigits:1,maximumFractionDigits:1})+' km'};
 let wp=null,p=null,cum=[],ms=[],ix=0,s=0,mode='',off=0,wrong=0,warned=null,retry=0,open=true,cur=null,passed=0,ended=false;
 function plan(q){mode=q.mode;const walk=q.mode!=='car';off=wrong=0;warned=null;ix=s=passed=0;ended=false;cur=null;retry=0;open=o.open(wp.x,wp.z);let r=o.route(q,wp,walk);if(!r){let f=o.snap(q.x,q.z,walk),t=f&&o.snap(wp.x,wp.z,walk,f);/* the player may be on a cut-off bit of street with a better one close by */const t2=o.snap(wp.x,wp.z,walk),f2=t2&&o.snap(q.x,q.z,walk,t2);if(f2&&t2!==t&&Math.hypot(f2.x-q.x,f2.z-q.z)<60){f=f2;t=t2}if(t)r=o.route(f,t,walk)||o.route(f,t,walk,true)}
  p=null;ms=[];if(!r||!r.length)return;p=r.filter((a,i)=>!i||Math.hypot(a.x-r[i-1].x,a.z-r[i-1].z)>.05||a.r!==r[i-1].r);cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z));ms=maneuvers(p,cum,o,q.h,walk)}
 const word=m=>{const l=L();return (m.kind==='exit'?l.exit(m.exit):l.turn[m.kind][m.side])+(m.name?l.on(short(m.name)):m.path?l[m.path]:'')},icon=m=>arrow(m.a,m.kind==='exit'?'ring':m.kind);
 const show=(ic,b,t,sm)=>{el.classList.remove('hidden');put('i',svg,'innerHTML',ic);put('b',big,'textContent',b);put('t',txt,'textContent',t);put('s',sml,'textContent',sm);if(cache.l!==L().stop){cache.l=L().stop;btn.setAttribute('aria-label',cache.l);btn.title=cache.l}};
 const done=()=>{o.say('🏁',L().arrived,3500);o.sfx('ding');nav.clear();return true};
 /* arrows on the pavement: they follow the route in the right-hand lane, yellow through a turn */
 const NA=16,GAP=6,TH=o.THREE;let arrows=null,tick=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(TH){const g=new TH.ShapeGeometry(new TH.Shape([[0,1.7],[1.3,.2],[1.3,-1.5],[0,0],[-1.3,-1.5],[-1.3,.2]].map(v=>new TH.Vector2(...v))));g.rotateX(Math.PI/2);
  arrows=new TH.InstancedMesh(g,new TH.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,toneMapped:false,fog:false,side:TH.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),NA);arrows.frustumCulled=false;arrows.visible=false;arrows.renderOrder=3;arrows.setColorAt(0,new TH.Color(1,1,1));o.scene.add(arrows)}
 const M=TH&&new TH.Matrix4(),Q=TH&&new TH.Quaternion(),V=TH&&new TH.Vector3(),W=TH&&new TH.Vector3(),EU=TH&&new TH.Euler(0,0,0,'YXZ'),CV=TH&&new TH.Color('#b06bff'),CY=TH&&new TH.Color('#ffd45c'),CC=TH&&new TH.Color();
 const spotAt=(d,j)=>{const T=cum[cum.length-1];d=Math.max(0,Math.min(T,d));while(j<p.length-2&&cum[j+1]<d)j++;while(j>0&&cum[j]>d)j--;const a=p[j],b=p[Math.min(j+1,p.length-1)],f=(d-cum[j])/((cum[Math.min(j+1,p.length-1)]-cum[j])||1);return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,j,r:a.r}};
 const lane=(r)=>!r||loop||r.k==='cy'||r.k==='pd'||r.k==='path'||r.ring||mode==='car'&&r.o?0:mode==='car'?r.w/4:Math.max(0,r.w/2-1.3);
 function paint(dt){if(!arrows)return;tick+=dt;arrows.visible=!!p&&cur!=='direct';if(!arrows.visible)return;const T=cum[cum.length-1],e0=gd?T%GAP:0,s0=Math.ceil((s+5-e0)/GAP)*GAP+e0;/* on a mission the route is found again every second: counting from its end keeps the arrows still */for(let i=0;i<NA;i++){const d=s0+i*GAP;let k=0;if(d<T-1){const c=spotAt(d,ix),a=spotAt(d-3.5,c.j),b=spotAt(d+3.5,c.j),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,off=(lane(a.r)+lane(c.r)+lane(b.r))/3,h=Math.atan2(dx,dz);
    const turn=ms.some(m=>d>cum[m.i]-9&&d<cum[m.last]+9),wave=calm?0:Math.max(0,Math.sin(tick*5-i*.7)),fade=Math.min(1,(NA-i)/4);k=(1+wave*.18)*fade*(mode==='car'?1:.7);
    EU.set(-Math.atan2(b.y-a.y,l),h,0);Q.setFromEuler(EU);V.set(c.x-dz/l*off,c.y+(o.lift??.2),c.z+dx/l*off);W.set(k,1,k);CC.copy(turn||loop?CY:CV).lerp(WH,wave*.25);arrows.setColorAt(i,CC)}
   if(!k)W.set(0,0,0);M.compose(V,Q,W);arrows.setMatrixAt(i,M)}arrows.instanceMatrix.needsUpdate=true;arrows.instanceColor.needsUpdate=true}
 /* arrows only, along a route found by the game (missions). ring: the route is a closed loop, as in a race */
 let gd=null,loop=0;
 function guide(dt,l,ring){if(!l||l.length<2){if(gd)nav.clear();return}const q=o.pos();if(gd!==l||mode!==q.mode){const same=gd===l;gd=l;mode=q.mode;cur=null;let a=ring?[...l,...l]:l;a=a.filter((v,i)=>!i||Math.hypot(v.x-a[i-1].x,v.z-a[i-1].z)>.05);if(a.length<2){nav.clear();return}
   p=a;cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z));loop=ring?p.length/2:0;ms=ring||p.some(v=>!v.r)?[]:maneuvers(p,cum,o,q.h,mode!=='car');if(!same)ix=0}
  const find=(a,b)=>{let m=1e9,k=ix;for(let i=a;i<b;i++){const d=Math.hypot(p[i].x-q.x,p[i].z-q.z)+Math.abs(cum[i]-cum[ix])*.05;if(d<m){m=d;k=i}}return k};
  let hi=ix;while(hi<p.length&&cum[hi]<cum[ix]+60)hi++;ix=find(Math.max(0,ix-8),hi);if(Math.hypot(p[ix].x-q.x,p[ix].z-q.z)>40)ix=find(0,p.length);if(loop&&ix>=loop)ix-=Math.floor(loop);
  const nx=p[Math.min(p.length-1,ix+1)],pv=p[Math.max(0,ix-1)],gl=Math.hypot(nx.x-pv.x,nx.z-pv.z)||1;s=Math.max(0,cum[ix]+Math.max(-4,Math.min(4,((q.x-p[ix].x)*(nx.x-pv.x)+(q.z-p[ix].z)*(nx.z-pv.z))/gl)));paint(dt)}
 const WH=TH&&new TH.Color(1,1,1);
 /* one look at where the player is: picks the instruction and fills the panel */
 function step(dt,w){const q=o.pos();if(w!==wp){wp=w;plan(q)}else if(q.mode!==mode)plan(q);
   const D=Math.hypot(wp.x-q.x,wp.z-q.z),l=L();if(D<12)return done();
   if(p){let b=1e9,bi=ix;for(let i=Math.max(0,ix-8);i<p.length&&cum[i]<cum[ix]+90;i++){const d=Math.hypot(p[i].x-q.x,p[i].z-q.z)+Math.abs(cum[i]-cum[ix])*.2;if(d<b){b=d;bi=i}}ix=bi;b=Math.hypot(p[bi].x-q.x,p[bi].z-q.z);const e=p[ix];s=Math.max(0,Math.min(cum[cum.length-1],cum[ix]));const nx=p[Math.min(p.length-1,ix+1)],pv=p[Math.max(0,ix-1)],gl=Math.hypot(nx.x-pv.x,nx.z-pv.z)||1,gx=(nx.x-pv.x)/gl,gz=(nx.z-pv.z)/gl;s=Math.max(0,s+Math.max(-4,Math.min(4,(q.x-e.x)*gx+(q.z-e.z)*gz)));
    const T=cum[cum.length-1],end=p[p.length-1],gap=Math.hypot(end.x-wp.x,end.z-wp.z);if(ended&&D>gap+40){plan(q);return false}
    off=!ended&&b>22&&!(ix===0&&b<Math.hypot(p[0].x-q.x,p[0].z-q.z)+1&&s<2&&off<=0&&b<60&&Math.abs(q.v)<1)?off+dt:0;if(off>1.2){plan(q);if(p&&Math.hypot(p[0].x-q.x,p[0].z-q.z)<22)o.say(null,L().again,1200);else off=-6;return false}
    const back=(Math.sin(q.h)*gx+Math.cos(q.h)*gz)<-.5;wrong=back?wrong+dt:0;
    if(!ended&&wrong>5&&Math.abs(q.v)>2){plan(q);wrong=.8}
    const togo=T-s;
    if(togo<10&&(gap<30||!open))return done();
    if(ended||togo<6){ended=true;cur='direct';const a=wrap(Math.atan2(wp.x-q.x,wp.z-q.z)-q.h);show(arrow(a,'free'),dist(D),q.mode==='car'?l.park:l.direct,'');return false}
    const total=l.left(dist(togo+(gap<30||!open?0:gap)));
    if(wrong>.7){cur='around';show(arrow(1,'uturn'),l.around,p[ix].r.name?short(p[ix].r.name):'',total);return false}
    while(passed<ms.length&&cum[ms[passed].last]<s-1)passed++;while(passed&&cum[ms[passed-1].i]>s+12)passed--;const k=passed,m=ms[k];
    if(!m){cur='dest';const f=p[Math.max(0,p.length-4)],a=wrap(Math.atan2(wp.x-end.x,wp.z-end.z)-Math.atan2(end.x-f.x,end.z-f.z)),sd=!open||gap<5||Math.abs(a)<.6?2:a>0?0:1;show(arrow(0,'flag'),dist(togo),gap<30||!open?l.dest[sd]:l.last[q.mode==='car'?0:1],'');return false}
    cur=m;const d=Math.max(0,cum[m.i]-s),n2=ms[k+1],near=Math.max(35,Math.abs(q.v)*4);
    if(d<near&&warned!==m){warned=m;o.sfx('nav')}
    show(icon(m),d<15?l.now:dist(d),word(m),(n2&&cum[n2.i]-cum[m.last]<60?l.then+': '+word(n2)+' · ':'')+total);return false}
   retry+=dt;if(retry>4)plan(q);const a=wrap(Math.atan2(wp.x-q.x,wp.z-q.z)-q.h);cur='direct';show(arrow(a,'free'),dist(D),l.direct,'');return false}
 const nav={
  guide,
  /* call it every frame; returns true on arrival */
  update(dt,w){if(gd)nav.clear();const r=step(dt,w);if(!r)paint(dt);return r},
  /* what is left of the route, for the line on the maps */
  line(){if(!p)return null;const q=o.pos();return [{x:q.x,z:q.z},...p.slice(Math.min(ix+1,p.length-1))]},
  /* "Centre Street · 850 m" for the map screen */
  summary(){if(!wp)return '';const e=p&&p[p.length-1];let nm='';if(e)for(let i=p.length-1;i>=0&&cum[cum.length-1]-cum[i]<40;i--)if(p[i].r.name){nm=short(p[i].r.name);break}return (nm?nm+' · ':'')+dist(p?cum[cum.length-1]-s:Math.hypot(wp.x-o.pos().x,wp.z-o.pos().z))},
  clear(){wp=p=cur=gd=null;loop=0;ms=[];el.classList.add('hidden');if(arrows)arrows.visible=false},
  get list(){return ms.map(m=>({...m,d:cum[m.i],x:p[m.i].x,z:p[m.i].z,text:word(m)}))},get cur(){return cur},get path(){return p},get at(){return s}};
 return nav}

/* A route finder for maps whose streets come without junctions (Serra Aberta): streets are joined where they touch or cross.
   roads: [{samp:[{x,z}], w, k, ...}]; pace(r,walk): metres per second on that street, 0 = not allowed. Gives {route,snap,choice}. */
export function makeGraph(roads,pace){const S=[],G=new Map(),C=8,key=(i,j)=>(i+2000)*5000+j+2000;
 for(const r of roads)r.samp.forEach((s,i)=>{const q={x:s.x,z:s.z,y:s.y,r,i,n:S.length,lk:[]};S.push(q);const k=key(Math.floor(s.x/C),Math.floor(s.z/C));let a=G.get(k);if(!a)G.set(k,a=[]);a.push(q)});
 const isEnd=q=>q.i===0||q.i===q.r.samp.length-1;
 for(const q of S){const near=new Map(),e=isEnd(q),i=Math.floor(q.x/C),j=Math.floor(q.z/C);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of G.get(key(i+a,j+b))||[]){if(t.r===q.r)continue;const d=Math.hypot(t.x-q.x,t.z-q.z);if(d<(e?6:2.3)&&d<(near.get(t.r)?.[0]??1e9))near.set(t.r,[d,t])}for(const [d,t] of near.values()){if(!q.lk.some(l=>l[0]===t))q.lk.push([t,d]);if(!t.lk.some(l=>l[0]===q))t.lk.push([q,d])}}
 /* which net a point belongs to */
 const u=S.map((_,i)=>i),f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i};for(const q of S){if(q.i)u[f(q.n)]=f(q.n-1);for(const [t] of q.lk)u[f(q.n)]=f(t.n)}
 const snap=(x,z,walk,from)=>{let b=1e9,o=null;for(const q of S){if(!pace(q.r,walk)||from&&f(q.n)!==f(from.n))continue;const d=(q.x-x)**2+(q.z-z)**2;if(d<b){b=d;o=q}}return o};
 const route=(a,b,walk)=>{const A=snap(a.x,a.z,walk),B=A&&snap(b.x,b.z,walk,A);if(!B)return null;const V=20,g=new Float64Array(S.length).fill(1e18),fr=new Int32Array(S.length).fill(-1),h=[],push=(n,c)=>{h.push([c+Math.hypot(S[n].x-B.x,S[n].z-B.z)/V,n,c]);let i=h.length-1;while(i){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}},pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][0]<h[c][0])c++;if(h[i][0]<=h[c][0])break;[h[c],h[i]]=[h[i],h[c]];i=c}}return t};
  g[A.n]=0;push(A.n,0);while(h.length){const [,n,c]=pop();if(c>g[n])continue;if(n===B.n)break;const q=S[n],go=(t,d)=>{const v=pace(t.r,walk);if(!v)return;const e=c+d/v;if(e<g[t.n]){g[t.n]=e;fr[t.n]=n;push(t.n,e)}};if(q.i)go(S[n-1],Math.hypot(S[n-1].x-q.x,S[n-1].z-q.z));if(q.i<q.r.samp.length-1)go(S[n+1],Math.hypot(S[n+1].x-q.x,S[n+1].z-q.z));for(const [t,d] of q.lk)go(t,d+4)}
  if(g[B.n]>1e17)return null;const o=[];for(let n=B.n;n>=0;n=fr[n])o.push(S[n]);return o.reverse()};
 const choice=(r1,r2,walk,p)=>{const seen=new Map(),st=[p];while(st.length){const q=st.pop();if(seen.has(q.r)||!pace(q.r,walk))continue;seen.set(q.r,isEnd(q)?1:2);for(const [t] of q.lk)st.push(t)}let n=0;for(const v of seen.values())n+=v;return n>2};
 return {route,snap,choice}}
