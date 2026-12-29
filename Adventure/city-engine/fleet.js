/* The buses and taxis of each city, drawn after the real ones: colours, stripes, shape and roof sign, but no logos and no company names.
   FLEET[city id] = {bus:[[livery, share],...], taxi:[[livery, share],...]}; a city.js can bring its own as `fleet`.
   bus livery: {id, draw(p), low (low floor, big windows), coach, doors:[z..], dest:[places], rack (bicycles in front), pod (roof box), bump}
   taxi livery: {id, body, roof, draw(p), sign:[text, background, letters, width]}
   p paints on the side of the body, wrapped around nose, tail and roof: p.rect(z0,z1,y0,y1,colour), p.poly([[z,y] or [cz,cy,z,y]...],colour), p.line, p.text, p.checks.
   z runs from the tail (-5.75, car -2) to the nose (+5.75, car +2), y is the height in metres (bus roof 3.05, car door 0.35 to 0.95). */
const W='#f5f5f2',all=(p,c)=>p.rect(-6,6,0,3.3,c);
/* a car door stripe from nose to tail */
const strip=(a,b,c)=>p=>p.rect(-2.1,2.1,a,b,c);
/* a skyline for the grey stripe of Rio's yellow buses: sugar loaf, arches, a church on its rock */
const skyline=(p,z,y,c)=>{p.poly([[z,y],[z+.12,y+.5,z+.42,y+.52],[z+.72,y+.45,z+.8,y]],c);p.poly([[z+.7,y],[z+.95,y+.24,z+1.25,y]],c);for(let k=0;k<4;k++)p.line([[z+1.5+k*.3,y],[z+1.5+k*.3,y+.22],[z+1.65+k*.3,y+.4,z+1.8+k*.3,y+.22],[z+1.8+k*.3,y]],c,.045);p.rect(z+1.46,z+2.74,y+.36,y+.42,c);p.poly([[z+3,y],[z+3.2,y+.28,z+3.45,y+.3],[z+3.7,y+.28,z+3.9,y]],c);p.rect(z+3.36,z+3.54,y+.28,y+.5,c);p.rect(z+3.43,z+3.47,y+.5,y+.62,c)};
const BR=['TÁXI','#ffffff','#1b1c1f'];

export const FLEET={
 /* Rio: the yellow standard of 2026, with a grey band for the area Tijuca, Centro and Zona Sul; older light ones still about. Taxis: yellow with a blue band */
 tijuca:{bus:[
  [{id:'rio',dest:['SAENS PEÑA','USINA','MUDA','CENTRAL','VILA ISABEL','MARACANÃ'],draw(p){all(p,'#f7c51e');p.poly([[-6,.3],[-6,1.72],[-3.4,1.72],[-1.6,1.7,-.7,1.05],[.2,.42,1.6,.3]],'#8b9097');p.poly([[-3.4,1.72],[-1.6,1.7,-.7,1.05],[.2,.42,1.6,.3],[1.95,.3],[.45,.46,-.45,1.12],[-1.4,1.82,-3.4,1.82],[-6,1.82],[-6,1.72]],W);skyline(p,-5.5,.98,'#c3c7cc')}},3],
  [{id:'rio0',dest:['PRAÇA XV','CANDELÁRIA','ALTO','GRAJAÚ'],draw(p){all(p,'#e9e8e2');p.poly([[-6,.3],[-6,3.3],[-4.3,3.3],[-3.2,.3]],'#f0b428');p.poly([[-3.95,3.3],[-3.55,3.3],[-2.45,.3],[-2.85,.3]],'#f0b428');p.rect(-6,6,.3,.62,'#28508c')}},1]],
  taxi:[[{id:'rio',body:'#f8c613',sign:BR,draw:strip(.5,.66,'#1f4fa0')},1]]},
 /* Nova Iguaçu: orange, white and grey, the standard of the city; taxis with a green band */
 'nova-iguacu':{bus:[[{id:'ni',dest:['CENTRO','CABUÇU','AUSTIN','TINGUÁ','COMENDADOR SOARES','MIGUEL COUTO'],draw(p){all(p,W);p.poly([[6,.3],[6,3.3],[3.9,3.3],[3.2,1.7,1.4,1.2],[-1.5,.62,-6,.62],[-6,.3]],'#ef7d17');p.poly([[1.4,1.2],[-1.5,.62,-6,.62],[-6,.86],[-1.6,.86,.9,1.34],[3,1.8,3.55,3.3],[3.9,3.3],[3.2,1.7,1.4,1.2]],'#8d9399');p.rect(-6,-5.2,.3,3.3,'#ef7d17')}},1]],
  taxi:[[{id:'ni',body:W,sign:['TÁXI','#ffffff','#1d8a45'],draw(p){p.rect(-2.1,2.1,.5,.66,'#1f9a4b');p.text('TÁXI',.35,.8,.17,'#1d8a45')}},1]]},
 'belford-roxo':{bus:[
  [{id:'br1',dest:['CENTRO','HELIÓPOLIS','AREIA BRANCA','LOTE XV','NOVA AURORA'],draw(p){all(p,W);p.poly([[-6,.3],[-6,3.3],[-4.2,3.3],[-3,1.5,-.6,1.1],[2.4,.62,6,.62],[6,.3]],'#1f5fae');p.poly([[-4.2,3.3],[-3,1.5,-.6,1.1],[2.4,.62,6,.62],[6,.8],[2.5,.8,-.4,1.28],[-2.6,1.7,-3.8,3.3]],'#d8342c')}},2],
  [{id:'br2',dest:['PAVUNA','NOVA IGUAÇU','SÃO JOÃO','CENTRAL'],draw(p){all(p,'#eceae4');p.rect(-6,6,.3,.8,'#1d3f7c');p.rect(-6,6,.9,1.04,'#1d3f7c');p.poly([[-6,1.04],[-6,3.3],[-4.7,3.3],[-3.7,1.04]],'#1d3f7c')}},1]],
  taxi:[[{id:'br',body:W,sign:BR,draw:strip(.5,.66,'#1f5fae')},1]]},
 /* Osasco: orange and silver in the city, dark blue on the lines to the other cities; taxis white with a red chequered band */
 osasco:{bus:[
  [{id:'os',dest:['CENTRO','KM 18','ROCHDALE','PRESIDENTE ALTINO','JD. VELOSO','BELA VISTA'],draw(p){all(p,'#ccd0d4');p.poly([[6,.3],[6,3.3],[3.6,3.3],[2.7,1.4,.4,1.05],[-2.5,.72,-6,1.5],[-6,.3]],'#f0801e');p.poly([[-6,1.5],[-2.5,.72,.4,1.05],[2.7,1.4,3.6,3.3],[3.25,3.3],[2.4,1.6,.3,1.22],[-2.5,.9,-6,1.72]],W)}},3],
  [{id:'emtu',dest:['SÃO PAULO','PINHEIROS','CARAPICUÍBA','BARUERI'],draw(p){all(p,'#1c3f86');p.rect(-6,6,.3,.62,'#b9bfc6');p.poly([[-6,.62],[-6,1.5],[-4.4,1.5],[-3.6,.62]],'#b9bfc6')}},2]],
  taxi:[[{id:'os',body:W,sign:BR,draw(p){p.checks(-1.75,1.75,.5,.66,28,'#c8262b',W)}},1]]},
 /* Calgary: white with the red wave of 2007, a few old ones with three blue stripes; yellow and white cabs */
 calgary:{bus:[
  [{id:'yyc',low:true,rack:true,dest:['DOWNTOWN','CHINOOK','17 AVE','BRENTWOOD','MARDA LOOP','INGLEWOOD'],draw(p){all(p,W);p.poly([[6,.2],[6,1.2],[4.6,1.25],[2,1.25,0,.8],[-2,.4,-4,.72],[-5,.9,-6,1.6],[-6,.2]],'#cf1f2e');p.poly([[-6,1.6],[-5,.9,-4,.72],[-2,.4,0,.8],[-2,.56,-4,.9],[-5,1.1,-6,1.85]],'#a9aeb4');p.poly([[-6,1.85],[-6,3.3],[-4.9,3.3],[-4.5,1.8,-3.9,1.1],[-5,1.2,-6,1.85]],'#cf1f2e')}},4],
  [{id:'yyc0',low:true,rack:true,dest:['CITY CENTRE','BOWNESS','OGDEN','MOUNT ROYAL'],draw(p){all(p,W);p.rect(-6,6,.98,1.1,'#7fb6df');p.rect(-6,6,.82,.94,'#2f76be');p.rect(-6,6,.66,.78,'#1b3f7e')}},1]],
  taxi:[[{id:'chk',body:'#f6c81a',sign:['TAXI','#ffe45a','#1b1c1f'],draw(p){p.checks(-1.6,1.6,.56,.7,26,'#17181a','#f6c81a')}},2],[{id:'wht',body:W,sign:['TAXI','#ffffff','#17181a'],draw(p){p.rect(-2.1,2.1,.5,.58,'#1e7f4a');p.text('TAXI',.35,.76,.17,'#1e7f4a')}},1]]},
 /* Montréal's West Island: blue and white, the electric ones with yellow; white cabs with a coloured roof and bonnet that say hello */
 beaconsfield:{bus:[
  [{id:'mtl',low:true,dest:['211 BORD-DU-LAC','200 STE-ANNE','221 LIONEL-GROULX','405 EXPRESS'],draw(p){all(p,W);p.poly([[-6,.2],[-6,3.3],[-1.6,3.3],[-.4,1.75],[-1.6,.2]],'#0a8bd0');p.poly([[-1.2,3.3],[-.5,3.3],[.7,1.75],[-.5,.2],[-1.2,.2],[0,1.75]],'#0a8bd0');p.rect(-6,6,.2,.46,'#0b3f73')}},3],
  [{id:'mtlE',low:true,pod:W,dest:['ÉLECTRIQUE'],draw(p){all(p,W);p.poly([[-6,.2],[-6,3.3],[-1.6,3.3],[-.4,1.75],[-1.6,.2]],'#0a8bd0');p.poly([[-1.2,3.3],[-.5,3.3],[.7,1.75],[-.5,.2],[-1.2,.2],[0,1.75]],'#ffd21f')}},1]],
  taxi:[['red','#c8202c'],['blue','#1f5fae'],['green','#2f8a4c']].map(([id,c],i)=>[{id:'mtl'+id,body:W,roof:c,sign:['TAXI','#ffffff','#17181a'],draw(p){p.rect(.95,2.1,.76,1.3,c);if(!p.side)p.text('Bonjour',-.1,.66,.3,c,{italic:true})}},i?1:2])},
 catanzaro:{bus:[
  [{id:'cz',low:true,dest:['LIDO','CENTRO','GERMANETO','SANTA MARIA','PONTEGRANDE','SALA'],draw(p){all(p,W);p.poly([[-6,.2],[-6,3.3],[-3.6,3.3],[-2.6,1.3,0,.92],[3,.6,6,.6],[6,.2]],'#c8232c');p.poly([[-3.6,3.3],[-2.6,1.3,0,.92],[3,.6,6,.6],[6,.8],[3,.8,.2,1.1],[-2.2,1.5,-3.1,3.3]],'#f6c21c')}},3],
  [{id:'cz0',low:true,dest:['SAN LEONARDO','GAGLIANO','SIANO','LIDO'],draw(p){all(p,'#f08a1d');p.rect(-6,6,.2,.5,'#5b5f64')}},1]],
  taxi:[[{id:'it',body:W,sign:['TAXI','#ffffff','#17181a'],draw(p){p.poly([[.2,.86],[.5,.86],[.5,.68],[.48,.56,.35,.5],[.22,.56,.2,.68]],'#c8232c');p.poly([[.35,.86],[.5,.86],[.5,.68],[.48,.56,.35,.5]],'#f6c21c')}},1]]},
 /* Davenport, Florida: a white county bus with green and orange, and the yellow school bus */
 davenport:{bus:[
  [{id:'polk',low:true,rack:true,dest:['HAINES CITY','DAVENPORT','LAKE EVA','WINTER HAVEN'],draw(p){all(p,W);p.poly([[-6,.2],[-6,3.3],[-3.4,3.3],[-2.4,1.3,.2,.95],[3,.62,6,.62],[6,.2]],'#2f8f46');p.poly([[-3.4,3.3],[-2.4,1.3,.2,.95],[3,.62,6,.62],[6,.84],[3,.84,.4,1.14],[-2,1.5,-2.8,3.3]],'#f58a1f')}},1],
  [{id:'school',doors:[4.85],pod:'#f4b21a',dest:['SCHOOL BUS'],hub:'#26282c',draw(p){all(p,'#f4b21a');for(const y of [.62,1.1,1.62])p.rect(-6,6,y,y+.07,'#1b1c1f');p.text('SCHOOL BUS',-1.4,1.38,.34,'#1b1c1f',{max:6})}},1]],
  taxi:[[{id:'fl',body:'#f6c81a',sign:['TAXI','#ffffff','#17181a'],draw(p){p.checks(-1.6,1.6,.56,.7,26,'#17181a','#ffffff')}},1]]},
 /* Bocaina do Sul: the coach from Lages, white with red, blue and grey */
 bocaina:{bus:[[{id:'sc',coach:true,pod:'#e4e6e8',dest:['LAGES','URUBICI','FLORIANÓPOLIS'],draw(p){all(p,W);p.poly([[-6,.3],[-6,3.3],[-4.1,3.3],[-3.2,1.5,.2,1.0],[2.5,.7,6,.72],[6,.3]],'#23468c');p.poly([[-4.1,3.3],[-3.2,1.5,.2,1.0],[2.5,.7,6,.72],[6,.9],[2.6,.9,.5,1.16],[-2.6,1.6,-3.6,3.3]],'#cf2430');p.poly([[-3.2,3.3],[-2.2,1.75,.8,1.32],[2.5,1.1,4.5,1.12],[2.5,1.2,.9,1.42],[-1.9,1.85,-2.8,3.3]],'#a9aeb4')}},1]],
  taxi:[[{id:'sc',body:W,sign:BR,draw(p){p.text('TÁXI',.35,.68,.2,'#1b1c1f')}},1]]}
};
