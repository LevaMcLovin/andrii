"use strict";

// This game is device-local by design. The save never becomes part of cloud.progress.
// Persist different training sizes separately, plus one daily board, per profile.
const Lights = (() => {
  const fallback = new Map();
  function key(){return 'lm.beacons.v1.'+(userId||'guest')}
  function read() {
    let raw;
    try {raw=localStorage.getItem(key())} catch {}
    if (fallback.has(key())) raw=fallback.get(key());
    let data;
    try {data=JSON.parse(raw)} catch {}
    if (!data || typeof data!=='object' || Array.isArray(data)) data={};
    const days=Array.isArray(data.won)?data.won.filter(x=>typeof x==='string'&&/^\d{8}$/.test(x)):[];
    data.won=Array.from(new Set(days)).sort().slice(-730);
    if (!Beacons.sizes.includes(data.last)) data.last=0;
    return data;
  }
  function save(data) {
    const raw=JSON.stringify(data);
    try {
      localStorage.setItem(key(),raw);
      fallback.delete(key());
      return true;
    } catch {
      fallback.set(key(),raw);
      return false;
    }
  }
  function previous(day) {
    const d=new Date(Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(-2)-1));
    return d.toISOString().slice(0,10).replaceAll('-','');
  }
  function streak(data,today) {
    const won=new Set(data.won);
    let cursor=won.has(today)?today:previous(today), days=0;
    while(won.has(cursor)){days++;cursor=previous(cursor)}
    return days;
  }
  function date(day){return day.slice(-2)+'.'+day.slice(4,6)+'.'+day.slice(0,4)}
  function summary(){
    const data=read(),today=dayKey();
    const day=Beacons.restore(data.daily,Beacons.dailySize,+today);
    const training=data.last && Beacons.restore(data['practice'+data.last],data.last);
    const resume=training && training.moves && !Beacons.solved(training)?training:null;
    const done=!!day && Beacons.solved(day);
    return {
      done, day, resume, streak:streak(data,today),
      games:numberOf(data.total), best:numberOf(data.best),
      action:resume || (day?.moves&&!done)?'Продовжити':done?'Результат дня':'Грати',
      note:resume?'Тренування · '+resume.n+'×'+resume.n:
        done?'Поле дня пройдено':day?.moves?'Світиться '+Beacons.powered(day).size+' з 25':'Нове поле щодня'
    };
  }
  return {read,save,summary,date,streak,key};
})();

function openBeacons(host,session) {
  const B=Beacons;
  const events=new AbortController();
  const on=(node,type,listener)=>node.addEventListener(type,listener,{signal:events.signal});
  const sizes=B.sizes,dim=n=>n+'×'+n;
  const sizeButtons=[0,...sizes].map(n=>
    '<button data-size="'+n+'" aria-label="'+(n?'Тренування '+dim(n):'Поле дня')+'">'+
    (n?dim(n):ico('calendar')+'Поле дня')+'</button>').join('');
  host.innerHTML='<div id="lights" tabindex="-1" aria-label="Маяки">'+
    '<div class="lightLayout">'+
      '<section class="lightInfo" aria-labelledby="lightTitle">'+
        '<div class="lightHeading"><div><span id="lightMode"></span><h1 id="lightTitle">Маяки</h1></div>'+
        '<button class="square" id="lightHelp" aria-label="Як грати" title="Як грати">'+ico('info')+'</button></div>'+
        '<p class="lightIntro">Обертай плитки. Проведи світло від маяка до кожного ліхтаря.</p>'+
        '<div class="sizes" role="group" aria-label="Обрати поле">'+sizeButtons+'</div>'+
        '<div class="lightStats"><span>'+ico('bolt')+'Сяють <b id="powered"></b></span>'+
        '<span>Ходи <b id="moves"></b></span><span>Підказки <b id="hints"></b></span></div>'+
        '<progress id="lightProgress" aria-label="Освітлені клітинки"></progress>'+
      '</section>'+
      '<div class="boardFrame"><div id="tiles" role="group" aria-label="Ігрове поле. Стрілки переміщують фокус, пробіл повертає плитку."></div></div>'+
      '<div class="lightBottom">'+
        '<div class="boardActions">'+
          '<button id="undo" aria-label="Скасувати хід" title="Скасувати хід" aria-keyshortcuts="Z">'+ico('undo')+'Скасувати</button>'+
          '<button id="hint" aria-keyshortcuts="H">'+ico('hint')+'Підказка</button>'+
          '<button id="restart" aria-label="Почати спочатку" title="Почати спочатку">'+ico('refresh')+'</button>'+
        '</div>'+
        '<button id="winAgain" class="play" hidden>'+ico('cup')+'Результат</button>'+
        '<button id="shuffleBoard" hidden aria-label="Інше поле" title="Інше поле">'+ico('shuffle')+'Інше поле</button>'+
        '<button id="todayBoard" hidden aria-label="Відкрити нове поле дня" title="Відкрити нове поле дня">'+ico('calendar')+'Відкрити нове поле дня</button>'+
        '<div id="boardMessage" role="status"></div>'+
        '<div id="storageWarning" role="status" hidden>Сховище недоступне. Прогрес залишиться лише в цій вкладці.</div>'+
      '</div>'+
    '</div></div>';
  const root=$('lights'),tiles=$('tiles'),message=$('boardMessage');
  root.style.setProperty('--harbor','url('+harbor()+')');
  const today=()=>dayKey();
  const info=Lights.summary();
  let mode=info.resume?info.resume.n:0, date=today(), board, cursor=0, ended=false, audio;
  let buttons=[],angles=[],shapes=[],wasSolved=false;
  const randomSeed=()=>Math.floor(Math.random()*4294967296);
  const slot=()=>mode?'practice'+mode:'daily';
  function sound(kind) {
    // A short, original switch effect. No samples or music are used here.
    if(muted||ended)return;
    try {
      audio??=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const at=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
      osc.type='sine';
      osc.frequency.setValueAtTime(kind==='win'?860:kind==='light'?620:340,at);
      osc.frequency.exponentialRampToValueAtTime(kind==='win'?1380:240,at+.078);
      gain.gain.setValueAtTime(0.001,at);
      gain.gain.exponentialRampToValueAtTime(.085*loud/100,at+.007);
      gain.gain.exponentialRampToValueAtTime(.001,at+(kind==='win'?.28:.08));
      osc.connect(gain);gain.connect(audio.destination);osc.start(at);osc.stop(at+.3);
    } catch {}
  }
  function volume(value) {
    if(value>0){loud=value;put('gameon.volume',value)}
    session.volume(value>0);showVolume();
  }
  on(slider,'input',()=>volume(+slider.value));
  showVolume();
  function focus(){
    if(!ended&&!pop.open) (wasSolved?$('winAgain'):buttons[cursor])?.focus({preventScroll:true});
  }
  function save(finished=false) {
    const data=Lights.read();
    const stored=data[slot()];
    const dayIsOlder=!mode&&stored?.seed>board.seed&&stored.seed<=+today()&&!!B.restore(stored,board.n);
    const existing=stored?.seed===board.seed?B.restore(stored,board.n,board.seed):null;
    const alreadyDone=!!existing&&B.solved(existing);
    // Do not let an old tab erase a completed daily board or a newer date.
    if(!dayIsOlder && (mode||!alreadyDone)) data[slot()]=B.snapshot(board);
    data.last=mode;
    if(finished&&!alreadyDone){
      if(mode)data.total=numberOf(data.total)+1;
      else if(!data.won.includes(date))data.won.push(date);
      if(!mode&&!board.hints&&(!numberOf(data.best)||board.moves<data.best))data.best=board.moves;
    }
    $('storageWarning').hidden=Lights.save(data);
  }
  function messageForBoard() {
    if(wasSolved)return 'Усе поле сяє! Обери інший розмір для тренування.';
    if(mode)return 'Кожен розмір зберігається окремо.';
    if(board.moves)return 'Продовжуй від освітлених плиток.';
    return 'Почни з доріжок біля золотого маяка.';
  }
  function load(next,reset=false,newSeed=false) {
    mode=next;
    const n=mode||B.dailySize;
    if(!reset||mode)date=today();
    const prior=Lights.read()[slot()];
    const saved=B.restore(prior,n,mode?undefined:+date);
    board=!reset&&saved?saved:B.create(n,mode?(!newSeed&&saved?saved.seed:randomSeed()):+date);
    cursor=board.order.find(i=>B.movable(board,i));
    wasSolved=B.solved(board);
    $('lightMode').textContent=mode?'Тренування · '+dim(n):'Поле дня · '+Lights.date(date);
    for(const b of root.querySelectorAll('[data-size]'))b.setAttribute('aria-pressed',String(+b.dataset.size===mode));
    $('shuffleBoard').hidden=!mode;
    $('todayBoard').hidden=true;
    tiles.style.setProperty('--n',n);
    tiles.replaceChildren();angles=board.grid.map(()=>0);shapes=board.grid.slice();
    buttons=board.grid.map((m,i)=>{
      const b=document.createElement('button');
      b.className='tile';
      b.dataset.tile=i;
      b.tabIndex=i===cursor?0:-1;
      b.innerHTML=art(m,i===board.root);
      if(!B.movable(board,i))b.setAttribute('aria-disabled','true');
      tiles.appendChild(b);
      return b;
    });
    update();
    message.textContent=messageForBoard();
    save();newDay();
  }
  function art(mask,source) {
    const branches=['M28 28V-3','M28 28H59','M28 28V59','M28 28H-3']
      .filter((_,i)=>mask&(1<<i)).join(' ');
    const isEnd=(mask&(mask-1))===0;
    const mark=source?
      '<circle class="sourceRing" cx="28" cy="28" r="16"/>'+
      '<path class="source" d="M19 24 28 17 37 24H19zm4 2h10v5H23zm1 7h8l2 7H22z"/>'+
      '<path class="sourceLight" d="M27 26h2v5h-2z"/>':
      isEnd?'<circle class="socket" cx="28" cy="28" r="9"/><circle class="lamp" cx="28" cy="28" r="4"/>'+
      '<path class="starOn" d="M28 20 30 26 36 28 30 30 28 36 26 30 20 28 26 26Z"/>':
      '<circle class="node" cx="28" cy="28" r="3.5"/>';
    return '<svg viewBox="0 0 56 56" aria-hidden="true" class="circuit"><g class="wire">'+
      '<path class="edge" d="'+branches+'"/><path class="line" d="'+branches+'"/>'+
      '<path class="core" d="'+branches+'"/></g>'+mark+'</svg>';
  }
  function update(mark=-1) {
    const lit=B.powered(board), done=lit.size===board.grid.length, n=board.n;
    $('powered').textContent=lit.size+' / '+board.grid.length;
    $('moves').textContent=board.moves;$('hints').textContent=board.hints;
    $('lightProgress').max=board.grid.length;$('lightProgress').value=lit.size;
    $('undo').disabled=!board.past.length;
    root.querySelector('.boardActions').hidden=done;
    $('winAgain').hidden=!done;
    root.classList.toggle('won',done);
    board.grid.forEach((mask,i)=>{
      const b=buttons[i],live=lit.has(i);
      b.classList.toggle('live',live);
      b.classList.toggle('beacon',i===board.root);
      b.classList.toggle('hinted',i===mark);
      if(shapes[i]!==mask){
        const turns=B.turns(shapes[i],mask);
        angles[i]+=(turns===3?-1:turns)*90;
        shapes[i]=mask;
        b.querySelector('.wire').style.transform='rotate('+angles[i]+'deg)';
      }
      const paths=['вгору','праворуч','вниз','ліворуч'].filter((_,d)=>mask&(1<<d)).join(', ');
      b.setAttribute('aria-label','Рядок '+(1+Math.floor(i/n))+', стовпець '+(i%n+1)+'. '+
        (i===board.root?'Маяк. ':live?'Є світло. ':'Без світла. ')+paths+
        (B.movable(board,i)&&!done?'. Повернути':'. Нерухома'));
      if(done)b.setAttribute('aria-disabled','true');
    });
    return done;
  }
  function setCursor(i,moveFocus=false) {
    if(i<0||i>=buttons.length)return;
    buttons[cursor].tabIndex=-1;cursor=i;buttons[i].tabIndex=0;
    if(moveFocus)focus();
  }

  function change(action,i) {
    if(wasSolved||ended||pop.open)return;
    const before=B.powered(board).size;
    if(action==='undo')i=B.undo(board);
    else if(action==='hint')i=B.hint(board);
    else if(!B.turn(board,i)){
      message.textContent=i===board.root?'Це маяк. Він світить постійно.':'Ця плитка вже має чотири виходи.';
      return;
    }
    if(i<0)return;
    setCursor(i,action!=='move');
    const done=update(action==='hint'?i:-1);
    const now=B.powered(board).size;
    const note=action==='hint'?'Підказка. ':action==='undo'?'Хід скасовано. ':'';
    message.textContent=note+'Сяють '+now+' з '+board.grid.length+'. Ходів — '+board.moves+'.';
    sound(done?'win':now>before?'light':'move');
    save(done);wasSolved=done;
    if(done)won();
  }
  function won() {
    if(ended||!wasSolved)return;
    const data=Lights.read();
    const name=mode?'Тренування '+dim(mode):'Поле дня · '+Lights.date(date);
    const result='Маяки · '+name+' · '+board.moves+' ходів · підказок '+board.hints;
    const streak=Lights.streak(data,date);
    show('Усі вогні сяють!', '<div class="lightWon">'+
      '<div class="winArt" aria-hidden="true"></div><p>'+name+'</p>'+
      '<div class="winStats"><span><b>'+board.moves+'</b>Ходи</span><span><b>'+board.hints+
      '</b>Підказки</span><span><b>'+(mode?numberOf(data.total):streak)+'</b>'+(mode?'Тренування':'Днів поспіль')+'</span></div>'+
      '<button class="play" id="nextLight">'+ico('play')+(mode?'Ще одне поле':'Тренуватися')+'</button>'+
      '<button class="menuOption" id="copyResult">'+ico('copy')+'Скопіювати результат</button>'+
      '<p id="copied" role="status"></p><small>Збереження в цьому браузері · без змін балансу</small></div>');
    pop.querySelector('.winArt').style.backgroundImage='url('+harbor()+')';
    $('nextLight').onclick=()=>{
      pop.close();
      // Keep an existing practice attempt when switching from the daily puzzle.
      const same=mode!==0,next=mode||4;
      let saved=B.restore(Lights.read()['practice'+next],next);
      const fresh=same||!!(saved&&B.solved(saved));
      load(next,fresh,fresh);focus();
    };
    $('copyResult').onclick=async()=>{
      const status=$('copied');
      try{
        await navigator.clipboard.writeText(result);
        status.textContent='Результат скопійовано.';
      }catch{
        status.textContent=result;
        const range=document.createRange();
        range.selectNodeContents(status);
        const select=getSelection();select.removeAllRanges();select.addRange(range);
      }
    };
    $('nextLight').focus({preventScroll:true});
  }
  function confirmReset(shuffle) {
    function reset(){
      if(pop.open)pop.close();
      load(mode,true,shuffle);focus();
    }
    if(!board.moves||wasSolved)return reset();
    show(shuffle?'Змінити поле?':'Почати спочатку?',
      '<p>'+(shuffle?'З’явиться нове поле такого самого розміру.':'Плитки повернуться в початкове положення.')+
      ' Поточні ходи буде втрачено.</p><button id="keepLight" class="play">Продовжити гру</button>'+
      '<button class="menuOption" id="resetLight">'+(shuffle?'Змінити поле':'Почати спочатку')+'</button>');
    $('keepLight').onclick=()=>{pop.close();focus()};
    $('resetLight').onclick=reset;
    $('keepLight').focus({preventScroll:true});
  }
  function help() {
    show('Як грати в «Маяки»',instructions(games[2])+
      '<p>Золота зірка на кінці доріжки — увімкнений ліхтар. Маяк та перехрестя з чотирма виходами нерухомі. Підказка обертає одну плитку й лишається в статистиці після скасування.</p>'+
      '<button class="play" id="resumeLights">До поля</button>');
    $('resumeLights').onclick=()=>{pop.close();focus()};
  }
  function newDay() {
    if(date===today())return;
    if(mode===0){
      $('todayBoard').hidden=false;
      message.textContent='Нове поле дня вже доступне. Це поле можна дограти.';
    }
  }
  on(tiles,'click',e=>{
    const b=e.target.closest('[data-tile]');if(!b)return;
    setCursor(+b.dataset.tile);
    change('move',cursor);
  });
  on(tiles,'focusin',e=>{
    const b=e.target.closest('[data-tile]');if(b)setCursor(+b.dataset.tile);
  });
  on(window,'keydown',e=>{
    if(ended||pop.open||e.ctrlKey||e.metaKey||e.altKey||e.target===slider)return;
    const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code);
    if(d>=0&&tiles.contains(e.target)){
      e.preventDefault();
      setCursor(B.adjacent(cursor,board.n)[d],true);
      return;
    }
    if(e.repeat)return;
    if(e.code==='KeyM')volume(muted?loud:0);
    if(e.code==='KeyZ')change('undo');
    if(e.code==='KeyH')change('hint');
    if(e.code==='Escape'){e.preventDefault();help()}
  });
  on(root.querySelector('.sizes'),'click',e=>{
    const b=e.target.closest('[data-size]');
    if(b&&(+b.dataset.size!==mode||(!mode&&date!==today()))){load(+b.dataset.size);focus()}
  });
  on($('lightHelp'),'click',help);
  on($('undo'),'click',()=>change('undo'));
  on($('hint'),'click',()=>change('hint'));
  on($('winAgain'),'click',won);
  on($('restart'),'click',()=>confirmReset(false));
  on($('shuffleBoard'),'click',()=>confirmReset(true));
  on($('todayBoard'),'click',()=>{load(0);focus()});
  load(mode);
  if(!mode&&wasSolved)won();

  return {
    focus, menu:help, newDay,
    refreshWallet(){},shopPause(){},shopReturn(){},
    remove(){
      ended=true;
      events.abort();
      audio?.close().catch(()=>{});
      host.replaceChildren();
    }
  };
}
