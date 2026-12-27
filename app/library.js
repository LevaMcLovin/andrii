"use strict";

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// The compact wallet never rounds a balance up. Its label and the shop show exact amounts.
function compactBalance(n){
  if(n<10000)return String(n);
  const group=Math.min(5,Math.floor(Math.log10(n)/3));
  const amount=n/1000**group;
  return (amount<10?Math.floor(amount*10)/10:Math.floor(amount))+['','K','M','B','T','Q'][group];
}
const cards=new Map();

function instructions(game){
  return '<p>'+game.rules+'</p><div class="keyGuide">'+game.keys.map(([action,keys])=>
    '<div class="entry"><span>'+action+'</span><span class="keyGroup">'+keys.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+
    (action==='Рух'?' або стрілки':'')+'</span></div>').join('')+'</div><p>'+game.touch+'</p>';
}

function how(game,play){
  show('Як грати',instructions(game)+'<button class="play" id="helpPlay">'+ico('play')+'Грати</button>');
  $('helpPlay').onclick=()=>{pop.close();launch(game,play)};
}

function updateLike(button,game){
  const liked=prefs.has(game.id);
  button.title=liked?'Вилучити з обраного':'Додати в обране';
  button.setAttribute('aria-label',button.title+' — '+game.title);
  button.setAttribute('aria-pressed',String(liked));
}

function pixelLogo(){
  const chars=[
    [99,119,127,107,107,99,99,99,99],
    [28,62,119,99,127,127,99,99,99],
    [63,127,99,99,127,63,27,51,99],
    [99,103,110,124,120,124,110,103,99],
    [99,99,103,111,123,115,99,99,99]
  ];
  const canvas=document.createElement('canvas');
  canvas.width=40;canvas.height=11;
  const c=canvas.getContext('2d');
  for(let z=2;z>=0;z--)chars.forEach((glyph,i)=>glyph.forEach((row,y)=>{
    c.fillStyle=z===2?'#622854':z===1?'#d86d40':[
      '#fffdf2','#fffbe1','#fff6d0','#fff1bc','#ffec97','#ffdf67','#ffd850','#ffcb4c','#ffb543'
    ][y];
    for(let x=0;x<7;x++)if(row&(64>>x))c.fillRect(8*i+x,y+z,1,1);
  }));
  canvas.setAttribute('aria-hidden','true');
  canvas.className='pixelLogo';
  return canvas;
}

function cardFor(game){
  if(cards.has(game.id))return cards.get(game.id);
  const feature=game.id==='beacons';
  const article=document.createElement('article');
  article.dataset.game=game.id;
  article.className='card '+(feature?'featured':'arcade');
  const tag=feature?'<span class="tag">'+ico('spark')+'Новинка</span><span class="kind">'+game.kind+'</span>':
    '<span class="tag">'+ico('alien')+game.kind+'</span>';
  article.innerHTML='<div class="scene" aria-hidden="true"></div>'+
    '<div class="meta">'+tag+'</div><button class="like">'+ico('heart')+'</button>'+
    '<div class="copy"><div class="cardHeading"><h2>'+game.title+'</h2>'+
    (feature?'':'<span class="record" title="Мій рекорд">'+ico('cup')+'<b></b></span>')+
    '</div><p>'+game.desc+'</p><div class="actions">'+
    '<button class="play">'+ico('play')+'<span>Грати</span></button>'+
    '<button class="how" aria-label="Як грати — '+game.title+'">'+ico('info')+'Як грати</button>'+
    '</div></div>'+(feature?'<div class="featureStatus">'+ico('calendar')+'<span></span></div>':'');
  if(feature){
    const h2=article.querySelector('h2');
    h2.innerHTML='<span class="sr">'+game.title+'</span>';
    h2.append(pixelLogo());
  }
  const cover=feature?harbor():game.id==='airmail'?flightCover():'assets/dnipro.png';
  article.querySelector('.scene').style.backgroundImage='url('+cover+')';
  const like=article.querySelector('.like'),play=article.querySelector('.play');
  like.onclick=()=>{
    prefs.has(game.id)?prefs.delete(game.id):prefs.add(game.id);
    put('gameon.likes',JSON.stringify([...prefs]));
    updateLike(like,game);
    if(tab==='fav'){
      const other=article.nextElementSibling||article.previousElementSibling;
      render();
      (other?.querySelector('.like')||$('list').querySelector('.empty button'))?.focus();
    }
  };
  play.onclick=()=>launch(game,play);
  article.querySelector('.how').onclick=()=>how(game,play);
  cards.set(game.id,article);
  return article;
}

function refreshCollection(){
  dashboard();
  for(const game of games){
    const card=cards.get(game.id);
    if(!card)continue;
    updateLike(card.querySelector('.like'),game);
    const play=card.querySelector('.play');
    let action='Грати';
    if(game.id==='beacons'){
      const summary=Lights.summary();
      action=summary.action;
      card.querySelector('.featureStatus span').textContent=summary.note;
    }else{
      const record=score(game),holder=card.querySelector('.record');
      holder.querySelector('b').textContent=record;
      holder.setAttribute('aria-label','Мій рекорд — '+record);
      holder.setAttribute('role','img');
    }
    play.querySelector('span').textContent=action;
    play.setAttribute('aria-label',action+' — '+game.title);
  }
}

function terms(s){
  return s.normalize('NFC').toLocaleLowerCase('uk').replace(/['’ʼ]/g,'').trim();
}
function render(){
  const input=$('query'),q=terms(input.value),list=$('list');
  $('clear').hidden=!input.value;
  $('shortcut').hidden=!!input.value;
  for(const k of ['all','fav']){
    const selected=k===tab&&$('toolsPage').hidden;
    $(k).classList.toggle('active',selected);
    $(k).setAttribute('aria-pressed',String(selected));
  }
  $('heading').textContent=tab==='all'?'Моя колекція':'Обране';
  const shown=[games[2],games[0],games[1]].filter(game=>{
    if(tab==='fav'&&!prefs.has(game.id))return false;
    const text=terms([game.title,game.kind,game.tags].join(' '));
    return q.split(/\s+/u).every(t=>text.includes(t));
  });
  list.classList.toggle('single',shown.length===1);
  $('results').textContent=q?'Знайдено ігор — '+shown.length:'';
  if(!shown.length){
    list.innerHTML='<div class="empty">'+ico(q?'search':'heart')+'<h2>'+(q?'Нічого не знайдено':'Тут поки порожньо')+
      '</h2><p>'+(q?'Спробуй іншу назву або жанр.':'Натисни на серце біля гри, щоб зберегти її тут.')+
      '</p><button>'+(q?'Очистити пошук':'Переглянути всі ігри')+ico('arrow')+'</button></div>';
    list.querySelector('button').onclick=()=>{if(q)clearSearch();else select('all')};
  }else list.replaceChildren(...shown.map(cardFor));
  refreshCollection();
}
function select(k){
  $('collectionPage').hidden=false;$('toolsPage').hidden=true;
  $('toolsNav').classList.remove('active');$('toolsNav').setAttribute('aria-pressed','false');
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  tab=k;
  closeSearch(false);
  render();
  window.scrollTo(0,0);
}
function openSearch(){
  $('finder').classList.add('open');
  $('toggleSearch').setAttribute('aria-expanded','true');
  $('toggleSearch').innerHTML=ico('close');
  $('toggleSearch').setAttribute('aria-label','Закрити пошук');
  $('query').focus();
}
function closeSearch(redraw=true){
  const wasOpen=$('finder').classList.contains('open');
  $('finder').classList.remove('open');
  $('toggleSearch').setAttribute('aria-expanded','false');
  $('toggleSearch').innerHTML=ico('search');
  $('toggleSearch').setAttribute('aria-label','Пошук ігор');
  $('query').value='';
  if(redraw){
    render();
    if(wasOpen&&$('toggleSearch').offsetWidth)$('toggleSearch').focus();
    else $('query').blur();
  }
}
function clearSearch(){$('query').value='';render();$('query').focus()}
$('all').onclick=()=>select('all');
$('fav').onclick=()=>select('fav');
document.querySelector('.brand').onclick=e=>{e.preventDefault();select('all')};
$('query').oninput=render;
$('clear').onclick=clearSearch;
$('toggleSearch').onclick=()=>$('finder').classList.contains('open')?closeSearch():openSearch();
$('query').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&$('list').querySelectorAll('.play').length===1){
    e.preventDefault();$('list').querySelector('.play').click();
  }
};
window.addEventListener('storage',e=>{
  if(e.key===Lights.key()&&!frame)refreshCollection();
  if(e.key&&(!cloud&&(syncedKey(e.key)||e.key.startsWith('lm.day.'))||e.key===(cloud?userId+'.':'')+equippedKey('lead'))){
    delete memory[e.key];
    reflect();
  }
  if(e.key==='gameon.likes'){
    try{
      const set=JSON.parse(e.newValue||'[]');
      if(!Array.isArray(set))return;
      prefs=new Set(set);
      if(!frame)render();
    }catch{}
  }
});

$('records').onclick=()=>{
  const s=Lights.summary();
  const entry=(name,value)=>'<div class="entry">'+ico('cup')+'<span>'+name+'</span><b class="points">'+value+'</b></div>';
  const progress=(s.day?.moves||0)+' ходів';
  show('Мої рекорди','<div class="records"><h3>Маяки</h3><small>На цьому пристрої</small>'+
    entry('Сьогодні',s.done?progress:'—')+entry('Днів поспіль',s.streak)+
    entry('Найменше ходів без підказок · поле дня',s.best||'—')+
    entry('Тренувань завершено',s.games)+
    '<h3>'+games[0].title+'</h3>'+
    difficulty.map((v,i)=>entry('Рівень '+(i+1)+'<small>'+v.text+'</small>',points(games[0],i+1))).join('')+
    '<h3>'+games[1].title+'</h3>'+entry('Знижено',points(games[1],2))+'</div>');
};

// Use a second explicit step for a purchase. Re-read ownership and balance on
// confirmation because a periodic sync can complete while the dialog is open.
let storeSession=null;
function storeStamp(){
  return [userId,...[1,2,3].map(balance),...catalog.map(hasSkin),equipped('lead')?.id].join('|');
}
function drawStore(){
  if(!storeSession)return;
  const previous=storeSession;
  previous.stamp=storeStamp();previous.item=null;
  show('Магазин скінів',
    '<div id="storeInfo" role="status"></div>'+showcase());
  pop.scrollTop=previous.scroll;
  if(previous.index!==null){
    const outfit=pop.querySelector('[data-wear="'+previous.index+'"]');
    const target=outfit?.disabled?outfit.closest('.outfit'):outfit;
    if(target){
      if(target.tagName!=='BUTTON')target.tabIndex=-1;
      target.focus({preventScroll:true});
    }
  }
  $('storeInfo').textContent=previous.message;
}
function confirmSkin(item){
  const before=balance(item.currency),after=before-item.cost;
  storeSession.item=item;storeSession.stamp=storeStamp();
  show('Підтвердити покупку','<div class="buyPreview"><img alt="" src="'+skinAssets[item.id]+'">'+
    '<div><h3>'+item.title+'</h3><p>'+rewards[item.currency-1][0]+'</p></div></div>'+
    '<div class="entry">Ціна <b>'+jewel(item.currency)+item.cost+'</b></div>'+
    '<div class="entry">Залишиться <b>'+before+' → '+after+'</b></div>'+
    '<p>Скін одразу стане активним. '+(cloud?'Покупка збережеться в акаунті.':'Гостьова покупка залишиться в цьому браузері.')+'</p>'+
    '<button class="play" id="buySkin">Купити за '+item.cost+jewel(item.currency)+'</button>'+
    '<button class="menuOption" id="cancelSkin">Скасувати</button>');
  $('cancelSkin').onclick=drawStore;
  $('buySkin').onclick=()=>{
    if(!storeSession||storeSession.item!==item)return;
    if(storeSession.stamp!==storeStamp()||hasSkin(item)||balance(item.currency)<item.cost){
      storeSession.message='Баланс або набір скінів змінився. Перевір покупку ще раз.';
    }else if(wear(item)){
      storeSession.message='Скін «'+item.title+'» придбано й одягнуто.';
      dashboard();
    }else storeSession.message='Покупку не завершено. Перевір баланс.';
    drawStore();
  };
  $('cancelSkin').focus({preventScroll:true});
}
function refreshStore(){
  if(!storeSession||!pop.open||storeSession.stamp===storeStamp())return;
  if(!storeSession.item)storeSession.scroll=pop.scrollTop;
  storeSession.message=storeSession.rejected?'Сервер відхилив покупку. Баланс і скіни відновлено.':'Оновлено баланс і доступні скіни.';
  storeSession.rejected=false;
  drawStore();
}
$('shop').onclick=$('wallet').onclick=()=>{
  if(booting){
    show('Магазин скінів','<p>Перевіряємо профіль. Спробуй ще раз за мить.</p>');
    return;
  }
  frame?.shopPause();
  storeSession={game:frame,item:null,index:null,scroll:0,message:''};
  pop.classList.add('shopping');
  drawStore();
};
$('details').addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-wear]');
  if(!btn||btn.disabled||!pop.open||!storeSession||storeSession.item)return;
  const index=Number(btn.dataset.wear), item=catalog[index];
  if(!item)return;
  storeSession.index=index;storeSession.scroll=pop.scrollTop;
  storeSession.message='';
  if(hasSkin(item)){
    if(wear(item))storeSession.message='Обрано скін «'+item.title+'».';
    drawStore();
  }else if(item.cost&&balance(item.currency)>=item.cost)confirmSkin(item);
});
pop.onclose=()=>{
  if(pop.open)return;
  if($('authLM'))$('details').replaceChildren();
  if(storeSession){
    const game=storeSession.game;
    storeSession=null;pop.classList.remove('shopping');
    if(game&&frame===game)game.shopReturn();
  }
};
