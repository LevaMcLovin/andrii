"use strict";

function launch(g,from,push=true){if(booting){show("Акаунт LevaMcLovin","<p>Перевіряємо вхід. Спробуй ще раз за мить.</p>");return}
 if(frame)return;
 anchor=from;current=g;$('wallet').hidden=g.id==='beacons';const player=$('player');player.hidden=false;$('now').textContent=g.title;
 document.body.classList.add('playing');document.documentElement.classList.add('playing');
 frame=g.open($('mount'),{
   sound:!muted,level:[1,2,3].includes(+get('dnipro.level'))?+get('dnipro.level'):2,
   bestFor(n){return points(g,n)},setLevel(n){put('dnipro.level',n)},
   record(n,l){if(Number.isInteger(n)&&n>points(g,l))put(levelKey(g,l),n)},
   volume(v){muted=!v;put('gameon.sound',+v);put(g.audio,+v);syncSound()}
 });
 frame.focus();
 if(push)try{history.pushState({play:g.id},'','#play-'+g.id)}catch{}
}
function leave(){
 if(!frame)return;
 $('dayToast').hidden=true;
 if(pop.open)pop.close();
 if(cloud&&queued&&!busy)syncNow();
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 const lastId=current.id;
 frame.remove();frame=null;current=null;$('player').hidden=true;
 document.body.classList.remove('playing');document.documentElement.classList.remove('playing');
 refreshCollection();
 const target=anchor?.isConnected?anchor:document.querySelector('[data-game="'+lastId+'"] .play');
 target?.focus({preventScroll:true});anchor=null;
}
window.addEventListener('popstate',()=>{
 if(frame)leave();
 else if(history.state?.play&&!pop.open&&!$('introLM').open){
  const g=games.find(game=>game.id===history.state.play);
  if(g)launch(g,document.querySelector('[data-game="'+g.id+'"] .play'),false)
 }
});
$('back').onclick=()=>{leave();if(history.state?.play)history.back()};
$('menu').onclick=gameMenu;
$('expand').hidden=!document.fullscreenEnabled;
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('player').requestFullscreen()}catch{}frame?.focus()};
document.addEventListener('fullscreenchange',()=>{$('expand').title=document.fullscreenElement?'Вийти з повного екрана':'На весь екран';$('expand').setAttribute('aria-label',$('expand').title)});
window.addEventListener('keydown',e=>{
 if(frame||pop.open||$('introLM')?.open||!$('toolsPage').hidden)return;
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='/'&&document.activeElement!==$('query')){e.preventDefault();openSearch()}
 if(e.key==='Escape'&&(document.activeElement===$('query')||$('finder').classList.contains('open')))closeSearch()
});
// An accidental menu tap should never discard the current round.
function gameMenu(){
 if(!frame||pop.open)return;
 if(current.id==='beacons'){frame.menu();return}
 const active=frame.active();
 frame.pauseForMenu();
 show('Меню гри','<p>'+current.title+'</p><button class="play" id="resumeGame">'+ico('play')+(active?'Продовжити':'Повернутися до гри')+'</button>'+
  '<button class="menuOption" id="gameHelp">'+ico('info')+'Як грати</button>'+
  '<button class="menuOption" id="gameHome">'+ico('refresh')+'До стартового екрана</button>');
 $('resumeGame').onclick=()=>{pop.close();if(active)frame?.resumeMenu();frame?.focus()};
 $('gameHome').onclick=()=>{pop.close();frame?.menu();frame?.focus()};
 $('gameHelp').onclick=()=>{
  show('Як грати',instructions(current)+'<button class="play" id="fromHelp">Повернутися до гри</button>');
  $('fromHelp').onclick=()=>{pop.close();if(active)frame?.resumeMenu();frame?.focus()}
 };
 $('resumeGame').focus({preventScroll:true})
}
const intro=$('introLM');
intro.onclose=()=>{try{sessionStorage.setItem('lm.notice.v2','1')}catch{}};
$('about').onclick=()=>{intro.showModal();intro.scrollTop=0};
let accepted=false;
try{accepted=!!sessionStorage.getItem('lm.notice.v2')}catch{}
if(!accepted)intro.showModal();
// Only live history entries can restore a running player. A reload opens the shelf.
if(location.hash.startsWith('#play-'))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
render();
if(location.hash==='#tools')showTools();
initAccount();
let seenDay=dayKey();
function checkDay(){
 if(dayKey()!==seenDay){
  seenDay=dayKey();
  if(!frame)refreshCollection();
  else frame.newDay?.()
 }
}
setInterval(checkDay,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay()});
