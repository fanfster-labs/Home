import {THREE,V,PI,sin,cos,abs,min,max,sqrt,floor,hypot,atan2,random,clamp,lerp,smooth,pick,Kit,meshes,MAT} from './kit.js';
import {PLAIN,U,createGfx} from './gfx.js';
import {gather,everybody,roomAt,touching,apart,walk,SIZE} from './crowd.js';
import {makeStick} from './stick.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {ROOMS,HALLS,OUT,ROOF,ALLCELL,CH,CW} from './rooms.js';
import {TYPES,PAINTS,ACC,build,route,where,isLob,colX,PLOT,roofX,roomNo,blank,Y0,DEP} from './building.js';
import {PLACES,LOVE,World,Sky,vehicle,SEAT,wT,waterMesh} from './world.js';
import {CREW,ALL,nm,fb,hello,makeBall,setFace,dropBall,wear,HATS,BR} from './balls.js';
import {fresh,item,kind,placed,slots,putAt,takeAt,resize,sizeCost,convert,autofill,rate,half,tip,runDay} from './plan.js';
import {sfx,music,startAudio,setMute} from './sound.js';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),num=n=>Math.round(n).toLocaleString('en');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const stars=n=>`<span class="sr" style="--p:${half(n)*20}%">★★★★★</span>`;

/* ================= Saved state ================= */
const KEY='countryball-hotel-1';let S=null,opt={mute:false,who:'br',trip:'family'};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({S:own,opt}))}catch(e){}};
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');if(o.opt){opt.mute=!!o.opt.mute;if(ALL.includes(o.opt.who))opt.who=o.opt.who;if(typeof o.opt.trip=='string')opt.trip=o.opt.trip}
 const q=o.S;if(q&&Object.hasOwn(TYPES,q.type)&&Object.hasOwn(PLACES,q.place)){const T=TYPES[q.type],c=q.cols|0,f=q.floors|0;if(c%2&&c>=T.cols[0]&&c<=T.cols[2]&&f>=T.floors[0]&&f<=T.floors[2]){const n=fresh(q.type,q.place);n.cols=c;n.floors=f;n.grid=blank(c,f);n.coins=1e9;
  for(let y=0;y<f;y++)for(let x=0;x<c;x++){const id=q.grid?.[y]?.[x];if(typeof id=='string'&&Object.hasOwn(ALLCELL,id)&&slots(n,id).some(s=>s.f==y&&s.c==x))putAt(n,id,{at:'cell',f:y,c:x})}
  for(let i=0;i<8;i++){const id=q.plots?.[i];if(typeof id=='string'&&Object.hasOwn(OUT,id))n.plots[i]=id}for(let i=0;i<2;i++){const id=q.roof?.[i];if(typeof id=='string'&&Object.hasOwn(ROOF,id))n.roof[i]=id}
  if(typeof q.name=='string')n.name=q.name.slice(0,26);if(PAINTS.includes(q.wall))n.wall=q.wall;if(ACC.includes(q.accent))n.accent=q.accent;n.price=[0,1,2].includes(q.price)?q.price:1;n.coins=Number.isFinite(q.coins)?q.coins:T.budget;n.free=!!q.free;n.day=q.day|0;if(Array.isArray(q.book))n.book=q.book.filter(b=>b&&ALL.includes(b.c)).map(b=>({c:b.c,st:+b.st||3})).slice(-60);S=n}}}catch(e){S=null}

/* ================= Renderer ================= */
const canvas=$('c'),R=new THREE.WebGLRenderer({canvas,antialias:PLAIN,powerPreference:'high-performance'});let dpr=min(devicePixelRatio||1,2);R.setPixelRatio(dpr);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=PLAIN?THREE.NeutralToneMapping:THREE.ACESFilmicToneMapping;R.toneMappingExposure=PLAIN?1:1.05;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.12,1700),ctl=new OrbitControls(cam,canvas);ctl.enableDamping=true;ctl.dampingFactor=.09;ctl.maxPolarAngle=1.53;ctl.minDistance=9;ctl.maxDistance=190;
const sky=new Sky(scene),world=new World(scene),roomLight=new THREE.PointLight('#FFE3B0',0,13,1.4);scene.add(roomLight);
const gfx=createGfx({renderer:R,scene,camera:cam,sun:sky.sun,sky});
let H=null,stage='',tod=0,todGo=0,cutOn=false,T0=0;
const isPhone=()=>innerWidth<=820;
function resizeView(){const w=innerWidth,h=innerHeight;if(PLAIN){R.setPixelRatio(dpr);R.setSize(w,h,false)}else gfx.resize(w,h);cam.aspect=w/h;cam.clearViewOffset();if(stage!='guest'){isPhone()?cam.setViewOffset(w,h,0,h*.25-22,w,h):cam.setViewOffset(w,h,-196,0,w,h)}cam.fov=stage=='guest'?58:w<h?62:46;cam.updateProjectionMatrix()}
addEventListener('resize',resizeView);
const lit=(tod,k)=>{const L=PLACES[k];sky.set(tod,L);if(PLAIN)return;gfx.air=sky.air;gfx.grade(sky.night,sky.dusk,L.look);gfx.lightFromSky(k,tod,sky.env)},light=()=>S&&lit(tod,S.place);
/* which pools and lakes can be seen, for their mirrors */
const mirrors=()=>{const a=[];scene.traverseVisible(o=>{if(o.userData.water)a.push(o)});gfx.waters=a};
function setTod(v,now){todGo=v;if(now){tod=v;light()}document.querySelectorAll('.btod').forEach(b=>b.textContent=['Day','Sunset','Night'][v])}
function rebuild(){if(H){scene.remove(H.root);H.root.traverse(o=>{if(o.isMesh&&o.geometry.type=='PlaneGeometry')o.geometry.dispose()})}H=build(S);scene.add(H.root);H.cut.visible=!cutOn;mkScreens();R.shadowMap.needsUpdate=true;resetNpcs();U.gHotel.value.set(H.W/2,H.roofY,H.flip?-DEP+4:-4,H.zc);mirrors()}
/* the film in the cinema */
const film=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return{t,m:new THREE.MeshBasicMaterial({map:t}),draw(T){const sc=floor(T/6)%3,u=(T%6)/6;g.fillStyle=['#8ED1F5','#2A2350','#FFD9A0'][sc];g.fillRect(0,0,256,128);g.fillStyle=['#7CC25B','#4B3F85','#D9874A'][sc];g.fillRect(0,92,256,36);if(sc==1){g.fillStyle='#fff';for(let i=0;i<20;i++)g.fillRect(i*53%256,i*37%84,2,2);g.fillStyle='#FFF3C4';g.beginPath();g.arc(210,28,15,0,7);g.fill()}for(let i=0;i<2;i++){const x=-20+u*300-i*52,y=78-abs(sin(T*6+i))*20;g.fillStyle=i?'#fff':'#E5322D';g.beginPath();g.arc(x,y,17,0,7);g.fill();g.fillStyle=i?'#E5322D':'#fff';g.beginPath();g.arc(x,y,17,i?0:PI,i?PI:0);g.fill();g.lineWidth=3;g.strokeStyle='#15161C';g.beginPath();g.arc(x,y,17,0,7);g.stroke();for(const s of[-5,7]){g.fillStyle='#fff';g.beginPath();g.ellipse(x+s,y-3,4,5,0,0,7);g.fill();g.lineWidth=1.5;g.stroke()}}t.needsUpdate=true}}})();
let filmOn=false;function mkScreens(){filmOn=false;for(const s of H.spots)if(s.act=='film'&&s.path){const m=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.5),film.m);m.position.copy(s.path[0]);m.rotation.y=s.ry+PI;H.inner.add(m);filmOn=true}}

/* ================= Emoji puffs and coin pops ================= */
const emT={},puffs=[];const emTex=e=>emT[e]||=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';let s=70;g.font=`800 ${s}px 'Baloo 2','Nunito',sans-serif`;const w=g.measureText(e).width;if(w>90)g.font=`800 ${s*90/w}px 'Baloo 2','Nunito',sans-serif`;g.lineWidth=9;g.strokeStyle='#17323C';g.lineJoin='round';if(/^[+\d]/.test(e))g.strokeText(e,48,52);g.fillStyle='#FFD24A';g.fillText(e,48,52);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false})})();
function puff(e,p,n=1,o={}){for(let i=0;i<n;i++){let q=puffs.find(q=>q.t>=q.d);if(!q){if(puffs.length>60)return;q={s:new THREE.Sprite(emTex(e))};q.s.renderOrder=6;scene.add(q.s);puffs.push(q)}q.s.material=emTex(e);q.t=-i*.12;q.d=o.d||1.5;q.p=V(p.x+(random()-.5)*(o.w??1.1),p.y+(o.y??1.7),p.z+(random()-.5)*(o.w??1.1));q.v=V((random()-.5)*1.1,(o.up??1.5)+random()*.7,(random()-.5)*1.1);q.z=o.z||.62;q.s.visible=false}}
function tickPuffs(dt){for(const q of puffs){if(q.t>=q.d)continue;q.t+=dt;if(q.t<0)continue;if(q.t>=q.d){q.s.visible=false;continue}const u=q.t/q.d;q.s.visible=true;q.p.addScaledVector(q.v,dt);q.v.multiplyScalar(1-dt*.8);q.s.position.copy(q.p);q.s.scale.setScalar(q.z*min(1,u*6)*(u>.75?(1-u)*4:1))}}

/* ================= Things to do ================= */
/* m: which bar it fills, g: which wishes it answers, p: how it looks, f: face, e: what floats up */
const A=(t,m,g,p,f,e,d,say)=>({t,m,g:g.split(' '),p,f,e,d,say});
const ACTS={
 sleep:A('Jump into bed','calm','','lie','sleep','💤',5),
 bath:A('Take a bubble bath','calm','calm','soak','love','🫧',5,'Bubbles on my head!'),
 tv:A('Watch a little TV','fun','show','still','happy','📺',4,'Ooh, cartoons!'),
 toys:A('Play with the blocks','fun','play','hop','joy','🧱',4,'I built a tiny hotel.'),
 rocket:A('Fly the rocket','wow','play learn','shake','stars','🚀',5,'3… 2… 1… Lift-off!'),
 treasure:A('Open the treasure chest','fun','play','hop','joy','🪙',4,'Arrr! It is full of gold!'),
 candy:A('Nibble the cupcake chair','food','food play','eat','yum','🧁',4,'It is a real cupcake!'),
 fish:A('Watch the fish','calm','learn calm','still','love','🐠',5,'That one looks like my uncle.'),
 piano:A('Play the grand piano','wow','show','bob','joy','🎵',5,'Ta-daaa!'),
 cocoa:A('Drink hot chocolate','food','food','eat','yum','☕',4,'With extra marshmallows.'),
 feast:A('Fill a plate at the buffet','food','food','eat','yum','🍕',5,'One of everything, please!'),
 run:A('Run on the treadmill','fun','sport','roll','push','💦',5,'I am a ball. Running is rolling!'),
 lift:A('','fun','','','calm','',0),
 weights:A('Lift the weights','fun','sport','squat','push','💪',5,'So… heavy…'),
 massage:A('Get a massage','calm','calm','lie','chill','✨',5,'Ahhh. Just a bit to the left.'),
 soak:A('Soak in the warm tub','calm','calm water','soak','chill','🫧',5,'Warm like soup.'),
 arcade:A('Play a video game','fun','play','shake','wow','👾',5,'New high score!'),
 film:A('Watch the film','fun','show','still','wow','🍿',7,'Shh, this is the good part.'),
 pit:A('Dive into the ball pit','fun','play','bounce','joy','🔵',5,'So many cousins in here!'),
 kslide:A('Go down the slide','fun','play','ride','joy','⭐',3.4,'Wheee!'),
 read:A('Read a book by the fire','wow','learn calm','still','chill','📖',5,'This book is about me!'),
 dance:A('Dance!','fun','show play','dance','cool','🎶',6,'Look at my moves!'),
 hat:A('Try on a silly hat','fun','','spin','stars','🎩',2.4),
 bowl:A('Roll a bowling ball','fun','sport play','throw','joy','🎳',4.5,'Strike! Sorry, cousin.'),
 throne:A('Sit on the throne','wow','show','bob','cool','👑',4,'Everybody bow!'),
 desk:A('Say hello','wow','','','happy','',0),
 swim:A('Jump in the water','fun','water','','joy','💦',0),
 wslide:A('Ride the water slide','fun','water play','ride','wow','💦',6,'Waaaaaah! Again!'),
 swing:A('Swing really high','fun','play','swing','joy','🍃',6,'I can see my room from here!'),
 bounce:A('Bounce!','fun','play sport','bounce','joy','⭐',5,'Boing! Boing! Boing!'),
 golf:A('Putt the ball','fun','sport','throw','happy','⛳',4,'Hole in one!'),
 tennis:A('Play tennis','fun','sport','rally','push','🎾',6,'Game, set and ball!'),
 wish:A('Make a wish','wow','calm learn','bob','chill','🪙',4,'I wished for more pancakes.'),
 marsh:A('Toast a marshmallow','food','food calm','eat','yum','🔥',4.5,'Crunchy outside, gooey inside.'),
 ice:A('Get an ice cream','food','food','eat','yum','🍦',4,'Three scoops. Maybe four.'),
 feed:A('Feed the alpaca','wow','learn','hop','love','🦙',4.5,'It sneezed on me. I love it.'),
 honk:A('Honk the fire engine','fun','play','shake','joy','🚒',3,'NEE-NAW! NEE-NAW!'),
 heli:A('Fly in the helicopter','wow','view play','heli','wow','☁️',15,'The hotel looks so tiny!'),
 juice:A('Sip a fancy juice','food','food view','eat','cool','🍹',4.5,'It has a tiny umbrella!'),
 stars:A('Look through the telescope','wow','learn view','still','stars','🪐',5,'I can see Saturn and its rings!'),
 view:A('Enjoy the view','calm','view calm','still','love','💛',4,'What a view!')
};
const spotAct=s=>s.act=='lift'&&s.loc!='lift'?'weights':s.act;
const WISH={water:['Splash in some water','No water to splash in here','a pool'],food:['Eat something yummy','Nothing to eat here','something to eat'],play:['Play until you are dizzy','Nowhere to play here','a place to play'],calm:['Relax and do nothing','No cosy place to relax here','a cosy place to relax'],sport:['Do some sport','No sport here','some sport'],show:['Watch a show or dance','No films or dancing here','films and dancing'],learn:['Discover something new','Nothing new to discover here','something new to discover'],view:['See the view from high up','No high viewpoint here','a high viewpoint']};
const TRIPS={family:['Family trip','Two little ones come along',['play','food','water','show']],chill:['Lazy weekend','Nap, snack, nap again',['calm','food','water','view']],sport:['Sporty holiday','Never sits still',['sport','water','food','play']],curious:['Curious explorer','Wants to know everything',['learn','view','food','calm']],star:['Famous pop star','Expects the very best',['show','calm','view','food']],work:['Work trip','Two meetings, then fun',['sport','food','show','calm']]};
if(!Object.hasOwn(TRIPS,opt.trip))opt.trip='family';
function pose(b,a,u,t,s){/* u goes 0..1, t in seconds */const B=b.userData.body;B.rotation.set(0,0,0);B.scale.setScalar(BR);B.position.set(0,BR,0);b.rotation.y=s.ry;let x=s.x,y=s.y,z=s.z;
 const sq=k=>B.scale.set(BR*(1+k*.5),BR*(1-k),BR*(1+k*.5));
 switch(a.p){
  case'lie':B.rotation.x=-.8;B.position.y=BR*.95;sq(.04+sin(t*2)*.03);break;
  case'soak':y-=.05+sin(t*2)*.04;break;
  case'hop':y+=abs(sin(t*5))*.55;break;case'bob':B.rotation.z=sin(t*4)*.16;break;
  case'shake':B.rotation.z=sin(t*17)*.06;B.rotation.x=sin(t*13)*.05;break;
  case'eat':sq(max(0,sin(t*9))*.13);break;
  case'roll':B.rotation.x=t*9;y+=abs(sin(t*9))*.08;break;
  case'squat':sq((sin(t*3.2)+1)*.14);break;
  case'bounce':{const k=abs(sin(t*2.6));y+=k*(s.act=='bounce'?4.2:1);B.rotation.x=s.act=='bounce'?floor(t*2.6/PI)%2*smooth(((t*2.6/PI)%1))*2*PI:0;if(k<.15)sq(.25);break}
  case'dance':B.rotation.z=sin(t*7)*.25;y+=abs(sin(t*7))*.35;b.rotation.y=s.ry+(floor(t/1.8)%2?t*5:sin(t*3.5)*.7);break;
  case'spin':b.rotation.y=s.ry+t*6;break;
  case'throw':case'rally':B.rotation.x=sin(t*5)*.18;break;
  case'ride':{const c=s.curve||=new THREE.CatmullRomCurve3(s.path,false,'catmullrom',.4),k=u*u*.35+u*.65,p=c.getPointAt(min(1,k)),q=c.getTangentAt(min(1,k));x=p.x;y=p.y;z=p.z;b.rotation.y=atan2(q.x,q.z);B.rotation.x=clamp(-q.y*.9,-.8,.8);break}
  case'swing':{const h=s.h||2.9,g=sin(t*2.1)*min(1,t/2.2)*1.05*(u>.9?(1-u)*10:1);y=s.y+h-cos(g)*h;z+=sin(g)*h*cos(s.ry);x+=sin(g)*h*sin(s.ry);B.rotation.x=-g;break}
 }b.position.set(x,y,z)}
/* balls that fly or roll along a path: golf, tennis, bowling */
const toyM={golf:['#FFFFFF',.17],tennis:['#D8F03C',.2],bowl:['#2F7FC1',.3]};
function toy(o,a,t,d){const k=toyM[a];if(!k||!o.s.path)return;if(!o.toy){o.toy=new THREE.Mesh(new THREE.SphereGeometry(k[1],14,10),new THREE.MeshLambertMaterial({color:k[0]}));scene.add(o.toy)}const p=o.s.path;if(a=='tennis'){const q=(t%2.4)/1.2,u=q<1?q:2-q;o.toy.position.lerpVectors(p[0],p[1],u);o.toy.position.y+=sin(u*PI)*1.6}else{const u=smooth(clamp((t-.6)/(d-1.9),0,1));o.toy.position.lerpVectors(p[0],p[1],u);if(a=='golf'&&u==1)o.toy.visible=false}}
const noToy=o=>{if(o.toy){scene.remove(o.toy);o.toy.geometry.dispose();o.toy.material.dispose();o.toy=null}};

/* ================= Other guests ================= */
let npcs=[],staff=null,npcWant=0,npcSpeed=1;
function resetNpcs(){for(const n of npcs){dropBall(n.b);noToy(n)}npcs=[];if(staff)dropBall(staff);staff=null;const s=H.spots.find(s=>s.act=='staff');if(s){staff=makeBall('ch');const h=wear('bell');staff.userData.body.add(h);staff.position.set(s.x,s.y,s.z);staff.rotation.y=s.ry;scene.add(staff)}}
const busy=s=>npcs.some(n=>n.s==s);
function npcSpot(n){const L=H.spots.filter(s=>!['staff','lift','desk','throne'].includes(s.act)&&ACTS[s.act]&&!['ride','heli'].includes(ACTS[s.act].p)&&s.loc!='none'||s.act=='lift'&&s.loc=='cell').filter(s=>!busy(s)&&!(stage=='guest'&&!s.npc&&(s.act!='sleep'&&s.act!='view'&&!ROOMS[s.id])&&random()<.8)&&!(G&&G.room&&s.loc=='cell'&&s.f==G.room.f&&s.c==G.room.c)&&!taken(s,n));return L.length?pick(L):null}
/* somebody is there, or so close that two would not fit */
const close=(a,b)=>abs(a.y-b.y)<1.25&&hypot(a.x-b.x,a.z-b.z)<1.6,taken=(s,n)=>npcs.some(o=>o!=n&&close(o.s,s))||!!G&&(close(P.b.position,s)||!!P.auto&&close(P.auto.s,s));
/* the guest wants to be here: off you go */
function leaveSpot(n,hi){if(n.path)return;n.t=n.d+1;n.go=1;if(hi)say(pick(['Your turn!','All yours!','I was just leaving!']),n.b,1.8)}
const newTrip=(n,s)=>{noToy(n);n.path=route(H,S,n.b.position,s);n.f=where(H,S,n.b.position).f||0;n.s=s;n.w={};n.go=0;n.b.userData.body.rotation.set(0,0,0)};
/* everybody who takes up room in this frame */
function people(dt){const L=[];for(const n of npcs){const b=n.b,r=SIZE*b.scale.x,a=n.path?null:ACTS[spotAct(n.s)];if(a&&a.p=='swing')for(const k of[-1.5,0,1.5])L.push({p:{x:n.s.x+sin(n.s.ry)*k,y:n.s.y,z:n.s.z+cos(n.s.ry)*k},r,o:b,n});else L.push({p:b.position,r,o:b,n})}if(staff)L.push({p:staff.position,r:SIZE,o:staff});if(G){const on=G.out;if(on)L.push({p:P.b.position,r:SIZE,o:P.b,me:1});P.kids.forEach(k=>k.userData.down&&L.push({p:k.position,r:SIZE*k.scale.x,o:k,kid:1}))}gather(L,dt)}
/* walls and furniture, for those who leave the straight way */
const wall=(x,z,y)=>{for(const s of H.solids)if(x>s.x0-.58&&x<s.x1+.58&&z>s.z0-.58&&z<s.z1+.58&&s.y1>y+.5&&s.y0<y+1.3)return true;return false};
/* out of the elevator, next to whoever stands there */
const stepOut=(q,r,me)=>{for(const o of[0,1.7,-1.7,3.4,-3.4,5.1,-5.1]){const p={x:q.x+o,y:q.y,z:q.z};if(abs(p.x)<H.W/2-.8&&roomAt(p,r,me)&&(!o||!wall(p.x,p.z,p.y)))return p}return null};
function addNpc(door){const at=door&&{x:random()*4-2,y:0,z:37};if(at&&(!roomAt(at,1)||G&&hypot(cam.position.x-at.x,cam.position.z-at.z)<34))return;const s=npcSpot();if(!s)return;const b=makeBall(pick(CREW),.9+random()*.12),n={b,s,t:0,path:null,say:0};if(random()<.18)b.userData.body.add(wear(pick(Object.keys(HATS))));scene.add(b);npcs.push(n);if(door){b.position.set(at.x,0,at.z);n.w={};n.path=route(H,S,b.position,s)}else{b.position.set(s.x,s.y,s.z);n.d=3+random()*9}return n}
function tickNpcs(dt,t){if(!H)return;if(npcs.length<npcWant&&random()<dt*4)addNpc(stage=='day'||stage=='guest');
 for(const n of npcs){const b=n.b,a=ACTS[spotAct(n.s)];
  if(n.path){const q=n.path[0],w=n.w||={},R=SIZE*b.scale.x,v=3.4*npcSpeed*dt,hx=b.position.x,hz=b.position.z;
   if(n.f!=null&&q.f!=null&&q.f!=n.f&&abs(q.y-b.position.y)>1&&q.k[0]=='L'){const o=stepOut(q,R,b);if(o){b.position.set(o.x,o.y,o.z);n.f=q.f;w.q=q;w.stuck=0;n.path.shift()}}
   else{const end=n.path.length<2;if(walk(b.position,R,b,q,v,dt,w,wall,null,end)){n.f=q.f;n.path.shift();if(!n.path.length){n.path=null;n.t=0;n.d=5+random()*9;if(n.s.act=='swim')n.ring||=(()=>{const r=wear('ring');b.userData.body.add(r);return r})();if(stage=='day'&&random()<.8)coinPop(b.position)}}
    else{/* pushed: step aside. No way through: think of something else, and let the other one pass */const h=touching(b.position,R,b);if(h){const x=b.position.x,z=b.position.z;apart(b.position,R,b,null,dt*4);if(wall(b.position.x,b.position.z,b.position.y)&&!wall(x,z,b.position.y)){b.position.x=x;b.position.z=z}}
     const o=w.by,mine=o&&o.n&&o.n.path?npcs.indexOf(o.n)<npcs.indexOf(n)?1.1:3:1.6;if(w.stuck>mine/npcSpeed**.5){if(o&&o.n&&!o.n.path)leaveSpot(o.n);const s=npcSpot(n);if(s)newTrip(n,s);else w.stuck=0}}
    const mx=b.position.x-hx,mz=b.position.z-hz;if(n.path&&hypot(mx,mz)>v*.2)b.rotation.y=turn(b.rotation.y,atan2(mx,mz),dt*8);n.mv=lerp(n.mv??1,min(1,hypot(mx,mz)/v),min(1,dt*8))}
   if(q)b.position.y=lerp(b.position.y,q.y,min(1,dt*10));const B=b.userData.body;B.rotation.set(0,0,sin(t*9*npcSpeed**.5+b.userData.seed)*.09);B.position.y=BR+abs(sin(t*9*npcSpeed**.5+b.userData.seed))*.17*(n.mv??1);B.scale.setScalar(BR);setFace(b,n.wow>t?'wow':'happy',t);if(n.ring)n.ring.visible=false}
  else{n.t+=dt;if(n.s.act=='swim'){const k=min(1,dt*1.3);b.position.set(lerp(b.position.x,n.s.x+sin(n.t*.35+b.userData.seed)*2.6,k),n.s.y-BR+.06+sin(t*2+b.userData.seed)*.06,lerp(b.position.z,n.s.z+cos(n.t*.27+b.userData.seed)*1.6,k));apart(b.position,SIZE*1.25,b);if(n.ring)n.ring.visible=true;b.userData.body.rotation.set(0,0,sin(t*1.7)*.1);b.userData.body.position.y=BR;setFace(b,'joy',t)}else{pose(b,a,0,n.t,n.s);setFace(b,a.f=='push'&&t%4<2?'happy':a.f,t);toy(n,n.s.act,n.t%5,5)}
   if(a.e&&(n.say-=dt)<0){n.say=2.2+random()*2.5;if(b.position.distanceToSquared(cam.position)<2600)puff(a.e,b.position,1,{z:.5})}
   if(n.t>n.d*(npcSpeed>1?.4:1)){const s=npcSpot(n);if(s)newTrip(n,s);else n.t=0}}}
 if(staff){const B=staff.userData.body;B.position.y=BR+max(0,sin(t*1.6))*.05;let f='calm';if(G&&P.pos.distanceTo(staff.position)<7){f='happy';staff.rotation.y=turn(staff.rotation.y,atan2(P.pos.x-staff.position.x,P.pos.z-staff.position.z),dt*5)}setFace(staff,f,t)}}
/* the same, but the head never whips round */
const look1=(a,b,dt,k,most)=>{const d=turn(a,b,dt*k)-a;return a+clamp(d,-most*dt,most*dt)};
const turn=(a,b,k)=>{let d=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI;return a+d*min(1,k)};
function coinPop(p){puff('🪙',p,1,{z:.9,up:2.4});sfx('coin',.35)}

/* ================= Pictures for the cards: shot with the real 3D engine ================= */
const PIC={};
function shoot(key,cx,cy,cz,tx,ty,tz,fov=34){const w=256,h=176;R.setPixelRatio(1);R.setSize(w,h,false);const c=new THREE.PerspectiveCamera(fov,w/h,.1,1700);c.position.set(cx,cy,cz);c.lookAt(tx,ty,tz);sky.follow(0,0,0,c.position);R.shadowMap.needsUpdate=true;const ex=R.toneMappingExposure;if(!PLAIN)R.toneMappingExposure=1.4;R.render(scene,c);R.toneMappingExposure=ex;const q=document.createElement('canvas');q.width=w;q.height=h;q.getContext('2d').drawImage(canvas,0,0,w,h);PIC[key]=q.toDataURL('image/jpeg',.82)}
const demo=(type,place,seed)=>{const s=fresh(type,place);autofill(s,1);return s};
async function takePictures(){const keep=S,breathe=()=>new Promise(r=>setTimeout(r,0)),L=$('loading');
 /* places */let i=0;for(const k in PLACES){S=demo('family',k);world.build(k);lit(0,k);world.tick(3,.01,V(0,10,60),null);const c={beach:[-34,13,24,20,1,90],city:[-50,18,70,10,18,-80],snow:[-60,14,70,10,18,-120],desert:[-60,12,72,30,10,-120],jungle:[-20,16,78,-45,15,-60],lake:[-44,20,16,12,0,110],sea:[-30,7,58,-70,9,20],moon:[0,9,-20,70,62,170]}[k];shoot('p:'+k,...c,k=='moon'?52:44);L.textContent=['Fluffing the pillows…','Polishing the bell…','Counting the towels…'][floor(i++/3)];await breathe()}
 /* hotels */world.build('lake');world.tick(3,.01,V(0,10,60),null);lit(0,'lake');for(const k in TYPES){S=demo(k,'lake');S.name=TYPES[k].names[0];S.plots.fill(null);const h=build(S);scene.add(h.root);U.gHotel.value.set(h.W/2,h.roofY,h.flip?-DEP+4:-4,h.zc);const d=max(h.W*1.02,h.roofY*2.1)+13;shoot('t:'+k,-d*.5,h.roofY*.55+7,d*.98,0,h.roofY*.47+1,-4);scene.remove(h.root);await breathe()}
 /* rooms and halls, outside, roof */world.clear();scene.fog.density=0;const st=new THREE.Group();scene.add(st);for(const[set,cell]of[[ALLCELL,1],[OUT,0],[ROOF,0]]){let n=0;for(const id in set){const D=set[id],k=new Kit;D.build(k);const dn=k.done(),m=meshes(dn,cell);for(const w of dn.water){m.add(waterMesh(w.x,w.y,w.z,w.w,w.d,'pool'))}for(const s of dn.spots)if(s.act=='film'){film.draw(1.6);const e=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.5),film.m);e.position.copy(s.path[0]);e.rotation.y=s.ry+PI;m.add(e)}st.clear();if(cell){const b=new Kit;b.b(0,-.02,-4,D.w*8,3.9,.1,D.wall||'#eee');st.add(meshes(b.done(),1))}st.add(m);/* the card room stands alone: eight metres per space, lit by its own lamps */U.gHotel.value.set(cell?D.w*4:0,4.2,-4,-9.7);st.position.z=cell?-4:0;if(cell)shoot(id,D.w>1?-1:-.6,4.6,D.w>1?21:14.6,0,1.55,-.6,D.w>1?37:36);else shoot(id,-8.5,set==ROOF?10:12.5,set==ROOF?15:22,0,.9,-.3,set==ROOF?38:39);if(++n%6==0)await breathe()}}scene.remove(st);U.gHotel.value.set(0,0,0,0);S=keep}

/* ================= Workshop ================= */
/* own: the player's hotel. S: what is on screen, which is a furnished example while the own hotel is still empty and you look at types or places. */
let own=null,tab='rooms',hold=null,spot=null,sel=null,hist=[],vk='';
const body=$('body'),foot=$('foot'),WORK=['plan1','plan2','build'];
const ceilN=n=>Math.ceil(n*.8),guestsIn=()=>{npcWant=min(8,ceilN(placed(S).filter(p=>ROOMS[p.id]).length))};
function show(st){stage=st;const W=WORK.includes(st);$('panel').classList.toggle('hidden',!W);$('tabs').classList.toggle('hidden',st!='build');$('top').classList.toggle('hidden',!W);$('guest').classList.toggle('hidden',st!='guest');if(st!='build'){hold=spot=sel=null;$('bar').classList.add('hidden')}$('steps').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-selected',WORK[i]==st));ctl.enabled=st!='guest';music(st=='guest'?'guest':'build');resizeView();glows();overlay()}
const card=(id,pic,t,d,o='')=>`<button class="cd" data-id="${id}" aria-pressed="${!!o.on}"><img src="${pic}" alt="" draggable="false">${o.tag||''}<span><b>${esc(t)}</b><small>${d}</small></span></button>`;
/* show the right hotel for this step */
function sync(){const ex=stage!='build'&&!placed(own).length,w=world.id!=own.place||!world.g;if(ex){if(!S||S===own||S.type!=own.type||S.place!=own.place)S=demo(own.type,own.place);S.name=own.name}else S=own;if(w)world.build(own.place);light();rebuild();if(ex)npcWant=6;else guestsIn();npcSpeed=1}
function go(st){if(st==stage)return;const was=stage;show(st);if(st=='build'){sync();setTab(tab)}else{const y=S;sync();if(was=='build'||y!==S&&!WORK.includes(was))vk='';setCut(false);if(vk!='hero')view('hero');plan()}save()}
function plan(){const a=stage=='plan1',y=body.dataset.s==stage?body.scrollTop:0;body.dataset.s=stage;body.className='pscroll big';
 body.innerHTML=a?`<h2 class="lab">Kind of hotel</h2><div class="cards">${Object.entries(TYPES).map(([k,T])=>card(k,PIC['t:'+k],T.n,`<span class="st" style="padding:0" role="img" aria-label="${T.tier} stars">${'★'.repeat(T.tier)}</span> ${num(T.budget)} coins to start`,{on:own.type==k})).join('')}</div>`:`<h2 class="lab">Where in the world?</h2><div class="cards">${Object.entries(PLACES).map(([k,L])=>card(k,PIC['p:'+k],L.n,L.d,{on:own.place==k})).join('')}</div>`;
 body.scrollTop=y;body.onclick=e=>{const b=e.target.closest('.cd');if(!b)return;const id=b.dataset.id;if(id==(a?own.type:own.place))return;sfx('pop');mark();if(a){const[n,lost]=convert(own,id);own=n;if(lost)toast(`${lost} thing${lost>1?'s':''} did not fit, so you got the coins back.`)}else own.place=id;sync();view('hero');plan();save()};footer()}
function footer(){const L=PLACES[own.place],T=TYPES[own.type],r=rate(own);topBar(r);
 if(stage!='build'&&!r.rooms){foot.innerHTML=`<p class="tip"><b>${stage=='plan1'?T.n:L.n}</b> ${stage=='plan1'?T.d:`Guests here love ${L.love.map(l=>LOVE[l]).join(' and ')}.`}</p><button class="go" id="next">Start building</button>`;$('next').onclick=()=>{sfx('bell');go('build')};return}
 const q=stage=='plan2'?[L.n,`Guests here love ${L.love.map(l=>LOVE[l]).join(' and ')}.`]:stage=='plan1'?[T.n,T.d]:tip(own);
 foot.innerHTML=`<div class="tipr"><p class="tip" aria-live="polite"><b>${q[0]}</b> ${q[1]}</p>${q[2]?'<button class="sbtn" id="bTip">Show me</button>':''}</div><div class="gos"><button class="go two" id="bDay" ${r.rooms?'':'disabled'}>Open for a day</button><button class="go" id="bGuest" ${r.rooms?'':'disabled'}>Be a guest</button></div>`;
 $('bDay').onclick=startDay;$('bGuest').onclick=pickGuest;if(q[2])$('bTip').onclick=()=>{sfx('pop');const ids=q[2];setTab(tabOf(ids[0]));const c=ids.map(i=>body.querySelector(`.cd[data-id=${i}]`)).filter(Boolean);c.forEach(b=>b.classList.add('hint'));c[0]?.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'})}}
function buildMode(){show('build');sync();vk=vk=='cut'?'':vk;setTab(tab);save()}
function preview(type,place){own=fresh(type,place);own.name=pick(TYPES[type].names);hist=[];S=null;vk='';show('plan1');setCut(false);sync();view('hero');plan()}

let camGo=null;
function view(k,now){vk=typeof k=='string'?k:'room';const W=H.W,h=H.roofY,asp=max(.5,(innerWidth-(isPhone()?0:390))/(isPhone()?innerHeight*.5:innerHeight)),fit=(w,hh)=>max(w/asp,hh)*(isPhone()?k=='hero'?1.4:1.72:1.28);let p,t;
 if(k=='hero'){const d=fit(W*1.02+8,h+12)+9;t=V(0,h*.45,0);p=V(-d*.5,h*.5+d*.2,d*.9)}
 else if(k=='cut'){const d=fit(W+3,h+6);t=V(0,h*.5+.6,-3);p=V(0,h*.5+d*.1,d)}
 else if(k=='yard'){const d=fit(72,30);t=V(0,0,15);p=V(0,d*.62,15+d*.85)}
 else if(k=='roof'){const d=fit(W*.95,14);t=V(0,h,-5.7);p=V(-d*.2,h+d*.5,-5+d*.8)}
 else{t=V(k.x,k.y+1.9,k.z);const d=k.w>1?17:12.5;p=V(k.x+(H.flip?-.5:.5),k.y+4,k.z+d)}
 if(p.y<2)p.y=2;if(now||calm){ctl.target.copy(t);cam.position.copy(p);camGo=null}else camGo={p,t,p0:cam.position.clone(),t0:ctl.target.clone(),u:0}}
function setCut(v,mv){cutOn=v;if(H)H.cut.visible=!v;mirrors();R.shadowMap.needsUpdate=true;$('bCut').textContent=v?'Outside':'Inside';if(mv)view(v?'cut':'hero');glows()}
/* turn the hotel so that the spaces for this kind of thing can be seen */
function reveal(k){if(k=='cell'){if(!cutOn||vk!='cut'&&vk!='room')setCut(true,1)}else{const v=k=='roof'?'roof':'yard';if(cutOn)setCut(false);if(vk!=v)view(v)}}
const KINDS={rooms:'cell',inside:'cell',outside:'plot',roof:'roof'},SETS={rooms:[ROOMS,'Guest rooms'],inside:[HALLS,'Food and fun inside'],outside:[OUT,'In the garden'],roof:[ROOF,'On the roof']},tabOf=id=>ROOMS[id]?'rooms':HALLS[id]?'inside':OUT[id]?'outside':'roof';
function setTab(t){const k=KINDS[t];if(tab!=t)body.scrollTop=0;tab=t;hold=sel=null;if(spot&&spot.at!=k)spot=null;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==t));if(k)reveal(k);else{setCut(false);if(vk!='hero')view('hero')}panel()}
/* what fits where: s is one space, from is the thing that would move out first */
const less=from=>{if(!from)return own;const c=structuredClone(own);takeAt(c,from);return c};
const can=(id,from)=>own.free||own.coins+(from?item(from.id).cost:0)>=item(id).cost;
function fit(id,s,from){if(!s||kind(id)!=s.at)return null;const L=slots(less(from),id);if(s.at!='cell')return L.find(q=>q.i==s.i)||null;const w=item(id).w,M=L.filter(q=>q.f==s.f&&q.c<=s.c&&s.c<q.c+w);return M.find(q=>q.c==s.c)||M[0]||null}
function empties(k){const a=[];if(!k||k=='cell')own.grid.forEach((r,f)=>r.forEach((v,c)=>!v&&!isLob(own,f,c)&&a.push({at:'cell',f,c})));if(!k||k=='plot')own.plots.forEach((v,i)=>v||a.push({at:'plot',i}));if(!k||k=='roof')own.roof.forEach((v,i)=>v||a.push({at:'roof',i}));return a}
const info=(id,D)=>ROOMS[id]?`${D.d}. Sleeps ${D.cap}.`:D.d+'.';
function panel(){const y=body.scrollTop;body.dataset.s='build';body.className='pscroll';
 if(SETS[tab]){const[set,h]=SETS[tab],from=spot?.from,all=Object.entries(set),L=spot?all.filter(([id])=>fit(id,spot,from)):all;
  body.innerHTML=(spot?`<div class="ask"><h2 class="lab">${from?`Swap the ${item(from.id).n.toLowerCase()} for…`:'What goes here?'}</h2><button class="sbtn" id="noS">Cancel</button></div>`:`<h2 class="lab">${h}</h2>`)+`<div class="cards">${L.map(([id,D])=>{const n=placed(own).filter(p=>p.id==id).length;return card(id,PIC[id],D.n,info(id,D),{on:hold?.id==id&&!hold.from,tag:`<em class="${can(id,from)?'':'no'}">${num(D.cost)}</em>${n?`<i>×${n}</i>`:''}`})}).join('')}</div>${L.length<all.length?'<p class="note">Bigger rooms need two empty spaces side by side.</p>':''}`;
  if(spot)$('noS').onclick=()=>{spot=null;sfx('pop');panel()}}
 else{const T=TYPES[own.type],sw=(a,c,k)=>`<div class="sws" data-k="${k}">${a.map(x=>`<button style="--c:${x}" data-c="${x}" aria-pressed="${x==c}" aria-label="Colour ${x}"></button>`).join('')}</div>`;
  body.innerHTML=`<h2 class="lab">Name on the sign</h2><input type="text" id="name" maxlength="26" value="${esc(own.name)}" aria-label="Hotel name" autocomplete="off"><h2 class="lab">Walls</h2>${sw(PAINTS,own.wall,'wall')}<h2 class="lab">Roof and details</h2>${sw(ACC,own.accent,'accent')}<h2 class="lab">Size</h2><div class="step"><b>${own.floors} floor${own.floors>1?'s':''}<small>one more costs ${num(sizeCost(own,'floors'))} coins</small></b><button data-r="floors,-1" aria-label="One floor less" ${own.floors<=T.floors[0]?'disabled':''}>−</button><button data-r="floors,1" aria-label="One floor more" ${own.floors>=T.floors[2]?'disabled':''}>+</button></div><div class="step"><b>${own.cols} spaces wide<small>two more cost ${num(sizeCost(own,'cols'))} coins</small></b><button data-r="cols,-1" aria-label="Narrower" ${own.cols<=T.cols[0]?'disabled':''}>−</button><button data-r="cols,1" aria-label="Wider" ${own.cols>=T.cols[2]?'disabled':''}>+</button></div>
  <h2 class="lab">Price for one night</h2><div class="row" id="price">${['Bargain','Fair','Fancy'].map((t,i)=>`<button class="sbtn" data-p="${i}" aria-pressed="${own.price==i}">${t}</button>`).join('')}</div>
  <h2 class="lab">Graphics</h2><div class="row" id="gfx">${[['auto','Auto'],['high','High'],['medium','Medium'],['low','Light']].map(([k,t])=>`<button class="sbtn" data-g="${k}" aria-pressed="${gfx.choice==k}">${t}</button>`).join('')}</div>
  <h2 class="lab">Coins</h2><div class="row"><button class="sbtn" id="free" aria-pressed="${own.free}">Endless coins</button><button class="sbtn red" id="newh">Start a new hotel</button></div>${own.book.length?`<h2 class="lab">Guest book</h2><div class="book">${own.book.slice(-24).map(b=>`<span title="${esc(nm(b.c))}: ${b.st} stars">${fb(b.c)}</span>`).join('')}</div>`:''}`;
  $('name').oninput=e=>{own.name=e.target.value.trim()||TYPES[own.type].names[0];clearTimeout(nameT);nameT=setTimeout(()=>{if(stage=='build')rebuild();save()},350)};$('free').onclick=()=>{own.free=!own.free;if(!own.free)own.coins=max(own.coins,0);sfx('coin');panel();save()};$('gfx').onclick=e=>{const b=e.target.closest('button');if(!b)return;sfx('pop');const again=gfx.choose(b.dataset.g);light();if(again){save();location.reload()}else panel()};$('newh').onclick=()=>ask('Start a new hotel?','Your hotel and its guest book will be packed away for good.','Yes, start again','Keep my hotel',()=>{tab='rooms';preview(own.type,own.place);save()})}
 body.scrollTop=y;
 body.onclick=e=>{if(noClick)return;const c=e.target.closest('.cd'),r=e.target.closest('[data-r]'),w=e.target.closest('.sws button'),p=e.target.closest('[data-p]');
  if(c)choose(c.dataset.id);if(r){const[a,b]=r.dataset.r.split(',');grow(a,+b)}if(w){mark();own[w.parentNode.dataset.k]=w.dataset.c;sfx('pop');rebuild();panel();save()}if(p){mark();own.price=+p.dataset.p;sfx('pop');panel();save()}};
 footer();bar()}
let nameT=0;
function topBar(r=rate(own)){$('tCoins').textContent=own.free?'∞':num(own.coins);$('tStars').innerHTML=r.rooms?stars(r.stars):'–';$('tBeds').textContent=r.cap;$('bUndo').disabled=!hist.length}
/* undo */
function mark(){hist.push(JSON.stringify(own));if(hist.length>40)hist.shift();$('bUndo').disabled=false}
function undo(){if(!hist.length||!WORK.includes(stage)||drag||open())return;const o=JSON.parse(hist.pop());if(o.type==own.type)o.name=own.name;const size=o.cols!=own.cols||o.floors!=own.floors||o.type!=own.type;own=o;hold=spot=sel=null;sfx('remove');sync();if(size&&(vk=='cut'||vk=='hero'||vk=='roof'))view(vk);stage=='build'?panel():plan();save()}
$('bUndo').onclick=undo;
function grow(a,d){const was=JSON.stringify(own),m=resize(own,a,d);if(m){toast(m);return}hist.push(was);hold=spot=sel=null;sfx('build');rebuild();view(KINDS[tab]=='cell'?'cut':'hero');panel();save()}
$('addF').onclick=()=>grow('floors',1);$('addW').onclick=()=>grow('cols',1);

function choose(id){if(spot){const f=fit(id,spot,spot.from);place(id,f,spot.from);return}if(hold?.id==id&&!hold.from){hold=null;panel();return}if(!can(id)){toast('Not enough coins yet. Open for a day to earn some.');sfx('remove');return}hold={id};sel=null;sfx('pop');reveal(kind(id));panel()}
function bar(){const b=$('bar'),t=$('barT'),q=$('barB');q.innerHTML='';b.classList.remove('hidden');const add=(x,f,c='')=>{const e=document.createElement('button');e.className='sbtn '+c;e.textContent=x;e.onclick=f;q.append(e)},k=KINDS[tab];
 if(hold){const D=item(hold.id),L=slots(less(hold.from),hold.id);t.innerHTML=`<b>${D.n}</b> ${!L.length?'No space left. Remove something or make the hotel bigger.':drag?'Drop it on a glowing space.':hold.from?'Tap its new space.':'Tap a glowing space to put it there.'}`;if(!drag){if(L.length&&!hold.from)add('Place it for me',()=>place(hold.id,slots(own,hold.id)[0]));add(hold.from?'Cancel':'Done',()=>{hold=null;sfx('pop');panel()})}}
 else if(!spot&&!sel&&k&&empties(k).length&&(k=='cell'||!placed(own).some(p=>p.at==k))){t.innerHTML='<b>Tap a + to fill a space</b> Or drag a card onto the hotel.';if(k=='cell')add('Fill it for me',()=>{mark();const n=autofill(own);if(!n){hist.pop();return toast('Not enough coins. Open for a day to earn some.')}sfx('build');rebuild();guestsIn();panel();save()})}
 else b.classList.add('hidden');glows();overlay()}
function place(id,s,from){if(!s)return;if(!can(id,from)){toast('Not enough coins yet. Open for a day to earn some.');return}mark();if(from)takeAt(own,from);putAt(own,id,s);sfx('build');rebuild();guestsIn();const c=boxOf(s,id).getCenter(V());puff('✨',c,5,{w:5,y:0,z:1.3});if(from||spot)hold=null;spot=sel=null;if(hold&&(!slots(own,hold.id).length||!can(hold.id)))hold=null;panel();save()}
function remove(p){mark();toast(`You got ${num(item(p.id).cost)} coins back.`);takeAt(own,p);sel=null;sfx('remove');rebuild();guestsIn();panel();save()}

/* ---------- spaces you can tap ---------- */
const gM=new THREE.MeshBasicMaterial({color:'#FFD24A',transparent:true,opacity:.4,depthWrite:false}),gE=new THREE.LineBasicMaterial({color:'#FFFFFF'}),gS=new THREE.MeshBasicMaterial({color:'#4FE0FF',transparent:true,opacity:.25,depthWrite:false});
const plusM=(()=>{const tx=(c,o)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new(o||THREE.MeshBasicMaterial)({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false})},mk=(w,h,a,b)=>{const c=document.createElement('canvas'),k=256/w;c.width=256;c.height=Math.round(h*k);const g=c.getContext('2d'),W=256,T=c.height;if(b!='dot'){g.fillStyle=a?'rgba(255,210,74,.62)':'rgba(255,250,238,.5)';g.beginPath();g.roundRect(7,7,W-14,T-14,20);g.fill();g.lineWidth=7;g.strokeStyle=a?'#FFFFFF':'#17323C';g.setLineDash([20,13]);g.stroke();g.setLineDash([])}if(!b){/* frame only: the plus stands up as a sprite */return tx(c)}const r=b=='dot'?W*.44:min(W,T)*.27;g.fillStyle=a?'#17323C':'#F2C24B';g.strokeStyle='#17323C';g.lineWidth=6;g.beginPath();g.arc(W/2,T/2,r,0,7);g.fill();g.stroke();g.strokeStyle=a?'#F2C24B':'#17323C';g.lineWidth=r*.27;g.lineCap='round';g.beginPath();g.moveTo(W/2-r*.5,T/2);g.lineTo(W/2+r*.5,T/2);g.moveTo(W/2,T/2-r*.5);g.lineTo(W/2,T/2+r*.5);g.stroke();return tx(c,b=='dot'&&THREE.SpriteMaterial)},o={dot:[mk(1,1,0,'dot'),mk(1,1,1,'dot')]};for(const[k,w,h]of[['cell',7.5,3.6],['plot',15.6,13.6],['roof',10.4,9]])o[k]={g:new THREE.PlaneGeometry(w,h),m:[mk(w,h,0,k=='cell'),mk(w,h,1,k=='cell')]};return o})();
function boxOf(s,id){const w=s.at=='cell'&&id?ALLCELL[id].w:1;if(s.at=='cell'){const x=colX(own,s.c)-4,y=H.fy(s.f),z=H.flip?-DEP:-8;return new THREE.Box3(V(x+.1,y+.05,z+.1),V(x+w*8-.1,y+3.85,z+8))}if(s.at=='plot'){const[x,z]=PLOT[s.i];return new THREE.Box3(V(x-8.3,.02,z-7.3),V(x+8.3,1.1,z+7.3))}const x=roofX(own,s.i);return new THREE.Box3(V(x-5.4,H.roofY+.05,-10.2),V(x+5.4,H.roofY+1.2,-.7))}
let glow=[],hov=null,hovK='';
const glowBox=(b,m)=>{const s=b.getSize(V()),g=new THREE.Group(),q=new THREE.BoxGeometry(s.x,s.y,s.z);g.add(new THREE.Mesh(q,m),new THREE.LineSegments(new THREE.EdgesGeometry(q),gE));b.getCenter(g.position);g.traverse(o=>o.renderOrder=6);scene.add(g);return g},dropBox=g=>{scene.remove(g);g.traverse(o=>o.geometry&&o.geometry.dispose())};
function glows(){for(const g of glow)g.isMesh||g.isSprite?scene.remove(g):dropBox(g);glow=[];hover(null);if(stage!='build'||!H)return;const k=hold?kind(hold.id):KINDS[tab];let L=empties(k);if(k=='cell'&&!cutOn||!k)L=[];if(hold){if(hold.from)L=empties(k).concat(cellsOf(hold.from));L=L.filter(s=>fit(hold.id,s,hold.from))}
 for(const s of L){const P=plusM[s.at],b=boxOf(s),m=new THREE.Mesh(P.g,P.m[hold?1:0]);b.getCenter(m.position);if(s.at=='cell')m.position.z=b.max.z+.05;else{m.rotation.x=-PI/2;m.position.y=b.min.y+.12}m.renderOrder=5;scene.add(m);glow.push(m);if(s.at!='cell'){const q=new THREE.Sprite(plusM.dot[hold?1:0]);q.scale.setScalar(s.at=='plot'?5:3.8);q.position.copy(m.position);q.position.y+=1;q.renderOrder=7;scene.add(q);glow.push(q)}}
 if(spot)glow.push(glowBox(spot.from?boxOf(spot.from,spot.from.id):boxOf(spot),gM));const q=sel||hold?.from;if(q)glow.push(glowBox(boxOf(q,q.id),gS))}
const cellsOf=p=>p.at=='cell'?Array.from({length:item(p.id).w},(_,i)=>({at:'cell',f:p.f,c:p.c+i})):[p];
function hover(b,key=''){if(key==hovK&&(b?hov:!hov))return;if(hov)dropBox(hov);hov=b?glowBox(b,gM):null;hovK=key}
/* what is under the finger */
const rc=new THREE.Raycaster,pt=new THREE.Vector2;
function under(x,y){const v=cam.view;if(x<0||y<0||x>innerWidth||y>innerHeight)return null;pt.set(x/innerWidth*2-1,1-y/innerHeight*2);rc.setFromCamera(pt,cam);let best=null,bd=1e9;const k=hold&&kind(hold.id),try1=(s,b)=>{const p=rc.ray.intersectBox(b,V());if(!p)return;const d=p.distanceTo(cam.position);if(d<bd){bd=d;best=s}};
 if(hold){const L=empties(k).concat(hold.from?cellsOf(hold.from):[]);for(const s of L)if(k!='cell'||cutOn)try1(s,boxOf(s));const s=best&&fit(hold.id,best,hold.from);return s?{slot:s}:null}
 for(const s of empties())if(s.at!='cell'||cutOn)try1({space:s},boxOf(s));for(const p of placed(own))try1({thing:p},boxOf(p,p.id));return best}
function hoverAt(x,y){const u=under(x,y),b=u&&(u.slot?boxOf(u.slot,hold.id):u.space?boxOf(u.space):null),s=u&&(u.slot||u.space);hover(b,b?s.at+(s.f??'')+','+(s.c??s.i):'');canvas.style.cursor=u?'pointer':'';return u}
let dn=null;canvas.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY,performance.now()];camGo=null;if(stage=='build'&&sel&&!hold&&!e.button){const u=under(e.clientX,e.clientY)?.thing;if(u&&u.at==sel.at&&u.f==sel.f&&u.c==sel.c&&u.i==sel.i){cand={id:sel.id,from:sel,x:e.clientX,y:e.clientY,pid:e.pointerId,now:1};ctl.enabled=false}}});
canvas.addEventListener('pointermove',e=>{if(stage=='build'&&e.pointerType=='mouse'&&!e.buttons&&!drag)hoverAt(e.clientX,e.clientY)});canvas.addEventListener('pointerleave',()=>drag||hover(null));
canvas.addEventListener('pointerup',e=>{if(!dn||stage!='build'||drag)return;const d=hypot(e.clientX-dn[0],e.clientY-dn[1]),q=dn;dn=null;if(d>9||performance.now()-q[2]>600)return;const u=under(e.clientX,e.clientY);
 if(hold){if(u)place(hold.id,u.slot,hold.from);else{hold=null;panel()}return}
 const was=sel||spot;sel=spot=null;if(u?.space){spot=u.space;sfx('pop');const k=KINDS[tab];if(k!=spot.at){setTab(spot.at=='cell'?'rooms':spot.at=='plot'?'outside':'roof')}else{body.scrollTop=0;panel()}}else if(u?.thing){sel=u.thing;sfx('pop');panel()}else if(was)panel()});
/* ---------- drag a card, or a room you picked, onto the hotel ---------- */
let cand=null,drag=null,noClick=false;
body.addEventListener('pointerdown',e=>{const c=e.target.closest('.cd');if(stage!='build'||!c||e.button||drag)return;const k=cand={id:c.dataset.id,x:e.clientX,y:e.clientY,pid:e.pointerId,touch:e.pointerType!='mouse'};if(k.touch)k.h=setTimeout(()=>cand==k&&lift(k.x,k.y),280)});
body.addEventListener('contextmenu',e=>{if(e.target.closest('.cd'))e.preventDefault()});
body.addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false});
function lift(x,y){const k=cand;cand=null;clearTimeout(k.h);if(!can(k.id,k.from)){toast('Not enough coins yet. Open for a day to earn some.');ctl.enabled=true;return}drag=k;hold={id:k.id,from:k.from};spot=sel=null;sfx('pop');ctl.enabled=false;reveal(kind(k.id));const g=$('ghost');g.src=PIC[k.id];g.classList.remove('hidden');bar();carry(x,y)}
const overPanel=(x,y)=>{const r=$('panel').getBoundingClientRect();return x>r.left&&x<r.right&&y>r.top&&y<r.bottom};
function carry(x,y){drag.u=overPanel(x,y)?null:hoverAt(x,y);if(!drag.u)hover(null);$('ghost').style.transform=`translate(${x}px,${y}px) translate(-50%,${drag.touch?'-108%':'-50%'}) scale(${drag.u?.8:1})`}
addEventListener('pointermove',e=>{if(drag){if(e.pointerId==drag.pid)carry(e.clientX,e.clientY);return}if(!cand||e.pointerId!=cand.pid)return;const dx=e.clientX-cand.x,dy=e.clientY-cand.y,d=hypot(dx,dy);if(cand.touch){if(abs(dx)>12&&abs(dx)>abs(dy)*1.4)lift(e.clientX,e.clientY);else if(d>10){clearTimeout(cand.h);cand=null}}else if(d>8)lift(e.clientX,e.clientY)});
function letGo(e,ok){if(cand&&e.pointerId==cand.pid){clearTimeout(cand.h);cand=null;ctl.enabled=stage!='guest'}if(!drag||e.pointerId!=drag.pid)return;const k=drag,u=ok&&drag.u;drag=null;dn=null;$('ghost').classList.add('hidden');ctl.enabled=true;noClick=true;setTimeout(()=>noClick=false,60);if(u)place(k.id,u.slot,k.from);hold=null;panel()}
addEventListener('pointerup',e=>letGo(e,1));addEventListener('pointercancel',e=>letGo(e,0));
addEventListener('keydown',e=>{if(!WORK.includes(stage)||open()||/INPUT/.test(e.target.tagName))return;if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()=='z'){e.preventDefault();undo()}if(e.key=='Escape'&&(hold||spot||sel)&&!drag){hold=spot=sel=null;panel()}});
/* ---------- buttons that float beside the hotel ---------- */
let popK='';
function overlay(){const B=stage=='build'&&H,pop=$('pop'),F=$('addF'),W=$('addW'),T=B&&TYPES[own.type],free=B&&KINDS[tab]=='cell'&&cutOn&&vk=='cut'&&!hold&&!spot&&!sel&&!camGo;
 const a=isPhone()?{l:6,r:innerWidth-6,t:62,b:innerHeight*.5-8}:{l:$('panel').offsetWidth+24,r:innerWidth-12,t:70,b:innerHeight-14},put=(e,p,ay)=>{p.project(cam);const w=e.offsetWidth,h=e.offsetHeight,x=clamp((p.x+1)/2*innerWidth-w/2,a.l,max(a.l,a.r-w)),y=clamp((1-p.y)/2*innerHeight-h*ay,a.t,max(a.t,a.b-h));e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`};
 if(B)cam.updateMatrixWorld();
 const f=free&&own.floors<T.floors[2],w=free&&own.cols<T.cols[2];F.classList.toggle('hidden',!f);W.classList.toggle('hidden',!w);if(f){const t='+ Floor  '+num(sizeCost(own,'floors'));if(F.textContent!=t)F.textContent=t;put(F,V(w?-H.W*.3:0,H.roofY+1.6,-3),1)}if(w){const t='+ Wider  '+num(sizeCost(own,'cols'));if(W.textContent!=t)W.textContent=t;put(W,V(f?H.W*.3:0,H.roofY+1.6,-3),1)}
 const k=B&&sel?[sel.id,sel.f,sel.c,sel.i,own.coins].join():'';if(k!=popK){popK=k;pop.classList.toggle('hidden',!k);if(k){const p=sel,D=item(p.id),c=p.at=='cell';pop.innerHTML=`<b>${D.n}${c&&ROOMS[p.id]?' '+roomNo(own,p.f,p.c):''}</b><div><button data-a="move">Move</button><button data-a="swap">Swap</button>${c?'<button data-a="look">Zoom in</button>':''}<button data-a="gone" class="red">Remove</button></div>`}}
 if(k){const b=boxOf(sel,sel.id),c=b.getCenter(V());put(pop,V(c.x,b.max.y+.3,b.max.z),1)}}
$('pop').onclick=e=>{const a=e.target.closest('button')?.dataset.a,p=sel;if(!a||!p)return;if(a=='gone')return remove(p);sfx('pop');if(a=='move'){hold={id:p.id,from:p};sel=null;reveal(p.at);panel()}if(a=='swap'){sel=null;spot={...p,from:p};const t=tabOf(p.id);if(t!=tab)setTab(t);else{body.scrollTop=0;panel()}}if(a=='look'){sel=null;setCut(true);view({x:colX(own,p.c)+(item(p.id).w-1)*CW/2,y:H.fy(p.f),z:H.flip?-7.4:-4,w:item(p.id).w});bar()}};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{sfx('pop');setTab(b.dataset.tab)});
$('steps').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{sfx('pop');go(WORK[i])});
$('bCut').onclick=()=>{sfx('pop');setCut(!cutOn,1);if(stage=='build')bar()};
document.querySelectorAll('.btod').forEach(b=>b.onclick=()=>{sfx('pop');setTod((todGo+1)%3)});
document.querySelectorAll('.bmute').forEach(b=>b.onclick=()=>{opt.mute=!opt.mute;setMute(opt.mute);muteLab();save()});
const muteLab=()=>document.querySelectorAll('.bmute').forEach(b=>b.textContent=opt.mute?'Muted':'Sound');

/* ================= Dialogs ================= */
let lastF=null,mClose=null;
function modal(html,close){$('toast').style.opacity=0;lastF=document.activeElement;$('mcard').innerHTML=html;$('modal').classList.remove('hidden');$('mcard').scrollTop=0;$('mcard').focus();mClose=close||null}
function unmodal(){$('modal').classList.add('hidden');mClose=null;lastF&&lastF.focus&&lastF.focus()}
const open=()=>!$('modal').classList.contains('hidden');
function ask(t,d,y,n,f){modal(`<h2>${t}</h2><p>${d}</p><div class="gos"><button class="go two" id="mN">${n}</button><button class="go" id="mY">${y}</button></div>`,unmodal);$('mN').onclick=unmodal;$('mY').onclick=()=>{unmodal();f()}}
$('modal').addEventListener('keydown',e=>{if(e.key=='Escape'&&mClose)mClose();if(e.key=='Tab'){const f=[...$('mcard').querySelectorAll('button:not(:disabled),input')];if(!f.length)return;const a=document.activeElement;if(e.shiftKey&&(a==f[0]||a==$('mcard'))){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a==f[f.length-1]){e.preventDefault();f[0].focus()}}e.stopPropagation()});
let toT=0;function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toT);toT=setTimeout(()=>e.style.opacity=0,2800)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));async function fade(f){$('fade').style.opacity=1;await wait(300);f();await wait(60);$('fade').style.opacity=0}

/* ================= Open for a day ================= */
let day=null;
function startDay(){if(!rate(S).rooms)return;show('day');setCut(true);view('cut');hist=[];setTod(0,1);resetNpcs();npcWant=min(18,6+rate(S).cap);npcSpeed=3.2;day={t:0,d:13};sfx('bell');toast('The doors are open!');
 const b=$('bar');b.classList.remove('hidden');$('barT').innerHTML='<b>Open for business</b> Guests are arriving.';$('barB').innerHTML='<button class="sbtn">Skip to the evening</button>';$('barB').firstChild.onclick=()=>day&&(day.t=day.d)}
function tickDay(dt){if(!day)return;day.t+=dt;const u=day.t/day.d;if(u>.45&&todGo==0)setTod(1);if(u>.72&&todGo==1)setTod(2);if(u>=1){day=null;endDay()}}
function endDay(){const r=runDay(S,CREW);sfx(r.profit>0?'win':'sad');npcSpeed=1;save();$('bar').classList.add('hidden');
 modal(`<h2>Day ${S.day} at ${esc(S.name)}</h2><div class="stars" aria-label="${half(r.stars)} out of 5 stars">${stars(r.stars)}</div><p>${r.guests} guest${r.guests>1?'s':''} stayed the night.</p><div class="money"><span>Rooms</span><b>+${num(r.room)}</b><span>Food and fun</span><b>+${num(r.extra)}</b><span>Cleaning, water and staff</span><b>−${num(r.cost)}</b><span class="sum">${r.profit>=0?'You earned':'You lost'}</span><b class="sum">${num(abs(r.profit))} coins</b></div>${r.rev.map(q=>quote(q.c,q.s,q.st)).join('')}<div class="gos" style="margin-top:14px"><button class="go two" id="mG">Be a guest</button><button class="go" id="mB">Keep building</button></div>`);
 const back=()=>{unmodal();setTod(0);buildMode()};mClose=back;$('mB').onclick=back;$('mG').onclick=()=>{back();pickGuest()}}
const quote=(c,s,st)=>`<div class="q">${fb(c)}<p>“${esc(s)}”<small>${esc(nm(c))}</small></p><span class="st" aria-label="${half(st)} stars">${stars(st)}</span></div>`;

/* ================= Choose a guest ================= */
function pickGuest(){let who=opt.who,trip=opt.trip,q='';const ball=c=>`<button data-c="${c}" aria-pressed="${c==who}">${fb(c)}${esc(nm(c))}</button>`,list=()=>{const a=q?ALL.filter(c=>nm(c).toLowerCase().includes(q)||c==q):[who,...CREW.filter(c=>c!=who)];return a.length?a.map(ball).join(''):'<p>No country with that name.</p>'};
 modal(`<h2>Who is checking in?</h2><p>Pick a countryball and the kind of trip.</p><input type="search" id="find" placeholder="Search any country" aria-label="Search any country" autocomplete="off"><div class="balls" id="gB">${list()}</div><div class="trips" id="gT">${Object.entries(TRIPS).map(([k,t])=>`<button data-t="${k}" aria-pressed="${k==trip}"><b>${t[0]}</b>${t[1]}</button>`).join('')}</div><div class="gos"><button class="go two" id="mN" style="flex:.5">Not now</button><button class="go" id="mY">Call the ${RIDE[PLACES[S.place].ride]}</button></div>`,unmodal);
 $('find').oninput=e=>{q=e.target.value.trim().toLowerCase();$('gB').innerHTML=list()};$('gB').onclick=e=>{const b=e.target.closest('button');if(b){who=b.dataset.c;sfx('pop');$('gB').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b))}};$('gT').onclick=e=>{const b=e.target.closest('button');if(b){trip=b.dataset.t;sfx('pop');$('gT').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b))}};$('mN').onclick=unmodal;$('mY').onclick=()=>{opt.who=who;opt.trip=trip;save();unmodal();arrive()}}
const RIDE={taxi:'taxi',sleigh:'sleigh',jeep:'jeep',sub:'submarine',rover:'moon rover'};

/* ================= Guest mode ================= */
let G=null;const P={b:null,pos:V(),v:V(),yaw:0,cy:0,cp:.3,dist:8.5,gr:true,swim:null,eyes:false,dragT:-9,act:null,auto:null,f:0,trail:[],hopT:0,vis:1};
const keys={},stick=makeStick($('stick'));stick.onstart=()=>$('keys').classList.add('hidden');
function arrive(){$('toast').style.opacity=0;hist=[];fade(()=>{show('guest');setCut(false);setTod(0,1);npcWant=min(14,4+placed(S).length>>0);npcSpeed=1;resetNpcs();for(let i=0;i<npcWant;i++)addNpc();
 G=null;G={who:opt.who,trip:opt.trip,step:'in',met:{food:.25,fun:.2,calm:.35,wow:.1},wish:TRIPS[opt.trip][2].map(k=>({k,ok:false,no:!H.spots.some(s=>fits(s,k))})),room:null,slept:false,tried:new Set,seen:false,start:clock};
 P.b=makeBall(G.who,1,1);P.kids=G.trip=='family'?[makeBall(G.who,.55),makeBall(G.who,.48)]:[];P.hat=null;P.case=wear('case');P.ring=wear('ring');P.ring.visible=false;P.cap=wear('night');P.cap.visible=false;P.b.userData.body.add(P.ring,P.cap);if(PLACES[S.place].space||PLACES[S.place].wet){P.dome=wear('dome');P.b.userData.body.add(P.dome)}else P.dome=null;scene.add(P.b,P.case,...P.kids);
 P.pos.set(2,0,40);P.v.set(0,0,0);P.yaw=PI;P.cy=.55;P.cp=.28;P.dist=8.5;P.act=P.auto=null;P.trail=[];P.swim=null;P.eyes=false;$('bEyes').setAttribute('aria-pressed',false);
 const c=vehicle(PLACES[S.place].ride);scene.add(c);G.car=c;G.carT=0;c.position.set(-46,0,39.8);H.solids.push(G.box={x0:0,x1:4,y0:0,y1:1.7,z0:38.8,z1:40.8});world.clearLane();P.turn=null;P.snap=true;cam.position.set(2.5,3.8,27);list.quiet=false;list.msg='';stay();setList(true,8);sfx('car')})}
const fits=(s,k)=>{const a=ACTS[spotAct(s)];return a&&a.g.includes(k)&&(!(s.loc=='cell'&&ROOMS[s.id])||(G&&G.room?mine(s):s.act=='view'))};
const myBed=()=>G.room&&H.spots.find(s=>s.act=='sleep'&&s.loc=='cell'&&s.f==G.room.f&&s.c==G.room.c);
function todo(){const L=[],desk=H.spots.find(s=>s.act=='desk');L.push({t:'Check in at the front desk',ok:G.step!='in',go:desk});if(G.step=='in')return L;L.push({t:`Find room ${G.room.no}`,ok:G.seen,go:myBed()});
 for(const w of G.wish)L.push({t:w.no?WISH[w.k][1]:WISH[w.k][0],ok:w.ok,no:w.no,w:w.k});L.push({t:'Go to bed',ok:G.slept,go:myBed()});L.push({t:'Check out',ok:false,go:desk,lock:!G.slept});return L}
/* The list shows itself on arrival and after check-in, then folds away. Opening it by hand keeps it open; closing it by hand keeps it closed. */
const list={open:true,t:0,quiet:false,msg:'',mt:0};
function setList(o,auto){list.open=o;list.t=o&&auto?clock+(auto||6):0;$('stay').classList.toggle('min',!o);$('stayB').inert=!o;$('stayH').setAttribute('aria-expanded',o);head()}
const peek=s=>{if(!list.quiet&&!(list.open&&!list.t))setList(true,s)};
function head(){if(!G)return;const L=todo(),d=L.filter(x=>x.ok).length;$('stayH').innerHTML=`${fb(G.who)}<span>My list<small>${list.msg&&!list.open?esc(list.msg):list.open?esc(nm(G.who))+(G.room?', room '+G.room.no:''):G.step=='in'?'Time to check in':`${d} of ${L.filter(x=>!x.no).length} done`}</small></span><u aria-hidden="true"></u>`}
function tickList(t){if(list.open&&list.t&&t>list.t){if($('stay').matches(':hover')||$('stayB').contains(document.activeElement))list.t=t+1.5;else setList(false)}if(list.msg&&t>list.mt){list.msg='';head()}}
function stay(){const L=todo(),n=L.findIndex(x=>!x.ok&&!x.no),d=L.filter(x=>x.ok);if(d.length>(G.done||0)&&G.step!='in'){list.msg=`✓ Done! ${d.length} of ${L.filter(x=>!x.no).length}`;list.mt=clock+3.5}G.done=d.length;if(G.room&&!G.shown){G.shown=1;peek(7)}head();
 $('mets').innerHTML=[['food','Food','#E58A3B'],['fun','Fun','#E0559A'],['calm','Calm','#1FA79A'],['wow','Wow','#7A5CFF']].map(([k,t,c])=>`<div><div role="img" aria-label="${t} ${Math.round(G.met[k]*100)}%"><u style="width:${G.met[k]*100}%;--m:${c}"></u></div>${t}</div>`).join('');
 $('todo').innerHTML=L.map((x,i)=>`<li class="${x.ok?'ok':x.no?'no':i==n?'now':''}"><button data-i="${i}" ${x.no||x.lock||x.ok&&!x.w?'disabled':''}><i>${x.ok?'✓':x.no?'✕':''}</i>${esc(x.t)}</button></li>`).join('')}
$('todo').onclick=e=>{const b=e.target.closest('button');if(!b||!G||P.act)return;const x=todo()[+b.dataset.i];let s=x.go;if(x.w){const L=H.spots.filter(s=>fits(s,x.w)&&!s.npc),fr=L.filter(s=>!G.tried.has(sid(s)));s=pick(fr.length?fr:L.length?L:H.spots.filter(s=>fits(s,x.w)))}if(s){if(list.t)setList(false);walkTo(s)}};
$('stayH').onclick=()=>{sfx('pop');list.quiet=list.open;setList(!list.open)};
const sid=s=>s.act+(s.id||'')+(s.f??'')+(s.i??'');
function walkTo(s){if(!G.out)return;P.auto={r:route(H,S,P.pos,s),s,w:{}};for(const n of npcs)if(!n.path&&close(n.s,s))leaveSpot(n);else if(n.path&&close(n.s,s)){const q=npcSpot(n);if(q)newTrip(n,q)}P.dragT=clock-9;P.swim=null;sfx('pop');$('keys').classList.add('hidden')}
/* who is talking */
let sayO=null,sayT=0;function say(t,o,d=3){const e=$('say');e.textContent=t;sayO=o;sayT=d;e.style.opacity=1}
function tickSay(dt){if(sayT<=0)return;sayT-=dt;const e=$('say');if(sayT<=0||!sayO){e.style.opacity=0;return}const p=sayO.position.clone();p.y+=1.95;if(sayO==P.b&&P.eyes){e.style.transform=`translate(${innerWidth/2}px,${innerHeight*.72}px) translate(-50%,-100%)`;return}p.project(cam);e.style.opacity=p.z<1?1:0;const m=e.offsetWidth/2+8;e.style.transform=`translate(${clamp((p.x+1)/2*innerWidth,m,innerWidth-m)}px,${clamp((1-p.y)/2*innerHeight,90,innerHeight-90)}px) translate(-50%,-100%)`}
/* ---------- moving ---------- */
const RAD=.62;
function support(p,lim){let y=0,b=null;for(const s of H.solids)if(p.x>s.x0-.12&&p.x<s.x1+.12&&p.z>s.z0-.12&&p.z<s.z1+.12&&s.y1<=p.y+lim&&s.y1>y){y=s.y1;b=s}return[y,b]}
function push(p,step){for(let k=0;k<2;k++)for(const s of H.solids){if(s.y1<=p.y+step||s.y0>=p.y+1.35)continue;const cx=clamp(p.x,s.x0,s.x1),cz=clamp(p.z,s.z0,s.z1),dx=p.x-cx,dz=p.z-cz,d=dx*dx+dz*dz;if(d>=RAD*RAD)continue;if(d>1e-8){const q=sqrt(d);p.x=cx+dx/q*RAD;p.z=cz+dz/q*RAD}else{const a=p.x-s.x0,b=s.x1-p.x,c=p.z-s.z0,e=s.z1-p.z,m=min(a,b,c,e);if(m==a)p.x=s.x0-RAD;else if(m==b)p.x=s.x1+RAD;else if(m==c)p.z=s.z0-RAD;else p.z=s.z1+RAD}}}
const inWater=p=>H.water.find(w=>abs(p.x-w.x)<w.w/2&&abs(p.z-w.z)<w.d/2&&p.y<w.y+.35&&p.y>w.y-1.6);
function move(dt,t){stick.tick(dt);const thumb=stick.on;const L=PLACES[S.place],p=P.pos,grav=22*(L.g||1),B=P.b.userData.body;let ix=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,iz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stick.y,m=hypot(ix,iz);if(open())m=ix=iz=0;
 /* through the eyes: left and right turn the head, up and down walk, and walking back does not turn round */
 const eyes=P.eyes,/* a thumb never pushes quite straight */off=(v,w)=>Math.sign(v)*max(0,abs(v)-abs(w)*.25);if(eyes){const ix0=ix;if(m>.03&&P.auto)P.auto=null;if(m>.03)P.eyeTo=null;const x=clamp(thumb?off(ix,iz):ix,-1,1);P.spin=lerp(P.spin||0,thumb?Math.sign(x)*abs(x)**1.35*.85:x*1.5,min(1,dt*(x?5:14)));if(!P.auto){P.cy-=P.spin*dt;P.yaw=P.cy+PI}ix=0;iz=clamp(thumb?off(iz,ix0):iz,-1,1)*(iz>0?.4:thumb?.6:.8);m=abs(iz)}else P.spin=0;
 if(m>(thumb?.03:.15)&&P.auto)P.auto=null;
 if(P.auto)return follow(dt,t);
 if(m>(thumb?.03:.15)){const k=min(1,m)/m,s=sin(P.cy),c=cos(P.cy),wx=(ix*c+iz*s)*k,wz=(-ix*s+iz*c)*k,sp=(P.swim?4.6:7.4)*(thumb?stick.speed:1);P.v.x=lerp(P.v.x,wx*sp,min(1,dt*10));P.v.z=lerp(P.v.z,wz*sp,min(1,dt*10));if(!eyes)P.yaw=turn(P.yaw,atan2(wx,wz),dt*11);if(t-P.dragT>1.3&&abs(ix)>.1)P.cy-=ix*k*dt*.9*(thumb?stick.turn:1)}else{const k=max(0,1-dt*(P.gr?11:2));P.v.x*=k;P.v.z*=k}
 const n=max(1,Math.ceil(hypot(P.v.x,P.v.z)*dt/.3)),step=P.swim?1.1:.5;for(let i=0;i<n;i++){p.x+=P.v.x*dt/n;p.z+=P.v.z*dt/n;push(p,step);bump(p,t,step)}
 p.x=clamp(p.x,-95,95);p.z=clamp(p.z,-46,S.place=='beach'||S.place=='lake'?54:88);
 const w=inWater(p);if(w&&P.v.y<=0){if(!P.swim){sfx('splash');for(let i=0;i<40;i++){const a=random()*6.28,v=rnd(.6,2.6);gfx.emit(p.x+cos(a)*.5,w.y+.1,p.z+sin(a)*.5,'#DFF6FF',{v:[cos(a)*v,rnd(1.5,4.5),sin(a)*v],life:rnd(.5,1),s0:.1,s1:.22,a:.7,g:9})}puff('💦',p,5,{y:1});P.swimT=0;if(!P.auto)say('Splash!',P.b,2)}P.swim=w;P.swimT+=dt;p.y=lerp(p.y,w.y-BR+.08+sin(t*2.2)*.05,min(1,dt*7));P.v.y=0;P.gr=true;if(P.swimT>2.5&&!P.swimD){P.swimD=1;did('swim',{act:'swim',loc:'plot',id:'pool'+(H.roofY<p.y?'r':'')})}}else{if(P.swim){P.swim=null;P.swimD=0;p.y=max(p.y,0)}
  P.v.y-=grav*dt;const[fy,s]=support(p,max(.5,-P.v.y*dt+.1));p.y+=P.v.y*dt;if(P.v.y>0)for(const q of H.solids)if(q.y0>p.y+.9&&q.y0<p.y+1.56&&p.x>q.x0&&p.x<q.x1&&p.z>q.z0&&p.z<q.z1){P.v.y=0;p.y=q.y0-1.57;break}
  if(p.y<=fy){const vy=P.v.y;p.y=fy;P.gr=true;P.v.y=0;if(s&&s.bounce){if(s.bounce>2||vy<-4.5){P.v.y=(3.6+s.bounce*3)*(L.g?sqrt(L.g):1);P.gr=false;sfx('boing');if(s.bounce>2){P.bn=(P.bn||0)+1;if(P.bn==3)did('bounce',{act:'bounce',loc:'plot',id:'tramp'})}}}else if(vy<-9)sfx('thud')}else if(p.y-fy<.52&&P.v.y<=0&&P.gr)p.y=fy;else P.gr=p.y-fy<.05}
 look(dt,t,hypot(P.v.x,P.v.z))}
/* bump into somebody: whoever walks gives way a little, whoever sits stays */
function bump(p,t,step){const h=touching(p,SIZE,P.b,e=>e.kid);if(!h)return;const e=h.e,n=e.n;if(n&&n.path){const x=e.p.x,z=e.p.z,d=hypot(x-p.x,z-p.z)||1,k=min(h.k*.5,.12);e.p.x+=(x-p.x)/d*k;e.p.z+=(z-p.z)/d*k;if(wall(e.p.x,e.p.z,e.p.y)||!roomAt(e.p,e.r-.05,e.o)&&touching(e.p,e.r,e.o,q=>q.me)){e.p.x=x;e.p.z=z}}apart(p,SIZE,P.b,e=>e.kid);push(p,step);if(hypot(P.v.x,P.v.z)>2&&!(P.bumpT>t)){P.bumpT=t+1.2;sfx('boing',.35);if(n)n.wow=t+1;puff('💫',e.p,1,{y:1.6})}}
function look(dt,t,sp){const B=P.b.userData.body;P.hopT+=dt*(3+sp*1.25);const k=min(1,sp/3)*(P.gr?1:0);B.position.y=BR+abs(sin(P.hopT))*.2*k;B.rotation.set(P.gr?0:clamp(-P.v.y*.03,-.3,.3),0,sin(P.hopT)*.08*k);const q=P.gr?0:clamp(abs(P.v.y)*.012,0,.12);B.scale.set(BR*(1-q),BR*(1+q),BR*(1-q));if(k>.5&&!P.swim&&floor(P.hopT/PI)!=P.ls){P.ls=floor(P.hopT/PI);sfx('step',.4)}P.b.position.copy(P.pos);P.b.rotation.y=P.yaw;setFace(P.b,P.faceT>t?P.face:P.swim?'joy':!P.gr&&P.v.y>5?'wow':'happy',t)}
function follow(dt,t){const a=P.auto,q=a.r[0],p=P.pos;if(!q){P.auto=null;P.yaw=a.s.ry;return}P.v.set(0,0,0);P.gr=true;const v=7.4*dt,w=a.w,hx=p.x,hz=p.z;
 if(abs(q.y-p.y)>1.8&&q.k[0]=='L'){if(!a.up){a.up=1;liftTo(q.y,q)}return}
 if(walk(p,SIZE,P.b,q,v,dt,w,wall,e=>e.kid,a.r.length<2)){a.r.shift();if(!a.r.length){p.y=max(q.y,0);P.yaw=a.s.ry;P.eyeTo=a.s.ry+PI;P.auto=null}}else{apart(p,SIZE,P.b,e=>e.kid,dt*3);const o=w.by;if(w.stuck>.6&&o&&o.n&&!o.n.path)leaveSpot(o.n);if(w.stuck>6)P.auto=null}
 const mx=p.x-hx,mz=p.z-hz,mv=hypot(mx,mz);if(P.auto&&mv>v*.2)P.yaw=turn(P.yaw,atan2(mx,mz),dt*9);
 const[fy]=support(p,1.15);p.y=lerp(p.y,fy,min(1,dt*13));if(t-P.dragT>1)P.cy=P.eyes?look1(P.cy,P.yaw+PI,dt,3,2):turn(P.cy,P.yaw+PI,dt*1.5);look(dt,t,mv/dt)}
function liftTo(y,q){sfx('lift');P.lock=true;fade(()=>{const o=stepOut({x:q.x,y,z:q.z},SIZE,P.b)||q;P.pos.set(o.x,y+.02,o.z);P.trail=[];P.snap=true;P.v.set(0,0,0);P.lock=false;if(P.auto){P.auto.up=0;P.auto.w={q}}if(P.auto)P.auto.r.shift();P.yaw=H.flip?PI:0;if(q.f==S.floors)P.yaw=0;P.cy=P.yaw+PI;sfx('ding')})}
function liftMenu(){const at0=where(H,S,P.pos).f;let h='';for(let f=S.floors;f>=0;f--){if(f==S.floors&&!H.deck)continue;const names=f==S.floors?S.roof.filter(Boolean).map(i=>ROOF[i].n):[...(f?[]:['Lobby and gardens']),...new Set(S.grid[f].filter(i=>HALLS[i]).map(i=>HALLS[i].n))],rs=f<S.floors?H.cells.filter(c=>c.f==f&&c.room).map(c=>c.no):[];if(rs.length)names.push(rs.length>1?`Rooms ${rs[0]} to ${rs[rs.length-1]}`:`Room ${rs[0]}`);if(f==S.floors&&!names.length)names.push('Roof terrace');h+=`<button data-f="${f}" ${f==at0?'disabled':''}><b>${f==S.floors?'R':f+1}</b><span>${esc(names.join(', ')||'Nothing here yet')}${f==at0?' (you are here)':''}</span></button>`}
 modal(`<h2>Which floor?</h2><div class="lifts">${h}</div><button class="go two" id="mN">Stay here</button>`,unmodal);$('mN').onclick=unmodal;$('mcard').querySelector('.lifts').onclick=e=>{const b=e.target.closest('button');if(!b)return;unmodal();const s=H.spots.find(s=>s.act=='lift'&&s.loc=='lift'&&s.f==+b.dataset.f);P.auto=null;liftTo(s.y,{x:s.x,z:s.z,f:s.f})}}
/* ---------- doing ---------- */
let near=null;
function findNear(dt){let b=null,bd=2.3,who=null,wd=1.9;for(const s of H.spots){if(s.act=='staff'||s.act=='swim'||s.act=='lift'&&s.loc=='none')continue;if(abs(s.y-P.pos.y)>1.25&&!(s.path&&s.act!='film'&&abs(s.y-P.pos.y)<2))continue;const d=hypot(s.x-P.pos.x,s.z-P.pos.z)+(s.npc?.25:0);if(d>=2.3)continue;const o=npcs.find(n=>!n.path&&close(n.b.position,s));if(o){if(d<wd&&!o.go){wd=d;who=o}}else if(d<bd){bd=d;b=s}}
 /* somebody is using it: wait a moment next to them, and they make room */
 P.wait=who&&!b?(P.wait||0)+dt:0;if(P.wait>.7){P.wait=0;leaveSpot(who,1)}return b}
const mine=s=>G.room&&s.loc=='cell'&&s.f==G.room.f&&s.c==G.room.c;
function label(s){if(s.act=='desk')return G.step=='in'?'Check in':G.slept?'Check out':'Ring the bell';if(s.act=='lift'&&s.loc=='lift')return H.flip?'Take the stairs':'Take the elevator';if(s.act=='sleep'){if(!mine(s))return ROOMS[s.id]&&s.id?'Test this bed':'';return G.slept?'Nap a little':'Go to bed'}return ACTS[spotAct(s)].t}
function doAct(){const s=near;if(!s||P.act||P.lock||open())return;P.auto=null;$('keys').classList.add('hidden');
 if(s.act=='desk')return deskTalk();if(s.act=='lift'&&s.loc=='lift')return liftMenu();
 const a=ACTS[spotAct(s)];P.act={s,a,t:0,d:a.d,e:.4,cy:bestSide(s,a)};if(['bounce','soak','dance','spin','hop','eat'].includes(a.p))P.act.s={...s,ry:P.act.cy-.35};P.v.set(0,0,0);sfx({eat:'eat',dance:'pop',ride:'whee',lie:'yawn',heli:'heli'}[a.p]||(s.act=='piano'?'piano':s.act=='honk'?'honk':'pop'));if(a.say)say(a.say,P.b,min(4,a.d));
 if(s.act=='sleep'){if(mine(s)){say('Good night!',P.b,2.4);setTod(2);P.cap.visible=true;if(P.hat)P.hat.visible=false}else{say('Just testing. This is not my room!',P.b,3);P.act.d=2.6}}
 if(a.p=='soak')P.ring.visible=false;if(a.p=='heli'){const h=vehicle('heli');scene.add(h);P.act.h=h;const i=s.i??0;P.act.c=V(roofX(S,i),H.roofY+.2,-DEP/2+.2)}}
function endAct(){const{s,a,h}=P.act;noToy(P.act);if(h)scene.remove(h);P.act=null;const B=P.b.userData.body;B.rotation.set(0,0,0);B.scale.setScalar(BR);P.cap.visible=false;if(P.hat)P.hat.visible=true;P.b.visible=!P.eyes;
 if(a.p=='ride'){const e=s.path[s.path.length-1];P.pos.set(e.x,max(0,e.y),e.z)}else if(a.p=='heli'||a.p=='swing'||a.p=='bounce'){P.pos.set(s.x,s.y,s.z)}else P.pos.set(s.x,s.y+.02,s.z);P.trail=[];
 if(s.act=='hat'){const k=pick(Object.keys(HATS).filter(k=>k!=P.hk));P.hk=k;if(P.hat)P.b.userData.body.remove(P.hat);P.hat=wear(k);P.b.userData.body.add(P.hat);say(`A ${HATS[k][0].toLowerCase()}! It is so me.`,P.b,3)}
 if(s.act=='sleep'){if(mine(s)){G.slept=true;setTod(0);G.met.calm=min(1,G.met.calm+.5);G.step='out';sfx('win');say('Good morning! I slept like a ball.',P.b,3.5);stay()}return}did(spotAct(s),s)}
function did(k,s){const a=ACTS[k],id=k+(s.id||'');const first=!G.tried.has(sid(s));G.tried.add(sid(s));G.met[a.m]=min(1,G.met[a.m]+(first?.3:.1));let got=0;if(G.step!='in')for(const w of G.wish)if(!w.ok&&!w.no&&a.g.includes(w.k)){w.ok=true;got=1;break}if(G.step=='in')for(const w of G.wish)if(!w.ok&&a.g.includes(w.k)){w.ok=true;break}P.face='stars';P.faceT=clock+2;puff('❤️',P.pos,got?6:2);sfx(got?'win':'ding',.7);if(got&&G.wish.every(w=>w.ok||w.no)&&!G.slept)setTimeout(()=>G&&say('What a day! Time for bed.',P.b,3.5),2600);if(G.tried.size==3&&todGo==0&&!G.slept)setTod(1);stay()}
function tickAct(dt,t){const q=P.act,{s,a}=q;q.t+=dt;const u=q.t/q.d;if((q.e-=dt)<0){q.e=.75;puff(a.e,P.b.position,1)}
 if(a.p=='heli'){const k=smooth(min(1,q.t/2.6))*smooth(min(1,(q.d-q.t)/2.6)),an=smooth(clamp((q.t-1.6)/(q.d-3.4),0,1))*2*PI,r=(H.W*.5+26)*smooth(clamp((q.t-1.4)/2.6,0,1))*smooth(clamp((q.d-q.t-1)/2.6,0,1)),h=q.h;h.position.set(q.c.x*(1-min(1,r/20))+sin(an)*r,q.c.y+k*9,lerp(q.c.z,5+cos(an)*r,min(1,r/20)));h.rotation.y=lerp(0,an+PI/2,k);h.rotation.x=.12*k;h.userData.rotor.rotation.y=t*26;P.b.position.copy(h.position).add(V(0,.75,0));P.b.rotation.y=h.rotation.y;P.b.visible=false}
 else pose(P.b,a,u,q.t,s);toy(q,s.act,q.t,q.d);setFace(P.b,s.act=='sleep'&&!mine(s)?'joy':a.f,t);if(s.act=='weights'||s.act=='run'){if(floor(q.t*2)!=floor((q.t-dt)*2))sfx('step',.6)}if(s.act=='dance'&&floor(q.t*2.2)!=floor((q.t-dt)*2.2))sfx('beat',.7);if(a.p=='bounce'&&floor(q.t*2.6/PI)!=floor((q.t-dt)*2.6/PI))sfx('boing',.6);if(s.act=='tennis'&&floor(q.t/1.2)!=floor((q.t-dt)/1.2))sfx('thud',.7);if(s.act=='bowl'&&q.t>3.1&&q.t-dt<=3.1)sfx('strike');if(s.act=='arcade'&&floor(q.t*5)!=floor((q.t-dt)*5))sfx('blip',.4);
 if(u>=1)endAct()}
/* ---------- front desk ---------- */
function deskTalk(){const hi=hello(G.who);sfx('bell');if(G.step=='in'){say(hi,P.b,2.4);setTimeout(()=>{if(!G||G.step!='in')return;const ids=[...new Set(H.cells.filter(c=>c.room).map(c=>c.id))];modal(`<h2>Welcome to ${esc(S.name)}!</h2><p>“${esc(hi)} I have a room just for you. Which one would you like?”</p><div class="cards">${ids.map(i=>card(i,PIC[i],ROOMS[i].n,ROOMS[i].d)).join('')}</div>`);$('mcard').querySelector('.cards').onclick=e=>{const b=e.target.closest('.cd');if(!b)return;const all=H.cells.filter(c=>c.id==b.dataset.id),up=all.filter(c=>c.f>0),c=pick(up.length?up:all);G.room=c;G.step='stay';for(const w of G.wish)w.no=!w.ok&&!H.spots.some(s=>fits(s,w.k));for(const n of[...npcs])if(n.s.loc=='cell'&&n.s.f==c.f&&n.s.c==c.c){dropBall(n.b);noToy(n);npcs.splice(npcs.indexOf(n),1)}unmodal();sfx('win');say(`Room ${c.no}. Here is your key!`,staff||P.b,3.5);stay()}},900)}
 else if(G.slept)checkout();else say(pick(['Breakfast is round the clock.','Need more pillows? We have 400.','The elevator plays very good music.','Enjoy your stay!']),staff||P.b,3)}
function checkout(){const ok=G.wish.filter(w=>w.ok).length,no=G.wish.filter(w=>w.no),T=TYPES[S.type],rq=clamp(.8+(ROOMS[G.room.id].q-T.tier)*.2,0,1),met=(G.met.food+G.met.fun+G.met.calm+G.met.wow)/4,st=half(clamp(1+ok/4*2+rq*.9+met*1.3+[.2,0,-.2][S.price],1,5)),bonus=Math.round(st*60*T.tier/10)*10;
 const L=[];L.push(rq>.75?`The ${ROOMS[G.room.id].n.toLowerCase()} was lovely.`:'My room was a little simple for such a grand hotel.');if(ok)L.push(pick(['I want to live here forever.','My flag is still smiling.','I did so many things!']));if(no.length)L.push(`But I missed ${WISH[no[0].k][2]}.`);else if(ok==4)L.push('They thought of everything!');
 S.coins+=bonus;S.book.push({c:G.who,st});S.book=S.book.slice(-60);save();sfx(st>=3.5?'win':'ding');const n=new Set(S.book.map(b=>b.c)).size;
 modal(`<h2>${st>=4.5?'A perfect stay!':st>=3.5?'A very nice stay':st>=2.5?'Not bad at all':'Hmm, room to improve'}</h2><div class="stars" aria-label="${st} out of 5 stars">${stars(st)}</div>${quote(G.who,L.join(' '),st)}<p>The guest left a tip of <b>${num(bonus)} coins</b>. ${n} countr${n>1?'ies have':'y has'} signed your guest book.</p><div class="gos"><button class="go two" id="mG">Another guest</button><button class="go" id="mB">Back to building</button></div>`);
 $('mB').onclick=()=>{unmodal();leave()};$('mG').onclick=()=>{unmodal();leave();setTimeout(pickGuest,350)}}
function leave(){if(!G)return;if(P.act){noToy(P.act);if(P.act.h)scene.remove(P.act.h);P.act=null}for(const b of[P.b,...P.kids])dropBall(b);scene.remove(P.case);if(G.car)scene.remove(G.car);noBox();G=null;noCut();sayT=0;$('say').style.opacity=0;$('act').classList.add('hidden');near=null;roomLight.intensity=0;P.lock=false;setTod(0,1);resetNpcs();tab='rooms';buildMode();view('cut',1)}
$('bLeave').onclick=()=>ask('Leave the hotel?','Your guest goes home without writing a review.','Leave','Stay a bit longer',leave);
$('bEyes').onclick=()=>{P.eyes=!P.eyes;P.eyeTo=null;P.spin=0;$('bEyes').setAttribute('aria-pressed',P.eyes);sfx('pop')};
$('act').onclick=doAct;$('jump').onclick=()=>hop();
function hop(){if(!G||P.act||P.lock||open())return;if(P.auto)P.auto=null;if(P.gr){P.v.y=8*sqrt(PLACES[S.place].g?.9:1);P.gr=false;if(P.swim){P.pos.y=P.swim.y+.1;P.v.y=8.5;P.swim=null;P.swimD=0}sfx('hop',.6)}}
const noBox=()=>{if(H&&G&&G.box)H.solids=H.solids.filter(s=>s!=G.box)};
function guestTick(dt,t){/* arriving */
 if(G.car){const c=G.car,k=G.carT+=dt,seat=SEAT[PLACES[S.place].ride],sea=S.place=='sea';
  if(k<3){c.position.x=lerp(-46,2,1-(1-k/3)**2.2);c.rotation.y=PI/2}if(sea)c.position.y=.6+sin(t*2)*.3;c.updateMatrixWorld();
  /* everybody rides in, then hops out one by one */
  const ride=(o,at,t0,x,z,yaw)=>{const u=o.userData;if(u.down)return;const a=V(...at).applyMatrix4(c.matrixWorld),h=clamp((k-t0)/.75,0,1);o.visible=true;o.position.set(lerp(a.x,x,h),lerp(a.y,0,h)+sin(h*PI)*1.5,lerp(a.z,z,h));o.rotation.y=lerp(PI/2+(yaw?.65*smooth((k-1.4)/1.2):0),PI,smooth(h));if(u.body){u.body.position.y=BR+(k<3?abs(sin(k*7+u.seed))*.05:0);setFace(o,k<3?'joy':h<1?'wow':'happy',t)}if(h>=1)u.down=true};
  ride(P.b,seat.me,3.15,2,36.5,1);ride(P.case,seat.bag,3.45,.3,36.7);P.kids.forEach((q,i)=>ride(q,seat.kids[i],3.7+i*.3,-.6-i*1.25,36.8,1));
  if(!G.out&&P.b.userData.down){G.out=1;P.pos.copy(P.b.position);P.v.set(0,0,0);P.gr=true;P.yaw=PI;P.trail=Array.from({length:16},(_,i)=>V(2-i*.27,0,36.6));say(hello(G.who),P.b,3);sfx('hop')}
  if(k>4.8){/* off it goes, when the road is free */const x=c.position.x,free=!everybody().some(e=>e.p.y<3&&abs(e.p.z-c.position.z)<2&&e.p.x>x&&e.p.x<x+7);c.userData.v=free?min(14,(c.userData.v||0)+dt*(sea?9:7)):0;c.position.x+=c.userData.v*dt;if(sea)c.position.y+=(c.userData.up=(c.userData.up||0)+c.userData.v*dt*.35);if(c.position.x>130){scene.remove(c);G.car=null;noBox()}}
  if(G.box){const x=c.position.x;G.box.x0=x-2.1;G.box.x1=x+2.1}
  if(!G.out){P.pos.copy(P.b.position);camera(dt,t);return}}
 if(P.lock){/* in the elevator */}else if(P.act)tickAct(dt,t);else move(dt,t);
 /* luggage and little ones follow in your footsteps */
 const tr=P.trail,l=tr[0];if(!P.act&&(!l||hypot(l.x-P.pos.x,l.z-P.pos.z)>.25||abs(l.y-P.pos.y)>.4)){tr.unshift(P.pos.clone());if(tr.length>40)tr.pop()}
 const behind=(o,n,h)=>{const q=tr[min(n,tr.length-1)]||P.pos,d=o.position.distanceTo(q);if(d>9)o.position.copy(q);o.position.lerp(q,min(1,dt*9));if(d>.05)o.rotation.y=turn(o.rotation.y,atan2(q.x-o.position.x,q.z-o.position.z),dt*8);return d};
 P.case.visible=!P.eyes||G.seen;if(!P.case.userData.down);else if(G.step=='in'){behind(P.case,6);apart(P.case.position,.4,P.case)}else if(G.room){const b=myBed();if(G.seen||!b){const q=b||P.pos;P.case.position.set(q.x+(H.flip?2.6:-2.6),H.fy(G.room.f)+.08,q.z-.4)}else behind(P.case,6)}
 P.kids.forEach((k,i)=>{if(!k.userData.down)return;const d=behind(k,9+i*5);apart(k.position,SIZE*k.scale.x,k);const B=k.userData.body;const mv=d>.12;B.position.y=BR+abs(sin(t*(mv?13:3)+i*2))*(mv?.5:P.act?.9:.12);setFace(k,P.act?'joy':'happy',t+i)});
 if(P.ring)P.ring.visible=!!P.swim;if(P.dome){const w=where(H,S,P.pos);P.dome.visible=w.loc=='plot'||w.loc=='out'||w.loc=='roof'}
 if(G.room&&!G.seen){const w=where(H,S,P.pos);if(w.loc=='cell'&&w.f==G.room.f&&w.c==G.room.c){G.seen=true;P.look={t:0};G.met.wow=min(1,G.met.wow+.25);say('This is my room? I love it!',P.b,3.2);P.face='love';P.faceT=t+3;sfx('win');stay()}}
 near=P.act||P.auto||P.lock||open()||!G.out?null:findNear(dt);const b=$('act'),lb=near?label(near):'';if(lb){if(b.dataset.l!=lb){b.dataset.l=lb;b.innerHTML=`<kbd>E</kbd>${esc(lb)}`}b.classList.remove('hidden')}else{b.classList.add('hidden');b.dataset.l=''}
 if(near)marker.position.set(near.x,near.y+(ROOMS[near.id]&&near.act=='sleep'?2.5:2.6)+sin(t*4)*.12,near.z);marker.visible=!!near&&!P.eyes&&hypot(near.x-P.pos.x,near.z-P.pos.z)>.9;marker.rotation.y=t*2;
 camera(dt,t);tickList(t);
 const ins=where(H,S,P.pos);const inside=ins.loc=='cell'||ins.loc=='lob'||ins.loc=='lift'&&!H.flip;roomLight.intensity=lerp(roomLight.intensity,inside?PLAIN?16+sky.night*14:5+sky.night*4:0,min(1,dt*5));roomLight.position.set(P.pos.x,P.pos.y+3.2,P.pos.z);
 if(t-G.start>9)$('keys').classList.add('hidden')}
const marker=(()=>{const k=new Kit;k.g(new THREE.ConeGeometry(.28,.5,4),'#FFD24A',0,0,0,PI,0,0,1,1,1,'g');const m=meshes(k.done());m.visible=false;scene.add(m);return m})();
/* ---------- camera ---------- */
/* how far the camera can back away before it meets a wall */
const blocks=(s,c)=>max(s.x1-s.x0,s.z1-s.z0)>1.1&&(s.y1-s.y0>1.2||s.y0>c.y||(s.x1-s.x0)*(s.z1-s.z0)>60);
function clear(c,dir,want,cell){let d=want;if(cell){/* stay in the room: an open door is not a way out for the camera */const x=cell.w*4-.35,z0=H.flip?-DEP:-8;for(const[p,v,l,h]of[[c.x,dir.x,cell.mx-x,cell.mx+x],[c.z,dir.z,z0+.35,z0+7.65]])if(abs(v)>1e-5&&!(cell.walk&&(p<l||p>h||l==z0+.35&&(H.flip?v>0:v<0))))d=min(d,max(.5,((v>0?h:l)-p)/v))}for(const s of H.solids){let t0=0,t1=want+.35;for(const[c0,v,l,h]of[[c.x,dir.x,s.x0,s.x1],[c.y,dir.y,s.y0,s.y1],[c.z,dir.z,s.z0,s.z1]]){if(abs(v)<1e-6){if(c0<l||c0>h){t0=9e9;break}}else{const a=(l-c0)/v,b=(h-c0)/v;t0=max(t0,min(a,b));t1=min(t1,max(a,b));if(t0>t1)break}}if(t0<=t1&&t0>.02&&blocks(s,c))d=min(d,max(.5,t0-.28))}return d}
/* look at the guest's face if there is room in front, otherwise from the side */
const walkCell=w=>{const c=H.cells.find(c=>c.f==w.f&&w.c>=c.c&&w.c<c.c+c.w);return c?{mx:c.x,w:c.w,walk:1}:null};
const SIDE={cocoa:2.4,look:2,ice:2.6,juice:2.6,film:2.7,fish:1.5,tv:2.2,stars:2.5,read:.5};
function bestSide(s,a){const want=SIDE[s.act]||0,cell=s.loc=='cell'&&!s.bal?s:null;const p=a.p=='ride'?s.path[s.path.length-1]:s,f=a.p=='ride'?s.ry+PI:s.ry,c=V(p.x,p.y+(a.p=='lie'?.8:1.35),p.z),q=a.p=='lie'?.34:.24;let b=f,bd=0;for(const o of[.45,-.45,1,-1,1.6,-1.6,2.3,-2.3,PI]){const y=f+o,d=clear(c,V(sin(y)*cos(q),sin(q),cos(y)*cos(q)),5.6,cell)*(1-abs(abs(o)-want)*.16);if(d>bd+.25){bd=d;b=y}}return b}
const cT=V(),cP=V(),cG=V();let cd=8,cw=0,cn=8.5,cl=0;
/* Walls between the camera and the guest are cut away, like in a dollhouse, instead of pushing the camera into the guest's neck.
   One plane for each direction; they are always there, so that no material has to be made anew. */
const CUT=[0,1,2].map(()=>new THREE.Plane(new THREE.Vector3(0,1,0),1e5));R.clippingPlanes=CUT;
const noCut=()=>{for(const p of CUT){p.normal.set(0,1,0);p.constant=1e5}};
function cutWalls(c,dir,far){noCut();const o=[c.x,c.y,c.z],v=[dir.x,dir.y,dir.z],T=[9e9,9e9,9e9];
 for(const s of H.solids){let t0=0,t1=far+.3,ax=-1;const l=[s.x0,s.y0,s.z0],h=[s.x1,s.y1,s.z1];for(let i=0;i<3;i++){if(abs(v[i])<1e-6){if(o[i]<l[i]||o[i]>h[i]){t0=9e9;break}continue}const a=(l[i]-o[i])/v[i],b=(h[i]-o[i])/v[i];if(min(a,b)>t0){t0=min(a,b);ax=i}t1=min(t1,max(a,b));if(t0>t1)break}
  if(t0>t1||ax<0||t0>=T[ax]||!blocks(s,c))continue;T[ax]=t0;const k=v[ax]>0?l[ax]-.24:h[ax]+.24,g=-Math.sign(v[ax]);CUT[ax].normal.set(ax==0?g:0,ax==1?g:0,ax==2?g:0);CUT[ax].constant=-g*k}}
function camera(dt,t){const a=P.act,ins=where(H,S,P.pos),inside=ins.loc=='cell'||ins.loc=='lob'||ins.loc=='lift'&&!H.flip,o=P.b.position;
 /* nobody stands right in front of the lens */for(const n of npcs){const q=n.b.position,x=q.x-cam.position.x,y=q.y+.8-cam.position.y,z=q.z-cam.position.z,e=hypot(x,y,z),f=V(0,0,-1).applyQuaternion(cam.quaternion),al=x*f.x+y*f.y+z*f.z;n.b.visible=e>2.3&&!(e<4&&al>0&&al<cd-1&&sqrt(max(0,e*e-al*al))<.95)}
 if(!G.out){noCut();const k=smooth(G.carT/3);cG.set(lerp(G.car.position.x,2,.35+.65*k),1.7,39);if(P.snap){cT.copy(cG);P.snap=false}cT.lerp(cG,min(1,dt*6));if(G.carT<3.15)cam.position.set(2.5,3.8,27);else{cT.lerp(V(o.x,o.y+1.5,o.z),min(1,dt*5))}cam.lookAt(cT);return}
 if(!P.turn){/* swing round behind the guest in one slow move */const x=cam.position.x-o.x,y=cam.position.y-cT.y,z=cam.position.z-o.z,h=hypot(x,z);P.turn={t:0,y:atan2(x,z),p:atan2(y,h)};P.cy=P.turn.y;P.cp=P.turn.p;cd=hypot(h,y)}
 if(P.turn.t<1){if(t-P.dragT<.3||hypot(P.v.x,P.v.z)>2)P.turn.t=1;else{P.turn.t=min(1,P.turn.t+dt/2.8);const k=smooth(P.turn.t),y1=.35;P.cy=turn(P.turn.y,y1,k);P.cp=lerp(P.turn.p,.3,k)}}
 if(a&&a.a.p=='heli'){noCut();P.snap=true;const h=a.h,y=h.rotation.y;if(P.eyes){cam.position.copy(h.position).add(V(sin(y)*2.4,1.7,cos(y)*2.4));cam.lookAt(V(0,H.roofY*.5,-4))}else{const w=h.position,c=V(w.x-sin(y)*11+w.x*.16,w.y+5.5,w.z-cos(y)*11+w.z*.16);cam.position.lerp(c,min(1,dt*3));cam.lookAt(w.x*.88,w.y*.9,w.z*.88)}return}
 const ride=a&&a.s.act=='wslide';if(P.eyes);else if(ride)P.cy=turn(P.cy,P.b.rotation.y+PI,dt*1.6);else if(a&&t-P.dragT>.4){P.cy=turn(P.cy,a.cy,dt*1.8);P.cp=lerp(P.cp,a.a.p=='lie'?.34:a.a.p=='bounce'?.1:.24,min(1,dt*3))}
 if(P.look&&!P.look.t&&!P.auto){const w=ins.loc=='cell'&&walkCell(ins);P.look=w?{y:bestSide({mx:w.mx,w:w.w,act:'look',loc:'cell',x:P.pos.x,y:P.pos.y,z:P.pos.z,ry:P.yaw},{}),t:t+3.2}:null}
 if(P.look&&P.look.t&&!a){if(t>P.look.t||t-P.dragT<.4)P.look=null;else if(!P.eyes)P.cy=turn(P.cy,P.look.y,dt*1.6)}
 if(P.eyes){/* only things that really carry the guest along turn the view; spinning and dancing do not */if(a){P.eyeTo=null;if(a.a.p!='lie'&&t-P.dragT>.6)P.cy=look1(P.cy,(a.a.p=='ride'?P.b.rotation.y:a.s.ry)+PI,dt,a.a.p=='ride'?4:3,1.7)}else if(P.eyeTo!=null&&!P.auto){if(t-P.dragT<.3||cos(P.cy-P.eyeTo)>.9995)P.eyeTo=null;else P.cy=look1(P.cy,P.eyeTo,dt,3,1.7)}const y=P.cy;P.b.visible=false;noCut();P.snap=true;const h=o.y+1.25+(P.b.userData.body.position.y-BR)*.2;cam.position.set(o.x,a&&a.a.p=='lie'?h+.3:h,o.z);const cp=clamp(P.cp-.28,-1,1);if(a&&a.a.p=='lie')cam.lookAt(o.x,o.y+6,o.z+.5);else cam.lookAt(o.x-sin(y)*cos(cp),h-sin(cp),o.z-cos(y)*cos(cp));return}
 if(G.out&&!(a&&a.a.p=='heli'))P.b.visible=true;
 /* follow softly: small hops and bounces do not shake the picture */
 const way=a&&a.a.p,up=o.y+(way=='lie'?.8:inside?1.35:1.5),jump=P.snap||hypot(o.x-cT.x,o.z-cT.z)>6||abs(up-cT.y)>5;cG.set(o.x,up,o.z);
 if(jump)cT.copy(cG);else{const soft=['bounce','swing','hop','dance'].includes(way),k=min(1,dt*(soft?1.6:12));cT.x=lerp(cT.x,cG.x,k);cT.z=lerp(cT.z,cG.z,k);cT.y=lerp(cT.y,cG.y,min(1,dt*(soft?1.4:P.gr||way?7:P.v.y<-9?11:3.5)))}
 const w0=min(P.dist,inside?5.8:30),cp=clamp(P.cp,-.25,1.35),fl=P.pos.y;cn=jump?w0:lerp(cn,w0,min(1,dt*2));const want=cn;cP.set(sin(P.cy)*cos(cp),sin(cp),cos(P.cy)*cos(cp)).multiplyScalar(want).add(cT);
 /* stay under the ceiling and above the floor */
 {const y=inside?clamp(cP.y,fl+.5,max(fl,H.fy(ins.f||0))+CH-.75):max(cP.y,.4);cl=jump?y-cP.y:lerp(cl,y-cP.y,min(1,dt*(inside?6:2.5)));cP.y=max(.4,cP.y+cl)}
 const dir=cP.clone().sub(cT),full=dir.length();dir.multiplyScalar(1/full);
 const seen=clear(cT,dir,full,a?a.s.loc=='cell'&&!a.s.bal?a.s:null:ins.loc=='cell'?walkCell(ins):null),goal=clamp(seen,min(full,inside?4.2:5.2),full);
 /* in and out slowly, and out only when there has been room for a while */
 if(jump){cd=goal;cw=0;P.snap=false}else if(goal<cd){cw=0;cd=lerp(cd,goal,min(1,dt*3))}else if((cw+=dt)>.5)cd=lerp(cd,goal,min(1,dt*1.3));
 if(cd>seen+.1)cutWalls(cT,dir,cd);else noCut();cam.position.copy(cT).addScaledVector(dir,cd);cam.lookAt(cT)}
let gd=null;const tps=new Map;
canvas.addEventListener('pointerdown',e=>{if(stage!='guest')return;tps.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId)}catch(x){}});
canvas.addEventListener('pointermove',e=>{const q=tps.get(e.pointerId);if(!q||stage!='guest')return;const dx=e.clientX-q[0],dy=e.clientY-q[1];if(tps.size==2){const o=[...tps].find(([i])=>i!=e.pointerId)[1],d0=hypot(q[0]-o[0],q[1]-o[1]),d1=hypot(e.clientX-o[0],e.clientY-o[1]);P.dist=clamp(P.dist*d0/max(20,d1),4.5,24)}else{P.cy-=dx*.0062;P.cp=clamp(P.cp+dy*.0048,-.25,1.35);P.dragT=clock}q[0]=e.clientX;q[1]=e.clientY});
for(const k of['pointerup','pointercancel'])canvas.addEventListener(k,e=>tps.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{if(stage=='guest'){e.preventDefault();P.dist=clamp(P.dist*(1+e.deltaY*.001),4.5,24)}},{passive:false});
addEventListener('keydown',e=>{if(stage!='guest'||open()||/INPUT/.test(e.target.tagName)||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(k.startsWith('arrow')||k==' ')e.preventDefault();if(e.repeat){return}keys[k]=1;if(k==' ')hop();if(k=='e'||k=='enter'&&e.target.tagName!='BUTTON')doAct();if(k=='c')$('bEyes').click();if(k=='l')$('stayH').click();if(k.startsWith('arrow')||'wasd'.includes(k))setTimeout(()=>$('keys').classList.add('hidden'),2500)});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;if(e.key==' '&&stage=='guest'&&!open()&&e.target.tagName=='BUTTON')e.preventDefault()});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
addEventListener('pointerdown',startAudio,{capture:true});addEventListener('keydown',startAudio,{capture:true});

/* ================= Main loop ================= */
/* dust in the sunlight, fireflies in the garden at night, leaves from the trees */
const LEAF={jungle:['#5DA34A','#8CC152','#F2B632'],lake:['#7FBF5C','#E8A33B','#C9D65A'],city:['#9CC47E','#E8A33B']},one=a=>a[floor(random()*a.length)],rnd=(a,b)=>a+random()*(b-a);
function air(dt){if(!S||calm)return;const L=PLACES[S.place],c=G?P.pos:ctl.target,n=sky.night,r=G?13:30;
 if(!L.wet&&!L.space&&n<.4&&random()<dt*8){const a=random()*6.28,q=rnd(2,r);gfx.emit(c.x+cos(a)*q,rnd(.5,G?4:9)+(G?c.y:0),c.z+sin(a)*q,'#fff0cf',{v:[.22,.04,.1],life:rnd(4,7),s0:G?.05:.1,a:.35,glow:1,sway:.25,weak:true})}
 if(!L.space&&!L.wet&&S.place!='snow'&&n>.6&&random()<dt*9){const x=rnd(-38,38),z=rnd(3,35);if(abs(x)>6)gfx.emit(x,rnd(.4,2.6),z,'#d8ff6a',{life:rnd(2,4.5),s0:G?.1:.16,a:1,glow:1,hdr:3.5,sway:.7,weak:true})}
 const lf=LEAF[S.place];if(lf&&random()<dt*3)gfx.emit(rnd(-42,42),rnd(5,10),rnd(4,38),one(lf),{v:[.5,-.6,.2],life:9,s0:.2,a:.95,flat:true,sway:.8,floor:.08,weak:true})}
let clock=0,last=0,slow=0,pause=false;
function frame(now){requestAnimationFrame(frame);if(pause)return;const raw=now-last;last=now;tick(min(.05,raw/1000||.016));
 if(!PLAIN)return gfx.watch(raw);
 slow=raw>36&&raw<400?slow+1:max(0,slow-.5);if(slow>60&&dpr>.75){dpr=max(.75,dpr*.8);slow=0;if(dpr<1.01&&sky.sun.shadow.mapSize.x>1024){sky.sun.shadow.mapSize.set(1024,1024);sky.sun.shadow.map&&sky.sun.shadow.map.dispose();sky.sun.shadow.map=null}resizeView()}}
function tick(dt){clock+=dt;const t=clock;wT.value=t;if(!H)return;if(tod!=todGo){tod+=clamp(todGo-tod,-dt*.8,dt*.8);if(abs(tod-todGo)<.002)tod=todGo;light()}
 if(G)guestTick(dt,t);else{marker.visible=false;if(camGo){camGo.u+=dt/1.1;const k=smooth(camGo.u);cam.position.lerpVectors(camGo.p0,camGo.p,k);ctl.target.lerpVectors(camGo.t0,camGo.t,k);if(camGo.u>=1)camGo=null}else if((stage=='plan1'||stage=='plan2')&&!calm&&!dn){const o=cam.position.clone().sub(ctl.target).applyAxisAngle(V(0,1,0),sin(t*.12)*dt*.06);cam.position.copy(ctl.target).add(o)}ctl.update();if(cam.position.y<1.2)cam.position.y=1.2;tickDay(dt);if(stage=='build')overlay()}
 people(dt);tickNpcs(dt,t);world.onRoad=world.cars&&[...everybody().filter(e=>e.p.z>37&&e.p.y<3).map(e=>e.p),...(G&&G.car?[{x:G.car.position.x,z:G.car.position.z,car:1}]:[])];tickPuffs(dt);if(filmOn&&floor(t*12)!=floor((t-dt)*12))film.draw(t);gM.opacity=.3+.16*sin(t*4);const f=G?P.pos:V(0,0,4);world.tick(t,dt,cam.position,H);sky.follow(f.x,f.y,f.z,cam.position);if(sayO)cam.updateMatrixWorld();tickSay(dt);if(PLAIN)return R.render(scene,cam);U.gTime.value+=dt;sky.reach(G?36:62);air(dt);gfx.particles(dt);gfx.draw(f.y)}
addEventListener('pointerup',()=>setTimeout(()=>dn=null,0));

/* ================= Start ================= */
async function start(){try{await Promise.race([document.fonts.ready,wait(1500)])}catch(e){}resizeView();const had=S;await takePictures();muteLab();setMute(opt.mute);
 if(had){own=had;S=null;setTod(0,1);if(placed(own).length){buildMode();view('cut',1);toast('Welcome back, boss!')}else{stage='';go('plan1');view('hero',1)}}else{setTod(0,1);preview('family','beach');view('hero',1)}
 $('loading').remove();clearTimeout(bootT);last=performance.now();requestAnimationFrame(frame)}
start();
/* for checking the game from the console */
window.hotel={gfx,get S(){return S},get H(){return H},get G(){return G},P,tick,cam,ctl,view,walkTo,doAct,get near(){return near},ACTS,spotAct,rate:()=>rate(S),npcs:()=>npcs,pause:v=>pause=v,todo,setCut,setTod,R,load(s){own=s;S=null;stage='';go('build')},get own(){return own},under,project:b=>{const p=b.project(cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]},boxOf,empties,fresh,autofill,route,where,PIC};
