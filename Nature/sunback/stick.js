/* A calm on-screen stick. The middle is where the thumb lands, a small wobble does nothing, a light push is a slow walk, and it eases in.
   const stick = makeStick(element); every frame: stick.tick(dt), then read stick.x (right), stick.y (down), both -1..1, and stick.on.
   The element is the round base; its first child is the knob. */
export const STICK={rest:.16,/* this much of the way does nothing */full:58,/* pixels to a full push */curve:1.6,/* above 1: finer at the start */free:30,/* how far from the middle the thumb may land */knob:38,ease:7,stop:16,
 speed:.85,/* top speed, compared with the keyboard */turn:.5/* how fast the camera turns along, compared with the keyboard */};
export function makeStick(el,opt={}){const o={...STICK,...opt},n=el.firstElementChild,S={x:0,y:0,tx:0,ty:0,on:false,speed:o.speed,turn:o.turn,onstart:null,
  tick(dt){const k=Math.min(1,dt*(S.tx||S.ty?o.ease:o.stop));S.x+=(S.tx-S.x)*k;S.y+=(S.ty-S.y)*k;if(!S.tx&&!S.ty&&Math.hypot(S.x,S.y)<.03)S.x=S.y=0;S.on=!!(S.x||S.y)},
  reset(){id=null;S.x=S.y=S.tx=S.ty=0;S.on=false;n.style.transform=''}};
 let id=null,ox=0,oy=0;el.style.touchAction='none';
 const mv=e=>{let x=(e.clientX-ox)/o.full,y=(e.clientY-oy)/o.full;const m=Math.hypot(x,y),f=Math.min(1,m);if(m>1){x/=m;y/=m}const g=f<=o.rest?0:((f-o.rest)/(1-o.rest))**o.curve/f;S.tx=x*g;S.ty=y*g;n.style.transform=`translate(${x*o.knob}px,${y*o.knob}px)`};
 el.addEventListener('pointerdown',e=>{if(id!=null)return;id=e.pointerId;try{el.setPointerCapture(id)}catch(_){}const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,k=Math.min(1,o.free/Math.max(1,Math.hypot(dx,dy)));ox=cx+dx*k;oy=cy+dy*k;mv(e);if(S.onstart)S.onstart()});
 el.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});
 const up=e=>{if(e.pointerId!==id)return;id=null;S.tx=S.ty=0;n.style.transform=''};for(const k of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,up);
 return S}
