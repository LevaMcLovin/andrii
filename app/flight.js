"use strict";

// Pixel scenery and sprites shared by the shelf and the flight.
function flightArt(c){
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 function disk(x,y,r,k){
  for(let j=-r;j<=r;j++){let dx=Math.round(Math.sqrt(r*r-j*j));rect(x-dx,y+j,2*dx+1,1,k)}
 }
 function line(x,y,u,v,k,z=1){
  let n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,z,z,k)
 }
 function stamp(x,y,z,map,pal){
  map.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(pal[row[i]])rect(x+i*z,y+j*z,z,z,pal[row[i]])})
 }
 function glow(x,y,r,color){
  const a=c.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,a)
 }
 function star(x,y,n,col){rect(x-n,y,2*n+1,1,col);rect(x,y-n,1,2*n+1,col);rect(x,y,1,1,'#fffef8')}
 function sky(w,h,t,cover=false){
  let seed=2224,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const water=Math.round(h*.855),mx=Math.round(w*(cover?.675:.72)),my=Math.round(h*.26),rad=Math.round(Math.min(w,h)*.125);
  let g=c.createLinearGradient(0,0,0,h);
  ['#100f39','#292371','#5242ab','#c359a3','#ff966d','#432670'].forEach((v,i)=>g.addColorStop(i/5,v));rect(0,0,w,h,g);
  for(let i=0;i<Math.floor(w*h/460);i++){
   const x=(r()*w+w-t*1.5%w)%w,y=r()*h*.62;
   if(i%14===0)star(x,y,i%3?1:2,'#ffc799');
   else rect(x,y,1,1,i%2?'#f2c6fe':'#9981ea')
  }
  glow(mx,my,rad*2.7,'#f9bdfb96');disk(mx,my,rad+2,'#fde5d4');disk(mx,my,rad,'#fff5cd');
  for(let [dx,dy,d] of [[-.44,-.52,.14],[-.65,-.21,.08],[.45,.25,.18],[.22,.48,.1],[-.28,.54,.12]])disk(mx+dx*rad,my+dy*rad,Math.round(rad*d),'#ffdfbc');
  for(let i=0;i<13;i++){
   let x=(r()*(w+160)+w+160-(t*6)%(w+160))%(w+160)-90,y=h*(.21+r()*.46);
   for(let j=0;j<5;j++)rect(x+r()*34,y-j*2,26+r()*51-j*5,2,j===0?'#ffafbb80':'#db95ee44')
  }
  for(let i=0;i<3;i++){let x=w*(.08+i*.32),y=h*(.1+(i%2)*.19);line(x,y,x+21,y-9,'#bcb0fc80');star(x,y,1,'#fff5de')}
  // Three depth planes of rooftops, warm windows and distant domes.
  for(let j=0;j<3;j++){
   let col=['#894489','#4c327a','#251f57'][j],period=Math.ceil(w/19)*19;
   for(let i=0;i<period/19;i++){
    let x=((i*19+period-t*(4+j*6)%period)%period)-9,hh=Math.floor((.065+r()*.19-j*.025)*h),y=water-hh;
    let ww=13+Math.floor(r()*8);
    for(let a of [x,x+period]){
     rect(a,y,ww,hh,col);rect(a+4,y-3,8,4,col);
     rect(a,y,2,hh,'#f5a9bc24');
     if(i%6===2){rect(a+6,y-12,1,11,col);rect(a+6,y-12,1,2,'#ffc397')}
    }
    for(let b=4;b<hh-3;b+=5)for(let u=3;u<ww-2;u+=4){
     const light=r();if(light>.52)for(let a of [x,x+period])rect(a+u,y+b,2,2,light>.84?'#ffce83':j===2?'#b066bc':'#df81a5')
    }
   }
  }
// Moscow City: stepped glass roofs, paired slanted towers and illuminated spires.
  const m=water,unit=Math.max(1,Math.min(2,h/290));
  function landmark(x,kind){
   c.save();c.translate(Math.round(x),m);c.scale(unit,unit);
   const ink='#161633',red='#8e2b50',rim='#f28873',gold='#ffcc66',brick='#b74452',night='#372457',ivory='#ffe4b2';
   if(kind===0){
    for(let [pos,ht,width,tilt] of [[-38,72,13,-.28],[-23,96,17,.62],[-4,120,17,-.85],[15,110,13,.7],[30,75,14,-.65]]){
     for(let i=0;i<width;i++){
      let top=-ht+Math.round(i*tilt);
      rect(pos+i,top,1,-top,ink);rect(pos+i,top,1,2,'#ffada0');
      if(i>0&&i<width-1){
       rect(pos+i,top+2,1,-top-2,i<width*.56?'#434780':'#272950');
       for(let v=top+5;v<-3;v+=4)rect(pos+i,v,1,1,(v+i*3)%13===0?gold:'#7779bd')
      }
     }
     rect(pos+1,-ht+4,1,ht-4,'#b399ee')
    }
    for(let j=0;j<87;j++){
     let bend=Math.round(5*Math.sin(j/22));
     rect(-45+bend,-87+j,12,1,night);rect(-45+bend,-87+j,2,1,'#f581c8');
     rect(-35-bend,-87+j,2,1,'#f9bfb4')
    }
   }else if(kind===1){
    // Spasskaya Tower and clock
    for(let i=-50;i<=50;i+=5){rect(i,-16,6,16,red);rect(i,-19,3,4,brick);rect(i,-19,3,1,rim)}
    rect(-15,-54,31,54,ink);rect(-14,-54,27,54,red);rect(-14,-54,5,54,brick);
    for(let i=-12;i<=12;i+=6){rect(i,-52,2,50,'#e36c58');rect(i,-50,1,46,'#93314e')}
    for(let i=-2;i<3;i++){rect(i*5-1,-48,3,10,night);rect(i*5,-47,1,7,gold)}
    rect(-17,-55,35,3,ivory);rect(-14,-59,29,4,brick);
    rect(-12,-86,25,27,ink);rect(-11,-85,23,26,brick);
    for(let i of [-11,10])rect(i,-86,2,28,ivory);
    disk(0,-71,10,gold);disk(0,-71,9,ink);
    for(let j=0;j<12;j++){let a=j*Math.PI/6;rect(Math.cos(a)*8,-71+Math.sin(a)*8,1,1,ivory)}
    line(0,-71,-4,-75,ivory);line(0,-71,5,-73,ivory);disk(0,-71,1,gold);
    rect(-13,-87,27,3,ivory);rect(-9,-98,19,11,red);
    for(let j=-1;j<=1;j++){rect(j*5-1,-96,3,8,ink);rect(j*5,-95,1,5,rim)}
    for(let i=-10;i<=10;i++){let height=1+Math.round((10-Math.abs(i))*3.4);rect(i,-98-height,1,height,i%4===0?'#80b093':'#1f565a')}
    for(let i of [-11,11]){
     rect(i-1,-93,3,7,ivory);rect(i,-100,1,8,gold);
     rect(i-2,-61,5,6,ivory);rect(i,-64,1,4,gold)
    }
    rect(0,-139,1,8,gold);glow(0,-138,11,'#ff3d43a8');
    stamp(-4,-142,1,['....r....','...rrr...','...ryr...','rrryyyrrr','.rryyyr..','..ryyrr..','..rr.rr..','.rr...rr.'],{r:'#ff3949',y:'#ff9b54'});
    disk(0,-24,6,night);rect(-6,-24,13,24,night);rect(-4,-24,8,23,ink)
   }else{
    const domes=[[-32,37,8,'#48bd9f'],[31,43,8,'#f5b957'],[0,76,7,'#ffb244'],[-16,56,10,'#fc5359'],[15,58,10,'#42cec3'],[0,38,12,'#5494eb']];
    for(let [j,[p,ht,size,col]] of domes.entries()){
     rect(p-size,-ht,2*size,ht,ink);rect(p-size+1,-ht,2*size-2,ht,red);
     for(let u=-size+2;u<size;u+=4){
      rect(p+u,-ht,1,ht,rim);rect(p+u,-ht+5,2,6,night);rect(p+u,-ht+6,1,4,gold)
     }
     for(let z=0;z<3;z++)rect(p-size+z,-ht+z*2,2*(size-z),1,ivory);
     rect(p-4,-ht-10,9,10,brick);rect(p-2,-ht-10,1,9,ivory);rect(p+2,-ht-10,1,9,ivory);
     const base=-ht-7;
     for(let v=0;v<2*size+4;v++){
      let a=v/(2*size+4),d=Math.round(size*(a<.43?Math.sin(.65+a*2.14):Math.pow((1-a)/.57,1.65)));
      rect(p-d-1,base-v,2*d+3,1,ink);
      for(let k=-d;k<=d;k++){
       let stripe=(j%2?Math.abs(k)+v:k+v*.72+32)%6;
       rect(p+k,base-v,1,1,stripe<2?ivory:k>d*.6?'#97376b':col)
      }
     }
     let peak=base-2*size-4;rect(p,peak-7,1,9,gold);rect(p-2,peak-5,5,1,gold)
    }
    rect(-40,-12,82,12,red);rect(-41,-13,84,2,ivory);
    for(let k=-34;k<=36;k+=10){disk(k,-6,3,ink);rect(k-3,-6,7,6,ink)}
   }
   c.restore()
  }
  const cycle=Math.max(w,Math.round(355*unit)),offset=(t*10)%cycle;
  for(let j=0;j<3;j++){
   let pos=(cover?[.02,.265,.665]:[.145,.415,.76])[j]*cycle-offset;
   for(let n=-1;n<2;n++){
    let loc=pos+n*cycle;
    if(loc>-65*unit&&loc<w+65*unit)landmark(loc,j)
   }
  }

  g=c.createLinearGradient(0,water,0,h);g.addColorStop(0,'#6544ae');g.addColorStop(1,'#151643');rect(0,water,w,h-water,g);
  for(let i=0;i<w*.8;i++){
   let y=r()*(h-water),x=i%4?r()*w:mx+(r()-.5)*(rad+y*1.2);
   rect(x+Math.sin(t*2+y)*3,water+y,1+r()*13,1,i%4?['#8a65da','#35316e','#ed75ae'][i%3]:'#ffbe8e')
  }
  let deck=water-6,k='#151436';
  for(let x=-120-Math.floor(t*23%120);x<w+130;x+=120){
   rect(x,deck-32,5,43,k);rect(x-2,deck+7,9,3,k);
   line(x+2,deck-32,x+54,deck,k);line(x+2,deck-32,x-51,deck,k);
   for(let d=-36;d<=36;d+=9){let top=deck-30+Math.abs(d)*.59;rect(x+d+2,top,1,deck-top,k)}
   rect(x+1,deck-34,3,2,'#ff7870');
   for(let d=0;d<120;d+=12){rect(x+d,deck-5,1,5,k);rect(x+d-1,deck-6,3,1,'#ffe9a1');glow(x+d,deck-6,4,'#ffac645b')}
  }
  rect(0,deck,w,4,k);rect(0,deck,w,1,'#ff9984');
  if(!cover)rect(0,0,w,h,'#100c321f')
 }
function drone(x,y,z,t,style=0,tilt=0){
  const colors=[['#fff9dc','#d3d6d8','#8792a8','#576380'],['#dffff9','#4ceac9','#179cb4','#125082'],['#ffedf9','#ff96ce','#ee478d','#9c365e']][style];
  const [hi,base,shade,low]=colors;
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(tilt);c.scale(z,z);
  glow(0,0,20,'#fff5d5bb');
  for(let j=0;j<8;j++)rect(-16-j*3,Math.sin(t*15+j*.55)*1.2,3,1,'#d7d7ff'+(120-13*j).toString(16).padStart(2,'0'));
  const spin=[5,3,1,4][Math.floor(t*24)%4];
  rect(-10,-spin,1,spin*2+1,'#e7dfea');rect(-11,-spin,1,spin,'#938eb5');
  // Twin tail booms, high aspect wings and blue/yellow tips.
  stamp(-14,-11,1,[
   '...........kkkk...............',
   '...........kUUk...............',
   '...........kYYk...............',
   '..........kfffbk..............',
   '.kk.......kfffbk..............',
   '.kUk......kfffbk..............',
   '.kYkkkkkkkkbbbskk.............',
   '.kfbbbbbbbbssssk..............',
   '.kbkkkkkkkkfffbkkkkkkkkk......',
   '.kbk....kkkfffffffffffffkkk...',
   '.kbk..kkfbbbbbbbbbbbbdddbbfkk.',
   '.kbk.kkddbbbbbbbbbbbbbbbbbbssk',
   '.kbk..kkdssssssssssssssssskkk.',
   '.kbk....kkkbbbbkkkkkkkkkkk....',
   '.kbkkkkkkkkfffbk..............',
   '.kfbbbbbbbbssssk..............',
   '.kYkkkkkkkkbbbskk.............',
   '.kUk......kbbbs k..............'.replace(' ',''),
   '.kk.......kbbbsk..............',
   '...........kUUk...............',
   '...........kYYk...............',
   '...........kkkk...............'
  ],{k:'#110f28',f:hi,b:base,s:shade,d:low,U:'#008aff',Y:'#ffe131'});
  rect(2,-1,4,1,'#008aff');rect(2,0,4,1,'#ffe131');
  c.restore()
 }
 function gate(x,top,bottom,width,h,time,cut=0,hot=false){
  const X=Math.round(x-width/2),Y=Math.round(bottom),T=Math.round(top),W=Math.round(width);
  const edge=hot?'#ffeb9b':'#ff415c',pulse=.5+.5*Math.sin(time*5);
  rect(X,0,W,T,hot?'#ff33497a':'#fc254921');
  const fade=c.createLinearGradient(0,Math.max(0,T-32),0,T);
  fade.addColorStop(0,'#ff294800');fade.addColorStop(1,'#ff003c40');
  rect(X,0,W,T,fade);
  for(let dy=0;dy<T;dy+=10){
   let n=Math.min(T-dy,6);
   for(let xx of [X,X+W-2]){rect(xx-1,T-dy-n,4,n,'#540f3544');rect(xx,T-dy-n,2,n,edge)}
  }
  for(let dx=0;dx<W;dx+=10)rect(X+dx,T-2,Math.min(6,W-dx),2,edge);
  rect(X,T-2,4,2,edge);rect(X+W-4,T-2,4,2,edge);
  if(T>22){
   let mid=Math.round(x);
   glow(mid,T-13,12,'#ff25467a');
   for(let i=0;i<7;i++)rect(mid-i,T-20+i*2,2*i+1,2,edge);
   rect(mid-1,T-16,2,5,'#51142b');rect(mid-1,T-10,2,2,'#51142b');
  }
  if(cut>=1)return;
  c.save();
  if(cut>0){
   c.beginPath();c.rect(X-2,Y+cut*(h-Y),W+4,h);c.clip()
  }
  // Neon facade, lit windows and a pixel sign.
  const side=Math.round(W*.17),face=W-side;
  rect(X,Y,W,h-Y,'#170e32');rect(X+2,Y+2,W-4,h-Y,'#7a187e');
  rect(X+2,Y+3,face-2,h-Y,'#ab1c9a');
  rect(X+2,Y+3,2,h-Y,'#fa67cd');rect(X+face,Y+3,2,h-Y,'#451960');
  for(let j=Y+7;j<h;j+=12){
   rect(X+4,j,face-4,9,'#5c236b');rect(X+5,j+1,face-6,6,'#2a1d5c');
   for(let u=6;u<face-3;u+=5){
    let v=(u*7+j*53)%19;
    rect(X+u,j+1,3,5,v>15?'#ffc899':v>9?'#a66bee':'#514397');
    rect(X+u,j+1,3,1,v>15?'#fffacc':'#e089f2')
   }
   rect(X+face+2,j,W-face-4,8,'#421a60');rect(X+face+2,j+1,W-face-4,2,'#ad4cd9')
  }
  rect(X,Y,W,6,'#391234');rect(X+1,Y+1,W-2,2,'#ff99e9');rect(X+1,Y+3,W-2,2,'#ec43bf');
  let S=Math.max(1,Math.floor((W-6)/15)),by=Y+9;
  rect(X,by-2,W,7*S+9,'#331039');
  rect(X+1,by-1,W-2,7*S+6,'#ee3fb4');
  rect(X+2,by,W-4,7*S+4,'#ce1799');
  let sign=['w.....w.wwwwww.','w.....w.ww...ww','w..w..w.ww...ww','w..w..w.wwwwww.','w.w.w.w.ww...ww','www.www.ww...ww','.w...w..wwwwww.'];
  stamp(Math.round(x-7.5*S),by+3,S,sign,{w:'#79176d'});
  stamp(Math.round(x-7.5*S),by+2,S,sign,{w:'#fff9ff'});
  for(let dx of [3,W-5]){glow(X+dx,Y+2,6,'#ff80c277');rect(X+dx,Y+1,2,2,pulse>.5?'#fff9ff':'#ff5269')}
  c.restore()
 }
 function bomb(x,y,z,angle){
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(z,z);
  stamp(-4,-7,1,['kk.....kk','kfk...kfk','ksskkkssk','.kssgssk.','..kkkkk..','.kfsssgk.','kfbsssggk','kfssssggk','krrrrrrrk','kyyyyyyyk','ksssggggk','.ksggggk.','..kkkkk..'],{k:'#160e2d',f:'#eef6ff',g:'#2c3554',s:'#697798',b:'#c9dbff',r:'#ff5e39',y:'#ffd344'});c.restore()
 }
 function missile(x,y,angle,time){
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);
  glow(-7,0,14,'#ff934c91');
  for(let i=0;i<22;i++)rect(-9-i,Math.sin(9*time+i)*1.4-1,1,i<9?3:1,i<8?'#fff2a1':i<15?'#ff6e24':'#f47f6680');
  stamp(-9,-5,1,[
   'kkk..................','krrkk................','.krrrkkkkkkkkkkk.....','..kksffffffrrfrrkk...','..ksfffffffrrfrrrrkk.','..kssssssssrrsrrrrrrk','..kkdddddddrrdrrkk...', '.krrrkkkkkkkkkkk.....','krrkk................','kkk..................'
  ],{k:'#170e31',r:'#ff3649',s:'#bccbe3',f:'#fffad9',d:'#5b5891'});c.restore()
 }
 function blast(x,y,age,z){
  if(age<0||age>.87)return;
  let q=age/.87;
  c.save();c.globalAlpha=Math.min(1,(1-q)*3);
  let r=z*(4+Math.sin(Math.min(1,q*1.8)*1.57)*26);
  glow(x,y,r*2.1,'#ff73268c');
  if(q<.41){
   c.strokeStyle='#ffe8a1';c.lineWidth=2;c.beginPath();c.arc(x,y,r*1.42,0,Math.PI*2);c.stroke()
  }
  for(let k=0;k<10;k++){
   let b=2.4*k,d=r*(k%3===0?.4:.83),xx=x+Math.cos(b)*d,yy=y+Math.sin(b)*d-q*q*26;
   let size=Math.ceil((1-q*.75)*(k%2?10:14)*z);
   disk(xx,yy,size+1,'#33162e');disk(xx,yy,size,q<.47?'#d23626':'#593449');
   disk(xx,yy-2,Math.max(1,size-2),q<.34?'#ff9026':q<.56?'#ec572e':'#8b5661')
  }
  if(q<.5){disk(x,y,Math.round(z*(1-q*1.85)*21),'#ffd933');disk(x,y,Math.round(z*(1-q*1.85)*13),'#fff7cf')}
  for(let i=0;i<20;i++){let ang=i*2.4,ds=(.15+q)*z*(42+i%5*14);rect(x+Math.cos(ang)*ds,y+Math.sin(ang)*ds+q*q*65,i%3+1,2,i%3?'#ffb540':'#ffeabe')}
  c.restore()
 }
 return {sky,drone,gate,bomb,missile,blast,rect,star,glow,disk}
}
function flightCover(){
 const cv=document.createElement('canvas');cv.width=404;cv.height=240;
 const a=flightArt(cv.getContext('2d'));
 a.sky(404,240,0,true);
 a.gate(339,63,134,60,240,.4);
 a.gate(51,48,146,48,240,.2,.22);
 a.blast(54,150,.18,1.2);
 a.bomb(175,158,1.6,.44);
 a.drone(182,99,4,0,0,-.14);
 return cv.toDataURL()
}

function openFlight(host,session){
 host.innerHTML='<div id="air" tabindex="-1" aria-label="Дерусифікація"><canvas aria-label="Дрон «Лютий» між вежами WB і червоним пунктиром"></canvas><div class="airHud"><div id="airPts" aria-live="polite"></div><button id="airPause" class="square" aria-label="Пауза">Ⅱ</button></div><div id="airNote" role="status"></div><div id="airPanel"></div><div id="airHint">Тап або пробіл — угору</div></div>';
 const root=$('air'),cv=root.querySelector('canvas'),c=cv.getContext('2d'),a=flightArt(c),panel=$('airPanel'),pauseBtn=$('airPause'),hint=$('airHint'),note=$('airNote');
 const scenery=document.createElement('canvas'),bg=flightArt(scenery.getContext('2d'));
 const off=[],on=(el,key,f)=>{el.addEventListener(key,f);off.push(()=>el.removeEventListener(key,f))};
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 let mode='home',w=0,h=0,x=0,y=.48,vy=0,items=[],crash=null,points=0,bars=0,earned=0,bonus=0,t=0,skyTime=0,prev=0,raf,skyAge=1,ctx,master,noticeUntil=0,ended=false;

 const best=()=>session.bestFor(2),paintKey='night.style.'+(userId||'guest');
 let style=[0,1,2].includes(+get(paintKey))?+get(paintKey):0;
 if(best()<[0,10,25][style])style=0;
 const sound=()=>{
  try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.connect(ctx.destination)}
   master.gain.value=muted?0:loud/100;ctx.resume().catch(()=>{})
  }catch{}
 };
 function tone(freq,len=.13,wait=0,kind='triangle'){
  if(!ctx||!master||muted)return;
  let src=ctx.createOscillator(),v=ctx.createGain(),now=ctx.currentTime+wait;
  src.type=kind;src.frequency.setValueAtTime(freq,now);v.gain.setValueAtTime(.16,now);v.gain.exponentialRampToValueAtTime(.001,now+len);
  src.connect(v);v.connect(master);src.start(now);src.stop(now+len+.02)
 }
 function volume(v){
  if(v>0){loud=v;put('gameon.volume',v)}
  session.volume(v>0);sound();showVolume()
 }
 on(slider,'input',()=>volume(+slider.value));on(slider,'pointerup',()=>root.focus({preventScroll:true}));
 function hud(){
  $('airPts').hidden=mode==='home'||mode==='over';
  $('airPts').innerHTML='Знижено <b>'+points+'</b><span>Рекорд '+best()+'</span>';
  wallet(2)
 }
 function notify(gains,label){
  note.innerHTML=gains.map((qty,i)=>qty?'<span class="airGain">'+jewel(i+1)+'<b>+'+qty+'</b><span class="airUnit"> '+rewards[i][0]+'</span></span>':'').join('');
  if(label){const caption=document.createElement('span');caption.textContent=label;note.append(caption)}
  noticeUntil=t+1.25;note.hidden=false
 }
 function view(next){
  mode=next;panel.hidden=next==='fly';pauseBtn.hidden=next!=='fly';hint.hidden=next!=='fly'||t>4;
  note.hidden=true;hud();
  if(next==='fly'){root.focus({preventScroll:true});return}
  const home=next==='home',over=next==='over';
  panel.innerHTML='<div class="airCard"><div class="airKicker">'+(home?'МОСКВА  •  ДРОН «ЛЮТИЙ»':over?({rocket:'ВЛУЧАННЯ РАКЕТИ',tower:'ЗІТКНЕННЯ З WB',ground:'ПАДІННЯ'})[crash.kind]:'ПОЛІТ ПРИЗУПИНЕНО')+'</div><h2>'+(home?'Дерусифікація':over?'Знижено · '+points:'Пауза')+'</h2>'+
   (home?'<p>Пролітай між червоним пунктиром і вежею WB. Бомба падає автоматично.</p><div class="flightRates"><span>'+ECONOMY.flightEvery[0]+' веж → '+jewel(1)+'</span><span>'+ECONOMY.flightEvery[1]+' веж → '+jewel(2)+'</span><span>'+ECONOMY.flightEvery[2]+' веж → '+jewel(3)+'</span></div><div class="hangar" aria-label="Колір дрона"></div>':
    '<div class="flightPay">'+jewel(1)+' +'+bars+' &nbsp; '+jewel(2)+' +'+earned+' &nbsp; '+jewel(3)+' +'+bonus+'</div><p>Рекорд · '+best()+'</p>')+
   '<button class="play" id="airStart">'+ico('play')+(home?'Злетіти':over?'Ще раз':'Продовжити')+'</button>'+
   (home?'<small>Тап, клік або пробіл — один підйом. Між натисканнями дрон падає.</small>':'<button class="airHome">До ангара</button>')+'</div>';
  if(home){
   const rack=panel.querySelector('.hangar');
   [0,10,25].forEach((n,i)=>{
    let b=document.createElement('button'),v=document.createElement('canvas');v.width=84;v.height=42;
    flightArt(v.getContext('2d')).drone(43,22,2,0,i);
    b.append(v);b.setAttribute('aria-pressed',style===i);b.disabled=n>best();
    b.title=['Срібло','М’ята','Малина'][i]+(b.disabled?' · Рекорд '+n:'');b.setAttribute('aria-label',b.title);
    let tag=document.createElement('span');tag.textContent=b.disabled?'від '+n:style===i?'Обрано':b.title;b.append(tag);
    b.onclick=()=>{style=i;put(paintKey,style);view('home');rackFocus(i)};
    rack.append(b)
   })
  }else panel.querySelector('.airHome').onclick=()=>view('home');
  $('airStart').onclick=()=>start();
  function rackFocus(i){panel.querySelector('.hangar').children[i].focus({preventScroll:true})}
 }
 function lift(){vy=-.73;tone(490,.09);tone(740,.08,.04)}
 function start(){
  if(mode==='fly'||mode==='crash')return;
  sound();
  if(mode!=='pause'){
   t=points=bars=earned=bonus=noticeUntil=0;y=.49;crash=null;items=[];
   addGate();lift()
  }
  prev=0;view('fly')
 }
 function pause(){if(mode==='fly')view('pause')}
 function resize(){
  const width=host.clientWidth,height=host.clientHeight;
  if(!width||!height)return;
  const scale=Math.min(width/245,height/300);
  w=cv.width=scenery.width=Math.round(width/scale);h=cv.height=scenery.height=Math.round(height/scale);
  x=Math.round(clamp(w*.29,94,162));skyAge=1;
  if(mode==='fly'&&!pop.open)pause()
 }
 const speed=()=>Math.max(118,Math.min(w*.38,189));
 // Fixed world positions, shared scrolling camera.
 // Integrate the speed multiplier so gates never jump as the drone accelerates.
 const travelled=seconds=>{
  const ramp=clamp(seconds-5,0,60);
  return seconds+.0025*ramp*ramp+.30*Math.max(0,seconds-65)
 };
 const center=g=>x+(g.at-travelled(t))*speed();
 const half=21;
 function addGate(){
  let last=items[items.length-1],level=last?last.level+1:0;
  let gap=.365-Math.min(level,16)*.004;
  let mid=last?clamp(last.mid+(Math.random()-.5)*.36,.345,.655):.49;
  items.push({level,mid,top:mid-gap/2,bottom:mid+gap/2,at:last?last.at+1.68-Math.min(level,16)*.013:1.56})
 }
 function scoreGate(g){
  g.passed=true;points++;
  let old=best();session.record(points,2);
  const gains=[0,0,0];let label='';
  if(rewardDue(points,ECONOMY.flightEvery[0])){put('dnipro.wallet.1',balance(1)+1);bars++;gains[0]++}
  if(rewardDue(points,ECONOMY.flightEvery[1])){put('dnipro.wallet.2',balance(2)+1);earned++;gains[1]++}
  if(rewardDue(points,ECONOMY.flightEvery[2])){put('dnipro.wallet.3',balance(3)+1);bonus++;gains[2]++}
  if(dailyScore(1,points)){earned+=5;gains[1]+=5;label='Завдання дня'}
  if((points===10||points===25)&&old<points)label='Відкрито колір «'+(points===10?'М’ята':'Малина')+'»';
  if(gains.some(Boolean)||label)notify(gains,label);
  tone(720);tone(1020,.14,.07);hud()
 }
 function boom(){
  tone(104,.28,0,'sawtooth');tone(63,.44,.03,'square');tone(39,.5,.09)
 }
 function hit(kind,g){
  crash={kind,g,age:0,delay:kind==='rocket'?.41:0,tilt:vy*.42,origin:y};
  mode='crash';pauseBtn.hidden=hint.hidden=note.hidden=true;
  if(crash.delay){tone(1160,.22,0,'sawtooth');tone(780,.27,.14,'sawtooth')}
  else boom();
  if(cloud)syncNow()
 }
 function step(dt){
  if(mode==='fly'||mode==='crash'){
   t+=dt;
   for(const g of items)if(g.drop!=null&&!g.boom&&t-g.drop>=.28){boom();g.boom=true}
  }
  if(mode==='crash'){
   let was=crash.age;
   crash.age+=dt;
   if(was<crash.delay){
    const u=Math.min(crash.age,crash.delay);
    y=clamp(crash.origin+crash.tilt*u*.46+.22*u*u,11/h,.94)
   }
   if(was<crash.delay&&crash.age>=crash.delay)boom();
   if(crash.age>=crash.delay+.39)view('over');
   return
  }
  if(mode!=='fly')return;
  if(t>noticeUntil)note.hidden=true;
  if(t>2.4)hint.hidden=true;
  vy=Math.min(1.12,vy+2.5*dt);
  y+=vy*dt;
  if(y*h<11){y=11/h;vy=0}
  if(y*h>=h-7){hit('ground');return}
  while(center(items[items.length-1])<w+half)addGate();
  for(const g of items){
   const d=center(g)-x;
   if(g.passed)continue;
   if(d>half+12)break;
   if(d< -half-11){scoreGate(g);continue}
   if(y*h-7<=g.top*h){hit('rocket',g);return}
   if(y*h+7>=g.bottom*h){hit('tower',g);return}
   if(d<=0&&g.drop==null){g.drop=t;g.from=y}
  }
  while(center(items[0])< -100)items.shift()
 }
 function scene(){
  let extra=crash?crash.age:0;
  for(let g of items){
   let px=center(g),roof=g.bottom*h,age=g.drop==null?-1:t-g.drop;
   if(px>w+half+2)continue;
   let cut=clamp((age-.28)/.33,0,1);
   a.gate(px,g.top*h,roof,half*2,h,t,cut,crash?.g===g&&crash.kind==='rocket');
   if(age>=0&&age<.28){
    const f=age/.28;
    a.bomb(px,g.from*h+5+(roof-5-g.from*h)*f*f,1,0)
   }
   if(age>=.28){
    a.blast(px,roof,age-.28,.96);
    a.blast(px+6,roof+(h-roof)*.35,age-.38,.74);
    a.blast(px-4,roof+(h-roof)*.72,age-.48,.85)
   }
  }
  const py=y*h,dxFly=crash?.delay?Math.min(extra/crash.delay,1)*38:0;
  if(!crash||extra<crash.delay){
   a.drone(x+dxFly,py,1,t,style,crash?crash.tilt*.46+extra*.2:vy*.42);
   if(crash){
    const left=1-extra/crash.delay,dx=Math.min(w-x+10,275),dy=-Math.min(py+10,125);
    a.missile(x+dxFly+dx*left,py+dy*left,Math.atan2(-dy,-dx),extra)
   }
  }else{
   a.blast(x+dxFly-(travelled(t)-travelled(t-extra+crash.delay))*speed(),py,extra-crash.delay,1.35)
  }
 }
 function animate(now){
  if(ended)return;
  if(now-prev<(mode==='home'?1000/24:mode==='over'||mode==='pause'?1000/10:0)&&skyAge<1){
   raf=requestAnimationFrame(animate);return
  }
  let dt=prev?clamp((now-prev)/1000,0,.08):0;prev=now;
  if(mode==='fly'||(mode==='home'&&!reducedMotion.matches)||mode==='crash'){skyTime+=mode==="home"?dt:travelled(t+dt)-travelled(t);skyAge+=dt}
  if(skyAge>.066){bg.sky(w,h,skyTime);skyAge=0}
  while(dt>0&&(mode==='fly'||mode==='crash')){let u=Math.min(dt,.008);step(u);dt-=u}
  c.drawImage(scenery,0,0);
  if(mode!=='home')scene();
  raf=requestAnimationFrame(animate)
 }
 function key(e){
  if(pop.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target===slider&&e.code!=='KeyP')return;
  if(e.target?.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return;
  if(['Space','ArrowUp','KeyW'].includes(e.code)){
   e.preventDefault();if(!e.repeat){if(mode==='fly')lift();else start()}
  }else if(!e.repeat){
   if(e.code==='KeyP'||e.code==='Escape'){if(mode==='pause')start();else pause()}
   if(e.code==='KeyR'&&mode!=='home'&&mode!=='crash'){mode='over';start()}
   if(e.code==='KeyM')volume(muted?loud:0)
  }
 }
 on(window,'keydown',key);
 on(cv,'pointerdown',e=>{
  if(mode!=='fly'||!e.isPrimary||e.button!==0)return;
  e.preventDefault();root.focus({preventScroll:true});lift()
 });

 on(window,'blur',pause);on(document,'visibilitychange',()=>{if(document.hidden)pause()});
 pauseBtn.onclick=pause;
 const ob=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{if(host.clientWidth!==lastW||host.clientHeight!==lastH){lastW=host.clientWidth;lastH=host.clientHeight;resize()}}):null;
 let lastW=host.clientWidth,lastH=host.clientHeight;
 if(ob)ob.observe(host);else on(window,'resize',resize);
 resize();view('home');showVolume();raf=requestAnimationFrame(animate);
 return {focus(){root.focus({preventScroll:true})},menu(){view('home')},pauseForMenu(){pause()},resumeMenu(){if(mode==='pause')start()},active(){return mode==='fly'},refreshWallet(){hud()},shopPause:pause,shopReturn(){root.focus({preventScroll:true})},
  remove(){ended=true;cancelAnimationFrame(raf);ob?.disconnect();off.forEach(f=>f());ctx?.close().catch(()=>{});host.replaceChildren()}}
}
