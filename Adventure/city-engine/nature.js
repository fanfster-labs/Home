/* Trees, mountains, rocks and plants of Countryball Hotel for any three.js game: leafy crowns, bent tubes, ridged heights, worn stones.
   Needs only three. Makers take a kit k; grow(maker, level) gives one BufferGeometry with painted points (use a material with vertexColors).
   Level 2 = close by, 1 = close by on a phone, 0 = light copy for the distance. createNearLayer() swaps light copies for full ones around the player. */
import * as THREE from 'three';
const {PI,sin,cos,abs,min,max,sqrt,floor,hypot}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let LOW=false,Q=1,MINI=false;
class Kit{constructor(){this.p=[];this.n=[];this.c=[];this.m=new THREE.Matrix4}
 at(x,y,z,ry,f){const o=this.m;this.m=o.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z));f();this.m=o}
 g(g0,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){const g=g0.index?g0.toNonIndexed():g0,M=this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz))),N=new THREE.Matrix3().getNormalMatrix(M),a=g.attributes.position,b=g.attributes.normal,q=g.attributes.color,v=new THREE.Vector3,k=new THREE.Color(c);
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(b,i).applyMatrix3(N).normalize();this.n.push(v.x,v.y,v.z);q?this.c.push(q.getX(i)*k.r,q.getY(i)*k.g,q.getZ(i)*k.b):this.c.push(k.r,k.g,k.b)}}}
export function grow(f,level=2){const a=[LOW,Q,MINI];LOW=level<2;Q=[.12,.5,1][level];MINI=level===0;try{const k=new Kit;f(k);return geo(k.p,k.n,k.c)}finally{[LOW,Q,MINI]=a}}
const col=c=>{const q=new THREE.Color(c);return[q.r,q.g,q.b]},mixC=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const norm=v=>{const l=hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const geo=(p,n,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
/* a grid of points with smooth normals; wrap closes it around */
function grid(rows,cols,at,tint,wrap){const P=[],C=[];for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){const q=at(i/rows,j/(wrap?cols:cols-1),i,j);P.push(...q);C.push(...tint(q,i/rows,j/cols,i,j))}
 const ix=[],m=wrap?cols:cols-1;for(let i=0;i<rows;i++)for(let j=0;j<m;j++){const a=i*cols+j,b=i*cols+(j+1)%cols;ix.push(a,a+cols,b,b,a+cols,b+cols)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(ix);g.computeVertexNormals();return g}

/* ---------- noise ---------- */
const h2=(x,y,s)=>{const q=sin(x*127.1+y*311.7+s*74.7)*43758.5453;return q-floor(q)};
const vn=(x,y,s=0)=>{const i=floor(x),j=floor(y),u=ss(0,1,x-i),v=ss(0,1,y-j);return lerp(lerp(h2(i,j,s),h2(i+1,j,s),u),lerp(h2(i,j+1,s),h2(i+1,j+1,s),u),v)};
export const fbm=(x,y,s=0,o=4)=>{let v=0,a=.5,t=0;for(let i=0;i<o;i++){v+=vn(x,y,s+i)*a;t+=a;a*=.5;x=x*2.03+1.7;y=y*2.03+9.2}return v/t};
export const ridge=(x,y,s=0,o=5)=>{let v=0,a=.5,t=0,w=1;for(let i=0;i<o;i++){let q=1-abs(vn(x,y,s+i)*2-1);q*=q*w;w=clamp(q*1.8,0,1);v+=q*a;t+=a;a*=.5;x=x*2.07+3.1;y=y*2.07+5.3}return v/t};
const lump=(x,y,z,s)=>sin(x*2.1+s)*sin(y*2.3+s*1.7)*sin(z*2.2+s*.6)*.6+sin(x*4.3+s*2)*sin(y*4.1+z*3.7+s)*.3;

/* ---------- shapes ---------- */
/* a round lumpy body; tint(dir, height 0..1) */
export function blob(k,x,y,z,r,c,{d=LOW?2:3,a=.14,s=0,sx=1,sy=1,sz=1,ry=0,tint,flat}={}){const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position,N=[],C=[],P=[],R=(X,Y,Z)=>1+a*lump(X*1.3,Y*1.3,Z*1.3,s),base=col(c);
 for(let i=0;i<p.count;i++){const v=norm([p.getX(i),p.getY(i),p.getZ(i)]),q=R(...v);let yy=v[1]*q;if(flat!=null)yy=max(yy,flat);P.push(v[0]*q*sx,yy*sy,v[2]*q*sz);const e=.04,t=norm(cross(v,[.31,.9,.3])),b=cross(v,t),va=norm(add(v,t,e)),vb=norm(add(v,b,e)),o=[v[0]*q,v[1]*q,v[2]*q],A=va.map(w=>w*R(...va)),B=vb.map(w=>w*R(...vb));let n=cross(add(A,o,-1),add(B,o,-1));if(n[0]*v[0]+n[1]*v[1]+n[2]*v[2]<0)n=n.map(w=>-w);N.push(...norm([n[0]/sx,n[1]/sy,n[2]/sz]));C.push(...(tint?tint(v,(v[1]+1)/2,base):base))}
 k.g(geo(P,N,C),'#fff',x,y,z,0,ry,0,r);return k}
/* a bent tube through points [x,y,z,radius,(radius across)] with round ends. tint(along, around) gives a colour */
export function tube(k,pts,c,{n=LOW?7:10,m=LOW?3:5,tint,rib=0,ribs=8}={}){if(MINI){n=min(n,5);m=min(m,2);rib=0}const b=col(c),L=pts.length-1,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),S=t=>{const f=min(L-1e-6,t*L),i=floor(f),u=f-i,g=j=>pts[clamp(j,0,L)];return[0,1,2,3,4].map(w=>{const v=q=>w==4?q[4]??q[3]:q[w];return cr(v(g(i-1)),v(g(i)),v(g(i+1)),v(g(i+2)),u)})};
 const first=S(0),last=S(1),d0=norm(add(S(.02),first,-1)),d1=norm(add(last,S(.98),-1)),pn=cross(d0,d1),ref=pts[0][4]==null&&pts[1][4]==null&&hypot(...pn)>.3?norm(pn):abs(d0[1])>.8?[0,0,1]:[0,1,0],rows=L*m+4;
 k.g(grid(rows,n,(u,v,i)=>{let t=clamp((i-2)/(rows-4),0,1),e=1,o=0;if(i<2){e=i?.72:0;o=i?-.7:-1}if(i>rows-2){e=i==rows?0:.72;o=i==rows?1:.7}const q=S(t),w=norm(add(S(min(1,t+.02)),S(max(0,t-.02)),-1)),sd=norm(cross(w,ref)),up=cross(sd,w),a=v*2*PI,f=1+rib*cos(a*ribs),ra=max(.001,q[4]),rb=max(.001,q[3]);let p=add([q[0],q[1],q[2]],sd,cos(a)*ra*e*f);p=add(p,up,sin(a)*rb*e*f);return add(p,w,o*rb*.7)},(p,u,v)=>tint?tint(u,v,b,p):b,1),'#fff');return k}
/* single leaves, both sides visible when two is set */
class Leaves{constructor(){this.p=[];this.n=[];this.c=[]}
 tri(a,b,c,n,ca,cb=ca,cc=ca,two){this.p.push(...a,...b,...c);this.n.push(...n,...n,...n);this.c.push(...ca,...cb,...cc);if(two){const m=n.map(v=>v*.6);m[1]-=.1;const d=q=>q.map(v=>v*.72);this.p.push(...a,...c,...b);this.n.push(...m,...m,...m);this.c.push(...d(ca),...d(cc),...d(cb))}}
 put(k,x=0,y=0,z=0){if(this.p.length)k.g(geo(this.p,this.n,this.c),'#fff',x,y,z);return k}}
/* a crown: a dark lumpy heart under a coat of leaves that catch the light on top */
export function crown(k,x,y,z,r,lo,hi,{n=150,s=.3,sy=.85,seed=1,a=.2,d=LOW?1:2}={}){const A=col(lo),B=col(hi),R=rng(floor(seed*97)+3),L=new Leaves,N=max(12,floor(n*1.5*Q)),sz=s*r*(MINI?1.75:LOW?1.02:.76);
 blob(k,x,y,z,r*.84,lo,{d,a,s:seed,sy,tint:(v,h)=>mixC(A.map(q=>q*.62),MINI?mixC(A,B,.5):A,ss(.1,.9,h))});
 for(let i=0;i<N;i++){const Y=1-2*(i+.5)/N,q=sqrt(1-Y*Y),t=i*2.39996+R()*.5,v=[cos(t)*q,Y,sin(t)*q],w=r*(.93+a*lump(v[0]*1.3,v[1]*1.3,v[2]*1.3,seed)+R()*.1),c=[v[0]*w,v[1]*w*sy,v[2]*w],n0=norm([v[0],v[1]/sy+.25,v[2]]);
  let d=norm([R()-.5,R()-.5,R()-.5]);const f=norm(add(v,d,.75)),e=norm(cross(f,norm([R()-.5,R()-.3,R()-.5]))),g=cross(f,e),l=sz*(.75+R()*.6),wd=l*.62,h=clamp(.5+Y*.42+(R()-.5)*.45,0,1),C=mixC(A,B,h),D=mixC(A,B,clamp(h+.16,0,1));
  const a1=add(c,g,-l),a2=add(c,g,l),b1=add(add(c,e,wd),g,-l*.1),b2=add(add(c,e,-wd),g,-l*.1);L.tri(a1,b1,a2,n0,C,C,D);L.tri(a1,a2,b2,n0,C,D,C)}
 return L.put(k,x,y,z)}
const bark=(c,hi=1.25)=>(u,v,b)=>{const f=.78+.3*vn(v*9,u*14,2)+(u>.85?.06:0);return b.map(q=>q*f*hi*.9)};
/* an arched leaf with leaflets left and right */
function frond(L,o,ang,len,w,drop,rise,c1,c2,{n=LOW?6:10,gap=.18,hang=.35}={}){if(MINI)n=min(n,3);const A=col(c1),B=col(c2),dx=cos(ang),dz=sin(ang),at=t=>[o[0]+dx*len*t*(1-.12*t),o[1]+rise*t-drop*t*t,o[2]+dz*len*t*(1-.12*t)];
 for(let i=0;i<n;i++){const t0=i/n,t1=(i+1-gap)/n,p=at(t0),q=at(t1),e=at(min(1,t0+1.9/n)),W=w*sin(PI*min(1,.18+t0*.86))**.8,C=mixC(A,B,.25+t0*.6),D=mixC(A,B,min(1,.45+t0*.7));for(const s of[-1,1]){const tip=[e[0]-dz*s*W,e[1]-W*hang,e[2]+dx*s*W],nn=norm([-dz*s*.35+dx*.12,1,dx*s*.35+dz*.12]);s>0?L.tri(p,tip,q,nn,C,D,C,1):L.tri(p,q,tip,nn,C,C,D,1)}}
 const e=at(1),p=at(1-.8/n);L.tri(p,add(e,[-dz*w*.1,0,dx*w*.1]),add(e,[dx*w*.5,-w*.35,dz*w*.5]),[0,1,0],A,B,B,1)}

/* ---------- plants ---------- */
/* a broad tree, as high as s*4.2 */
export function tree(k,x=0,z=0,s=1,o={}){const lo=o.lo||'#2F7A34',hi=o.hi||'#8CCB55',d=o.seed||1,c=o.bark||'#7A5636';k.at(x,0,z,d*1.7,()=>{
 tube(k,[[0,-.1*s,0,.34*s],[.02*s,.25*s,0,.21*s],[.05*s,1*s,.03*s,.17*s],[-.02*s,1.7*s,0,.15*s],[0,2.5*s,.03*s,.08*s]],c,{tint:bark(c),rib:.07,ribs:5});
 if(!MINI)for(const[a,h,l]of[[.4,1.35,.85],[2.5,1.55,.8],[4.6,1.3,.75]])tube(k,[[0,h*s,0,.1*s],[cos(a)*l*.5*s,(h+.4)*s,sin(a)*l*.5*s,.07*s],[cos(a)*l*s,(h+.85)*s,sin(a)*l*s,.03*s]],c,{n:6,m:3,tint:bark(c)});
 for(const[a,b,e,r,n]of[[0,3.05,0,1.05,150],[.78,2.5,.3,.72,85],[-.62,2.62,.5,.7,80],[-.25,2.42,-.72,.72,80],[.35,2.72,-.6,.62,60]])crown(k,a*s,b*s,e*s,r*s,lo,hi,{n:n*(o.q||1),seed:d+a+e,s:.27})})}
export function bush(k,x,z,s=1,c='#4C9F55'){const hi='#'+new THREE.Color(c).lerp(new THREE.Color('#C8E66A'),.45).getHexString(),lo='#'+new THREE.Color(c).multiplyScalar(.55).getHexString();crown(k,x,.42*s,z,.66*s,lo,hi,{n:80,seed:x+z,s:.26});crown(k,x+.52*s,.34*s,z+.25*s,.48*s,lo,hi,{n:50,seed:x-z+2,s:.3});crown(k,x-.42*s,.3*s,z+.3*s,.42*s,lo,hi,{n:40,seed:x+4,s:.3});
 if(!MINI)for(let i=0;i<7;i++)flower(k,x+cos(i*2.4)*(.25+i*.055)*s,(.98-i*.05)*s,z+sin(i*2.4)*(.25+i*.055)*s,.11*s,['#FF6B8A','#FFD24A','#FFFFFF'][i%3])}
/* five petals around a yellow middle */
export function flower(k,x,y,z,r,c){const L=new Leaves,C=col(c),D=C.map(q=>q*.72);for(let i=0;i<5;i++){const a=i*1.2566+x*7+z*3,b=a+.52,q=a-.52;L.tri([0,0,0],[cos(q)*r,r*.28,sin(q)*r],[cos(a)*r*1.25,r*.42,sin(a)*r*1.25],[cos(a)*.3,1,sin(a)*.3],D,C,C,1);L.tri([0,0,0],[cos(a)*r*1.25,r*.42,sin(a)*r*1.25],[cos(b)*r,r*.28,sin(b)*r],[cos(a)*.3,1,sin(a)*.3],D,C,C,1)}L.put(k,x,y,z);k.g(new THREE.IcosahedronGeometry(r*.3,0),c=='#FFD24A'||c=='#F2B632'?'#9A5A22':'#FFD24A',x,y+r*.16,z)}
export function palm(k,x=0,z=0,s=1){k.at(x,0,z,(x+z)*.7,()=>{const T=[[0,-.1,0,.42],[.06,.7,0,.27],[.42,2.6,0,.215],[1,5,0,.185],[1.72,7.3,0,.165],[1.95,8,0,.2]].map(q=>q.map(v=>v*s));
 tube(k,T,'#9A7448',{m:LOW?5:10,n:8,tint:(u,v,b)=>{const r=(u*26)%1,f=.72+.42*r+.12*vn(v*8,u*40,1);return b.map(q=>q*f)}});
 const L=new Leaves,o=[1.95*s,8.05*s,0];const nf=MINI?9:13;for(let i=0;i<nf;i++){const a=i*2.4,u=i/nf;frond(L,o,a,(3.5+.6*sin(i*3))*s,.85*s,(3.4-u*1.6)*s,(1+u*1.9)*s,i%3?'#2F8B3E':'#4B9440','#9CCB4E',{hang:.55})}L.put(k);
 if(!MINI)for(let i=0;i<4;i++)blob(k,(1.95+cos(i*1.57)*.27)*s,7.78*s,sin(i*1.57)*.27*s,.2*s,i%2?'#6B4426':'#7E9A3C',{d:1,a:.05})})}
export const fern=k=>{const L=new Leaves;for(let i=0;i<9;i++)frond(L,[0,.1,0],i*2.4,1.9+(i%3)*.35,.42,1.9,1.9+(i%4)*.35,i%2?'#256F38':'#358A3F','#8FCB55',{n:LOW?5:7,hang:.25});L.put(k)};
export const bloom=k=>{crown(k,0,.5,0,.95,'#245F34','#6BB552',{n:90,s:.28,seed:5});for(let i=0;i<(MINI?4:9);i++){const a=i*2.4,r=.25+i*.085;flower(k,cos(a)*r,1.42-r*r*.75,sin(a)*r,.24,['#FF5F86','#FFD24A','#FF8A3B','#F3A6FF'][i%4])}};
/* rain forest giant: buttress roots, high flat crowns, hanging vines */
export const giant=k=>{const c='#6E5238';tube(k,[[0,-.5,0,1.9],[0,1,0,1.25],[.2,4,.1,.92],[0,9,0,.78],[.1,13.5,0,.5]],c,{n:LOW?8:12,m:LOW?3:6,rib:.09,ribs:5,tint:(u,v,b)=>{const g=ss(.35,.05,u)*vn(v*6,u*10,4);return mixC(b.map(q=>q*(.75+.4*vn(v*11,u*18,2))),col('#4E7A36'),g)}});
 for(let i=0;i<5;i++){const a=i*1.257+.3;tube(k,[[cos(a)*.6,2.9,sin(a)*.6,.3,.16],[cos(a)*1.35,1.1,sin(a)*1.35,.42,.17],[cos(a)*2.7,-.15,sin(a)*2.7,.2,.16]],c,{n:6,m:3,tint:bark(c)})}
 const B=[[4,13.2,1.2,3.2],[-3.9,13.9,-1,3.4],[.6,12.6,-4,3],[-1,13.1,4,3]];for(const[x,y,z]of B)tube(k,[[0,8.6+(x>0?1:0),0,.42],[x*.45,11,z*.45,.3],[x*.9,y-.5,z*.9,.14]],c,{n:6,m:3,tint:bark(c)});
 crown(k,0,16,0,4.6,'#1F5F2C','#79BF4B',{n:210,s:.19,sy:.55,seed:2,a:.3});for(const[i,[x,y,z,r]]of B.entries())crown(k,x,y,z,r,i%2?'#1D5A2E':'#2A6B31',i%2?'#6DB548':'#8CCB55',{n:110,s:.22,sy:.55,seed:i+3,a:.3});
 for(const[x,z,l]of[[3.2,1.8,5],[-2.9,.6,6.5],[.5,-3.1,4.5]])tube(k,[[x,13,z,.05],[x*1.04,13-l*.5,z*1.03,.045],[x,13-l,z,.03]],'#3F7A3A',{n:4,m:2})};
/* a fir in layers of hanging branches; snow lies on top of them */
export const fir=(c1,c2,snow=1)=>k=>{const g1=col(c1),g2=col(c2),w=col('#F4FAFF'),L=new Leaves,rows=MINI?5:LOW?6:9,n=MINI?6:LOW?9:13;tube(k,[[0,-.1,0,.34],[0,1.2,0,.24],[0,5,0,.1],[0,7.4,0,.03]],'#6B4A2E',{n:6,m:2,tint:bark('#6B4A2E')});
 for(let r=0;r<rows;r++){const u=r/rows,y=1.1+u*6,R=2.35*(1-u)**.85+.22,h=1.15*(1-u*.35);for(let i=0;i<n;i++){const a=(i+(r%2)*.5)/n*2*PI+r*.7,j=.84+.32*h2(i,r,3),f=.62*PI/n*1.5,t=[cos(a)*R*j,y-h*.42-.14*j,sin(a)*R*j],q=b=>[cos(b)*R*.56,y+h*.1,sin(b)*R*.56],top=[0,y+h*.72,0],A=q(a-f),B=q(a+f),N=norm([cos(a),1.05,sin(a)]),sn=.15+.85*h2(i,r,8),S1=mixC(g2,w,.9*sn*snow+(1-snow)*.1),S2=mixC(g2,w,.45*sn*snow),S3=mixC(g1,g2,h2(i,r,5));L.tri(top,B,A,N,S1,S2,S2);L.tri(A,B,t,N,S2,S2,S3);const d=g1.map(c=>c*.8),M=norm([cos(a)*.5,-.7,sin(a)*.5]);L.tri(A,t,[0,y-.05,0],M,d,g1,d);L.tri(t,B,[0,y-.05,0],M,g1,d,d)}}L.put(k)};
export const pine=fir('#1E4A3C','#3C7A5A');
export const cactus=k=>{const t=(u,v,b)=>{const f=.72+.4*(.5+.5*cos(v*2*PI*10))+.08*u;return b.map(q=>q*f)},o={n:LOW?10:30,rib:LOW?0:.09,ribs:10,tint:t};tube(k,[[0,-.2,0,.5],[0,1,0,.58],[0,3.2,0,.56],[0,4.7,0,.36]],'#4E9A55',{...o,m:3});tube(k,[[.35,1.9,0,.3],[1.05,2,0,.33],[1.38,2.6,0,.33],[1.4,3.9,0,.25]],'#57A35C',{...o,m:4});tube(k,[[-.35,1.5,0,.27],[-.95,1.55,0,.29],[-1.25,2.1,.05,.29],[-1.27,3,.05,.21]],'#57A35C',{...o,m:4});for(const[x,y,z]of[[0,5.05,0],[1.4,4.15,0],[.22,4.9,.2]])flower(k,x,y,z,.22,'#FF6BA8')};

/* ---------- stone and land ---------- */
export const rock=c=>k=>{const t=(s)=>(v,h,b)=>{const f=.66+.5*ss(.1,1,h)+.25*(fbm(v[0]*3+v[1]*2,v[2]*3,s)-.5);return b.map(q=>q*f)};for(const[x,y,z,r,sx,sy,sz,s]of[[0,.35,0,1.35,1.3,.85,1,1],[1.5,.2,.6,.72,1.1,.8,1,4],[-1.2,.1,.8,.5,1,.7,1.2,7]])stone(k,x,y,z,r,c,sx,sy,sz,s,t(s))};
export const pebble=(k,r,c,s=1)=>stone(k,0,r*.4,0,r,c,1.1,.85,1,s,(v,h,b)=>b.map(q=>q*(.65+.5*h)));
/* cut by planes, like broken rock with worn edges */
export function stone(k,x,y,z,r,c,sx,sy,sz,s,tint){const g=new THREE.IcosahedronGeometry(1,MINI?0:LOW?1:3),p=g.attributes.position,R=rng(s*31+5),pl=Array.from({length:11},()=>[norm([R()-.5,R()-.35,R()-.5]),.68+R()*.22]),f=v=>{let m=1.15;for(const[n,d]of pl){const q=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];if(q>.05)m=min(m,d/q)}return m*(1+.05*lump(v[0]*3,v[1]*3,v[2]*3,s))},P=[],N=[],C=[],b=col(c);for(let i=0;i<p.count;i++){const v=norm([p.getX(i),p.getY(i),p.getZ(i)]),w=f(v),o=v.map(q=>q*w),t=norm(cross(v,[.3,.9,.31])),u=cross(v,t),A=norm(add(v,t,.07)),B=norm(add(v,u,.07));let n=cross(add(A.map(q=>q*f(A)),o,-1),add(B.map(q=>q*f(B)),o,-1));if(n[0]*v[0]+n[1]*v[1]+n[2]*v[2]<0)n=n.map(q=>-q);P.push(o[0]*sx,o[1]*sy,o[2]*sz);N.push(...norm([n[0]/sx,n[1]/sy,n[2]/sz]));C.push(...tint(v,(o[1]+1)/2,b))}k.g(geo(P,N,C),'#fff',x,y,z,0,s,0,r)}
/* land as rings of heights around a top: f(x,z,t) is the height, t runs from 0 in the middle to 1 at the foot */
export function land(k,r,f,tint,rows,cols,sz=1){k.g(grid(rows,cols,(u,v)=>{const t=u**.9,a=-v*2*PI,x=cos(a)*r*t,z=sin(a)*r*t*sz;return[x,f(x,z,t),z]},(p,u,v)=>{const e=1.2,tt=u**.9,h=p[1],sl=hypot(f(p[0]+e,p[2],tt)-h,f(p[0],p[2]+e,tt)-h)/e;return tint(p,sl,u)},1),'#fff')}
export const peak=k=>{const H=66,R=48,tops=[[0,0,1],[17,7,.66],[-16,12,.55],[-7,-18,.6]],F=(x,z,t)=>{let e=0;for(const[a,b,h]of tops){const d=hypot(x-a,z-b)/(R*(.5+h*.5));e=max(e,h*max(0,1-d)**1.15)}const q=ridge(x*.03+3,z*.03+7,2,4);return e*H*(.68+.5*q)+(fbm(x*.11,z*.11,5)-.4)*6*(1-t)-5*t-1};
 const a=col('#5E6C82'),b=col('#93A0B4'),s=col('#FAFDFF'),f=col('#3B5F58');land(k,R,F,(p,sl)=>{const n=fbm(p[0]*.16,p[2]*.16,9),y=p[1];let c=mixC(a,b,clamp(n*1.4-.2+y*.004,0,1));c=mixC(f,c,ss(4,13,y+n*8));const snow=ss(22,34,y+n*18)*ss(1.95,1.25,sl-n*.8+.25);return mixC(c,s,snow)},LOW?26:46,LOW?52:92)};
/* rolling hills with woods on them */
export const hill=c=>k=>{const b=col(c),hi=b.map(q=>min(1,q*1.28+.03)),lo=b.map(q=>q*.72),F=(x,z,t)=>{const e=(1-t*t)**1.6;return e*(13+7*(fbm(x*.045+5,z*.045,3)-.5)*2+2.2*(fbm(x*.16,z*.16,6)-.5))-3.5*t-.6};land(k,46,F,(p,sl)=>{const n=fbm(p[0]*.09,p[2]*.09,11);return mixC(mixC(lo,hi,ss(.3,.7,n)),lo,ss(.35,.9,sl)*.6)},LOW?14:24,LOW?30:48,.8);
 const R=rng(7);for(let i=0;i<(LOW?16:34);i++){const a=R()*6.28,t=.15+R()*.68,x=cos(a)*46*t,z=sin(a)*46*t*.8;if(fbm(x*.06,z*.06,21)<.46)continue;const r=1.3+R()*1.1;blob(k,x,F(x,z,t)+r*.75,z,r,'#3F7F3A',{d:1,a:.3,s:i,sy:1.05,tint:(v,h,q)=>mixC(q.map(w=>w*.55),[.34,.6,.22],ss(.25,1,h))})}};
/* table mountain: bands of red stone, worn into flutes, with fallen stone at the foot */
export const mesa=k=>{const pr=[[25,-1],[20,2.2],[17,5.4],[15.3,7],[14.7,8],[14.4,12],[14.1,15.5],[13.2,16],[12.9,16.4],[12.7,21],[12.4,24],[11.7,24.9],[10,25.3],[0,25.6]],bands=['#B4532E','#C9683A','#E39A62','#BE5A32','#D67F4B','#9F4527','#DD8C55','#C76439'].map(col);k.g(grid((pr.length-1)*(LOW?2:4),LOW?36:72,(u,v)=>{const f=u*(pr.length-1),i=min(pr.length-2,floor(f)),q=f-i,r=lerp(pr[i][0],pr[i+1][0],q),y=lerp(pr[i][1],pr[i+1][1],q),a=v*2*PI,cx=cos(a),sx=sin(a),w=ss(4,9,y)*ss(25.4,23,y),m=1+.3*(fbm(cx*1.3+4,sx*1.3+4,3)-.5)*2*.8+w*.075*(ridge(cx*5+9,sx*5+9,4,3)-.5)*2;return[cx*r*m*1.25,y+(y>24?fbm(cx*r*.2,sx*r*.2,2)*1.1:0),sx*r*m]},(p)=>{const n=fbm(p[0]*.12+p[1]*.05,p[2]*.12,6),y=p[1]+n*2.2,i=clamp(y/2.3,0,30),c=mixC(bands[floor(i)%8],bands[(floor(i)+1)%8],ss(.6,1,i%1)),g=mixC(c,col('#D08A52'),ss(7.5,3,p[1])*.8);return g.map(q=>q*(.84+.34*n))},1),'#fff');for(let i=0;i<7;i++){const a=i*.9+.4;stone(k,cos(a)*23,.3,sin(a)*19,1.2+i%3*.6,'#B75C36',1.2,.9,1,i+2,(v,h,b)=>b.map(q=>q*(.7+.5*h)))}};


/* ---------- more trees of the cities ---------- */
/* an old olive tree: a short split trunk under silver leaves */
export const olive=k=>{const c='#6D6252';tube(k,[[0,-.1,0,.5],[.1,.6,0,.34],[-.12,1.3,.05,.28],[.05,2.1,0,.16]],c,{rib:.12,ribs:4,tint:bark(c)});if(!MINI)tube(k,[[0,.9,0,.2],[.55,1.6,.2,.15],[1,2.2,.3,.07]],c,{n:6,m:3,tint:bark(c)});
 for(const[x,y,z,r,n]of[[0,3.3,0,1.45,130],[1.3,2.8,.4,1.05,80],[-1.2,2.9,.5,1.1,80],[-.3,2.8,-1.2,1.05,70]])crown(k,x,y,z,r,'#56684A','#B9C69C',{n,seed:x+y+z+2,s:.24,sy:.8})};
/* a cypress: one tall flame */
export const cypress=k=>{tube(k,[[0,-.1,0,.22],[0,1,0,.17],[0,2,0,.12]],'#5F5044',{n:6,m:2,tint:bark('#5F5044')});for(const[y,r,h,n]of[[3.3,1.05,2.5,150],[6.4,.92,2.9,140],[9.6,.62,2.9,90]])crown(k,0,y,0,r,'#1F4630','#5C8A4C',{n,seed:y,sy:h,s:.3,a:.12})};
/* an umbrella pine: a high bare trunk and a flat roof of needles */
export const umbrella=k=>{const c='#8A5C42';tube(k,[[0,-.1,0,.34],[.15,2.5,0,.25],[-.1,5.5,.05,.22],[0,7.9,0,.14]],c,{tint:bark(c),rib:.06,ribs:5});if(!MINI)for(let i=0;i<5;i++){const a=i*1.257;tube(k,[[0,6.3,0,.14],[cos(a)*.9,7.4,sin(a)*.9,.1],[cos(a)*1.9,8.3,sin(a)*1.9,.04]],c,{n:5,m:2,tint:bark(c)})}
 for(let i=0;i<5;i++){const a=i*1.257;crown(k,cos(a)*1.9,8.6,sin(a)*1.9,1.85,'#27553A','#7DAA55',{n:90,sy:.5,seed:i+2,s:.2})}crown(k,0,9.2,0,2.3,'#2C5C3C','#8AB65C',{n:130,sy:.5,seed:9,s:.18})};
/* an araucaria: a bare trunk and a candelabra of upturned branches that end in tufts */
export const araucaria=v=>k=>{const c='#6A5140',T=v?17:14,R=rng(v+4);tube(k,[[0,-.2,0,.56],[0,T*.3,0,.42],[.06,T*.7,0,.34],[0,T,0,.14]],c,{n:8,m:3,tint:bark(c)});
 const tier=(y,R0,n,up,s,lo,hi)=>{if(MINI)n=Math.ceil(n*.7);for(let i=0;i<n;i++){const a=i/n*6.283+R()*.35,r=R0*(.86+R()*.25),x=cos(a)*r,z=sin(a)*r;tube(k,[[0,y,0,.13],[x*.55,y+up*.2,z*.55,.09],[x,y+up,z,.04]],'#5A4A38',{n:MINI?3:5,m:MINI?1:3});crown(k,x,y+up+.15,z,s,lo,hi,{n:38,sy:.58,seed:i+y,s:.36,d:MINI?0:1});if(!LOW)blob(k,x*.62,y+up*.42,z*.62,s*.6,lo,{d:1,a:.3,s:i,sy:.5,tint:(v,h,b)=>mixC(b.map(q=>q*.7),col(hi),ss(.3,1.1,h))})}};
 tier(T-.6,4.3,9,1.5,1.35,'#1F4A30','#6E9E50');tier(T-1.9,3.5,7,.9,1.1,'#1C432C','#5F9048');if(v)tier(T-3.6,2.3,5,.5,.8,'#1A3E2A','#568642');crown(k,0,T+1,0,1.8,'#24533A','#7BAA58',{n:80,sy:.5,seed:3})};
/* an orange tree with its fruit */
export const orange=k=>{const c='#7A5636';tube(k,[[0,-.1,0,.2],[.04,.6,0,.14],[0,1.4,0,.1]],c,{n:7,m:2,tint:bark(c)});crown(k,0,2.05,0,1.72,'#1F5A2A','#6FB344',{n:210,s:.2,sy:.95,seed:4,a:.12});for(let i=0;i<(MINI?10:22);i++){const a=i*2.4,y=.74-i*(MINI?.13:.062),q=sqrt(max(0,1-y*y));k.g(new THREE.IcosahedronGeometry(MINI?.19:.16,LOW?0:1),i%4?'#FF9320':'#FFB238',cos(a)*q*1.74,2.05+y*1.64,sin(a)*q*1.74)}};
/* a tall thin plantation pine: bare below, layers of needles above */
export const plantation=k=>{tube(k,[[0,-.1,0,.3],[0,6,0,.22],[0,12,0,.1]],'#6B4B3A',{n:6,m:2,tint:bark('#6B4B3A')});const s=1.45,m=k.m;k.m=m.clone().multiply(new THREE.Matrix4().makeScale(1.12,s,1.12).setPosition(0,4.2,0));fir('#1F4830','#5A8F55',0)(k);k.m=m};

/* ---------- shapes for the far distance: a few triangles, near white on top so that the instance colour shows ---------- */
const farTint=(v,h)=>{const q=lerp(.42,1.12,ss(.05,.95,h));return[q*.92,q,q*.8]};
export const farRound=(d=1)=>k=>{if(!d)return blob(k,0,4.5,0,3.5,'#fff',{d,a:.3,s:3,sy:.95,tint:farTint});tube(k,[[0,-.2,0,.3],[0,3.6,0,.22]],'#7A5636',{n:4,m:1});for(const[x,y,z,r,h]of[[0,6.3,0,2.3,.12],[1.9,4.9,.7,1.8,-.06],[-1.4,5,1.3,1.8,0],[-.6,4.7,-1.7,1.85,-.03]])blob(k,x,y,z,r,'#fff',{d:0,a:.3,s:x+y,sy:.85,ry:x,tint:(v,q)=>farTint(v,clamp(q+h,0,1))})};
export const farFlat=(y,r,h)=>k=>{blob(k,0,y,0,r,'#fff',{d:1,a:.25,s:2,sy:h,tint:farTint});tube(k,[[0,0,0,.3],[0,y,0,.25]],'#8a7460',{n:4,m:1})};
export const farSpire=(h,r,y=.6)=>k=>{for(let i=0;i<3;i++){const g=new THREE.ConeGeometry(r*(1-i*.24),h*.5,7),p=g.attributes.position,c=[];for(let q=0;q<p.count;q++)c.push(...farTint(0,(p.getY(q)/(h*.5)+.5)*.8));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));k.g(g,'#fff',0,y+h*(.25+i*.25),0,0,i)}};

/* ---------- mountains to walk on ---------- */
/* a round mountain of radius 1 and height 1; mountHeight(v,x,z) is its height anywhere, for the ground of the game */
export const mountHeight=(v,x,z)=>{const d=hypot(x,z);if(d>=1)return 0;const q=mountRidge(v,x,z);return max(.002,(1-d)*(.62+.5*q*min(1,d*2.5)+.38*max(0,1-d*2.5)))};
const mountRidge=(v,x,z)=>ridge(x*2.3+v*5+3,z*2.3+v*3+7,v,4);
export const mountain=(v,{snow=1,woods='#4E8A45',rock1='#6E665C',rock2='#A79C8B'}={})=>k=>{const f=col(woods),a=col(rock1),b=col(rock2),w=col('#FAFDFF'),F=(x,z)=>mountHeight(v,x,z);k.g(grid(MINI?10:LOW?14:26,MINI?20:LOW?30:56,(u,t)=>{const r=u**.95,n=-t*2*PI,x=cos(n)*r,z=sin(n)*r;return[x,u>.999?-.05:F(x,z),z]},p=>{const e=.03,n=fbm(p[0]*6+v,p[2]*6,9),sl=hypot(F(p[0]+e,p[2])-p[1],F(p[0],p[2]+e)-p[1])/e;let c=mixC(a,b,clamp(n*1.5-.25,0,1));const q=mountRidge(v,p[0],p[2]),g=.5+.85*q;c=mixC(f.map(q=>q*(.7+.6*n)),c,ss(.1,.34,p[1]+n*.16-.06));c=mixC(c,w,snow*ss(.5,.64,p[1]+(n-.5)*.34)*ss(.16,.34,q+p[1]*.3));return c.map(e=>e*min(1.12,g))},1),'#fff')};
/* a mountain range along the horizon, seen from the middle: bearings a0..a1 (0 = -z, clockwise), between r0 and r1 away; haze is the colour of the air */
export const range=({a0,a1,r0,r1,h,haze='#A9C0D4',mix=.45,seed=1,rows=26,cols=260})=>k=>{const A=col('#4E5D70'),B=col('#8795A6'),S=col('#FBFDFF'),F=col('#3E5B50'),Z=col(haze),cs=[];k.g(grid(rows,cols,(u,v)=>{const a=lerp(a0,a1,v),d=lerp(r0,r1,u),x=sin(a),z=-cos(a),e=ss(0,.12,v)*ss(1,.88,v),q=ridge(a*9+seed,u*3.2+a*2,seed,5),w=sin(PI*min(1,u*1.15))**.8;const y=h*w*e*(.25+.95*q)*(.75+.5*vn(a*4,2,seed))-h*.06;return[x*d,y,z*d]},(p,u,v)=>{const y=p[1]/h,n=fbm(v*90,u*14,5);let c=mixC(A,B,clamp(n*1.5-.25,0,1));c=mixC(F,c,ss(.1,.24,y+n*.08));c=mixC(c,S,ss(.3,.44,y+(n-.5)*.34));return mixC(c,Z,mix)}),'#fff')};
/* a volcano: gullies down its flanks and a broken rim; the crater is open */
export const volcano=(H,R,r0)=>k=>{const a=col('#3E3430'),b=col('#7A675C'),g=col('#4E7A45');k.g(grid(LOW?16:30,LOW?40:84,(u,t)=>{const n=-t*2*PI,cx=cos(n),cz=sin(n),q=ridge(cx*4+8,cz*4+8,3,3);if(u>.93){const w=(u-.93)/.07;return[cx*r0*(1-w*.25),H*(1-.1*w)+q*3*(1-w),cz*r0*(1-w*.25)]}const w=u/.93,r=lerp(R,r0,w**.62)*(1+(q-.5)*.34*(1-w)+.06*(fbm(cx*6,cz*6+w*5,5)-.5));return[cx*r,H*w+q*3*w-4*(1-w),cz*r]},(p,u)=>{const n=fbm(p[0]*.07,p[2]*.07+p[1]*.05,6);return mixC(mixC(g,mixC(a,b,clamp(n*1.5-.25,0,1)),ss(.12,.4,u+n*.2-.1)),a.map(q=>q*.6),ss(.8,1,u))},1),'#fff')};

/* ---------- full models around the player ---------- */
/* items: {x, z, k: kind, m: Matrix4, c: Color or null, hide(on)}; kinds: {name: maker}. update(x, z) a few times a second. */
export function createNearLayer({scene,material,kinds,level=2,radius=65,max:cap=130,setup}){const cell=32,grid=new Map,layer={},on=new Set,geos={},key=(x,z)=>floor(x/cell)+','+floor(z/cell);
 const mesh=k=>{if(layer[k])return layer[k];const m=new THREE.InstancedMesh(geos[k]=grow(kinds[k],level),material,cap);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.setColorAt(0,new THREE.Color(1,1,1));setup&&setup(m);scene.add(m);return layer[k]=m};
 return{add(q){if(!kinds[q.k])return;const a=key(q.x,q.z);let l=grid.get(a);l||grid.set(a,l=[]);l.push(q)},on,
  update(x,z){const l=[],n=Math.ceil(radius/cell),i=floor(x/cell),j=floor(z/cell);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const q of grid.get((i+a)+','+(j+b))||[]){const d=(q.x-x)**2+(q.z-z)**2;if(d<radius*radius*(on.has(q)?1.12:1)&&!q.off)l.push([d,q])}
   if(l.length>cap){l.sort((a,b)=>a[0]-b[0]);l.length=cap}const now=new Set(l.map(e=>e[1]));let ch=false;for(const q of on)if(!now.has(q)){on.delete(q);q.hide(false);ch=true}for(const q of now)if(!on.has(q)){on.add(q);q.hide(true);ch=true}if(ch)this.refresh()},
  /* after the matrices or colours of items have changed */
  refresh(){const by={};for(const q of on)(by[q.k]=by[q.k]||[]).push(q);for(const k in by)mesh(k);for(const k in layer){const m=layer[k],a=by[k]||[];m.count=a.length;m.visible=a.length>0;a.forEach((q,i)=>{m.setMatrixAt(i,q.m);m.setColorAt(i,q.c||WHITE)});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}}}
const WHITE=new THREE.Color(1,1,1);
