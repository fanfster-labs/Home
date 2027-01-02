/* The hotel as numbers: what things cost, what guests think and what a day earns. No 3D in here. */
import {ROOMS,HALLS,OUT,ROOF,ALLCELL} from './rooms.js';
import {TYPES,blank,canPut,isLob,lobW} from './building.js';
import {PLACES} from './world.js';
const {min,max,round,floor,random}=Math,clamp=(x,a,b)=>min(b,max(a,x));
export const item=id=>ALLCELL[id]||OUT[id]||ROOF[id],kind=id=>ALLCELL[id]?'cell':OUT[id]?'plot':'roof';
export const fresh=(type,place)=>{const T=TYPES[type];return{type,place,name:T.names[0],cols:T.cols[1],floors:T.floors[1],grid:blank(T.cols[1],T.floors[1]),plots:Array(8).fill(null),roof:[null,null],wall:T.wall,accent:T.accent,price:1,coins:T.budget,free:false,day:0,book:[]}};
export const placed=S=>{const a=[];S.grid.forEach((r,f)=>r.forEach((id,c)=>id&&id!='<'&&a.push({id,f,c,at:'cell'})));S.plots.forEach((id,i)=>id&&a.push({id,i,at:'plot'}));S.roof.forEach((id,i)=>id&&a.push({id,i,at:'roof'}));return a};
export const slots=(S,id)=>{const k=kind(id),o=[];if(k=='cell')for(let f=0;f<S.floors;f++)for(let c=0;c<S.cols;c++){if(canPut(S,id,f,c))o.push({at:'cell',f,c})}if(k=='plot')S.plots.forEach((v,i)=>v||o.push({at:'plot',i}));if(k=='roof')S.roof.forEach((v,i)=>v||o.push({at:'roof',i}));return o};
export const putAt=(S,id,s)=>{if(s.at=='cell'){S.grid[s.f][s.c]=id;for(let i=1;i<ALLCELL[id].w;i++)S.grid[s.f][s.c+i]='<'}else S[s.at=='plot'?'plots':'roof'][s.i]=id;S.coins-=item(id).cost};
export const takeAt=(S,s)=>{let id;if(s.at=='cell'){id=S.grid[s.f][s.c];for(let i=0;i<ALLCELL[id].w;i++)S.grid[s.f][s.c+i]=null}else{const a=S[s.at=='plot'?'plots':'roof'];id=a[s.i];a[s.i]=null}S.coins+=item(id).cost;return id};
/* floors and width */
export const sizeCost=(S,w)=>w=='floors'?S.cols*160:S.floors*320;
export function resize(S,what,d){const T=TYPES[S.type],L=T[what];if(what=='floors'){const n=S.floors+d;if(n<L[0]||n>L[2])return'That is as far as this kind of hotel goes.';if(d>0){if(!S.free&&S.coins<sizeCost(S,'floors'))return'Not enough coins for another floor yet.';S.coins-=sizeCost(S,'floors');S.floors=n;S.grid.push(Array(S.cols).fill(null))}else{for(let c=0;c<S.cols;c++){const id=S.grid[n][c];if(id&&id!='<')takeAt(S,{at:'cell',f:n,c})}S.grid.pop();S.floors=n;S.coins+=sizeCost(S,'floors')}}
 else{const n=S.cols+2*d;if(n<L[0]||n>L[2])return'That is as far as this kind of hotel goes.';if(d>0){const k=sizeCost(S,'cols');if(!S.free&&S.coins<k)return'Not enough coins to make it wider yet.';S.coins-=k;S.cols=n;S.grid.forEach(r=>{r.unshift(null);r.push(null)})}else{for(let f=0;f<S.floors;f++){for(const c of[0,S.cols-1]){let q=c,id=S.grid[f][q];if(id=='<')id=S.grid[f][--q];if(id)takeAt(S,{at:'cell',f,c:q})}S.grid[f].pop();S.grid[f].shift()}S.cols=n;S.coins+=sizeCost(S,'cols')}}return''}

/* Same hotel, other kind: keep everything that fits, pay back the rest */
export function convert(S,type){const T=TYPES[type],O=TYPES[S.type],n=fresh(type,S.place),used=placed(S).length,lost=[];if(used){n.cols=clamp(S.cols,T.cols[0],T.cols[2]);n.floors=clamp(S.floors,T.floors[0],T.floors[2]);n.grid=blank(n.cols,n.floors)}
 const d=(n.cols-S.cols)/2;n.plots=S.plots.slice();n.roof=S.roof.slice();for(const p of placed(S))if(p.at=='cell'){const c=p.c+d;if(p.f<n.floors&&c>=0&&canPut(n,p.id,p.f,c))putAt(n,p.id,{at:'cell',f:p.f,c});else lost.push(p.id)}
 let gone=0;for(const id of lost){const s=slots(n,id)[0];if(s)putAt(n,id,s);else gone+=item(id).cost}
 n.coins=max(0,S.coins+T.budget-O.budget+gone);if(S.wall!=O.wall)n.wall=S.wall;if(S.accent!=O.accent)n.accent=S.accent;n.name=O.names.includes(S.name)?rnd(T.names):S.name;n.price=S.price;n.free=S.free;n.day=S.day;n.book=S.book;return[n,lost.length&&placed(S).length-placed(n).length]}

const AUTO={motel:[['basic','basic','double','family'],['cafe','arcade','shop'],['cars','pool','play','fire','bar']],hostel:[['bunk','pod','bunk','double'],['cafe','library','arcade','disco'],['fire','tramp','garden','bar']],family:[['family','double','space','pirate','candy'],['rest','kids','arcade','cafe','cinema'],['pool','play','golf','zoo','bar','tramp','garden']],lodge:[['double','family','pirate','double'],['cafe','library','spa','gym'],['tubs','fire','garden','zoo','play','tramp']],castle:[['double','suite','pirate','candy','family'],['rest','library','spa','disco','cinema'],['garden','tubs','zoo','golf','slides','tennis']],resort:[['double','aqua','suite','family'],['rest','spa','gym','disco','shop'],['slides','pool','bar','tennis','tubs','golf','garden']],tower:[['double','suite','double','aqua','space'],['cafe','gym','rest','cinema','spa','disco'],['garden','cars','pool','tennis','bar']],palace:[['royal','suite','suite','aqua','double'],['rest','spa','library','cinema','bowl','disco'],['garden','pool','tennis','tubs','golf','zoo','slides']]};
const PLACEFUN={water:'pool',food:'bar',show:'disco',calm:'tubs',play:'play',learn:'zoo',sport:'tennis',view:'dome'};
/* Fill what is empty, as far as the coins go */
export function autofill(S,all){const[R,I,O]=AUTO[S.type],has=id=>placed(S).some(p=>p.id==id),ok=id=>(all||S.free||S.coins>=item(id).cost)&&slots(S,id).length,put=(id,top)=>{const s=slots(S,id);putAt(S,id,top?s[s.length-1]:s[0])};let n=0,ri=floor(random()*R.length);
 const want=[...PLACES[S.place].love.map(l=>PLACEFUN[l]),...I.slice(0,2),...O.slice(0,2),...I.slice(2),...O.slice(2)].filter((x,i,a)=>a.indexOf(x)==i);const roof=S.type=='tower'?['rpool','heli']:S.type=='hostel'?['sky']:all?[]:['dome'];
 for(let g=0;g<200;g++){let did=0;for(let q=0;q<2;q++)for(let t=0;t<R.length;t++){const id=R[(ri+t)%R.length],s=slots(S,id).filter(s=>s.f>0||S.floors==1||g>10||S.type=='motel');if((all||S.free||S.coins>=item(id).cost)&&s.length){putAt(S,id,s[floor(random()*min(s.length,3))]);ri=(ri+t+1)%R.length;did=1;n++;break}}
  while(want.length){const id=want.shift();if(has(id)||!ok(id))continue;put(id);did=1;n++;break}if(g==4||!did)while(roof.length){const id=roof.shift();if(!has(id)&&ok(id)){put(id);did=1;n++;break}}
  if(!did){for(const id of['double','basic','bunk'])if(ok(id)){put(id);did=1;n++;break}}if(!did)break}return n}

/* ================= What guests think ================= */
const KEYS=['food','play','calm','sport','show','learn','view','water','park'];
export function rate(S){const T=TYPES[S.type],t=T.tier,a=placed(S),sum={};KEYS.forEach(k=>sum[k]=0);let cap=0,qs=0,qn=0,money=0,rooms=0;
 for(const p of a){const D=item(p.id);if(ROOMS[p.id]){rooms++;cap+=D.cap;qs+=D.q*D.w;qn+=D.w;money+=D.rate}for(const k of KEYS)if(D[k])sum[k]+=D[k]}
 const q=qn?qs/qn:0,love=PLACES[S.place].love,fun=sum.play+sum.show+sum.sport*.7+sum.water*.8+sum.learn*.5,relax=sum.calm+sum.view*.6+sum.water*.4;
 const part={room:qn?clamp(.8+(q-t)*.2,0,1):0,fun:clamp(fun/(1+t*1.5),0,1),food:clamp(sum.food/(.5+t*.5),0,1),calm:clamp(relax/(.5+t*.7),0,1),place:love.reduce((s,l)=>s+clamp(sum[l]/.8,0,1),0)/love.length};
 const stars=rooms?1+4*clamp(part.room*.3+part.fun*.2+part.food*.18+part.calm*.17+part.place*.15+[.06,0,-.08][S.price],0,1):0;
 return{stars,part,sum,cap,rooms,money,q}}
export const half=x=>round(x*2)/2;
import {LOVE} from './world.js';
/* headline, advice, and the cards that would help */
export function tip(S){const r=rate(S),p=r.part,T=TYPES[S.type],love=PLACES[S.place].love;if(!r.rooms)return['Your hotel is empty','Start with a few guest rooms.'];if(r.stars>=4.7)return['Everybody loves it here!','Stay as a guest and see it for yourself.'];
 const nice=Object.keys(ROOMS).filter(k=>ROOMS[k].q>=T.tier-.4).sort((a,b)=>ROOMS[a].cost-ROOMS[b].cost);
 const L=[['food',p.food,'Guests are hungry','Add a café, a restaurant or an ice cream bar.',['cafe','rest']],['fun',p.fun,'Guests want more fun','Try an arcade, a playground or a pool.',['arcade','kids','cinema','disco','bowl']],['calm',p.calm,'Guests want to relax','A spa, hot tubs or a garden would help.',['tubs','garden','pool']],['place',p.place,`In ${PLACES[S.place].n=='The Moon'?'space':'this place'} guests love…`,love.map(l=>LOVE[l]).join(' and ')+'.',[PLACEFUN[love.find(l=>r.sum[l]<.8)||love[0]]]],['room',p.room,'The rooms could be nicer',`A ${T.n.toLowerCase()} guest hopes for a better bed.`,nice]].sort((a,b)=>a[1]-b[1]);return[L[0][2],L[0][3],L[0][4].length?L[0][4]:null]}
/* ================= One day of business ================= */
const SAY={room:[['I did not want to leave my bed.','My room was amazing!'],['My room was a bit too simple for this hotel.','I hoped for a nicer bed.']],fun:[['So much to do! My kids never sat down.','Best holiday ever!'],['We played cards. All day.','I was a little bored.']],food:[['I ate everything. Twice.','The food! Oh, the food!'],['I had crackers for dinner.','Is there really nothing else to eat?']],calm:[['I have never been so relaxed.','Ahhh. I am a puddle now.'],['I could not find a quiet spot.','My shoulders still hurt. Wait, I have no shoulders.']],place:[['Perfect for this place!','They thought of everything.'],['']]};
const rnd=a=>a[floor(random()*a.length)];
export function runDay(S,crew){const r=rate(S),occ=clamp([.5,.4,.3][S.price]+.6*((r.stars-1)/4),.15,1),guests=max(1,round(r.cap*occ)),pf=[.75,1,1.3][S.price],room=round(r.money*6*occ*pf/10)*10,extra=round(guests*(r.sum.food*6+r.sum.play*4+r.sum.show*5+r.sum.water*3)*.8/10)*10,cost=round(placed(S).reduce((s,p)=>s+item(p.id).cost,0)*.022/10)*10+60,profit=room+extra-cost;
 const P=Object.entries(r.part).sort((a,b)=>a[1]-b[1]),pool=crew.slice().sort(()=>random()-.5),rev=[];for(let i=0;i<3;i++){const[k,v]=i==0?P[0]:i==1?P[4]:P[1+floor(random()*3)],good=v>=.62;let s=rnd(SAY[k][good?0:1].filter(Boolean));if(k=='place'&&!good){const m=PLACES[S.place].love.find(l=>r.sum[l]<.6)||PLACES[S.place].love[0];s=`I came all this way and wished for ${LOVE[m]}.`}rev.push({c:pool[i],s,st:clamp(half(r.stars+(good?.5:-.9)),1,5)})}
 S.day++;S.coins+=profit;return{guests,room,extra,cost,profit,rev,stars:r.stars,part:r.part}}
