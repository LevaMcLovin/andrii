"use strict";

// Reuse the buttons and their SVG nodes. Background sync must not remove keyboard focus.
function drawToolBalances(host,currency,locked,roulette){
 if(!host.childElementCount){
  rewards.forEach((_,i)=>{
   const button=document.createElement('button');
   if(roulette){
    button.className='rl-money';
    button.dataset.rlCurrency=i+1;
    button.innerHTML=jewel(i+1);
   }else{
    button.dataset.currency=i+1;
    button.innerHTML='<span class="coin">'+jewel(i+1)+'</span>';
   }
   button.appendChild(document.createTextNode(''));
   host.appendChild(button);
  });
 }
 rewards.forEach(([name],i)=>{
  const button=host.children[i],active=currency===i+1,amount=cloud?balance(i+1):0;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-label',name+' · '+amount);
  button.disabled=locked;
  if(button.dataset.amount!==String(amount)){
   button.dataset.amount=amount;
   button.lastChild.nodeValue=amount.toLocaleString('uk-UA');
  }
 });
}

// Upgrader uses the same authenticated wallet as both games and the skin shop.
const upgradeUI=(()=>{
 const root=$('upgrader'),u=id=>root.querySelector('#up-'+id);
 let currency=1,units=50000,stake=10,spinning=false;
 let pendingMemory=null;
 const fmt=n=>n.toLocaleString('uk-UA'),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const chanceText=n=>n<1000?(n/1000).toFixed(3).replace('.',','):String(n/1000);
 const fromPos=p=>p<=999?1+Math.round(p*998/999):(1+Math.round((p-1000)*74/9000))*1000;
 const toPos=n=>n<1000?Math.round((n-1)*999/998):1000+Math.round((n/1000-1)*9000/74);
 const maxStake=()=>cloud?Math.min(balance(currency),Math.floor((1000000001*units-1)/100000)):0;
 const payout=()=>Math.floor(stake*100000/units);
 const pendingKey=()=>'lm.upgrade.pending.'+userId;
 function pending(){if(!userId)return null;try{const x=JSON.parse(localStorage.getItem(pendingKey())||'null');if(x?.request&&(!x.owner||x.owner===userId)&&[1,2,3].includes(x.currency)&&Number.isSafeInteger(x.stake)&&Number.isInteger(x.units))return x}catch{}return pendingMemory?.owner===userId?pendingMemory:null}
 function keep(x){pendingMemory=x;try{if(x)localStorage.setItem(pendingKey(),JSON.stringify(x));else localStorage.removeItem(pendingKey())}catch{}}
 function status(text,color=''){u('status').textContent=text;u('status').style.color=color}
 function paint(el){const p=(Number(el.value)-Number(el.min))/Math.max(1,Number(el.max)-Number(el.min))*100;el.style.background='linear-gradient(to right,#b092ff 0%,#b092ff '+p+'%,#48425d '+p+'%,#48425d 100%)'}
 function zone(){const width=360*units/100000,point=a=>[150+110*Math.sin(a*Math.PI/180),150-110*Math.cos(a*Math.PI/180)];
 const p=point(180-width/2),q=point(180+width/2);
 u('zone').setAttribute('d','M '+p.join(' ')+' A 110 110 0 '+(width>180?1:0)+' 1 '+q.join(' '))}
 function draw(preserve=false,background=false){
  const x=pending();if(x&&!spinning){currency=x.currency;units=x.units;stake=x.stake}
  const max=maxStake(),locked=spinning||!!x||!cloud||booting;
  if(!spinning&&!x)stake=max===0?0:clamp(Math.round(stake)||1,1,max);
  drawToolBalances(u('balances'),currency,locked,false);
  if(u('stakeIcon').dataset.currencyId!==String(currency)){
   u('stakeIcon').dataset.currencyId=currency;
   u('stakeIcon').innerHTML=jewel(currency);
   u('rewardIcon').innerHTML=jewel(currency);
   u('currencyName').textContent=rewards[currency-1][0];
  }
  u('stakeAmount').textContent=fmt(stake);u('rewardAmount').textContent=fmt(payout());u('stakeRange').min=max?1:0;u('stakeRange').max=max;u('stakeRange').value=stake;
  u('stakeField').min=max?1:0;u('stakeField').max=max;if(!background||document.activeElement!==u('stakeField'))u('stakeField').value=stake;u('maxStake').textContent='Макс. '+fmt(max);
  if(!preserve)u('chanceRange').value=toPos(units);u('chanceRange').setAttribute('aria-valuetext',chanceText(units)+'%');
  if(!background||document.activeElement!==u('chanceField'))u('chanceField').value=chanceText(units);u('wheelChance').textContent=chanceText(units)+'%';
  u('multiplier').textContent=Number((100000/units).toFixed(3)).toLocaleString('uk-UA')+'x';zone();paint(u('stakeRange'));paint(u('chanceRange'));
  root.querySelectorAll('[data-units]').forEach(b=>{b.classList.toggle('active',Number(b.dataset.units)===units);b.disabled=locked});
  for(const id of ['chanceRange','chanceField','stakeRange','stakeField'])u(id).disabled=locked||((id.startsWith('stake'))&&!max);
  u('reset').disabled=spinning||booting;u('login').hidden=!!cloud||booting;
  u('play').disabled=spinning||booting||!cloud||(!x&&!max);
  u('play').textContent=spinning?'ОБЕРТАННЯ…':!cloud?'УВІЙДИ В АКАУНТ':x?'ПЕРЕВІРИТИ РЕЗУЛЬТАТ':max?'UPGRADE':'НЕДОСТАТНЬО БАЛІВ';
 }
 const editable=()=>!spinning&&!pending()&&!!cloud&&!booting;
 function setUnits(v,preserve=false){if(editable()){units=clamp(v,1,75000);draw(preserve)}}
 u('chanceRange').oninput=e=>setUnits(fromPos(Number(e.target.value)),true);
 u('chanceRange').onkeydown=e=>{let next=units;if(e.key==='Home')next=1;else if(e.key==='End')next=75000;else if(e.key==='ArrowRight'||e.key==='ArrowUp')next=units+(units<1000?1:1000);else if(e.key==='ArrowLeft'||e.key==='ArrowDown')next=units-(units<=1000?1:1000);else return;e.preventDefault();setUnits(next)};
 function commitChance(){let raw=u('chanceField').value.trim().replace(',','.');let v=Number(raw);if(raw&&Number.isFinite(v))setUnits(v<1?Math.round(v*1000):Math.round(v)*1000);else draw()}
 u('chanceField').onchange=commitChance;u('chanceField').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commitChance();e.target.blur()}};
 u('stakeRange').oninput=e=>{if(editable()){stake=Number(e.target.value);draw()}};
 u('stakeField').onchange=e=>{if(editable()){stake=Number(e.target.value);draw()}};
 root.addEventListener('click',e=>{const c=e.target.closest('[data-currency]'),p=e.target.closest('[data-units]');if(c&&editable()){currency=Number(c.dataset.currency);draw()}if(p)setUnits(Number(p.dataset.units))});
 u('login').onclick=()=>account.click();
 async function fresh(){for(let i=0;i<30&&busy;i++)await new Promise(r=>setTimeout(r,100));return !busy&&await syncNow()}
 u('reset').onclick=async()=>{if(!cloud){account.click();return}status('Оновлюю баланс…');if(await fresh())status('Баланс синхронізовано','#92efc1');else status('Не вдалося оновити баланс.','#ff8298');draw()};
 u('play').onclick=async()=>{
  if(spinning||!cloud||booting||!client)return;
  const owner=userId;let bet=pending();if(!bet&&!maxStake())return;
  if(!bet){bet={owner,request:crypto.randomUUID(),currency,stake,units};keep(bet)}
  spinning=true;draw();status('Перевіряю баланс…');
  try{
   if(!await fresh())throw Error('offline');
   if(owner!==userId)throw Error('account');
   const {data,error}=await client.rpc('lm_upgrade',{p_currency:bet.currency,p_stake:bet.stake,p_units:bet.units,p_request:bet.request});
   if(error){if(['P0001','22023','28000'].includes(error.code)){keep(null);status(error.code==='P0001'?'Недостатньо балів або збереження ще не готове.':'Не вдалося виконати апгрейд.','#ff8298');await fresh();return}throw error}
   if(!data||typeof data.win!=='boolean'||!Number.isFinite(data.angle)||(data.win&&!Number.isSafeInteger(data.payout))||!validLedger(data.upg))throw Error('invalid response');
   if(owner!==userId)throw Error('account');
   cloud=mergeSave(cloud,{upg:data.upg});saveLocal();keep(null);
   status('Обертання…');const arrow=u('arrow');arrow.style.transition='none';arrow.style.transform='rotate(0deg)';arrow.getBoundingClientRect();
   const ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:3000;arrow.style.transition='transform '+ms+'ms cubic-bezier(.12,.66,.09,1)';arrow.style.transform='rotate('+(1800+data.angle)+'deg)';
   await new Promise(r=>setTimeout(r,ms));
   if(owner!==userId)throw Error('account');

   status(data.win?'Виграш · +'+fmt(data.payout):'Не вдалося · −'+fmt(bet.stake),data.win?'#92efc1':'#ff8298');
   await fresh();await new Promise(r=>setTimeout(r,750));arrow.style.transition='none';arrow.style.transform='rotate(0deg)';
  }catch(e){status('З’єднання втрачено. Натисни «Перевірити результат», щоб не списати бали повторно.','#ffda4a')}
  finally{spinning=false;draw();dashboard()}
 };
 return {draw,refresh:async()=>{if(!cloud||spinning)return;await fresh();draw(false,true)}};
})();
// Roulette shares the server-authoritative wallet with Upgrader and the shop.
const rouletteUI=(()=>{
 const root=$('roulette'),u=id=>root.querySelector('#rl-'+id);
 const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
 const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]), col=n=>n===0?'green':red.has(n)?'red':'black';
 const labels={red:'Червоне',black:'Чорне',green:'Зелене'},fmt=n=>n.toLocaleString('uk-UA');
 const tau=Math.PI*2,step=tau/37, ctx=u('wheel').getContext('2d');
 let currency=1,stake=10,choice='red',spinning=false,angle=0,ball=null,stats={won:[0,0,0],lost:[0,0,0]},ownerSeen='',loadingStats=false;
 const pendingMemory=new Map(),key=o=>'lm.roulette.pending.'+o;
 function pending(){if(!userId)return null;try{const x=JSON.parse(localStorage.getItem(key(userId))||'null');if(x?.owner===userId&&x.request&&[1,2,3].includes(x.currency)&&Number.isSafeInteger(x.stake)&&labels[x.choice])return x}catch{}return pendingMemory.get(userId)||null}
 function keep(owner,x){if(x)pendingMemory.set(owner,x);else pendingMemory.delete(owner);try{if(x)localStorage.setItem(key(owner),JSON.stringify(x));else localStorage.removeItem(key(owner))}catch{}}
 function status(t,c=''){u('status').textContent=t;u('status').style.color=c}
 function ring(r,fill){ctx.beginPath();ctx.arc(360,360,r,0,tau);ctx.fillStyle=fill;ctx.fill()}
 function radial(r,stops){const g=ctx.createRadialGradient(360,360,0,360,360,r);for(const [p,c] of stops)g.addColorStop(p,c);return g}
 function wheel(){
  ctx.clearRect(0,0,720,720);
  ring(351,radial(351,[[0,'#402313'],[.85,'#402313'],[.89,'#a27143'],[.94,'#75452a'],[.98,'#b88c55'],[1,'#302016']]));
  for(let i=0;i<28;i++){ctx.beginPath();ctx.arc(360,360,314+i*1.18,0,tau);ctx.strokeStyle=i%3===0?'#f3c78a25':'#1e100c35';ctx.lineWidth=.9;ctx.stroke()}
  ring(313,radial(313,[[0,'#181719'],[.91,'#181719'],[.94,'#aa8243'],[.97,'#f0d59b'],[1,'#6e4b24']]));ring(298,'#141416');
  ctx.save();ctx.translate(360,360);ctx.rotate(angle);
  for(let i=0;i<37;i++){
   const n=order[i],a=-Math.PI/2+i*step,b=a-step/2,e=a+step/2,c=col(n);
   ctx.beginPath();ctx.arc(0,0,284,b,e);ctx.arc(0,0,204,e,b,true);ctx.closePath();
   const g=ctx.createRadialGradient(0,0,204,0,0,284);g.addColorStop(0,c==='red'?'#7c1420':c==='green'?'#075e39':'#09090b');g.addColorStop(1,c==='red'?'#d13540':c==='green'?'#269b61':'#35363a');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#d2b77b';ctx.lineWidth=1.6;ctx.stroke();
   ctx.save();ctx.rotate(a+Math.PI/2);ctx.fillStyle='#fff9e9';ctx.font='bold 23px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(n,0,-252);ctx.restore();
   ctx.beginPath();ctx.arc(0,0,203,b,e);ctx.arc(0,0,179,e,b,true);ctx.closePath();ctx.fillStyle=c==='red'?'#65131b':c==='green'?'#0c5030':'#1b1b1e';ctx.fill();ctx.strokeStyle='#aa8950';ctx.stroke();
  }
  ctx.restore();
  ring(178,radial(178,[[0,'#30231a'],[.7,'#62422a'],[.91,'#9d744a'],[.97,'#3a2418'],[1,'#d2ae71']]));ring(165,radial(165,[[0,'#c99a5b'],[.35,'#8c6035'],[.78,'#493022'],[1,'#241b16']]));
  for(let i=0;i<18;i++){ctx.beginPath();ctx.arc(360,360,76+i*4.8,0,tau);ctx.strokeStyle='#e4b16e12';ctx.stroke()}
  ctx.save();ctx.translate(360,360);ctx.rotate(angle);
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);const g=ctx.createLinearGradient(-9,0,9,0);g.addColorStop(0,'#725024');g.addColorStop(.4,'#f6db9e');g.addColorStop(1,'#a47735');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-7,-108);ctx.quadraticCurveTo(0,-125,7,-108);ctx.lineTo(12,0);ctx.closePath();ctx.fill()}ctx.restore();
  ring(53,radial(53,[[0,'#fff0bc'],[.35,'#d7b26c'],[.75,'#98703b'],[.9,'#f1d497'],[1,'#60431f']]));ring(30,radial(30,[[0,'#fff2ce'],[.5,'#e2bd78'],[1,'#94703d']]));
  ctx.beginPath();ctx.moveTo(346,13);ctx.lineTo(374,13);ctx.lineTo(360,42);ctx.closePath();ctx.fillStyle='#f5d59a';ctx.fill();ctx.strokeStyle='#65491f';ctx.lineWidth=2;ctx.stroke();
  if(ball){const bx=360+Math.cos(ball.a)*ball.r,by=360+Math.sin(ball.a)*ball.r;ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=7;ctx.beginPath();ctx.arc(bx,by,9,0,tau);const g=ctx.createRadialGradient(bx-3,by-4,1,bx,by,10);g.addColorStop(0,'#ffffff');g.addColorStop(.5,'#f1eee3');g.addColorStop(1,'#8e8a80');ctx.fillStyle=g;ctx.fill();ctx.restore()}
 }
 const maxStake=()=>cloud?Math.min(balance(currency),Math.floor(1000000000/(choice==='green'?36:2))):0;
 function draw(background=false){
  if(ownerSeen!==userId||!root.dataset.drawn){root.dataset.drawn='1';ownerSeen=userId;stats={won:[0,0,0],lost:[0,0,0]};if(!spinning){ball=null;angle=0;wheel();status('Обери валюту, ставку та колір')}if(cloud&&!root.hidden)setTimeout(loadStats,0)}
  const bet=pending();if(bet&&!spinning){currency=bet.currency;choice=bet.choice;stake=bet.stake}
  const max=maxStake(),locked=spinning||!!bet||!cloud||booting;
  if(!spinning&&!bet)stake=max?Math.max(1,Math.min(max,Math.round(stake)||10)):0;
  drawToolBalances(u('wallet'),currency,locked,true);
  for(const id of ['stake','amount']){u(id).min=max?1:0;u(id).max=max;if(!background||document.activeElement!==u(id))u(id).value=stake;u(id).disabled=locked||!max}
  u('max').textContent=fmt(max);u('half').disabled=u('all').disabled=locked||!max;
  root.querySelectorAll('[data-rl-color]').forEach(b=>{b.classList.toggle('active',b.dataset.rlColor===choice);b.disabled=locked});
  u('won').textContent=fmt(stats.won[currency-1]);u('lost').textContent=fmt(stats.lost[currency-1]);
  u('login').hidden=!!cloud||booting;u('refresh').disabled=spinning||booting;
  u('play').disabled=spinning||booting||!cloud||(!bet&&!max);
  u('play').textContent=spinning?'ОБЕРТАННЯ…':!cloud?'УВІЙДИ В АКАУНТ':bet?'ПЕРЕВІРИТИ РЕЗУЛЬТАТ':max?'КРУТИТИ':'НЕДОСТАТНЬО БАЛІВ';
 }
 const editable=()=>!spinning&&!pending()&&!!cloud&&!booting;
 root.addEventListener('click',e=>{if(!editable())return;const c=e.target.closest('[data-rl-currency]'),p=e.target.closest('[data-rl-color]');if(c){currency=Number(c.dataset.rlCurrency);draw()}if(p){choice=p.dataset.rlColor;draw()}});
 u('amount').onchange=e=>{if(editable()){stake=Number(e.target.value);draw()}};
 u('stake').oninput=e=>{if(editable()){stake=Number(e.target.value);draw()}};
 u('half').onclick=()=>{if(editable()){stake=Math.max(1,Math.floor(maxStake()/2));draw()}};
 u('all').onclick=()=>{if(editable()){stake=maxStake();draw()}};
 u('login').onclick=()=>account.click();
 async function fresh(){for(let i=0;i<30&&busy;i++)await new Promise(r=>setTimeout(r,100));return !busy&&await syncNow()}
 async function loadStats(){if(!cloud||!client||loadingStats)return;const owner=userId;loadingStats=true;try{const {data,error}=await client.rpc('lm_roulette_stats');if(!error&&owner===userId&&data&&['won','lost'].every(k=>Array.isArray(data[k])&&data[k].length===3&&data[k].every(v=>Number.isSafeInteger(v)&&v>=0)))stats=data}catch{}finally{loadingStats=false;draw()}}
 async function refresh(){if(!cloud||spinning)return false;const ok=await fresh();await loadStats();draw(true);return ok}
 u('refresh').onclick=async()=>{if(!cloud){account.click();return}status('Оновлюю баланс…');status(await refresh()?'Баланс оновлено':'Не вдалося синхронізувати баланс')};
 function animate(n){
  const i=order.indexOf(n);const start=angle, target=start+tau*5+(((-i*step-start)%tau+tau)%tau);
  const dur=matchMedia('(prefers-reduced-motion: reduce)').matches?0:3600;
  if(!dur){angle=target%tau;ball={a:-Math.PI/2,r:191};wheel();return Promise.resolve()}
  return new Promise(resolve=>{const t0=performance.now();function tick(t){const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,4);angle=start+(target-start)*e;ball={a:-Math.PI/2-tau*3*(1-e),r:191+96*(1-e)};wheel();if(p<1)requestAnimationFrame(tick);else{angle=target%tau;wheel();resolve()}}requestAnimationFrame(tick)})
 }
 u('play').onclick=async()=>{
  if(spinning||!cloud||booting||!client)return;const owner=userId;
  let bet=pending();if(!bet&&!maxStake())return;
  if(!bet){bet={owner,request:crypto.randomUUID(),currency,stake,choice};keep(owner,bet)}
  spinning=true;draw();status('Перевіряю баланс…');
  try{
   if(!await fresh()||owner!==userId)throw Error('offline or account');
   const {data,error}=await client.rpc('lm_roulette',{p_currency:bet.currency,p_stake:bet.stake,p_choice:bet.choice,p_request:bet.request});
   if(error){if(['22023','28000','P0001'].includes(error.code)){keep(owner,null);status(error.code==='P0001'?'Недостатньо балів або збереження ще не готове.':'Не вдалося виконати обертання.','#ff8298');await fresh();return}throw error}
   if(!data||!order.includes(data.number)||data.color!==col(data.number)||typeof data.win!=='boolean'||!Number.isSafeInteger(data.payout)||!validLedger(data.upg)||data.win!==(data.color===bet.choice))throw Error('invalid response');
   if(owner!==userId)throw Error('account');
   // Wallet already settled by server; persist locally immediately, animation only displays outcome.
   cloud=mergeSave(cloud,{upg:data.upg});saveLocal();keep(owner,null);status('Обертання…');await animate(data.number);
   if(owner!==userId)return;
   status(labels[data.color]+' '+data.number+' · '+(data.win?'Виграно +'+fmt(data.payout-bet.stake):'Програно −'+fmt(bet.stake)),data.win?'#92efc1':'#ff8298');
   await fresh();await loadStats();
  } catch(e){if(owner===userId)status('З’єднання втрачено. Перевір результат, щоб не списати бали повторно.','#ffda4a')}
  finally{spinning=false;draw();dashboard();upgradeUI.draw()}
 };
 return {draw,refresh};
})();

let activeTool='upgrade';
function selectTool(name){
 activeTool=name;
 $('upgrader').hidden=name!=='upgrade';$('roulette').hidden=name!=='roulette';
 $('openUpgrade').classList.toggle('active',name==='upgrade');$('openRoulette').classList.toggle('active',name==='roulette');
 $('openUpgrade').setAttribute('aria-pressed',String(name==='upgrade'));$('openRoulette').setAttribute('aria-pressed',String(name==='roulette'));
 if(name==='upgrade'){upgradeUI.draw();upgradeUI.refresh()}else{rouletteUI.draw();rouletteUI.refresh()}
}
function showTools(){
 $('collectionPage').hidden=true;$('toolsPage').hidden=false;$('toolsNav').classList.add('active');
 for(const id of ['all','fav'])$(id).setAttribute('aria-pressed','false');
 $('all').classList.remove('active');$('fav').classList.remove('active');$('toolsNav').setAttribute('aria-pressed','true');
 try{history.replaceState(null,'','#tools')}catch{}
 selectTool(activeTool);window.scrollTo(0,0)
}
$('toolsNav').onclick=showTools;$('openUpgrade').onclick=()=>selectTool('upgrade');$('openRoulette').onclick=()=>selectTool('roulette');
