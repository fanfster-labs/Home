/* Small 3D building kit: one pattern atlas, three materials, and a Kit that collects
   boxes, colliders ("solids") and things to do ("spots") in the same local space. */
import {THREE,PLAIN,relief} from './gfx.js';
export {THREE};
export const {PI,sin,cos,abs,min,max,sqrt,floor,ceil,hypot,atan2,random}=Math;
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const pick=a=>a[floor(random()*a.length)],V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz));
export const G={cyl:(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n),cone:(r,h,n=10)=>new THREE.ConeGeometry(r,h,n),sph:(r,a=12,b=8)=>new THREE.SphereGeometry(r,a,b),ico:(r,d=1)=>new THREE.IcosahedronGeometry(r,d),tor:(r,t,a=6,b=20,arc=2*PI)=>new THREE.TorusGeometry(r,t,a,b,arc)};
export const shade=(c,f)=>'#'+new THREE.Color(c).multiplyScalar(f).getHexString();

/* ---------- pattern atlas: 8 x 4 cells, all near white so that colour comes from the vertices ---------- */
export const PAT={plain:0,wood:1,tile:2,carpet:3,stripe:4,dots:5,stars:6,brick:7,stone:8,shingle:9,rough:10,marble:11,log:12,check:13,parquet:14,thatch:15,waves:16,hex:17,panel:18,books:19,leaf:20,deck:21,flower:22,glass:23,digits:24};
const CELL=256,COLS=8,ROWS=4;
function drawAtlas(){
 const c=document.createElement('canvas');c.width=CELL*COLS;c.height=CELL*ROWS;const g=c.getContext('2d'),r=rng(7);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
 const on=(n,f)=>{const i=PAT[n];g.save();g.translate((i%COLS)*CELL,floor(i/COLS)*CELL);g.beginPath();g.rect(0,0,CELL,CELL);g.clip();f();g.restore()};
 const gr=v=>`rgb(${v|0},${v|0},${v|0})`,R=(x,y,w,h,v)=>{g.fillStyle=typeof v=='number'?gr(v):v;g.fillRect(x,y,w,h)};
 const noise=(n,a,b,s=3)=>{for(let i=0;i<n;i++)R(r()*256,r()*256,1+r()*s,1+r()*s,`rgba(${r()<.5?'0,0,0':'255,255,255'},${a+r()*(b-a)})`)};
 const planks=(n,v0,gap)=>{const h=256/n;for(let i=0;i<n;i++){let x=-r()*120;while(x<256){const w=90+r()*90;R(x,i*h,w,h,v0+r()*26);for(let q=0;q<4;q++)R(x,i*h+r()*h,w,1,`rgba(0,0,0,${.05+r()*.06})`);R(x,i*h,2,h,`rgba(0,0,0,${gap})`);x+=w}R(0,i*h,256,2,`rgba(0,0,0,${gap})`)}};
 on('wood',()=>planks(6,222,.28));on('deck',()=>{planks(8,215,.35)});
 on('tile',()=>{R(0,0,256,256,205);for(let i=0;i<2;i++)for(let j=0;j<2;j++)R(i*128+3,j*128+3,122,122,244+r()*10)});
 on('carpet',()=>{R(0,0,256,256,226);g.strokeStyle=gr(250);g.lineWidth=9;for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=i*128+64,y=j*128+64;g.beginPath();g.moveTo(x,y-50);g.lineTo(x+50,y);g.lineTo(x,y+50);g.lineTo(x-50,y);g.closePath();g.stroke();R(x-9,y-9,18,18,195)}noise(1500,.02,.06,2)});
 on('stripe',()=>{for(let i=0;i<8;i++)R(i*32,0,32,256,i%2?255:232)});
 on('dots',()=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=gr(214);g.beginPath();g.arc(i*64+(j%2?48:16),j*64+32,11,0,7);g.fill()}});
 on('stars',()=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++){g.fillStyle=gr(205);g.beginPath();const x=i*85+(j%2?65:25),y=j*85+42;for(let k=0;k<10;k++){const a=k*PI/5-PI/2,q=k%2?7:17;g.lineTo(x+cos(a)*q,y+sin(a)*q)}g.fill()}});
 on('brick',()=>{R(0,0,256,256,206);for(let j=0;j<8;j++)for(let i=-1;i<4;i++)R(i*64+(j%2?32:0)+2,j*32+2,60,28,228+r()*27)});
 on('stone',()=>{R(0,0,256,256,188);for(let j=0;j<4;j++){let x=-r()*50;while(x<256){const w=60+r()*50;R(x+2,j*64+2,w-4,60,222+r()*33);x+=w}}noise(900,.02,.07,4)});
 on('shingle',()=>{for(let j=0;j<6;j++)for(let i=-1;i<6;i++){const h=256/6,x=i*48+(j%2?24:0);R(x,j*h,47,h,216+r()*36);R(x,j*h+h-7,48,7,'rgba(0,0,0,.3)')}});
 on('rough',()=>{R(0,0,256,256,246);noise(2600,.02,.08,5)});
 on('marble',()=>{R(0,0,256,256,250);for(let i=0;i<9;i++){g.strokeStyle=`rgba(90,90,110,${.06+r()*.13})`;g.lineWidth=1+r()*4;g.beginPath();let x=r()*256,y=0;g.moveTo(x,y);while(y<256){x+=r()*60-30;y+=24+r()*20;g.lineTo(x,y)}g.stroke()}R(0,0,256,2,210);R(0,0,2,256,210)});
 on('log',()=>{for(let j=0;j<4;j++)for(let y=0;y<64;y++)R(0,j*64+y,256,1,150+105*sin((y+.5)/64*PI)**.6);for(let i=0;i<80;i++)R(r()*256,r()*256,20+r()*60,1,'rgba(0,0,0,.14)')});
 on('check',()=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++)R(i*64,j*64,64,64,(i+j)%2?255:120)});
 on('parquet',()=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){const v=212+r()*40;(i+j)%2?R(i*64,j*64+k*16,63,15,v):R(i*64+k*16,j*64,15,63,v)}});
 on('thatch',()=>{R(0,0,256,256,220);for(let i=0;i<2200;i++)R(r()*256,r()*256,2,16+r()*26,`rgba(${r()<.6?'40,20,0':'255,255,255'},${.06+r()*.14})`);for(let j=1;j<4;j++)R(0,j*64,256,5,'rgba(0,0,0,.16)')});
 on('waves',()=>{for(let j=0;j<8;j++){g.strokeStyle=gr(j%2?215:236);g.lineWidth=12;g.beginPath();for(let x=-10;x<270;x+=6)g.lineTo(x,j*32+16+sin(x/256*PI*4)*8);g.stroke()}});
 on('hex',()=>{R(0,0,256,256,255);g.strokeStyle=gr(208);g.lineWidth=5;const s=37;for(let j=-1;j<6;j++)for(let i=-1;i<5;i++){const x=i*64+(j%2?32:0),y=j*s*1.5;g.beginPath();for(let k=0;k<6;k++)g.lineTo(x+cos(k*PI/3+PI/6)*s,y+sin(k*PI/3+PI/6)*s);g.closePath();g.stroke()}});
 on('panel',()=>{R(0,0,256,256,240);g.strokeStyle=gr(200);g.lineWidth=5;g.strokeRect(0,0,256,256);g.strokeRect(28,28,200,200);R(34,34,188,188,250)});
 on('books',()=>{R(0,0,256,256,'#5A3A22');const cl=['#D94F3D','#2F7FC1','#F2B632','#3E9B62','#8A4FB0','#EFE6D2','#C2338F','#22405F'];for(let j=0;j<4;j++){let x=4;while(x<246){const w=10+r()*16,h=40+r()*14;R(x,j*64+58-h,w-1,h,cl[floor(r()*8)]);R(x+2,j*64+58-h+8,w-5,3,'rgba(255,255,255,.6)');x+=w}}});
 on('leaf',()=>{R(0,0,256,256,200);for(let i=0;i<1500;i++){g.fillStyle=gr(170+r()*85);g.beginPath();g.ellipse(r()*256,r()*256,9,5,r()*3,0,7);g.fill()}});
 on('flower',()=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=i*85+(j%2?62:22),y=j*85+42;g.fillStyle=gr(214);for(let k=0;k<5;k++){g.beginPath();g.arc(x+cos(k*1.257)*12,y+sin(k*1.257)*12,9,0,7);g.fill()}g.fillStyle=gr(180);g.beginPath();g.arc(x,y,6,0,7);g.fill()}});
 on('digits',()=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);g.fillStyle='#1c2233';g.font="800 76px 'Baloo 2',sans-serif";g.textAlign='center';g.textBaseline='middle';for(let i=0;i<10;i++)g.fillText(i,(i%4)*64+32,floor(i/4)*85+46)});
 return c}
const atlas=new THREE.CanvasTexture(drawAtlas());atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=8;
document.fonts&&document.fonts.load("800 76px 'Baloo 2'").then(()=>{atlas.image=drawAtlas();atlas.needsUpdate=true}).catch(()=>{});
const INS=3/CELL;
function cellUV(p){const c=p%COLS,r=floor(p/COLS);return[(c+INS)/COLS,1-(r+1-INS)/ROWS,(1-2*INS)/COLS,(1-2*INS)/ROWS]}

/* ---------- materials ---------- */
export const uIn={value:.3},uOut={value:0};
const selfLit=(m,u)=>{if(!PLAIN){m.extraKey='lit';m.extra=s=>{s.uniforms.uLit=u;s.fragmentShader='uniform float uLit;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit;')};return m}m.onBeforeCompile=s=>{s.uniforms.uLit=u;s.fragmentShader='uniform float uLit;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit;')};return m};
/* polished floors shine, rough ones do not: white is smooth */
const GLOSS={marble:.72,tile:.6,check:.66,parquet:.42,wood:.26,glass:.85,panel:.16,hex:.35,waves:.5,digits:.4};
const bump=PLAIN?null:relief(atlas.image,{size:2048,depth:.75,rough:.9,gloss:(()=>{const c=document.createElement('canvas');c.width=COLS*32;c.height=ROWS*32;const g=c.getContext('2d');g.fillStyle='#1c1c1c';g.fillRect(0,0,c.width,c.height);for(const k in GLOSS){const v=floor(GLOSS[k]*255),p=PAT[k];g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(p%COLS*32,floor(p/COLS)*32,32,32)}return c})()});
export const MAT={
 in:selfLit(new THREE.MeshLambertMaterial({vertexColors:true,map:atlas,gfx:{detail:.3,relief:bump}}),uIn),
 out:selfLit(new THREE.MeshLambertMaterial({vertexColors:true,map:atlas,gfx:{detail:.6,relief:bump}}),uOut),
 glow:new THREE.MeshBasicMaterial({vertexColors:true}),
 glass:new THREE.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.3,shininess:120,specular:0xffffff,depthWrite:false,side:THREE.DoubleSide})
};
if(PLAIN)MAT.out.customProgramCacheKey=MAT.in.customProgramCacheKey=()=>'o';

/* ---------- Kit ---------- */
const tc=new THREE.Color(),tv=V();
export class Kit{
 constructor(){this.k={m:this.nb(),g:this.nb(),t:this.nb()};this.solids=[];this.spots=[];this.water=[];this.labels=[];this.mx=new THREE.Matrix4}
 nb(){return{p:[],n:[],c:[],u:[]}}
 /* run fn with everything moved to x,y,z and turned by ry */
 at(x,y,z,ry,fn){const o=this.mx;this.mx=o.clone().multiply(M4(x,y,z,0,ry||0,0));fn(this);this.mx=o;return this}
 quad(o,u,v,lu,lv,c,pat=0,ts=2,b='m',mx=this.mx,sub){
  const k=this.k[b];tc.set(c);const[U,W,DU,DW]=cellUV(pat),n=V().crossVectors(u,v).transformDirection(mx),nu=pat?ceil(lu/ts-.001):1,nv=pat?ceil(lv/ts-.001):1;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a0=pat?i*ts:0,a1=pat?min(lu,a0+ts):lu,b0=pat?j*ts:0,b1=pat?min(lv,b0+ts):lv;
   let u0=U+DU*.5,u1=u0,v0=W+DW*.5,v1=v0;if(pat){u0=U;u1=U+DU*(a1-a0)/ts;v0=W;v1=W+DW*(b1-b0)/ts}if(sub){u0=U+DU*sub[0];u1=U+DU*sub[2];v0=W+DW*(1-sub[3]);v1=W+DW*(1-sub[1])}
   const P=(s,t)=>{tv.copy(o).addScaledVector(u,s).addScaledVector(v,t).applyMatrix4(mx);k.p.push(tv.x,tv.y,tv.z);k.n.push(n.x,n.y,n.z);k.c.push(tc.r,tc.g,tc.b)};
   P(a0,b0);P(a1,b0);P(a1,b1);P(a0,b0);P(a1,b1);P(a0,b1);k.u.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1)}}
 /* box: x,z are the middle, y is the bottom. o: {p:pattern,s:pattern size,b:bucket,ry,rx,rz,solid} */
 b(x,y,z,w,h,d,c,o={}){
  const mx=this.mx.clone().multiply(M4(x,y+h/2,z,o.rx||0,o.ry||0,o.rz||0)),X=w/2,Y=h/2,Z=d/2,p=o.p||0,s=o.s||2,b=o.b||'m',q=(a,u,v,lu,lv)=>this.quad(a,u,v,lu,lv,c,p,s,b,mx);
  q(V(-X,Y,Z),V(1),V(0,0,-1),w,d);q(V(-X,-Y,Z),V(1),V(0,1),w,h);q(V(X,-Y,-Z),V(-1),V(0,1),w,h);q(V(X,-Y,Z),V(0,0,-1),V(0,1),d,h);q(V(-X,-Y,-Z),V(0,0,1),V(0,1),d,h);if(y>.01)q(V(-X,-Y,-Z),V(1),V(0,0,1),w,d);
  if(o.solid)this.solid(x,y,z,w,h,d,o.ry||0,o.solid);return this}
 /* any geometry with one colour, times the colours of its points if it has them */
 g(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx,b='m'){
  const k=this.k[b],m=this.mx.clone().multiply(M4(x,y,z,rx,ry,rz,sx,sy,sz)),nm=new THREE.Matrix3().getNormalMatrix(m);geo=geo.index?geo.toNonIndexed():geo;tc.set(c);const[U,W,DU,DW]=cellUV(0),a=geo.attributes.position,q=geo.attributes.normal,vc=geo.attributes.color;
  for(let i=0;i<a.count;i++){tv.fromBufferAttribute(a,i).applyMatrix4(m);k.p.push(tv.x,tv.y,tv.z);tv.fromBufferAttribute(q,i).applyMatrix3(nm).normalize();k.n.push(tv.x,tv.y,tv.z);vc?k.c.push(tc.r*vc.getX(i),tc.g*vc.getY(i),tc.b*vc.getZ(i)):k.c.push(tc.r,tc.g,tc.b);k.u.push(U+DU/2,W+DW/2)}return this}
 cyl(x,y,z,r0,r1,h,c,n=10,b='m'){return this.g(G.cyl(r0,r1,h,n),c,x,y+h/2,z,0,0,0,1,1,1,b)}
 sph(x,y,z,r,c,b='m',sx=1,sy=1,sz=1){return this.g(G.sph(r),c,x,y,z,0,0,0,sx,sy,sz,b)}
 digits(n,x,y,z,h,ry=0){const s=String(n),w=h*.75;this.at(x,y,z,ry,()=>{for(let i=0;i<s.length;i++){const d=+s[i],a=(d%4)*.25,b=floor(d/4)*(85/256);this.quad(V((i-s.length/2)*w,0,0),V(1),V(0,1),w,h,'#FFF4D6',PAT.digits,h,'m',this.mx,[a+.04,b+.02,a+.21,b+.32])}})}
 solid(x,y,z,w,h,d,ry=0,f={}){const m=this.mx.clone().multiply(M4(x,y,z,0,ry,0)),b=new THREE.Box3;for(const sx of[-1,1])for(const sz of[-1,1])for(const sy of[0,1])b.expandByPoint(V(sx*w/2,sy*h,sz*d/2).applyMatrix4(m));this.solids.push({x0:b.min.x,x1:b.max.x,y0:b.min.y,y1:b.max.y,z0:b.min.z,z1:b.max.z,...(typeof f=='object'?f:{})});return this}
 spot(x,y,z,ry,act,o={}){const p=V(x,y,z).applyMatrix4(this.mx),d=V(sin(ry),0,cos(ry)).transformDirection(this.mx);this.spots.push({...o,x:p.x,y:p.y,z:p.z,ry:atan2(d.x,d.z),act,path:o.path&&o.path.map(q=>V(...q).applyMatrix4(this.mx))});return this}
 pool(x,y,z,w,d,o={}){const p=V(x,y,z).applyMatrix4(this.mx),s=abs(this.mx.elements[0])<.5;this.water.push({x:p.x,y:p.y,z:p.z,w:s?d:w,d:s?w:d,...o});return this}
 label(t,x,y,z,ry,h,c,bg){const p=V(x,y,z).applyMatrix4(this.mx),d=V(sin(ry),0,cos(ry)).transformDirection(this.mx);this.labels.push({t,x:p.x,y:p.y,z:p.z,ry:atan2(d.x,d.z),h,c,bg});return this}
 done(){const o={solids:this.solids,spots:this.spots,water:this.water,labels:this.labels};for(const b of['m','g','t']){const k=this.k[b];if(!k.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(k.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(k.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(k.c,3));if(b=='m')g.setAttribute('uv',new THREE.Float32BufferAttribute(k.u,2));g.computeBoundingSphere();o[b]=g}this.k=null;return o}
}
/* turn a finished module into meshes */
export function meshes(mod,inside,shadow=true){const g=new THREE.Group();if(mod.m){const m=new THREE.Mesh(mod.m,inside?MAT.in:MAT.out);m.castShadow=shadow;m.receiveShadow=true;g.add(m)}if(mod.g)g.add(new THREE.Mesh(mod.g,MAT.glow));if(mod.t){const m=new THREE.Mesh(mod.t,MAT.glass);m.renderOrder=3;g.add(m)}return g}

/* ---------- text signs ---------- */
const signC=new Map;let signK=1;
/* lamps, neon and signs get brighter than white when it is dark, so that they bloom */
export function glowAt(n){if(PLAIN)return;MAT.glow.color.setScalar(1.1+.45*n);signK=1.05+.3*n;for(const q of signC.values())q.m.color.setScalar(signK)}
export function signTex(text,fg='#FFF4D6',bg='#1E3A46',glow=false){const key=[text,fg,bg,glow].join('|');if(signC.has(key))return signC.get(key);
 const c=document.createElement('canvas'),H=128,g=c.getContext('2d'),font="800 84px 'Baloo 2','Nunito',sans-serif",t=new THREE.CanvasTexture(c);let W;
 const draw=()=>{g.font=font;W=min(1400,ceil(g.measureText(text).width)+70);c.width=W;c.height=H;g.font=font;if(bg){g.fillStyle=bg;g.beginPath();g.roundRect(0,0,W,H,26);g.fill();g.strokeStyle=fg;g.lineWidth=5;g.beginPath();g.roundRect(8,8,W-16,H-16,20);g.stroke()}g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;if(glow){g.shadowColor=fg;g.shadowBlur=18}g.fillText(text,W/2,H/2+6,W-50);t.needsUpdate=true};
 draw();t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const o={t,r:W/H,m:new THREE.MeshBasicMaterial({map:t,transparent:true})};o.m.color.setScalar(signK);if(signC.size>60){const k=signC.keys().next().value,q=signC.get(k);q.t.dispose();q.m.dispose();signC.delete(k)}signC.set(key,o);return o}
export function sign(text,h,fg,bg,glow,maxW=99){const s=signTex(text,fg,bg,glow),k=min(1,maxW/(h*s.r)),m=new THREE.Mesh(new THREE.PlaneGeometry(h*s.r*k,h*k),s.m);return m}
