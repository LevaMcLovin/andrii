"use strict";

const $=id=>document.getElementById(id);
const ECONOMY=Object.freeze({chaseEvery:10,flightEvery:Object.freeze([20,100,250])});
const rewardDue=(score,step)=>Number.isSafeInteger(score)&&score>0&&score%step===0;
const rewardCount=(score,step)=>Math.floor(Math.max(0,score)/step);
// Slots 0 and 1 also identify the existing daily tasks in v23 saves.
const games=[{
 id:'mobilizitsiia',title:'Потужна мобілізіція',kind:'Аркада',players:'1 гравець',score:'dnipro.best',audio:'dnipro.sound',tags:'мобілізація змійка потужна мобілізиція',
 desc:'Наздоганяй утікачів на березі Дніпра. Оминай межі поля та власну колону.',
 rules:'Заповни все поле на рівні 1, щоб відкрити скін «Маша». Обери рівень перед першим рухом. На рівні 1 люди стоять на місці, на рівні 2 біжать зі звичною швидкістю, а на рівні 3 випереджають героя на 20%. Перехоплюй їх на поворотах. Люди з’являються по одному. Кожен, кого ти наздоженеш, одягне військову форму й піде за тобою. За це ти отримаєш одне очко. За кожні 10 очок за раунд отримуєш одну одиницю валюти свого рівня. Зіткнення з краєм поля або колоною завершує раунд.',
 keys:[['Рівень','1 2 3'],['Рух','W A S D'],['Пауза','P'],['Спочатку','R'],['Звук','M']],
 touch:'Веди пальцем по полю або натискай стрілки. Під час повороту телефона гра стає на паузу.',
 open:openChase
},{

 id:'airmail',title:'Дерусифікація',kind:'Аркада',players:'1 гравець',score:'night.best',audio:'night.sound',tags:'ніч москва лютий liutyi український дрон аркада політ знижено wb wildberries',
 desc:'Керуй дроном «Лютий» над нічною Москвою. Лети між вежами Wildberries і червоним пунктиром.',
 rules:'Після 5 секунд швидкість плавно зростає до 130% за хвилину. Одне натискання підкидає дрон «Лютий» угору. Між натисканнями він падає. Пролети крізь проміжок — дрон автоматично скине бомбу на вежу WB, а лічильник «Знижено» зросте на 1. Зачепиш пунктир — прилетить ракета. Удар об вежу або падіння теж завершують політ. За один політ отримуєш батончик за кожні 20 веж, монету за кожні 100 і діамант за кожні 250. Нагороди додаються. Рекорди 10 і 25 відкривають нові кольори дрона.',
 keys:[['Підкинути дрон','Пробіл W ↑'],['Пауза','P'],['Спочатку','R'],['Звук','M']],
 touch:'Торкайся ігрового поля для кожного підйому. Утримувати палець не потрібно.',
 open:openFlight
},{
 id:'beacons',title:'Маяки',kind:'Головоломка',players:'1 гравець',audio:'lm.beacons.sound',
 tags:'маяк логіка світло вогні острови головоломки щоденна без часу пазл beacons',
 desc:'Повертай плитки, щоб провести світло від маяка до кожного ліхтаря.',
 rules:'Світло йде від маяка в центрі. Повертай плитки за годинниковою стрілкою, щоб їхні доріжки збігалися. Засвіти всі клітинки. У кожній є хоча б одна доріжка. Таймера немає.',
 keys:[['Вибір плитки','← ↑ ↓ →'],['Поворот','Пробіл Enter'],['Скасувати хід','Z'],['Підказка','H'],['Звук','M']],
 touch:'Торкнися плитки для повороту. Щодня опівночі за Києвом з’являється нове поле. Прогрес зберігається в цьому браузері, окремо для кожного профілю. Баланс лишається без змін.',
 open:openBeacons
}];
const icons={
 spark:'<path d="m13 2 1.9 6.2L21 10l-6.1 1.9L13 18l-2-6.1L5 10l6-1.8zM5 15v6m-3-3h6"/>',
 bolt:'<path d="m14 2-11 12h7l-1 8 12-13h-8z"/>',
 flag:'<path d="M5 22V4c6-5 9 4 15 0v10c-6 4-9-5-15 0"/>',
 medal:'<path d="M8 12 4 3h5l3 7 3-7h5l-4 9"/><circle cx="12" cy="16" r="6"/><path d="M12 14v4"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',
 undo:'<path d="M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12h-4"/>',
 hint:'<path d="M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm1 3h4"/>',
 refresh:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/>',
 sliders:'<path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',

 goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 21 3m-3 0v3h3"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 heart:'<path d="M20.7 4.9C18.1 2.3 14 3 12 6.1 10 3 5.9 2.3 3.3 4.9c-2.7 2.7-2 6.3.2 8.5l8.5 8.1 8.5-8.1c2.2-2.2 2.9-5.8.2-8.5Z"/>',
 cup:'<path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2v2a6 6 0 0 0 6 6m10-8h4v2a6 6 0 0 1-6 6m-4 2v5m-5 1h10"/>',
 on:'<path d="M11 3 5.5 8H2v8h3.5l5.5 5zM15 8a6 6 0 0 1 0 8M18.5 4.5a10.5 10.5 0 0 1 0 15"/>',
 off:'<path d="M11 3 5.5 8H2v8h3.5l5.5 5zM16 9l6 6m-6 0 6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.5 5.5"/>',
 close:'<path d="M5 5 19 19M19 5 5 19"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9a2.6 2.6 0 1 1 3.9 2.3c-1.1.7-1.4 1.2-1.4 2.2M12 17v.1"/>',
 play:'<path d="M4 2a1.25 1.25 0 0 1 2-1l15 10a1.2 1.2 0 0 1 0 2L6 23a1.25 1.25 0 0 1-2-1z"/>',
 back:'<path d="M20 12H3m7-7-7 7 7 7"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
 person:'<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 6 0 0 1 14 0v2"/>',
 alien:'<path d="M5 3h2v2H5zm12 0h2v2h-2zM7 5h2v2H7zm8 0h2v2h-2zM5 7h14v2h2v2h2v7h-2v-4h-2v4H5v-4H3v4H1v-7h2V9h2zM5 18h3v2H4v-2zm11 0h4v2h-4z"/><path fill="#392a5a" d="M6 11h3v3H6zm9 0h3v3h-3z"/>'
};
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',ico(b.dataset.icon)));
const memory={};
const pop=$('pop');
function show(title,content){$('popTitle').textContent=title;$('details').innerHTML=content;if(!pop.open)pop.showModal();pop.scrollTop=0}
$('close').onclick=()=>pop.close();pop.onclick=e=>{if(e.target===pop){let r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()}};
