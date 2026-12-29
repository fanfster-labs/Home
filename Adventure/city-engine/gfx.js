/* Graphics shared by every city: surfaces (procedural noise, normal maps, roughness), a procedural HDR sky that also lights the
   scene, planar reflections, and the picture after the scene is drawn (bloom, volumetric light, motion blur, colour grading), plus particles.
   Levels: high, medium (phones start here) and low, which draws the plain old way. In 'auto' the game steps down by itself when it runs slowly.
   Materials: write THREE.MeshLambertMaterial as ever, in the engine or in a city; the THREE exported here turns it into a rough
   standard material. An extra option gfx:{...} tunes it: detail (0..1, noise on the surface), road, water, relief (texture from G.relief). */
import * as T0 from 'three';
const LOW=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ================= Levels ================= */
const STEPS=[{n:'high',k:1},{n:'high',k:.8},{n:'medium',k:1},{n:'medium',k:.8},{n:'low',k:1}];
const LEVEL={
 high:{dpr:1.75,samples:4,post:true,refl:.5,every:1,far:700,near:600,march:16,shaft:20,half:2,bloom:5,blur:8,env:.2},
 medium:{dpr:1.35,samples:4,post:true,refl:.34,every:2,far:240,near:220,march:0,shaft:12,half:3,bloom:4,blur:5,env:.5},
 low:{dpr:LOW?1.35:1.5,samples:0,post:false,refl:0,every:1,far:0,near:0,march:0,shaft:0,half:2,bloom:0,blur:0,env:1}};
let choice=get('oc-gfx');if(!LEVEL[choice])choice='auto';
/* what the automatic mode learned about this device holds for a week */
let step=LOW?2:0;{const m=/^(\d):(\d+)$/.exec(get('oc-gfx-auto')||'');if(m&&Date.now()-m[2]<6048e5)step=clamp(+m[1],step,4)}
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
/* uniforms that all surfaces share */
const U={gNoise:{value:PLAIN?dark:noiseTile()},gTime:{value:0},gWet:{value:0},gRefl:{value:dark},gReflM:{value:new T0.Matrix4()},gReflY:{value:-1e4},gLamp:{value:Array.from({length:LOW?4:8},()=>new T0.Vector4(0,-1e4,0,0))},gLampK:{value:0}};

/* a normal map (rg) with roughness (b), worked out from a picture: bright = high; gloss is an optional canvas whose white parts are smooth, like glass */
function relief(src,o={}){if(PLAIN)return null;const W=Math.min(o.size||256,src.width),H=Math.min(o.size||256,src.height),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,W,H);const im=g.getImageData(0,0,W,H),p=im.data,h=new Float32Array(W*H);for(let i=0;i<h.length;i++)h[i]=(p[i*4]*.3+p[i*4+1]*.59+p[i*4+2]*.11)/255;
 let q=null;if(o.gloss){g.drawImage(o.gloss,0,0,W,H);q=g.getImageData(0,0,W,H).data}const k=(o.depth??1)*2.2,ro=o.rough??.88;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,G=q?q[i*4]/255:0,f=1-G,nx=(h[y*W+(x+W-1)%W]-h[y*W+(x+1)%W])*k*f,ny=(h[((y+1)%H)*W+x]-h[((y+H-1)%H)*W+x])*k*f,l=Math.hypot(nx,ny,1);p[i*4]=127.5+nx/l*127.5;p[i*4+1]=127.5+ny/l*127.5;p[i*4+2]=255*clamp((ro+(.5-h[i])*(o.vary??.25))*f+.1*G,.04,1);p[i*4+3]=255}
 g.putImageData(im,0,0);const t=new T0.CanvasTexture(c);t.wrapS=t.wrapT=T0.RepeatWrapping;t.anisotropy=LOW?2:4;return t}

/* ================= Surfaces ================= */
const V_HEAD='#include <common>\nvarying vec3 gP,gN,gW;',V_BODY='#include <begin_vertex>\ngP=position;gN=normal;gW=(modelMatrix*vec4(transformed,1.)).xyz;';
const F_HEAD=`#include <common>
varying vec3 gP,gN,gW;uniform sampler2D gNoise,gRefl;uniform float gTime,gWet,gReflY;uniform mat4 gReflM;uniform vec4 gLamp[LAMPS];uniform float gLampK;float gPud=0.,fl0=0.;
vec4 gMirror(vec3 n,float k){vec4 q=gReflM*vec4(gW,1.);vec2 u=q.xy/q.w+n.xz*k;return vec4(min(texture2D(gRefl,u).rgb,vec3(6.)),q.w>0.?1.:0.);}`;
const F_SURF=`
#ifdef GFX_WATER
 {vec2 a=gW.xz*.05,b=gW.zx*.13;vec2 s=(texture2D(gNoise,a+gTime*vec2(.006,.004)).xy+texture2D(gNoise,b-gTime*vec2(.012,.007)).xy-1.);
 float far=smoothstep(400.,20.,length(vViewPosition));gN2=normalize(vec3(s.x*.2*far,1.,s.y*.2*far));normal=normalize((viewMatrix*vec4(gN2,0.)).xyz);roughnessFactor=.07;}
#else
 #ifdef GFX_DETAIL
 {vec3 a=abs(gN);bool top=a.y>.6,sx=a.x>a.z;vec2 q=top?gP.xz:sx?gP.zy:gP.xy;
 vec4 m=texture2D(gNoise,q*.31),l=texture2D(gNoise,q*.043);
 diffuseColor.rgb*=1.+GFX_DETAIL*((m.z-.5)*.22+(l.w-.5)*.3);
 roughnessFactor=clamp(roughnessFactor+GFX_DETAIL*(m.w-.5)*.35,.05,1.);
 vec2 s=(m.xy-.5)*GFX_DETAIL*.7;vec3 t=top?vec3(s.x,0.,s.y):sx?vec3(0.,s.y,s.x):vec3(s,0.);normal=normalize(normal+(viewMatrix*vec4(t,0.)).xyz);}
 #endif
 #ifdef GFX_ROAD
 if(gWet>.01){float f=texture2D(gNoise,gW.xz*.021).w*.75+texture2D(gNoise,gW.xz*.11).w*.25;float fl=smoothstep(.985,.998,gN.y);fl0=fl;gPud=gWet*fl*smoothstep(.5,.64,f);
 float w=gWet*.55+gPud*.45;diffuseColor.rgb*=1.-.45*w;roughnessFactor=mix(roughnessFactor,.36,gWet*.65*fl);roughnessFactor=mix(roughnessFactor,.05,gPud);
 vec2 r=(texture2D(gNoise,gW.xz*.45+gTime*vec2(.09,.05)).xy-.5)*.05*gWet;gN2=normalize(vec3(r.x,1.,r.y));normal=normalize(mix(normal,(viewMatrix*vec4(gN2,0.)).xyz,gPud));}
 #endif
#endif
`;
const F_OUT=`
 /* the street lamps nearby light what is under them */
 if(gLampK>.02){float L=0.;vec3 n=normal;for(int i=0;i<LAMPS;i++){vec3 d=gLamp[i].xyz-gW;float q=dot(d,d);if(q<520.){vec3 e=d/sqrt(q);L+=gLamp[i].w*max(0.,.25+.75*dot(n,(viewMatrix*vec4(e,0.)).xyz))*smoothstep(.12,.75,e.y)*(1.-q/520.)/(1.+q*.028);}}outgoingLight+=diffuseColor.rgb*vec3(1.,.74,.42)*L*gLampK;}
#ifdef GFX_WATER
 {float on=smoothstep(.6,.2,abs(gW.y-gReflY));if(on>0.){vec4 r=gMirror(gN2,.35);float c=max(dot(normalize(vViewPosition),normal),0.);outgoingLight=mix(outgoingLight,r.rgb,on*r.a*(.12+.8*pow(1.-c,3.)));}}
#endif
#ifdef GFX_ROAD
 {float on=smoothstep(.9,.25,abs(gW.y-gReflY));if(gWet>.01&&on>0.){vec4 r=gMirror(gN2,.5);float c=max(dot(normalize(vViewPosition),normal),0.);outgoingLight=mix(outgoingLight,r.rgb,on*r.a*gWet*fl0*(.1+.9*gPud)*(.14+.7*pow(1.-c,3.)));}}
#endif
#include <opaque_fragment>`;
const MAPS=T0.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz;roughnessFactor=mapN.b;mapN.xy=mapN.xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));');
class Surface extends T0.MeshStandardMaterial{
 constructor(p={}){const {gfx,...q}=p,o={roughness:.86,metalness:0,...q};super();this.tune(gfx||{},o);this.setValues(o)}
 tune(g,o={}){this.gfx={...this.gfx,...g};const q=this.gfx,D=this.defines;if(q.relief){this.normalMap=q.relief;this.normalScale.setScalar(q.normal??1)}
  const d=q.detail??(o.map||o.vertexColors?.6:0);if(q.water)D.GFX_WATER='';else{if(d)D.GFX_DETAIL=d.toFixed(2);if(q.road)D.GFX_ROAD=''}this.needsUpdate=true;return this}
 copy(m){super.copy(m);this.gfx={...m.gfx};this.defines={...m.defines};this.extra=m.extra;this.extraKey=m.extraKey;return this}
 onBeforeCompile(sh){Object.assign(sh.uniforms,U);sh.vertexShader=sh.vertexShader.replace('#include <common>',V_HEAD).replace('#include <begin_vertex>',V_BODY);
  sh.fragmentShader='#define LAMPS '+U.gLamp.value.length+'\n'+sh.fragmentShader.replace('#include <common>',F_HEAD+'\nvec3 gN2=vec3(0.,1.,0.);').replace('#include <normal_fragment_maps>',MAPS+F_SURF).replace('#include <opaque_fragment>',F_OUT);if(this.extra)this.extra(sh)}
 customProgramCacheKey(){return 'surface'+(this.extraKey||'')}}
/* polished things: paint and window glass of the vehicles */
class Polish extends Surface{constructor(p={}){const {specular,shininess,...q}=p;super({roughness:(shininess||30)>100?.05:.3,metalness:(shininess||30)>100?.1:.12,...q,gfx:{detail:0,...q.gfx}})}}
/* on the low level the options are simply dropped */
const strip=B=>class extends B{constructor(p={}){const {gfx,roughness,metalness,...q}=p;super(q)}tune(){return this}};
export const THREE={...T0,MeshLambertMaterial:PLAIN?strip(T0.MeshLambertMaterial):Surface,MeshPhongMaterial:PLAIN?T0.MeshPhongMaterial:Polish};

/* ================= Sky: scattering colours from the engine, sun, moon and noise clouds in HDR ================= */
const SKY_V='varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_F=`varying vec3 v;uniform vec3 hor,zen,sunD,sunC;uniform float glow,night,cover,gTime;uniform sampler2D gNoise;
float dens(vec2 u){return texture2D(gNoise,u*.45).w*.58+texture2D(gNoise,u*1.3+.37).w*.27+texture2D(gNoise,u*2.9).z*.15;}
void main(){vec3 d=normalize(v);float y=max(d.y,0.),s=max(dot(d,sunD),0.);vec3 c=mix(hor,zen,pow(y,.42));
 c+=glow*sunC*(pow(s,8.)*.07+pow(s,60.)*.3+pow(s,600.)*1.6);
 vec3 mD=normalize(vec3(.33,.62,-.71));float m=dot(d,mD);
 #ifndef CAPTURE
 c+=glow*sunC*smoothstep(.99985,.99995,s)*26.;float disc=smoothstep(.99955,.9997,m);c+=night*(1.-cover)*(vec3(.75,.82,1.)*(disc*(1.6+texture2D(gNoise,d.xz*9.).w)+pow(max(m,0.),900.)*.35));
 #endif
 if(d.y>.015){vec2 u=d.xz/(d.y+.16)*.42+gTime*vec2(.0011,.0006);float n=dens(u),e=mix(.56,.2,cover),k=smoothstep(e,e+.24,n)*smoothstep(.015,.17,d.y)*.93;
  if(k>.001){float sh=clamp(.55+(n-dens(u+normalize(sunD.xz+.001)*.05))*3.2-(n-e)*.45,0.,1.);vec3 lit=mix(vec3(.05,.06,.1),sunC*1.25+hor*.25,glow)+hor*.2,dk=mix(hor,zen,.35)*mix(.75,.55,cover);
  c=mix(c,mix(dk,lit,sh*(1.-cover*.7))+glow*sunC*pow(s,20.)*.5*(1.-k),k);}}
 #ifdef CAPTURE
 if(d.y<0.)c=mix(hor*.55,hor*vec3(.36,.34,.29),smoothstep(0.,-.25,d.y));c=min(c,vec3(5.));c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.5);
 #endif
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

/* ================= The picture ================= */
const FS_V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
export function createGfx({renderer,scene,camera,sun,TEST}){
 let S=stepOf(),Q=LEVEL[S.n];const gl=renderer.getContext();
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 const fail=why=>{console.warn('gfx: '+why);put('oc-gfx-auto','4:'+Date.now());if(choice!=='auto')put('oc-gfx','auto');let again=true;try{again=!!sessionStorage.getItem('oc-gfx-r');sessionStorage.setItem('oc-gfx-r','1')}catch(_){}if(!again&&!TEST)location.reload()};
 if(!PLAIN){renderer.debug.onShaderError=(g,p,vs,fs)=>{console.error('shader: '+(g.getShaderInfoLog(fs)||g.getShaderInfoLog(vs)||g.getProgramInfoLog(p)));fail('a shader does not compile here')};
  renderer.domElement.addEventListener('webglcontextlost',()=>fail('context lost'))}

 /* --- sky --- */
 const skyU={hor:{value:new T0.Color()},zen:{value:new T0.Color()},sunD:{value:new T0.Vector3(0,1,0)},sunC:{value:new T0.Color(1,.95,.85)},glow:{value:1},night:{value:0},cover:{value:0},gTime:U.gTime,gNoise:U.gNoise};
 const skyMat=c=>new T0.ShaderMaterial({uniforms:skyU,side:T0.BackSide,depthWrite:false,fog:false,toneMapped:false,defines:c?{CAPTURE:''}:{},vertexShader:SKY_V,fragmentShader:SKY_F});
 const sky=PLAIN?null:new T0.Mesh(new T0.SphereGeometry(6000,32,20),skyMat(false));if(sky){sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)}
 const envScene=new T0.Scene();let pmrem=null,envRT=null,envKey=null;if(!PLAIN){envScene.add(new T0.Mesh(new T0.SphereGeometry(50,24,16),skyMat(true)));pmrem=new T0.PMREMGenerator(renderer)}
 function lightFromSky(hour,rain,snow){if(PLAIN)return;const k=[Math.round(hour/Q.env),Math.round(rain*3),Math.round(snow*2)].join();if(k===envKey)return;envKey=k;const old=envRT;envRT=pmrem.fromScene(envScene,.02,1,100);scene.environment=envRT.texture;scene.environmentIntensity=.62;if(old)old.dispose()}

 /* --- planar reflection: water, and wet streets in the rain --- */
 const reflCam=new T0.PerspectiveCamera(),pl=new T0.Plane(),clip=new T0.Vector4(),fr=new T0.Frustum(),pm=new T0.Matrix4(),v1=new T0.Vector3(),v2=new T0.Vector3(),q4=new T0.Vector4(),waters=[],hide=[];let reflRT=null,frameN=0,lastY=null,puddle=false;
 function mirrorPlane(focus){pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);let y=null,bd=Q.near;for(const m of waters){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;if(camera.position.y<m.position.y+.05||!fr.intersectsObject(m))continue;const d=Math.hypot(Math.max(b.min.x-camera.position.x,0,camera.position.x-b.max.x),Math.max(b.min.z-camera.position.z,0,camera.position.z-b.max.z));if(d<bd){bd=d;y=m.position.y}}
  puddle=U.gWet.value>.08&&(y===null||bd>70);if(puddle)y=focus.y+.1;return y}
 function reflect(focus){if(!Q.refl||PLAIN){U.gReflY.value=-1e4;return}const y=mirrorPlane(focus);if(y===null||camera.position.y<=y+.05){U.gReflY.value=-1e4;U.gRefl.value=dark;lastY=null;return}
  if(frameN%Q.every&&lastY!==null&&Math.abs(lastY-y)<.05)return;lastY=y;
  const w=Math.max(64,Math.round(size.x*Q.refl)),h=Math.max(64,Math.round(size.y*Q.refl));if(!reflRT){reflRT=new T0.WebGLRenderTarget(w,h,{type:T0.HalfFloatType})}else if(reflRT.width!==w||reflRT.height!==h)reflRT.setSize(w,h);
  const c=camera.position;reflCam.position.set(c.x,2*y-c.y,c.z);v1.set(0,0,-1).applyQuaternion(camera.quaternion);v1.y=-v1.y;reflCam.up.set(0,1,0).applyQuaternion(camera.quaternion);reflCam.up.y*=-1;reflCam.lookAt(v2.copy(reflCam.position).add(v1));
  reflCam.near=camera.near;const far=puddle?Q.far*.5:Q.far;reflCam.far=far;reflCam.fov=camera.fov;reflCam.aspect=camera.aspect;reflCam.updateProjectionMatrix();reflCam.updateMatrixWorld();reflCam.matrixWorldInverse.copy(reflCam.matrixWorld).invert();
  U.gReflM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
  /* cut away what lies under the surface */
  pl.setFromNormalAndCoplanarPoint(v1.set(0,1,0),v2.set(0,y-.05,0)).applyMatrix4(reflCam.matrixWorldInverse);clip.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=reflCam.projectionMatrix,e=P.elements;q4.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q4));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;reflCam.projectionMatrixInverse.copy(P).invert();
  U.gRefl.value=dark;U.gReflY.value=-1e4;const shown=[];for(const o of [...waters,...hide])if(o.visible){o.visible=false;shown.push(o)}const sk=far*.9/6000,sp=v2.copy(sky.position).clone();sky.scale.setScalar(sk);sky.position.copy(reflCam.position);
  const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(reflRT);renderer.clear();renderer.render(scene,reflCam);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=au;
  sky.scale.setScalar(1);sky.position.copy(sp);for(const o of shown)o.visible=true;U.gRefl.value=reflRT.texture;U.gReflY.value=y}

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
 if(k.y>.001){float z=texture2D(d,u).x;vec4 h=inv*vec4(vec3(u,z)*2.-1.,1.);vec3 v=h.xyz/h.w-cam;float l=length(v),e=min(l,68.);v/=l;float s=0.;for(int i=0;i<MARCH;i++){vec3 p=cam+v*e*(float(i)+j)/float(MARCH);vec4 c=sM*vec4(p,1.);vec3 q=c.xyz/c.w;float a=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)a=step(q.z-.002,unpackRGBAToDepth(texture2D(sm,q.xy)));s+=a*exp(-max(p.y-gy,0.)*.05)*(.55+.9*texture2D(gNoise,p.xz*.012+gTime*.004).w);}
 float g=.62,c=dot(v,sunD),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25+.12;o+=sunC*s/float(MARCH)*e/68.*ph*k.y;}
 #endif
 gl_FragColor=vec4(o,1.);}`;
 let mVol=null;
 const fin={c:sh.c,d:sh.d,b:val(dark),l:val(dark),inv:sh.inv,cam:sh.cam,prev:val(new T0.Matrix4()),focus:val(new T0.Vector3()),blur:val(0),bk:val(.55),lpx:val(new T0.Vector2()),tint:val(new T0.Vector3(1,1,1)),sh:val(new T0.Vector3()),grade:val(new T0.Vector3(1.08,1.05,.22)),t:val(0)};
 const finF=`varying vec2 u;uniform sampler2D c,d,b,l;uniform mat4 inv,prev;uniform vec3 cam,focus,tint,sh,grade;uniform vec2 lpx;uniform float blur,bk,t;${IGN}
 vec3 wp(vec2 q,float z){vec4 h=inv*vec4(vec3(q,z)*2.-1.,1.);return h.xyz/h.w;}
 void main(){vec3 o=texture2D(c,u).rgb;
 #if BLUR > 0
 if(blur>.001){vec3 p=wp(u,texture2D(d,u).x);float m=smoothstep(3.2,9.,distance(p,focus));vec4 h=prev*vec4(p,1.);vec2 v=(u-(h.xy/h.w*.5+.5))*blur*m;float L=length(v);v*=min(1.,.028/max(L,1e-5));
 if(L>.0008){float j=ign(gl_FragCoord.xy)-.5,n=1.,fd=distance(cam,focus)+2.6;for(int i=0;i<BLUR;i++){vec2 q=clamp(u+v*((float(i)+.5+j)/float(BLUR)-.5),0.,1.);float w=distance(wp(q,texture2D(d,q).x),cam)>min(fd,distance(p,cam)*.8)?1.:0.;o+=min(texture2D(c,q).rgb,vec3(20.))*w;n+=w;}o/=n;}}
 #endif
 vec3 a=texture2D(l,u+lpx).rgb+texture2D(l,u-lpx).rgb+texture2D(l,u+vec2(lpx.x,-lpx.y)).rgb+texture2D(l,u+vec2(-lpx.x,lpx.y)).rgb;o+=a*.25+texture2D(b,u).rgb*bk;
 gl_FragColor=vec4(max(o,0.),1.);
 #include <tonemapping_fragment>
 vec3 g=gl_FragColor.rgb;float y=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(y),g,grade.y);g+=sh*(1.-smoothstep(0.,.45,y))*(.25+y);g*=mix(vec3(1.),tint,smoothstep(.05,.7,y));g=pow(max(g,0.),vec3(1./2.2));g=mix(g,g*g*(3.-2.*g),grade.x-1.);g=pow(max(g,0.),vec3(2.2));
 vec2 e=(u-.5)*vec2(1.,.9);g*=1.-grade.z*smoothstep(.12,.62,dot(e,e)*1.6);gl_FragColor=vec4(g,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(ign(gl_FragCoord.xy+t)-.5)/255.;}`;
 let mFin=null;const curVP=new T0.Matrix4(),lastVP=new T0.Matrix4(),lastPos=new T0.Vector3();
 function free(){if(!R)return;for(const k of [R.main,R.vol,...R.b])k.dispose();R.main.depthTexture.dispose();R=null}
 function build(){free();if(!Q.post||PLAIN||!hdr)return;const w=size.x,h=size.y,o={type:T0.HalfFloatType,depthBuffer:false};const main=new T0.WebGLRenderTarget(w,h,{type:T0.HalfFloatType,samples:Math.min(Q.samples,renderer.capabilities.maxSamples||0),depthBuffer:true});main.depthTexture=new T0.DepthTexture(w,h,T0.UnsignedIntType);main.depthTexture.minFilter=main.depthTexture.magFilter=T0.NearestFilter;
  const b=[];let x=w,y=h;for(let i=0;i<Q.bloom;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);b.push(new T0.WebGLRenderTarget(x,y,o))}R={main,b,vol:new T0.WebGLRenderTarget(Math.max(2,Math.round(w/Q.half)),Math.max(2,Math.round(h/Q.half)),o)};
  if(mVol)mVol.dispose();if(mFin)mFin.dispose();mVol=pass(volF,vol,{SHAFT:Q.shaft,MARCH:Q.march});mFin=pass(finF,fin,{BLUR:Q.blur});mFin.toneMapped=true}
 function resize(w,h){renderer.setPixelRatio(Math.min(devicePixelRatio,Q.dpr)*S.k);renderer.setSize(w,h,false);renderer.getDrawingBufferSize(size);build()}
 function picture(o,dt){if(!R){renderer.setRenderTarget(null);renderer.render(scene,camera);return}
  renderer.setRenderTarget(R.main);renderer.clear();renderer.render(scene,camera);
  curVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);sh.inv.value.copy(curVP).invert();sh.cam.value.copy(camera.position);sh.c.value=R.main.texture;sh.d.value=R.main.depthTexture;
  /* light in the air */
  v1.copy(skyU.sunD.value).multiplyScalar(1000).add(camera.position);q4.set(v1.x,v1.y,v1.z,1).applyMatrix4(curVP);vol.sp.value.set(q4.x/q4.w*.5+.5,q4.y/q4.w*.5+.5,q4.w);vol.asp.value=size.x/size.y;const lowSun=1-clamp(skyU.sunD.value.y,0,1),G0=skyU.glow.value;vol.k.value.set(G0*(.2+.8*lowSun)*1.1,sun.shadow.map?G0*(.03+.3*lowSun*lowSun):0);vol.gy.value=o.focus.y;if(sun.shadow.map){vol.sm.value=sun.shadow.map.texture;vol.sM.value.copy(sun.shadow.matrix)}
  blit(mVol,R.vol);
  /* bloom: down the chain and up again */
  let src=R.main;R.b.forEach((t,i)=>{mDown.uniforms.t.value=src.texture;mDown.uniforms.px.value.set(1/src.width,1/src.height);mDown.uniforms.th.value=i?0:1.05;blit(mDown,t);src=t});
  const ac=renderer.autoClear;renderer.autoClear=false;for(let i=R.b.length-1;i>0;i--){mUp.uniforms.t.value=R.b[i].texture;mUp.uniforms.px.value.set(.5/R.b[i].width,.5/R.b[i].height);blit(mUp,R.b[i-1])}renderer.autoClear=ac;
  fin.b.value=R.b[0].texture;fin.l.value=R.vol.texture;fin.lpx.value.set(.75/R.vol.width,.75/R.vol.height);
  const jump=lastPos.distanceTo(camera.position)>8;fin.prev.value.copy(jump?curVP:lastVP);fin.blur.value=calm||jump?0:clamp(o.speed-6,0,11)/11*gfx.shutter*clamp(.0166/Math.max(dt,.004),.3,2);fin.focus.value.set(o.focus.x,o.focus.y+.9,o.focus.z);lastVP.copy(curVP);lastPos.copy(camera.position);
  fin.t.value=(fin.t.value+1.7)%64;fin.bk.value=.5+.35*skyU.night.value;blit(mFin,null)}
 const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 /* colour grading by hour and weather, with the city's own touch: grade {tint:[r,g,b], sat, contrast} */
 const own={tint:[1,1,1],sat:1,contrast:1};
 function grade(night,dusk,rain,snow){const mix=(a,b,k)=>a+(b-a)*k,t=fin.tint.value,s=fin.sh.value;t.set(1.03,1,.955);s.set(0,0,0);
  t.set(mix(t.x,1.09,dusk),mix(t.y,.985,dusk),mix(t.z,.86,dusk));s.set(mix(s.x,.008,dusk),mix(s.y,0,dusk),mix(s.z,.012,dusk));t.set(mix(t.x,.93,night),mix(t.y,.98,night),mix(t.z,1.05,night));s.set(mix(s.x,-.006,night),s.y,mix(s.z,.014,night));const r=Math.max(rain,snow);t.set(mix(t.x,.95,r),mix(t.y,1,r),mix(t.z,1.05,r));
  t.x*=own.tint[0];t.y*=own.tint[1];t.z*=own.tint[2];fin.grade.value.set(1+(.3+dusk*.1)*own.contrast,(1.12+dusk*.06)*(1-r*.16)*own.sat,.24+night*.08)}

 /* --- particles: one cloud of soft points for dust, spray, smoke, sparks, leaves, fireflies and confetti --- */
 const PN=PLAIN?0:LOW?280:800,fx={list:[],n:PN};let pts=null,pU=null;
 if(PN){const g=new T0.BufferGeometry();const mk=(n,s)=>{const a=new T0.BufferAttribute(new Float32Array(PN*s),s);a.setUsage(T0.DynamicDrawUsage);g.setAttribute(n,a);return a};fx.p=mk('position',3);fx.c=mk('aC',4);fx.s=mk('aS',3);g.setDrawRange(0,0);pU={h:val(600),amb:val(1),fog:val(new T0.Color())};
  pts=new T0.Points(g,new T0.ShaderMaterial({uniforms:pU,transparent:true,depthWrite:false,blending:T0.CustomBlending,blendSrc:T0.OneFactor,blendDst:T0.OneMinusSrcAlphaFactor,
   vertexShader:'attribute vec4 aC;attribute vec3 aS;varying vec4 c;varying vec3 s;uniform float h;void main(){vec4 m=modelViewMatrix*vec4(position,1.);c=aC;s=aS;c.a*=smoothstep(.4,1.6,-m.z);gl_PointSize=clamp(aS.x*h/-m.z,1.,220.);gl_Position=projectionMatrix*m;}',
   fragmentShader:'varying vec4 c;varying vec3 s;uniform float amb;void main(){vec2 q=gl_PointCoord*2.-1.;float a;if(s.z>.5){float k=cos(s.z),n=sin(s.z);q=mat2(k,n,-n,k)*q;a=step(abs(q.x),.8)*step(abs(q.y),.42);}else{float r=dot(q,q);a=max(0.,1.-r);a*=a*(s.y>.5?a:1.);}a*=c.a;if(a<.003)discard;gl_FragColor=vec4(c.rgb*a*mix(amb,1.,s.y),a*(1.-s.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);hide.push(pts)}
 const col=new T0.Color();
 /* o: v velocity, life, s0 and s1 size in metres, a opacity, g gravity, drag, glow 0..1 (adds light), flat (a turning leaf or paper), sway */
 function emit(x,y,z,c,o){if(!PN)return;if(fx.list.length>=PN){if(o.weak)return;fx.list.shift()}col.set(c);fx.list.push({x,y,z,vx:o.v?o.v[0]:0,vy:o.v?o.v[1]:0,vz:o.v?o.v[2]:0,r:col.r,g:col.g,b:col.b,t:0,life:o.life||1,s0:o.s0||.3,s1:o.s1??o.s0??.3,a:o.a??.5,gr:o.g||0,dr:o.drag||0,gl:o.glow||0,fl:o.flat?1+Math.random()*5:0,sw:o.sway||0,hi:o.hdr||1,floor:o.floor??-1e9})}
 function particles(dt){if(!pts)return;const L=fx.list,P=fx.p.array,C=fx.c.array,Z=fx.s.array;let k=0;for(let i=0;i<L.length;i++){const q=L[i];q.t+=dt;if(q.t>=q.life)continue;const d=Math.max(0,1-q.dr*dt);q.vx*=d;q.vz*=d;q.vy=q.vy*d-q.gr*dt;q.x+=(q.vx+(q.sw?Math.sin(q.t*2.3+q.fl*3+i)*q.sw:0))*dt;q.y+=q.vy*dt;q.z+=(q.vz+(q.sw?Math.cos(q.t*1.9+q.fl*2+i)*q.sw:0))*dt;if(q.y<q.floor){q.y=q.floor;q.vx=q.vy=q.vz=0;q.sw=0}else if(q.fl)q.fl=1+(q.fl-1+dt*4)%5.2;
   const u=q.t/q.life,a=q.a*Math.min(1,u*8)*(1-u);P[k*3]=q.x;P[k*3+1]=q.y;P[k*3+2]=q.z;C[k*4]=q.r*q.hi;C[k*4+1]=q.g*q.hi;C[k*4+2]=q.b*q.hi;C[k*4+3]=q.gl||q.fl?q.a*Math.min(1,u*8,(1-u)*4):a;Z[k*3]=q.s0+(q.s1-q.s0)*u;Z[k*3+1]=q.gl;Z[k*3+2]=q.fl;L[k++]=q}L.length=k;
  pts.geometry.setDrawRange(0,k);pts.visible=k>0;if(k)for(const [a,n] of [[fx.p,3],[fx.c,4],[fx.s,3]]){a.clearUpdateRanges();a.addUpdateRange(0,k*n);a.needsUpdate=true}pU.h.value=size.y/(2*Math.tan(camera.fov*Math.PI/360));pU.amb.value=.16+.75*(1-skyU.night.value)}

 /* --- beams of headlights and street lamps in the air --- */
 const beamGeo=(r,l)=>{const g=new T0.CylinderGeometry(.06,r,l,20,1,true);g.translate(0,-l/2,0);return g},beamMat=(c,k)=>new T0.ShaderMaterial({uniforms:{c:val(new T0.Color(c)),k:val(k),h:val(1)},transparent:true,depthWrite:false,side:T0.DoubleSide,blending:T0.AdditiveBlending,
  vertexShader:'varying float l;varying vec3 n,w;uniform float h;void main(){vec4 p=vec4(position,1.);vec3 q=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;q=mat3(instanceMatrix)*q;\n#endif\nl=-position.y/h;vec4 m=modelViewMatrix*p;w=-m.xyz;n=normalMatrix*q;gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying float l;varying vec3 n,w;uniform vec3 c;uniform float k;void main(){float e=abs(dot(normalize(n),normalize(w)));float a=k*pow(1.-l,1.7)*e*e*smoothstep(.5,4.,length(w));gl_FragColor=vec4(c*a,a);\n#include <colorspace_fragment>\n}'});
 let head=null,lampB=null;const LN=LOW?14:36,mx=new T0.Matrix4();
 if(!PLAIN){head=new T0.Mesh(beamGeo(3.4,15),beamMat('#ffe9b8',0));head.material.uniforms.h.value=15;head.visible=false;head.frustumCulled=false;scene.add(head);lampB=new T0.InstancedMesh(beamGeo(2.5,6.2),beamMat('#ffd9a0',0),LN);lampB.material.uniforms.h.value=6.2;lampB.visible=false;lampB.frustumCulled=false;scene.add(lampB);hide.push(head,lampB)}
 function lampBeams(list,x,z,night){if(!lampB)return;U.gLampK.value=night>.1?night*5:0;lampB.visible=night>.1;if(!lampB.visible)return;lampB.material.uniforms.k.value=night*.34;const L=[];for(const p of list){const d=(p[0]-x)**2+(p[2]-z)**2;if(d<14400)L.push([d,p])}L.sort((a,b)=>a[0]-b[0]);const n=Math.min(LN,L.length);for(let i=0;i<n;i++)lampB.setMatrixAt(i,mx.makeTranslation(L[i][1][0],L[i][1][1],L[i][1][2]));lampB.count=n;const G=U.gLamp.value,far=L.length>G.length?Math.sqrt(L[G.length][0]):90;G.forEach((g,i)=>{const q=L[i];if(q){const u=clamp((1-Math.sqrt(q[0])/far)/.3,0,1);g.set(...q[1].slice(0,3),u)}else g.set(0,-1e4,0,0)});lampB.instanceMatrix.needsUpdate=true}
 const dn=new T0.Vector3(0,-1,0),dir=new T0.Vector3();
 function headBeam(from,to,k){if(!head)return;head.visible=k>.05;if(!head.visible)return;head.position.copy(from);head.quaternion.setFromUnitVectors(dn,dir.copy(to).sub(from).normalize());head.material.uniforms.k.value=k}

 /* --- once per drawn picture --- */
 let slow=0,ema=16,warm=0,wide=innerWidth,high=innerHeight;
 function change(){S=stepOf();Q=LEVEL[S.n];envKey=null;if(reflRT){reflRT.dispose();reflRT=null;U.gRefl.value=dark;U.gReflY.value=-1e4;lastY=null}resize(wide,high)}
 /* in auto: fewer than about 27 pictures a second for three seconds means one step down */
 function watch(ms,playing){if(TEST&&!gfx.watchInTest||choice!=='auto'||ms>250||document.hidden)return;if(!playing){warm=0;slow=0;return}warm+=ms;if(warm<4000)return;ema+=(ms-ema)*.06;slow=ema>37?slow+ms:0;if(slow>3000&&step<4){step++;put('oc-gfx-auto',step+':'+Date.now());slow=0;warm=0;ema=16;change()}}
 function draw(o,dt=1/60){frameN++;if(!PLAIN){camera.updateMatrixWorld();sky.position.copy(camera.position);reflect(o.focus)}picture(o,dt)}
 const gfx={shutter:1.15,PLAIN,U,skyU,own,sky,relief,waters,hide,emit,particles,lightFromSky,grade,lampBeams,headBeam,draw,watch,fx,
  resize(w,h){wide=w;high=h;resize(w,h)},get level(){return S.n},get step(){return step},get choice(){return choice},get post(){return !!R},
  /* returns true when the page has to be loaded again for the new surfaces */
  choose(c){choice=c;put('oc-gfx',c);if(c==='auto'){step=LOW?2:0;put('oc-gfx-auto','')}change();return (stepOf().n==='low')!==PLAIN}};
 return gfx}
