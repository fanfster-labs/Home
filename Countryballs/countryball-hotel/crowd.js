/* Countryballs are solid: they see one another, walk around, wait, and never pass through.
   list holds everybody of this frame: {p: position, r: radius, o: who it is, n: the guest it belongs to, x, z: speed}. */
import {sin,cos,abs,min,max,sqrt,hypot} from './kit.js';
export const SIZE=.77;
let list=[];const last=new WeakMap;
export const everybody=()=>list;
export function gather(a,dt){for(const e of a){const q=last.get(e.p);if(q){const x=(e.p.x-q.x)/dt,z=(e.p.z-q.z)/dt,f=hypot(x,z)<16;e.x=f?x:0;e.z=f?z:0;q.x=e.p.x;q.z=e.p.z}else{last.set(e.p,{x:e.p.x,z:e.p.z});e.x=e.z=0}}list=a}
const level=(a,b)=>abs(a.y-b.y)<1.25;
/* is there room for a ball here? */
export const roomAt=(p,r,me)=>!list.some(e=>e.o!=me&&level(e.p,p)&&hypot(e.p.x-p.x,e.p.z-p.z)<e.r+r);
/* who is in the way, and how deep */
export function touching(p,r,me,skip){let b=null,m=.001;for(const e of list){if(e.o==me||skip&&skip(e)||!level(e.p,p))continue;const k=e.r+r-hypot(e.p.x-p.x,e.p.z-p.z);if(k>m){m=k;b=e}}return b&&{e:b,k:m}}
/* move p out of everybody it touches */
export function apart(p,r,me,skip,most=9){for(let i=0;i<3;i++){const h=touching(p,r,me,skip);if(!h)return;let x=p.x-h.e.p.x,z=p.z-h.e.p.z,d=hypot(x,z);if(d<.01){x=.6;z=.8;d=1}const k=min(h.k,most);p.x+=x/d*k;p.z+=z/d*k}}
/* One step of v towards q along the line of the route, around the others. s is the memory of the walker.
   hit(x,z,y) tells whether a wall or a thing is there. Returns true on arrival. */
const TRY=[0,.3,-.3,.6,-.6,.95,-.95,1.35,-1.35,1.8,-1.8,2.4,-2.4];
export function walk(p,r,me,q,v,dt,s,hit,skip,end){
 if(s.q!=q){s.a=s.q&&s.q.k!='gone'?{x:s.q.x,z:s.q.z}:{x:p.x,z:p.z};s.q=q}
 const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz);if(d<=v&&(d<.02||roomAt({x:q.x,y:p.y,z:q.z},r-.05,me)||s.free)){p.x=q.x;p.z=q.z;s.stuck=0;return true}
 if(!end&&d<1.6&&s.stuck>.12)return true;
 const ax=q.x-s.a.x,az=q.z-s.a.z,len=hypot(ax,az)||1,ux=ax/len,uz=az/len,pr=(p.x-s.a.x)*ux+(p.z-s.a.z)*uz,off=hypot(p.x-s.a.x-ux*pr,p.z-s.a.z-uz*pr);
 let gx=dx,gz=dz;if(off>.06){const k=min(len,max(0,pr)+1.1+off*.4);gx=s.a.x+ux*k-p.x;gz=s.a.z+uz*k-p.z}const gl=hypot(gx,gz)||1;gx/=gl;gz/=gl;
 const sp=v/dt,far=end?min(3,d+.2):3,C=[];let by=null;
 for(const a of TRY){const c=cos(a),n=sin(a),x=gx*c-gz*n,z=gz*c+gx*n;let clear=far,w=null;for(const e of list){if(e.o==me||skip&&skip(e)||!level(e.p,p))continue;const ex=e.p.x-p.x,ez=e.p.z-p.z,al=ex*x+ez*z;if(al<=0)continue;const rr=e.r+r+.05,pe=ex*ex+ez*ez-al*al;if(pe>=rr*rr)continue;const k=max(0,al-sqrt(rr*rr-pe)),fw=e.x*x+e.z*z;if(k>.35&&fw>sp*.85)continue;const q=fw<-.5?k*.6:k;if(q<clear){clear=q;w=e}}
  if(!a)by=w;C.push({a,x,z,clear,s:clear-abs(a)*.62+(a>0?.14:0)+(a*(s.side||0)>0?.3:0)})}
 C.sort((a,b)=>b.s-a.s);let m=null;const inside=hit(p.x,p.z,p.y);for(const c of C){if(c.clear<.004)continue;if(c.a&&!inside&&(hit(p.x+c.x*.4,p.z+c.z*.4,p.y)||hit(p.x+c.x*min(v,c.clear),p.z+c.z*min(v,c.clear),p.y)))continue;m=c;break}
 let go=0;if(m){const k=min(v,m.clear);p.x+=m.x*k;p.z+=m.z*k;s.x=m.x;s.z=m.z;go=k*cos(m.a);if(m.a)s.side=m.a>0?1:-1}else s.x=0,s.z=0;
 if(by)s.by=by;if(!m||m.a==0&&off<.06)s.side=0;
 s.stuck=go<v*.25?(s.stuck||0)+dt:max(0,(s.stuck||0)-dt*2);return false}
