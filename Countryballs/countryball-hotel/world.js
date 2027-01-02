/* Places, sky, light and water. */
import {PLAIN,U,skyU,skyMat,waterSrc} from './gfx.js';
import {faceLight} from './balls.js';
import {glowAt,THREE,Kit,PAT as P,G,V,M4,PI,sin,cos,abs,min,max,floor,hypot,rng,lerp,clamp,smooth,MAT,uIn,uOut,shade} from './kit.js';
const WHITE='#FBFAF4';
/* ================= Places ================= */
export const PLACES={
 beach:{n:'Sunny beach',d:'Warm sand and a turquoise sea',love:['water','food'],top:'#3E9FE8',hor:'#CDEFFB',ground:'#F0DDAA',lawn:'#F3E4B8',road:'#D9C08C',ride:'taxi',amb:'sea'},
 city:{n:'Big city',d:'Lights, traffic and tall buildings',love:['food','show'],cover:.15,top:'#4E93DA',hor:'#D5E4F0',ground:'#8E949E',lawn:'#9CC47E',road:'#4A4F5C',ride:'taxi',amb:'city'},
 snow:{n:'Snowy mountains',d:'Fresh snow, pine trees and cold noses',love:['calm','food'],cover:.2,look:{tint:[1.02,1.04,1.07]},top:'#5FA9E6',hor:'#E8F4FC',ground:'#F2F8FD',lawn:'#E6F1FA',road:'#C6D3DF',ride:'sleigh',amb:'wind'},
 desert:{n:'Desert highway',d:'Red rocks, cactus and a long, long road',love:['water','play'],look:{tint:[1.03,1,.96]},top:'#3F8FD8',hor:'#FBE3BE',ground:'#E0A566',lawn:'#E8B87C',road:'#5A5560',ride:'taxi',amb:'wind'},
 jungle:{n:'Rainforest',d:'Giant trees, parrots and a waterfall',love:['learn','calm'],cover:.4,look:{tint:[1,1.03,.97],sat:1.05},top:'#4FA8C8',hor:'#DDF2D8',ground:'#4E8E42',lawn:'#6DB04F',road:'#A07B52',ride:'jeep',amb:'birds'},
 lake:{n:'Quiet lake',d:'Green hills, sheep and a sailing boat',love:['sport','calm'],top:'#4A9DE4',hor:'#DCEFF8',ground:'#7FBF5C',lawn:'#8FCC68',road:'#C9B48C',ride:'taxi',amb:'birds'},
 sea:{n:'Under the sea',d:'Coral gardens and very curious fish',love:['show','play'],look:{tint:[.95,1.02,1.05],sat:1.05},top:'#0A4E8C',hor:'#1F93BE',ground:'#D8CB9A',lawn:'#E3D8AC',road:'#B9AC80',ride:'sub',amb:'bubbles',g:.55,wet:1},
 moon:{n:'The Moon',d:'Low gravity! Every hop is a big hop',love:['learn','view'],top:'#05060F',hor:'#131830',ground:'#A9ABB4',lawn:'#B9BBC6',road:'#85889A',ride:'rover',amb:'hum',g:.34,space:1}
};
export const LOVE={water:'somewhere to splash',food:'good food',show:'films and dancing',calm:'quiet, cosy places',play:'places to play',learn:'things to discover',sport:'sport',view:'a high viewpoint'};

/* ================= Water ================= */
export const wT={value:0},wSky={value:new THREE.Color('#BFE6FF')},wLight={value:1};
const wm={};
/* water lies flat; its place is baked into the shape so that the mirror finds it */
export function waterMesh(x,y,z,w,d,k){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-PI/2).translate(x,0,z),waterMat(k));m.position.y=y;m.userData.water=1;if(k=='pool')m.renderOrder=2;return m}
export function waterMat(k){if(wm[k])return wm[k];const pool=k=='pool';return wm[k]=new THREE.ShaderMaterial({transparent:true,depthWrite:!pool,uniforms:{t:wT,sky:wSky,li:wLight,c:{value:new THREE.Color(pool?'#2BB7E3':k=='sea'?'#1C93BE':'#2F7FA8')},op:{value:pool?.8:.96},sc:{value:pool?1.5:.22},fc:{value:new THREE.Color()},fd:{value:0},...(PLAIN?{}:{gReflY:U.gReflY,gRefl:U.gRefl,gReflM:U.gReflM,gNoise:U.gNoise,sunD:skyU.sunD,sunC:skyU.sunC,glow:skyU.glow})},...(PLAIN?{
 vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`varying vec3 w;uniform float t,op,sc,li,fd;uniform vec3 c,sky,fc;
 float n(vec2 p){return sin(p.x+sin(p.y*1.3+t*.7))*sin(p.y*1.1+sin(p.x*.9-t*.5));}
 void main(){vec2 p=w.xz*sc;float a=n(p*1.9+t*.5)+.6*n(p*3.7-t*.6)+.3*n(p*8.1+t);float e=pow(1.-abs(a)*.62,7.);vec3 v=normalize(cameraPosition-w);vec3 nn=normalize(vec3(a*.12,1.,n(p.yx*2.3)*.12));float f=pow(1.-max(dot(v,nn),0.),3.);
 vec3 o=mix(c*(.86+a*.1),sky,f*.6)+e*.32;o*=li;float d=length(cameraPosition-w);o=mix(o,fc,1.-exp(-fd*fd*d*d));gl_FragColor=vec4(o,op);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}:waterSrc)})}

/* ================= Props ================= */
const kit=f=>{const k=new Kit;f(k);return k.done()};
const PR={
 palm:k=>{for(let i=0;i<6;i++)k.g(G.cyl(.28-.02*i,.32-.02*i,1.6,7),i%2?'#A97B4B':'#94683C',i*i*.06,.8+i*1.45,0,0,0,-.05*i);for(let i=0;i<8;i++){const t=i*PI/4;k.g(G.cone(.55,4.4,4),i%2?'#3FA34D':'#58B85C',1.9+cos(t)*2,8.8-.5,sin(t)*2,0,-t,-PI/2-.32,1,1,.18)}k.sph(1.9,8.6,.4,.3,'#6B4426')},
 tree:k=>{k.cyl(0,0,0,.35,.5,3,'#7A5230',8);k.g(G.ico(2.3),'#4FA046',0,4.6);k.g(G.ico(1.7),'#66B855',1.2,5.6,.5);k.g(G.ico(1.6),'#3F8C3B',-1.1,5.2,-.6)},
 giant:k=>{k.cyl(0,0,0,.9,1.6,13,'#6B4A2E',9);for(let i=0;i<4;i++)k.g(G.cone(.9,3,5),'#6B4A2E',cos(i*1.6)*1.3,1,sin(i*1.6)*1.3);for(const[x,y,z,r,c]of[[0,15,0,5,'#2F7D3A'],[3.5,13.5,1,3.4,'#3E9A48'],[-3.4,14,-1,3.6,'#27692F'],[0,17.5,1,3,'#4CAB55']])k.g(G.ico(r),c,x,y,z,0,0,0,1,.62,1)},
 fern:k=>{for(let i=0;i<8;i++){const t=i*.785;k.g(G.cone(.5,2.8,4),i%2?'#2E8B45':'#46A85A',cos(t)*1,1,sin(t)*1,0,-t,-1,1,1,.2)}},
 flower:k=>{k.g(G.ico(1.1),'#3E9148',0,.6);for(let i=0;i<6;i++)k.g(G.ico(.26,0),['#FF6B8A','#FFD24A','#FF8A3B'][i%3],cos(i)*.8,1+sin(i*2)*.3,sin(i)*.8)},
 pine:k=>{k.cyl(0,0,0,.3,.4,1.6,'#6B4A2E',7);k.g(G.cone(2.3,3,9),'#3E7D62',0,2.9);k.g(G.cone(1.8,2.6,9),'#DDEDF7',0,4.6);k.g(G.cone(1.2,2.2,9),'#FFFFFF',0,6.2)},
 cactus:k=>{const c=(r,l)=>new THREE.CapsuleGeometry(r,l,4,9);k.g(c(.6,4),'#3E8E4E',0,2.4);k.g(c(.35,1.4),'#4BA25C',1.3,3.4);k.g(G.cyl(.3,.3,1,7),'#4BA25C',.8,2.7,0,0,0,PI/2);k.g(c(.32,1),'#4BA25C',-1.2,2.7);k.g(G.cyl(.28,.28,.9,7),'#4BA25C',-.75,2.2,0,0,0,PI/2);k.g(G.ico(.35,0),'#FF6BA8',0,5.1)},
 rock:c=>k=>{k.g(G.ico(1.4,0),c,0,.6,0,.3,.4,0,1.3,.8,1);k.g(G.ico(.7,0),c,1.5,.3,.6)},
 mesa:k=>{let y=0;for(const[r,h,c]of[[17,8,'#C4653A'],[13.5,7,'#D97A48'],[12.5,4,'#B5552F'],[11.5,6,'#E08A55']]){k.g(G.cyl(r*.93,r,h,11),c,0,y+h/2,0,0,y);y+=h}},
 peak:k=>{k.g(G.cone(40,62,7),'#8795AB',0,28);k.g(G.cone(20.6,32,7),'#FFFFFF',0,43.4);k.g(G.cone(24,36,6),'#9AA7BB',30,15,8);k.g(G.cone(11,16.5,6),'#FFFFFF',30,25,8)},
 hill:c=>k=>k.g(G.sph(30,20,10),c,0,-6,0,0,0,0,1.5,.62,1.2),
 tower:i=>k=>{const c=['#7C8CA6','#B59A86','#5F7F95','#A3AAB8','#8A7690'][i],h=[34,24,48,30,62][i],w=[13,15,12,18,13][i];k.b(0,0,0,w,h,w,c,{p:P.panel,s:3});for(let s=0;s<4;s++)k.at(0,0,0,s*PI/2,()=>{for(let y=2;y<h-3;y+=4)for(let x=0;x<4;x++){const on=(x*7+y*3+s*5+i)%5<2;k.quad(V(-w/2+1.1+x*(w-2)/4,y,w/2+.06),V(1),V(0,1),(w-2)/4-.7,2.3,on?'#FFE6A0':'#3B5470',0,1,on?'g':'m')}});k.b(0,h,0,w*.6,2.4,w*.6,shade(c,.8));if(i%2==0){k.cyl(0,h+2,0,.15,.3,9,'#4A4F5C',6)}},
 coral:c=>k=>{for(let i=0;i<7;i++){const a=i*.9;k.g(new THREE.CapsuleGeometry(.24,1.5+(i%3)*.6,3,7),c,cos(a)*.7,1.1+(i%3)*.3,sin(a)*.7,sin(a)*.5,0,-cos(a)*.5)}k.g(G.sph(.9,9,6),shade(c,.8),0,.1,0,0,0,0,1,.5,1)},
 brain:k=>{k.g(G.ico(1.5,2),'#F2A65A',0,.5,0,0,0,0,1,.75,1);k.g(G.tor(.9,.16,5,14),'#E0559A',1.8,.9,0,.5)},
 kelp:k=>{for(let i=0;i<5;i++)for(let j=0;j<7;j++)k.g(G.sph(.55,6,5),j%2?'#2E8B57':'#3FA868',cos(i*1.3)*1+sin(j+i)*.35,1+j*1.5,sin(i*1.3)*1,0,i,sin(j)*.4,.28,1.6,.1)},
 crater:k=>{k.g(G.tor(3,.8,7,22),'#BFC1CC',0,.05,0,PI/2,0,0,1,1,.8);k.g(G.cyl(2.7,2.7,.05,22),'#8C8F9C',0,.06)},
 lampp:k=>{k.cyl(0,0,0,.09,.14,4.6,'#2B3350',6);k.g(G.sph(.4,10,8),'#FFF0B8',0,4.8,0,0,0,0,1,1,1,'g')},
 umbrella:k=>{k.cyl(0,0,0,.07,.07,3,WHITE,5);k.g(G.cone(2,1,10),'#F2503B',0,3.2);k.g(G.cone(1.2,.65,10),WHITE,0,3.45);k.b(2,0,0,1,.25,2.2,'#1E86E5')},
 sheep:k=>{k.g(G.ico(.8),WHITE,0,1,0,0,0,0,1.25,.9,.9);k.sph(1.05,1.25,0,.35,'#2A2A33');for(const a of[-1,1])for(const b of[-1,1])k.cyl(a*.45,0,b*.3,.09,.09,.6,'#2A2A33',6)},
 cabin:k=>{k.b(0,0,0,6,3.4,5,'#A56F42',{p:P.log,s:2});for(const s of[-1,1])k.b(s*1.9,3.9,0,4.7,.3,6.2,'#FFFFFF',{rz:-s*.6});k.b(0,0,2.55,1.2,2.2,.1,'#5A3D28');k.quad(V(1.2,1.2,2.56),V(1),V(0,1),1.2,1.2,'#FFE08A',0,1,'g')}
};
export class World{
 constructor(scene){this.s=scene;this.g=null;this.an=[]}
 clear(){if(this.g){this.s.remove(this.g);this.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()})}this.an=[]}
 build(id){this.clear();const L=PLACES[id],g=this.g=new THREE.Group(),r=rng(11+id.length*7);this.id=id;this.s.add(g);
  const add=(m,x=0,y=0,z=0,ry=0,s=1)=>{for(const b of['m','g','t'])if(m[b]){const e=new THREE.Mesh(m[b],b=='m'?MAT.out:b=='g'?MAT.glow:MAT.glass);e.receiveShadow=true;const q=new THREE.Group();q.add(e);q.position.set(x,y,z);q.rotation.y=ry;q.scale.setScalar(s);g.add(q)}};
  const ok=(x,z,pad=0)=>!(abs(x)<54+pad&&z>-28-pad&&z<53+pad)&&!(z>36-pad&&z<48+pad);
  const scat=(f,n,r0,r1,s=[.8,1.3],o={})=>{const m=kit(f),M=[];let t=0;while(M.length<n&&t++<n*40){const a=r()*2*PI,R=r0+(r1-r0)*Math.sqrt(r()),x=cos(a)*R,z=10+sin(a)*R;if(!ok(x,z,o.pad||2)||(o.z&&z>o.z)||(o.zmin&&z<o.zmin)||(o.f&&!o.f(x,z)))continue;const q=s[0]+r()*(s[1]-s[0]);M.push(M4(x,o.y||0,z,0,r()*6.3,0,q))}
   for(const b of['m','g'])if(m[b]){const e=new THREE.InstancedMesh(m[b],b=='m'?MAT.out:MAT.glow,M.length);M.forEach((q,i)=>e.setMatrixAt(i,q));e.castShadow=!o.ns&&b=='m';e.receiveShadow=true;e.frustumCulled=false;g.add(e)}};
  /* ground with soft colour patches */
  {const G0=new THREE.PlaneGeometry(1400,1400,90,90).rotateX(-PI/2),p=G0.attributes.position,c=[],k=new THREE.Color(L.ground),u=[];const seaZ=id=='beach'?64:id=='lake'?66:1e9;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),n=sin(x*.043)*sin(z*.051)+.5*sin(x*.11+z*.09);if(hypot(x,z)>70&&z<seaZ-4)p.setY(i,-.1+(id=='moon'||id=='desert'||id=='snow'?max(0,n)*2.2*clamp((hypot(x,z)-80)/80,0,1):0));if(z>seaZ+2)p.setY(i,-2.5);const f=1+n*.055;c.push(k.r*f,k.g*f,k.b*f);u.push(.06,.9)}G0.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G0.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G0.computeVertexNormals();const m=new THREE.Mesh(G0,MAT.out);m.position.y=-.06;m.receiveShadow=true;g.add(m)}
  /* gardens, drive, road: the same for every hotel */
  const lot=kit(k=>{k.b(0,-.06,11,84,.07,54,L.lawn,{p:P.rough,s:6});const pv=id=='moon'?'#9EA1B2':id=='sea'?'#CDBE8E':'#D8CCB8';k.b(0,0,18.5,10,.035,36,pv,{p:P.stone,s:2.5});k.b(0,0,19,80,.03,1.3,pv,{p:P.stone,s:1.3});k.b(0,0,42,700,.03,9,L.road,{p:P.rough,s:12});if(id!='sea'&&id!='moon')for(let i=-20;i<=20;i++)k.b(i*8,.03,42,3.4,.012,.25,id=='snow'?'#9FB2C4':'#F4EBD0');for(const z of[37.3,46.7])k.b(0,0,z,700,.1,.5,shade(L.road,1.25));for(let i=-4;i<=4;i++){if(abs(i)>0)for(const z of[36.2])PRlamp(k,i*10.5,z)}for(const s of[-1,1])for(const z of[6,16,26])PRlamp(k,s*5.4,z+2.5)});add(lot);
  const mv=(f,fn)=>{const m=kit(f),e=new THREE.Group();for(const b of['m','g','t'])if(m[b]){const q=new THREE.Mesh(m[b],b=='m'?MAT.out:b=='g'?MAT.glow:MAT.glass);q.castShadow=b=='m';e.add(q)}g.add(e);this.an.push(t=>fn(e,t))};
  const sea=(z0,mat)=>{g.add(waterMesh(0,-.35,z0+450,1600,900,mat))};
  if(id=='beach'){sea(56,'sea');scat(PR.palm,60,60,170,[.8,1.5],{z:60});scat(PR.umbrella,22,20,120,[.9,1.2],{zmin:49,z:55,pad:0,f:(x,z)=>abs(x)>8});scat(PR.rock('#B9A98C'),16,70,200,[1,3],{z:60});scat(PR.hill('#6FAE62'),9,240,380,[1,2],{z:-60,ns:1});
   for(const[x,z,c]of[[-60,120,'#F2503B'],[45,150,'#F2B632'],[110,190,'#FFFFFF']])mv(k=>{k.g(G.sph(3,12,8),WHITE,0,.4,0,0,0,0,1.6,.4,.6);k.cyl(0,.4,0,.12,.12,9,'#7A5230',6);const s=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(4.2,0),new THREE.Vector2(0,7.6)]);k.g(new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false}),c,.3,1.6,0)},(e,t)=>{e.position.set(x+sin(t*.05+z)*26,-.3+sin(t*1.1+x)*.15,z);e.rotation.z=sin(t*.9+x)*.05})}
  if(id=='city'){for(let i=0;i<5;i++)scat(PR.tower(i),15,i>3?120:78,250,[.9,1.5],{pad:16});scat(PR.tree,40,56,76,[.6,.9],{pad:1});for(let i=0;i<7;i++){const c=['#F2B632','#E5533D','#2F9BD8','#F4F4F4','#3EBB72','#7A3E9C','#F2B632'][i],d=i%2?1:-1;mv(k=>VEH.taxi(k,c,i%3!=0),(e,t)=>{const x=((t*(9+i%3*2)+i*57)%360)-180;e.position.set(d*x,.03,42+d*2.2);e.rotation.y=d*PI/2})}}
  if(id=='snow'){scat(PR.peak,9,230,340,[.9,1.6],{z:60,ns:1,pad:60});scat(PR.peak,5,300,380,[.9,1.4],{zmin:120,ns:1});scat(PR.pine,190,58,210,[.8,1.7]);scat(PR.cabin,7,75,150,[1,1.2],{pad:8});mv(k=>{k.g(G.sph(1.3,16,12),'#FFFFFF',0,1.1);k.g(G.sph(.95,16,12),'#FFFFFF',0,2.8);k.g(G.sph(.65,16,12),'#FFFFFF',0,4.1);k.g(G.cone(.12,.7,8),'#F2803B',0,4.1,.9,PI/2);for(const s of[-1,1])k.sph(s*.22,4.3,.58,.08,'#15161C');k.cyl(0,4.55,0,.75,.75,.1,'#20222C',16);k.cyl(0,4.6,0,.5,.5,.8,'#20222C',16)},e=>{e.position.set(44.5,0,33);e.rotation.y=-.6})}
  if(id=='desert'){scat(PR.mesa,14,150,330,[.8,1.9],{ns:1,pad:40});scat(PR.cactus,80,56,200,[.7,1.5]);scat(PR.rock('#C9764A'),60,56,190,[.6,2.2])}
  if(id=='jungle'){scat(PR.giant,110,64,190,[.9,1.6],{pad:6});scat(PR.palm,60,56,130,[.8,1.3]);scat(PR.fern,170,54,130,[.8,1.7]);scat(PR.flower,70,54,110,[.8,1.4]);scat(PR.hill('#3E7D3E'),8,230,340,[1,1.8],{z:-40,ns:1});
   add(kit(k=>{k.g(G.cyl(20,26,46,10),'#6E7A6A',0,23,0);k.g(G.ico(21),'#3E8E42',0,46,0,0,0,0,1,.3,1);for(let i=0;i<7;i++)k.b(-4.5+i*1.5,0,24+(i%2)*.4,1.5,45,.6,i%2?'#DFF6FF':'#B9E8FA',{rx:-.06})}),-62,0,-74,.5);for(let i=0;i<5;i++)mv(k=>{const c=['#E5322D','#2F9BD8','#F2B632','#3EBB72','#E5322D'][i];k.g(G.sph(.3,8,6),c,0,0,0,0,0,0,.8,.8,1.6);for(const s of[-1,1])k.b(s*.6,0,0,1,.05,.5,c,{rz:s*.25})},(e,t)=>{const a=t*.25+i*1.3;e.position.set(cos(a)*(40+i*5),15+i*2+sin(t+i)*2,10+sin(a)*36);e.rotation.y=-a;e.scale.set(1,1+sin(t*12+i)*.5,1)})}
  if(id=='lake'){sea(60,'lake');scat(PR.hill('#6FB552'),12,160,300,[.8,1.9],{z:-30,ns:1});scat(PR.hill('#5FA34A'),10,400,520,[1.2,2.4],{zmin:330,ns:1});scat(PR.tree,130,57,180,[.8,1.5],{z:54});scat(PR.sheep,26,58,110,[.9,1.2],{z:30});scat(PR.cabin,5,75,130,[.9,1.1],{z:20,pad:8});mv(k=>{k.g(G.sph(3,12,8),'#B5573A',0,.4,0,0,0,0,1.5,.4,.6);k.cyl(0,.4,0,.1,.1,8,'#7A5230',6);const s=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(3.8,0),new THREE.Vector2(0,6.6)]);k.g(new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false}),WHITE,.3,1.6,0)},(e,t)=>{e.position.set(sin(t*.04)*40,-.3,110);e.rotation.z=sin(t)*.04})}
  if(id=='sea'){for(const c of['#FF7BAC','#FF9A4D','#B07CFF'])scat(PR.coral(c),46,54,160,[1,2.8]);scat(PR.brain,40,54,150,[.8,2]);scat(PR.kelp,70,56,170,[.9,1.9]);scat(PR.rock('#5E7F95'),30,70,190,[1,4]);for(let q=0;q<5;q++){const col=['#FFB13B','#FF6B8A','#FFE14D','#8CF0E0','#FFFFFF'][q],m=kit(k=>{k.g(G.sph(.5,8,6),col,0,0,0,0,0,0,.4,.7,1.1);k.g(G.cone(.4,.55,4),col,0,0,-.75,PI/2,0,0,.3,1,1)}),n=34,e=new THREE.InstancedMesh(m.m,MAT.out,n);e.frustumCulled=false;g.add(e);const o=Array.from({length:n},()=>[r()*5-2.5,r()*3-1.5,r()*7-3.5]),mm=new THREE.Matrix4;this.an.push(t=>{const a=t*(.09+q*.02)+q*1.3,R=38+q*9;for(let i=0;i<n;i++){const b=a+o[i][2]*.02;mm.copy(M4(cos(b)*(R+o[i][0]),9+q*3.4+o[i][1]+sin(t*1.5+i)*.3,12+sin(b)*(R*.8+o[i][0]),0,-b+sin(t*7+i)*.18,0,1+q*.12));e.setMatrixAt(i,mm)}e.instanceMatrix.needsUpdate=true})}
   mv(k=>{k.g(G.sph(4,18,12),'#4A7FA8',0,0,0,0,0,0,.9,.8,2);k.g(G.sph(3.8,18,12),'#E3F0F5',0,-.6,0,0,0,0,.85,.7,1.9);for(const s of[-1,1]){k.sph(s*2.7,.5,5,.3,'#15161C');k.b(s*4,-1,1,3.6,.3,1.6,'#4A7FA8',{rz:s*-.4})}k.b(0,0,-9.5,6,.4,2.4,'#4A7FA8')},(e,t)=>{const a=t*.05;e.position.set(cos(a)*78,26+sin(t*.4)*2,sin(a)*78);e.rotation.set(sin(t*.6)*.06,-a,0)})}
  if(id=='moon'){scat(PR.crater,46,58,230,[.8,3.6],{ns:1});scat(PR.rock('#8F92A0'),70,56,230,[.6,2.8]);mv(k=>{k.g(G.sph(30,36,24),'#2F7FD0',0,0,0,0,0,0,1,1,1,'g');for(const[a,b,s]of[[.3,.5,13],[1.2,-.2,11],[2.3,.3,14],[3.3,-.5,10],[4.4,.5,12],[5.4,-.1,11],[.6,-.6,9]])k.g(G.sph(s,12,9),'#4FAF5C',cos(a)*cos(b)*21.5,sin(b)*21.5,sin(a)*cos(b)*21.5,0,0,0,.95,.95,.95,'g');k.g(G.sph(6,10,8),'#FFFFFF',0,28,0,0,0,0,1.6,.5,1.6,'g');for(let i=0;i<7;i++)k.g(G.sph(6,10,6),'#FFFFFF',cos(i*.9)*27,sin(i*2.1)*17,sin(i*.9)*27,0,-i*.9,0,.35,.4,1.5,'g')},(e,t)=>{e.position.set(95,120,230);e.scale.setScalar(1.25);e.rotation.y=t*.03});
   mv(k=>{k.g(G.cyl(2,2.4,1.4,8),GOLD2,0,2.4);k.g(G.cyl(1.3,1.9,2,8),'#E8EDF5',0,4.1);for(let i=0;i<4;i++){const a=i*PI/2+.78;k.g(G.cyl(.1,.1,3.6,6),'#C4CCD6',cos(a)*2.5,1.4,sin(a)*2.5,sin(a)*.55,0,-cos(a)*-.55);k.cyl(cos(a)*3.4,0,sin(a)*3.4,.6,.6,.12,GOLD2,10)}},e=>e.position.set(-50,0,58))}
  if(PLAIN&&id!='sea'&&id!='moon'){const cm=new THREE.MeshLambertMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.35,transparent:true,opacity:.94,fog:false});this.cm=cm;const ge=kit(k=>{k.g(G.ico(10,2),WHITE,0);k.g(G.ico(7,2),WHITE,10,-1.5,1);k.g(G.ico(6,2),WHITE,-10,-2);k.g(G.ico(6.5,2),WHITE,4,4,-3)}).m,n=22,e=new THREE.InstancedMesh(ge,cm,n),d=Array.from({length:n},()=>[r()*2*PI,210+r()*380,95+r()*90,.8+r()*1.4,r()*6]);e.frustumCulled=false;g.add(e);this.an.push(t=>{for(let i=0;i<n;i++){const[a,R,y,s,ry]=d[i];e.setMatrixAt(i,M4(cos(a+t*.003)*R,y,sin(a+t*.003)*R,0,ry,0,s,s*.6,s))}e.instanceMatrix.needsUpdate=true})}else this.cm=null;
  /* snowflakes or bubbles */
  this.fl=null;if(id=='snow'||id=='sea'){const n=900,a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=r()*80;const q=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(a,3)),new THREE.PointsMaterial({map:dot,color:id=='sea'?'#CFF6FF':'#fff',size:id=='sea'?.42:.5,transparent:true,depthWrite:false,opacity:id=='sea'?.55:.95}));q.frustumCulled=false;g.add(q);this.fl=q;this.up=id=='sea'?1:-1}
 }
 tick(t,dt,cam,H){for(const f of this.an)f(t);if(this.fl){const a=this.fl.geometry.attributes.position,p=a.array,w=(v,c)=>c-40+(((v-c+40)%80)+80)%80,y0=max(0,cam.y-25),hw=H?H.W/2:0;for(let i=0;i<p.length;i+=3){const x=w(p[i]+sin(t+i)*dt*.8,cam.x),z=w(p[i+2]+cos(t*.7+i)*dt*.6,cam.z);let y=p[i+1]+this.up*(2.4+(i%5)*.4)*dt;y=y0+(((y-y0)%50)+50)%50;/* keep it outside the hotel */if(H&&abs(x)<hw+.5&&z<.4&&z>-11.8&&y<H.roofY)y=this.up>0?H.roofY+1:H.roofY+45;p[i]=x;p[i+1]=y;p[i+2]=z}a.needsUpdate=true}}
}
const GOLD2='#E3B23C';
function PRlamp(k,x,z){k.cyl(x,0,z,.07,.11,3.4,'#2B3350',6);k.g(G.sph(.28,10,8),'#FFF0B8',x,3.6,z,0,0,0,1,1,1,'g');k.g(G.cone(.34,.25,8),'#2B3350',x,3.95,z)}
export const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(.35,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();

/* ================= Rides. Front is +z ================= */
export const VEH={
 taxi(k,c='#FFC83B',plain){k.b(0,.35,0,1.9,.62,4.2,c);k.b(0,.97,-.2,1.66,.62,2.2,c);k.b(0,1.02,.92,1.5,.5,.06,'#BFEAFF');k.b(0,1.02,-1.32,1.5,.5,.06,'#BFEAFF');if(!plain){k.b(0,1.6,-.2,.9,.26,.4,'#20222C');k.b(0,1.63,.01,.7,.18,.03,'#FFF3C4',{b:'g'});for(let i=0;i<14;i++)for(const s of[-1,1])k.b(s*.96,.62+(i%2)*.13,-1.85+i*.28,.03,.13,.28,'#20222C')}for(const s of[-1,1]){k.b(s*.84,1.02,-.2,.04,.48,1.8,'#BFEAFF');for(const b of[-1.3,1.3])k.g(G.cyl(.38,.38,.3,14),'#20222C',s*.88,.38,b,0,0,PI/2);k.b(s*.65,.58,2.11,.35,.18,.04,'#FFF3C4',{b:'g'});k.b(s*.65,.58,-2.11,.35,.18,.04,'#FF4B3B',{b:'g'})}},
 jeep(k){k.b(0,.55,0,2,.7,4.1,'#7A9A3E');k.b(0,1.2,1.1,1.8,.75,.08,'#BFEAFF');for(const s of[-1,1]){for(const b of[-.1,-1.8])k.cyl(s*.9,1.2,b,.05,.05,1.1,'#20222C',5);for(const b of[-1.3,1.3])k.g(G.cyl(.52,.52,.36,14),'#20222C',s*.95,.52,b,0,0,PI/2);k.b(s*.7,.85,2.06,.3,.22,.04,'#FFF3C4',{b:'g'})}k.b(0,2.3,-.9,1.95,.1,1.9,'#5E7A2E')},
 sleigh(k){k.b(0,.55,-.4,1.8,.25,3,'#C2302E');k.b(0,.8,-1.8,1.8,1.1,.2,'#C2302E');for(const s of[-1,1]){k.b(s*.85,.8,-.6,.14,.6,2.4,GOLD2);k.b(s*.75,.05,.2,.12,.1,4.6,GOLD2);for(const z of[-1.2,.6])k.b(s*.75,.1,z,.08,.5,.08,GOLD2)}k.at(0,0,3.4,0,()=>{k.g(G.sph(.55,12,9),'#8A5A38',0,1.15,0,0,0,0,.8,.8,1.4);for(const a of[-1,1])for(const b of[-1,1])k.cyl(a*.25,0,b*.5,.09,.08,.8,'#8A5A38',6);k.g(G.cyl(.2,.25,.8,8),'#8A5A38',0,1.75,.65,.4);k.g(G.sph(.3,10,8),'#8A5A38',0,2.15,.95,0,0,0,.85,.9,1.3);k.g(G.sph(.12,8,6),'#FF3B2B',0,2.15,1.36,0,0,0,1,1,1,'g');for(const s of[-1,1]){k.b(s*.35,2.4,.75,.07,.8,.07,'#6E4A2E',{rz:-s*.4});k.b(s*.6,2.75,.75,.45,.07,.07,'#6E4A2E')}})},
 sub(k){k.g(G.sph(1.5,18,12),'#FFC83B',0,1.6,0,0,0,0,1,1,1.8);k.b(0,2.8,-.2,1,.9,1.3,'#FFC83B');k.cyl(0,3.6,-.2,.08,.08,.8,'#E5533D',6);k.b(0,4.3,.05,.3,.22,.6,'#E5533D');k.g(G.sph(.95,16,12),'#BFEAFF',0,1.7,1.85);for(const s of[-1,1])for(const z of[-.9,.4]){k.g(G.cyl(.38,.38,.15,16),'#E5533D',s*1.38,1.75,z,0,0,PI/2);k.g(G.cyl(.28,.28,.18,16),'#BFEAFF',s*1.4,1.75,z,0,0,PI/2,1,1,1,'g')}for(let i=0;i<3;i++)k.b(0,1.45,-2.9,.3,.3,.1,'#E5533D',{rz:i});k.b(0,1.5,-2.9,1.9,.2,.12,'#E5533D',{rz:.7});k.b(0,1.5,-2.9,1.9,.2,.12,'#E5533D',{rz:-.7})},
 rover(k){k.b(0,.8,0,2,.35,4,'#E8EDF5');k.b(0,1.15,-1.1,1.8,.8,1.3,GOLD2);k.g(G.sph(1.05,16,10),'#BFEAFF',0,1.35,.8,0,0,0,1,1,1,'t');for(const s of[-1,1])for(const z of[-1.5,0,1.5])k.g(G.cyl(.5,.5,.4,12),'#4A4F5C',s*1.15,.5,z,0,0,PI/2);k.cyl(.6,1.9,-1.1,.04,.04,1.3,'#C4CCD6',5);k.g(G.cone(.6,.3,14),'#E8EDF5',.6,3.3,-1.1,2.4)},
 heli(k){k.g(G.sph(1.35,18,12),'#E5533D',0,1.6,0,0,0,0,1,.95,1.45);k.g(G.sph(1.1,16,12),'#BFEAFF',0,1.75,.95,0,0,0,.95,.85,1);k.g(G.cyl(.16,.42,3.4,9),'#E5533D',0,1.9,-3,PI/2);k.b(0,1.9,-4.6,.12,1.5,.7,'#F2B632');for(const s of[-1,1]){k.b(s*.9,.15,0,.12,.12,3.2,'#4A4F5C');for(const z of[-.8,.8])k.b(s*.85,.25,z,.08,.6,.08,'#4A4F5C')}k.cyl(0,2.8,0,.1,.1,.6,'#4A4F5C',6)}
};
export const vehicle=(n,c)=>{const m=kit(k=>VEH[n](k,c)),g=new THREE.Group();for(const b of['m','g','t'])if(m[b]){const q=new THREE.Mesh(m[b],b=='m'?MAT.out:b=='g'?MAT.glow:MAT.glass);q.castShadow=b=='m';g.add(q)}if(n=='heli'){const r=new THREE.Mesh(new THREE.BoxGeometry(8.4,.06,.3),new THREE.MeshBasicMaterial({color:'#333948'}));r.position.y=3.45;const r2=r.clone();r2.rotation.y=PI/2;const q=new THREE.Group();q.add(r,r2);q.userData.y=1;g.add(q);g.userData.rotor=q;r.position.y=r2.position.y=3.45}return g};

/* ================= Sky and light. tod runs from 0 (day) through 1 (sunset) to 2 (night) ================= */
const TOD=[{d:[.5,.78,.62],c:'#FFF6E0',si:2.5,hi:1.55,lit:.34,out:0},{d:[-.72,.3,.72],c:'#FFA45C',si:2.2,hi:1.05,top:'#4C5FA8',hor:'#FFB98A',lit:.5,out:.03},{d:[-.35,.72,.55],c:'#A9BFFF',si:.55,hi:.62,top:'#0A1030',hor:'#28335F',lit:.68,out:.06}];
const RICH=[{d:[.5,.78,.62],c:'#FFF0D2',si:3.3,hi:.16,env:.34,lit:.04,out:0,room:.34,lamp:0},{d:[-.72,.3,.72],c:'#FFB27A',si:3.2,hi:.3,env:.42,top:'#4C5FA8',hor:'#FFB98A',lit:.05,out:0,room:.55,lamp:.5},{d:[-.35,.72,.55],c:'#8FA8FF',si:1,hi:1,env:.8,top:'#0B1430',hor:'#2A3260',lit:.05,out:.015,room:.85,lamp:2.2}];
/* the lamps along the road and the path */
const LAMPS=[...[-4,-3,-2,-1,1,2,3,4].map(i=>[i*10.5,3.6,36.2]),...[-1,1].flatMap(s=>[8.5,18.5,28.5].map(z=>[s*5.4,3.6,z]))];
export class Sky{
 constructor(scene){this.s=scene;scene.fog=new THREE.FogExp2(0xffffff,.0022);this.sun=new THREE.DirectionalLight(0xffffff,3);const s=this.sun;s.castShadow=true;s.shadow.mapSize.set(2048,2048);Object.assign(s.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:10,far:320});s.shadow.bias=-.0005;s.shadow.normalBias=.06;this.hemi=new THREE.HemisphereLight(0xffffff,0x999988,1.4);scene.add(s,s.target,this.hemi);
  if(!PLAIN){this.sky=new THREE.Mesh(G.sph(900,32,20),skyMat(false));this.sky.frustumCulled=false;this.sky.renderOrder=-1;scene.add(this.sky);LAMPS.forEach((p,i)=>U.gLamp.value[i]?.set(...p));return}
  this.m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color},hor:{value:new THREE.Color},sd:{value:V(0,1,0)},sc:{value:new THREE.Color},st:{value:0},nt:{value:0},t:wT,ray:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 d;uniform vec3 top,hor,sd,sc;uniform float st,nt,t,ray;
   float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(n,sd),0.);
   c+=sc*(pow(s,6.)*.16+pow(s,60.)*.25)*(1.-nt*.7)*(1.-ray);c=mix(c,sc*(1.5-nt*.4),smoothstep(.9986,.9992,s)*(1.-ray));
   if(st>0.){vec3 q=floor(n*190.);float r=h(q);vec3 f=fract(n*190.)-.5;c+=vec3(smoothstep(.45,0.,length(f)))*step(.988,r)*(.55+.45*sin(t*2.+r*900.))*st*smoothstep(0.,.25,n.y)*1.4;}
   if(ray>0.)c+=vec3(.12,.3,.34)*ray*pow(y,1.5)*(.6+.4*sin(atan(n.x,n.z)*14.+t*.4)*sin(atan(n.x,n.z)*5.-t*.3));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});this.sky=new THREE.Mesh(G.sph(900,32,20),this.m);this.sky.frustumCulled=false;this.sky.renderOrder=-1;scene.add(this.sky)}
 set(tod,L){if(!PLAIN)return this.rich(tod,L);const i=min(1,floor(tod)),f=smooth(tod-i),a=TOD[i],b=TOD[i+1],C=(x,y)=>new THREE.Color(x).lerp(new THREE.Color(y),f),n=clamp(tod-1,0,1);
  let top=C(a.top||L.top,b.top||L.top),hor=C(a.hor||L.hor,b.hor||L.hor),d=V(...a.d).lerp(V(...b.d),f).normalize(),sc=C(a.c,b.c),si=lerp(a.si,b.si,f),hi=lerp(a.hi,b.hi,f),fog=.0021,st=n;
  if(L.space){top=new THREE.Color(L.top);hor=new THREE.Color(L.hor);st=1;fog=.0006;hi*=.8;sc=new THREE.Color('#FFFFFF')}if(L.wet){const k=1-tod*.33;top=new THREE.Color(L.top).multiplyScalar(k);hor=new THREE.Color(L.hor).multiplyScalar(k);st=0;fog=.0095;sc=new THREE.Color('#BFF3FF');si*=.8}
  this.night=n;this.dir=d;const u=this.m.uniforms;u.top.value=top;u.hor.value=hor;u.sd.value=d;u.sc.value=sc;u.st.value=st;u.nt.value=n;u.ray.value=L.wet?1-n*.6:0;this.s.fog.color.copy(hor);this.s.fog.density=fog;this.sun.color=sc;this.sun.intensity=si;this.hemi.intensity=hi;this.hemi.color.copy(top).lerp(new THREE.Color(L.wet?'#9FE8FF':'#fff'),.6);this.hemi.groundColor.set(L.ground).lerp(new THREE.Color(n>.5?'#556':'#ddd'),.45);if(L.space)this.hemi.color.set('#C9D2F0');
  uIn.value=lerp(a.lit,b.lit,f);uOut.value=lerp(a.out,b.out,f);wSky.value.copy(hor);wLight.value=lerp(1,.5,n);for(const k of['sea','lake','pool']){const m=waterMat(k);m.uniforms.fc.value.copy(hor);m.uniforms.fd.value=fog}}
 /* the look of the city games: sun and sky colours in HDR, the sky itself lights the scene */
 rich(tod,L){const i=min(1,floor(tod)),f=smooth(tod-i),a=RICH[i],b=RICH[i+1],C=(x,y)=>new THREE.Color(x).lerp(new THREE.Color(y),f),mx=k=>lerp(a[k],b[k],f),n=clamp(tod-1,0,1),dusk=1-abs(tod-1);
  const top=C(a.top||L.top,b.top||L.top),hor=C(a.hor||L.hor,b.hor||L.hor),d=V(...a.d).lerp(V(...b.d),f).normalize(),sc=C(a.c,b.c),u=skyU;let si=mx('si'),hi=mx('hi'),env=mx('env'),fog=.0019,air=.45+.35*dusk,glow=1-n;
  u.clouds.value=1;u.stars.value=n;u.ray.value=0;u.cover.value=L.cover||0;
  if(L.space){top.set(L.top);hor.set(L.hor);u.clouds.value=0;u.stars.value=1;fog=.0006;sc.lerp(new THREE.Color('#FFFFFF'),.7);hi=hi*.9+.5;air=.12;glow=1-n*.6}
  if(L.wet){const k=1-tod*.33;top.set(L.top).multiplyScalar(k);hor.set(L.hor).multiplyScalar(k);u.clouds.value=u.stars.value=0;u.ray.value=1-n*.6;fog=.0066;sc.set('#BFF3FF');si*=.85;hi=hi*.8+.45;air=.8}
  this.night=n;this.dir=d;this.air=air;this.env=env;this.dusk=dusk*(L.space||L.wet?.15:1);
  u.hor.value.copy(hor).lerp(top,.3*(1-n)*(1-this.dusk)).multiplyScalar(.9);u.zen.value.copy(top).multiplyScalar(.78);u.sunD.value.copy(d);u.sunC.value.copy(sc);if(L.wet)u.sunC.value.multiplyScalar(.6);u.glow.value=glow;u.night.value=L.space?0:n;
  this.s.fog.color.copy(u.hor.value);this.s.fog.density=fog;this.sun.color=sc;this.sun.intensity=si;this.hemi.intensity=hi;this.hemi.color.copy(top).lerp(new THREE.Color(L.wet?'#9FE8FF':'#fff'),.5);this.hemi.groundColor.set(L.ground).lerp(new THREE.Color(n>.5?'#556':'#ddd'),.35);if(L.space)this.hemi.color.set('#C9D2F0');
  uIn.value=mx('lit');uOut.value=mx('out');U.gRoom.value.copy(C('#FFE2B8','#FFD9A0')).multiplyScalar(mx('room'));U.gLampK.value=mx('lamp');wSky.value.copy(u.hor.value).lerp(u.zen.value,.35);wLight.value=lerp(1,.34,n);glowAt(max(dusk*.45,n));faceLight(n);
  for(const k of['sea','lake','pool']){const m=waterMat(k);m.uniforms.fc.value.copy(u.hor.value);m.uniforms.fd.value=fog}}
 /* the shadow picture covers r metres around the middle and moves in whole points, so that edges do not swim */
 reach(r){const c=this.sun.shadow.camera;if(c.right==r)return;c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}
 follow(x,y,z,cam){if(!PLAIN){const q=this.sun.shadow.camera.right*2/this.sun.shadow.mapSize.x,X=V(0,1,0).cross(this.dir).normalize(),Y=this.dir.clone().cross(X),p=V(x,y,z),a=p.dot(X),b=p.dot(Y);p.addScaledVector(X,Math.round(a/q)*q-a).addScaledVector(Y,Math.round(b/q)*q-b);x=p.x;y=p.y;z=p.z}
  this.sun.target.position.set(x,y,z);this.sun.position.copy(this.sun.target.position).addScaledVector(this.dir,150);this.sky.position.copy(cam)}
}
