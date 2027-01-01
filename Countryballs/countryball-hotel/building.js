/* Hotel types and the builder: turns a saved hotel into meshes, colliders, things to do and walking routes. */
import {THREE,Kit,PAT as P,G,V,PI,sin,cos,abs,min,max,floor,MAT,meshes,sign,shade} from './kit.js';
import {CW,CH,CD,ROOMS,HALLS,OUT,ROOF,ALLCELL,doorWall,emptyRoom,lobby,furn} from './rooms.js';
import {waterMat} from './world.js';
export const Y0=.15,DEP=8+CD;
const WHITE='#FBFAF4',GOLD='#E3B23C',STEEL='#C4CCD6',DARK='#5A3D28';

/* ================= Types ================= */
export const TYPES={
 motel:{n:'Roadside motel',tier:1,cols:[3,5,9],floors:[1,2,3],budget:6000,wall:'#8FD3CC',accent:'#F2663B',d:'Park right at your door. Cheap, cheerful and a bit neon.',names:['Sunset Motel','Route 66 Balls','The Sleepy Cactus'],
  st:{flip:1,pat:P.rough,win:{w:3,h:1.6,y:1.1},lobby:{wall:'#F7E3B8',floor:'#D8634A',fp:P.check,desk:'#2F8F8A',vend:1}}},
 hostel:{n:'Backpacker hostel',tier:1,cols:[3,3,5],floors:[2,3,5],budget:7500,wall:'#D9705A',accent:'#F2B632',d:'Bunk beds, murals and new friends from everywhere.',names:['The Happy Backpack','Bunk & Ball','Sock Drawer Hostel'],
  st:{pat:P.brick,win:{w:2.6,h:2.1,y:.9},mural:1,lobby:{wall:'#FFE2A8',floor:'#B98652',fp:P.wood,desk:'#6C5CE7',top:'#F2B632'}}},
 family:{n:'Family hotel',tier:3,cols:[5,7,9],floors:[2,3,5],budget:18000,wall:'#FFF3D6',accent:'#2F9BD8',d:'Room for everybody, with balconies and lots to do.',names:['Hotel Sunny Side','The Jolly Family','Hotel Hip Hip Hooray'],
  st:{pat:P.rough,win:{w:4.6},balc:'bars',fins:1,lobby:{wall:'#DDF1F2',wp:P.dots,floor:'#F2DDB0',fp:P.tile,desk:'#F2663B'}}},
 lodge:{n:'Mountain lodge',tier:3,cols:[3,5,7],floors:[2,3,4],budget:17000,wall:'#B5794A',accent:'#3E7D52',d:'Log walls, a big roof and a crackling fireplace.',names:['Cosy Bear Lodge','Pinecone Lodge','The Warm Mitten'],
  st:{pat:P.log,win:{w:4.2},balc:'wood',gable:1,lobby:{wall:'#C98F5A',wp:P.log,floor:'#8A5A38',fp:P.wood,desk:'#6E4A2E',top:'#D9A766',extra(k){k.at(2.9,0,-2.9,0,()=>{k.b(0,0,0,2,1.6,1.2,'#8C8F98',{p:P.stone,s:1.5,solid:1});k.b(0,.1,.6,1.1,.95,.06,'#1E1410');for(let i=0;i<4;i++)k.g(G.cone(.15,.6,6),i%2?'#FFD24A':'#FF8A2B',-.3+i*.2,.45,.66,0,0,0,1,1,1,'g');k.b(0,1.6,-.1,1.3,2.2,.9,'#8C8F98',{p:P.stone,s:1.5})})}}}},
 castle:{n:'Castle hotel',tier:4,cols:[5,7,9],floors:[2,3,5],budget:32000,wall:'#CFC8BC',accent:'#7A3E9C',d:'Towers, flags and a throne in the lobby.',names:['Castle Crownington','Château Boule','Dragonball Castle'],
  st:{pat:P.stone,win:{w:2.4,h:2.3,y:.8,arch:1},castle:1,lobby:{lux:1,wall:'#CFC8BC',wp:P.stone,floor:'#A89F92',fp:P.stone,desk:'#6E4A2E',top:GOLD,trim:GOLD,col:'#B8AFA2',extra(k,W,a){k.at(8,0,-2.9,0,()=>{k.b(0,0,0,3,.3,2,a);k.b(0,.3,-.2,1.4,.5,1.1,GOLD,{solid:{bounce:.5}});k.b(0,.8,-.65,1.4,2,.2,GOLD);k.b(0,.85,-.53,1.1,1.5,.06,'#C2302E');for(const s of[-1,1]){k.b(s*.7,.8,-.2,.15,.45,1,GOLD);k.sph(s*.6,2.95,-.65,.15,GOLD)}k.spot(0,.8,-.1,0,'throne')})}}}},
 resort:{n:'Island resort',tier:4,cols:[5,7,9],floors:[2,3,4],budget:32000,wall:'#FFF6E4',accent:'#1FA79A',d:'Straw roofs, palm trees and wide wooden balconies.',names:['Coconut Bay Resort','Aloha Ball Resort','The Lazy Hammock'],
  st:{pat:P.rough,win:{w:5},balc:'wood',thatch:1,lobby:{lux:1,wall:'#FFF1D6',floor:'#D9B27C',fp:P.deck,desk:'#B98652',top:WHITE,col:'#B98652'}}},
 tower:{n:'City skyscraper',tier:4,cols:[5,5,7],floors:[5,8,10],budget:42000,wall:'#3E6E8E',accent:'#4FE0FF',d:'Glass from top to bottom. The lift has a lot of buttons.',names:['Cloud Nine Tower','The Big Shiny','Sky High Hotel'],
  st:{pat:0,win:{w:7.3,h:3.3,y:.25},glass:1,lobby:{lux:1,wall:'#E8EDF2',wp:P.marble,floor:'#FFFFFF',fp:P.marble,desk:'#20303C',top:'#4FE0FF',trim:STEEL,col:'#20303C'}}},
 palace:{n:'Grand palace',tier:5,cols:[7,9,9],floors:[3,4,6],budget:70000,wall:'#F6EAD2',accent:'#A8324A',d:'Chandeliers, marble and gold. Ooh la la!',names:['The Grand Ballroom','Palais de la Boule','Hotel Royal Splendid'],
  st:{pat:P.rough,win:{w:3.4,arch:1},balc:'stone',palace:1,lobby:{lux:1,wall:'#F6EAD2',wp:P.flower,floor:'#FFFFFF',fp:P.marble,desk:'#7A2E3E',top:GOLD,trim:GOLD,col:'#FBF6EC',sofa:GOLD}}}
};
export const PAINTS=['#8FD3CC','#D9705A','#FFF3D6','#B5794A','#CFC8BC','#FFF6E4','#3E6E8E','#F6EAD2','#F7B7CB','#A9C97A','#B9A3E3','#FFD24A','#6FA8DC','#F4F4F4'],ACC=['#F2663B','#F2B632','#2F9BD8','#3E7D52','#7A3E9C','#1FA79A','#4FE0FF','#A8324A','#E0559A','#2B3350'];

/* ================= Parts ================= */
const cache=new Map,cached=(key,f)=>{let m=cache.get(key);if(!m){const k=new Kit;const r=f(k);m=r&&r.solids?r:k.done();cache.set(key,m)}return m};
/* One bay of the front wall. Local z 0 is the inside face, outside is +z */
function bay(k,T,kind,wall,acc,inn){const st=T.st,w=st.win,T0=.3,pat=st.pat,ps=pat==P.log?2.2:pat==P.brick?2.2:3,balc=kind=='room'&&st.balc,door=kind=='door',shopfront=kind=='hall'||kind=='lob';
 let hw=w.w,hh=w.h||2.9,hy=w.y??.02;if(door){hw=4.6;hh=3.15;hy=0}else if(shopfront&&!st.glass){hw=6.2;hh=2.8;hy=.45}else if(st.balc&&!balc){hh=2.1;hy=.85}
 const fr=st.glass?'#C9DCE6':st.palace||st.castle?WHITE:st.gable?DARK:WHITE,W=(x,y,w0,h)=>{if(w0>.01&&h>.01)k.b(x,y,T0/2,w0,h,T0,wall,{p:pat,s:ps,solid:1})},sw=4-hw/2;
 W(-4+sw/2,-.3,sw,4.2);W(4-sw/2,-.3,sw,4.2);W(0,-.3,hw,hy+.3);W(0,hy+hh,hw,3.9-hy-hh);
 /* the same colour as the room on the inside */const I=(x,y,a,b)=>{if(a>.02&&b>.02)k.quad(V(x+a/2,y,-.012),V(-1),V(0,1),a,b,inn)};I(-4+sw/2,0,sw,3.9);I(4-sw/2,0,sw,3.9);I(0,0,hw,hy);I(0,hy+hh,hw,3.9-hy-hh);
 const f=(x,y,a,b)=>k.b(x,y,.2,a,b,.16,fr);f(-hw/2+.06,hy,.12,hh);f(hw/2-.06,hy,.12,hh);f(0,hy+hh-.12,hw,.12);if(!door&&!balc)f(0,hy,hw,.1);
 const pane=(x,a)=>{k.quad(V(x-a/2,hy,.17),V(1),V(0,1),a,hh,st.glass?'#8FC6E0':'#CFEFFF',0,1,'t');k.solid(x,hy,.1,a,hh,.2)};
 if(door){pane(-1.95,.75);pane(1.95,.75);for(const s of[-1,1])f(s*1.55,0,.12,hh);
  if(!st.palace){k.b(0,3.35,1.6,7,.28,3,acc);k.b(0,3.28,1.6,6.6,.08,2.7,'#FFF6DA',{b:'g'});for(const s of[-1,1])k.cyl(s*3.1,-.1,2.8,.11,.13,3.45,fr,10)}k.b(0,-.13,1.8,4,.14,3.4,'#C9B8A0',{p:P.stone,s:2,solid:1});k.b(0,0,1.8,2.8,.03,3.2,acc)}
 else if(balc){pane(-hw/4,hw/2);f(0,0,.1,hh);k.b(0,-.28,1.3,6.8,.26,2,st.balc=='wood'?'#A87544':st.balc=='stone'?'#EBDCC0':WHITE,{solid:1});
  const R=(x,z,a,d)=>{k.solid(x,0,z,a,1.15,d);if(st.balc=='wood'){k.b(x,1,z,a,.14,d,'#A87544');const n=max(2,floor(max(a,d)/.55));for(let i=0;i<=n;i++)k.b(a>d?x-a/2+.08+(a-.16)*i/n:x,0,a>d?z:z-d/2+(d)*i/n,.1,1,.1,'#C98F5A')}else if(st.balc=='stone'){k.b(x,.95,z,a,.18,d+.1,'#FBF6EC');const n=max(2,floor(max(a,d)/.6));for(let i=0;i<=n;i++)k.cyl(a>d?x-a/2+.1+(a-.2)*i/n:x,0,a>d?z:z-d/2+d*i/n,.08,.13,.95,'#FBF6EC',7)}else{k.b(x,1.02,z,a,.1,d,acc);k.b(x,.05,z,a*.98,.9,d*.4,shade(acc,1.35))}};R(0,2.2,6.8,.12);R(-3.34,1.25,.12,1.9);R(3.34,1.25,.12,1.9);k.spot(1.2,0,1.1,0,'view');stoolish(k,-2.2,1.2,acc)}
 else{pane(0,hw);if(hw>2){const n=st.glass?3:shopfront?3:1;for(let i=1;i<=n;i++)f(-hw/2+hw*i/(n+1),hy,.09,hh)}if(!st.glass&&!shopfront){f(0,hy+hh*.55,hw,.08);k.b(0,hy-.14,.36,hw+.4,.14,.3,fr)}}
 if(w.arch&&!door){const arc=(r,d)=>new THREE.CylinderGeometry(r,r,d,20,1,false,PI/2,PI);k.g(arc(hw/2+.18,.14),fr,0,hy+hh,.3,PI/2,0,0,1,1,.42);k.g(arc(hw/2-.06,.16),acc,0,hy+hh,.31,PI/2,0,0,1,1,.38)}
 if(st.palace){for(const s of[-1,1]){k.b(s*3.72,-.3,.42,.5,4,.26,'#FFFDF6');k.b(s*3.72,3.5,.5,.66,.4,.4,GOLD)}k.b(0,3.72,.45,8,.2,.5,'#FFFDF6')}
 if(st.castle&&!door){for(const s of[-1,1])k.b(s*3.3,1.1,.33,.9,2.1,.06,acc)}
 if(st.glass){k.b(-3.95,-.3,.4,.12,4.2,.2,STEEL);k.b(0,3.62,.36,8,.14,.14,acc,{b:'g'})}
 if(st.fins){const c=['#F2663B','#F2B632','#3EBB72','#2F9BD8'];k.b(-3.94,-.3,.9,.16,4.2,1.3,acc)}
 if(st.thatch){k.b(0,3.62,1.5,8.2,.16,2.9,'#D9B56B',{p:P.thatch,s:2,rx:.22})}
 if(st.gable){k.b(-3.95,-.3,.42,.3,4.2,.3,DARK);k.b(0,3.66,.42,8,.26,.3,DARK)}
 if(st.mural&&!door){const c=['#F2B632','#2F9BD8','#3EBB72','#E0559A'];k.g(G.cyl(.55,.55,.05,20),c[(kind.length)%4],-2.8,2.9,.32,PI/2);k.b(2.9,.9,.32,.9,.9,.05,c[2],{rz:.5});k.b(0,hy+hh,.5,hw+.5,.12,.6,acc)}
}
const stoolish=(k,x,z,c)=>{k.b(x,.3,z,.9,.1,.9,c);k.b(x,.35,z-.42,.9,.7,.09,c);for(const a of[-1,1])for(const b of[-1,1])k.b(x+a*.36,0,z+b*.36,.07,.3,.07,DARK)};
/* corridor behind the rooms. z -1.7 is the outside wall */
function corridor(k,T,wall,acc,lift,top){const st=T.st,pat=st.pat;k.b(0,-.01,0,8,.04,CD,shade(acc,.85),{p:P.carpet,s:1.7});k.b(0,3.84,0,8,.05,CD,'#FFFDF6');furnLamp(k,0);
 const W=(x,y,w,h)=>k.b(x,y,-1.7,w,h,.3,wall,{p:pat,s:3,solid:1});
 if(lift){W(0,-.3,8,4.2);k.b(0,0,-1.5,2.7,3.1,.12,GOLD);for(const s of[-1,1])k.b(s*.58,.05,-1.42,1.12,2.8,.08,STEEL);k.b(0,3.15,-1.45,.9,.35,.08,'#20222C');k.g(G.cone(.11,.18,3),'#FFD24A',-.2,3.33,-1.4,0,0,0,1,1,.3,'g');k.g(G.cone(.11,.18,3),'#FF6B57',.2,3.3,-1.4,PI,0,0,1,1,.3,'g');k.b(1.65,1.1,-1.5,.25,.5,.06,GOLD);furn.plant(k,-2.5,-1.05,1.1);furn.plant(k,2.6,-1.05,1.1);k.spot(0,0,-.3,PI,'lift')}
 else{W(-2.9,-.3,2.2,4.2);W(2.9,-.3,2.2,4.2);W(0,-.3,3.6,1.3);W(0,3,3.6,.9);k.quad(V(1.8,1,-1.72),V(-1),V(0,1),3.6,2,'#CFEFFF',0,1,'t');k.solid(0,1,-1.7,3.6,2,.2);k.b(0,1,-1.7,.1,2,.2,WHITE);k.b(0,.95,-1.6,3.8,.08,.45,WHITE)}}
function furnLamp(k,x){k.g(G.cyl(.4,.32,.1,16),'#FFF6DA',x,3.8,0,0,0,0,1,1,1,'g')}
/* open walkway of a motel: +z is the road side */
function walkway(k,T,wall,acc,f,o){const w=(x,y,a,h)=>{if(a>.02)k.b(x,y,-1.66,a,h,.1,wall,{p:P.rough,s:3})};
 k.b(0,-.01,0,8,.04,CD,f?'#C9B8A0':'#B9AFA2',{p:P.tile,s:2});k.b(0,3.78,.2,8,.12,CD+.5,WHITE);furnLamp(k,0);
 const dw=o.door=='mid'?3:o.door=='hall'?2.4:2,dx=o.door=='mid'?0:2.5;if(!o.door)w(0,-.3,8,4.2);else{const a=dx-dw/2,b=dx+dw/2;w((-4+a)/2,-.3,a+4,4.2);w((b+4)/2,-.3,4-b,4.2);w(dx,2.9,dw,1)}
 if(o.door!='mid'){const x=o.door?-1.3:0;k.b(x,1,-1.6,3.1,1.7,.08,WHITE);k.b(x,1.1,-1.57,2.9,1.5,.08,'#BFE6F2');for(const s of[-1,1])k.b(x+s*1.05,1.1,-1.54,.75,1.5,.06,acc,{p:P.stripe,s:.7})}
 k.b(-3.95,-.3,1.7,.22,4.2,.22,WHITE);k.b(0,3.62,1.95,8,.42,.14,acc);
 if(f){k.b(0,1,1.68,8,.1,.12,acc);for(let i=0;i<14;i++)k.b(-3.7+i*.57,0,1.68,.06,1,.06,WHITE);k.solid(0,0,1.68,8,1.15,.12)}}

function crown(k,T,W,top,deck,wall,acc){const st=T.st,X=W/2,Z=-DEP,pat=st.pat,par=(h,c,p)=>{k.b(0,-.3,.15,W+.6,h+.3,.3,c,{p,s:3,solid:1});for(const s of[-1,1])k.b(s*(X+.15),-.3,Z/2,.3,h+.3,DEP,c,{p,s:3,solid:1});for(const s of[-1,1])k.b(s*(X/2+.8),-.3,Z,X-1.6,h+.3,.3,c,{p,s:3,solid:1});if(st.flip)k.b(0,-.3,Z,3.4,h+.3,.3,c,{p,s:3,solid:1})};
 if(st.castle){par(.9,wall,pat);for(let x=-X+1;x<=X-.9;x+=2){k.b(x,.9,.15,1.1,.8,.34,wall);if(abs(x)>1.8)k.b(x,.9,Z,1.1,.8,.34,wall)}for(let z=-1;z>Z;z-=2)for(const s of[-1,1])k.b(s*X,.9,z,.34,.8,1.1,wall);
  const tw=(x,z,r,h)=>{k.g(G.cyl(r,r*1.06,top+h,18),wall,x,(h-top)/2,z);k.g(G.cyl(r*1.18,r*1.05,.7,18),shade(wall,.88),x,h,z);for(let i=0;i<9;i++)k.b(x+cos(i*.698)*r*1.1,h+.3,z+sin(i*.698)*r*1.1,.55,.6,.55,wall,{ry:-i*.698});k.g(G.cone(r*1.15,r*2.3,18),acc,x,h+.3+r*1.15,z);k.cyl(x,h+r*2.3,z,.05,.05,2,GOLD,6);k.b(x+.7,h+r*2.3+1.2,z,1.3,.75,.05,'#F2B632');for(let y=-top+2.2;y<h-1;y+=4.2){k.b(x,y,z+r*.99,.5,1.5,.12,'#2A3148')}k.solid(x,-top,z,r*1.7,top,r*1.7)};
  tw(-X-1.1,.6,2.1,3.2);tw(X+1.1,.6,2.1,3.2);tw(-X-.6,Z,1.7,4.6);tw(X+.6,Z,1.7,4.6);for(const s of[-1,1]){k.g(G.cyl(.9,.9,6.2,14),wall,s*3.9,-top+3.1,1.3);k.g(G.cone(1.15,1.9,14),acc,s*3.9,-top+7.1,1.3)}}
 else if(st.palace){par(.3,'#FFFDF6',0);for(let x=-X+.5;x<X;x+=1)k.cyl(x,.3,.15,.13,.18,.7,'#FFFDF6',7);k.b(0,1,.15,W+.5,.2,.5,'#FFFDF6');for(const s of[-1,1]){for(let z=-.8;z>Z;z-=1.2)k.cyl(s*X,.3,z,.13,.18,.7,'#FFFDF6',7);k.b(s*X,1,Z/2,.5,.2,DEP,'#FFFDF6')}k.solid(0,0,.15,W,1.2,.4);
  for(const x of[-X+2.2,X-2.2]){k.cyl(x,0,-1.9,2,2.1,1.5,'#FFFDF6',22);k.g(G.sph(2,22,12),'#5E8C86',x,1.5,-1.9,0,0,0,1,1.05,1);k.cyl(x,3.5,-1.9,.18,.3,.9,GOLD,10);k.sph(x,4.6,-1.9,.28,GOLD);k.solid(x,0,-1.9,3.4,3,3.4)}}
 else if(st.gable){if(!deck){const s=new THREE.Shape([new THREE.Vector2(-X-1.6,0),new THREE.Vector2(X+1.6,0),new THREE.Vector2(0,min(10,X*.62))]);const H=min(10,X*.62),L=Math.hypot(X+1.6,H),a=Math.atan2(H,X+1.6);k.g(new THREE.ExtrudeGeometry(s,{depth:DEP-.2,bevelEnabled:false}),wall,0,-.3,Z+.1,0,0,0,.97,.97,1);for(const q of[-1,1])k.b(q*(X+1.6)/2,H/2-.5,Z/2+.4,L+.5,.35,DEP+3.4,acc,{rz:-q*a,p:P.shingle,s:2.4});for(const[x,y,w]of[[0,1.2,2.6],[-X*.38,.9,1.8],[X*.38,.9,1.8]]){k.b(x,y,.1,w+.3,1.9,.2,DARK);k.b(x,y+.15,.18,w,1.6,.1,'#FFE9AE',{b:'g'});k.b(x,y,.26,.1,1.9,.08,DARK)}k.b(X*.5,1,-7,1.6,H*.9,1.6,'#8C8F98',{p:P.stone,s:1.6});for(let i=0;i<9;i++){const x=-X+i*W/8,y=H*(1-abs(x)/(X+1.6))-.5;k.g(G.sph(.14,8,6),'#FFE08A',x,y,2.15,0,0,0,1,1,1,'g')}}
  else{par(1,'#A87544',P.wood);for(const x of[-X*.55,0,X*.55]){const s=new THREE.Shape([new THREE.Vector2(-3,0),new THREE.Vector2(3,0),new THREE.Vector2(0,2.6)]);k.g(new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false}),wall,x,.7,.1);for(const q of[-1,1])k.b(x+q*1.6,1.9,.5,4.1,.25,1.5,acc,{rz:-q*.715,p:P.shingle,s:2})}}}
 else if(st.thatch){if(!deck){const n=max(2,Math.round(W/16)),w=W/n;for(let i=0;i<n;i++)k.g(G.cone(1,1,4),'#D9B56B',-X+w*(i+.5),2.6,Z/2,0,PI/4,0,w*.78,5.6,DEP*.82);for(let i=0;i<n;i++)k.g(G.cone(1,1,4),'#C79E55',-X+w*(i+.5),4.5,Z/2,0,PI/4,0,w*.32,2.8,DEP*.34)}else par(1,'#C98F5A',P.wood);for(const[z,r]of[[1.1,.35],[Z-1.1,-.35]])k.b(0,-.35,z,W+4.4,.3,3,'#D9B56B',{p:P.thatch,s:2,rx:r});for(const s of[-1,1]){k.b(s*(X+1),-.35,Z/2,3,.3,DEP+2,'#D9B56B',{p:P.thatch,s:2,rz:s*-.35});k.at(0,-top,0,0,()=>furn.palm(k,s*(X+3.4),-1,1.5))}}
 else if(st.glass){par(1.1,'#2A5068',0);k.b(0,1.1,.15,W+.3,.1,.34,acc,{b:'g'});for(const s of[-1,1])k.b(s*(X+.1),-top+.2,.35,.16,top+1,.16,acc,{b:'g'});k.cyl(X-2,0,-9.6,.5,.6,2,'#2A5068',12);k.cyl(X-2,2,-9.6,.1,.2,8,STEEL,8);k.g(G.sph(.3,10,8),'#FF4B3B',X-2,10.2,-9.6,0,0,0,1,1,1,'g')}
 else if(st.flip){k.b(0,-.3,Z/2+.3,W+1.4,.34,DEP+2,WHITE,{});k.b(0,-.3,1.35,W+1.5,.5,.12,acc);par(1,wall,0);for(let i=0;i<W/2;i++)k.g(G.sph(.13,8,6),i%2?'#FFD24A':'#FF6B57',-X+1+i*2,-.42,1.3,0,0,0,1,1,1,'g')}
 else if(st.mural){par(1.1,wall,pat);k.b(0,1.1,.15,W+.5,.16,.5,acc);for(const s of[-1,1])k.cyl(s*(X-.3),1.1,-.2,.06,.06,2.4,DARK,6);for(let i=0;i<=14;i++)k.g(G.sph(.13,8,6),['#FFD98A','#FF9CC4','#9EF0FF','#B7F06A'][i%4],-X+.3+i*(W-.6)/14,3.4-sin(i/14*PI)*1,-.2,0,0,0,1,1,1,'g');const wx=X-2.6;for(const a of[-1,1])for(const b of[-1,1])k.cyl(wx+a,0,-9.6+b,.09,.09,1.8,DARK,6);k.cyl(wx,1.8,-9.6,1.5,1.5,2,'#B98652',16);k.g(G.cone(1.75,1,16),DARK,wx,4.3,-9.6)}
 else{par(1.1,wall,0);k.b(0,1.1,.15,W+.5,.16,.55,acc);const c=['#F2663B','#F2B632','#3EBB72','#E0559A','#2F9BD8'];for(let i=0;i<5;i++)k.g(G.cyl(.9,.9,.3,24),c[i],-4+i*2,1.9,.2,PI/2);for(const s of[-1,1]){k.cyl(s*(X-1),0,-1,.07,.07,4.6,WHITE,8);k.b(s*(X-1)+1.05,3.4,-1,2,1.2,.05,c[s+1])}}}

/* the columns in front of a palace, separate so that the cutaway can hide them */
function portico(k,top,acc){const b=-top,h=min(top-.3,8.1);k.b(0,b-.0,2.9,13,.14,5.2,'#E4DCCB',{p:P.stone,s:2,solid:1});k.b(0,b+.14,2.4,3,.03,5.4,acc);for(const x of[-5.6,-3,3,5.6]){k.b(x,b,4.4,1.1,.5,1.1,'#FFFDF6');k.cyl(x,b+.4,4.4,.4,.48,h-1,'#FFFDF6',18);k.b(x,b+h-.7,4.4,1.1,.4,1.1,GOLD);k.solid(x,b,4.4,.9,h,.9)}k.b(0,b+h-.3,2.5,13.4,.9,5,'#FFFDF6');const tri=new THREE.Shape([new THREE.Vector2(-6.9,0),new THREE.Vector2(6.9,0),new THREE.Vector2(0,2.9)]);k.g(new THREE.ExtrudeGeometry(tri,{depth:4.9,bevelEnabled:false}),'#F6EAD2',0,b+h+.6,.1);k.g(new THREE.ExtrudeGeometry(tri,{depth:.2,bevelEnabled:false}),GOLD,0,b+h+.95,5,0,0,0,.62,.62,1);for(const s of[-1,1]){k.cyl(s*8.2,b,4.6,.5,.7,1,'#FFFDF6',14);k.at(0,b+1,0,0,()=>furn.bush(k,s*8.2,4.6,1))}}

/* ================= Plan ================= */
export const colX=(S,c)=>(c-(S.cols-1)/2)*CW;
export const lobW=S=>TYPES[S.type].tier>=4?3:1;
export const isLob=(S,f,c)=>f==0&&abs(c-(S.cols-1)/2)<=(lobW(S)-1)/2;
export const PLOT=[[-13.7,11],[13.7,11],[-31.3,11],[31.3,11],[-13.7,27.2],[13.7,27.2],[-31.3,27.2],[31.3,27.2]];
export const roofX=(S,i)=>(i?1:-1)*min(S.cols*CW/4+(S.cols>3?.6:0),11);
export const blank=(cols,floors)=>Array.from({length:floors},()=>Array(cols).fill(null));
export const at=(S,f,c)=>{let id=S.grid[f]?.[c];if(id=='<')id=S.grid[f][c-1];return id||null};
export const canPut=(S,id,f,c)=>{const w=ALLCELL[id].w;for(let i=0;i<w;i++)if(c+i>=S.cols||S.grid[f][c+i]||isLob(S,f,c+i))return false;return true};
export const roomNo=(S,f,c)=>(f+1)*100+c+1;

export function build(S){
 const T=TYPES[S.type],st=T.st,flip=!!st.flip,W=S.cols*CW,root=new THREE.Group(),cut=new THREE.Group(),inner=new THREE.Group(),H={root,cut,inner,W,T,flip,solids:[],spots:[],water:[],cells:[],cols:S.cols,floors:S.floors,roofY:Y0+S.floors*CH,deck:S.roof.some(Boolean)||!(st.gable||st.thatch)};root.add(inner,cut);
 const zr=flip?-DEP+4:-4,zc=flip?-CD/2:-8-CD/2,fy=f=>Y0+f*CH;H.zc=zc;H.fy=fy;H.liftX=flip?W/2-1.1:0;
 const put=(m,x,y,z,r,par,inside,meta)=>{const g=meshes(m,inside);g.position.set(x,y,z);if(r)g.rotation.y=PI;par.add(g);const q=r?-1:1;
  for(const s of m.solids)H.solids.push({...s,x0:x+(r?-s.x1:s.x0),x1:x+(r?-s.x0:s.x1),y0:y+s.y0,y1:y+s.y1,z0:z+(r?-s.z1:s.z0),z1:z+(r?-s.z0:s.z1)});
  for(const s of m.spots)H.spots.push({...s,...meta,x:x+q*s.x,y:y+s.y,z:z+q*s.z,ry:s.ry+(r?PI:0),path:s.path&&s.path.map(p=>V(x+q*p.x,y+p.y,z+q*p.z))});
  for(const w of m.water){const o={...w,x:x+q*w.x,y:y+w.y,z:z+q*w.z};H.water.push(o);const e=new THREE.Mesh(new THREE.PlaneGeometry(w.w,w.d,1,1).rotateX(-PI/2),waterMat('pool'));e.position.set(o.x,o.y,o.z);e.renderOrder=2;par.add(e)}return g};
 const key=[S.type,S.wall,S.accent].join();
 for(let f=0;f<S.floors;f++){
  const y=fy(f);{const s=new Kit;s.b(0,-.3,-DEP/2,W,.3,DEP,'#BDB4A6',{solid:1});put(cached('slab'+W,()=>s.done()),0,y,0,0,root,1)}
  const doors=Array(S.cols).fill('');
  for(let c=0;c<S.cols;c++){const x=colX(S,c);
   if(isLob(S,f,c)){if(c==(S.cols-1)/2){const w=lobW(S)*CW;put(cached('lob'+key,k=>lobby(k,w,st,S.accent)),x,y,zr,flip,inner,1,{loc:'lob',f:0,c,id:'lobby'});put(cached('lobw'+key,()=>doorWall(w,st.lobby.wall,st.lobby.wp||0,GOLD,1,0,1)),x,y,zr,flip,flip?cut:inner,1);doors[c]='mid'}continue}
   const id=S.grid[f][c];if(id=='<')continue;const D=id&&ALLCELL[id],w=D?D.w:1,mx=x+(w-1)*CW/2;
   if(D){const room=!!ROOMS[id],no=room?roomNo(S,f,c):0,fc=flip?c+w-1:c;H.cells.push({f,c,w,id,x:mx,room,no});put(cached('c'+id,k=>D.build(k)),mx,y,zr,flip,inner,1,{loc:'cell',f,c,w,id,mx});const wp=id=='space'||id=='arcade'?P.stars:0;put(cached(['dw',w,D.wall,wp,S.accent,no].join(),()=>doorWall(w*CW,D.wall,wp,room?S.accent:GOLD,!room,no)),mx,y,zr,flip,flip?cut:inner,1);doors[fc]=room?'room':'hall'}
   else put(cached('empty',emptyRoom),x,y,zr,flip,inner,1)}
  for(let c=0;c<S.cols;c++){const x=colX(S,c),id=at(S,f,c),lob=isLob(S,f,c),mid=c==(S.cols-1)/2,kind=lob?(mid&&!flip?'door':'lob'):id&&HALLS[id]?'hall':f==0?'ground':'room';
   const own=S.grid[f][c]!='<';const inn=lob?st.lobby.wall:id?ALLCELL[id].wall:'#D8D4CC';put(cached(['bay',key,kind,inn].join(),k=>bay(k,T,kind,S.wall,S.accent,inn)),x,y,flip?-DEP:0,flip,flip?root:cut,0,id||lob?{loc:'cell',f,c:own?c:c-1,w:id?ALLCELL[id].w:1,id:id||'lobby',mx:own&&id?x+(ALLCELL[id].w-1)*CW/2:own?x:x-CW/2,bal:1}:{loc:'none'});
   if(flip)put(cached(['walk',key,f?1:0,doors[c]].join(),k=>walkway(k,T,S.wall,S.accent,f,{door:doors[c]})),x,y,zc,0,cut,0);else put(cached(['cor',key,mid?1:0].join(),k=>corridor(k,T,S.wall,S.accent,mid)),x,y,zc,0,inner,1,{loc:'lift',f})}
  for(const s of[-1,1])put(cached(['end',key,flip].join(),k=>{const a=flip?-DEP/2-CD/2:-DEP/2,d=(flip?8:DEP)+.3;k.b(0,-.3,a,.3,4.2,d,S.wall,{p:st.pat,s:3,solid:1});if(!st.castle)for(const q of[-1,1])k.b(q*.15,1.1,a+(flip?0:1),.06,1.6,1.3,'#BFE6F2')}),s*(W/2+.15),y,0,0,root,0);
  if(flip){if(f)H.solids.push({x0:-W/2-.2,x1:-W/2+.1,y0:y,y1:y+1.15,z0:-CD,z1:0},{x0:W/2-.1,x1:W/2+.2,y0:y,y1:y+1.15,z0:-CD,z1:0});H.spots.push({act:'lift',x:H.liftX,y,z:zc,ry:PI/2,loc:'lift',f})}}
 if(flip)put(cached(['stairs',key,S.floors,H.deck].join(),k=>{const n=S.floors;for(let f=0;f<n;f++){k.b(2,Y0+f*CH,-1.7,.2,.1,.1,WHITE);for(let i=0;i<12;i++){const u=i/12;k.b(.5+(f%2?1-u:u)*3.2,Y0+f*CH+u*CH,f%2?-2.5:-.9,.34,.14,1.4,'#C9B8A0')}k.b(f%2?.1+.3:3.9,Y0+(f+1)*CH-.14,-1.7,.9,.14,3.1,'#C9B8A0')}for(const x of[.2,4.3])for(const z of[-.1,-3.3])k.cyl(x,0,z,.1,.1,n*CH+1.2,WHITE,8);k.b(2.25,n*CH+1.3,-1.7,5,.2,4,S.accent);k.b(4.35,0,-1.7,.1,n*CH+.5,3.1,S.wall);k.solid(2.3,0,-1.7,4.1,n*CH+1,3.2)}),W/2,0,0,0,root,0);
 else put(cached(['shaft',key,S.floors,H.deck].join(),k=>{const h=H.roofY+(H.deck?3.4:0);k.b(0,0,-1.6,3.6,h,3,S.wall,{p:st.pat,s:3,solid:1});if(H.deck){k.b(0,h,-1.6,4,.2,3.4,S.accent);k.b(0,H.roofY,-.06,2.5,2.9,.1,GOLD);for(const s of[-1,1])k.b(s*.55,H.roofY+.05,0,1.05,2.7,.08,STEEL)}}),0,0,-DEP,0,root,0);
 if(H.deck)H.spots.push({act:'lift',x:H.liftX,y:H.roofY,z:flip?zc:-DEP+1.3,ry:PI,loc:'lift',f:S.floors});
 {const s=new Kit;s.b(0,-.3,-DEP/2,W,.32,DEP,'#B9AFA2',{p:P.tile,s:2,solid:1});put(cached('roof'+W,()=>s.done()),0,H.roofY,0,0,root,0)}
 put(cached(['crown',key,W,S.floors,H.deck].join(),k=>crown(k,T,W,H.roofY,H.deck,S.wall,S.accent)),0,H.roofY,0,0,root,0);
 if(st.palace)put(cached(['port',key,S.floors].join(),k=>portico(k,H.roofY,S.accent)),0,H.roofY,0,0,cut,0);
 S.roof.forEach((id,i)=>{if(id&&ROOF[id])put(cached('r'+id,k=>ROOF[id].build(k)),roofX(S,i),H.roofY,-DEP/2+.2,0,root,0,{loc:'roof',i,id,f:S.floors})});
 S.plots.forEach((id,i)=>{if(id&&OUT[id])put(cached('o'+id,k=>OUT[id].build(k)),PLOT[i][0],0,PLOT[i][1],0,root,0,{loc:'plot',i,id})});
 /* name signs */
 const nm=S.name||T.names[0],fg=st.glass?'#9EF5FF':'#FFF4D6',bg=st.glass?'#14303E':shade(S.accent,.42);
 const s1=sign(nm,st.palace?1.15:1.5,fg,bg,1,st.palace?11.5:13);s1.position.set(0,st.palace?min(H.roofY-.3,8.1)+.1:4.65,st.palace?5.06:flip?1.15:3.3);if(flip)s1.position.y=H.roofY+1.9;(flip?root:cut).add(s1);if(flip){const b=s1.clone();b.rotation.y=PI;b.position.z-=.06;root.add(b)}
 put(cached('pole'+key,k=>{k.b(0,0,0,.5,8.6,.5,WHITE);k.b(0,0,0,1.6,.4,1.6,'#8C8F98',{p:P.stone,s:1,solid:1});k.b(0,5.3,0,6.4,2.9,.5,S.accent);k.b(0,5.45,0,6.1,2.6,.56,shade(S.accent,.35));k.g(G.sph(.75,16,12),'#FFD24A',0,9.1,0,0,0,0,1,1,1,'g');for(let i=0;i<9;i++)for(const s of[0,1])k.g(G.sph(.12,8,6),'#FFF0B8',-3.05+i*.76,5.3+s*2.9,0,0,0,0,1,1,1,'g')}),-7.3,0,36.3,0,cut,0);
 for(const r of[0,PI]){const a=sign(nm,1.25,'#FFF4D6','',1,5.7),b=sign('★'.repeat(T.tier),.85,'#FFD24A','',1,5);const z=r?36.3-.3:36.3+.3;a.position.set(-7.3,7.15,z);b.position.set(-7.3,6.05,z);a.rotation.y=b.rotation.y=r;cut.add(a,b)}
 return H}

/* ================= Walking routes ================= */
/* Every place has a chain of points from the lift on the ground floor. Two chains share their start, so a route is one chain backwards and the other forwards. */
const nd=(k,x,y,z,f)=>({k,x,y,z,f});
export function chainTo(H,S,p){const Y=H.fy,zc=H.zc,L=f=>nd('L'+f,H.liftX,f<S.floors?Y(f):H.roofY,f<S.floors?zc:H.flip?zc:-DEP+1.6,f),base=[L(0)],A=[];
 if(p.loc=='plot'||p.loc=='out'){A.push(...base,nd('F',0,Y(0),H.flip?-1:-3,0),nd('F2',0,0,4,0));const d=z=>nd('d'+z,0,0,z,0),i=p.i;
  if(p.loc=='plot'){const[x,z]=PLOT[i],far=abs(x)>20,s=x<0?-1:1;A.push(d(11));if(far){A.push(d(19),nd('e'+s,s*22.5,0,19,0));A.push(nd('q'+i,s*23.6,0,z<19?17:21.5,0))}else{if(z>19)A.push(d(19),d(27));A.push(nd('q'+i,s*6.4,0,z,0))}}
  else for(const z of[11,19,27,36])if(p.z>z-4)A.push(d(z));return A}
 if(p.loc=='roof'||p.f>=S.floors&&p.loc!='lift')return[...base,L(S.floors)];
 const f=p.f||0;A.push(base[0]);if(f)A.push(L(f));if(p.loc=='lift')return A;
 if(p.loc=='lob'||p.id=='lobby')return[...A,nd('C0m',0,Y(0),zc,0),nd('I0m',0,Y(0),H.flip?-4.8:-6.6,0)];
 if(p.loc=='cell'){const w=p.w*CW,x=H.flip?p.mx+w/2-1.5:p.mx-w/2+1.5,z=H.flip?-4.9:-6.5;A.push(nd(`C${f},${p.c}`,x,Y(f),zc,f),nd(`I${f},${p.c}`,x,Y(f),z,f));if(p.bal)A.push(nd(`B${f},${p.c}`,p.x,Y(f),-1,f))}
 return A}
export function where(H,S,p){/* describe a position in the same words as a spot */
 if(abs(p.x)<H.W/2+.2&&p.z>-DEP-.2&&p.z<(H.flip?.2:2.4)&&p.y>-.5&&(p.z<.3||p.y>2)){const f=floor((p.y-Y0+.6)/CH);if(f>=S.floors)return{loc:'roof',f:S.floors};const inCor=H.flip?p.z>-CD:p.z<-8;if(inCor)return{loc:'lift',f};const c=min(S.cols-1,max(0,floor((p.x+H.W/2)/CW)));if(isLob(S,f,c))return{loc:'lob',f:0};const id=at(S,f,c);if(!id)return{loc:'lift',f};const own=S.grid[f][c]=='<'?c-1:c,w=ALLCELL[id].w;return{loc:'cell',f,c:own,w,id,mx:colX(S,own)+(w-1)*CW/2,x:p.x,bal:p.z>0}}
 for(let i=0;i<8;i++)if(abs(p.x-PLOT[i][0])<8.4&&abs(p.z-PLOT[i][1])<7.6)return{loc:'plot',i};
 return{loc:'out',z:p.z}}
export function route(H,S,from,spot){const a=chainTo(H,S,where(H,S,from)),b=chainTo(H,S,spot);let n=0;while(n<a.length&&n<b.length&&a[n].k==b[n].k)n++;const r=a.slice(n).reverse(),last=a[n-1],rest=b.slice(n);
 if(!r.length||!rest.length)r.push(last);r.push(...rest);
 /* in a corridor walk straight past the lift */
 const o=r.filter((q,i)=>!(q.k[0]=='L'&&i&&i<r.length-1&&r[i-1].f==q.f&&r[i+1].f==q.f)&&!(q==last&&!rest.length&&q.k[0]!='q'&&q.k[0]!='I'));o.push({k:'end',x:spot.x,y:spot.y,z:spot.z,f:spot.f||0});return o}
