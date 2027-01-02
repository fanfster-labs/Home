/* Countryballs: flags, drawn faces, silly hats, names and hellos. */
import {PLAIN} from './gfx.js';
import {THREE,Kit,G,PI,sin,cos,sqrt,max,floor,MAT} from './kit.js';
export const CREW='pl br us gb de fr it es pt ca jp kr cn in mx ar au nz za eg ng ke ma gr tr ua se no fi dk nl be ch at ie cz hu ro hr is co cl pe uy jm cu ph vn th id my sg il sa ae pk bd np kz mn ge ee lv lt sk si rs bg al et gh sn cm tz ug'.split(' ');
export const ALL='ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo br bs bt bw by bz ca cd cf cg ch ci ck cl cm cn co cr cu cv cw cy cz de dj dk dm do dz ec ee eg er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gt gu gw gy hk hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mq mr ms mt mu mv mw mx my mz na nc ne ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw'.split(' ');
let DN=null;try{DN=new Intl.DisplayNames(['en'],{type:'region'})}catch(e){}
export const nm=c=>{let n=c.toUpperCase();try{n=DN&&DN.of(n)||n}catch(e){}return n};
export const furl=c=>`../Music/flags/${c}.svg`,fb=c=>`<span class="fb" style="background-image:url(${furl(c)})"></span>`;
const H={'Hello!':'gb au nz ie ng gh sg',"Hey!":'us ca jm',"Oi!":'br','Olá!':'pt ao mz','¡Hola!':'es mx ar co cl pe uy cu ec bo ve py cr pa gt hn ni sv do','Bonjour !':'fr be sn cm ci mc lu','Hallo!':'de at nl li','Grüezi!':'ch','Ciao!':'it sm','Cześć!':'pl','こんにちは！':'jp','안녕하세요!':'kr','你好！':'cn tw','नमस्ते!':'in np','مرحبا!':'eg sa ae jo lb iq sy qa kw om ma dz tn','שלום!':'il','Γειά!':'gr cy','Merhaba!':'tr','Привіт!':'ua','Hej!':'se dk','Hei!':'no fi','Ahoj!':'cz sk','Szia!':'hu','Salut!':'ro md','Bok!':'hr','Halló!':'is','Xin chào!':'vn','สวัสดี!':'th','Halo!':'id','Hai!':'my','Jambo!':'ke tz','Сәлем!':'kz','გამარჯობა!':'ge','Tere!':'ee','Sveiki!':'lv','Labas!':'lt','Živjo!':'si','Здраво!':'rs mk','Здравей!':'bg','Привет!':'ru by','Kia ora!':'ck','Kumusta!':'ph','Sawubona!':'za','Dia duit!':''};
const HI={};for(const k in H)for(const c of H[k].split(' '))HI[c]=k;export const hello=c=>HI[c]||'Hello!';

/* ================= Look ================= */
const texC={};
export function flagTex(c){if(texC[c])return texC[c];const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');g.fillStyle='#ddd';g.fillRect(0,0,256,256);const t=texC[c]=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const im=new Image;im.onload=()=>{/* Some Firefox setups letterbox an SVG drawn at another shape, so draw it in its own proportions first and stretch that */const w=im.naturalWidth||960,h=im.naturalHeight||640,q=document.createElement('canvas');q.width=512;q.height=Math.round(512*h/w);q.getContext('2d').drawImage(im,0,0,q.width,q.height);g.drawImage(q,0,0,256,256);t.needsUpdate=true};im.src=furl(c);return t}
const ballG=(()=>{const g=G.sph(1,30,20),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)*.47,.5+p.getY(i)*.47);return g})(),hullG=G.sph(1.055,22,14),INK='#12141F',hullM=new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide});
const faceG=(()=>{const g=new THREE.RingGeometry(0,.94,36,7),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,sqrt(max(0,1.035*1.035-x*x-y*y)))}g.computeVertexNormals();return g})();
const FACE={};
/* the ball that the camera follows is never cut away together with a wall */
const uncut=s=>{s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','')},whole=m=>{m.onBeforeCompile=uncut;m.customProgramCacheKey=()=>'whole';return m},hullW=whole(new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide}));
/* Two frames per face so that they wobble a little */
function faceMat(name,f=0,w0=0){const k=name+f+(w0?'w':'');if(FACE[k])return FACE[k];const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.lineCap=g.lineJoin='round';g.strokeStyle=INK;
 const el=(x,y,a,b,fi,lw=6,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,7);if(fi){g.fillStyle=fi;g.fill()}if(lw){g.lineWidth=lw;g.stroke()}},ln=(p,lw=8,col=INK)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke();g.strokeStyle=INK},eye=(x,y,a,b)=>el(x,y,a,b,'#fff'),arc=(x,y,r,a,b,lw=8)=>{g.beginPath();g.arc(x,y,r,a*PI,b*PI);g.lineWidth=lw;g.stroke()};
 const mouth=(x,y,a,b)=>{g.save();g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle='#6E1022';g.fill();g.clip();el(x,y+b*.75,a*.75,b*.55,'#F4657E',0);g.restore();el(x,y,a,b,null,7)},w=f?1:-1;
 switch(name){
  case'calm':eye(88,108,25,32);eye(168,108,25,32);break;
  case'blink':ln([[64,110],[112,110]],9);ln([[144,110],[192,110]],9);break;
  case'happy':eye(88,100,26,32);eye(168,100,26,32);arc(128,150,30,.15,.85);break;
  case'joy':for(const x of[84,172])ln([[x-26,112],[x,86-w*2],[x+26,112]],11);mouth(128,166,36,26+w*2);break;
  case'love':for(const x of[82,174]){g.save();g.translate(x,98);g.scale(1+w*.05,1+w*.05);g.beginPath();g.moveTo(0,34);g.bezierCurveTo(-58,-4,-34,-46,0,-16);g.bezierCurveTo(34,-46,58,-4,0,34);g.fillStyle='#FF3B5C';g.fill();g.lineWidth=6;g.stroke();g.restore()}arc(128,148,34,.1,.9);break;
  case'sleep':for(const x of[84,172])arc(x,96,25,.1,.9,9);el(128,166,11,12+w*3,'#6E1022',6);break;
  case'chill':for(const x of[84,172])arc(x,98,25,.1,.9,9);arc(128,142,26,.2,.8);break;
  case'yum':eye(88,98,26,32);eye(168,98,26,32);arc(122,146,34,.05,.95);el(150,178,14,18+w*2,'#F4657E',6,-.3);break;
  case'wow':eye(82,96,34,42);eye(174,96,34,42);el(82,98,8,8,INK,0);el(174,98,8,8,INK,0);mouth(128,178,20+w,26-w);break;
  case'stars':for(const x of[80,176]){g.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2+w*.1,r=i%2?17:41;g.lineTo(x+cos(a)*r,94+sin(a)*r)}g.closePath();g.fillStyle='#FFD24A';g.fill();g.lineWidth=6;g.stroke()}mouth(128,174,36,24);break;
  case'sad':eye(88,108,25,30);eye(168,108,25,30);ln([[58,72],[104,58]],8);ln([[198,72],[152,58]],8);arc(128,190,30,1.18,1.82);break;
  case'push':ln([[56,82],[100,104],[56,126]],11);ln([[200,82],[156,104],[200,126]],11);g.fillStyle='#fff';g.beginPath();g.roundRect(88,156,80,28,12);g.fill();g.lineWidth=7;g.stroke();for(let i=1;i<4;i++)ln([[88+i*20,158],[88+i*20,182]],4);break;
  case'cool':g.fillStyle=INK;g.beginPath();g.roundRect(44,72,76,54,18);g.roundRect(136,72,76,54,18);g.fill();ln([[30,80],[226,80]],12);ln([[62,88],[78,108]],7,'#8FD8FF');ln([[154,88],[170,108]],7,'#8FD8FF');arc(128,148,32,.12,.75);break}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=FACE[k]=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false});m.color.setScalar(faceK);if(w0)whole(m);return m}
/* eyes stay white by day and do not glow at night */
let faceK=1;export const faceLight=n=>{if(PLAIN)return;faceK=1.3-.5*n;for(const k in FACE)FACE[k].color.setScalar(faceK)};
export const BR=.75;
/* root stands on the floor; body can squash, roll and tilt inside it */
export function makeBall(code,s=1,w=0){const root=new THREE.Group(),body=new THREE.Group(),b=new THREE.Mesh(ballG,new THREE.MeshLambertMaterial({map:flagTex(code),emissive:0xffffff,emissiveMap:flagTex(code),emissiveIntensity:PLAIN?.3:.1,roughness:.38,gfx:{detail:.12}}));b.castShadow=true;if(w){if(PLAIN)whole(b.material);else{b.material.extra=uncut;b.material.extraKey='whole'}}const h=new THREE.Mesh(hullG,w?hullW:hullM),f=new THREE.Mesh(faceG,faceMat('calm',0,w));f.renderOrder=2;body.add(b,h,f);body.scale.setScalar(BR);body.position.y=BR;root.add(body);root.scale.setScalar(s);root.userData={f,w,code,body,face:'calm',seed:Math.random()*9};return root}
export const setFace=(b,n,t=0)=>{const u=b.userData;if(n=='calm'&&(t+u.seed)%3.7<.14)n='blink';u.f.material=faceMat(n,floor(t*5)%2,u.w)};
export const dropBall=b=>{b.parent&&b.parent.remove(b);b.userData.body.children[0].material.dispose()};

/* ================= Hats and kit, for a ball of radius 1 ================= */
const mk=f=>{const k=new Kit;f(k);const m=k.done(),g=new THREE.Group();for(const b of['m','g','t'])if(m[b]){const e=new THREE.Mesh(m[b],b=='m'?MAT.in:b=='g'?MAT.glow:MAT.glass);e.castShadow=b=='m';if(b=='t')e.renderOrder=4;g.add(e)}return g};
export const HATS={
 crown:['Crown',k=>{k.cyl(0,.78,0,.62,.6,.3,'#F2C33A',16);for(let i=0;i<8;i++){const a=i*PI/4;k.g(G.cone(.14,.42,4),'#F2C33A',cos(a)*.54,1.26,sin(a)*.54);k.sph(cos(a)*.54,1.48,sin(a)*.54,.07,i%2?'#E5322D':'#2F9BD8')}}],
 sun:['Sun hat',k=>{k.cyl(0,.72,0,1.35,1.35,.07,'#F3DDA0',22);k.g(G.sph(.66,16,10),'#F3DDA0',0,.84,0,0,0,0,1,.8,1);k.cyl(0,.78,0,.68,.7,.16,'#E5533D',18)}],
 party:['Party hat',k=>{k.g(G.cone(.5,1.1,14),'#E0559A',0,1.42,0);for(let i=0;i<8;i++)k.sph(cos(i*2.4)*(.42-i*.04),1+i*.1,sin(i*2.4)*(.42-i*.04),.07,'#FFD24A');k.sph(0,2,0,.16,'#FFD24A')}],
 chef:['Chef hat',k=>{k.cyl(0,.75,0,.6,.56,.5,'#FFFFFF',16);for(let i=0;i<6;i++)k.sph(cos(i*1.05)*.42,1.42,sin(i*1.05)*.42,.36,'#FFFFFF');k.sph(0,1.5,0,.45,'#FFFFFF')}],
 frog:['Frog cap',k=>{k.g(G.sph(.86,18,10),'#5DBB55',0,.42,-.06,0,0,0,1.02,.8,1.02);for(const s of[-1,1]){k.sph(s*.42,1.12,.1,.27,'#5DBB55');k.sph(s*.42,1.15,.28,.18,'#fff');k.sph(s*.42,1.15,.42,.08,INK)}}],
 top:['Top hat',k=>{k.cyl(0,.76,0,.95,.95,.08,'#20222C',22);k.cyl(0,.8,0,.58,.55,.95,'#20222C',20);k.cyl(0,.86,0,.58,.58,.2,'#A8324A',20)}],
 bunny:['Bunny ears',k=>{for(const s of[-1,1]){k.g(G.sph(.22,10,8),'#fff',s*.34,1.5,0,0,0,s*-.15,1,2.9,.6);k.g(G.sph(.13,10,8),'#FF9CC4',s*.34,1.5,.1,0,0,s*-.15,1,3.4,.4)}}]
};
const gear={ring:k=>{k.g(G.tor(1.02,.3,9,26),'#FF8FBF',0,-.12,0,PI/2);for(let i=0;i<6;i++)k.g(G.sph(.2,8,6),'#fff',cos(i*1.05)*1.2,-.02,sin(i*1.05)*1.2)},bell:k=>{k.cyl(0,.8,0,.56,.56,.36,'#A8324A',16);k.cyl(0,.84,0,.58,.58,.07,'#F2C33A',16);k.cyl(0,1.16,0,.5,.56,.05,'#A8324A',16)},night:k=>{k.g(G.cone(.6,1.2,12),'#5A6FD8',.1,1.25,0,0,0,-.25);k.g(G.tor(.56,.13,7,20),'#fff',0,.78,0,PI/2);k.sph(.3,1.85,0,.17,'#fff')},dome:k=>k.g(G.sph(1.42,24,16),'#CFF2FF',0,.05,0,0,0,0,1,1,1,'t'),case:k=>{k.b(0,0,0,.95,.8,.4,'#C2302E');k.b(0,.33,0,.98,.1,.42,'#8E2226');k.b(0,.8,0,.34,.14,.09,'#2A2A33');for(const s of[-1,1])k.sph(s*.35,.02,0,.09,'#2A2A33')}};
export const wear=n=>mk(HATS[n]?HATS[n][1]:gear[n]);
