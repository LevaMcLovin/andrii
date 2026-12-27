"use strict";

const projectURL='https://oiejipbhiezcuxvkncpm.supabase.co',publishable='sb_publishable_GwkqgjE4psb2z6DSywfvvA_1VXdzBhQ';
const account=$('account');
const syncedKey=k=>k==='night.best'||/^dnipro\.(best(\.[13])?|wallet\.[123]|skin\.lead\.[a-z]+|win\.full-1)$/.test(k);
let cloud=null,client=null,booting=false,busy=false,timer,queued=false,notice='',userId='',loginName='';
const numberOf=x=>Number.isSafeInteger(x)&&x>0?x:0;
function validLedger(upg){
 return Number.isSafeInteger(upg?.seq)&&upg.seq>=0&&Array.isArray(upg.delta)&&
  upg.delta.length===3&&upg.delta.every(Number.isSafeInteger);
}
function mergeSave(a={},b={}){
 const out={devices:{},records:{},owned:{},flight:0,daily:{key:dayKey(),scores:[0,0]},upg:{seq:0,delta:[0,0,0]}};
 for(const data of [a,b]){
  if(!data||typeof data!=='object')continue;
  if(validLedger(data.upg)&&data.upg.seq>out.upg.seq)out.upg={seq:data.upg.seq,delta:data.upg.delta.slice()};
  out.flight=Math.max(out.flight,numberOf(data.flight));
  if(data.daily?.key===out.daily.key)for(let i=0;i<2;i++)out.daily.scores[i]=Math.max(out.daily.scores[i],numberOf(data.daily.scores?.[i]));
  for(const [id,counts] of Object.entries(data.devices||{})){
   if(!/^[a-f0-9-]{36}$/.test(id))continue;
   out.devices[id]=[0,1,2].map(i=>Math.max(numberOf(counts?.[i]),out.devices[id]?.[i]||0))
  }
  for(const n of [1,2,3])out.records[n]=Math.max(out.records[n]||0,numberOf(data.records?.[n]));
  for(const item of catalog)if(!item.free&&data.owned?.[item.id]===true)out.owned[item.id]=true
 }
 return out
}
// Keep extension fields received from the server when a v23 field changes.
// Only validated, known keys participate in prices, balances and scores.
function serverSnapshot(remote,local){
 const next={...remote,...local};
 for(const k of ['records','owned','devices','upg','daily']){
  if(remote[k]&&typeof remote[k]==='object'&&!Array.isArray(remote[k]))
   next[k]={...remote[k],...local[k]};
 }
 return next
}
function validSaveRow(row){
 if(!Number.isSafeInteger(row.revision)||row.revision<0||row.revision>=Number.MAX_SAFE_INTEGER)return false;
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const p=row.progress;
 if(!record(p))return false;
 for(const k of ['records','owned','devices','upg','daily'])if(p[k]!=null&&!record(p[k]))return false;
 const validCount=v=>Number.isSafeInteger(v)&&v>=0;
 if((p.upg?.seq!=null||p.upg?.delta!=null)&&!validLedger(p.upg))return false;
 if(p.daily?.scores!=null&&(!Array.isArray(p.daily.scores)||!p.daily.scores.slice(0,2).every(validCount)))return false;
 for(const item of catalog){
  const flag=p.owned?.[item.id];
  if(flag!=null&&typeof flag!=='boolean')return false;
 }
 if(p.flight!=null&&!validCount(p.flight))return false;
 for(const n of [1,2,3])if(p.records?.[n]!=null&&!validCount(p.records[n]))return false;
 for(const [id,v] of Object.entries(p.devices||{})){
  if(/^[a-f0-9-]{36}$/.test(id)&&(!Array.isArray(v)||v.length!==3||!v.every(validCount)))return false;
 }
 return true;
}
function storageUnavailable(){
 $('localNote').hidden=false;
}
function readProgress(k,d){
 if(k==='night.best')return String(cloud.flight||0);
 if(k.startsWith('dnipro.best'))return String(cloud.records[k.split('.')[2]||2]||0);
 if(k.startsWith('dnipro.wallet.')){
  const n=Number(k.slice(-1));
  const total=Object.values(cloud.devices).reduce((sum,v)=>sum+v[n-1],0)+(cloud.upg?.delta?.[n-1]||0);
  return String(Math.max(0,total-catalog.reduce((sum,i)=>sum+(i.currency===n&&cloud.owned[i.id]?i.cost:0),0)))
 }
 return cloud.owned[k==='dnipro.win.full-1'?'pink':k.split('.').pop()]?'1':d
}
function saveLocal(){
 try{localStorage.setItem('go.save.'+userId,JSON.stringify(cloud))}catch{storageUnavailable()}
}
function updateProgress(k,val){
 if(k==='night.best')cloud.flight=Math.max(cloud.flight||0,+val);else
 if(k.startsWith('dnipro.best')){let n=k.split('.')[2]||2;cloud.records[n]=Math.max(cloud.records[n],+val)}
 else if(k.startsWith('dnipro.wallet.')){
  const diff=+val-Number(readProgress(k,0));
  if(diff<=0)return;
  (cloud.devices[device]??=[0,0,0])[+k.slice(-1)-1]+=diff
 }else cloud.owned[k==='dnipro.win.full-1'?'pink':k.split('.').pop()]=true;
 saveLocal();queued=true;clearTimeout(timer);timer=setTimeout(syncNow,800)
}
function guestScores(){
 const records={};for(const n of [1,2,3])records[n]=points(games[0],n);return {records,flight:points(games[1],2)}
}
function reflect(){
 account.title=cloud?'Профіль · '+loginName:'Увійти в акаунт';
 account.setAttribute('aria-label',account.title+(cloud&&notice.startsWith('Не вдалося')?'. '+notice:''));
 account.querySelector('span').textContent=cloud?loginName:'Увійти';
 account.classList.toggle('online',!!cloud);
 account.classList.toggle('syncWarning',!!cloud&&notice.startsWith('Не вдалося'));
 frame?.refreshWallet();if(!frame)refreshCollection();
 if(pop.open&&pop.classList.contains('shopping'))refreshStore();
 if(!$("toolsPage").hidden){
  if(!$("upgrader").hidden)upgradeUI.draw(false,true);
  if(!$("roulette").hidden)rouletteUI.draw(true);
 }
 if(pop.open&&$('syncState'))$('syncState').textContent=notice
}
async function syncNow(){
 if(!cloud||!client)return false;
 if(busy){queued=true;return false}
 busy=true;notice='Синхронізація…';reflect();
 try{
  for(let i=0;i<5;i++){
   const table=()=>client.from('gameon_saves');
   const {data,error}=await table().select('revision,progress').eq('owner',userId).maybeSingle();
   if(error)throw error;
   if(data&&!validSaveRow(data))throw Error('Unexpected save');
   cloud=mergeSave(data?.progress,cloud);saveLocal();queued=false;
   const snapshot=JSON.parse(JSON.stringify(cloud));
   if(!data||JSON.stringify(mergeSave(data.progress))!==JSON.stringify(snapshot)){
    const res=await (data?table().update({revision:data.revision+1,progress:serverSnapshot(data.progress,snapshot)}).eq('owner',userId).eq('revision',data.revision):table().insert({progress:snapshot})).select('revision');
    if(res.error?.code==='23505')continue;
    if(res.error?.code==='P0001'&&data){
     cloud.owned=mergeSave(data.progress).owned;
     if(storeSession)storeSession.rejected=true;
     saveLocal();continue
    }
    if(res.error)throw res.error;
    if(!res.data.length)continue
   }
   if(queued)continue;
   notice='Синхронізовано · '+new Date().toLocaleTimeString('uk-UA');return true
  }
  throw Error()
 }catch{notice='Не вдалося синхронізувати. Повторимо після підключення.';return false}
 finally{busy=false;reflect();if(queued){clearTimeout(timer);timer=setTimeout(syncNow,4000)}}
}
let device=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'';
try{const saved=localStorage.getItem('go.device');if(/^[a-f0-9-]{36}$/.test(saved))device=saved;if(device)localStorage.setItem('go.device',device)}catch{}
// Supabase Auth requires an address. These private identifiers have no mailbox.
const playerDomain='@players.levamclovin.github.io';
const alphabet='abcdefghijklmnopqrstuvwxyz0123456789_-абвгґдеєжзиіїйклмнопрстуфхцчшщьюя';
function nickKey(nick){
 const chars=Array.from(nick.trim().normalize('NFC').toLowerCase());
 if(chars.length<3||chars.length>24||chars.some(ch=>!alphabet.includes(ch))||chars.every(ch=>'_-'.includes(ch)))return '';
 return 'lm'+chars.map(ch=>String(alphabet.indexOf(ch)).padStart(2,'0')).join('')+playerDomain
}
function playerName(u){
 let name=u.user_metadata?.nickname;
 if(typeof name==='string'&&nickKey(name)===u.email)return name.trim();
 if(!u.email?.endsWith(playerDomain))return '';
 return (u.email.split('@')[0].slice(2).match(/\d\d/g)||[]).map(i=>alphabet[+i]||'').join('')||'Гравець'
}
let oldProfile=false,authPending=false,createAuth;
const guestButton='<button type="button" class="sub" id="stayLocal">Грати як гість</button>';
function textStatus(msg,error=false){
 const node=$('formNote');if(node){node.textContent=msg;node.classList.toggle('bad',error)}
}
function explainAuth(e,reg){
 if(e?.status===429)return 'Забагато спроб. Зачекай кілька хвилин.';
 if(e?.name==='AbortError'||e?.status===0||e?.status>=500||e?.name==='TypeError')return 'Сервер недоступний. Перевір інтернет і спробуй ще раз.';
 if(['user_already_exists','email_exists'].includes(e?.code))return 'Цей нікнейм уже зайнятий. Спробуй інший або увійди.';
 if(e?.code==='weak_password')return 'Обери надійніший пароль.';
 return reg?'Не вдалося створити акаунт. Перевір дані й спробуй ще раз.':'Неправильний нікнейм або пароль.'
}
function profile(){
 if(booting||authPending)return;
 if(!client){show('Акаунт LevaMcLovin','<div class="lmProfile"><p>Не вдалося підключитися до сервера. Перевір інтернет.</p><button class="play" id="retryAuth">Оновити сторінку</button>'+guestButton+'</div>');
 $('retryAuth').onclick=()=>location.reload();$('stayLocal').onclick=()=>pop.close();return}
 if(!cloud)return authForm();
 show('Мій профіль','<div class="lmProfile"><p id="userLine"></p><p id="syncState" role="status"></p>'+
 (oldProfile?'<p>Створи окремий вхід для гри, щоб зберегти цей прогрес на телефоні й ПК.</p><button class="play" id="migrate">Перенести прогрес</button>':'')+
 '<button class="'+(oldProfile?'sub':'play')+'" id="goLogin">Синхронізувати</button><p id="formNote" role="status"></p><button class="sub" id="stayLocal">Вийти з акаунта</button></div>');
 $('userLine').textContent=loginName;$('syncState').textContent=notice;
 if(oldProfile)$('migrate').onclick=()=>authForm('move');
 $('goLogin').onclick=()=>syncNow();
 $('stayLocal').onclick=async()=>{
  if(authPending||busy)return textStatus('Зачекай до завершення синхронізації.');
  authPending=true;
  try{
   if(!await syncNow()&&!confirm('Є незбережені зміни. Вийти й залишити їх на цьому пристрої?'))return;
   const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;
   location.replace(location.pathname)
  }catch{textStatus('Не вдалося вийти. Перевір підключення.',true)}
  finally{authPending=false}
 }
}
function authForm(mode='login',initial=''){
 const move=mode==='move',reg=move||mode==='register',recover=mode==='legacy';
 const title=move?'Перенесення прогресу':recover?'Старий профіль':'Акаунт гравця';
 const field='<label for="nickname">Нікнейм<input id="nickname" name="username" autocomplete="username" spellcheck="false" autocapitalize="none" maxlength="24" required placeholder="Твій нікнейм"></label>';
 const pwd='<label for="passLM">Пароль</label><div class="lmField"><input type="password" id="passLM" name="password" required autocomplete="'+(reg?'new-password':'current-password')+'" placeholder="'+(reg?'Від 12 символів':'Твій пароль')+'"><button type="button" id="seePwd" aria-pressed="false" aria-label="Показати пароль"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div>';
 show(title,'<form class="lmProfile" id="authLM" method="post">'+
 (move?'<p>Вибери нікнейм і новий пароль. Скопіюємо рекорди, валюту, скіни та завдання в новий акаунт.</p>':recover?
 '<p>Вкажи пошту, прив’язану до попереднього ігрового профілю. Відкрий посилання з листа в цьому ж браузері.</p>':
 '<div class="modes"><button type="button" id="signTab" aria-pressed="'+!reg+'">Вхід</button><button type="button" id="createTab" aria-pressed="'+reg+'">Реєстрація</button></div><p>Спільні рекорди, валюта й скіни на телефоні та ПК. Гостьові покупки та валюта залишаються на пристрої.</p>')+
 (recover?'<label>Пошта старого профілю<input id="legacyEmail" type="email" autocomplete="email" required></label>':
 field+(reg?'<small>3–24 символи. Українські або латинські літери, цифри, дефіс та підкреслення.</small>':'')+'<div style="display:grid;gap:6px">'+pwd+'</div>'+
 (reg?'<label>Повтори пароль<input id="repeatLM" type="password" autocomplete="new-password" required placeholder="Ще раз"></label><small>Використай унікальний пароль для гри. Збережи його в менеджері паролів. Без пошти відновити пароль не вийде.</small>':''))+
 '<p role="status" id="formNote"></p><button type="submit" class="play" id="submitLM">'+(move?'Створити й перенести':recover?'Надіслати посилання':reg?'Створити акаунт':'Увійти')+'</button>'+
 (move||recover?'<button type="button" class="sub" id="stayLocal">Назад</button>':guestButton+(reg?'':'<button type="button" class="sub import" id="oldLM">Перенести старий профіль</button>'))+'</form>');
 pop.scrollTop=0;
 const form=$('authLM'),nick=$('nickname'),pass=$('passLM');
 if(nick)nick.value=initial;
 (nick||$('legacyEmail'))?.focus({preventScroll:true});
 if(!move&&!recover){
  $('signTab').onclick=()=>authForm('login',nick.value);
  $('createTab').onclick=()=>authForm('register',nick.value);
  if(!reg)$('oldLM').onclick=()=>authForm('legacy')
 }
 if(pass)$('seePwd').onclick=()=>{
  pass.type=pass.type==='password'?'text':'password';
  $('seePwd').setAttribute('aria-pressed',String(pass.type==='text'));
  $('seePwd').setAttribute('aria-label',pass.type==='text'?'Приховати пароль':'Показати пароль')
 };
 $('stayLocal').onclick=()=>move||recover?profile():pop.close();
 if(notice&&!move)textStatus(notice);
 form.onsubmit=async e=>{
  e.preventDefault();
  if(authPending)return;
  const nickname=nick?.value.trim().normalize('NFC')||'',email=nickKey(nickname);
  if(!recover&&!email)return textStatus('Введи від 3 до 24 символів. Дозволені літери української та латинської абеток, цифри, дефіс і підкреслення.',true);
  if(reg){
   if(Array.from(pass.value).length<12||!pass.value.trim()||new TextEncoder().encode(pass.value).length>72)return textStatus('Пароль має містити від 12 символів до 72 байтів. Українська літера займає 2 байти.',true);
   if(pass.value!==$('repeatLM').value)return textStatus('Паролі не збігаються.',true);
   if(pass.value.toLowerCase()===nickname.toLowerCase())return textStatus('Пароль має відрізнятися від нікнейму.',true)
  }
  authPending=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);
  textStatus('Підключення…');
  try{
   if(recover){
    const address=$('legacyEmail').value.trim();
    if(address.endsWith(playerDomain))return textStatus('Потрібна пошта старого профілю.',true);
    const {error}=await client.auth.signInWithOtp({email:address,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});
    if(error&&(!error.status||error.status>=429))return textStatus(explainAuth(error,false),true);
    textStatus('Якщо профіль існує, перевір пошту й папку «Спам». Відкрий лист на цьому пристрої.');return
   }
   if(move&&(!oldProfile||!cloud||busy||!await syncNow()))return textStatus('Дочекайся синхронізації старого профілю й повтори.',true);
   const api=move?createAuth({persistSession:false,autoRefreshToken:false,storageKey:'lm-transfer'}):client;
   const {data,error}=reg?await api.auth.signUp({email,password:pass.value,options:{data:{nickname}}}):await api.auth.signInWithPassword({email,password:pass.value});
   if(error)throw error;
   if(!data.session)return textStatus('Сервер не підтвердив реєстрацію. Спробуй увійти пізніше.',true);
   if(move){
    const id=data.user.id;
    const res=await api.from('gameon_saves').insert({progress:cloud});
    if(res.error){
     textStatus('Акаунт створено, але копіювання не завершено. Старе збереження залишилося у профілі.',true);return
    }
    try{localStorage.setItem('go.save.'+id,JSON.stringify(cloud))}catch{}
    const changed=await client.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
    if(changed.error)return textStatus('Прогрес перенесено. Вийди зі старого профілю й увійди з новими даними.',true)
   }
   form.reset();location.replace(location.pathname)
  }catch(err){if(form.isConnected)textStatus(explainAuth(err,reg),true)}
  finally{authPending=false;form.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
}
account.onclick=profile;
async function initAccount(){
 if(location.protocol!=='https:'||!device){account.hidden=true;return}
 booting=true;account.disabled=true;
 try{
  // Same SDK and auth storage key as v23, served from this origin.
  const {createClient}=window.supabase;
  const boundedFetch=async(input,init={})=>{
   const controller=new AbortController(),abort=()=>controller.abort();
   const deadline=setTimeout(abort,12000);
   if(init.signal?.aborted)abort();
   else init.signal?.addEventListener('abort',abort,{once:true});
   try{return await fetch(input,{...init,signal:controller.signal})}
   finally{clearTimeout(deadline);init.signal?.removeEventListener('abort',abort)}
  };
  createAuth=opts=>createClient(projectURL,publishable,{global:{fetch:boundedFetch},auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,...opts}});
  const key='sb-'+new URL(projectURL).hostname.split('.')[0]+'-auth-token';
  try{
   const prior=JSON.parse(localStorage.getItem(key));
   if(prior?.provider_token||prior?.provider_refresh_token){
    delete prior.provider_token;delete prior.provider_refresh_token;localStorage.setItem(key,JSON.stringify(prior))
   }
  }catch{}
  client=createAuth();
  const code=new URL(location.href).searchParams.get('code');
  if(code){
   history.replaceState(null,'',location.pathname);
   const {error}=await client.auth.exchangeCodeForSession(code);
   if(error)notice='Посилання недійсне або застаріло. Спробуй ще раз у тому ж браузері.'
  }
  const {data,error}=await client.auth.getSession();if(error)throw error;
  const u=data.session?.user;
  client.auth.onAuthStateChange((event,session)=>{if(!booting&&!authPending&&event!=='INITIAL_SESSION'&&(session?.user?.id||'')!==userId)location.replace(location.pathname)});
  if(!u)return;
  userId=u.id;oldProfile=!u.email?.endsWith(playerDomain);loginName=playerName(u)||'Старий профіль';
  let prev;try{prev=JSON.parse(localStorage.getItem('go.save.'+userId))}catch{}
  cloud=mergeSave(prev||{},prev?{}:guestScores());
  await syncNow();
  setInterval(()=>{if(!document.hidden)syncNow()},25000);
  for(const e of ['online','focus'])window.addEventListener(e,()=>syncNow());
  window.addEventListener('storage',e=>{if(e.key==='go.save.'+userId&&e.newValue)try{cloud=mergeSave(cloud,JSON.parse(e.newValue));reflect()}catch{}})
 }catch{notice='Вхід недоступний. Перевір підключення до інтернету.'}
 finally{booting=false;account.disabled=false;reflect()}
}

function get(key,d=''){
 if(cloud&&syncedKey(key))return readProgress(key,d);
 if(key.startsWith('dnipro.equipped.')&&cloud)key=userId+'.'+key;
 try{return memory[key]??localStorage.getItem(key)??d}catch{return memory[key]??d}
}
function put(key,val){
 if(cloud&&syncedKey(key))return updateProgress(key,val);
 if(key.startsWith('dnipro.equipped.')&&cloud)key=userId+'.'+key;
 memory[key]=String(val);
 try{localStorage.setItem(key,memory[key])}catch{storageUnavailable()}
}
let tab='all',prefs=new Set(),current=null,frame=null,anchor=null,muted=get('gameon.sound',get('dnipro.sound','1'))==='0';
try{
 const likes=JSON.parse(get('gameon.likes','[]'));
 if(Array.isArray(likes))prefs=new Set(likes)
}catch{}
const difficulty=[{text:'Стоїть на місці'},{text:'Звичайна швидкість'},{text:'На 20% швидший за героя'}];
const levelKey=(g,n)=>n===2?g.score:g.score+'.'+n;
const points=(g,n)=>numberOf(Number(get(levelKey(g,n),0)));
const score=g=>String(Math.max(...[1,2,3].map(n=>points(g,n)))).padStart(2,'0');
function syncSound(){
 $('sound').innerHTML=ico(muted?'off':'on');$('sound').title=muted?'Увімкнути звук':'Вимкнути звук';$('sound').setAttribute('aria-label',$('sound').title);
}
$('sound').onclick=()=>{muted=!muted;syncSound();put('gameon.sound',+!muted);games.forEach(g=>put(g.audio,+!muted))};
syncSound();
