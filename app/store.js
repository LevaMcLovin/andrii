"use strict";

const rewards=[
 ['Батончик «Джек»',['............','............','111111111111','123333333321','124444454421','124444454421','124454454421','124455554421','126666666621','111111111111','............','............'],['','#401736','#ffae29','#ff9364','#e6243b','#fffaab','#a71533']],
 ['Золота монета',['....1111....','..11222211..','.1223333221.','.1234444321.','123445544321','123435543321','123445544321','123445544321','.1234444321.','.1123333221.','..11222211..','....1111....'],['','#733609','#ffdc42','#bc620e','#ffac18','#fff9ab']],
 ['Блакитний діамант',['............','..11111111..','.1255223321.','123552233421','155555332221','.123322341..','..1232341...','...12241....','....121.....','.....1......','............','............'],['','#103568','#66edff','#0fbaff','#3766eb','#eeffff']]
];
const jewelCache=[];
const jewel=n=>{
 if(jewelCache[n])return jewelCache[n];
 const [name,map,pal]=rewards[n-1];
 return jewelCache[n]='<svg viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges">'+map.map((line,y)=>[...line].map((k,x)=>pal[k]?'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+pal[k]+'"/>':'').join('')).join('')+'</svg>'
};
const balance=n=>{let v=+get('dnipro.wallet.'+n,0);return Number.isSafeInteger(v)&&v>0?v:0};
const wallet=n=>{
 const b=$('wallet'),v=balance(n);
  const stamp=n+'/'+v;if(b.dataset.stamp===stamp)return;b.dataset.stamp=stamp;
 b.innerHTML=jewel(n)+'<strong>'+compactBalance(v)+'</strong>'+bag;
 b.title='Магазин скінів · '+rewards[n-1][0]+' × '+v;
 b.setAttribute('aria-label',b.title);
};
const bag='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h16l1 13H3zM8 11V7a4 4 0 0 1 8 0v4"/></svg>';
$('shop').innerHTML=bag+'<span>Магазин</span>';
const targets={lead:'Зеленський',civil:'Цивільні NPC',soldier:'NPC у формі'};
const skinAssets={
 "standard": "assets/skins/standard.png",
 "team": "assets/skins/team.png",
 "sport": "assets/skins/sport.png",
 "orange": "assets/skins/orange.png",
 "bee": "assets/skins/bee.png",
 "pink": "assets/skins/pink.png"
};
const catalog=[
 {target:'lead',id:'standard',title:'Класичний',free:true},
 {target:'lead',id:'team',title:'Потужний',currency:2,cost:100},
 {target:'lead',id:'sport',title:'Вася',currency:2,cost:50},
 {target:'lead',id:'orange',title:'Зек',currency:1,cost:50},
 {target:'lead',id:'bee',title:'Natus Vincere',currency:3,cost:25},
 {target:'lead',id:'pink',title:'Маша',achievement:'full-1'}
];
const skinKey=item=>'dnipro.skin.'+item.target+'.'+item.id;
const equippedKey=target=>'dnipro.equipped.'+target;
const hasSkin=item=>!!item&&(item.free||get(skinKey(item))==='1'||(item.achievement&&get('dnipro.win.'+item.achievement)==='1'));
function equipped(target){
 const selection=get(equippedKey(target),'standard');
 return catalog.find(item=>item.target===target&&item.id===selection&&hasSkin(item))||
  catalog.find(item=>item.target===target&&item.free)
}
const artCache={};
function skinArt(target){
 if(target!=='lead'&&!catalog.some(item=>item.target===target))return null;
 const item=equipped(target);
 if(target==='lead'||!item||!skinAssets[item.id]||item.id==='standard')return null;
 if(!artCache[item.id]){
  const img=document.createElement('img');artCache[item.id]=img;img.src=skinAssets[item.id]
 }
 return artCache[item.id]
}
function wear(item){
 if(!item||!catalog.includes(item))return false;
 if(!hasSkin(item)){
  if(!item.cost||!item.currency||balance(item.currency)<item.cost)return false;
  put('dnipro.wallet.'+item.currency,balance(item.currency)-item.cost);
  put(skinKey(item),1)
 }
 put(equippedKey(item.target),item.id);skinArt(item.target);frame?.refreshWallet();return true
}
function showcase(){
 let html='<div class="funds">'+rewards.map(([label],i)=>'<div title="'+label+'" aria-label="'+label+' '+balance(i+1)+'">'+jewel(i+1)+balance(i+1)+'</div>').join('')+'</div>';
 for(const [target,title] of Object.entries(targets)){
  const items=catalog.filter(s=>s.target===target);
  if(!items.length)continue;
  html+='<h4 class="roleTitle">'+title+'</h4><div class="wardrobe">';
  for(const item of items){
   const selected=equipped(target)===item,owned=hasSkin(item),locked=!owned&&item.achievement,poor=!owned&&!locked&&balance(item.currency)<item.cost;
   const price=item.cost?jewel(item.currency)+' '+item.cost:'';
   const label=selected?'✓ Обрано':owned?'Одягнути':locked?'Заповни поле · рів. 1':poor?'Бракує '+jewel(item.currency)+' '+(item.cost-balance(item.currency)):'Купити';
   const info=owned?(item.free?'Безкоштовно':'Відкрито'):locked?'За перемогу':price;
   html+='<div class="outfit '+(selected?'chosen':'')+'"><div class="look '+(item.free?'basic':'')+'"><img alt="" src="'+skinAssets[item.id]+'"></div><b>'+item.title+'</b><div class="price">'+info+'</div><button data-wear="'+catalog.indexOf(item)+'" '+(selected||poor||locked?'disabled':'')+' aria-label="'+item.title+' · '+(poor||(!owned&&item.cost)?item.cost+' · '+rewards[item.currency-1][0]:label)+'">'+label+'</button></div>'
  }
  html+='</div>'
 }
 return html+'<div class="shopHint">Скін «Маша» відкриється, коли заповниш усе поле на рівні 1. Після купівлі скін одразу одягається.</div>'
}
let loud=Math.min(100,Math.max(1,Number(get('gameon.volume',70))||70));
const slider=$('loud');
function showVolume(){
 slider.value=muted?0:loud;
 $('percent').textContent=slider.value+'%';
 $('volIcon').innerHTML=ico(muted?'off':'on')
}
showVolume();

const dailyZone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'});
const dayKey=()=>dailyZone.format(new Date()).replace(/-/g,'');
function dayProgress(){
 const key=dayKey();
 if(cloud)return cloud.daily?.key===key?cloud.daily.scores.slice():[0,0];
 return [0,1].map(i=>numberOf(+get('lm.day.'+key+'.'+i,0)))
}
function dailyScore(i,score){
 const key=dayKey(),scores=dayProgress();
 if(scores[i]>=score)return false;
 const unlock=scores[i]<5&&score>=5;
 scores[i]=score;
 if(cloud){
  cloud.daily={key,scores};
  // A stable per-day reward entry deduplicates the same achievement on two devices.
  if(unlock)cloud.devices['00000000-0000-4000-800'+i+'-0000'+key]=[0,5,0];
  saveLocal();queued=true;clearTimeout(timer);timer=setTimeout(syncNow,800)
 }else{
  put('lm.day.'+key+'.'+i,score);
  if(unlock)put('dnipro.wallet.2',balance(2)+5)
 }
 if(unlock&&i===0){
  const toast=$('dayToast');toast.hidden=false;toast.textContent='Завдання дня · +5 монет';
  clearTimeout(toast._timer);toast._timer=setTimeout(()=>toast.hidden=true,2400)
 }
 return unlock
}
function trophies(){
 const [a,b,c]=[1,2,3].map(n=>points(games[0],n)),flight=points(games[1],2);
 return [
  ['Перший крок','Набери перше очко в будь-якій аркаді',Math.max(a,b,c,flight),1],
  ['На всіх швидкостях','Набери 10 очок на рівні 2 у «Потужній мобілізіції»',b,10],
  ['Наздоганяй!','Набери 15 очок на рівні 3 у «Потужній мобілізіції»',c,15],
  ['Повний склад','Заповни поле на першому рівні',get('dnipro.win.full-1')==='1'?1:0,1],
  ['Перші знижки','Знищ 5 веж WB за один політ',flight,5],
  ['М’ятне небо','Знищ 10 веж WB і відкрий колір «М’ята»',flight,10],
  ['Вищий пілотаж','Знищ 25 веж WB і відкрий колір «Малина»',flight,25],
  ['Колекціонер','Відкрий усі додаткові скіни героя',catalog.filter(i=>!i.free&&hasSkin(i)).length,catalog.length-1]
 ]
}
function goalRow(name,desc,n,max,icon){
 const ok=n>=max;
 return '<div class="goalRow '+(ok?'got':'')+'"><div class="medal">'+ico(icon)+'</div><div><b>'+name+'</b><small>'+desc+'</small><progress value="'+Math.min(max,n)+'" max="'+max+'" aria-label="'+name+'"></progress></div><em>'+(ok?'✓':n+'/'+max)+'</em></div>'
}
function dashboard(){
 const scores=dayProgress(),awards=trophies();
 $('todayCount').textContent=scores.filter(x=>x>=5).length+' / 2';
 $('badgeCount').textContent=awards.filter(x=>x[2]>=x[3]).length+' / '+awards.length;
 const pocket=$('pocket'),funds=[1,2,3].map(balance),stamp=funds.join('/');
 if(pocket.dataset.stamp!==stamp){
  pocket.dataset.stamp=stamp;
  pocket.innerHTML=funds.map((amount,i)=>
   '<span title="'+rewards[i][0]+' × '+amount+'">'+jewel(i+1)+compactBalance(amount)+'</span>').join('');
  pocket.setAttribute('aria-label','Відкрити магазин. Батончики '+funds[0]+', монети '+funds[1]+', діаманти '+funds[2]);
 }
 if(pop.open&&$('goalList')){
  const next=goalList(pop.dataset.section);
  if($('goalList').dataset.snapshot!==next){
   const index=document.activeElement?.dataset.start;
   $('goalList').innerHTML=next;$('goalList').dataset.snapshot=next;
   if(index!==undefined)$('goalList').querySelector('[data-start="'+index+'"]')?.focus({preventScroll:true})
  }
 }
}
function goalList(section){
 if(section==='badges')return trophies().map(row=>goalRow(...row,'cup')).join('');
 return dayProgress().map((score,i)=>goalRow(games[i].title,i?'Знищ 5 веж WB за один політ.':'Набери 5 очок за раунд на будь-якому рівні.',score,5,'goal')+
  '<div class="dayAction"><span>'+jewel(2)+(score>=5?'5 монет зараховано':'+5 монет')+'</span><button data-start="'+i+'">Грати '+ico('play')+'</button></div>').join('')
}
function showGoals(section){
 const badges=section==='badges';pop.dataset.section=section;
 show(badges?'Досягнення':'Завдання дня','<p class="goalDesc">'+(badges?'Особисті відзнаки за рекорди й відкриті скіни.':'Це завдання двох аркад. Нагороди зараховуються автоматично. Завдання оновлюються опівночі за київським часом.')+'</p><div id="goalList">'+goalList(section)+'</div>');
 pop.scrollTop=0
}
$('daily').onclick=()=>showGoals('daily');$('achieve').onclick=()=>showGoals('badges');
$('pocket').onclick=()=>$('shop').click();
$('details').addEventListener('click',e=>{
 let btn=e.target.closest?.('[data-start]');if(!btn||!pop.open)return;
 const game=games[Number(btn.dataset.start)];pop.close();launch(game,$('daily'))
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!frame)dashboard()});
