'use strict';
const by=id=>document.getElementById(id);
const classes=['Танк','Хил','ДД','РДД'], symbols=['Т','+','Д','Р'],colors=['#86c6ff','#79ecc1','#ff9889','#ffcf70'];
const steps=[
[0,'Пул','Голову к дальней стене','Основной танк (МТ) ведёт Ониксию через центр и встаёт спиной к стене. Рейд даёт ему время закрепиться.',
'МТ, держи босса мордой от входа. Второй танк идёт сбоку и набирает угрозу.','Иди сбоку в радиусе лечения МТ. Не забегай за танком под дыхание.','Дождись разворота босса. Подходи к боку, не проходи под хвостом.','Не открывайся на бегу. Дай танку набрать угрозу.'],
[0,'Расстановка','Встаньте у бока','Спереди Ониксия дышит огнём, сзади бьёт хвостом. Отбросит в яйца — выведутся дракончики.',
'Держи направление. Не разворачивай морду к рейду.','Стой на фланге в стороне от яиц. Держи танка в поле зрения.','Бей в бок у задней лапы. Не заходи за хвост.','Оставайся на фланге, оставь запас до кладки.'],
[0,'Отбрасывание','Проверьте угрозу','После отбрасывания текущий танк теряет 25% угрозы. Второму танку важно быть следующим в списке.',
'После удара восстанови отрыв. Второй танк, оставайся выше ДД по угрозе.','Следи за здоровьем обоих танков после отбрасывания.','Если догоняешь танка по угрозе, останови атаки.','Придержи сильные заклинания, пока танк не вернёт отрыв.'],
[1,'Взлёт · 65%','Разойдитесь на две стороны','Заранее поделите рейд на левую и правую группы со своими хилами. Дракончики идут из боковых кладок.',
'Подхвати дракончиков на своей стороне, не заходя в кладку.','Сопровождай свою группу. Если малыши сели на тебя, неси их танку.','Дай танку собрать дракончиков, затем бей по площади.','Помоги залить первую волну после сбора. Затем вернись на Ониксию.'],
[1,'Подкрепление','Разведите двух стражей','Со входа выходят два крупных стража. Два танка забирают по одному и разводят их по разным сторонам.',
'Встречай своего стража у входа и уводи на назначенный фланг.','Следи за танком своей стороны. Держись вне радиуса взрыва.','Переключись на стража своей стороны. Следи за началом каста.','Держи босса в цели, помоги добить стражей по команде.'],
[1,'Взрывная волна','Выйдите из кругов','Как только страж начинает Blast Nova, отойди от него до взрыва. По заметкам Bulwark, на выход за 12 ярдов есть около 5 секунд.',
'Выйди из зоны каста и после взрыва снова подхвати стража.','Лечи с дистанции и следи, куда отходит танк.','Не доигрывай серию ударов. Отбеги, дождись взрыва и вернись.','Не стой у стражей, даже если бьёшь босса.'],
[1,'Огненный шар','Держите дистанцию','Огненный шар задевает соседей и может сбросить угрозу цели. Оставляйте около 8 ярдов между игроками.',
'Держи стража отдельно от второй группы.','Разойдись с другими хилами, сохрани дистанцию до своей группы.','После зачистки разойдитесь. Следи за новыми дракончиками.','Бей босса с расстояния, не стой вплотную к другим РДД.'],
[1,'Глубокое дыхание','Уходите поперёк полосы','Посмотри, куда направлена голова. Ониксия пролетит по прямой. Красная полоса — один из возможных маршрутов.',
'Выводи свою группу из линии дыхания, не беги вдоль неё.','Сначала выйди из полосы, затем долечи группу.','Бросай цель и уходи к ближайшему безопасному краю полосы.','Прерви каст и выйди вбок. Не пересекай огонь вслед за боссом.'],
[2,'Посадка · 40%','Стоп урон','Ониксия садится. Дайте основному танку вернуть контроль и развернуть босса к дальней стене.',
'МТ, верни босса к стене. Остальные танки подбирают дракончиков.','Подготовь лечение МТ. Не стой перед мордой.','Останови атаки. Возвращайся на фланг после разворота.','Не обновляй эффекты урона перед посадкой. Жди команды на атаку.'],
[2,'Страх','Прикройте танка','Снова стойте сбоку. Заранее договоритесь, кто защищает танка от страха. Если его развернёт, дыхание может попасть в рейд.',
'Проверь защиту от страха. После контроля верни голову к стене.','Жрец с «Защитой от страха» — прикрой МТ. Шаман в группе танка — поставь «Тотем трепета».','После страха проверь положение головы и хвоста до возобновления атак.','Шаман в группе МТ — проверь «Тотем трепета». Остальные следят за дракончиками.'],
[2,'Лава','Между трещинами','После страха из трещин вырывается лава. Сместитесь на цельный камень и восстановите позиции первой фазы.',
'Не поворачивай босса через рейд. Подбирай новых дракончиков, если это твоя задача.','Сначала выйди с трещины. Восстанови здоровье танка и группы.','Вернись к боку по цельному камню. Берегись хвоста.','Помоги убрать дракончиков по команде. Продолжай бить босса между волнами страха.']
];
const first=[0,3,8],roles=['tank','heal','dd','rdd'];
let angle=0,n=0,role=-1,timer;
const buttons=(host,labels,handler)=>labels.map((v,i)=>{
 const b=document.createElement('button');b.textContent=v;b.onclick=()=>handler(i);by(host).append(b);return b;
});
const tabs=[...by('tabs').children];
tabs.forEach((b,i)=>b.onclick=()=>go(first[i]));
const picks=buttons('roles',classes.map((s,i)=>symbols[i]+' · '+s),i=>{role=role===i?-1:i;draw()});
picks.forEach((b,i)=>b.style.setProperty('--tone',colors[i]));
const dots=buttons('dots',steps.map(()=>''),go);
dots.forEach((b,i)=>{b.title=(i+1)+' · '+steps[i][2];b.setAttribute('aria-label',b.title)});
const pos=(x,y)=>'translate('+x+'px,'+y+'px)';
const units=[0,0,1,1,2,2,3,3].map(i=>{
 const g=document.createElementNS('http://www.w3.org/2000/svg','g');
 g.innerHTML='<circle r="13" fill="'+colors[i]+'"/><text y="5">'+symbols[i]+'</text>';
 by('units').append(g);return g;
});
const ground=[[230,59],[154,103],[111,143],[121,213],[150,142],[155,178],[116,106],[115,178]];
const air=[[142,312],[318,312],[123,192],[337,192],[152,269],[308,269],[164,120],[296,120]];
const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'">'+t+'</text>';
const arrow=d=>'<path d="'+d+'" stroke="#71ffd2" fill="none" stroke-width="3" stroke-dasharray="6 4" marker-end="url(#arrow)"/>';
by('route').querySelector('button').onclick=()=>{stop();angle=angle===0?36:angle===36?-36:0;draw()};
const calls=['МТ к стене, остальные заходим по бокам. Ждём разворот!','От хвоста к задним лапам. До кладок не отходим!','Проверяем угрозу. Два танка сверху, остальные ниже!','Каждый на свою сторону. Собрали малых — теперь бьём по площади!','Танки на вход, по одному стражу к каждой стене!','Нова! Дальше 12 ярдов. Возвращаемся после взрыва!','Разрыв 8 ярдов. Не сводите круги!','Смотрим голову. Бросаем касты и уходим поперёк!','Кого выбрала — к МТ. Остальные освободите дорогу!','Защита на МТ, тотем в группе. Поднять рейд до рёва!','С трещин на камень. Проверяем голову, возвращаемся к боку!'];
function draw(){
 const [ph,cue,title,brief,...tasks]=steps[n];
 by('route').hidden=n!==7;
 document.querySelectorAll('.hp i').forEach((el,i)=>el.className=i===ph?'active':i<ph?'done':'');
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===ph));
 picks.forEach((b,i)=>b.setAttribute('aria-pressed',role===i));
 dots.forEach((b,i)=>{b.classList.toggle('past',i<n);if(i===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 by('cue').textContent=cue;by('count').textContent='Шаг '+(n+1)+' из '+steps.length;
 by('heading').textContent=title;by('brief').textContent=brief;
 by('task').style.setProperty('--tone',colors[role]||'#ffda92');
 by('task').innerHTML=role<0?'<strong>Команда РЛ</strong> · выбери роль для своей задачи<br>'+calls[n]:'<strong>'+classes[role]+'</strong><br>'+tasks[role];
 let loc=ph===1?air:ground,notes='',haz='',boss=[230,132];
 if(ph!==1){
  haz='<path d="M230 93L169 32H291Z M230 156L165 251Q230 284 295 251Z" fill="#ec493e66" stroke="#ff8471"/>';
  notes=label(293,71,'Огонь')+label(230,239,'Хвост');
  if(n===0){loc=[[230,59],[175,278],[170,365],[205,391],[168,311],[198,342],[239,368],[262,334]];notes+=arrow('M167 287Q97 219 151 113')+label(230,306,'По флангу')}
  if(n===2)notes+=label(230,101,'−25% угрозы');
  if(n===8)notes+=label(230,310,'СТОП УРОН');
  if(n===9)haz+='<circle cx="230" cy="59" r="21" fill="none" stroke="#78efbb" stroke-width="4"/>';
  if(n===10)haz+='<path d="M91 240l36 -7 14 -19 40 -8 19 14 46 -9 35 41 45 -13 52 28 M90 91l27 -6 22 12 4 25 36 17 26 -6 M144 226l25 34 -12 21 18 42 -21 44" fill="none" stroke="#ff9138" stroke-width="5"/>';
 }else{
  boss=[230,155];
  if(n===3){for(let x of [115,345])for(let y of [247,267,287])haz+='<circle cx="'+x+'" cy="'+y+'" r="7" fill="#b994fa"/>';notes=arrow('M86 305L122 310')+arrow('M374 305L338 310')+label(120,76,'Группы 1–4')+label(340,76,'Группы 5–8')+label(230,291,'Дракончики')}
  if(n===4||n===5){
   for(let x of [158,302]){
    if(n===5)haz+='<circle cx="'+x+'" cy="290" r="56" fill="#f5423270" stroke="#ff715c" stroke-width="2"/>';
    haz+='<path d="M'+x+' 273l15 17 -15 17 -15 -17Z" fill="#c44231" stroke="#ffcd9d" stroke-width="2"/>';
   }
   notes=label(230,384,n===4?'Стражи со входа':'Взрывная волна');
   if(n===4)notes+=arrow('M221 402L169 315')+arrow('M239 402L291 315');
   else{loc=[[197,345],[263,345],[119,166],[341,166],[161,216],[299,216],[162,108],[298,108]];notes+=arrow('M158 269V235')+arrow('M302 269V235')}
  }
  if(n===6)haz='<circle cx="164" cy="120" r="36" fill="#f48f4144" stroke="#ff9e4b" stroke-dasharray="4 4"/>';
  if(n===7){
   boss=[230,349];haz='<path d="M185 20H275V450H185Z" fill="#ff503c75" stroke="#ff806c" stroke-width="2"/>';
   notes=arrow('M217 210H139')+arrow('M243 210H321')+label(230,47,'Дыхание ↑');
   if(angle){
    haz='<g transform="rotate('+angle+' 230 225)">'+haz+'</g>';
    loc=[[235,333],[267,302],[122,190],[337,239],[157,210],[320,290],[170,129],[215,94]];
    if(angle<0)loc=loc.map(([x,y])=>[460-x,y]);
    notes='<g transform="rotate('+angle+' 230 225)">'+arrow('M217 226H139')+arrow('M243 226H321')+'</g>'+label(230,56,angle>0?'Дыхание ↗':'Дыхание ↖');
   }
  }
 }
 const dragon=by('boss');
 by('route').firstElementChild.textContent='Сменить направление '+(angle===0?'↗':angle>0?'↖':'↑');
 const tilt=n===7?angle:0;
 const spot=y=>'translate(230px,225px) rotate('+tilt+'deg) translateY('+(y-225)+'px)';
 dragon.style.transform=n===7?spot(349):pos(...boss);
 dragon.getAnimations().filter(a=>a.id==='flight').forEach(a=>a.cancel());
 if(n===7&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  dragon.animate([{transform:spot(349)},{transform:spot(123)}],{delay:2000,duration:1900,fill:'forwards',id:'flight'});
 }
 by('hazard').innerHTML=haz;by('notes').innerHTML=notes;
 units.forEach((g,i)=>{g.style.transform=pos(...loc[i]);g.style.opacity=role<0||role===Math.floor(i/2)?1:.38});
 by('prev').disabled=n===0;by('next').disabled=n===steps.length-1;
 by('play').textContent=timer?'Ⅱ Пауза':n===0?'▶ Весь бой':n===steps.length-1?'↻ Сначала':'▶ Продолжить';
 by('share').href='#'+(n+1)+(role<0?'':'-'+roles[role]);
 by('desc').textContent=title+'. '+brief+(role>=0?' '+tasks[role]:'');
}
function stop(){clearInterval(timer);timer=null}
function go(i){stop();n=i;draw()}
function read(){if(location.hash&&!/^#\d+(-[a-z]+)?$/.test(location.hash)){stop();draw();return}const [val,r]=location.hash.slice(1).split('-');role=roles.indexOf(r);go(steps[+val-1]?+val-1:0);if(val)by('tabs').scrollIntoView()}
by('prev').onclick=()=>go(Math.max(0,n-1));by('next').onclick=()=>go(Math.min(steps.length-1,n+1));
by('share').onclick=async e=>{
 if(!navigator.clipboard)return;
 e.preventDefault();
 try{await navigator.clipboard.writeText(by('share').href);by('share').textContent='Ссылка скопирована';setTimeout(()=>by('share').textContent='Ссылка на этот шаг',2300)}
 catch{location.hash=by('share').hash}
};
by('play').onclick=()=>{
 if(timer){stop();draw();return}
 if(matchMedia('(max-width:780px)').matches)document.querySelector('.stage').scrollIntoView({block:'start'});
 if(n===steps.length-1)n=0;
 timer=setInterval(()=>{n++;if(n===steps.length-1)stop();draw()},6500);draw();
};
document.querySelectorAll('article a[href^="#"]').forEach(a=>a.onclick=()=>{if(a.hash===location.hash)read()});
window.addEventListener('hashchange',read);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();draw()}});
read();
