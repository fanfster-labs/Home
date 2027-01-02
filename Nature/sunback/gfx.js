/* The house look for 3D games: the graphics of the city games and Countryball Hotel in one file, to copy into a new game.
   Fine relief and roughness on surfaces, a noise-cloud sky in HDR that also lights the scene, mirrors in the water, lamps at night,
   and the picture after the scene is drawn: soft contact shade, bloom, light in the air and colour grading. Plus particles.
   Levels: high, medium (phones start here) and low, which draws plainly. In 'auto' the game steps down by itself when it runs slowly.
   Write THREE.MeshLambertMaterial as ever, with the THREE exported here; it becomes a rough standard material. gfx:{detail,relief} tunes it. */
import * as T0 from 'three';
/* Sunback: the camera is 5 cm above the lawn, so grain, contact shade, shadows, particles and mirrors are set for centimetres instead of streets,
   and light.set takes the direction of the sun from the game. */
/* change this for every game: all games share the storage of one site */
const KEY='sunback-gfx';
const LOW=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ================= Levels ================= */
const STEPS=[{n:'high',k:1},{n:'high',k:.8},{n:'medium',k:1},{n:'medium',k:.78},{n:'low',k:1}];
const LEVEL={
 high:{dpr:1.75,samples:4,post:true,refl:.5,every:1,far:700,march:16,shaft:20,half:2,bloom:5,ao:14,env:10},
 medium:{dpr:1.35,samples:4,post:true,refl:.34,every:2,far:260,march:0,shaft:12,half:3,bloom:4,ao:8,env:4},
 low:{dpr:LOW?1.35:1.5,samples:0,post:false,refl:0,every:1,far:0,march:0,shaft:0,half:2,bloom:0,ao:0,env:2}};
let choice=get(KEY);if(!Object.hasOwn(LEVEL,choice||''))choice='auto';
/* what the automatic mode learned about this device holds for a week */
let step=LOW?2:0;{const m=/^(\d):(\d+)$/.exec(get(KEY+'-auto')||'');if(m&&Date.now()-m[2]<6048e5)step=clamp(+m[1],step,4)}
const stepOf=()=>choice==='auto'?STEPS[step]:STEPS.find(s=>s.n===choice);
export const PLAIN=stepOf().n==='low';/* decided once: the kind of material cannot change while playing */

/* ================= Procedural noise: one tile, xy = slope, z = fine, w = broad ================= */
function noiseTile(){const S=256,seed=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 const layer=(f,o)=>{const g=new Float32Array(f*f);for(let i=0;i<f*f;i++)g[i]=seed(i+o*7919);return (x,y)=>{const u=x/S*f,v=y/S*f,i=Math.floor(u),j=Math.floor(v),s=t=>t*t*t*(t*(t*6-15)+10),a=s(u-i),b=s(v-j),q=(p,r)=>g[((j+r)%f)*f+(i+p)%f];return (q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b}};
 const fbm=(f0,n,o)=>{const L=[];for(let k=0;k<n;k++)L.push([layer(f0<<k,o+k),.5**k]);const out=new Float32Array(S*S);let a=1e9,b=-1e9;for(let y=0;y<S;y++)for(let x=0;x<S;x++){let v=0;for(const [l,w] of L)v+=l(x,y)*w;out[y*S+x]=v;a=Math.min(a,v);b=Math.max(b,v)}return out.map(v=>(v-a)/(b-a))};
 const fine=fbm(16,4,1),broad=fbm(4,5,9),d=new Uint8Array(S*S*4),at=(x,y)=>fine[((y+S)%S)*S+(x+S)%S];
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x,nx=(at(x-1,y)-at(x+1,y))*2.6,ny=(at(x,y-1)-at(x,y+1))*2.6;d[k*4]=clamp(127.5+nx*127.5,0,255);d[k*4+1]=clamp(127.5+ny*127.5,0,255);d[k*4+2]=fine[k]*255;d[k*4+3]=broad[k]*255}
 const t=new T0.DataTexture(d,S,S,T0.RGBAFormat);t.wrapS=t.wrapT=T0.RepeatWrapping;t.magFilter=T0.LinearFilter;t.minFilter=T0.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
const dark=new T0.DataTexture(new Uint8Array([0,0,0,255]),1,1);dark.needsUpdate=true;
/* uniforms that all surfaces share. gLamp: where lamps stand (see setLamps) */
const LAMPS=14;
export const U={gNoise:{value:noiseTile()},gTime:{value:0},gRefl:{value:dark},gReflM:{value:new T0.Matrix4()},gReflY:{value:-1e4},gLamp:{value:Array.from({length:LAMPS},()=>new T0.Vector3(0,-1e4,0))},gLampK:{value:0}};

/* a normal map (rg) with roughness (b), worked out from a picture: bright = high; gloss is an optional canvas whose white parts are smooth, like glass */
export function relief(src,o={}){if(PLAIN)return null;const W=Math.min(o.size||256,src.width),H=Math.min(o.size||256,src.height),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,W,H);const im=g.getImageData(0,0,W,H),p=im.data,h=new Float32Array(W*H);for(let i=0;i<h.length;i++)h[i]=(p[i*4]*.3+p[i*4+1]*.59+p[i*4+2]*.11)/255;
 let q=null;if(o.gloss){g.drawImage(o.gloss,0,0,W,H);q=g.getImageData(0,0,W,H).data}const k=(o.depth??1)*2.2,ro=o.rough??.88;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,G=q?q[i*4]/255:0,f=1-G,nx=(h[y*W+(x+W-1)%W]-h[y*W+(x+1)%W])*k*f,ny=(h[((y+1)%H)*W+x]-h[((y+H-1)%H)*W+x])*k*f,l=Math.hypot(nx,ny,1);p[i*4]=127.5+nx/l*127.5;p[i*4+1]=127.5+ny/l*127.5;p[i*4+2]=255*clamp((ro+(.5-h[i])*(o.vary??.25))*f+.1*G,.04,1);p[i*4+3]=255}
 g.putImageData(im,0,0);const t=new T0.CanvasTexture(c);t.wrapS=t.wrapT=T0.RepeatWrapping;t.anisotropy=LOW?2:4;return t}

/* ================= Surfaces ================= */
const V_HEAD='#include <common>\nvarying vec3 gP,gN,gW;',V_BODY=`#include <begin_vertex>
gP=position;gN=normal;
#ifdef USE_INSTANCING
gW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
gW=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`;
const F_HEAD=`#include <common>
varying vec3 gP,gN,gW;uniform sampler2D gNoise;uniform vec3 gLamp[LAMPS];uniform float gLampK;`;
const F_SURF=`
#ifdef GFX_DETAIL
 {vec3 a=abs(gN);bool top=a.y>.6,sx=a.x>a.z;vec2 q=top?gP.xz:sx?gP.zy:gP.xy;
 vec4 m=texture2D(gNoise,q*.31*GFX_GRAIN),l=texture2D(gNoise,q*.043*GFX_GRAIN);
 diffuseColor.rgb*=1.+GFX_DETAIL*((m.z-.5)*.2+(l.w-.5)*.28);
 roughnessFactor=clamp(roughnessFactor+GFX_DETAIL*(m.w-.5)*.35,.05,1.);
 vec2 s=(m.xy-.5)*GFX_DETAIL*.6;vec3 t=top?vec3(s.x,0.,s.y):sx?vec3(0.,s.y,s.x):vec3(s,0.);normal=normalize(normal+(viewMatrix*vec4(t,0.)).xyz);}
#endif
`;
/* lamps that light what is around them without a real light for each. For lit rooms see F_LIGHT in Countryballs/countryball-hotel/gfx.js */
const F_LIGHT=`#include <aomap_fragment>
 if(gLampK>.02){vec3 n=inverseTransformDirection(normal,viewMatrix);float k=0.;for(int i=0;i<LAMPS;i++){vec3 d=gLamp[i]-gW;float q=dot(d,d);if(q<300.)k+=max(0.,.3+.7*dot(n,d/sqrt(q)))*(1.-q/300.)/(1.+q*.09);}
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.72,.4)*k*gLampK;}
`;
const MAPS=T0.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz;roughnessFactor=mapN.b;mapN.xy=mapN.xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));');
class Surface extends T0.MeshStandardMaterial{
 constructor(p={}){const {gfx,...q}=p;super();this.gfx=gfx||{};if(this.gfx.relief)this.normalMap=this.gfx.relief;
  const d=this.gfx.detail??(q.map||q.vertexColors?.6:0);if(d){this.defines.GFX_DETAIL=d.toFixed(2);this.defines.GFX_GRAIN=(this.gfx.grain??7).toFixed(1)}this.setValues({roughness:.86,metalness:0,...q})}
 onBeforeCompile(sh){Object.assign(sh.uniforms,U);sh.vertexShader=sh.vertexShader.replace('#include <common>',V_HEAD).replace('#include <begin_vertex>',V_BODY);
  sh.fragmentShader='#define LAMPS '+LAMPS+'\n'+sh.fragmentShader.replace('#include <common>',F_HEAD).replace('#include <normal_fragment_maps>',MAPS+F_SURF).replace('#include <aomap_fragment>',F_LIGHT);if(this.extra)this.extra(sh)}
 customProgramCacheKey(){return 'surface'+(this.extraKey||'')}}
/* polished things: glass and paint */
class Polish extends Surface{constructor(p={}){const {specular,shininess,...q}=p;super({roughness:(shininess||30)>100?.05:.3,metalness:(shininess||30)>100?.1:.12,...q,gfx:{detail:0,...q.gfx}})}}
/* on the low level the options are simply dropped */
const strip=B=>class extends B{constructor(p={}){const {gfx,roughness,metalness,...q}=p;super(q)}};
export const THREE={...T0,MeshLambertMaterial:PLAIN?strip(T0.MeshLambertMaterial):Surface,MeshPhongMaterial:PLAIN?T0.MeshPhongMaterial:Polish};

/* ================= Sky: sun, moon, stars and noise clouds in HDR, or light from above under the sea ================= */
export const skyU={hor:{value:new T0.Color()},zen:{value:new T0.Color()},sunD:{value:new T0.Vector3(0,1,0)},sunC:{value:new T0.Color(1,.95,.85)},glow:{value:1},night:{value:0},cover:{value:0},clouds:{value:1},stars:{value:0},ray:{value:0},gTime:U.gTime,gNoise:U.gNoise};
const SKY_V='varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
const SKY_F=`varying vec3 v;uniform vec3 hor,zen,sunD,sunC;uniform float glow,night,cover,clouds,stars,ray,gTime;uniform sampler2D gNoise;
float dens(vec2 u){return texture2D(gNoise,u*.45).w*.58+texture2D(gNoise,u*1.3+.37).w*.27+texture2D(gNoise,u*2.9).z*.15;}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 d=normalize(v);float y=max(d.y,0.),s=max(dot(d,sunD),0.);vec3 c=mix(hor,zen,pow(y,.42));
 c+=glow*(1.-ray)*sunC*(pow(s,8.)*.07+pow(s,60.)*.3+pow(s,600.)*1.6);
 #ifndef CAPTURE
 if(stars>.01&&d.y>0.){vec3 q=floor(d*190.);float r=h3(q);vec3 f=fract(d*190.)-.5;c+=vec3(1.,.97,.9)*smoothstep(.45,0.,length(f))*step(.988,r)*(.5+.5*sin(gTime*2.+r*900.))*stars*smoothstep(0.,.25,d.y)*2.2;}
 c+=glow*(1.-ray)*sunC*smoothstep(.99955,.9998,s)*18.;float m=dot(d,normalize(vec3(-.35,.5,-.72)));c+=night*(1.-ray)*vec3(.75,.82,1.)*(smoothstep(.9991,.9994,m)*(1.5+texture2D(gNoise,d.xz*9.).w)+pow(max(m,0.),700.)*.35);
 #endif
 if(ray>0.)c+=vec3(.12,.34,.38)*ray*pow(y,1.3)*(.7+.5*sin(atan(d.x,d.z)*14.+gTime*.4)*sin(atan(d.x,d.z)*5.-gTime*.3)+1.6*pow(y,6.));
 if(clouds>.01&&d.y>.015){vec2 u=d.xz/(d.y+.16)*.42+gTime*vec2(.0022,.0012);float n=dens(u),e=mix(.56,.2,cover),k=smoothstep(e,e+.2,n)*smoothstep(.015,.17,d.y)*.95*clouds;
  if(k>.001){float sh=clamp(.55+(n-dens(u+normalize(sunD.xz+.001)*.05))*3.2-(n-e)*.45,0.,1.);vec3 lit=mix(vec3(.05,.06,.1),sunC*1.3+hor*.25,glow)+hor*.2,dk=mix(hor,zen,.35)*mix(.85,.55,cover);
  c=mix(c,mix(dk,lit,sh*(1.-cover*.7))+glow*sunC*pow(s,20.)*.5*(1.-k),k);}}
 #ifdef CAPTURE
 if(d.y<0.)c=mix(hor*.55,hor*vec3(.36,.34,.29),smoothstep(0.,-.25,d.y));c=min(c,vec3(5.));c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.5);
 #endif
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export const skyMat=c=>new T0.ShaderMaterial({uniforms:skyU,side:T0.BackSide,depthWrite:false,fog:false,defines:c?{CAPTURE:''}:{},vertexShader:SKY_V,fragmentShader:SKY_F});

/* ================= Water: small waves, bright ripples, the sun on it and the mirror of what stands around ================= */
export const waterSrc={vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`varying vec3 w;uniform float t,op,sc,li,fd,gReflY,glow;uniform vec3 c,sky,fc,sunD,sunC;uniform sampler2D gRefl,gNoise;uniform mat4 gReflM;
 float n(vec2 p){return sin(p.x+sin(p.y*1.3+t*.7))*sin(p.y*1.1+sin(p.x*.9-t*.5));}
 void main(){vec2 p=w.xz*sc;float a=n(p*1.9+t*.5)+.6*n(p*3.7-t*.6)+.3*n(p*8.1+t);float e=pow(1.-abs(a)*.62,7.);vec3 D=cameraPosition-w;float d=length(D),far=smoothstep(320.,12.,d);vec3 v=D/d;
 vec2 s=texture2D(gNoise,w.xz*.09*(.6+sc)+t*vec2(.018,.011)).xy+texture2D(gNoise,w.zx*.21*(.6+sc)-t*vec2(.026,.016)).xy-1.;vec3 N=normalize(vec3(s.x*.3*far+a*.02,1.,s.y*.3*far));float f=.04+.96*pow(1.-max(dot(v,N),0.),4.);
 vec3 o=c*(.8+a*.1)*li+e*.05*li*mix(.35,1.,far);vec3 m=sky*(.5+.5*li);float on=smoothstep(.6,.2,abs(w.y-gReflY));if(on>0.){vec4 q=gReflM*vec4(w,1.);vec2 u=q.xy/q.w+N.xz*.22;vec2 g=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(1.),vec2(.96),u);m=mix(m,min(texture2D(gRefl,u).rgb,vec3(6.)),on*step(0.,q.w)*g.x*g.y);}
 o=mix(o,m,clamp(f*.9+.05,0.,.9));o+=sunC*glow*pow(max(dot(reflect(-v,N),sunD),0.),260.)*7.;
 o=mix(o,fc,1.-exp(-fd*fd*d*d));gl_FragColor=vec4(o,clamp(op+f*.3,0.,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`};

/* water lies flat; its place is baked into the shape so that the mirror finds it. Put it straight into the scene, never in a moved group */
const waterMats=[];
export function makeWater(x,y,z,w,d,{color='#2F7FA8',opacity=.96,scale=.22}={}){const val=v=>({value:v}),m=new T0.Mesh(new T0.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,0,z),new T0.ShaderMaterial({transparent:true,depthWrite:opacity>.9,uniforms:{t:U.gTime,sky:val(new T0.Color()),li:val(1),c:val(new T0.Color(color)),op:val(opacity),sc:val(scale),fc:val(new T0.Color()),fd:val(0),gReflY:U.gReflY,gRefl:U.gRefl,gReflM:U.gReflM,gNoise:U.gNoise,sunD:skyU.sunD,sunC:skyU.sunC,glow:skyU.glow},...waterSrc}));m.position.y=y;m.renderOrder=2;m.userData.water=1;waterMats.push(m.material);return m}
export const setLamps=list=>U.gLamp.value.forEach((v,i)=>list[i]?v.set(...list[i]):v.set(0,-1e4,0));/* at most 14, the nearest ones */

/* ================= Sun, sky and light by the time of day: 0 day, 1 sunset, 2 night, and everything between ================= */
/* d: direction of the sun, c: its colour, si hi env: strength of sun, sky light and the light of the surroundings, lamp: street lamps */
export const DAY=[{d:[.5,.78,.62],c:'#FFF0D2',si:3.2,hi:.3,env:.55,lamp:0},{d:[-.72,.3,.72],c:'#FFC090',si:3.2,hi:.7,env:.95,top:'#5468B0',hor:'#F8C4A0',lamp:.5},{d:[-.35,.72,.55],c:'#8FA8FF',si:1,hi:2.6,env:1.7,top:'#14204A',hor:'#3A4274',lamp:2.2}];
export function createLight(scene,{reach=60}={}){
 scene.fog=new T0.FogExp2(0xffffff,.0019);const sun=new T0.DirectionalLight(0xffffff,3),hemi=new T0.HemisphereLight(0xffffff,0x999988,.3),c=sun.shadow.camera,V=(x,y,z)=>new T0.Vector3(x,y,z);sun.castShadow=true;sun.shadow.mapSize.set(LOW?2048:4096,LOW?2048:4096);Object.assign(c,{left:-reach,right:reach,top:reach,bottom:-reach,near:80,far:190});sun.shadow.bias=-.00004;sun.shadow.normalBias=.004;
 const sky=new T0.Mesh(new T0.SphereGeometry(900,32,20),skyMat(false));sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sun,sun.target,hemi,sky);const dir=V(0,1,0);
 return {sun,hemi,sky,night:0,
  /* place {id, top, hor, ground, cover 0..1, fog, air 0..1, look:{tint,sat,contrast}}. Call it when the time or the place changes */
  set(tod,place,gfx,sunDir,key=''){const i=Math.min(1,Math.floor(tod)),q=tod-i,f=q*q*(3-2*q),a=DAY[i],b=DAY[i+1],C=(x,y)=>new T0.Color(x).lerp(new T0.Color(y),f),mx=k=>a[k]+(b[k]-a[k])*f,n=clamp(tod-1,0,1),dusk=1-Math.abs(tod-1),P={id:'',top:'#3E9FE8',hor:'#CDEFFB',ground:'#8fae6a',cover:0,fog:.0019,...place},top=C(a.top||P.top,b.top||P.top),hor=C(a.hor||P.hor,b.hor||P.hor),sc=C(a.c,b.c);
   dir.copy(sunDir);dir.y=Math.max(dir.y,.1);dir.normalize();this.night=n;
   skyU.hor.value.copy(hor).lerp(top,.3*(1-n)*(1-dusk)).multiplyScalar(.9);skyU.zen.value.copy(top).multiplyScalar(.78);skyU.sunD.value.copy(sunDir);skyU.sunC.value.copy(sc);skyU.glow.value=1-n;skyU.night.value=skyU.stars.value=n;skyU.cover.value=P.cover;
   scene.fog.color.copy(skyU.hor.value);scene.fog.density=P.fog;sun.color.copy(sc);sun.intensity=mx('si')*(PLAIN?.8:1)*clamp(sunDir.y*6,0,1);hemi.intensity=mx('hi')+(PLAIN?.9:0);hemi.color.copy(top).lerp(new T0.Color('#fff'),.5);hemi.groundColor.set(P.ground).lerp(new T0.Color(n>.5?'#556':'#ddd'),.35);U.gLampK.value=mx('lamp');
   for(const m of waterMats){const u=m.uniforms;u.sky.value.copy(skyU.hor.value).lerp(skyU.zen.value,.35);u.li.value=1-.66*n;u.fc.value.copy(skyU.hor.value);u.fd.value=P.fog}
   gfx.air=(.45+.35*dusk)*(P.air??1);gfx.grade(n,dusk,P.look);gfx.lightFromSky(P.id+key,tod,mx('env'))},
  /* every frame: the shadows cover the surroundings of x,y,z and move in whole points, so that edges do not swim */
  follow(x,y,z,camera){const q=c.right*2/sun.shadow.mapSize.x,X=V(0,1,0).cross(dir).normalize(),Y=dir.clone().cross(X),p=V(x,y,z),a=p.dot(X),b=p.dot(Y);p.addScaledVector(X,Math.round(a/q)*q-a).addScaledVector(Y,Math.round(b/q)*q-b);sun.target.position.copy(p);sun.position.copy(p).addScaledVector(dir,150);sky.position.copy(camera.position)}}}

/* ================= The picture ================= */
const FS_V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
export function createGfx({renderer,scene,camera,sun}){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T0.PCFSoftShadowMap;renderer.toneMapping=T0.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 let S=stepOf(),Q=LEVEL[S.n];
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 const fail=why=>{console.warn('gfx: '+why);put(KEY+'-auto','4:'+Date.now());if(choice!=='auto')put(KEY,'auto');let again=true;try{again=!!sessionStorage.getItem(KEY+'-r');sessionStorage.setItem(KEY+'-r','1')}catch(_){}if(!again)location.reload()};
 if(!PLAIN)renderer.debug.onShaderError=(g,p,vs,fs)=>{console.error('shader: '+(g.getShaderInfoLog(fs)||g.getShaderInfoLog(vs)||g.getProgramInfoLog(p)));fail('a shader does not compile here')};

 /* --- the sky lights the scene --- */
 const envScene=new T0.Scene();let pmrem=null,envRT=null,envKey=null;if(!PLAIN){const m=skyMat(true);envScene.add(new T0.Mesh(new T0.SphereGeometry(50,24,16),m));pmrem=new T0.PMREMGenerator(renderer)}
 function lightFromSky(place,tod,k){if(PLAIN)return;scene.environmentIntensity=k;const key=place+Math.round(tod*Q.env);if(key===envKey)return;envKey=key;const old=envRT;envRT=pmrem.fromScene(envScene,.02,1,100);scene.environment=envRT.texture;if(old)old.dispose()}

 /* --- planar reflection for the nearest pool, lake or sea that is in view --- */
 const reflCam=new T0.PerspectiveCamera(),pl=new T0.Plane(),clip=new T0.Vector4(),fr=new T0.Frustum(),pm=new T0.Matrix4(),v1=new T0.Vector3(),v2=new T0.Vector3(),q4=new T0.Vector4(),hide=[];let waters=[],reflRT=null,frameN=0,lastY=null;
 function mirrorPlane(){pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);let y=null,bd=Q.far;for(const m of waters){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;if(camera.position.y<m.position.y+.004||!fr.intersectsObject(m))continue;const d=Math.hypot(Math.max(b.min.x-camera.position.x,0,camera.position.x-b.max.x),Math.max(b.min.z-camera.position.z,0,camera.position.z-b.max.z),camera.position.y-m.position.y);if(d<bd){bd=d;y=m.position.y}}return y}
 function reflect(){if(!Q.refl||PLAIN||!R){U.gReflY.value=-1e4;return}const y=mirrorPlane();if(y===null){U.gReflY.value=-1e4;U.gRefl.value=dark;lastY=null;return}
  if(frameN%Q.every&&lastY!==null&&Math.abs(lastY-y)<.05)return;lastY=y;
  const w=Math.max(64,Math.round(size.x*Q.refl)),h=Math.max(64,Math.round(size.y*Q.refl));if(!reflRT)reflRT=new T0.WebGLRenderTarget(w,h,{type:T0.HalfFloatType});else if(reflRT.width!==w||reflRT.height!==h)reflRT.setSize(w,h);
  const c=camera.position;reflCam.position.set(c.x,2*y-c.y,c.z);v1.set(0,0,-1).applyQuaternion(camera.quaternion);v1.y=-v1.y;reflCam.up.set(0,1,0).applyQuaternion(camera.quaternion);reflCam.up.y*=-1;reflCam.lookAt(v2.copy(reflCam.position).add(v1));
  /* the mirrored camera sees left and right swapped, so a picture that is moved aside for the panel moves the other way */
  const vw=camera.view;reflCam.view=vw&&vw.enabled?{...vw,offsetX:-vw.offsetX}:null;
  reflCam.near=camera.near;reflCam.far=Q.far;reflCam.fov=camera.fov;reflCam.aspect=camera.aspect;reflCam.updateProjectionMatrix();reflCam.updateMatrixWorld();reflCam.matrixWorldInverse.copy(reflCam.matrixWorld).invert();
  U.gReflM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
  /* cut away what lies under the surface */
  pl.setFromNormalAndCoplanarPoint(v1.set(0,1,0),v2.set(0,y-.002,0)).applyMatrix4(reflCam.matrixWorldInverse);clip.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=reflCam.projectionMatrix,e=P.elements;q4.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q4));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;reflCam.projectionMatrixInverse.copy(P).invert();
  U.gRefl.value=dark;U.gReflY.value=-1e4;const shown=[];for(const o of [...waters,...hide])if(o.visible){o.visible=false;shown.push(o)}
  const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(reflRT);renderer.clear();renderer.render(scene,reflCam);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=au;
  for(const o of shown)o.visible=true;U.gRefl.value=reflRT.texture;U.gReflY.value=y}

 /* --- passes --- */
 const quad=new T0.Mesh(new T0.PlaneGeometry(2,2)),fsS=new T0.Scene(),fsC=new T0.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;fsS.add(quad);
 const pass=(f,u,d={})=>new T0.ShaderMaterial({uniforms:u,defines:d,vertexShader:FS_V,fragmentShader:f,depthTest:false,depthWrite:false});
 const blit=(m,rt)=>{quad.material=m;renderer.setRenderTarget(rt);renderer.render(fsS,fsC)};
 const val=v=>({value:v});let R=null;const size=new T0.Vector2(1,1);
 const sh={d:val(null),c:val(null),inv:val(new T0.Matrix4()),cam:val(new T0.Vector3())};
 const mDown=pass('varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(30.))*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=min(texture2D(t,u+o*px).rgb,vec3(30.));}c/=8.;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(0.,1.,(l-th)/(th*.9))*min(1.,9./max(l,.001));}gl_FragColor=vec4(c,1.);}',{t:val(null),px:val(new T0.Vector2()),th:val(0)});
 const mUp=pass('varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,u+vec2(-2.,0.)*px).rgb+texture2D(t,u+vec2(2.,0.)*px).rgb+texture2D(t,u+vec2(0.,-2.)*px).rgb+texture2D(t,u+vec2(0.,2.)*px).rgb;c+=2.*(texture2D(t,u+vec2(-1.,1.)*px).rgb+texture2D(t,u+px).rgb+texture2D(t,u+vec2(1.,-1.)*px).rgb+texture2D(t,u-px).rgb);gl_FragColor=vec4(c/12.*.85,1.);}',{t:val(null),px:val(new T0.Vector2())});mUp.blending=T0.AdditiveBlending;mUp.transparent=true;
 /* light in the air: rays from the sun over the picture, and on the high level a march through the shadow map */
 const vol={d:sh.d,inv:sh.inv,cam:sh.cam,sp:val(new T0.Vector3()),sunD:skyU.sunD,sunC:skyU.sunC,sm:val(dark),sM:val(new T0.Matrix4()),k:val(new T0.Vector2()),gy:val(0),asp:val(1),gNoise:U.gNoise,gTime:U.gTime};
 const volF=`#include <packing>
 varying vec2 u;uniform sampler2D d,sm,gNoise;uniform mat4 inv,sM;uniform vec3 cam,sp,sunD,sunC;uniform vec2 k;uniform float gy,asp,gTime;${IGN}
 void main(){float j=ign(gl_FragCoord.xy);vec3 o=vec3(0.);
 if(k.x>.001&&sp.z>0.){vec2 dl=(sp.xy-u);float L=length(dl*vec2(asp,1.));vec2 st=dl/float(SHAFT)*min(1.,.75/max(L,.001));vec2 q=u+st*j;float s=0.,w=1.;for(int i=0;i<SHAFT;i++){vec2 e=clamp(q,0.,1.);s+=w*step(.99999,texture2D(d,e).x)*exp(-3.5*length((sp.xy-e)*vec2(asp,1.)));w*=.95;q+=st;}o+=sunC*s/float(SHAFT)*k.x*smoothstep(1.4,.1,L);}
 #if MARCH > 0
 if(k.y>.001){float z=texture2D(d,u).x;vec4 h=inv*vec4(vec3(u,z)*2.-1.,1.);vec3 v=h.xyz/h.w-cam;float l=length(v),e=min(l,26.);v/=l;float s=0.;for(int i=0;i<MARCH;i++){vec3 p=cam+v*e*(float(i)+j)/float(MARCH);vec4 c=sM*vec4(p,1.);vec3 q=c.xyz/c.w;float a=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)a=step(q.z-.002,unpackRGBAToDepth(texture2D(sm,q.xy)));s+=a*exp(-max(p.y-gy,0.)*.05)*(.55+.9*texture2D(gNoise,p.xz*.012+gTime*.004).w);}
 float g=.62,c=dot(v,sunD),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25+.12;o+=sunC*s/float(MARCH)*e/26.*ph*k.y;}
 #endif
 gl_FragColor=vec4(o,1.);}`;
 /* soft shade where things touch: how much of the surroundings of a point is in the way, worked out from the depth picture */
 const aoU={d:sh.d,ip:val(new T0.Matrix4()),px:val(new T0.Vector2()),fs:val(new T0.Vector2()),f:val(1)};
 const aoF=`varying vec2 u;uniform sampler2D d;uniform mat4 ip;uniform vec2 px,fs;uniform float f;
 vec3 P(vec2 q){q=(floor(q*fs)+.5)/fs;vec4 h=ip*vec4(vec3(q,texture2D(d,q).x)*2.-1.,1.);return h.xyz/h.w;}
 void main(){float z=texture2D(d,u).x;if(z>.99999){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec3 p=P(u),a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,e=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
 float D=-p.z,r=min(clamp(D*.022,.35,1.5),.13*D/f),pr=r*f/D,o=0.;vec2 g=mod(floor(gl_FragCoord.xy),4.);float j=(g.x*4.+g.y+.5)/16.;
 for(int i=0;i<AO;i++){float k=(float(i)+j)/float(AO),t=k*18.85+j*6.283;vec2 q=u+vec2(cos(t),sin(t))*vec2(px.x/px.y,1.)*pr*k;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 v=P(q)-p;float l=dot(v,v);o+=max(0.,dot(v,n)-D*.002-.0004)/(l+.02*r)*smoothstep(r*r*2.2,0.,l);}
 o=clamp(1.-o/float(AO)*r*2.3,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(110.,220.,D)),D,0.,1.);}`;
 const abU={t:val(null),px:val(new T0.Vector2())};
 const abF='varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,u).xy;float s=0.,n=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=texture2D(t,u+(vec2(i,j)-2.)*px).xy;float w=max(.001,1.-abs(q.y-c.y)/(c.y*.03+.05));s+=q.x*w;n+=w;}gl_FragColor=vec4(s/n,c.y,0.,1.);}';
 let mVol=null,mAo=null;const mAb=pass(abF,abU);
 const fin={c:sh.c,b:val(dark),l:val(dark),a:val(dark),ak:val(0),bk:val(.55),lpx:val(new T0.Vector2()),tint:val(new T0.Vector3(1,1,1)),sh:val(new T0.Vector3()),grade:val(new T0.Vector3(1.08,1.05,.22)),t:val(0)};
 const finF=`varying vec2 u;uniform sampler2D c,b,l,a;uniform vec3 tint,sh,grade;uniform vec2 lpx;uniform float bk,ak,t;${IGN}
 void main(){vec3 o=texture2D(c,u).rgb;
 if(ak>0.){float k=texture2D(a,u).x;k=mix(k,1.,smoothstep(.9,2.2,max(o.r,max(o.g,o.b))));o*=mix(vec3(1.),vec3(k,k*.985,k*.97+.03),ak);}
 vec3 q=texture2D(l,u+lpx).rgb+texture2D(l,u-lpx).rgb+texture2D(l,u+vec2(lpx.x,-lpx.y)).rgb+texture2D(l,u+vec2(-lpx.x,lpx.y)).rgb;o+=q*.25+texture2D(b,u).rgb*bk;
 gl_FragColor=vec4(max(o,0.),1.);
 #include <tonemapping_fragment>
 vec3 g=gl_FragColor.rgb;float y=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(y),g,grade.y);g+=sh*(1.-smoothstep(0.,.45,y))*(.25+y);g*=mix(vec3(1.),tint,smoothstep(.05,.7,y));g=pow(max(g,0.),vec3(1./2.2));g=mix(g,g*g*(3.-2.*g),grade.x-1.);g=pow(max(g,0.),vec3(2.2));
 vec2 e=(u-.5)*vec2(1.,.9);g*=1.-grade.z*smoothstep(.12,.62,dot(e,e)*1.6);gl_FragColor=vec4(g,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(ign(gl_FragCoord.xy+t)-.5)/255.;}`;
 let mFin=null;const curVP=new T0.Matrix4();
 function free(){if(!R)return;for(const k of [R.main,R.vol,R.ao,R.ab,...R.b])k.dispose();R.main.depthTexture.dispose();R=null}
 function build(){free();if(!Q.post||PLAIN||!hdr)return;const w=size.x,h=size.y,o={type:T0.HalfFloatType,depthBuffer:false};const main=new T0.WebGLRenderTarget(w,h,{type:T0.HalfFloatType,samples:Math.min(Q.samples,renderer.capabilities.maxSamples||0),depthBuffer:true});main.depthTexture=new T0.DepthTexture(w,h,T0.UnsignedIntType);main.depthTexture.minFilter=main.depthTexture.magFilter=T0.NearestFilter;
  const b=[],at=k=>new T0.WebGLRenderTarget(Math.max(2,Math.round(w/k)),Math.max(2,Math.round(h/k)),o);let x=w,y=h;for(let i=0;i<Q.bloom;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);b.push(new T0.WebGLRenderTarget(x,y,o))}R={main,b,vol:at(Q.half),ao:at(2),ab:at(2)};
  for(const m of [mVol,mFin,mAo])if(m)m.dispose();mVol=pass(volF,vol,{SHAFT:Q.shaft,MARCH:Q.march});mAo=pass(aoF,aoU,{AO:Q.ao});mFin=pass(finF,fin);mFin.toneMapped=true}
 function resize(w,h){renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q.dpr)*S.k);renderer.setSize(w,h,false);renderer.getDrawingBufferSize(size);build()}
 function picture(y0){if(!R){renderer.setRenderTarget(null);renderer.render(scene,camera);return}
  renderer.setRenderTarget(R.main);renderer.clear();renderer.render(scene,camera);
  curVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);sh.inv.value.copy(curVP).invert();sh.cam.value.copy(camera.position);sh.c.value=R.main.texture;sh.d.value=R.main.depthTexture;
  aoU.ip.value.copy(camera.projectionMatrixInverse);aoU.px.value.set(1/R.ao.width,1/R.ao.height);aoU.fs.value.copy(size);aoU.f.value=.5*camera.projectionMatrix.elements[5];blit(mAo,R.ao);abU.t.value=R.ao.texture;abU.px.value.set(1/R.ao.width,1/R.ao.height);blit(mAb,R.ab);fin.a.value=R.ab.texture;fin.ak.value=gfx.shade;
  /* light in the air */
  v1.copy(skyU.sunD.value).multiplyScalar(1000).add(camera.position);q4.set(v1.x,v1.y,v1.z,1).applyMatrix4(curVP);vol.sp.value.set(q4.x/q4.w*.5+.5,q4.y/q4.w*.5+.5,q4.w);vol.asp.value=size.x/size.y;const lowSun=1-clamp(skyU.sunD.value.y,0,1),G0=skyU.glow.value*gfx.air;vol.k.value.set(G0*(.2+.8*lowSun)*1.1,sun.shadow.map?G0*(.03+.3*lowSun*lowSun):0);vol.gy.value=y0;if(sun.shadow.map){vol.sm.value=sun.shadow.map.texture;vol.sM.value.copy(sun.shadow.matrix)}
  blit(mVol,R.vol);
  /* bloom: down the chain and up again */
  let src=R.main;R.b.forEach((t,i)=>{mDown.uniforms.t.value=src.texture;mDown.uniforms.px.value.set(1/src.width,1/src.height);mDown.uniforms.th.value=i?0:1.05;blit(mDown,t);src=t});
  const ac=renderer.autoClear;renderer.autoClear=false;for(let i=R.b.length-1;i>0;i--){mUp.uniforms.t.value=R.b[i].texture;mUp.uniforms.px.value.set(.5/R.b[i].width,.5/R.b[i].height);blit(mUp,R.b[i-1])}renderer.autoClear=ac;
  fin.b.value=R.b[0].texture;fin.l.value=R.vol.texture;fin.lpx.value.set(.75/R.vol.width,.75/R.vol.height);fin.t.value=(fin.t.value+1.7)%64;fin.bk.value=.42+.35*skyU.night.value;blit(mFin,null)}
 /* colour grading by hour, with the touch of each place: own {tint:[r,g,b], sat, contrast} */
 function grade(night,dusk,own={}){const mix=(a,b,k)=>a+(b-a)*k,t=fin.tint.value,s=fin.sh.value,c=own.tint||[1,1,1];t.set(1.015,1,.985);s.set(0,0,0);
  t.set(mix(t.x,1.03,dusk),mix(t.y,.99,dusk),mix(t.z,.95,dusk));s.set(mix(s.x,.008,dusk),0,mix(s.z,.012,dusk));t.set(mix(t.x,.96,night),mix(t.y,.985,night),mix(t.z,1.04,night));s.set(mix(s.x,-.006,night),s.y,mix(s.z,.014,night));
  t.x*=c[0];t.y*=c[1];t.z*=c[2];fin.grade.value.set(1+(.26+dusk*.06)*(own.contrast||1),(1.16+dusk*.04)*(own.sat||1),.2+night*.08)}

 /* --- particles: one cloud of soft points for dust in the sun, spray, leaves, fireflies and confetti --- */
 const PN=PLAIN?0:LOW?280:800,fx={list:[],n:PN};let pts=null,pU=null;
 if(PN){const g=new T0.BufferGeometry();const mk=(n,s)=>{const a=new T0.BufferAttribute(new Float32Array(PN*s),s);a.setUsage(T0.DynamicDrawUsage);g.setAttribute(n,a);return a};fx.p=mk('position',3);fx.c=mk('aC',4);fx.s=mk('aS',3);g.setDrawRange(0,0);pU={h:val(600),amb:val(1),fog:val(new T0.Color())};
  pts=new T0.Points(g,new T0.ShaderMaterial({uniforms:pU,transparent:true,depthWrite:false,blending:T0.CustomBlending,blendSrc:T0.OneFactor,blendDst:T0.OneMinusSrcAlphaFactor,
   vertexShader:'attribute vec4 aC;attribute vec3 aS;varying vec4 c;varying vec3 s;uniform float h;void main(){vec4 m=modelViewMatrix*vec4(position,1.);c=aC;s=aS;c.a*=smoothstep(.05,.22,-m.z);gl_PointSize=clamp(aS.x*h/-m.z,1.,220.);gl_Position=projectionMatrix*m;}',
   fragmentShader:'varying vec4 c;varying vec3 s;uniform float amb;void main(){vec2 q=gl_PointCoord*2.-1.;float a;if(s.z>.5){float k=cos(s.z),n=sin(s.z);q=mat2(k,n,-n,k)*q;a=step(abs(q.x),.8)*step(abs(q.y),.42);}else{float r=dot(q,q);a=max(0.,1.-r);a*=a*(s.y>.5?a:1.);}a*=c.a;if(a<.003)discard;gl_FragColor=vec4(c.rgb*a*mix(amb,1.,s.y),a*(1.-s.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);hide.push(pts)}
 const col=new T0.Color();
 /* o: v velocity, life, s0 and s1 size in metres, a opacity, g gravity, drag, glow 0..1 (adds light), flat (a turning leaf or paper), sway */
 function emit(x,y,z,c,o){if(!PN)return;if(fx.list.length>=PN){if(o.weak)return;fx.list.shift()}col.set(c);fx.list.push({x,y,z,vx:o.v?o.v[0]:0,vy:o.v?o.v[1]:0,vz:o.v?o.v[2]:0,r:col.r,g:col.g,b:col.b,t:0,life:o.life||1,s0:o.s0||.3,s1:o.s1??o.s0??.3,a:o.a??.5,gr:o.g||0,dr:o.drag||0,gl:o.glow||0,fl:o.flat?1+Math.random()*5:0,sw:o.sway||0,hi:o.hdr||1,floor:o.floor??-1e9})}
 function particles(dt){if(!pts)return;const L=fx.list,P=fx.p.array,C=fx.c.array,Z=fx.s.array;let k=0;for(let i=0;i<L.length;i++){const q=L[i];q.t+=dt;if(q.t>=q.life)continue;const d=Math.max(0,1-q.dr*dt);q.vx*=d;q.vz*=d;q.vy=q.vy*d-q.gr*dt;q.x+=(q.vx+(q.sw?Math.sin(q.t*2.3+q.fl*3+i)*q.sw:0))*dt;q.y+=q.vy*dt;q.z+=(q.vz+(q.sw?Math.cos(q.t*1.9+q.fl*2+i)*q.sw:0))*dt;if(q.y<q.floor){q.y=q.floor;q.vx=q.vy=q.vz=0;q.sw=0}else if(q.fl)q.fl=1+(q.fl-1+dt*4)%5.2;
   const u=q.t/q.life,a=q.a*Math.min(1,u*8)*(1-u);P[k*3]=q.x;P[k*3+1]=q.y;P[k*3+2]=q.z;C[k*4]=q.r*q.hi;C[k*4+1]=q.g*q.hi;C[k*4+2]=q.b*q.hi;C[k*4+3]=q.gl||q.fl?q.a*Math.min(1,u*8,(1-u)*4):a;Z[k*3]=q.s0+(q.s1-q.s0)*u;Z[k*3+1]=q.gl;Z[k*3+2]=q.fl;L[k++]=q}L.length=k;
  pts.geometry.setDrawRange(0,k);pts.visible=k>0;if(k)for(const [a,n] of [[fx.p,3],[fx.c,4],[fx.s,3]]){a.clearUpdateRanges();a.addUpdateRange(0,k*n);a.needsUpdate=true}pU.h.value=size.y/(2*Math.tan(camera.fov*Math.PI/360));pU.amb.value=.16+.75*(1-skyU.night.value)}


 /* --- once per drawn picture --- */
 let slow=0,ema=16,warm=0,wide=innerWidth,high=innerHeight;
 function change(){S=stepOf();Q=LEVEL[S.n];envKey=null;if(reflRT){reflRT.dispose();reflRT=null;U.gRefl.value=dark;U.gReflY.value=-1e4;lastY=null}resize(wide,high);if(gfx.changed)gfx.changed()}
 /* in auto: fewer than about 27 pictures a second for three seconds means one step down */
 function watch(ms){if(choice!=='auto'||ms>250||document.hidden)return;warm+=ms;if(warm<4000)return;ema+=(ms-ema)*.06;slow=ema>37?slow+ms:0;if(slow>3000&&step<4){step++;put(KEY+'-auto',step+':'+Date.now());slow=0;warm=0;ema=16;change()}}
 function draw(y0=0){if(gfx.skip)return;frameN++;camera.updateMatrixWorld();if(!PLAIN)reflect();picture(y0)}
 const gfx={PLAIN,shade:1,air:1,hide,emit,particles,lightFromSky,grade,draw,watch,fx,
  set waters(v){waters=v;lastY=null},get waters(){return waters},
  resize(w,h){wide=w;high=h;resize(w,h)},get level(){return S.n},get step(){return step},get choice(){return choice},get post(){return !!R},
  /* returns true when the page has to be loaded again for the new surfaces */
  choose(c){choice=c;put(KEY,c);if(c==='auto'){step=LOW?2:0;put(KEY+'-auto','')}change();return (stepOf().n==='low')!==PLAIN}};
 return gfx}
