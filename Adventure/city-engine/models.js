/* People, animals and vehicles. The shapes are drawn from side outlines and turned profiles; everything is cached and baked, so that many can share it.
   A vehicle is {g, wheels:[{piv,m,r,front}]}, front at +z; a person is {g, hips, legL, legR, armL, armR, hel, phase} with bending knees.
   Small things (mirrors, handles, faces) sit in a THREE.LOD and disappear in the distance. low: phones, with fewer segments. */
export function createLook({low,busStripe,lampMat,THREE,mesh,mat,bake,plainMat,headMat,tailMat,glassMat,sirenR,sirenB,SPH}){
const cache=new Map();
function soft(w,h,d,r,n=2){const k=[w,h,d,r,n].join();if(cache.has(k))return cache.get(k);r=Math.min(r,w/2,h/2,d/2);const seg=n*2+1,g=new THREE.BoxGeometry(1,1,1,seg,seg,seg),p=g.attributes.position,N=g.attributes.normal,H=[w/2,h/2,d/2];
 const kn=(t,a)=>{const i=Math.round((t+.5)*seg),s=i<=n?-1:1,j=s<0?i:seg-i;return s*(a-r*(j/n))};
 const v=new THREE.Vector3(),q=new THREE.Vector3();for(let i=0;i<p.count;i++){v.set(kn(p.getX(i),H[0]),kn(p.getY(i),H[1]),kn(p.getZ(i),H[2]));q.set(...['x','y','z'].map((a,j)=>Math.max(-(H[j]-r),Math.min(H[j]-r,v[a]))));v.sub(q);if(v.lengthSq()<1e-9)v.fromBufferAttribute(N,i);v.normalize();N.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,q.x+v.x*r,q.y+v.y*r,q.z+v.z*r)}cache.set(k,g);return g}
const BOX1=(w,h,d)=>{const k='B'+[w,h,d];if(!cache.has(k))cache.set(k,new THREE.BoxGeometry(w,h,d));return cache.get(k)};
const sb=(p,w,h,d,c,x,y,z,r)=>{const m=Math.min(w,h,d);return mesh(p,m<.035?BOX1(w,h,d):soft(w,h,d,r??Math.min(.16,m*.42),low||Math.max(w,h,d)<.6||m<.05?1:2),c,x,y,z)};
const S16=low?new THREE.SphereGeometry(1,10,7):new THREE.SphereGeometry(1,14,10),S8=new THREE.SphereGeometry(1,8,6),DOME=new THREE.SphereGeometry(1,low?11:16,low?4:6,0,Math.PI*2,0,Math.PI*.5),C20=new THREE.CylinderGeometry(1,1,1,low?10:14),C8=new THREE.CylinderGeometry(1,1,1,low?5:7);
/* smooth across soft bends, sharp across hard ones */
function crease(g,deg=38){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=p.count,F=[],by=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),cs=Math.cos(deg*Math.PI/180);const key=i=>Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3);
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);const f=b.clone().cross(c);F.push(f,f.clone().normalize());for(let k=0;k<3;k++){const q=key(i+k);if(!by.has(q))by.set(q,[]);by.get(q).push(i/3)}}
 const N=new Float32Array(n*3);for(let i=0;i<n;i++){const f=Math.floor(i/3),u=F[f*2+1];a.set(0,0,0);for(const o of by.get(key(i)))if(u.dot(F[o*2+1])>cs)a.add(F[o*2]);if(a.lengthSq()<1e-16)a.copy(u);a.normalize();N.set([a.x,a.y,a.z],i*3)}g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g}
/* side outline (z,y) pulled out to width w, with rounded edges; fx(y,z) narrows it */
function slab(key,shape,w,bev,fx,seg=low?4:6){const k='S'+key;if(cache.has(k))return cache.get(k);let g=new THREE.ExtrudeGeometry(shape,{depth:w-2*bev,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:bev>.06?(low?2:3):1,curveSegments:seg});g.translate(0,0,-(w-2*bev)/2);g.rotateY(-Math.PI/2);const X0=fx?g.attributes.position.array.slice():null;if(fx){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*fx(p.getY(i),p.getZ(i)))}g=crease(g);
 /* the narrowed flanks are cut into long triangles: shade them by the formula, not by the triangles */
 if(fx){const p=g.attributes.position,N=g.attributes.normal,e=.02,v=new THREE.Vector3();for(let i=0;i<p.count;i+=3)if([0,1,2].every(j=>Math.abs(Math.abs(X0[(i+j)*3])-w/2)<1e-4))for(let j=0;j<3;j++){const x=X0[(i+j)*3],y=p.getY(i+j),z=p.getZ(i+j),ax=Math.abs(x);v.set(Math.sign(x),-ax*(fx(y+e,z)-fx(y-e,z))/(2*e),-ax*(fx(y,z+e)-fx(y,z-e))/(2*e)).normalize();N.setXYZ(i+j,v.x,v.y,v.z)}}cache.set(k,g);return g}
const fine=(p,d=45)=>{const l=new THREE.LOD(),f=new THREE.Group();l.addLevel(f,0);l.addLevel(new THREE.Object3D(),d);l.userData.fine=true;p.add(l);return f};
const poly=pts=>{const s=new THREE.Shape();s.moveTo(...pts[0]);for(const q of pts.slice(1))q.length===2?s.lineTo(...q):q.length===4?s.quadraticCurveTo(...q):s.bezierCurveTo(...q);return s};
function under(pts,arch,r,y0){/* body outline with wheel arches: pts go from the front bottom over the top to the rear bottom */const s=new THREE.Shape(),a=[...arch].sort((p,q)=>p-q);s.moveTo(a[0]-r,y0);for(let i=0;i<a.length;i++){if(i)s.lineTo(a[i]-r,y0);s.absarc(a[i],y0,r,Math.PI,0,true)}for(const q of pts)q.length===2?s.lineTo(...q):q.length===4?s.quadraticCurveTo(...q):s.bezierCurveTo(...q);s.closePath();return s}
const TIRE=(()=>{const g=new THREE.LatheGeometry([[.55,-.5],[.86,-.5],[.97,-.34],[1,0],[.97,.34],[.86,.5],[.55,.5]].map(q=>new THREE.Vector2(...q)),low?14:20);g.rotateZ(Math.PI/2);return g})();const RIM=new THREE.CylinderGeometry(1,1,1,low?12:16);RIM.rotateZ(Math.PI/2);
const RING=new THREE.TorusGeometry(1,.09,4,16);RING.rotateY(Math.PI/2);
function wheel2(p,r,w,x,y,z,W,o={}){const piv=new THREE.Group();piv.position.set(x,y,z);p.add(piv);const sp=new THREE.Group();piv.add(sp);mesh(sp,TIRE,'#1d1d20',0,0,0,w,r,r);if(o.steel){mesh(sp,RIM,o.steel,0,0,0,w*.8,r*.66,r*.66);mesh(sp,S16,'#dfe2e4',0,0,0,w*.52,r*.36,r*.36)}else{mesh(sp,RIM,'#4a4d52',0,0,0,w*.7,r*.62,r*.62);for(let i=0;i<5;i++){const a=i*Math.PI*.4;const m=mesh(sp,BOX1(w*.96,r*.6,r*.2),'#c9cdd1',0,Math.cos(a)*r*.32,Math.sin(a)*r*.32);m.rotation.x=a}mesh(sp,RIM,'#e0e3e6',0,0,0,w*1.02,r*.16,r*.16);if(!low)mesh(sp,RING,'#c9cdd1',0,0,0,w*3,r*.6,r*.6)}W.push({piv,m:sp,r,front:z>0})}
const gloss=new THREE.MeshPhongMaterial({vertexColors:true,specular:0x6a6a6a,shininess:70}),glass=new THREE.MeshPhongMaterial({color:0x24364a,specular:0xb8c8d8,shininess:110});
/* one car: outline, cabin, windows */
const DEF={
 car:{w:1.8,y0:.3,arch:[1.25,-1.25],ar:.41,len:2,wr:.33,ww:.22,wx:.8,bev:.13,top:[[1.86,.3],[2.0,.32,2.0,.52],[2.0,.76,1.82,.82],[1.3,.95,.8,.99],[-1.55,1.02],[-1.9,1.01,-1.97,.86],[-2.02,.6,-1.98,.42],[-1.96,.3,-1.84,.3]],
  cw:1.58,cab:[[1.02,.94],[.55,1.26,.18,1.42],[-.4,1.56,-1.12,1.43],[-1.55,1.3,-1.86,.94]],win:[[[.7,1.02],[.42,1.24,.1,1.37],[-.36,1.42],[-.36,1.02]],[[-.46,1.02],[-.46,1.42],[-1.06,1.36],[-1.34,1.2,-1.5,1.02]]],roof:[[.3,1.37],[-.4,1.575,-1.2,1.4],[-1.14,1.34],[-.4,1.48,.24,1.32]],lt:.16},
 cinque:{w:1.36,y0:.27,arch:[.95,-.95],ar:.34,len:1.5,wr:.26,ww:.16,wx:.56,bev:.16,steel:'#f0ece0',top:[[1.36,.28],[1.5,.3,1.5,.5],[1.5,.78,1.2,.86],[.9,.93,.6,.94],[-.95,.94],[-1.38,.9,-1.47,.6],[-1.5,.3,-1.36,.28]],
  cw:1.2,cab:[[.72,.86],[.5,1.12,.32,1.24],[-.2,1.44,-.8,1.27],[-1.08,1.16,-1.22,.84]],win:[[[.48,.95],[.34,1.12,.22,1.2],[-.26,1.26],[-.26,.95]],[[-.35,.95],[-.35,1.26],[-.74,1.21],[-.92,1.12,-1,.95]]],roof:[[.42,1.19],[-.2,1.455,-.9,1.21],[-.84,1.15],[-.2,1.36,.36,1.13]],lt:.2,round:.125},
 fusca:{w:1.62,y0:.28,arch:[1.2,-1.2],ar:.42,len:1.95,wr:.32,ww:.18,wx:.72,bev:.24,steel:'#efeadb',top:[[1.72,.28],[1.95,.34,1.92,.56],[1.8,.95,1.0,1.02],[-.95,1.02],[-1.7,.92,-1.9,.5],[-1.92,.3,-1.76,.28]],
  cw:1.36,cab:[[1.0,.9],[.72,1.22,.5,1.36],[-.05,1.68,-.72,1.44],[-1.3,1.2,-1.6,.84]],win:[[[.7,1.03],[.52,1.24,.4,1.31],[.12,1.42,-.24,1.42],[-.24,1.03]],[[-.34,1.03],[-.34,1.42],[-.68,1.37],[-1.0,1.22,-1.14,1.03]]],roof:[[.6,1.29],[-.05,1.695,-.84,1.38],[-.76,1.32],[-.05,1.6,.54,1.22]],lt:.24,round:.15,fend:true},
 pickup:{w:1.92,y0:.42,arch:[1.5,-1.45],ar:.5,len:2.5,wr:.4,ww:.26,wx:.84,bev:.12,top:[[2.36,.42],[2.5,.46,2.5,.7],[2.5,1.08,2.34,1.13],[1.7,1.24,.95,1.26],[-.9,1.26],[-.92,.98],[-2.46,.98],[-2.5,.96,-2.5,.9],[-2.5,.5],[-2.46,.42,-2.36,.42]],
  cw:1.72,cab:[[1.14,1.18],[.75,1.55,.52,1.72],[-.1,1.86,-.68,1.76],[-.84,1.5,-.9,1.18]],win:[[[.86,1.28],[.62,1.54,.46,1.66],[.12,1.7],[.12,1.28]],[[.02,1.28],[.02,1.7],[-.58,1.68],[-.72,1.28]]],roof:[[.62,1.67],[-.1,1.875,-.76,1.74],[-.72,1.67],[-.1,1.78,.55,1.61]],lt:.12,bed:true},
 kombi:{w:1.8,y0:.3,arch:[1.35,-1.25],ar:.42,len:2.2,wr:.33,ww:.2,wx:.78,bev:.2,steel:'#f3f0e6',top:[[1.95,.3],[2.18,.34,2.2,.7],[2.2,.95,2.15,1.16],[-2.12,1.16],[-2.2,.7,-2.16,.44],[-2.12,.3,-1.95,.3]],
  cw:1.74,cab:[[2.14,1.08],[2.08,1.5,1.9,1.78],[1.78,1.94,1.4,1.95],[-1.8,1.95],[-2.02,1.93,-2.08,1.6],[-2.13,1.08]],win:[0,1,2,3].map(k=>{const z=1.66-k*.93;return k?[[z,1.24],[z,1.7],[z-.8,1.7],[z-.8,1.24]]:[[z+.1,1.24],[z+.07,1.55,z,1.7],[z-.8,1.7],[z-.8,1.24]]}),wind:true,lt:.07,round:.14,two:'#f3f0e6'}};
function autoCar(type,color){const g=new THREE.Group(),W=[],pol=type==='police',D=DEF[pol?'car':type],c=pol?'#f2f2f2':color,L=D.len,nose=(y,z)=>1-.1*Math.pow(Math.max(0,(Math.abs(z)-L*.55)/(L*.45)),2)-.04*Math.max(0,(y-.75)/.5);g.userData.color=color;const n=pol?'car':type;
 const y0=D.cab[0][1],y1=Math.max(...D.cab.map(q=>q[q.length-1])),tum=(y,z)=>(1-D.lt*Math.max(0,(y-y0)/(y1-y0)))*(D.wind?1-.05*Math.pow(Math.max(0,(Math.abs(z)-1.4)/.75),2):1-.05*Math.pow(Math.abs(z+.3)/1.4,2));
 mesh(g,slab(n+'b',under(D.top,D.arch,D.ar,D.y0),D.w,D.bev,nose),c,0,0,0);
 sb(g,D.wx*2-D.ww-.08,.5,L*1.7,'#1b1c1f',0,D.y0+.24,0,.06);
 mesh(g,slab(n+'sill',poly([[D.arch[0]-D.ar,D.y0-.06],[D.arch[0]-D.ar,D.y0+.07],[D.arch[1]+D.ar,D.y0+.07],[D.arch[1]+D.ar,D.y0-.06]]),D.w+.01,.03),'#2c2e32',0,0,0);
 const cc=D.two||c;
 if(D.wind){mesh(g,slab(n+'c',poly(D.cab),D.cw,.16,tum),cc,0,0,0);for(const[i,w]of D.win.entries())mesh(g,slab(n+'w'+i,poly(w),D.cw+.03,.02,tum),glass,0,0,0);
  for(const s of [-1,1]){const m=sb(g,.68,.44,.05,glass,s*.37,1.5,2.075,.024);m.rotation.set(-.24,s*.09,0)}const b=sb(g,1.2,.36,.05,glass,0,1.52,-2.09,.024);b.rotation.x=.06}
 else{mesh(g,slab(n+'g',poly(D.cab),D.cw-.05,.05,tum),glass,0,0,0);const f=poly(D.cab);f.holes=D.win.map(w=>new THREE.Path(poly(w).getPoints(6)));const fr=slab(n+'f',f,.05,0);for(const s of [-1,1]){const k=n+'f'+s;if(!cache.has('T'+k)){const q=fr.clone(),p=q.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,(p.getX(i)+s*(D.cw/2-.02))*tum(p.getY(i),p.getZ(i)));cache.set('T'+k,crease(q))}mesh(g,cache.get('T'+k),c,0,0,0)}const pt=poly(D.cab).getPoints(9).map(q=>[q.x,q.y]),lim=Math.max(...D.win.flat().map(q=>q[q.length-1]))-.03,up=[],dn=[];pt.forEach((q,i)=>{if(q[1]<lim)return;const a=pt[Math.max(0,i-1)],b=pt[Math.min(pt.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;up.push([q[0]+nx*.014,q[1]+ny*.014]);dn.unshift([q[0]-nx*.045,q[1]-ny*.045])});mesh(g,slab(n+'r',poly([...up,...dn]),D.cw+.012,.012,tum),c,0,0,0)}
 const ly=type==='pickup'?.92:type==='kombi'?.84:type==='cinque'?.68:type==='fusca'?.74:.7,F=fine(g),hx=D.w/2-(type==='pickup'?.27:type==='kombi'?.28:.25),chrome='#d9dcde';
 for(const s of [-1,1]){if(D.round){const z=type==='fusca'?1.8:type==='kombi'?2.17:1.42;mesh(g,S16,chrome,s*hx,ly,z-.015,D.round*1.16,D.round*1.16,.09);mesh(g,S16,headMat,s*hx,ly,z+.02,D.round,D.round,.085);mesh(g,S16,tailMat,s*(hx+.02),ly-.04,-(type==='fusca'?1.76:type==='kombi'?2.16:1.42),.07,.11,.07)}
  else{const h=sb(g,.4,type==='pickup'?.24:.17,.16,headMat,s*hx,ly,L-.085,.07);h.rotation.y=s*.16;const t=sb(g,type==='pickup'?.16:.36,type==='pickup'?.34:.17,.14,tailMat,s*(type==='pickup'?.8:hx+.02),ly+.08,-L+.07,.06);t.rotation.y=-s*.14}
  const my=type==='kombi'?1.4:type==='pickup'?1.38:type==='cinque'?1.0:1.08,mz=type==='kombi'?1.86:type==='cinque'?.55:type==='pickup'?.9:.74;mesh(F,S8,D.round?chrome:c,s*(D.w/2+.07),my,mz,.11,.075,.06);
  for(const w of (D.wind?[D.win[0]]:D.win))sb(F,.03,.035,.16,D.round?chrome:'#c4c8cc',s*(D.w/2-.004),y0-(type==='kombi'?.14:.07)-(type==='pickup'?.02:.03),Math.min(...w.map(q=>q[q.length-2]))+.16,.012);
  if(D.fend)for(const z of D.arch){const k=mesh(g,FEND,c,s*(D.w/2-.06),D.y0+.02,z,.16,.45,.47);k.userData.f=1}}
 if(D.round){for(const z of [1,-1]){const bz=z*(type==='fusca'?1.93:type==='kombi'?2.2:1.5);sb(g,D.w-.12,.09,.1,chrome,0,.45,bz,.045)}}else{sb(g,D.w-.06,.2,.16,type==='pickup'?chrome:'#2c2e32',0,D.y0+.16,L-.06,.07);sb(g,D.w-.06,.2,.16,type==='pickup'?chrome:'#2c2e32',0,D.y0+.16,-L+.06,.07);sb(g,type==='pickup'?.95:.7,type==='pickup'?.27:.11,.06,'#1e2024',0,ly-(type==='pickup'?0:.01),L-.012,.028);if(type==='pickup')for(const y of [-.05,.05])sb(g,.9,.03,.05,chrome,0,ly+y,L+.004,.014)}
 sb(F,.46,.12,.036,'#efefe9',0,D.round?.6:D.y0+.17,-L-(D.round?-.02:.03),.012);
 if(type==='kombi'){const v=mesh(g,C20,D.two,0,.98,2.17,.2,.04,.2);v.rotation.x=Math.PI/2;mesh(g,slab('kv',poly([[2.12,1.1],[2.22,1.1],[2.225,1.16],[2.12,1.16]]),1.62,.02),D.two,0,0,0)}
 if(D.bed){sb(g,1.7,.03,1.5,'#26282c',0,.985,-1.68);for(const s of [-1,1]){mesh(g,slab('bw',poly([[-.86,.9],[-.86,1.27],[-2.4,1.27],[-2.48,1.26,-2.48,1.18],[-2.48,.9]]),.12,.03),c,s*.865,0,0);sb(g,.13,.03,1.5,'#2b2d31',s*.865,1.28,-1.68)}sb(g,1.66,.34,.1,c,0,1.09,-2.43,.03)}
 if(pol){sb(g,1.83,.22,2,'#1E2A3B',0,.74,-.1,.03);const a=sb(g,.5,.14,.3,sirenR,-.3,1.57,-.4),b=sb(g,.5,.14,.3,sirenB,.3,1.57,-.4);a.userData.keep=b.userData.keep=true;g.userData.sir=[a,b]}
 for(const s of [-1,1])for(const z of D.arch)wheel2(g,D.wr,D.ww,s*D.wx,D.wr,z,W,{steel:D.steel});return {g,wheels:W}}
const FEND=new THREE.SphereGeometry(1,low?10:14,low?5:8,0,Math.PI*2,0,Math.PI*.5);
const tube=(p,a,b,r,c)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),m=mesh(p,C8,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,A.distanceTo(B),r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return m};
const MUD=new THREE.TorusGeometry(1,.16,6,low?8:12,Math.PI*.55);MUD.rotateY(Math.PI/2);
function two(type,color){const g=new THREE.Group(),W=[],b=new THREE.Group();g.add(b);const F=fine(b,35);g.userData.color=color;const ch='#d0d4d8',dk='#1f1f23';
 if(type==='vespa'){
  mesh(b,slab('vs',poly([[.3,.34],[.42,.36],[.5,.7],[.46,1.0],[.4,1.04],[.36,1.0],[.4,.7],[.32,.42]]),.5,.05,(y)=>1-.35*Math.max(0,(y-.55)/.5)),color,0,0,0);
  mesh(b,slab('vf',poly([[-.3,.3],[.36,.3],[.36,.37],[-.3,.37]]),.36,.03),color,0,0,0);
  mesh(b,slab('vb',poly([[-.14,.32],[-.12,.7],[-.16,.82,-.3,.82],[-.75,.8],[-.92,.72,-.9,.5],[-.86,.4,-.7,.4],[-.5,.32]]),.3,.09),color,0,0,0);
  for(const s of [-1,1]){mesh(b,S16,color,s*.15,.54,-.5,.15,.2,.35);mesh(b,S16,ch,s*.285,.55,-.5,.025,.03,.13)}
  mesh(b,slab('vq',poly([[-.02,.82],[-.06,.93,-.2,.92],[-.45,.88,-.6,.93],[-.84,.97,-.86,.84],[-.7,.8]]),.3,.05),'#4a2e20',0,0,0);
  mesh(b,FEND,color,0,.3,.6,.12,.24,.29);tube(b,[0,.95,.44],[0,1.1,.4],.05,color);const hs=mesh(b,S16,color,0,1.08,.42,.13,.09,.12);tube(b,[-.3,1.12,.36],[.3,1.12,.36],.022,ch);for(const s of [-1,1]){tube(b,[s*.21,1.12,.36],[s*.33,1.12,.355],.032,dk);tube(F,[s*.22,1.12,.36],[s*.3,1.33,.3],.009,ch);mesh(F,S8,ch,s*.3,1.35,.3,.065,.05,.02)}
  mesh(b,S16,ch,0,1.08,.51,.092,.092,.05);mesh(b,S16,headMat,0,1.08,.525,.078,.078,.05);mesh(b,S16,tailMat,0,.66,-.9,.06,.045,.04);sb(b,.17,.12,.02,'#efefe9',0,.52,-.91,.008);
  wheel2(g,.24,.1,0,.24,.62,W,{steel:'#e9e4d6'});wheel2(g,.24,.11,0,.24,-.56,W,{steel:'#e9e4d6'})}
 else{ // moto
  mesh(b,slab('mt',poly([[.5,.84],[.52,1.0,.3,1.06],[.05,1.06,-.08,.9],[-.02,.8],[.3,.78]]),.34,.13),color,0,0,0);
  mesh(b,slab('mq',poly([[-.02,.92],[-.1,.98,-.3,.92],[-.6,.94,-.78,1.04],[-.92,1.05,-.88,.95],[-.6,.84],[-.1,.82]]),.28,.06),dk,0,0,0);
  mesh(b,slab('mc',poly([[-.1,.84],[-.7,.86],[-.98,1.0],[-1.0,.92],[-.7,.72],[-.15,.66]]),.2,.06),color,0,0,0);
  mesh(b,S16,'#4a4d52',0,.44,.05,.17,.17,.23);for(let i=0;i<5;i++)sb(F,.3-.01*i,.025,.24,'#8b9095',0,.56+i*.045,.12+i*.012,.012);for(const s of [-1,1])mesh(b,C20,'#a9aeb3',s*.16,.42,0,.11,.05,.11).rotation.z=Math.PI/2;
  tube(b,[0,.95,.42],[0,.42,.2],.035,dk);tube(b,[0,.8,-.2],[0,.36,-.1],.03,dk);
  for(const s of [-1,1]){tube(b,[s*.1,1.08,.46],[s*.1,.31,.72],.03,ch);tube(b,[s*.1,.31,-.66],[s*.12,.45,-.12],.026,'#7d8287');tube(b,[s*.12,.38,-.55],[s*.12,.82,-.42],.032,color);tube(b,[0,1.1,.44],[s*.2,1.17,.4],.018,ch);tube(b,[s*.2,1.17,.4],[s*.36,1.15,.32],.026,dk);tube(F,[s*.22,1.17,.4],[s*.28,1.32,.36],.009,ch);mesh(F,S8,dk,s*.29,1.34,.36,.07,.045,.02)}
  tube(b,[.12,.52,.24],[.17,.3,.1],.035,ch);tube(b,[.17,.3,.1],[.18,.36,-.4],.035,ch);tube(b,[.18,.36,-.36],[.2,.46,-.86],.055,ch);
  const f1=mesh(b,MUD,color,0,.31,.72,.6,.37,.37);f1.rotation.x=.6;const f2=mesh(b,MUD,color,0,.31,-.66,.7,.39,.39);f2.rotation.x=.35;
  mesh(b,S16,ch,0,.97,.6,.125,.125,.09);mesh(b,S16,headMat,0,.97,.63,.108,.108,.085);sb(b,.18,.08,.05,tailMat,0,.93,-1.0,.022);sb(b,.17,.12,.02,'#efefe9',0,.72,-1.02,.008);
  wheel2(g,.31,.11,0,.31,.72,W);wheel2(g,.31,.14,0,.31,-.66,W)}
 return {g,wheels:W}}
function bike(color){const g=new THREE.Group(),W=[],ch='#c9cdd1',dk='#1c1c1f';g.userData.color=color;const t=(a,b,r=.026,c=color)=>tube(g,a,b,r,c);
 t([0,.36,0],[0,.82,-.19]);t([0,.36,0],[0,.76,.4],.03);t([0,.77,-.16],[0,.83,.38]);for(const s of [-1,1]){t([s*.03,.36,0],[s*.05,.33,-.53],.015);t([s*.02,.74,-.16],[s*.05,.33,-.53],.013);t([s*.045,.72,.43],[s*.045,.33,.55],.018)}
 t([0,.7,.43],[0,1.0,.35],.028);t([-.045,.72,.43],[.045,.72,.43],.022);t([0,.8,-.18],[0,.88,-.21],.018,ch);
 mesh(g,slab('sad',poly([[-.02,.88],[-.02,.92],[-.2,.93],[-.36,.95],[-.37,.89],[-.2,.87]]),.15,.02,(y,z)=>z>-.12?.45:1),dk,0,0,0);
 t([-.25,1.0,.34],[.25,1.0,.34],.016,ch);for(const s of [-1,1])t([s*.16,1.0,.34],[s*.27,1.0,.33],.024,dk);
 mesh(g,S8,headMat,0,.92,.44,.045,.045,.04);mesh(g,S8,tailMat,0,.78,-.27,.03,.03,.02);
 const cr=new THREE.Group();cr.position.set(0,.36,0);g.add(cr);mesh(cr,RIM,'#8f959b',.05,0,0,.012,.09,.09);for(const s of [1,-1]){sb(cr,.025,.2,.03,'#aaa',s*.075,-s*.1,0);sb(cr,.1,.03,.08,dk,s*.13,-s*.2,0)}g.userData.crank=cr;
 for(const z of [.55,-.53]){const piv=new THREE.Group();piv.position.set(0,.33,z);g.add(piv);const sp=new THREE.Group();piv.add(sp);mesh(sp,THIN,'#1f1f22',0,0,0,.31,.31,.31);mesh(sp,THIN2,ch,0,0,0,.288,.288,.288);for(let i=0;i<4;i++)mesh(sp,BOX1(.008,.57,.008),ch,0,0,0).rotation.x=i*Math.PI/4;mesh(sp,S8,ch,0,0,0,.035,.035,.035);W.push({piv,m:sp,r:.33,front:z>0})}
 return {g,wheels:W}}
const THIN=new THREE.TorusGeometry(1,.07,5,low?16:24),THIN2=new THREE.TorusGeometry(1,.035,4,low?16:24);THIN.rotateY(Math.PI/2);THIN2.rotateY(Math.PI/2);
function ape(color){const g=new THREE.Group(),W=[],F=fine(g);g.userData.color=color;const ch='#d9dcde',tp=(y,z)=>(1-.12*Math.max(0,(y-.9)/.65))*(1-.22*Math.pow(Math.max(0,(z-.8)/.6),2));
 mesh(g,slab('ac',poly([[.36,.4],[1.2,.36],[1.44,.42,1.44,.75],[1.42,.95,1.36,1.08],[1.28,1.4,1.16,1.52],[1.05,1.6,.8,1.6],[.5,1.6],[.36,1.58,.36,1.42]]),1.2,.12,tp),color,0,0,0);
 mesh(g,slab('aw',poly([[.52,1.02],[.52,1.42],[1.0,1.42],[1.16,1.02]]),1.225,.02,tp),glass,0,0,0);const ws=sb(g,.84,.42,.05,glass,0,1.24,1.315,.02);ws.rotation.x=-.3;
 sb(g,1.38,.09,1.9,'#4a4e52',0,.5,-.6,.03);sb(g,1.24,.03,1.75,'#6b5b45',0,.56,-.62);for(const s of [-1,1])sb(g,.07,.42,1.88,color,s*.665,.75,-.6,.03);sb(g,1.38,.42,.07,color,0,.75,-1.52,.03);sb(g,1.38,.42,.07,color,0,.75,.31,.03);
 mesh(g,FEND,color,0,.3,1.2,.14,.24,.32);mesh(g,S16,ch,0,.88,1.405,.115,.115,.06);mesh(g,S16,headMat,0,.88,1.425,.098,.098,.06);for(const s of [-1,1]){sb(g,.14,.12,.05,tailMat,s*.55,.62,-1.56,.02);mesh(F,S8,ch,s*.68,1.2,1.12,.06,.08,.03)}sb(F,.36,.11,.036,'#efefe9',0,.62,-1.565);
 wheel2(g,.24,.13,0,.24,1.18,W,{steel:'#d9dcde'});for(const x of [-.6,.6])wheel2(g,.24,.15,x,.24,-.75,W,{steel:'#d9dcde'});return {g,wheels:W}}
function bus(color){const g=new THREE.Group(),W=[],L=5.7,F=fine(g,70),st=busStripe||'#f3f3ef',ar=[3.6,-3.2];g.userData.color=color;const tp=(y,z)=>(1-.05*Math.max(0,(y-2)/1.1))*(1-.03*Math.pow(Math.max(0,(Math.abs(z)-4.9)/.8),2));
 mesh(g,slab('bb',under([[5.5,.42],[5.72,.5,5.72,1.0],[5.7,2.0,5.56,2.75],[5.5,3.06,5.2,3.08],[-5.4,3.08],[-5.7,3.06,-5.7,2.7],[-5.7,.7],[-5.68,.42,-5.5,.42]],ar,.62,.42),2.55,.16,tp),color,0,0,0);
 for(const [a,b] of [[5.6,4.25],[2.95,-2.55],[-3.85,-5.6]])mesh(g,slab('bs'+a,poly([[a,.82],[a,1.18],[b,1.18],[b,.82]]),2.565,.01,tp),st,0,0,0);
 sb(g,2.1,.6,10.8,'#1b1c1f',0,.62,0,.06);
 for(let k=0;k<7;k++){const z=4.95-k*1.5;mesh(g,slab('bw'+k,poly([[z,1.75],[z,2.68],[z-1.36,2.68],[z-1.36,1.75]]),2.575,.02,tp),glass,0,0,0)}
 const w=sb(g,2.2,1.35,.06,glass,0,1.98,5.665,.03);w.rotation.x=-.12;sb(g,1.9,.34,.08,'#17191c',0,2.84,5.52,.03);sb(g,1.3,.16,.05,lampMat,0,2.84,5.565,.02);sb(g,1.9,.85,.06,glass,0,2.2,-5.69,.03);
 sb(g,1.6,.26,3,'#d8dadb',0,3.16,-1,.1);sb(g,2.4,.26,.16,'#2c2e32',0,.56,5.66,.07);sb(g,2.4,.26,.16,'#2c2e32',0,.56,-5.66,.07);
 for(const s of [-1,1]){sb(g,.36,.2,.14,headMat,s*.95,.92,5.66,.07);sb(g,.18,.42,.1,tailMat,s*1.08,1.05,-5.67,.04);sb(F,.1,.42,.2,'#1d1e21',s*1.42,2.2,5.6,.04);for(const z of ar)wheel2(g,.48,.3,s*1.08,.48,z,W,{steel:'#b9bec3'})}sb(F,.5,.14,.036,'#efefe9',0,.62,-5.75);return {g,wheels:W}}
function truck(color,load){const g=new THREE.Group(),W=[],F=fine(g,70);g.userData.color=color;let bed=null;const tp=(y,z)=>(1-.08*Math.max(0,(y-1.6)/.9))*(1-.05*Math.pow(Math.max(0,(z-3.4)/.7),2));
 mesh(g,slab('tc',under([[4.0,.6],[4.14,.66,4.14,1.0],[4.13,1.5,4.05,1.7],[3.95,2.3,3.8,2.46],[3.7,2.56,3.4,2.56],[2.2,2.56],[2.1,2.55,2.1,2.4],[2.1,.6]],[3],.6,.6),2.34,.14,tp),color,0,0,0);
 mesh(g,slab('tw',poly([[2.55,1.62],[2.55,2.28],[3.55,2.28],[3.8,1.62]]),2.36,.02,tp),glass,0,0,0);const w=sb(g,1.95,.74,.06,glass,0,2.02,4.0,.03);w.rotation.x=-.17;
 if(load){/* an open wooden platform with stakes; 'logs' fills it with trunks */sb(g,2.45,.2,6.1,'#7d5b3c',0,1.12,-1.1,.05);sb(g,2.3,1.1,.12,'#6b4a30',0,1.75,1.9,.04);bed=new THREE.Group();bed.position.set(0,1.22,-1.1);g.add(bed);for(const s of [-1,1])for(let k=0;k<4;k++)sb(g,.09,load==='logs'?1.9:1,.11,'#5a3f28',s*1.19,(load==='logs'?2.1:1.65),-3.9+k*1.86,.03);if(load!=='logs')for(const s of [-1,1])for(const y of [1.5,1.95])sb(g,.05,.2,6,'#8a6644',s*1.15,y,-1.1,.02);
  else for(let i=0;i<9;i++){const q=i<4?0:i<7?1:2,n=q?q===1?i-4:i-7:i,x=-.86+n*.575+q*.2875,y=1.5+q*.5,z=-1.15+(i%3-1)*.12;const m=mesh(g,C20,['#6d5138','#7a5b40','#62492f'][i%3],x,y,z,.275,6.1,.275);m.rotation.x=Math.PI/2;const e=mesh(g,C20,'#d3a873',x,y,z,.225,6.14,.225);e.rotation.x=Math.PI/2}}
 else{sb(g,2.45,2.5,6,'#e6e4de',0,2.1,-1.1,.09);for(const s of [-1,1])sb(g,.05,.12,5.7,color,s*1.225,1.25,-1.1,.02)}sb(g,1.7,.36,8,'#2b2d31',0,.72,0,.06);sb(g,2.3,.26,.18,'#2c2e32',0,.66,4.1,.08);sb(g,1.1,.34,.06,'#1e2024',0,1.3,4.13,.028);
 for(const s of [-1,1]){sb(g,.36,.2,.14,headMat,s*.82,1.0,4.1,.07);sb(g,.26,.16,.08,tailMat,s*.95,.85,-4.12,.03);sb(F,.12,.4,.2,'#1d1e21',s*1.3,2.0,3.9,.04);for(const z of [3,-1.8,-3])wheel2(g,.48,.32,s*1.05,.48,z,W,{steel:'#b9bec3'})}sb(F,.46,.13,.036,'#efefe9',0,.84,-4.13);return {g,wheels:W,bed}}
function tractor(color){const g=new THREE.Group(),W=[],F=fine(g,60),dk='#26282b',st='#e6c33a';g.userData.color=color;
 mesh(g,slab('xh',poly([[-.05,.72],[-.05,1.36],[.2,1.42,.6,1.4],[1.35,1.3],[1.56,1.27,1.57,1.1],[1.57,.78],[1.5,.7,1.4,.7]]),.72,.11),color,0,0,0);sb(g,.5,.4,.06,dk,0,1.02,1.555,.025);for(let k=0;k<3;k++)sb(F,.46,.03,.03,'#8b9095',0,.92+k*.1,1.59,.01);
 sb(g,.5,.42,2.3,'#3a3d41',0,.68,.25,.08);sb(g,.9,.12,.9,'#3a3d41',0,.78,-.55,.05);for(const s of [-1,1]){mesh(g,S16,headMat,s*.23,1.2,1.53,.085,.085,.06);const f=mesh(g,slab('xf',poly([[-1.5,.95],[-1.45,1.5,-1.15,1.66],[-.7,1.8,-.25,1.5],[-.02,1.3,0,1.1],[-.1,1.12],[-.35,1.52,-.72,1.6],[-1.2,1.6,-1.38,.95]]),.36,.03),color,s*.74,0,0);f.userData.k=1;sb(g,.13,.1,.05,tailMat,s*.72,1.32,-1.47,.02);
  for(const z of [-1.2,.02])tube(g,[s*.6,z>0?1.3:1.55,z],[s*.56,2.5,z-.02],.03,dk)}
 const r=mesh(g,slab('xr',poly([[.3,2.46],[.32,2.54],[-.5,2.62,-1.42,2.54],[-1.4,2.46],[-.5,2.52,.3,2.46]]),1.5,.03),color,0,0,0);r.userData.k=1;
 mesh(g,slab('xs',poly([[-.42,1.22],[-.42,1.32],[-.85,1.32],[-1.0,1.75],[-1.08,1.74],[-.98,1.22]]),.5,.04),'#2b2320',0,0,0);tube(g,[0,1.38,.0],[0,1.62,-.22],.025,dk);const w=mesh(g,TORX,dk,0,1.63,-.24,.19,.19,.19);w.rotation.x=-.9;tube(g,[.24,1.38,.95],[.24,2.15,.95],.035,'#4a4d50');
 for(const s of [-1,1]){wheel2(g,.78,.4,s*.78,.78,-.72,W,{steel:st});wheel2(g,.42,.22,s*.62,.42,1.12,W,{steel:st})}tube(g,[-.6,.42,1.12],[.6,.42,1.12],.05,'#3a3d41');
 return {g,wheels:W}}
const TORX=new THREE.TorusGeometry(1,.12,5,16);
function bakeAll(g){bake(g);g.traverse(o=>{if(o.isLOD)o.traverse(q=>{q.castShadow=false})})}
function vehicle(type,color){let r;if(DEF[type]||type==='police')r=autoCar(type,color);else if(type==='vespa'||type==='moto')r=two(type,color);else if(type==='horse'){const a=animal('horse',typeof color==='object'?color:{color});return {g:a.g,wheels:[],horse:a}}else r=type==='lorry'?truck(color,'open'):type==='logtruck'?truck(color,'logs'):{bike,ape,bus,truck,tractor}[type](color);bakeAll(r.g);const wh=new Set(r.wheels.map(w=>w.m));r.g.traverse(o=>{if(o.isMesh&&o.material===plainMat&&!wh.has(o.parent))o.material=gloss});return r}

/* people: same joints (hips, legL, legR, armL, armR, hel), rounder parts */
const lathe=(key,pts,seg=low?11:16,a=0,l=Math.PI*2)=>{const k='L'+key;if(!cache.has(k))cache.set(k,new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),seg,a,l));return cache.get(k)};
const TR=[[0,-.06],[.13,-.055],[.205,0],[.2,.12],[.205,.25],[.232,.42],[.24,.5],[.228,.575],[.165,.64],[.07,.68],[0,.685]],rAt=y=>{for(let i=1;i<TR.length;i++)if(TR[i][1]>=y){const a=TR[i-1],b=TR[i],t=(y-a[1])/(b[1]-a[1]);return a[0]+(b[0]-a[0])*t}return 0};
const band=(y0,y1,d)=>[0,.25,.5,.75,1].map(t=>{const y=y0+(y1-y0)*t;return [rAt(y)+d,y]});
const TOR3=new THREE.TorusGeometry(1,.16,6,12,Math.PI*.7);
const THI=[[0,-.46],[.06,-.45],[.088,-.4],[.092,-.3],[.108,-.14],[.114,-.02],[.09,.05],[0,.07]],SHI=[[0,-.38],[.082,-.37],[.078,-.28],[.09,-.1],[.088,0],[.06,.06],[0,.07]],SLV=[[0,-.265],[.05,-.265],[.079,-.25],[.077,-.14],[.078,-.05],[.066,.01],[.035,.04],[0,.045]],ARM=[[0,-.53],[.04,-.52],[.046,-.5],[.056,-.34],[.055,-.22]];
function person(o={}){const g=new THREE.Group(),skin=o.skin||'#d9a679',shirt=o.shirt||'#3b6fd1',pants=o.pants||'#3a3a44',hc=o.hair||'#3a2a1a',hips=new THREE.Group();hips.position.y=.92;g.add(hips);const ZS=.66,F=fine(hips,38);
 mesh(hips,lathe('t',TR),shirt,0,0,0,1.08,1,ZS);mesh(hips,lathe('b',band(-.05,.05,.006)),pants,0,0,0,1.08,1,ZS);
 if(o.stripe)mesh(hips,lathe('s',band(.34,.46,.004)),o.stripe,0,0,0,1.08,1,ZS);if(o.number)sb(hips,.18,.2,.02,o.number,0,.4,.152,.008);
 if(o.apron)mesh(hips,lathe('a',[...band(.0,.5,.012),].concat([]),14,-1.05,2.1),o.apron,0,0,0,1.08,1,ZS),mesh(hips,lathe('a2',[[.24,-.26],[.225,0]],14,-1.0,2.0),o.apron,0,0,0,1.08,1,ZS+.06);
 if(o.backpack){sb(hips,.36,.46,.2,o.backpack,0,.37,-.25,.085);sb(hips,.26,.18,.07,o.backpack,0,.27,-.365,.033);for(const s of [-1,1]){mesh(F,lathe('st'+s,band(.1,.61,.026),3,s*.66-.13,.26),o.backpack,0,0,0,1.08,1,ZS)}}
 if(o.poncho){mesh(hips,lathe('pn',[[.4,-.02],[.385,.06],[.31,.36],[.235,.56],[.12,.655]]),o.poncho,0,0,0,1.06,1,.78);mesh(hips,lathe('pn2',[[.392,.045],[.37,.12]]),o.trim||'#e9dfc6',0,0,0,1.075,1,.79)}
 if(o.scarf){const q=mesh(hips,TORX,o.scarf,0,.655,0,.1,.1,.17);q.rotation.x=Math.PI/2;sb(hips,.085,.24,.035,o.scarf,.05,.52,.165,.015)}
 if(o.bag)sb(hips,.5,.5,.42,o.bag,0,.4,-.37,.05);
 mesh(hips,C20,skin,0,.68,0,.07,.12,.07);mesh(hips,S16,skin,0,.855,0,.168,.195,.178);for(const s of [-1,1]){mesh(F,S8,skin,s*.168,.85,-.005,.028,.045,.035);mesh(F,S8,'#ffffff',s*.062,.878,.148,.032,.037,.02);mesh(hips,S8,'#2a1a14',s*.06,.877,.163,.018,.024,.012);const e=sb(F,.065,.014,.016,hc,s*.063,.932,.158,.006);e.rotation.z=-s*.12}
 mesh(F,S8,skin,0,.84,.182,.024,.026,.024);const mo=mesh(F,TOR3,'#8a3d34',0,.805,.155,.048,.036,.03);mo.rotation.set(.12,0,Math.PI*1.15);
 if(o.hat){mesh(hips,S16,hc,0,.875,-.03,.18,.17,.175);mesh(hips,C20,o.hat,0,.955,0,.34,.022,.36);mesh(hips,C20,'#5a4632',0,.985,0,.188,.045,.2);mesh(hips,DOME,o.hat,0,1.0,0,.184,.16,.196)}
 else if(o.cap){mesh(hips,S16,hc,0,.87,-.03,.178,.155,.172);mesh(hips,DOME,o.cap,0,.925,-.008,.188,.155,.196);const b=mesh(hips,C20,o.cap,0,.935,.165,.145,.018,.135);b.rotation.x=.13;mesh(hips,S8,o.cap,0,1.08,-.008,.018,.012,.018)}
 else{const h=mesh(hips,DOME,hc,0,.892,-.012,.186,.172,.198);h.rotation.x=-.3;mesh(hips,S16,hc,0,.87,-.05,.178,.16,.155);if(o.curly)for(let i=0;i<14;i++){const a=i*2.4,y=1-i/14*.8,q=Math.sqrt(1-y*y*.8);mesh(hips,SPH,hc,Math.cos(a)*q*.15,.93+y*.12,Math.sin(a)*q*.13-.045,.075,.07,.075)}}
 if(o.long){mesh(hips,S16,hc,0,.74,-.1,.17,.2,.09);for(const s of [-1,1])mesh(hips,S16,hc,s*.15,.8,-.05,.05,.15,.08)}
 const hel=new THREE.Group();hips.add(hel);const hm=mesh(hel,S16,o.helmet||'#e8b820',0,.91,-.01,.225,.215,.235);hm.userData.keep=true;const vz=mesh(hel,S16,'#20262e',0,.89,.09,.185,.085,.145);vz.userData.keep=true;hel.visible=false;
 const J=(x,y)=>{const p=new THREE.Group();p.position.set(x,y,0);hips.add(p);return p};
 const leg=x=>{const p=J(x,0),k=new THREE.Group();k.position.y=-.42;p.add(k);p.userData.knee=k;mesh(p,lathe('th',THI,low?8:12),pants,0,0,0,1,1,1.05);mesh(k,lathe('sh',SHI,low?8:12),pants,0,0,0);mesh(k,soft(.15,.12,.3,.058,low?1:2),o.shoes||'#f0f0ee',0,-.39,.055);sb(k,.16,.035,.31,'#3a3a3e',0,-.442,.055,.016);return p},arm=x=>{const p=J(x,.6);mesh(p,lathe('v',SLV,low?8:12),shirt,0,0,0);mesh(p,lathe('r',ARM,low?7:10),skin,0,0,0);mesh(p,S8,skin,0,-.575,.005,.045,.065,.055);mesh(p,S8,skin,-Math.sign(x)*.02,-.555,.05,.018,.035,.02);return p};
 const legL=leg(-.105),legR=leg(.105),armL=arm(-.275),armR=arm(.275);bakeAll(g);return {g,hips,legL,legR,armL,armR,hel,phase:0}}
/* riding: thigh and knee angles for the sitting poses; pedalling follows the crank */
const KN={horse:[-1.0,1.1],tractor:[-1.3,1.15],moto:[-1.32,1.42],vespa:[-1.42,1.5]};
function knees(p,pose,speed,crank){for(const [l,s] of [[p.legL,-1],[p.legR,1]]){const k=l.userData.knee;if(!pose){k.rotation.x=speed>.2?Math.max(0,Math.sin(p.phase+(s<0?-1.2:1.94)))*Math.min(.9,.2+speed*.12):0;continue}
 if(pose.kind!=='bike'){const q=KN[pose.kind]||KN.moto;l.rotation.x=q[0]-pose.lean;l.rotation.z=pose.kind==='horse'?s*.62:0;k.rotation.x=q[1];continue}
 /* two-bone leg from the hip to the pedal; the rider sits .24 behind the crank */
 const a=(crank||0)+(s>0?0:Math.PI),y=.36-.2*Math.cos(a)+.09-.94,z=-.2*Math.sin(a)+.24-.04,d=Math.min(.8,Math.hypot(y,z)),A=.42,B=.4,h=Math.acos(Math.min(1,Math.max(-1,(A*A+d*d-B*B)/(2*A*d)))),e=Math.PI-Math.acos(Math.min(1,Math.max(-1,(A*A+B*B-d*d)/(2*A*B))));l.rotation.x=-Math.atan2(z,-y)-h-pose.lean;k.rotation.x=e}}
/* ---- animals: bodies drawn as a chain of ovals [y, z, half width, half height] with a smooth skin ----
   animal(kind, options) gives {g, legs:[{h,k}], tail, neck}; gait() moves it. kinds: dog, horse, cow, goose, beaver */
function loft(key,secs,seg=low?8:12){const k='O'+key;if(cache.has(k))return cache.get(k);const P=[],I=[],n=secs.length;secs.forEach((q,i)=>{const a=secs[Math.max(0,i-1)],b=secs[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ty=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2,c=Math.cos(t)*q[2],e=Math.sin(t)*q[3];P.push(c+(q[4]||0),q[0]+e*tz,q[1]-e*ty)}});
 for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg;I.push(a,b,a+seg,b,b+seg,a+seg)}const v=P.length/3;P.push(secs[0][4]||0,secs[0][0],secs[0][1],secs[n-1][4]||0,secs[n-1][0],secs[n-1][1]);for(let j=0;j<seg;j++){const j2=(j+1)%seg;I.push(v,j2,j,v+1,(n-1)*seg+j,(n-1)*seg+j2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();cache.set(k,g);return g}
/* rounder ends and softer curves: extra ovals by Catmull-Rom */
const sm=(S,m=low?2:3)=>{const o=[],at=i=>S[Math.max(0,Math.min(S.length-1,i))];for(let i=0;i<S.length-1;i++)for(let k=0;k<m;k++){const t=k/m;o.push([0,1,2,3,4].map(j=>{const a=at(i-1)[j]||0,b=at(i)[j]||0,c=at(i+1)[j]||0,d=at(i+2)[j]||0,v=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);return j===2||j===3?Math.max(.002,v):v}))}o.push(S[S.length-1]);return o};
const L_=(p,key,secs,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,seg)=>mesh(p,loft(key,sm(secs),seg),c,x,y,z,sx,sy,sz);
const joint=(p,x,y,z)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);return q};
const LS=low?6:9;
function animal(kind,o={}){const g=new THREE.Group(),legs=[];let tail=null,neck=null;const eye='#17110d',c=o.color||{dog:'#c98a4b',horse:'#7a4a2a',cow:'#f4f4f0',goose:'#8a7458',beaver:'#6b4426'}[kind];
 const leg=(x,y,z,up,lo,kl,cu,cl,foot)=>{const h=joint(g,x,y,z),k=joint(h,0,-kl,up[up.length-1][1]);L_(h,kind+'u'+(z>0?'f':'b')+(o.slim?'s':''),up,cu,0,0,0,1,1,1,LS);L_(k,kind+'l'+(z>0?'f':'b')+(o.slim?'s':''),lo,cl,0,0,0,1,1,1,LS);foot(k);legs.push({h,k,back:z<0})};
 if(kind==='dog'){const S=o.slim?.82:1,b=o.belly||'#ecdcc0',dk=o.ears||'#8a5a30',w=o.slim?.6:1;
  L_(g,'dg'+S,[[.52,-.4,.02,.02],[.525,-.36,.08*S,.085],[.51,-.22,.12*S,.135],[.5+.02*(1-w),-.02,.112*S,.135*(.75+.25*w)],[.47,.16,.14*S,.17],[.5,.31,.115*S,.15],[.55,.38,.05,.07]],c);
  L_(g,'db'+S,[[.44,-.12,.03,.02],[.41,0,.075*S,.075],[.38,.18,.095*S,.095],[.44,.33,.08*S,.11],[.52,.385,.03,.05]],b);
  neck=joint(g,0,.55,.3);L_(neck,'dn'+S,[[-.08,-.06,.1*S,.12],[.06,.06,.088*S,.1],[.2,.15,.075*S,.08]],c,0,0,0,1,1,1);const co=mesh(neck,TORX,o.collar||'#c4242b',0,.09,.075,.094*S,.105,.13);co.rotation.x=Math.PI/2-.75;
  const h=joint(neck,0,.23,.17),F=fine(h,40);L_(h,'dh',[[.01,-.12,.02,.02],[.02,-.09,.075,.075],[.025,0,.1,.1],[.01,.08,.078,.078],[-.025,.13,.052,.048],[-.035,.21,.045,.04],[-.035,.255,.02,.02]],c);L_(h,'dm',[[-.055,.08,.03,.02],[-.055,.14,.05,.036],[-.055,.21,.046,.034],[-.045,.255,.02,.018]],b);
  mesh(h,S8,'#1c1512',0,-.012,.258,.027,.021,.02);for(const s of [-1,1]){mesh(h,S8,eye,s*.055,.052,.078,.021,.024,.017);mesh(F,S8,'#ffffff',s*.052,.061,.0945,.006,.006,.004);if(o.up)L_(h,'du',[[.06,-.02,.035,.018],[.13,-.03,.028,.014],[.19,-.03,.005,.005]],dk,s*.06,0,0,1,1,1,6);else{const e=L_(h,'de',[[.075,-.02,.02,.02],[.05,-.015,.016,.045],[-.02,.0,.015,.05],[-.085,.01,.008,.02]],dk,s*.095,0,0,1,1,1,7);e.rotation.z=s*.22}}
  if(o.tongue!==false)mesh(F,soft(.034,.012,.07,.006,1),'#d8707a',0,-.088,.215).rotation.x=.35;
  for(const x of [-1,1]){const X=x*.085*S,ft=k=>mesh(k,S8,b,0,-.165,.03,.045,.035,.062);leg(X,.42,.22,[[.06,0,.03,.03],[0,0,.05,.065],[-.1,-.005,.037,.042],[-.21,-.01,.03,.032]],[[.02,0,.026,.028],[-.09,0,.025,.026],[-.17,.005,.028,.03]],.2,c,c,ft);leg(X,.44,-.24,[[.07,0,.03,.04],[0,0,.058,.095],[-.11,.02,.045,.062],[-.22,-.02,.03,.034]],[[.02,0,.028,.03],[-.09,-.012,.024,.026],[-.18,0,.028,.03]],.22,c,c,ft)}
  tail=joint(g,0,.58,-.37);L_(tail,'dt'+S,[[-.02,.03,.03,.03],[.03,-.06,.034,.034],[.13,-.13,.03,.032],[.25,-.13,.02,.022],[.31,-.09,.006,.006]],c,0,0,0,1,1,1,7)}
 else if(kind==='horse'){const m=o.mane||'#221610',hoof='#2c2622',lo=o.socks||c;
  L_(g,'hb',[[1.3,-.9,.03,.04],[1.29,-.83,.17,.2],[1.26,-.6,.285,.33],[1.21,-.28,.29,.325],[1.17,.05,.3,.345],[1.18,.36,.28,.36],[1.22,.6,.225,.31],[1.26,.75,.11,.17],[1.27,.79,.02,.03]],c);
  neck=joint(g,0,1.36,.5);L_(neck,'hn',[[-.18,-.12,.15,.26],[.08,.1,.15,.27],[.36,.27,.105,.185],[.6,.41,.082,.13],[.72,.47,.05,.07]],c);
  L_(neck,'hm',[[.12,-.16,.025,.08],[.3,-.02,.034,.13],[.5,.12,.036,.13],[.68,.26,.036,.12],[.79,.38,.03,.07],[.78,.48,.012,.03]],m,0,0,0,1,1,1,7);
  L_(neck,'hh',[[.77,.34,.03,.03],[.75,.4,.085,.1],[.66,.5,.1,.135],[.52,.61,.08,.105],[.37,.72,.062,.075],[.27,.79,.068,.072],[.235,.825,.035,.035]],c);const F=fine(neck,60);
  if(o.blaze)L_(neck,'hz',[[.78,.55,.012,.01],[.65,.62,.028,.02],[.45,.745,.022,.014],[.33,.82,.02,.012]],'#f2ede0',0,.0,-.018,1,1,1,6);
  for(const s of [-1,1]){L_(neck,'he',[[.76,.41,.03,.025],[.86,.41,.03,.02],[.95,.44,.004,.004]],c,s*.055,0,0,1,1,1,6);mesh(neck,S8,eye,s*.088,.67,.535,.017,.026,.026);mesh(F,S8,'#2a1a14',s*.042,.285,.835,.014,.018,.012)}
  L_(neck,'hf',[[.84,.4,.03,.02],[.79,.5,.045,.022],[.7,.575,.02,.01]],m,0,0,0,1,1,1,6);
  if(o.tack!==false){const d='#3a2418',B=fine(g,60);for(const s of [-1,1]){tube(F,[s*.1,.73,.42],[s*.075,.36,.72],.011,d);tube(F,[s*.075,.36,.72],[s*.12,.34,.0],.009,d)}const nb=mesh(F,TORX,d,0,.42,.685,.074,.09,.12);nb.rotation.x=.95;
   L_(g,'hp',[[1.37,-.42,.06,.04],[1.35,-.38,.285,.235],[1.32,-.05,.305,.265],[1.31,.26,.29,.265],[1.33,.31,.06,.04]],o.blanket||'#8a2f2a');L_(g,'hs',[[1.52,-.34,.06,.03],[1.535,-.27,.235,.1],[1.5,-.05,.245,.115],[1.52,.17,.215,.1],[1.55,.24,.05,.03]],o.saddle||'#e9dcc0');
   for(const s of [-1,1]){tube(B,[s*.3,1.38,.02],[s*.4,.9,.08],.013,d);const t=mesh(B,TORX,'#b8bcc0',s*.405,.83,.085,.02,.065,.065);t.rotation.y=Math.PI/2}}
  for(const x of [-1,1]){const X=x*.165,ft=k=>{mesh(k,C8,hoof,0,-.47,.025,.062,.09,.068)};leg(X,1.02,.5,[[.12,0,.05,.09],[0,0,.088,.13],[-.2,.0,.062,.08],[-.42,.0,.05,.055]],[[.03,0,.052,.055],[-.1,-.005,.036,.042],[-.33,-.005,.036,.042],[-.44,.015,.048,.052]],.42,c,lo,ft);
   leg(X,1.08,-.62,[[.14,0,.06,.12],[0,.0,.115,.2],[-.22,.02,.078,.12],[-.48,-.07,.052,.065]],[[.03,0,.05,.062],[-.1,.0,.04,.048],[-.33,.015,.038,.044],[-.44,.035,.048,.052]],.48,c,lo,ft)}
  tail=joint(g,0,1.42,-.84);L_(tail,'ht',[[.02,.04,.045,.045],[-.05,-.07,.06,.06],[-.35,-.16,.085,.075],[-.7,-.15,.07,.06],[-.92,-.11,.012,.012]],m,0,0,0,1,1,1,8)}
 else if(kind==='cow'){const b=o.belly||c,pt=o.spots;
  L_(g,'cb',[[1.16,-.92,.04,.05],[1.15,-.86,.24,.24],[1.08,-.6,.33,.36],[1.02,-.2,.37,.41],[1.02,.2,.36,.41],[1.06,.55,.29,.36],[1.12,.76,.17,.24],[1.14,.83,.03,.05]],c);if(b!==c)L_(g,'cu',[[.76,-.6,.05,.03],[.72,-.3,.2,.12],[.7,.1,.21,.12],[.78,.5,.12,.1],[.85,.65,.03,.03]],b);
  neck=joint(g,0,1.18,.66);L_(neck,'cn',[[-.12,-.1,.17,.25],[.02,.16,.135,.2],[.14,.32,.11,.14],[.17,.36,.05,.07]],c);L_(neck,'ch',[[.3,.24,.04,.04],[.27,.3,.125,.115],[.17,.42,.13,.135],[.03,.57,.095,.1],[-.07,.68,.09,.082],[-.1,.72,.05,.045]],c);L_(neck,'cz',[[-.01,.63,.07,.06],[-.07,.69,.097,.085],[-.11,.735,.05,.045]],o.nose||'#d9a596');const F=fine(neck,60);
  for(const s of [-1,1]){mesh(neck,S8,eye,s*.115,.2,.44,.018,.026,.026);mesh(F,S8,'#5a332c',s*.045,-.055,.758,.016,.014,.01);const e=mesh(neck,S8,c,s*.2,.22,.32,.1,.045,.03);e.rotation.z=-s*.25;
   if(o.horns){const l=o.horns;L_(neck,'cq'+s,[[.3,.32,.04,.04,s*.07],[.33,.31,.037,.037,s*.24],[.4,.32,.03,.03,s*.42],[.58,.36,.018,.018,s*.55],[.7,.4,.004,.004,s*.56]].map(q=>q.slice()),'#e9dfc6',0,0,0,l,1,1,7)}}
  if(pt)[[.24,1.2,.3,.16,.2,.26],[-.26,1.12,-.1,.13,.24,.3],[.27,1.05,-.5,.1,.2,.22],[-.2,1.25,.42,.14,.16,.2],[0,1.36,-.35,.2,.07,.26]].forEach(([x,y,z,a,d,e])=>mesh(g,S16,pt,x,y,z,a,d,e));if(o.udder!==false)mesh(g,S16,'#e0ab9c',0,.67,-.5,.15,.12,.17);
  for(const x of [-1,1]){const X=x*.2,cl=o.socks||c,ft=k=>mesh(k,C8,'#2f2823',0,-.36,.02,.062,.08,.07);leg(X,.84,.48,[[.1,0,.06,.1],[0,0,.095,.13],[-.18,0,.066,.075],[-.36,0,.054,.058]],[[.03,0,.054,.058],[-.1,0,.042,.045],[-.26,0,.042,.045],[-.34,.01,.054,.058]],.36,c,cl,ft);leg(X,.9,-.62,[[.12,0,.07,.12],[0,0,.115,.19],[-.2,.02,.075,.1],[-.42,-.05,.055,.065]],[[.03,0,.054,.062],[-.1,.0,.044,.05],[-.26,.01,.044,.048],[-.34,.02,.054,.058]],.42,c,cl,ft)}
  tail=joint(g,0,1.3,-.88);L_(tail,'ct',[[.02,.03,.035,.035],[-.05,-.045,.028,.028],[-.4,-.06,.018,.018],[-.62,-.05,.016,.016]],c,0,0,0,1,1,1,6);mesh(tail,S8,pt||'#3a2a20',0,-.7,-.05,.045,.12,.045)}
 else if(kind==='goose'){L_(g,'gb',[[.5,-.5,.02,.01],[.45,-.4,.1,.05],[.4,-.2,.185,.16],[.38,.05,.21,.2],[.42,.26,.15,.16],[.48,.36,.05,.06]],c);L_(g,'gl',[[.3,-.36,.05,.03],[.27,-.12,.14,.09],[.29,.12,.15,.11],[.39,.32,.08,.09]],'#ece5d6');for(const s of [-1,1])L_(g,'gw',[[.46,-.46,.012,.02],[.45,-.24,.03,.09],[.42,.02,.036,.13],[.43,.2,.015,.05]],'#6f5c44',s*.18,0,0,1,1,1,7);
  neck=joint(g,0,.46,.28);L_(neck,'gn',[[-.06,-.06,.08,.09],[.08,.06,.05,.055],[.28,.09,.036,.038],[.46,.07,.036,.036],[.55,.11,.03,.03]],'#17181a',0,0,0,1,1,1,8);mesh(neck,S16,'#17181a',0,.55,.13,.055,.055,.08);L_(neck,'gk',[[.55,.18,.03,.026],[.54,.25,.022,.014],[.535,.285,.008,.006]],'#17181a',0,0,0,1,1,1,6);for(const s of [-1,1]){mesh(neck,S8,'#f4f4f0',s*.034,.535,.115,.026,.038,.034);mesh(neck,S8,eye,s*.05,.57,.155,.007,.008,.008)}
  for(const x of [-1,1]){const h=joint(g,x*.075,.24,0),k=joint(h,0,-.12,0);tube(h,[0,.02,0],[0,-.12,0],.018,'#26282a');tube(k,[0,.02,0],[0,-.11,0],.014,'#26282a');sb(k,.09,.02,.13,'#26282a',0,-.112,.035);legs.push({h,k,back:false})}}
 else if(kind==='beaver'){L_(g,'bb',[[.2,-.42,.05,.05],[.27,-.3,.22,.19],[.31,-.08,.26,.26],[.33,.14,.22,.23],[.38,.32,.15,.17],[.4,.38,.1,.11]],c);L_(g,'bh',[[.45,.22,.06,.07],[.47,.32,.14,.14],[.46,.44,.13,.125],[.42,.54,.09,.08],[.41,.575,.03,.03]],c);mesh(g,S8,'#1d1512',0,.46,.585,.036,.028,.022);bx1(g,.055,.06,.014,'#f3e2b0',0,.345,.565);for(const s of [-1,1]){mesh(g,S8,eye,s*.095,.51,.5,.016,.019,.014);mesh(g,S8,'#4a2e1a',s*.13,.57,.34,.035,.04,.02);const h=joint(g,s*.15,.2,.2);mesh(h,S16,'#4a2e1a',0,-.09,.02,.065,.13,.1);mesh(g,S16,'#4a2e1a',s*.17,.06,-.2,.07,.06,.13);legs.push({h,k:h,back:false})}
  tail=joint(g,0,.16,-.4);L_(tail,'bt',[[0,.06,.05,.045],[-.03,-.1,.1,.03],[-.07,-.34,.15,.022],[-.1,-.56,.12,.018],[-.11,-.66,.03,.01]],'#33261e')}
 bakeAll(g);return {g,legs,tail,neck,kind,phase:o.phase||0}}
const bx1=(p,w,h,d,c,x,y,z)=>mesh(p,BOX1(w,h,d),c,x,y,z);
/* walk, trot, gallop: speed in m/s; k is the length of the stride */
const STEP={dog:[5,2.1,.62],horse:[3.4,.78,.62],cow:[2.6,2.4,.45],goose:[6,6,.5],beaver:[6,6,.4]};
function gait(a,dt,speed,time=0){const q=STEP[a.kind]||STEP.dog,v=Math.abs(speed),go=v>.15,run=a.kind==='horse'?v>7:a.kind==='dog'&&v>5;a.phase+=go?dt*(q[0]+q[1]*v):0;const amp=go?Math.min(q[2]*1.35,q[2]*.5+v*(a.kind==='horse'?.055:.09)):0;a.amp=(a.amp||0)+(amp-(a.amp||0))*Math.min(1,dt*8||1);
 a.legs.forEach((l,i)=>{const two=a.legs.length===2,off=two?i*Math.PI:run?(l.back?Math.PI*.95:0)+(i>1?.55:0):(i===0||i===3?0:Math.PI),s=Math.sin(a.phase+off),lift=Math.max(0,Math.cos(a.phase+off));l.h.rotation.x=-s*a.amp;if(l.k!==l.h)l.k.rotation.x=(l.back?1:1)*lift*a.amp*(l.back?1.1:1.5)});
 if(a.neck&&a.kind!=='goose')a.neck.rotation.x=(a.graze||0)*(a.kind==='horse'?1.25:1.05)+(go?Math.sin(a.phase*(run?1:2))*a.amp*.09:Math.sin(time*.9+a.phase)*.02);if(a.neck&&a.kind==='goose')a.neck.rotation.x=a.graze||0;if(a.tail&&a.kind!=='dog')a.tail.rotation.z=Math.sin(time*1.7+a.phase*.3)*.14;return run?Math.abs(Math.sin(a.phase))*a.amp*.12:0}
return {sb,person,vehicle,knees,animal,gait}}
