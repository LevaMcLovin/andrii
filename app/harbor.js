"use strict";

/* Original, deterministic pixel art. Paint once into a low-resolution canvas.
 * Integer scanlines avoid antialiasing around the tower, waves and distant ridges.
 */
let harborBackdrop;
function harbor() {
  if (harborBackdrop) return harborBackdrop;
  const canvas = document.createElement('canvas');
  const w=canvas.width=480, h=canvas.height=152;
  const c=canvas.getContext('2d',{alpha:false});
  let state=2019;
  const random = n => {
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return Math.floor(n*state/4294967296);
  };
  function box(x,y,width,height,color) {
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height));
  }
  function row(x,y,length,color){box(x,y,length,1,color)}
  function dot(x,y,color){row(x,y,1,color)}
  function line(x,y,X,Y,color,thick=1) {
    const steps=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=steps;i++) box(x+(X-x)*i/steps,y+(Y-y)*i/steps,thick,thick,color);
  }
  function polygon(points,color) {
    const ys=points.map(p=>p[1]);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const edges=[];
      points.forEach(([x1,y1],i)=>{
        const [x2,y2]=points[(i+1)%points.length];
        if(y>=Math.min(y1,y2) && y<Math.max(y1,y2))
          edges.push(Math.round(x1+(y-y1)*(x2-x1)/(y2-y1)));
      });
      edges.sort((a,b)=>a-b);
      for(let i=0;i<edges.length;i+=2)row(edges[i],y,edges[i+1]-edges[i],color);
    }
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,r*2,r*2,g);
  }
  function disk(x,y,r,color){
    for(let i=-r;i<=r;i++){
      const dx=Math.round(Math.sqrt(r*r-i*i));
      row(x-dx,y+i,dx*2+1,color);
    }
  }
  function gradient(y,stop,colors) {
    const g=c.createLinearGradient(0,y,0,stop);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    box(0,y,w,stop-y,g);
  }
  function star(x,y,k=1,color='#f8ebdf'){
    row(x-k,y,2*k+1,color);box(x,y-k-1,1,2*k+3,color);
    dot(x,y,'#ffffff');
  }
  gradient(0,99,['#18184c','#34327d','#7249b1','#d26ab2','#ff947e','#ffcf75']);
  glow(284,82,111,'#ff834ddf');
  for(let i=0;i<260;i++){
    const x=random(w),y=random(74);
    if(i%19===0)star(x,y,1,'#fffacfbd');
    else dot(x,y,['#fffbea98','#7967e5','#f4cbefd0','#b69feb82'][random(4)]);
  }
  // Soft-edged cumulus clouds with hand-stepped highlights.
  function cloud(x,y,s,body,rim){
    for(let k=0;k<8;k++){
      const x0=x+random(s),height=1+random(2+Math.floor(s/10));
      const width=Math.max(3,random(Math.floor(s/2)));
      box(x0,y-height,width,height,body);
      row(x0+2,y-height-1,Math.max(1,width-4),body);
    }
    row(x-5,y,s+7,rim);row(x+s/3,y+2,s/2,rim);
    row(x-11,y-2,s/3,body);
  }
  cloud(183,51,49,'#9b57b9','#ef8fc3');
  cloud(319,61,37,'#b85db0','#ffad9e');
  cloud(420,45,54,'#8a50ba','#cf77c0');
  cloud(250,30,30,'#6b4ab0','#be6ecc');
  glow(276,79,55,'#ffd871e0');
  disk(276,79,23,'#ffdb7f');
  disk(276,79,21,'#fff3b9');
  for(let i=0;i<55;i++){
    const x=150+random(330),y=56+random(37);
    row(x,y,random(25)+4,random(2)?'#ffcb9299':'#ffd6aeaa');
  }
  cloud(215,68,42,'#e778aa','#ffb88c');
  cloud(291,77,23,'#f58793','#fff3c8');
  cloud(438,62,48,'#bc63b6','#ff9996');
  row(258,87,40,'#ffc577');row(254,90,48,'#ffb37b');
  // Headlands recede into the orange sky.
  function ridge(pts,col,shine){
    polygon([...pts,[pts.at(-1)[0],100],[pts[0][0],100]],col);
    for(let j=1;j<pts.length;j++){
      const [x,y]=pts[j-1],[xx,yy]=pts[j];
      line(x,y,xx,yy,shine);
      for(let i=x;i<xx;i+=2+random(4)){
        const a=Math.round(y+(yy-y)*(i-x)/(xx-x));
        if(random(3))row(i,a,2+random(4),shine);
      }
    }
  }
  ridge([[0,50],[154,45],[178,62],[194,58],[213,71],[232,78],[255,87],[265,95],[281,95],[290,89],[304,86],[317,79],[325,81],[351,63],[370,79],[405,74],[427,78],[464,53],[480,47]],'#a052a7','#e779aa');
  ridge([[0,58],[163,53],[186,72],[198,67],[212,76],[222,79],[237,91],[253,96],[277,97],[303,95],[314,88],[325,87],[344,73],[361,82],[392,87],[407,85],[429,64],[437,69],[462,61],[480,54]],'#624398','#ae61b6');
  ridge([[0,78],[149,68],[171,80],[185,77],[204,87],[217,89],[229,94],[247,97],[312,99],[321,95],[352,92],[386,76],[414,94],[453,68],[480,66]],'#3c357d','#8057b1');
  for(let i=0;i<65;i++){
    const x=168+random(66),y=93+random(6);
    row(x,y,1+random(2),random(2)?'#ffcb84':'#ff9268');
  }
  // A golden wake through the water.
  gradient(98,152,['#ac61b4','#5155ad','#344594','#222862','#161745']);
  for(let i=0;i<1150;i++){
    const x=random(480),y=random(54)+98;
    row(x,y,1+random(12),['#a582e975','#ecacff69','#1d2e7c68','#5baae191','#b8daff69'][random(5)]);
  }
  for(let y=98;y<149;y++){
    const d=y-98,sz=6+d*.62;
    for(let j=0;j<5;j++){
      const x=276+random(sz*2)-sz;
      row(x,y,1+random(10),['#ffd489','#fff6b9','#ff9074','#ffa671'][random(4)]+(d<22?'fd':d<38?'aa':'66'));
    }
  }
  for(let i=0;i<16;i++)star(222+random(122),101+random(47),1,'#ffefbaa8');
  // Small sailing boat.
  const ink='#181943';
  line(231,101,231,121,ink);
  polygon([[230,103],[230,117],[218,117]],'#ffe8b2');
  polygon([[233,107],[239,117],[233,117]],'#ff997f');
  polygon([[217,119],[243,119],[239,123],[222,123]],ink);
  row(220,119,18,'#eb715a');row(226,124,18,'#ded9ff');
  for(let y=125;y<133;y++)row(221+random(9),y,3+random(8),'#27336ac2');

  // Cliff faces and strata, with a narrow band of warm light from the left.
  polygon([[281,152],[298,139],[310,138],[320,127],[325,110],[340,105],[347,91],[371,84],[407,87],[430,84],[453,78],[480,81],[480,152]],'#17183e');
  polygon([[292,150],[306,139],[314,138],[324,111],[337,107],[345,95],[358,91],[341,122],[318,141]],'#5c3669');
  polygon([[323,117],[335,110],[329,131],[318,138]],'#98506c');
  polygon([[343,109],[350,95],[375,92],[364,109],[356,110],[346,133],[331,136]],'#432958');
  polygon([[367,130],[376,104],[399,96],[389,115],[378,117]],'#362557');
  polygon([[382,151],[398,120],[423,112],[413,136]],'#242056');
  for(let i=0;i<54;i++){
    const x=323+random(137), y=115+random(35), k=1+random(5);
    line(x,y,x-k,y+2*k,'#66488656',random(3)+1);
  }
  for(let i=0;i<95;i++){
    const x=323+random(145),y=89+random(9)-Math.floor((x-371)/12);
    if(x>345||y>105)box(x,y,3+random(13),2+random(5),['#363053','#3f5070','#754067','#28244d'][random(4)]);
  }
  polygon([[337,105],[347,91],[365,85],[401,88],[417,85],[450,77],[480,81],[480,94],[420,96],[407,103],[365,98]],'#154953');
  for(let i=0;i<180;i++){
    const x=342+random(138);
    const y=Math.max(79,92+(x<352?(352-x)*.8:0)-(x>415?(x-415)*.24:0))+random(9)-4;
    row(x,y,1+random(7),['#288a77','#56b37b','#7ec777','#275469','#f2bc71'][random(5)]);
  }
  row(316,136,13,'#9e91ce');row(304,142,11,'#c6b0e9');row(290,150,16,'#9496d6');
  function pine(x,y,size,shadow,light){
    box(x-1,y-size,2,size,shadow);
    for(let j=2;j<size-2;j++){
      const r=Math.max(1,Math.round((j/size*.24+.04)*size*(1-(j%6)*.057)));
      row(x-r,y-size+j,r*2+1,shadow);
      row(x-r-1,y-size+j,1+random(Math.ceil(r*.68)),light);
      if(random(3)===0)row(x+1,y-size+j,r+2,shadow);
    }
  }
  for(let i=0;i<15;i++){
    const x=404+random(76);
    pine(x,90-Math.floor((x-410)/6),10+random(23),'#1d3054','#326271');
  }
  pine(353,92,23,'#20204d','#396679');
  pine(346,99,14,'#252351','#469479');
  pine(439,92,43,'#19214d','#236573');
  pine(457,84,52,'#18183e','#214769');
  pine(471,96,73,'#101739','#213455');

  // Lighthouse and keeper's cottage.
  const x=376;
  polygon([[x-9,39],[x+9,39],[x+15,91],[x-15,91]],ink);
  for(let y=41;y<89;y++){
    const r=7+Math.floor((y-41)/8), red=y>=50&&y<60||y>=73&&y<83;
    row(x-r,y,r*2+1,red?'#ef574c':'#fff4d9');
    row(x-r,y,2,red?'#ff9f64':'#fff9dd');
    row(x+2,y,r-1,red?'#bf3456':'#cba4bd');
    row(x+r-2,y,3,red?'#7a2852':'#866594');
    if(random(4)===0)row(x-r+random(r),y,2,red?'#d74b53':'#eed0c6');
  }
  function windowAt(x,y){
    box(x-1,y-1,6,9,'#924565');box(x,y,4,7,'#29224c');
    box(x+1,y+1,2,4,'#ffe477');row(x-1,y+7,6,'#ffd789');
  }
  windowAt(372,43);windowAt(371,63);
  box(371,80,8,10,ink);box(372,81,5,8,'#704361');dot(373,85,'#ffc76c');
  box(362,89,28,3,ink);row(362,89,17,'#eb955f');
  box(364,92,24,2,'#685672');row(364,92,11,'#ffc281');
  // Gallery railing, tiles on the roof, and the lantern.
  box(367,24,19,16,ink);box(366,27,21,10,'#a33246');
  box(368,28,17,9,'#ffb648');box(369,29,15,7,'#fff597');
  box(371,29,10,6,'#fffedc');
  for(let j=0;j<4;j++)box(367+j*6,27,1,10,'#472347');
  box(361,36,31,2,ink);
  for(let j=0;j<9;j++)box(360+j*4,35,1,6,ink);
  box(360,40,33,2,ink);row(360,40,18,'#dc6b58');
  box(365,42,23,1,'#673452');
  polygon([[362,26],[376,15],[390,26]],ink);
  polygon([[365,25],[376,17],[387,25]],'#f8554d');
  polygon([[376,17],[385,25],[379,25]],'#a73252');
  line(366,24,375,17,'#ffaf65');
  row(363,26,27,ink);row(366,25,14,'#ff8564');
  box(376,9,1,10,ink);box(375,14,3,3,ink);dot(376,8,'#fff295');
  box(377,9,9,2,'#4394fa');box(377,11,9,2,'#ffdc53');
  // Beam and sunlit glints.
  const beam=c.createLinearGradient(200,0,369,0);
  beam.addColorStop(0,'#fff7af00');beam.addColorStop(.54,'#ffed9157');beam.addColorStop(1,'#fff7aaef');
  polygon([[201,0],[371,29],[371,35],[201,52]],beam);
  line(227,9,367,29,'#fff4c17a');
  polygon([[384,30],[480,14],[480,40],[384,34]],'#ffec8659');
  glow(376,32,37,'#ffb635d0');glow(376,32,15,'#ffe982d8');
  box(374,28,5,8,'#fffef8');star(376,32,5,'#ffffff');
  box(391,75,30,14,ink);box(392,76,28,12,'#d37867');
  box(403,76,17,12,'#5f355b');
  box(410,63,4,9,ink);row(409,63,6,'#f2926d');
  polygon([[387,77],[396,66],[415,66],[425,77]],ink);
  polygon([[388,76],[396,67],[405,76]],'#ffd699');
  polygon([[397,67],[414,67],[422,75],[405,75]],'#bd394f');
  line(397,68,414,68,'#f26b4b');
  for(let i=0;i<5;i++)line(401+3*i,70,405+3*i,74,'#9e3352');
  windowAt(395,78);windowAt(406,78);windowAt(414,78);
  glow(396,82,11,'#ffac3a8c');
  for(let i=0;i<11;i++){
    const a=344+i*5;box(a,97+Math.round(Math.cos(i)),2,5,'#3d2648');
    row(a,97+Math.round(Math.cos(i)),2,'#fcac69');
  }
  line(344,99,365,97,'#a36152');line(364,97,395,99,'#ab6454');
  for(let i=0;i<14;i++){
    const a=421+random(68);
    pine(a,111+random(25),20+random(49),'#111433','#1d3652');
  }
  for(let i=0;i<19;i++){
    const a=390+random(105);
    pine(a,162,12+random(40),'#0e112c','#171b3d');
  }
  // Distant birds and shooting stars.
  function gull(x,y,size,color){
    for(let d of [-1,1]){
      line(x,y,x+d*size,y-size,color);line(x+d*size,y-size,x+d*(size+2),y-size,color);
    }
  }
  gull(308,44,3,'#2b235b');gull(318,38,2,'#251e59');gull(304,36,1,'#2b235b');
  gull(213,68,2,'#362255');gull(202,61,1,'#382751');
  line(249,12,232,22,'#dcaef05e');line(239,18,232,22,'#fff7dc');star(232,22,1);
  const shade=c.createLinearGradient(0,0,264,0);
  ['#17183a','#19183cf9','#1d1b46ec','#231e51d6','#26245e79','#2d2a6300'].forEach((v,i)=>shade.addColorStop(i/5,v));
  box(0,0,264,h,shade);
  for(let i=0;i<110;i++){
    const x0=random(204),y0=random(h);
    if(i%17===0)star(x0,y0,1,'#ebd4fe80');
    else dot(x0,y0,'#bcb4ff55');
  }
  harborBackdrop=canvas.toDataURL();
  return harborBackdrop;
}
