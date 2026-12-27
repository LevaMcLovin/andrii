"use strict";

function openChase(host,session){
 'use strict';
 host.innerHTML="<div tabindex=\"-1\" id=\"game\" aria-label=\"Потужна мобілізіція\">\n<canvas id=\"view\" role=\"img\" aria-label=\"Піксельна гра. Наздоганяй утікачів, оминай краї поля та власну колону. Керуй стрілками, WASD або свайпами.\"></canvas>\n<div id=\"readout\" role=\"status\" aria-live=\"polite\"></div>\n</div>";
 const off=[];let raf=0,ended=false;
 function listen(obj,name,fn){obj.addEventListener(name,fn);off.push(()=>obj.removeEventListener(name,fn))}
 function schedule(){if(!ended)raf=requestAnimationFrame(paint)}

"use strict";
const screenEl=document.getElementById('game'), view=document.getElementById('view'), say=document.getElementById('readout');
const INK='#101332', WHITE='#fffcec', GOLD='#ffda45';
let c=view.getContext('2d',{alpha:false}),W=640,H=360;
const round=Math.round, floor=Math.floor, sin=Math.sin, cos=Math.cos, min=Math.min,max=Math.max,abs=Math.abs,clamp=(v,lo,hi)=>min(hi,max(lo,v));
function rand(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
function layer(w,h,draw){let prev=c, a=document.createElement('canvas');a.width=round(w);a.height=round(h);c=a.getContext('2d');c.imageSmoothingEnabled=false;draw();c=prev;return a}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
function row(x,y,w,col){box(x,y,w,1,col)}
function dot(x,y,col){box(x,y,1,1,col)}
function draw(img,x,y,w=img.width,h=img.height){c.drawImage(img,round(x),round(y),round(w),round(h))}
function ellipse(x,y,rx,ry,col){
 for(let i=-floor(ry);i<=ry;i++){
  const dx=round(rx*Math.sqrt(max(0,1-i*i/((ry+.25)*(ry+.25)))));
  row(x-dx,y+i,dx*2+1,col);
 }
}
function segment(x,y,X,Y,col,w=1){
 let d=max(abs(X-x),abs(Y-y),1);
 for(let i=0;i<=d;i++)box(x+(X-x)*i/d,y+(Y-y)*i/d,w,w,col);
}
function bevel(x,y,w,h,cut,col){
 box(x+cut,y,w-cut*2,h,col);for(let i=0;i<cut;i++)box(x+i,y+cut-i,1,h-(cut-i)*2,col),box(x+w-i-1,y+cut-i,1,h-(cut-i)*2,col);
}
function band(y,h,stops,w=W,x=0){
 let g=c.createLinearGradient(0,round(y),0,round(y+h));
 stops.forEach(([p,col])=>g.addColorStop(p,col));box(x,y,w,h,g);
}
function sparkle(x,y,r,color){
 row(x-r,y,r*2+1,color);box(x,y-r,1,r*2+1,color);
 if(r>3)box(x-1,y-1,3,3,color);
}
const chars={
 '%':[25,25,2,4,8,19,19],
 'N':[17,25,25,21,19,19,17],'G':[14,17,16,23,17,17,14],'J':[7,2,2,2,2,18,12],'B':[30,17,17,30,17,17,30],
 'А':[14,17,17,31,17,17,17],'Б':[31,16,16,30,17,17,30],'В':[30,17,17,30,17,17,30],
 'Г':[31,16,16,16,16,16,16],'Ґ':[1,31,16,16,16,16,16],'Д':[14,10,10,10,10,31,17],
 'Е':[31,16,16,30,16,16,31],'Є':[15,16,16,30,16,16,15],'Ж':[21,21,21,14,21,21,21],
 'З':[30,1,1,14,1,1,30],'И':[17,17,19,21,25,17,17],'І':[7,2,2,2,2,2,7,3],
 'Ї':[5,0,7,2,2,2,7,3],'Й':[10,4,17,19,21,25,17],'К':[17,18,20,24,20,18,17],
 'Л':[7,9,9,9,9,9,17],'М':[17,27,21,21,17,17,17],'Н':[17,17,17,31,17,17,17],
 'О':[14,17,17,17,17,17,14],'П':[31,17,17,17,17,17,17],'Р':[30,17,17,30,16,16,16],
 'С':[15,16,16,16,16,16,15],'Т':[31,4,4,4,4,4,4],'У':[17,17,17,15,1,1,30],
 'Ф':[4,14,21,21,14,4,4],'Х':[17,17,10,4,10,17,17],'Ц':[18,18,18,18,18,31,1],
 'Ч':[17,17,17,15,1,1,1],'Ш':[21,21,21,21,21,21,31],'Щ':[21,21,21,21,21,31,1],
 'Ь':[16,16,16,30,17,17,30],'Ю':[18,21,21,29,21,21,18],'Я':[15,17,17,15,5,9,17],
 '1':[4,12,4,4,4,4,14],'2':[14,17,1,6,8,16,31],'3':[30,1,1,14,1,1,30],
 '4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],
 '7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],
 '0':[14,17,19,21,25,17,14],' ':[0,0,0,0,0,0,0,3],'!':[1,1,1,1,1,0,1,1],
 '?':[14,17,1,2,4,0,4],'.':[0,0,0,0,0,0,1,1],'+':[0,4,4,31,4,4,0],'-':[0,0,0,15,0,0,0,4],
 'A':[14,17,17,31,17,17,17],'W':[17,17,17,21,21,21,10],'S':[15,16,16,14,1,1,30],
 'D':[30,17,17,17,17,17,30],'P':[30,17,17,30,16,16,16],'R':[30,17,17,30,20,18,17],
 'M':[17,27,21,21,17,17,17],'E':[31,16,16,30,16,16,31],'C':[15,16,16,16,16,16,15],
 '/':[1,1,2,4,8,16,16],'·':[0,0,0,1,0,0,0,1],':':[0,1,1,0,1,1,0,1]
};
function measure(str,s=1,gap=1,b=0){return Array.from(str).reduce((sum,k)=>sum+(((chars[k]||chars[' '])[7]||5)+gap)*s+b,0)-s*gap}
function print(str,x,y,s=1,color=WHITE,align='center',gap=1,b=0){
 let left=round(x-(align==='center'?measure(str,s,gap,b)/2:align==='right'?measure(str,s,gap,b):0));
 for(let k of str){
  let a=chars[k]||chars[' '],w=a[7]||5;
  for(let v=0;v<7;v++)for(let u=0;u<w;u++)if(a[v]&(1<<(w-u-1)))box(left+u*s,y+v*s,s+b,s,color);
  left+=(w+gap)*s+b;
 }
}
function panel(x,y,w,h,lit=false){
 bevel(x,y+2,w,h,4,'#070e2977');bevel(x,y,w,h,4,'#080e2a');
 bevel(x+1,y+1,w-2,h-2,3,lit?'#fff4a0':'#6272a4');
 bevel(x+1,y+3,w-2,h-4,3,lit?'#ffa717':'#2f456e');
 bevel(x+2,y+2,w-4,h-5,2,lit?'#283b69':'#141e43');
 row(x+4,y+2,w-8,lit?'#4367a0':'#26375d');
}
function pattern(x,y,map,pal,s=1){
 for(let j=0;j<map.length;j++)for(let i=0;i<map[j].length;i++){let col=pal[map[j][i]];if(col)box(x+i*s,y+j*s,s,s,col)}
}
function trophy(x,y){pattern(x,y,[
 '...wwwwwww...', '...wyyyyyo...', '.yywyyyyyoyy.','.y.wywyyyo.o.','.y.wywyyyo.o.',
 '.oyyyyyyyyoo.','..oooyyyoo...','....oyyoo....','.....oyo.....','.....oyo.....',
 '....yyyyy....','...ooooooo...','...wwyyyyo...'
 ],{w:'#ffffb0',y:'#ffca1b',o:'#ed791e'})}
function logo(){
 // Each large glyph is stepped into the next row, with a hand-shaded bevel.
 const masks={
 М:[455,495,511,511,511,471,455,455,455,455,455],
 О:[254,511,511,455,455,455,455,455,511,511,254],
 Б:[511,511,448,448,510,511,455,455,455,511,510],
 І:[31,31,14,14,14,14,14,14,14,31,31],
 Л:[127,255,255,231,231,231,231,231,231,455,455],
 З:[510,511,511,7,126,124,126,7,511,511,510],
 А:[124,254,511,455,455,511,511,511,455,455,455],
 Ц:[462,462,462,462,462,462,462,462,511,511,7],
 Я:[255,511,511,455,455,511,255,119,231,455,455]
 };
 let image=layer(444,96,()=>{
  c.save();c.translate(0,22);let pix=[],start=22;
  Array.from('МОБІЛІЗІЦІЯ').forEach((k,i)=>{
   let width=k==='І'?5:9;
   for(let y=0;y<55;y++){
    let skew=floor((54-y)/6);
    for(let x=0;x<width*4;x++)if(masks[k][floor(y/5)]&(1<<(width-1-floor(x/4))))pix.push([start+skew+x,6+y])
   }
   start+=width*4+6;
  });
  let map=new Set(pix.map(([x,y])=>x+y*500));
  function stroke(radius,dy,color){
   for(let [x,y] of pix)if(!map.has(x-1+y*500)||!map.has(x+1+y*500)||!map.has(x+(y-1)*500)||!map.has(x+(y+1)*500))box(x-radius,y+dy-radius,radius*2+1,radius*2+1,color);
  }
  for(let n of [12,8,4,0])stroke(5,n,INK);
  stroke(3,10,'#572344');stroke(3,7,'#942b27');stroke(2,5,'#e54a13');stroke(2,2,'#ff7b09');stroke(2,0,'#fff1a6');
  for(let [x,y] of pix){
   let key=x+y*500, color=y<14?'#fff790':y<23?'#ffeb54':y<32?'#ffdf31':y<36?'#ffcd15':y<43?'#ffb411':y<50?'#ffa012':'#ff8b14';
   if(!map.has(key-1000)||!map.has(key-1))color='#ffffd0';
   if(!map.has(key+1000)||!map.has(key+2))color=y<33?'#ffad12':'#f76508';
   dot(x,y,color);
  }
  c.restore();c.translate(52,-65);// folded blue ribbon
  for(let side of [-1,1])for(let y=0;y<20;y++){
   let w=17+floor(abs(y-9)/2),x=170+side*103-(side===-1?w:0);
   row(x,y+74,w,INK);if(y>=3&&y<=16)row(x+3,y+74,w-6,y<14?'#1556a6':'#16427d');
  }
  bevel(61,66,218,27,3,INK);bevel(64,68,212,22,1,'#60dafb');box(64,70,212,19,'#1b79d6');box(64,78,212,11,'#1655b4');row(64,88,212,'#0e3888');
  for(let q of [77,262]){sparkle(q,78,4,'#092b69');sparkle(q,77,3,GOLD)}
  print('ПОТУЖНА',170,73,2,'#082a6b','center',2,1);
  print('ПОТУЖНА',170,71,2,WHITE,'center',2,1);
 });
 return image;
}

function shore(){
 let r=rand(83);
 trees(-10,W*.09,224,16,['#a4ad39','#577437','#28493d','#1e2742'],11);
 trees(W*.9,W+5,224,15,['#cda939','#6c822e','#274643','#182b41'],143);
 box(0,225,W,135,'#101536');
 for(let x=-2;x<W;x+=2){
  let y=225-floor(r()*4);
  box(x,y,3,6,'#386448');
  box(x,y+1,3,3,r()>.45?'#95bd35':'#e5d84c');
 }
 band(226,9,[[0,'#b3db34'],[.6,'#72af30'],[1,'#337543']]);
 band(235,29,[[0,'#dd842f'],[.12,'#ffbf50'],[.38,'#ffd873'],[.74,'#ffc057'],[.95,'#ed8b39'],[1,'#c66039']]);
 band(264,22,[[0,'#7da72d'],[.09,'#ece842'],[.28,'#8dbc28'],[.5,'#489037'],[.85,'#1d5440'],[1,'#132d3a']]);
 band(286,74,[[0,'#15283a'],[.4,'#121936'],[1,'#0e102e']]);
 for(let i=0;i<W*1.1;i++){
  let x=r()*W,y=r()*24+237;
  row(x,y,r()*9+1,r()<.47?'#ffe393':r()<.5?'#e79040':'#ffac44');
 }
 for(let i=0;i<W*.62;i++){
  let x=r()*W;box(x,263+r()*5,r()*14,r()*2,r()>.5?'#ffc550':'#94bc2f');
  box(x,233+r()*4,r()*11,r()*1.5,r()>.4?'#81ad38':'#ffc84f')
 }
 for(let i=0;i<W*.91;i++){
  let x=r()*W,y=266+r()*23;
  let color=y<270?'#e2ec42':y<275?'#76b933':y<281?'#2c7644':'#194246';
  row(x,y,2+floor(r()*7),color);segment(x,y,x-2,y-2,color);
 }
}
function shrub(x,y,d,s){
 let r=rand(s);
 let group=[];
 for(let i=0;i<48;i++){
  let dx=(r()-.5)*d*2,dy=-r()*d*.87*(1-abs(dx/d)*.65),rad=(.075+r()*.14)*d;
  group.push([x+dx,y+dy,rad]);
 }
 for(let [k,color] of [[0,'#53a436'],[1,'#238143'],[2,'#14524a'],[3,'#112c40'],[4,'#101634']]){
  for(let [x0,y0,rad] of group)ellipse(x0,y0+floor(k*d*.098),rad,rad*.86,color)
 }
 for(let i=0;i<d*3;i++){
  const [tx,ty]=group[floor(r()*group.length)];
  let u=tx+r()*6,v=ty+r()*d*.34;
  let color=r()>.5?'#184344':'#166242';
  box(u,v,2,2,color);row(u+2,v-1,2,color)
 }
}
function flower(x,y,n,red){
 segment(x,y,x+2,y+n,'#0b252d',2);segment(x,y+1,x+2,y+n,'#418050');segment(x+1,y+7,x-3,y+3,'#5da53e',2);
 let sh=red?'#dc2540':'#e38513',lit=red?'#ff5542':'#fff059';
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(abs(i)+abs(j)===1)box(x+2*i-2,y+j*2-1,4,4,sh);
 box(x-2,y-3,4,3,lit);box(x-4,y-1,2,2,lit);box(x+2,y-2,2,3,lit);
 box(x-1,y-1,3,3,'#361f32');dot(x,y-1,'#663126');
}
function foreground(){
 let r=rand(118);
 for(let s of [0,1]){
  let px=a=>s?W-a:a,w=min(W*.27,170);
  shrub(px(0),307,55,s+78);shrub(px(w*.41),330,53,s+31);shrub(px(w*.72),353,53,s+38);
  for(let i=0;i<55;i++){
   let x=r()*w,y=266+84*x/w+r()*26,len=7+r()*21;
   segment(px(x),y+len,px(x-8),y,'#101731',3);segment(px(x),y+len-2,px(x+9),y+6,'#112637',2);
  }
  for(let i=0;i<11;i++){
   let x=r()*w*.88;
   flower(px(x),254+87*x/w+r()*23,14,i%3!==0);
  }
  shrub(px(6),378,78,92+s)
 }
}
function drawScene(t){
 draw(town,0,0);
 for(let n=0;n<27;n++){
  let x=(n*237+52)%W,y=(n*73+17)%83;
  if(sin(t*2+n)>.65)sparkle(x,y,sin(t*2+n)>.96?2:1,'#c7f6ff');
 }
 for(let i=0;i<39;i++){
  let x=(i*67+t*(i%2?3:-4)+W*12)%W, y=200+i*63%24;
  if(sin(t*3+i*7)>-.25)row(x,y,2+i%6,y<205?'#ffd79b':'#a2f6ff');
 }
 for(let i=0;i<6;i++){
  let x=(W*.67+t*5+(i%3)*13+floor(i/3)*42)%W,y=147+(i%3===1?-5:1)+sin(t+i)*1.5+floor(i/3)*8;
  let h=round(1.4*sin(t*4+i));
  segment(x,y,x+3,y-h,'#532e52');segment(x,y,x-3,y-h,'#532e52')
 }
 draw(branches,0,0);
}
function titleArt(t){
 let scale=min(1.02,(W-10)/444), w=round(444*scale),h=round(96*Math.min(1.06,scale**.65));
 let x=(W-w)>>1,y=round(136-h+sin(t*2)*1.2);
 draw(insignia,x,y,w,h);
 for(let [u,v,offset] of [[54,8,0],[320,52,1],[412,6,2],[204,38,3]]){
  let rr=round(5*sin(t*2+offset*3)**13);
  if(rr>0)sparkle(x+u*scale,y+(v+22)*h/96,rr,'#fffffa');
 }
}
let town, branches, insignia;
function cumulus(x,base,span,height,seed){
 let r=rand(seed),blobs=[];
 for(let i=0;i<36;i++){
  let u=r()*2-1,k=.16+r()*.55,p=height*(1-u*u)*(.45+r()*.48);
  blobs.push([x+u*span*.88,base-p*(1-k),max(3,height*(k+.05)),p*k+2]);
 }
 c.save();c.beginPath();c.rect(0,0,W,base);c.clip();
 for(let [off,col] of [[-2,'#fff6bf'],[0,'#ffdda0'],[4,'#ffbb8b'],[10,'#f98c83'],[16,'#dc7090'],[24,'#ac6596']]){
  for(let [cx,cy,a,b] of blobs)ellipse(cx,cy+off,a,b,col)
 }
 c.restore();
 for(let i=0;i<16;i++)box(x+(r()-.5)*span*2,base+r()*7,r()*span*.34,1+r(),r()<.6?'#ffad86':'#ffce92');
}
function skyline(y,seed,lo,hi,dark,mid,light){
 let r=rand(seed);
 for(let x=-3;x<W;){
  let ht=floor(lo+(hi-lo)*r()*(.4+abs(x/W-.54)*1.3)),w=4+floor(r()*13);
  if(r()<.16)ht+=8;
  box(x,y-ht,w,ht,dark);box(x,y-ht,w*(x<W*.5?.28:.67),ht,mid);
  if(r()>.36)box(x+1,y-ht-r()*5,w*.62,5,dark);
  if(r()>.75)box(x+3,y-ht-r()*11,1,12,mid);
  row(x,y-ht,w,light);
  for(let j=3;j<ht;j+=4)for(let k=1;k<w-2;k+=3)if(r()<.53)box(x+k,y-ht+j,2,1,r()>.6?'#ffc275':light);
  x+=w-1;
 }
}
function dome(x,y,s){
 function b(u,v,w,h,col){box(x+u*s,y+v*s,max(1,w*s),max(1,h*s),col)}
 b(0,-25,1,12,'#612d47');b(-2,-22,5,1,'#894033');b(-1,-19,3,3,'#ffc33b');b(0,-18,1,2,'#fffb85');
 for(let i=0;i<16;i++){
  let w=[0,1,1,2,3,4,5,6,7,7,7,7,7,6,5,5][i];
  b(-w,i-16,w*2+1,1.4,'#712d4c');b(-w+1,i-16,w*2-1,1.4,'#c25531');
  b(-w*.32,i-16,w*1.25,1.4,'#f9a62b');b(w*.32,i-16,w*.5,1.4,'#ffee72');
  if(i>4&&i<11)b(w*.4,i-16,1.4,1.4,'#fffbd2');
 }
 b(-6,0,13,13,'#603662');b(-2,0,9,13,'#bd6264');b(4,0,2,13,'#ffad64');
 for(let k of [-4,0,4]){b(k,3,1.8,7,'#362a59');b(k,3,1,1,'#ffc766')}
 b(-7,0,15,1,'#fec366');b(-7,11,15,2,'#4a315c');
}
function cathedral(x,y,s){
 function b(u,v,w,h,col){box(x+u*s,y+v*s,w*s,h*s,col)}
 b(-34,-19,68,20,'#583159');b(-25,-26,43,20,'#804261');b(-26,-31,51,7,'#3b3459');b(-21,-36,41,6,'#39405c');
 for(let dx of [-22,22]){
  b(dx-7,-33,15,34,'#452c55');b(dx,-33,7,31,'#ad5362');dome(x+dx*s,y-37*s,.84*s);
 }
 b(-13,-39,27,38,'#522e5a');b(-7,-40,20,39,'#ac505d');b(8,-39,5,37,'#f39868');
 b(-15,-38,31,2,'#332952');b(-13,-36,26,1,'#f9a364');
 for(let i=-2;i<=2;i++){b(i*5,-31,3,8,'#39294e');b(i*5,-32,2,1,'#fcd080')}
 b(-15,-21,31,3,'#492c54');dome(x,y-52*s,s*1.21);
 for(let dx of [-33,-11,12,33]){b(dx-6,-18,11,17,'#4b3057');dome(x+dx*s,y-21*s,s*.65)}
 for(let i=-6;i<=6;i++)b(i*5,-10,2,6,i%3?'#281e46':'#ff9b55');
}
function viaduct(start,end,base,peak){
 let w=end-start,middle=start+w*.59;
 for(let f of [.18,.34,.59,.78,.93]){
  let x=start+w*f;
  box(x-2,base,5,198-base,'#423365');box(x-2,base,1,198-base,'#b46769');box(x-4,base+2,9,2,'#522f58');box(x-4,195,9,3,'#362a51');
 }
 for(let side of [-1,1])for(let i=1;i<=9;i++){
  let ln=max(5,min(w*.39,85))/9;
  segment(middle+side*3,peak+4+i*2,middle+i*ln*side,base-2,i%2?'#88465f':'#bd655d');
 }
 segment(middle-1,peak,middle-6,base,'#3b2951',4);segment(middle,peak,middle+5,base,'#482e55',4);
 segment(middle-1,peak,middle-6,base,'#ed8b5d');row(middle-1,peak,5,'#ffd264');row(middle,peak-1,3,'#e73337');
 box(start,base,w,4,'#30254d');row(start,base-1,w,'#f59e67');row(start,base+1,w,'#684265');
 for(let x=start+3;x<end;x+=13){box(x,base-5,1,5,'#502d58');row(x-2,base-5,3,'#412d5a');row(x-2,base-4,2,'#ffef93')}
 for(let x=start+13;x<end-10;x+=36){box(x,base-3,7,3,'#53325b');row(x,base-3,6,'#e35e48');dot(x-1,base-2,'#fff697')}
}
function trees(x0,x1,y,high,cols,seed){
 let r=rand(seed);
 for(let x=x0;x<x1;x+=2){
  let h=(.27+.73*r())*high,rad=r()*4+1;
  for(let j=0;j<cols.length;j++){
   ellipse(x,y-h+rad+j*1.4,rad,rad,cols[j]);box(x-rad,y-h+rad+j*1.4,rad*2+1,max(1,h-rad-j*1.4+3),cols[j])
  }
 }
}
function city(){
 let r=rand(375);
 band(0,200,[[0,'#162765'],[.20,'#3151a0'],[.36,'#5084d0'],[.52,'#84c9ef'],[.66,'#ffb6a0'],[.83,'#ff8861'],[1,'#ffcc62']]);
 for(let i=0;i<W*.17;i++){let x=r()*W,y=r()*76;dot(x,y,r()>.6?'#d4e5fd':'#7597d6')}
 let sun=W*.54;
 for(let i=0;i<12;i++)ellipse(sun,176,116-i*7,56-i*3,'#ffce4113');
 ellipse(sun,178,31,31,'#ffcc5b');ellipse(sun,178,28,28,'#fff4a4');ellipse(sun,177,26,26,'#ffffd2');
 for(let i=0;i<16;i++)box(r()*W,119+r()*56,r()*70+5,1+r()*.8,i%3?'#ffb06d':'#ffe299');
 for(let i=0;i<7;i++)row(sun-26,168+i*4,53,'#ffc85b'+(10+i*10).toString(16).padStart(2,'0'));
 let scale=min(1,W/500);
 for(let s of [0,1]){
  let px=f=>s?W-f:f;
  for(let [x,y,w,h,key] of [[60,141,157,38,46],[-2,123,98,82,156],[94,105,44,18,12],[9,92,65,38,100],[76,61,46,16,62],[2,56,32,12,161],[146,157,75,13,130]])cumulus(px(x*scale),y,round(w*scale),round(h*scale),key+s)
 }
 skyline(194,4,11,39,'#bc5973','#d9756d','#ffad6a');
 skyline(196,83,6,26,'#6e466e','#975174','#db7068');cathedral(W*.17,191,.55+.45*scale);
 if(W>380){
  let x=round(W*.055);
  segment(x,113,x-6,186,'#553056',2);segment(x,113,x+5,186,'#553056',2);
  box(x,87,1,87,'#482c57');box(x-1,100,3,22,'#543058');box(x-2,112,5,6,'#693259');
  box(x-3,133,7,6,'#734266');row(x-3,134,7,'#f5a56f');row(x-2,104,5,'#ff9961');dot(x,86,'#ff5550');
 }
 viaduct(round(W*.61),W,181,round(135-13*scale));
 trees(-4,W*.3,191,16,['#b04b62','#814060','#462c53'],4);
 trees(W*.29,W*.47,194,7,['#b04b62','#814060','#462c53'],77);
 trees(W*.93,W,193,14,['#b04b62','#814060','#462c53'],99);
 box(0,194,W,3,'#36234a');
 for(let i=0;i<W*.15;i++)row(r()*W,192+r()*4,r()*3,i%2?'#ff9655':'#ffdd6e');
 band(197,40,[[0,'#764b93'],[.23,'#6866b4'],[.36,'#448dd0'],[.56,'#33afd8'],[.89,'#2076bc'],[1,'#194984']]);
 for(let i=0;i<W*1.3;i++){
  let x=floor(r()*W),y=197+floor(r()*36),len=1+r()*(y-180)*.34;
  let col=['#274d99','#5b60a2','#58d7e9','#8ce9e9','#5286c2','#516ebb'][floor(r()*6)];
  if(y<205&&r()>.28)col=r()>.5?'#ff9177':'#e9808e';
  row(x,y,len,col)
 }
 for(let i=0;i<176;i++){
  let dx=(r()-.5)*145*r();
  row(sun+dx-4,197+r()*31,r()*21,abs(dx)>18?'#ffae65':i%2?'#ffe479':'#fff4a0')
 }
 shore();
}

"use strict";
const avatarCache=new Map();
const cloths=[
 ['#732744','#d3293c','#ff5441','#ff9c59','#663045','#153977','#325fb7','#5ca5e5'],
 ['#412f82','#7051d6','#9565f1','#e5b8ff','#322951','#25335d','#54607b','#9096a4'],
 ['#783621','#eb7010','#ffa914','#ffe05a','#6b3d32','#17427a','#2564ac','#59b4dc'],
 ['#173470','#1b75cb','#22acf6','#9eeafa','#3c3059','#322342','#4d4369','#7e719a'],
 ['#962552','#c0366b','#f85c95','#ffc08b','#542545','#163558','#37618c','#60aac4']
];
const skins=[['#ffdfb1','#ffb87a','#dc7755'],['#ffe6c5','#ffc987','#dd8057'],['#ffe4c4','#f9b883','#cd6d51']];
const hairsets=[['#341e36','#683336','#ac5430','#ed8542'],['#793930','#c36a32','#f1b334','#ffec8c'],['#281d33','#392840','#644052','#976154'],['#3b2032','#9d3929','#eb6027','#ffad4d'],['#341e36','#683336','#ac5430','#ed8542']];
const uniforms={lead:['#093732','#096034','#11964b','#52d96c','#0c3430','#063f31','#087541','#25b35c'],soldier:['#32362c','#566333','#919947','#cad365','#2b392b','#303d30','#566533','#909447']};
const gait=[
 [[12,27,7,30],[19,27,23,32]],[[11,27,6,26],[19,28,21,33]],[[14,28,10,26],[17,30,16,34]],[[18,27,14,30],[13,30,10,34]],
 [[19,27,23,32],[12,27,7,30]],[[19,28,21,33],[11,27,6,26]],[[17,30,16,34],[14,28,10,26]],[[13,30,10,34],[18,27,14,30]]
];
let portrait=null;
function runner(kind,variant,frame){
 let id=kind+'-'+variant+'-'+frame;
 if(avatarCache.has(id))return avatarCache.get(id);
 let lead=kind==='lead',army=kind==='soldier',civil=kind==='civil',v=variant%5;
 let [sk,shade,flush]=skins[lead?0:v%3],hair=hairsets[lead?3:v];
 let [deep,dark,mid,lit,under,pd,pm,pl]=uniforms[kind]||cloths[v];
 let camo='#303c2d',sand='#b2ae61',sole=lead?'#12182b':army?'#29262c':'#effdff',black='#1c1932';
 let img=layer(34,39,()=>{
  let standing=civil&&frame===8,step=standing?2:frame%8,lift=[2,1,0,0,2,1,0,0][step];
  function limb(a,b,d,e,s,color){segment(a-floor(s/2),b-floor(s/2),d-floor(s/2),e-floor(s/2),color,s)}
  function leg(index){
   let back=index===1;
   if(standing){
    let x=back?17:10;
    bevel(x,22,6,13,1,black);box(x+1,23,4,11,back?pd:pm);box(x+1,25,1,7,back?pm:pl);
    row(x+1,30,4,pd);bevel(x-1,33,8,5,1,black);box(x,34,5,2,'#c62b44');dot(x+5,35,'#ff785a');row(x,36,6,sole);return
   }
   let [kx,ky,tx,ty]=gait[step][index];
   let tone=back?pd:pm;
   limb(14,23-lift,kx,ky-lift,5,black);limb(kx,ky-lift,tx,ty-lift,5,black);
   limb(14,23-lift,kx,ky-lift,4,tone);limb(kx,ky-lift,tx,ty-lift,4,tone);
   if(!back){limb(15,23-lift,kx+1,ky-1-lift,1,pl);row(kx-1,ky-lift,3,pd);if(army){box(kx,ky-2-lift,2,2,sand);box(tx-1,ty-3-lift,2,2,camo)}}
   let x=tx-2,y=ty-lift-1;
   bevel(x-1,y-1,8,5,1,black);box(x,y,4,2,army?'#54402c':civil?'#c62b44':'#354159');box(x+4,y+1,2,1,civil?'#ff6550':'#61403e');
   row(x,y+2,6,sole);row(x+1,y,2,civil?WHITE:'#8a7160');
  }
  function arm(back){
   let p=cos(step*.79)*(back?1:-1), x=back?18:13,y=17-lift;
   let ex=x+round(p*6)-1,ey=y+5-round(abs(p)*2),fx=ex+round(2+p*3),fy=ey-round(3*p)-1;
   if(standing){x=back?20:11;ex=back?22:10;ey=21;fx=ex;fy=26}limb(x,y,ex,ey,6,black);limb(ex,ey,fx,fy,5,black);
   limb(x,y,ex,ey,4,back?deep:mid);limb(ex,ey,fx,fy,3,back?dark:mid);
   if(!back){limb(x,y-1,ex,ey-1,1,lit);box(ex-1,ey,2,1,dark);
    if(army){box(x-2,y,3,2,'#257cce');row(x-2,y+1,3,'#ffdf30');box(ex-1,ey-1,2,2,camo)}
   }
   bevel(fx-2,fy-2,5,5,1,black);box(fx-1,fy-1,3,3,back?flush:shade);box(fx-1,fy-1,3,2,back?shade:sk);
  }
  leg(1);arm(true);leg(0);
  c.save();c.translate(0,-lift);
  if(army){bevel(6,14,7,10,1,black);box(7,15,5,7,deep);box(7,16,3,5,dark);row(7,18,4,sand)}
  bevel(10,14,12,11,2,black);box(11,15,10,8,dark);box(14,16,7,6,mid);
  row(11,23,9,deep);row(14,24,6,black);box(9,20,3,3,deep);
  if(lead){
   box(16,15,5,4,WHITE);box(17,17,3,4,WHITE);row(17,17,3,'#ed9824');box(18,18,2,4,'#ffce27');dot(18,21,'#ff8223');
   segment(14,16,16,20,lit);segment(15,18,17,23,deep);row(12,22,3,lit);dot(18,23,GOLD)
  }else if(army){
   box(12,16,8,6,deep);box(13,17,7,4,dark);box(16,18,2,2,camo);box(13,19,2,2,mid);row(11,22,10,'#242632');
   box(12,21,3,3,'#635735');box(17,21,3,3,'#998245');row(12,21,2,sand);
  }else{
   bevel(8,14,9,6,2,dark);row(10,15,6,lit);row(13,17,7,lit);box(18,18,1,5,WHITE);box(15,19,1,2,WHITE);row(13,22,4,dark)
  }
  c.restore();arm(false);
  c.save();c.translate(civil?1:0,-lift);
  // Three-quarter face, ears, jaw, nose and hair
  bevel(12,5,14,12,3,hair[0]);bevel(14,6,12,11,2,flush);
  bevel(15,5,11,10,2,shade);box(18,7,8,7,sk);row(16,14,8,shade);
  box(25,10,2,3,shade);box(26,10,1,2,sk);
  box(12,10,4,4,shade);box(13,11,2,2,flush);row(13,10,2,sk);
  box(11,6,5,4,hair[1]);box(15,8,2,4,hair[0]);
  if(army){
   bevel(10,2,16,9,3,black);bevel(11,3,14,7,2,dark);bevel(13,3,12,6,2,mid);
   row(14,3,8,lit);row(12,5,4,lit);box(17,4,3,2,dark);box(21,5,3,2,deep);box(14,6,2,2,camo);
   box(11,8,16,2,deep);row(13,8,14,sand);box(11,9,3,4,dark);row(13,10,2,sand);box(14,10,2,3,hair[2]);row(11,13,4,hair[1]);
   box(16,11,1,4,dark);row(17,15,7,deep);box(19,11,2,2,black);box(24,11,1,2,black);row(21,14,3,flush);
  }else{
   bevel(11,4,15,6,2,hair[0]);box(12,5,13,3,hair[1]);
   if(lead){
    bevel(13,3,15,5,2,hair[0]);box(12,2,3,4,hair[0]);row(10,3,4,hair[0]);box(15,2,10,4,hair[1]);row(17,1,8,hair[0]);
    row(17,2,7,hair[3]);row(13,4,13,hair[2]);row(12,5,8,hair[2]);row(14,5,3,hair[3]);row(12,6,2,hair[2]);row(20,4,5,hair[3]);
    row(15,9,12,black);box(17,10,5,2,black);row(18,12,3,black);box(23,10,4,2,black);row(24,12,2,black);
    row(18,10,2,'#8197b0');dot(18,11,'#fff4c8');row(24,10,2,'#8197b0');
    row(20,14,6,hair[0]);row(19,15,3,hair[0]);row(24,15,2,hair[0]);row(21,14,4,hair[1]);
   }else{
    if(v===0||v===3){
     bevel(14,2,14,6,2,hair[0]);box(12,3,13,4,hair[1]);row(14,3,10,hair[2]);row(17,4,9,hair[2]);row(19,3,4,hair[3]);row(12,5,4,hair[2]);box(16,7,3,2,hair[1]);box(23,7,3,1,hair[1]);
    }else if(v===1){
     bevel(11,3,13,5,2,hair[1]);box(14,3,9,3,hair[2]);row(15,3,7,hair[3]);box(12,4,4,2,hair[2]);box(18,7,2,2,hair[2]);
    }else{
     for(let k=0;k<4;k++){bevel(11+k*4,3-k%2,5,5,1,hair[1]);row(12+k*4,4-k%2,3,hair[2])}
    }
    box(18,10,3,3,WHITE);box(24,10,2,3,WHITE);box(18,10,2,3,black);box(24,10,1,3,black);
    row(17,9,2,hair[0]);row(19,8,2,hair[0]);row(23,8,2,hair[0]);dot(25,9,hair[0]);box(21,14,4,2,black);row(22,15,2,'#f46b59');row(16,13,2,flush);
   }
  }
  if(lead&&portrait){c.clearRect(8,0,21,17);draw(portrait,10,0,18,17)}
  c.restore();
 });
 let outlined=layer(34,39,()=>{
  for(let [x,y] of [[0,1],[0,-1],[-1,0],[1,0]])draw(img,x,y);
  c.globalCompositeOperation='source-in';box(0,0,34,39,INK);c.globalCompositeOperation='source-over';draw(img,0,0);
 });
 avatarCache.set(id,outlined);return outlined;
}
// Four views adapted for the game from the supplied character sheet.
const actorPalette={k:'#140f13',h:'#211918',b:'#382824',r:'#53382d',d:'#804c39',q:'#b36d50',t:'#d68d64',s:'#f3b787',p:'#ffcc9e',w:'#ffe4c2',g:'#624437'};
const headFront=[
'.......kkkkkkkk.......',
'.....kkhhbbhhhhkk.....',
'....khbbbbrbbbbhhk....',
'...khbbbhhhhhhbbbhk...',
'..khbbhhhbbhhhhhhbhk..',
'..khhhbrqqddqqrrbhhk..',
'..khbrtsssttssstqbhk..',
'..khqsspppsspppssth k.'.replace(' ',''),
'..khqssppppppppssthk..',
'..khtstsssssssststhk..',
'..khtqbbbqtstqbbbqhk..',
'.ktbtbhkkbttbhkkhbtkt.',
'.kqttqswkqstqkwstttqk.',
'.kqtsttttssstttttstqk.',
'.kqtsppssppsstsppstqk.',
'..kqsssstsqdtsssstqk..',
'...bqttqqdrrdqqttqb...',
'...khqqbrbbbbrbqqhk...',
'...khqbhhqttqhhbqhk...',
'....kbtqqddddqqtbk....',
'....khbtssddsstbhk....',
'.....khbqttttqbhk.....',
'......khbbbbbbhk......',
'.......kkhhhhkk.......',
'.........kkkk.........'];
const headRight=[
'......kkkkkkkkk........',
'....kkhhbbbbbbhkk......',
'...khbbrbbbhhhbbhk.....',
'..khbrbbhhhhhhhhbhk....',
'.khbbbhhhhhbbbbhhhk....',
'.khbhhhhhbrrqqtqbhk....',
'khhhhhhhbrtssppstqk....',
'khhhhhhbbrqssppsptk....',
'khhhhbbbrttssppsstk....',
'khhhbbbdtttsssssqqk....',
'.khhbbqttsssstbbbhk....',
'.khbbqstttsssttbhhk....',
'.khbqtddtsssspswktqk...',
'.khbqsbqtspsspsttstqk..',
'..kbqtdqtsppppsspssk...',
'..kbrqstqsspppsssqdk...',
'..kbbrqtqssssstqrbk....',
'...kbtttdqsststbhhk....',
'...kqttttbqttqqqqtk....',
'...ktssstbhbrrttqbk....',
'...ksssstbhhbbrrrbk....',
'...ktssstqrhhhhh hk.....'.replace(' ',''),
'....ktsttqdrbhhhk......',
'.....kqtqqddkkk........',
'......kkk..............'];
const headRear=[
'.......kkkkkkkk.......',
'.....kkhhbbhhhhkk.....',
'....khbbbbbbbbbhhk....',
'...khbbbhhhhbbbbrhk...',
'..khbbhhbbbbhhhbbbhk..',
'..khbhhbrbbhhhhhhbhk..',
'..khhhhbbhhhhhhhhhhk..',
'..khhhhhhhhhhhhhhhhk..',
'..khhhhhhhhhhhhhhhhk..',
'..kbhhhhhhhhhhhhhbhk..',
'..kbbhhhhhhhhhhhbbbk..',
'.ktbbbhhhhhhhhhbbbttk.',
'.kqtbbrhhhhhhhrbbttqk.',
'.kqtrbbbhhhhhbbbrttqk.',
'.kqtqbbbbbbbbbbbqttqk.',
'..kqtrbbbbbbbbbrttqk..',
'...kqqrrrbbrrrrqqtk...',
'...ktqqdrrrrrrdqqtk...',
'....ktqqqqqqqqqqtk....',
'....ktsssssssssstk....',
'....ktsssppppssstk....',
'....kqssssssssssqk....',
'.....kqqttttttqqk.....'];
// All outfits use the original 56 x 68 pose, face, timing and outline.
const wardrobe={
 team:['#643714','#be710a','#ffbf13','#ffe568','#fff6bc','#edac09','#ffde4b'],
 sport:['#7e4036','#bc6a4d','#ecaa7e','#ffca96','#ffdaab','#f0ae09','#ffdd4b'],
 orange:['#722919','#b74017','#ec6017','#ff9231','#ffb970','#dd5114','#ff852e'],
 bee:['#0f1018','#191820','#282635','#45434d','#60616b','#e19b6b','#ffc591'],
 pink:['#72233f','#ab3459','#de557e','#fa89a8','#ffc3d3','#b49780','#ddc7ac']
};
function actorFrame(step,dir,id='standard'){
 let key='sheet-'+id+'-'+step+'-'+dir;
 if(avatarCache.has(key))return avatarCache.get(key);
 let side=dir===0||dir===2,back=dir===3,dx=dir===2?-1:1;
 const black='#110f17',team=id==='team',sport=id==='sport',bee=id==='bee',pink=id==='pink',orange=id==='orange',classic=!wardrobe[id];
 const [seam,dark,olive,light,edge,pants,shine]=wardrobe[id]||['#302719','#413421','#635235','#806b45','#a38c5a','#28262c','#413d40'];
 const gold='#ffcb16',blue='#114cb0',navy='#092b71',snow='#fffaeb';
 function crest(x,y){row(x,y+3,5,gold);box(x,y,1,3,gold);box(x+4,y,1,3,gold);box(x+2,y-1,1,6,gold);dot(x+1,y+2,gold);dot(x+3,y+2,gold)}

 let p=step*Math.PI/4,A=round(11*cos(p)),bob=[0,1,2,1,0,1,2,1][step];
 let pic=layer(56,68,()=>{
  function stick(x,y,u,v,w,col){segment(x-floor(w/2),y-floor(w/2),u-floor(w/2),v-floor(w/2),col,w)}
  function leg(sign){
   let wave=cos(p+(sign<0?Math.PI:0)),lift=max(0,sin(p+(sign<0?Math.PI:0)));
   let x=28+(side?2*sign:sign*5),y=44+bob,ex=x+(side?round(7*wave+3*lift):round(sign*wave)),ey=53-round(lift*4)+bob,tx=x+(side?round(12*wave-6*lift):sign),ty=62-round(lift*6)-(side?0:round(2*(1-wave)));
   let far=side&&sign<0,col=far?(classic?'#1f1e25':bee?'#ac684d':pink?'#87695d':orange?'#aa3814':'#c87d08'):pants;
   stick(x,y,ex,ey,10,black);stick(ex,ey,tx,ty,9,black);
   stick(x,y,ex,ey,8,col);stick(ex,ey,tx,ty,7,col);
   stick(x-3,y,ex-3,ey-1,1,shine);stick(ex-2,ey,tx-2,ty,1,shine);
   if(classic){
   row(ex-2,ey+1,4,black);row(ex-1,ey,4,shine);box(x-4,y+2,6,3,'#1e1c23');row(x-4,y+2,6,shine);
   }else{
    row(ex-2,ey+1,4,far?seam:bee?'#b96d51':pink?'#805d58':orange?dark:'#c57a09');
    row(ex-1,ey,4,shine);
    if(team&&side){stick(x,y,ex,ey,2,navy);stick(ex,ey,tx,ty,2,blue)}
    if(team||sport||bee){
     const hem=sport?.69:.37,hx=round(x+(ex-x)*hem),hy=round(y+(ey-y)*hem);
     stick(x,y,hx,hy,8,bee?'#201e28':far?navy:blue);
     if(bee){row(hx-3,hy+1,7,gold);row(hx-3,hy,7,blue)}
     else {row(hx-3,hy+2,7,navy);if(!back&&sign===1&&!side)crest(x-2,y+1)}
    }else{row(tx-2,ty-3,5,pink?'#765954':dark);row(tx-2,ty-4,5,shine)}
   }
   let l=tx-4+(side?0:sign);
   if(!classic){
    const n=side?12:9;
    bevel(l,ty-2,n,7,1,black);box(l+1,ty-1,6,4,team?blue:pink?'#563937':'#303039');row(l+1,ty+1,n-2,team?'#448bf1':'#54505a');row(l+2,ty-1,4,bee?gold:orange||pink?'#806660':snow);row(l+1,ty+3,n-2,orange||pink?'#4a3c3d':snow);return
   }
   bevel(l,ty-2,side?12:9,7,1,black);box(l+1,ty-1,6,4,dark);box(l+1,ty+1,side?10:7,2,olive);row(l+1,ty+1,side?9:6,light);row(l+2,ty-1,4,light);row(l+1,ty+3,side?9:7,'#443523');
  }
  function arm(sign){
   let x=side?27:28+sign*11,front=sign>0,wave=-sign*A;
   let y=30+bob,ex=x+(side?wave:sign*3),ey=y+8-round(abs(wave)*.35),fx=ex+(side?6+round(wave*.34):-sign*2),fy=ey+(side?1-round(wave*.54):round(wave*.68));
   if(!side){ey=y+9+round(wave*.24);fy=ey+2+round(wave*.69);fx=x+sign*(wave>1?2:0)}
   let mid=side&&!front?dark:olive;
   stick(x,y,ex,ey,9,black);stick(ex,ey,fx,fy,8,black);
   if(classic){
   stick(x,y,ex,ey,7,mid);stick(ex,ey,fx,fy,6,mid);
   stick(x-2,y-2,ex-2,ey-1,2,light);stick(x+3,y+1,ex+2,ey,1,seam);row(ex-2,ey,5,dark);row(ex-2,ey+2,3,seam);
   }else{
    let far=side&&!front,base=bee?'#efa976':pink?'#e7dcd3':olive,hi=bee?'#ffd09a':pink?snow:light,lo=bee?'#b86548':pink?'#ac9698':dark;
    stick(x,y,ex,ey,7,far?lo:base);stick(ex,ey,fx,fy,6,far?lo:base);
    stick(x-2,y-2,ex-2,ey-1,2,far?base:hi);stick(ex-1,ey-1,fx-1,fy-1,1,hi);
    row(ex-2,ey,4,lo);row(ex-1,ey+1,3,base);
    if(team||bee){
     let cap=team?blue:front?gold:olive;
     stick(x,y,round(x+(ex-x)*.38),round(y+(ey-y)*.38),7,cap);
     row(x-2,y-3,5,team?'#4a91fc':front?'#fff087':light);
     if(team&&!far)crest(x-2,y-1)
    }
    if(pink){let a=round(fx*.72+ex*.28),b=round(fy*.72+ey*.28);stick(a,b,fx,fy,6,'#545569');row(a-2,b,4,'#abaec6')}
   }
   bevel(fx-3,fy-2,7,7,1,black);box(fx-2,fy-1,5,5,'#be7656');box(fx-2,fy-1,5,3,'#f6bb88');row(fx-1,fy-1,3,'#ffdaad');dot(fx+1,fy+2,'#9d5941')
  }
  leg(-1);leg(1);if(side)arm(-1);
  c.save();c.translate(0,bob);
  let l=side?19:16,w=side?18:24;
  bevel(l-1,25,w+2,21,3,black);bevel(l,26,w,19,2,olive);
  box(l,31,3,12,dark);box(l+w-3,30,2,13,dark);row(l,43,w,seam);row(l+2,44,w-4,light);
  if(classic){
  segment(l+1,39,l+8,36,dark,2);row(l+4,41,5,dark);row(l+5,40,5,light);
  segment(l+w-3,40,l+w-7,37,dark,2);
  if(!back&&!side){box(27,29,2,16,seam);box(28,29,1,16,edge);box(31,32,6,3,seam);row(32,33,4,light)}
  if(side){box(35,29,1,14,light);row(31,42,4,light)}
  bevel(20,18,16,10,2,black);box(21,19,14,7,'#ce865c');box(23,22,11,5,'#f5b280');
  if(side){
   bevel(15,21,15,11,3,black);bevel(16,22,13,9,3,dark);
   row(18,23,9,light);segment(18,24,32,26,olive,3);segment(17,27,23,25,seam,2);
   segment(24,25,34,28,seam,2);segment(25,24,34,27,light,1)
  }else{
   for(let i=0;i<10;i++){
    let size=12-max(0,i-3),y=22+i;
    row(28-size,y,2*size+1,black);row(29-size,y,2*size-1,i<2?light:i===8?dark:olive);
    if(!back){let gap=max(0,8-i);row(28-gap,y,2*gap+1,seam);if(gap>1)row(29-gap,y,2*gap-1,i<5?'#efab78':'#323729')}
   }
   for(let sign of [-1,1]){segment(28+sign*11,26,28+sign*4,29,dark,2);segment(28+sign*10,25,28+sign*5,27,light)}
  }
  if(back){
   for(let i=0;i<12;i++){
    let width=11-max(0,i-3);
    row(28-width,22+i,width*2+1,black);
    if(i<11)row(29-width,22+i,width*2-1,i===0?light:i<3?dark:i===3?light:i>=9?dark:olive);
   }
   row(21,28,10,light);row(25,29,8,dark);row(25,39,8,dark);
  }
  }else{
   bevel(20,18,16,10,2,black);box(21,19,14,7,'#ce865c');box(23,22,11,5,'#f5b280');
   const z=side?34:28;
   if(team){
    box(l+1,27,w-2,7,blue);row(l+2,27,w-4,'#3879d9');row(l+1,33,w-2,navy);
    bevel(l+2,24,w-4,4,1,gold);row(l+4,25,w-8,light);
    if(!back){
     segment(z-6,26,z,31,snow,2);if(!side)segment(z+6,26,z,31,snow,2);
     box(z,31,2,13,snow);if(!side)crest(31,29)
    }
    row(l+3,39,6,dark);row(l+5,38,5,light);row(l+1,44,w-2,blue)
   }else if(sport){
    row(l+1,27,w-2,olive);row(l+3,28,w-6,light);
    if(!back){
     for(let a of side?[29]:[19,30]){
      row(a,34,7,dark);row(a,33,6,'#df9065');row(a+1,32,5,light);row(a+3,32,2,'#ac5844')
     }
     box(z-1,30,1,5,'#d78966');row(z-1,40,2,seam);row(z,41,2,light)
    }else{
     box(27,28,2,12,'#d9916b');segment(20,33,25,36,dark,1);segment(36,33,31,36,dark,1)
    }
    row(l+1,42,w-2,black);row(l,43,w,navy);row(l+1,44,w-2,blue)
   }else if(orange){
    if(!back){
     for(let a=0;a<15;a++){
      let b=max(1,5-floor(a/3));row(z-b,27+a,min(2*b+1,l+w-z+b),seam);if(b>1)row(z-b+1,27+a,min(2*b-1,l+w-z+b-1),'#edab7c')
     }
     row(z-4,29,side?6:9,'#a29697');row(z-2,30,4,snow);
     box(side?30:31,32,5,4,snow);row(side?30:31,35,5,'#ccc2c2')
    }
    segment(l+1,39,l+6,36,dark,2);row(l+2,41,6,light);row(l+1,43,w-2,black);row(l+1,44,w-2,seam);box(z-1,43,2,2,edge)
   }else if(bee){
    row(l+3,26,w-6,gold);row(l+5,27,w-10,gold);
    for(let a=0;a<w-2;a++){
     let cut=floor((back?w-3-a:a)*5/w);
     box(l+1+a,31+cut,1,3,gold);box(l+1+a,38+floor((w-3-a)*3/w),1,2,gold)
    }
    row(l+2,44,w-4,blue)
   }else if(pink){
    bevel(l+1,25,w-2,7,2,'#fff3e9');row(l+2,31,w-4,'#d0b4ae');row(l+2,32,w-4,seam);
    row(l+4,36,w-9,light);row(l+6,37,w-12,dark);row(l+4,40,w-9,dark);
    for(let a=0;a<10;a++){
     let b=floor(a/4);row(l-b-1,41+a,w+2*b+2,black);row(l-b,41+a,w+2*b,a===9?seam:a===8?dark:olive)
    }
    segment(l+1,46,l+7,43,dark,2);row(l+8,46,w-10,light);
    for(let a=l;a<l+w;a+=3)row(a,49,2,'#663451')
   }
  }

  c.restore();
  if(!side)arm(-1);arm(1);
  let hx=side?20:17,hy=bob+1;
  if(portrait){draw(portrait,hx,hy,22,24)}
  else pattern(hx,hy,side?headRight:back?headRear:headFront,actorPalette);
  if(sport||bee||pink){
   c.save();c.translate(hx,hy);
   if(sport){
    bevel(-1,0,23,8,3,black);bevel(0,1,21,6,2,'#2d2b36');
    row(4,1,12,'#58515b');row(2,2,6,'#48444e');box(12,2,1,5,'#16151d');
    if(side){bevel(-7,6,14,4,1,black);row(-5,7,11,'#514b54');row(-2,8,8,'#353339');box(6,5,3,2,'#868085')}
    else {box(7,4,8,3,black);row(8,5,6,'#969199');row(1,7,20,'#17141c')}
   }else if(bee){
    bevel(-2,0,26,10,4,black);bevel(-1,1,24,8,3,'#967444');bevel(1,1,20,6,2,'#bc9b5f');
    row(5,1,12,'#e8cd87');row(2,3,6,'#d7bd7c');row(0,8,22,'#493821');
    if(side){
     box(0,6,5,6,'#80603a');row(2,6,3,'#3b2f25');row(18,8,7,'#b09158');
     segment(5,9,9,19,'#342d26',1)
    }else{box(8,2,7,5,'#5f492f');box(9,3,5,3,'#d5b571');box(1,8,2,5,'#6d512d');box(19,8,2,5,'#6d512d')}
   }else if(back){
    bevel(-1,0,24,24,5,black);bevel(0,1,22,22,4,dark);bevel(1,1,20,19,4,olive);
    row(5,2,12,light);row(6,16,10,dark);row(8,17,6,dark);row(4,21,14,light)
   }else if(side){
    bevel(-3,2,13,21,4,black);bevel(-2,3,11,19,3,dark);bevel(-1,3,8,15,2,olive);
    segment(2,3,13,0,olive,2);row(6,2,5,light);segment(2,9,5,16,light,1);segment(2,19,11,23,olive,3);row(5,23,7,dark)
   }else{
    for(let a of [-1,1]){
     let x=11+11*a;bevel(x-2,5,5,15,2,black);box(x-1,6,3,12,olive);
     segment(x,6,11+6*a,1,olive,2);segment(x,17,11+5*a,23,dark,2);row(x,7,2,light)
    }
    row(6,0,11,olive);row(7,24,10,dark);box(10,24,3,4,seam)
   }
   c.restore()
  }

 });
 let fin=layer(56,68,()=>{
  if(dx<0){c.translate(56,0);c.scale(-1,1)}
  for(let [a,b] of [[-1,0],[1,0],[0,1],[0,-1]])draw(pic,a,b);
  c.globalCompositeOperation='source-in';box(0,0,56,68,'#0e1023');c.globalCompositeOperation='source-over';draw(pic,0,0)
 });
 avatarCache.set(key,fin);return fin;
}
function drawOutfit(kind,f,x,y,s,d){
 const img=skinArt(kind);if(!img?.naturalWidth)return false;
 const side=d===0||d===2,phase=f*Math.PI/4,stride=sin(phase),lift=abs(stride),cut=img===artCache.pink?148:126;
 const height=round(s*41),scale=height/192,dx=d*128;
 c.save();c.translate(round(x),round(y)+1);c.scale(scale*(side?1.48:1.14),scale);c.translate(0,-190-round(lift*4));
 function piece(a,b,w,h,px,py,angle,up=0){
  c.save();c.translate(px-64,py-up);c.rotate(angle);c.drawImage(img,dx+a,b,w,h,a-px,b-py,w,h);c.restore()
 }
 if(side){
  const k=d===0?1:-1;
  for(let sign of [-1,1]){
   c.save();c.translate(0,cut);c.rotate(sign*stride*.61);c.translate(0,-cut);
   const knee=cut+round((190-cut)*.48);
   piece(0,cut-4,128,knee-cut+6,64,cut,0);
   piece(0,knee-1,128,193-knee,64,knee,k*.82*max(0,sign*k*cos(phase)));
   c.restore()
  }
 }else{
  for(let sign of [-1,1]){
   const raise=max(0,sign*stride);
   piece(sign===1?64:0,cut-3,64,195-cut,64+sign*16,cut,sign*.06*raise,round(raise*13))
  }
 }
 piece(0,0,128,cut+3,64,cut,side?(d===0?.035:-.035):.02*stride);
 c.restore();return true
}
function drawHero(f,x,y,s,d){
 const id=equipped('lead')?.id||'standard';
 if(!wardrobe[id]&&id!=='standard'&&drawOutfit('lead',f,x,y,s,d))return;
 let art=actorFrame(f%8,d,id),h=round(s*39),w=round(h*56/68);
 draw(art,x-w*.5,y-h+1,w,h)
}

function vertical(kind,v,frame,dir){
 const key=['vertical',kind,v,frame,dir].join(':');
 if(avatarCache.has(key))return avatarCache.get(key);
 const army=kind==='soldier',back=dir===3,k='#19172c',hair=hairsets[v%5];
 const [skin,shade,rose]=skins[v%3],[deep,dark,mid,lit,under,pd,pm,pl]=uniforms[kind]||cloths[v%5];
 const img=layer(34,39,()=>{
  let swing=[0,2,4,3,0,-2,-4,-3][frame%8],bob=abs(swing)>2?-1:0;
  for(let d of [-1,1]){
   let stride=swing*d,x=17+4*d,y=34-max(0,stride);
   bevel(x-3,22+bob,7,y-20-bob,1,k);box(x-2,24+bob,5,y-24-bob,pm);
   box(x-2,25+bob,1,y-26-bob,pl);row(x-2,y-3,5,pd);
   bevel(x-4,y-2,8,6,1,k);box(x-3,y-1,6,3,army?'#544232':'#da3447');
   row(x-3,y+2,6,army?'#312934':WHITE);
   row(x-2,y,4,back&&stride>0?'#27253d':army?'#a9874d':'#ff9978');
   let ax=17+9*d,ay=23+round(stride*.7)+bob;
   bevel(ax-3,15+bob,7,ay-12-bob,2,k);box(ax-2,17+bob,5,ay-16-bob,dark);
   box(ax-1,17+bob,3,ay-17-bob,mid);
   bevel(ax-2,ay,5,5,1,k);box(ax-1,ay+1,3,3,shade);row(ax-1,ay+1,3,skin);
  }
  c.save();c.translate(0,bob);
  bevel(9,14,16,12,2,k);box(10,16,14,8,dark);box(12,16,10,7,mid);row(11,23,12,deep);
  if(army){
   box(6,18,4,2,'#4277e7');row(6,19,4,GOLD);
   if(back){bevel(11,15,12,10,2,k);box(12,16,10,7,deep);box(13,17,8,5,dark);row(13,18,8,lit);box(16,19,2,2,'#ccc178')}
   else{for(let x of [11,19]){box(x,16,4,8,deep);box(x,19,4,3,dark);row(x,19,4,lit)}row(15,23,4,GOLD)}
  }else if(back){bevel(11,15,12,6,2,dark);row(13,19,8,deep);row(12,17,10,lit)}
  else{box(14,16,1,5,WHITE);box(19,16,1,4,WHITE);row(14,22,6,dark)}
  bevel(9,3,16,14,3,k);box(10,7,14,7,back?hair[1]:shade);box(12,13,10,3,back?hair[0]:shade);
  if(!back){
   box(11,7,12,7,skin);box(13,10,2,3,k);box(19,10,2,3,k);row(16,14,3,rose);
   row(12,9,3,hair[0]);row(19,9,3,hair[0]);
  }else{box(11,10,12,3,hair[0]);row(14,15,6,rose)}
  if(army){
   bevel(8,1,18,9,3,k);box(9,4,16,5,dark);box(11,2,12,5,mid);
   row(12,3,8,lit);box(18,4,4,2,deep);box(12,6,3,2,dark);
   row(9,8,16,deep);row(11,8,12,lit);if(back)box(10,9,14,2,dark)
  }else{
   bevel(9,2,16,7,2,hair[0]);box(10,4,14,3,hair[1]);row(12,3,9,hair[2]);row(11,5,5,hair[2]);box(13,7,4,2,hair[1]);
   if(back){box(10,7,14,4,hair[1]);row(12,9,6,hair[2])}
  }
  c.restore()
 });
 avatarCache.set(key,img);return img
}

function person(kind,v,frame,x,y,s,left=false,dir=0){
 if(kind==="lead"){drawHero(frame,x,y,s,dir);return}
 if(drawOutfit(kind,frame,x,y,s,left&&dir===0?2:dir))return;
 let img=dir%2?vertical(kind,v,frame,dir):runner(kind,v,frame);if(dir%2)left=false;
 c.save();c.translate(round(x),round(y));if(left)c.scale(-1,1);
 draw(img,-17*s,-37*s,34*s,39*s);c.restore()
}
function cast(t){
 let s=min(2.12,W/133),distance=round(s*22),x=round(W*.5-2*s);
 let group=[['soldier',1,-1.96],['soldier',2,-.99],['lead',0,0],['civil',0,1.95]];
 for(let [k,v,d] of group){
  let u=x+d*distance+(k==='civil'?sin(t*2)*s*2:0),y=254+(k==='lead'?1:0);
  let frame=floor(t*(k==='civil'?15:12)+v*3+3)%8;
  for(let i=0;i<7;i++){
   let a=(t*2+i*.37+v*.24)%1,sz=s*(1-a)*1.7;
   box(u-(7+a*13)*s,y-s*(1+3*a+sin(i*19)),sz*1.8,sz,i%2?'#ffeeac':'#e8994d');
  }
  ellipse(u,y,10*s,1.5*s,'#ac4c3766');ellipse(u,y,8*s,s,'#77333d99');
  person(k,v,frame,u,y,k==='lead'?s*1.08:k==='soldier'?s*.93:s);
  if(k==='civil'){
   let cy=y-(49+sin(t*6))*s;
   for(let i=0;i<2;i++){
    let dx=u-(i?12:15)*s,dy=cy+(i?15:20)*s+sin(t*8+i)*2;
    segment(dx,dy,dx-2*s,dy-s*(i?3:1),'#194074',s*2);segment(dx,dy,dx-2*s,dy-s*(i?3:1),'#9ffaff',s);
   }
   alarmMark(u+4*s,cy,s)
  }
 }
}
function alarmMark(x,y,s){
 let a=round(s*3),b=round(s*2),ox=x-a/2;
 bevel(ox-1,y-1,a+2,a*2.4+2,1,INK);box(ox,y,a,a*2.4,'#ff3940');box(ox,y,1,a*2,WHITE);
 box(ox-1,y+a*2.8-1,a+2,a+2,INK);box(ox,y+a*2.8,a,a,'#ff4740')
}

"use strict";
let board,field;
function parkTree(x,y,s,n){
 let r=rand(n), parts=[];
 ellipse(x+s*.2,y+s*.6,s*.94,s*.61,'#0b263783');
 for(let j=0;j<13;j++){
  let a=j*2.4,d=s*(j/18);
  parts.push([x+d*cos(a),y+d*sin(a)*.91,(.36+r()*.25)*s]);
 }
 let palette=n%3===1?['#173341','#145140','#1e7740','#399439','#76b637','#a1cf47']:['#162f3e','#144f46','#146446','#1f874a','#4eac3f','#91cb4a'];
 for(let j=0;j<palette.length;j++){
  for(let [u,v,size] of parts)ellipse(u+sin(j*4+v)*2,v+(2-j)*s*.115,size*(1.06-j*.08),size*(1-j*.086),palette[j]);
 }
 for(let k=0;k<26;k++){
  let [u,v]=parts[floor(r()*13)],a=u+r()*s*.5,b=v-s*.22+r()*s*.7;
  box(a,b,2+r()*3,2,r()<.5?palette[3]:palette[4]);box(a+2,b-2,3,2,r()<.7?palette[5]:'#cde757');
 }
}
function fitField(){
 const phone=W<=280, controls=phone||touchUI,sidePad=controls&&W>=540;
 const reserve=sidePad?min(225,round(W*.30)):0,space=W-reserve;
 const top=phone?34:39, bottom=controls&&!sidePad?(W>290?111:94):15;
 let unit=floor(min((space*2-32)/board.nx,(H-top-bottom)*2/board.ny));
 let w=unit*board.nx,h=unit*board.ny;
 let x=floor(space-w/2),y=floor((H+top-bottom)-h/2);
 field={unit,w,h,x,y,controls,sidePad,reserve,space};
 field.bg=layer(W*2,H*2,()=>{
  let r=rand(41),sw=2*W,sh=2*H;
  band(0,sh,[[0,'#0f466f'],[.22,'#177697'],[.7,'#1794b0'],[1,'#156489']],sw);
  for(let i=0;i<W*7;i++){
   let a=r()*sw,b=r()*sh;
   row(a,b,2+r()*18,i%3?'#62e3d453':'#10357745');
  }
  let land=W>405?54:24;
  bevel(x-land-4,y-land,w+land*2+8,h+land*2+14,19,'#94f7de');
  bevel(x-land,y-land,w+land*2,h+land*2+9,18,'#22374a');
  bevel(x-land,y-land,w+land*2,h+land*2+5,18,'#724143');
  bevel(x-land,y-land,w+land*2,h+land*2-4,18,'#417938');
  for(let i=-20;i<w+50;i+=32){
   parkTree(x+i,y-34,21+r()*13,i+864);parkTree(x+i,y+h+34,20+r()*14,i+16)
  }
  for(let j=-10;j<h+40;j+=29){
   for(let s of [-1,1]){
    let a=x+(s>0?w:0)+s*(land-13),b=y+j;
    if(W>370&&j%4===0)parkTree(a+s*24,b,16+r()*12,j+31);
    parkTree(a,b,20+r()*15,j+23+s);
    for(let k=0;k<9;k++){
     let fx=a-s*(r()*18),fy=b+r()*24;
     box(fx-1,fy-2,3,5,k%2?'#f8ce35':'#f88557');box(fx-2,fy-1,5,3,k%2?'#fff295':'#ffb832');dot(fx,fy,'#9a5b35')
    }
   }
  }
  bevel(x-12,y-11,w+24,h+27,6,'#152832');
  bevel(x-10,y-9,w+20,h+21,5,'#8f5031');bevel(x-10,y-10,w+20,h+19,4,'#e2a74e');
  bevel(x-9,y-9,w+18,h+15,3,'#f6d47d');bevel(x-4,y-4,w+8,h+8,1,'#7e633b');
  for(let i=0;i<=board.nx;i++){
   for(let b of [y-9,y+h+4]){box(x+i*unit,b,2,4,'#b58146');row(x+i*unit+2,b,unit-2,'#ffeb91')}
  }
  for(let j=0;j<=board.ny;j++){
   for(let a of [x-9,x+w+4])box(a,y+j*unit,5,2,'#bc8441')
  }
  for(let i=0;i<board.nx;i++)for(let j=0;j<board.ny;j++){
   let a=x+i*unit,b=y+j*unit;
   box(a,b,unit,unit,(i+j)%2?'#99cd52':'#8cc34d');
   if(r()<.46){
    let u=a+unit*r()*.77+2,v=b+unit*r()*.77+2;
    let color=r()<.41?'#acca55':'#75b74c';
    row(u,v,4,color);row(u+5,v-2,2,color);row(u-1,v-2,2,color);
    if(r()<.11)box(u+4,v-3,2,2,'#e8ec86');
   }
  }
  box(x,y,w,4,'#15493133');box(x,y,3,h,'#15493124');
 });
}
function makeBoard(){
 let nx=touchUI&&W>=540?(W>720?19:15):W>510?23:W>350?19:W>260?15:11,ny=W>510?15:W>350?15:W>260?15:17;
 let x=floor(nx/3),y=floor(ny/2),start={x,y,face:1};
 let runner=null;
 board={nx,ny,team:[start],from:[start],runner,prev:runner,score:0,dir:0,steps:0,queue:[],elapsed:0,flight:level===2?.46:0,travel:1,
  hold:0,flash:0,hit:null,phase:0,ready:true,done:false,reason:'',fresh:false};
 spawn();board.flight=level===2?.46:0;
 fitField()
}
const moves=[[1,0],[0,1],[-1,0],[0,-1]];
const same=(a,b)=>a.x===b.x&&a.y===b.y;
const inside=p=>p.x>=0&&p.x<board.nx&&p.y>=0&&p.y<board.ny;
const dist=(a,b)=>abs(a.x-b.x)+abs(a.y-b.y);
function shift(p,d){let [x,y]=moves[d];return {...p,x:p.x+x,y:p.y+y,face:x||p.face,trail:d}}
function spawn(){
 let g=board,head=g.team[0],choices=[];
 for(let x=0;x<g.nx;x++)for(let y=0;y<g.ny;y++){
  let p={x,y,v:(g.score+floor(Math.random()*4))%5,face:x<head.x?-1:1};
  if(g.team.some(q=>same(q,p)))continue;
  choices.push(p)
 }
 if(!choices.length){endGame('ПОЛЕ ЗАПОВНЕНО');return}
 g.prev=g.runner=choices[floor(Math.random()*choices.length)];g.flight=0;
}
function speedScore(){return min(board.score,10)}
function npcSpeed(){
 if(level===1)return 0;
 if(level===3)return 1.2;
 return board.score===0?.43:min(.73,.49+speedScore()*.014)
}
function flee(){
 let g=board,h=g.team[0],r=g.runner;
 if(!r||level===1)return;
 g.prev=r;g.travel=0;
 let choices=[];
 for(let i=0;i<4;i++){
  let q=shift(r,i);
  if(!inside(q)||g.team.some(p=>same(p,q)))continue;
  let dx=abs(h.x-q.x),dy=abs(h.y-q.y),wall=min(q.x,q.y,g.nx-1-q.x,g.ny-1-q.y);
  let val=Math.hypot(dx,dy)+(i===r.trail?.38:0)+Math.random()*.32;
  if(wall===0)val-=.42;
  if(i===(r.trail+2)%4)val-=.65;
  choices.push({val,q})
 }
 if(!choices.length)return;
 const turns=choices.filter(({q})=>Number.isInteger(r.trail)&&q.trail%2!==r.trail%2);
 const roll=Math.random();
 if(turns.length&&roll<(level===3?.34:.29)){
  g.runner=turns[floor(Math.random()*turns.length)].q;
 }else{
  g.runner=choices.sort((a,b)=>b.val-a.val)[0].q;
 }
}

function steer(d){
 let g=board;
 if(!g||mode!=='run'||g.done)return;
 if(g.ready){g.dir=d;g.ready=false;g.elapsed=0;g.queue=[];wake();speak(0);return}
 let last=g.queue.length?g.queue[g.queue.length-1]:g.dir;
 if(last!==d&&(g.team.length===1||(d+2)%4!==last)&&g.queue.length<2)g.queue.push(d);
}
function tick(){
 let g=board;
 if(g.queue.length){let d=g.queue.shift();if(g.team.length<2||(d+2)%4!==g.dir)g.dir=d}
 let h=shift(g.team[0],g.dir),caught=g.runner&&same(h,g.runner);
 if(!inside(h))return endGame('ЗІТКНЕННЯ З МЕЖЕЮ');
 if(g.team.slice(0,caught?g.team.length:-1).some(q=>same(q,h)))return endGame('ЗІТКНЕННЯ З КОЛОНОЮ');
 let old=g.team;g.from=old;g.team=[h];g.steps++;
 if(caught){
  // The new uniform appears directly behind the leader, retaining this runner's face.
  g.team.push({...old[0],trail:g.dir,face:h.face,v:g.runner.v},...old.slice(1));
  g.from=[old[0],g.runner,...old.slice(1)];
  g.hit={...h};g.flash=.78;g.hold=.25;g.score++;dailyScore(0,g.score);if(rewardDue(g.score,ECONOMY.chaseEvery))put('dnipro.wallet.'+level,balance(level)+1);wallet(level);
  g.runner=null;g.prev=null;
  if(g.score>best){best=g.score;g.fresh=true;session.record(best,level)}
  say.textContent='Мобілізовано '+g.score;speak(1);
  if(g.team.length===g.nx*g.ny)return endGame('ПОЛЕ ЗАПОВНЕНО');
 }else{
  for(let i=1;i<old.length;i++)g.team.push({...old[i-1],v:old[i].v});
  if(!g.runner)spawn();
 }
}
function delay(){return max(.122,.232-speedScore()*.0055)}
function advance(dt){
 let g=board;
 if(g.done||g.ready)return;
 g.phase+=dt;g.flash=max(0,g.flash-dt);
 if(g.hold>0){g.hold-=dt;return}
 const interval=delay(),prevRunner=g.runner;
 g.elapsed+=dt;
 if(g.elapsed>=interval){g.elapsed-=interval;tick()}
 if(g.done||!g.runner||g.runner!==prevRunner)return;
 g.flight+=dt*npcSpeed()/interval;
 if(g.flight>=1){g.flight-=1;flee()}
 g.travel=min(1,g.travel+dt*max(1,npcSpeed())/interval);
}
function renderPark(t){
 let g=board,{bg,x,y,unit,w,h}=field;
 c.save();c.setTransform(1,0,0,1,0,0);draw(bg,0,0);
 let frame=floor(g.phase*12)%8;
 let u=min(1,g.elapsed/delay()),f=g.hold>0?min(1,(.25-g.hold)/.16):g.flash>0&&g.runner===null?1:min(1,u*1.33);
 if(g.done)f=1;
 function coord(a,b,v){
  return [x+(a.x+(b.x-a.x)*v+.5)*unit,y+(a.y+(b.y-a.y)*v+.5)*unit]
 }
 function mark(ax,ay){
  let color='#ffe952',R=unit*.5;
  for(let dx of [-1,1])for(let dy of [-1,1]){
   let a=ax+dx*R,b=ay+dy*R;
   segment(a,b,a-dx*unit*.2,b,color,2);segment(a,b,a,b-dy*unit*.2,color,2);
  }
 }
 function shadow(a,b){
  ellipse(a,b+.36*unit,unit*.36,unit*.10,'#26443666');ellipse(a,b+.37*unit,unit*.23,unit*.065,'#20353255')
 }
 if(g.runner){
  let r=g.runner,[a,b]=coord(g.prev||r,r,g.travel);
  mark(a,b);shadow(a,b);person('civil',r.v,level===1?8:g.ready?0:frame,a,b+.444*unit,unit/37,r.face<0,r.trail??0);
  alarmMark(a,b-unit*1.02+sin(t*6)*1.8,max(.75,unit*.024))
 }
 for(let i=g.team.length-1;i>=0;i--){
  let p=g.team[i],[a,b]=coord(g.from[i]||p,p,f);
  if(i===0){
   ellipse(a,b+unit*.37,unit*.44,unit*.15,'#213c37');ellipse(a,b+unit*.37,unit*.4,unit*.11,'#72ebff');
   let [dx,dy]=moves[g.dir],px=a+dx*unit*.59,py=b+dy*unit*.59;
   for(let k=0;k<4;k++)segment(px-dx*k-dy*k,py-dy*k+dx*k,px-dx*k+dy*k,py-dy*k-dx*k,'#0d3245',2);
   for(let k=0;k<3;k++)segment(px-dx*k-dy*k,py-dy*k+dx*k,px-dx*k+dy*k,py-dy*k-dx*k,'#b3ffff',1);
  }
  shadow(a,b);
  person(i?'soldier':'lead',p.v||0,(frame+i*3)%8,a,b+unit*.45,unit/(i?39:35),p.face<0,i?(p.trail??g.dir):g.ready?1:g.dir)
 }
 if(g.flash>0){
  let v=1-g.flash/.78,[a,b]=coord(g.hit,g.hit,1);
  for(let i=0;i<13;i++){
   let ang=i*7.26,r=unit*(.25+v*1.45);
   sparkle(a+cos(ang)*r,b+sin(ang)*r-v*5,round((1-v)*4),i%2?'#fffedc':'#ffdc35')
  }
  if(rewardDue(g.score,ECONOMY.chaseEvery)){let by=max(60,b-unit*(.8+v));pattern(round(a)+13,round(by)+1,rewards[level-1][1],rewards[level-1][2]);print('+1',a+1,by+2,2,INK,'center',1,1);print('+1',a,by,2,'#fff477','center',1,1)}
 }
 c.restore();
}

"use strict";
let mode='home',beforeHelp='home',touchUI=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0||window.innerWidth<=600;
const buttons=new Map(), pad2=n=>(''+n).padStart(2,'0');
function getPref(name,fallback){try{return localStorage.getItem('dnipro.'+name)??fallback}catch{return fallback}}
function savePref(name,v){try{localStorage.setItem('dnipro.'+name,String(v))}catch{}}
let level=session.level,best=session.bestFor(level),sound=session.sound;
let audioCtx,master,shopPaused=false;
skinArt('lead');wallet(level);showVolume();
listen(slider,'input',()=>{
 const value=Number(slider.value);
 if(value>0){loud=value;put('gameon.volume',loud)}
 if(sound!==(value>0))toggleSound();
 if(master)master.gain.value=value/100;
 showVolume()
});
listen(slider,'pointerup',()=>screenEl.focus({preventScroll:true}));
function wake(){
 if(!sound)return;
 try{
  if(!audioCtx){
   audioCtx=new (window.AudioContext||window.webkitAudioContext)();
   master=audioCtx.createGain();master.gain.value=loud/100;master.connect(audioCtx.destination);
  }
  if(audioCtx.state==='suspended')audioCtx.resume();
 }catch{}
}
function note(hz,sec,vol,offset=0,type='square'){
 if(!sound||!audioCtx||!master)return;
 let o=audioCtx.createOscillator(),g=audioCtx.createGain(),at=audioCtx.currentTime+offset;
 o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+sec);o.connect(g);g.connect(master);o.start(at);o.stop(at+sec+.01)
}
function effect(which){
 let a={start:[392,523,659,784],catch:[659,988,1318],over:[392,330,294,220,164],blip:[660,880]}[which];
 a.forEach((n,i)=>note(n,which==='over'?.27:.14,.105,(which==='over'?.126:.067)*i));
}
// The two original PCM recordings are requested only after an unmuted move.
// A generation counter prevents late responses from playing after pause or exit.
const voices=[],loading=[],speechAbort=new AbortController();
let speechVersion=0,playing=null,clip=-1,startedAt=0,offset=0;
function loadSpeech(id){
 if(voices[id])return Promise.resolve(voices[id]);
 if(!loading[id]){
  loading[id]=fetch('assets/voice-'+id+'.wav',{signal:speechAbort.signal})
   .then(response=>{if(!response.ok)throw Error('voice unavailable');return response.arrayBuffer()})
   .then(data=>audioCtx.decodeAudioData(data))
   .then(buffer=>voices[id]=buffer)
   .finally(()=>{loading[id]=null});
 }
 return loading[id]
}
function stopSpeech(keep=false){
 ++speechVersion;
 const old=playing;
 if(keep&&old)offset=(audioCtx.currentTime-startedAt)%voices[clip].duration;
 if(!keep){clip=-1;offset=0}
 playing=null;
 if(old){old.onended=null;try{old.stop()}catch{}old.disconnect()}
}
function speak(id,from=0){
 stopSpeech();
 if(!sound||!audioCtx||mode!=='run'||!board||board.ready||board.done||ended)return;
 if(!voices[id]){
  const version=speechVersion;
  loadSpeech(id).then(()=>{if(version===speechVersion)speak(id,from)}).catch(()=>{
   if(version===speechVersion&&id===1)speak(0)
  });
  return
 }
 const src=audioCtx.createBufferSource();src.buffer=voices[id];src.loop=id===0;
 src.connect(master);clip=id;playing=src;offset=from;startedAt=audioCtx.currentTime-from;
 if(id===1)src.onended=()=>{
  if(playing!==src||ended)return;
  src.disconnect();playing=null;clip=-1;offset=0;
  if(mode==='run'&&!board?.done)speak(0)
 };
 src.start(0,from)
}
function resumeSpeech(){
 if(sound&&!playing&&mode==='run'&&board&&!board.ready&&!board.done){wake();speak(clip===1?1:0,offset)}
}
function toggleSound(){
 sound=!sound;savePref('sound',sound?1:0);session.volume(sound);
 showVolume();if(master)master.gain.value=sound?loud/100:0;
 if(sound){wake();resumeSpeech()}else stopSpeech()
}

async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await screenEl.requestFullscreen({navigationUI:'hide'})}catch{say.textContent='Повноекранний режим недоступний у цьому вікні.'}
}
function setMode(m){
 mode=m;for(let el of buttons.values()){el.hidden=true;el.hot=el.down=false}
 say.textContent={home:'Потужна мобілізіція',help:'Як грати',portrait:'Вибір портрета',pause:'Пауза',over:(board?.won?'Перемога! '+board.reason+'. ':'Кінець гри. ')+'Мобілізовано '+(board?.score||0),run:'Обери складність і почни рух стрілками, WASD або свайпом'}[m];
}
function start(d){
 stopSpeech();wake();makeBoard();setMode('run');
 if(typeof d==='number')steer(d);
}
function pause(){
 if(mode==='run'){stopSpeech(true);setMode('pause')}else if(mode==='pause'){wake();setMode('run');resumeSpeech()}
}
function help(){beforeHelp=mode;setMode('help')}
function endGame(reason){
 board.done=true;board.reason=reason;
 board.won=board.team.length===board.nx*board.ny;
 if(board.won&&level===1){
  board.newPink=get('dnipro.win.full-1')!=='1';put('dnipro.win.full-1',1);
  if(board.newPink)board.reason='ВІДКРИТО СКІН МАША'
 }
 if(clip!==1){stopSpeech();effect('over')}setMode('over')
}
function home(){stopSpeech();board=null;setMode('home')}
function hit(id,x,y,w,h,title,action,fast=false){
 let el=buttons.get(id);
 if(!el){
  el=document.createElement('button');el.type='button';buttons.set(id,el);screenEl.append(el);
  el.onpointerenter=e=>{if(e.pointerType==='mouse')el.hot=true};
  el.onpointerleave=()=>{el.hot=el.down=false};
  el.onpointerdown=e=>{e.stopPropagation();el.down=true;if(fast){e.preventDefault();el.act()}};
  el.onpointerup=el.onpointercancel=()=>el.down=false;
  el.onclick=e=>{if(!fast||e.detail===0)el.act()};
 }
 let pos=[x,y,w,h,W].join();
 if(el.pos!==pos){el.pos=pos;el.style.cssText='left:'+x/W*100+'%;top:'+y/H*100+'%;width:'+w/W*100+'%;height:'+h/H*100+'%'}
 if(el.title!==title){el.title=title;el.setAttribute('aria-label',title)}
 el.act=action;el.shown=count;el.hidden=false;
 return el;
}
function playButton(cy,label,action,playIcon=true){
 let bw=max(138,measure(label,2,1,1)+33),x=floor((W-bw)/2),y=cy-19;
 let el=hit('play'+mode,x,y,bw,40,label,action);
 let hot=el.hot||document.activeElement===el,down=el.down;
 y+=down?3:hot?-1:0;
 bevel(x,y+3,bw,39,6,'#070c23');bevel(x,y,bw,39,6,INK);bevel(x+2,y+2,bw-4,35,5,'#a1391c');
 bevel(x+2,y+2,bw-4,33,5,'#f2780c');bevel(x+2,y+2,bw-4,30,5,'#ffe441');
 bevel(x+4,y+3,bw-8,27,3,hot?'#fff576':'#ffce1e');box(x+6,y+18,bw-12,11,hot?'#ffdf2e':'#ffba13');
 row(x+6,y+3,bw-12,'#ffffb3');row(x+7,y+4,bw-14,'#fff28b');box(x+4,y+6,2,7,'#fff478');row(x+6,y+30,bw-12,'#ff9c0c');
 let xx=W/2+(playIcon?10:0);
 if(playIcon){
  let sx=round((W-measure(label,2,1,1))/2-11);
  for(let i=-6;i<=6;i++)row(sx,y+17+i,11-floor(abs(i)*1.6),INK)
 }
 print(label,xx,y+12,2,'#fff47b','center',1,1);print(label,xx,y+10,2,INK,'center',1,1)
}
function smallButton(id,cy,label,action,pad=false){
 let width=measure(label,1,2)+(pad?24:0), x=round((W-width)/2),y=cy-4;
 let el=hit(id,x-8,y-7,width+16,22,label,action),hot=el.hot||document.activeElement===el;
 let col=hot?GOLD:'#dbeaff';
 if(pad)pattern(x,y-1,[
 '..##########..','.############.','###.##########','##...#####.###','###.####.#####','##############','####......####','###........###'
 ],{'#':col});
 print(label,x+(pad?22:0),y,1,col,'left',2);
 if(hot)row(x,y+10,width-2,GOLD);
}
function hudIcon(id,x,y,type,title,action){
 let z=touchUI&&W>=540?2:1;
 let el=hit(id,x,y,24*z,24*z,title,action),hot=el.hot||el.down;
 c.save();c.translate(x,y);c.scale(z,z);x=0;y=0;
 panel(x,y,24,23,hot);
 let xx=round(x+12),yy=round(y+11),co=hot?GOLD:WHITE;
 if(type==='sound'){
  box(xx-7,yy-2,4,5,co);for(let i=0;i<5;i++)box(xx-5+i,yy-2-i,1,5+i*2,co);
  if(sound){
   for(let [a,b] of [[1,2],[4,4]]){
    box(xx+a+1,yy-b+1,1,b*2-1,co);dot(xx+a,yy-b,co);dot(xx+a,yy+b,co);
    if(b===4){dot(xx+a-1,yy-b-1,co);dot(xx+a-1,yy+b+1,co)}
   }
  }else{segment(xx+1,yy-2,xx+5,yy+2,'#ff755b',2);segment(xx+1,yy+2,xx+5,yy-2,'#ff755b',2)}
 }else if(type==='full'){
  for(let sx of [-1,1])for(let sy of [-1,1]){
   let d=document.fullscreenElement?2:6,a=xx+sx*d-(sx>0?1:0),b=yy+sy*d-(sy>0?1:0);
   box(a,b,2,2,co);box(xx+(sx<0?-6:1),b,5,2,co);box(a,yy+(sy<0?-6:1),2,5,co)
  }
 }else if(type==='hero'){
  bevel(xx-4,yy-7,8,8,2,co);bevel(xx-7,yy+2,14,5,2,co);box(xx-7,yy+5,14,2,co);row(xx-2,yy+2,4,INK);row(xx-1,yy+3,2,INK)
 }else if(type==='pause'){box(xx-5,yy-5,3,11,co);box(xx+2,yy-5,3,11,co)}
 c.restore();
}
function hud(game){
 let inset=game?(W<190?3:7):W<300?10:15,top=game?5:11;
 let z=touchUI&&W>=540?2:1,right=W-inset-24*z,compact=game&&W<300;
 hudIcon('sound',right,top,'sound',sound?'Вимкнути звук (M)':'Увімкнути звук (M)',toggleSound);
 if(game&&!board.ready&&W>350){panel(W/2-36,top,72,23);print('РІВЕНЬ '+level,W/2,top+8,1,GOLD,'center',2)}
 if(!game)hudIcon("hero",right-29*z,top,"hero","Власний портрет героя",portraitDialog);
 if(game)hudIcon('pause',right-29*z,top,'pause','Пауза (P)',pause);
 let left=inset;
 if(game){
  let score=pad2(board.score),small=W<180,stack=W<158||small&&score.length>2,w=(stack?80:(small?13:31)+measure(score,1,1,1)+measure('МОБІЛІЗОВАНО'));
  panel(left,top,w,23);if(!small)draw(runner('soldier',2,0),left+2,top+1,18,21);
  print('МОБІЛІЗОВАНО',left+(small?5:22),top+(stack?3:8),1,WHITE,'left');
  print(score,stack?left+w/2+6:left+w-5,top+(stack?12:8),1,'#92edb2','right',1,1);left+=w+4;
 }
 let w=(compact?25:65)+measure(pad2(best),1,1,1);
 if(left+w<right-30*z){
  panel(left,top,w,23);trophy(left+5,top+5);
  if(!compact)print('РЕКОРД',left+21,top+8,1,WHITE,'left');
  print(pad2(best),left+w-5,top+8,1,GOLD,'right',1,1)
 }
}
function homeScreen(t){
 drawScene(t);titleArt(t);cast(t);
 if(mode==='home'){
  playButton(298,'ГРАТИ',()=>start());smallButton('how',336,'ЯК ГРАТИ',help,true);hud(false)
 }
}
function pad(t){
 let {sidePad,reserve}=field;
 let size=sidePad?floor((reserve-16)/3):W>290?46:min(39,floor((W-8)/3)),sep=size+3;
 let cx=sidePad?W-reserve/2:W/2, cy=sidePad?H*.64:H-sep-4;
 for(let [u,v,d] of [[1,0,3],[0,1,2],[1,1,1],[2,1,0]]){
  let x=round(cx+(u-1)*sep-size/2),y=round(cy+(v-1)*sep);
  let el=hit('move'+d,x-1,y-1,size+2,size+2,['Праворуч','Униз','Ліворуч','Угору'][d],()=>steer(d),true);
  let hot=el.down||el.hot;
  panel(x,y,size,size-2,hot);
  let [dx,dy]=moves[d],l=round(size*.19),px=round(x+size/2+dx*l)-1,py=round(y+size/2+dy*l)-2;
  let col=hot?GOLD:WHITE;
  for(let k=0;k<=l;k++)segment(px-dx*k-dy*k,py-dy*k+dx*k,px-dx*k+dy*k,py-dy*k-dx*k,col,2);
  let tail=round(l*.5);
  box(x+size/2-tail-dx*tail,y+size/2-tail-dy*tail-1,tail*2,tail*2,col);
 }
}
function chooseLevel(n){
 if(mode!=='run'||!board?.ready||n<1||n>3)return;
 level=n;best=session.bestFor(n);session.setLevel(n);wallet(n);board.flight=n===2?.46:0;
 say.textContent='Рівень '+n+'. '+difficulty[n-1].text;
}
function promptMove(t){
 let cy=round(field.y/2+field.h*.114),cx=floor(field.space/2);
 let w=min(W-8,216),x=cx-floor(w/2),y=cy-39;
 panel(x,y,w,80);
 print('СКЛАДНІСТЬ',cx,y+8,1,'#d6e5ff','center',2);
 let bw=floor((w-18)/3);
 for(let n=1;n<=3;n++){
  let xx=cx-floor((bw*3+6)/2)+(n-1)*(bw+3),yy=y+20;
  let e=hit('lvl'+n,xx,yy,bw,26,'Рівень '+n+' — '+difficulty[n-1].text,()=>chooseLevel(n));
  const active=n===level;
  bevel(xx,yy,bw,26,3,active?'#b36c12':e.hot?'#677cc4':'#344770');
  bevel(xx,yy,bw,24,3,active?'#ffcf28':e.hot?'#4e68a1':'#253760');
  row(xx+3,yy,bw-6,active?'#fff7ac':'#4f68a0');
  pattern(xx+floor(bw/2)-15,yy+6,rewards[n-1][1],rewards[n-1][2]);
  print(String(n),xx+bw/2+8,yy+5,2,active?INK:WHITE,'center',1,1)
 }
 print(['СТОЇТЬ НА МІСЦІ','ЗВИЧАЙНА ШВИДКІСТЬ','НА 20% ШВИДШИЙ'][level-1],cx,y+51,1,GOLD);
 print(touchUI?'СВАЙП АБО СТРІЛКИ':'СТРІЛКИ АБО WASD',cx,y+65,1,WHITE);
}

function overlay(t){
 box(0,0,W,H,'#070d2db0');
 let rules=mode==='help',lost=mode==='over',width=min(W-12,rules?245:207),h=rules?270:202,y=round((H-h)/2),x=floor((W-width)/2);
 panel(x,y,width,h);
 let title=rules?'ЯК ГРАТИ':lost?(board.won?'ПЕРЕМОГА':'КІНЕЦЬ ГРИ'):'ПАУЗА';
 print(title,W/2,y+17,2,INK,'center',1,1);print(title,W/2,y+15,2,GOLD,'center',1,1);
 row(x+12,y+40,width-24,'#384a78');
 if(rules){
  for(let [k,xx] of [['lead',-24],['civil',22]])person(k,0,floor(t*10)%8,W/2+xx,y+84,.92);
  let lines=['НАЗДОГАНЯЙ УТІКАЧІВ.','КОЖЕН ОДЯГНЕ ФОРМУ','Й СТАНЕ В КОЛОНУ.','','ОМИНАЙ МЕЖІ ПОЛЯ','ТА ВЛАСНУ КОЛОНУ.'];
  lines.forEach((s,i)=>print(s,W/2,y+95+i*12,1,i>=4?'#ffcf88':WHITE));
  row(x+12,y+174,width-24,'#384a78');
  print('РІВЕНЬ  1  2  3',W/2,y+186,1,GOLD);print('СТРІЛКИ / WASD / СВАЙП',W/2,y+198,1,WHITE);
  print('P ПАУЗА  R СПОЧАТКУ',W/2,y+215,1,'#bbd8ff');
  smallButton('back',y+246,'НАЗАД',()=>setMode(beforeHelp));
 }else{
  if(lost)print(board.reason,W/2,y+51,1,board.won?'#ffb9dd':'#ffa990');
  else print('РАУНД ЗУПИНЕНО',W/2,y+51,1,'#b4d4ff');
  let result='МОБІЛІЗОВАНО '+board.score;
  print(result,W/2,y+71,W>=205&&board.score<100?2:1,'#9cffb3','center',1,W>=205&&board.score<100?0:1);
  pattern(round(W/2)-19,y+84+(W>=205?4:0),rewards[level-1][1],rewards[level-1][2]);print('+'+rewardCount(board.score,ECONOMY.chaseEvery),W/2-3,y+87+(W>=205?4:0),1,WHITE,'left');
  print('РІВЕНЬ '+level+' · '+(lost&&board.fresh?'РЕКОРД!':'РЕКОРД '+best),W/2,y+103,1,GOLD);
  playButton(y+139,lost?'ЩЕ РАЗ':'ДАЛІ',lost?()=>start():pause,!lost);
  smallButton('return',y+178,'У МЕНЮ',home);
 }
}
let downAt=null;
screenEl.addEventListener('pointerdown',e=>{
 if(e.isPrimary===false)return;
 if(mode!=='run'||e.target!==view)return;
 e.preventDefault();wake();downAt={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};try{view.setPointerCapture(e.pointerId)}catch{}
});
screenEl.addEventListener('pointermove',e=>{
 if(!downAt||downAt.id!==e.pointerId)return;
 let dx=e.clientX-downAt.x,dy=e.clientY-downAt.y;
 if(max(abs(dx),abs(dy))<max(14,min(screenEl.clientWidth,screenEl.clientHeight)*.04))return;
 steer(abs(dx)>abs(dy)?dx>0?0:2:dy>0?1:3);
 downAt={x:e.clientX,y:e.clientY,id:e.pointerId,moved:true}
});
screenEl.addEventListener('pointerup',e=>{
 if(!downAt||downAt.id!==e.pointerId)return;
 if(!downAt.moved&&mode==='run'&&board){
  if(board.ready)steer(0);
  else{
   let r=view.getBoundingClientRect(),p=board.team[0],dx=(e.clientX-r.left)/r.width*2*W-field.x-(p.x+.5)*field.unit,dy=(e.clientY-r.top)/r.height*2*H-field.y-(p.y+.5)*field.unit;
   steer(abs(dx)>abs(dy)?dx>0?0:2:dy>0?1:3)
  }
 }
 downAt=null;
});
listen(window,'pointercancel',()=>{downAt=null});
const steeringKeys={ArrowRight:0,KeyD:0,ArrowDown:1,KeyS:1,ArrowLeft:2,KeyA:2,ArrowUp:3,KeyW:3};
listen(window,'keydown',e=>{
 if(pop.open||e.target===slider&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.code))return;let key=e.code;
 if(document.activeElement?.closest?.('.pbar')&&(key==='Enter'||key==='Space'))return;if(mode==='portrait'){if(key==='Escape')closePortrait(false);return}
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(mode==='run'&&board.ready&&/^(Digit|Numpad)[123]$/.test(key)){chooseLevel(Number(key.slice(-1)));return}
 if(key in steeringKeys){
  e.preventDefault();if(e.repeat)return;
  if(mode==='home')start(steeringKeys[key]);else steer(steeringKeys[key]);return
 }
 if(e.repeat)return;
 if(key==='KeyM')return toggleSound();
 if(key==='KeyR'&&mode!=='help'){start();return}
 if(key==='KeyP'||key==='Escape'){
  e.preventDefault();
  if(mode==='help')setMode(beforeHelp);else if(mode==='over')home();else pause();
 }
 if(key==='Space'||key==='Enter'){
  if(document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible')&&!document.activeElement.hidden)return;
  e.preventDefault();
  if(mode==='home'||mode==='over')start(0);
  else if(mode==='help')setMode(beforeHelp);
  else if(mode==='run'&&board.ready)steer(0);else pause()
 }
});
listen(window,'blur',()=>{downAt=null;if(mode==='run'&&!board.ready)pause()});
listen(document,'visibilitychange',()=>{if(document.hidden&&mode==='run'&&!board.ready)pause()});
function resize(){
 if(!screenEl.clientHeight||!screenEl.clientWidth)return;let newW=clamp(round(screenEl.clientWidth/screenEl.clientHeight*H),142,1450);
 if(W===newW&&town)return;
 let turned=(W>H)!==(newW>H);
 if(turned&&mode==='run'&&board&&!board.ready){downAt=null;pause()}
 W=newW;view.width=W*2;view.height=H*2;c.imageSmoothingEnabled=false;c.setTransform(2,0,0,2,0,0);
 if(!insignia)insignia=logo();
 town=layer(W,H,city);branches=layer(W,H,foreground);
 if(board){if(board.ready&&turned)makeBoard();else fitField()}
}
let count=0,last=performance.now(),clock=0;
function paint(now){
 if(ended)return;
 if((mode==='pause'||mode==='over'||mode==='help')&&now-last<1000/15){schedule();return}
 let dt=clamp((now-last)/1000,0,.1);last=now;if(mode==='run'||!reducedMotion.matches)clock+=dt;count++;
 if(mode==='home'||mode==='help'||mode==='portrait')homeScreen(clock);
 else{
  if(mode==='run')advance(dt)
  renderPark(clock);
  if(mode==='run'){hud(true);if(field.controls)pad(clock);if(board.ready)promptMove(clock)}
 }
 if(mode==='over'||mode==='help'||mode==='pause')overlay(clock);
 if(mode==='portrait')heroEditor(clock);
 for(let el of buttons.values())if(el.shown!==count)el.hidden=true;
 schedule()
}
listen(window,'resize',resize);
resize();start();schedule();


// Only a cropped pixel portrait is used. The selected picture stays in this tab.
let photo=null,headBack=null,crop=null,pickError=false,dragCrop=null;
function portraitDialog(){headBack=portrait;photo=null;pickError=false;setMode('portrait')}
function closePortrait(keep){
 if(!keep){portrait=headBack;avatarCache.clear()}
 headBack=photo=dragCrop=null;home();
}
function applyCrop(){
 if(!photo)return;
 let s=min(photo.width,photo.height)/crop.zoom;
 crop.x=clamp(crop.x,s/2,photo.width-s/2);crop.y=clamp(crop.y,s/2,photo.height-s/2);
 portrait=layer(18,17,()=>{
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(photo,round(crop.x-s/2),round(crop.y-s/2),s,s,0,0,18,17);
  for(let i=0;i<4;i++)for(let u of [0,14+i]){c.clearRect(u,i,4-i,1);c.clearRect(u,16-i,4-i,1)}
 });
 avatarCache.clear();
}
function pickPortrait(){
 let input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
 input.onchange=async()=>{
  let file=input.files[0];if(!file||mode!=='portrait')return;
  let url=URL.createObjectURL(file);
  try{
   let img=new Image();img.src=url;await img.decode();
   if(mode!=='portrait')return;
   if(!img.naturalWidth||!img.naturalHeight)throw Error();
   photo=img;pickError=false;crop={x:img.width/2,y:img.height/2,zoom:1};applyCrop();
  }catch{pickError=true}finally{URL.revokeObjectURL(url)}
 };
 input.click();
}
function heroEditor(t){
 box(0,0,W,H,'#070d2dbb');let mid=floor(W*.5),w=min(215,W-8);
 panel(mid-floor(w/2),29,w,302);print('ГЕРОЙ',mid,44,2,GOLD,'center',1,1);
 let x=mid-46,y=70;
 panel(x,y,92,100);
 ellipse(mid,156,24,5,'#071127');person('lead',0,5,mid,156,2.22,false,1);
 if(photo){
  let a=hit('drag',x,y,92,100,'Перетягни фото',()=>{});
  a.style.cursor='move';
  a.onpointerdown=e=>{e.stopPropagation();a.setPointerCapture(e.pointerId);dragCrop=[e.clientX,e.clientY]};
  a.onpointermove=e=>{
   if(!dragCrop||!photo)return;
   let m=min(photo.width,photo.height)/crop.zoom*H/(screenEl.clientHeight*40);
   crop.x-=(e.clientX-dragCrop[0])*m;crop.y-=(e.clientY-dragCrop[1])*m;
   dragCrop=[e.clientX,e.clientY];applyCrop();
  };
  a.onpointercancel=a.onpointerup=()=>dragCrop=null;
  for(let j of [-1,1]){
   let u=mid+(w>166?65:55)*j,v=118;
   let b=hit(j>0?'in':'out',u-11,v-11,22,22,j>0?'Збільшити':'Зменшити',()=>{crop.zoom=clamp(crop.zoom*1.27**j,1,12);applyCrop()});
   panel(u-11,v-11,22,22,b.hot);print(j>0?'+':'-',u,v-4,1,WHITE)
  }
 }
 print(pickError?'СПРОБУЙ ІНШЕ ФОТО':photo?'ПЕРЕТЯГНИ ФОТО':'ОБЕРИ ПОРТРЕТ',mid,181,1,pickError?'#ff926b':WHITE);
 print(photo?'МАСШТАБ  - / +':'PNG / JPG / WEBP',mid,195,1,'#a8c6e8');
 smallButton('pick',220,portrait?'ЗМІНИТИ ФОТО':'ДОДАТИ ФОТО',pickPortrait);
 playButton(254,'ГОТОВО',()=>closePortrait(true),false);
 if(portrait)smallButton('reset',288,'СКИНУТИ ФОТО',()=>{portrait=null;photo=null;pickError=false;avatarCache.clear()});
 smallButton('cancel',311,'СКАСУВАТИ',()=>closePortrait(false))
}


 let ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
 ro?.observe(screenEl);
 listen(window,'pagehide',()=>{if(mode==='run'&&!board.ready)pause()});
 return {
 focus(){screenEl.focus({preventScroll:true})},
 menu(){home()},
 active(){return mode==='run'&&!board.ready},
 pauseForMenu(){if(mode==='run'&&!board.ready)pause()},
 resumeMenu(){if(mode==='pause')pause()},
 refreshWallet(){wallet(level);best=session.bestFor(level)},
 shopPause(){shopPaused=mode==='run'&&!board.ready;if(shopPaused)pause()},
 shopReturn(){if(shopPaused&&mode==='pause')pause();shopPaused=false;screenEl.focus({preventScroll:true})},
 remove(){ended=true;speechAbort.abort();stopSpeech();cancelAnimationFrame(raf);ro?.disconnect();off.forEach(f=>f());if(audioCtx)audioCtx.close().catch(()=>{});host.replaceChildren()}
 }
}
