let officialRequest, visibleProfile;
const statNames={health:'Здоровье',mana:'Мана',energy:'Энергия',rage:'Ярость',strength:'Сила',agility:'Ловкость',intellect:'Интеллект',stamina:'Выносливость',spirit:'Дух',armor:'Броня','attack-power':'Сила атаки','spell-power':'Сила заклинаний','mana-regen':'Восполнение маны','critical-strike':'Критический удар',haste:'Скорость',dodge:'Уклонение',parry:'Парирование',block:'Блокирование','attack-speed':'Скорость атаки','attack-dps':'Урон в секунду'};
function showArmory(person){
 const root=document.getElementById('armory');
 const key=person?.key;
 if(person && visibleProfile===person && root.childElementCount && root.dataset.equipment===String(person.armory?.updated))return;
 root.dataset.equipment=String(person?.armory?.updated);
 visibleProfile=person;root.replaceChildren();root.hidden=!person;
 if(!person)return;
 function add(parent,tag,text,cls){
  const n=document.createElement(tag);if(cls)n.className=cls;
  n.textContent=text;parent.append(n);return n;
 }
 const bar=add(root,'div','','armbar');
 const info=add(bar,'span','Загружаем профиль Blizzard…');
 const url='https://worldofwarcraft.blizzard.com/ru-ru/forever/eu/armory/character/'+encodeURIComponent(key||person.name.toLowerCase().replaceAll(' ','-'));
 function link(to,label,addr){
  const a=add(to,'a',label+' ↗');a.href=addr;a.target='_blank';a.rel='noopener noreferrer';
 }

 const tabs=add(root,'div','','armtabs');
 const content=add(root,'div','','armcontent');content.hidden=true;
 const missing=()=>{if(person.link)link(bar,'Out of Games',person.link);info.textContent=person.level<10?'Blizzard показывает персонажей с 10-го уровня.':'Нет подтверждённых данных Blizzard для этого персонажа.'};
 if(!key){missing();return}
 if(!officialRequest)officialRequest=fetch('armory.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>{officialRequest=null;return {}});
 officialRequest.then(db=>{
  if(!bar.isConnected)return;
  const r=db[key],live=person.armory?.bySlot;
  const dt=t=>new Date(t).toLocaleDateString('ru-RU');
  if(live)link(bar,'WoW Forever Armory · '+dt(person.armory.updated),person.armory.link);
  if(!r){
   if(live){info.textContent=person.name;equipmentTab()}
   else missing();
   return;
  }
  person.verifiedUrl=url;
  link(bar,'Открыть в Blizzard',url);
  for(const id of ['player','source'])document.getElementById(id).href=url;
  const spec=r.specs.filter(b=>b.active!==false&&b.points>0).map(b=>b.name+' '+b.points).join(' / ');
  const fmt=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
  const st=r.stats;
  const honor=['Без ранга','Разведчик','Рубака','Сержант','Старший сержант','Высший сержант','Каменный страж','Кровавый страж','Легионер','Центурион','Защитник','Генерал-лейтенант','Генерал','Вождь','Верховный вождь'];
  const rank=r.rank==null?'—':r.rank===0?'0':r.rank+(honor[r.rank]?' · '+honor[r.rank]:'');
  info.textContent=['Blizzard · '+dt(r.updated),spec,r.title!==honor[r.rank]&&r.title,'Здоровье '+fmt(st.health),'Дух '+fmt(st.spirit),'PvP-ранг '+rank].filter(Boolean).join('   ·   ');
  function tab(title,draw){
   const b=add(tabs,'button',title);b.setAttribute('aria-expanded','false');
   b.onclick=()=>{
    const active=b.getAttribute('aria-expanded')==='true';
    for(const n of tabs.children)n.setAttribute('aria-expanded','false');
    content.replaceChildren();content.hidden=active;
    if(active)return;
    b.setAttribute('aria-expanded','true');draw();
   };
  }
  function card(parent,label,value){
   const box=add(parent,'div','','armcell');add(box,'small',label);return add(box,'b',value);
  }
  tab('Характеристики',()=>{
   add(content,'h3',person.name+' · '+r.race+' · '+r.level+' ур.');
   const grid=add(content,'div','','armgrid');
   for(const [id,title] of Object.entries(statNames))if(st[id]!=null)
    card(grid,title,fmt(st[id])+(['critical-strike','haste','dodge','parry','block'].includes(id)?' %':''));
   if(!Object.keys(st).length)add(content,'p','Blizzard не передал характеристики.');
  });
  tab('Таланты',()=>{
   if(!r.specs.length)add(content,'p','Нет данных о талантах.');
   const grid=add(content,'div','','armcols');
   for(const t of r.specs){
    const col=add(grid,'div','','armtree');
    add(col,'h3',t.name+' · '+fmt(t.points)+(t.active===false?' (неактивно)':''));
    for(const [name,n] of t.talents)add(add(col,'div',name,'armline'),'strong',fmt(n));
   }
  });
  tab('Репутация',()=>{
   link(content,'Репутация на '+(r.repUpdated?dt(r.repUpdated):'сайте Blizzard'),url+'/reputation');
   if(!r.reputation?.length)add(content,'p','Нет данных о репутации.');
   for(const [name,rows] of r.reputation||[]){
    if(!rows.length)continue;
    add(content,'h3',name);const group=add(content,'div','','armcols');
    for(const [faction,label,n,max] of rows){
     const box=card(group,faction,label+(n!=null&&max?' · '+fmt(n)+' / '+fmt(max):''));
     if(max&&n!=null){const meter=add(box.parentNode,'progress','');meter.max=max;meter.value=n;meter.setAttribute('aria-label',faction)}
    }
   }
  });
  tab('PvP и звания',()=>{
   const grid=add(content,'div','','armgrid');
   card(grid,'Активный титул в Blizzard',r.title||'Не указан');card(grid,'PvP-ранг',rank);card(grid,'Почётные победы',fmt(r.kills));
   link(content,'PvP в Blizzard',url+'/pvp');
   add(content,'p','Звание в гильдии — отдельная должность. В профиле Blizzard она не указана.');
   add(content,'a','Иерархия гильдии').href='ustav.html#ranks';
  });
  equipmentTab();
  function equipmentTab(){
   tab('Вещи в игре',()=>{
   add(content,'h3',live?'WoW Forever Armory · '+dt(person.armory.updated):'Экипировка в Blizzard · '+dt(r.updated));
   const grid=add(content,'div','','armcols');
   [...apiSlots,'SHIRT','TABARD'].forEach((slot,i)=>{
    const g=live?live.get(slot):r.gear[slot];if(!g)return;
    const label=slots[i]||(['Рубашка','Гербовая накидка'][i-17]);
    const box=card(grid,label,'');
    link(box,itemName(g[0],g[1]),'https://www.wowhead.com/forever/ru/item='+g[0]);
    box.classList.add(g[2]);
   });
   });
  }
 });
}
