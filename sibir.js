

const el=id=>document.getElementById(id);
let cls=data[0],build=cls.builds[0],highlight='';
function choices(id,options,current,action){
 const target=el(id);target.replaceChildren();
 for(const opt of options){
  const button=document.createElement('button');
  button.textContent=opt.name||opt;
  if(opt.icon){const pic=new Image();pic.src=opt.icon;button.prepend(pic)}
  button.setAttribute('aria-pressed',String(opt===current));
  button.onclick=()=>{highlight='';action(opt);render()};
  target.append(button);
 }
}
function itemGS(g,c=cls){
 if(!g)return '';
 const n=g[5]??pointmap[g[3]]?.[Number(c.slug==='hunter')]??catalogs[slotIndex(g)]?.get(g[3])?.pts[Number(c.slug==='hunter')];
 if(!Number.isFinite(n))return '';
 return Number(n.toFixed(1)).toLocaleString('ru-RU')+' ГС'
}
function gsTag(g,c=cls){
 const tag=document.createElement('span');tag.className='itemGS';tag.textContent=itemGS(g,c);return tag
}
function item([slot,ru,en,id,q,points]){
 const a=document.createElement('a');
 a.className='item'+(id===highlight?' found':'');
 a.href='https://www.wowhead.com/forever/ru/item='+id;a.target='_blank';a.rel='noopener';
 a.title=en+' · '+id+' · Wowhead';
 a.style.setProperty('--q',['#999','#eee','#84e893','#73bcff','#d09bff','#ffad54'][q]);
 if(build.parts?.includes(slot))a.classList.add('part');const image=new Image();image.referrerPolicy="no-referrer";image.onerror=()=>{image.onerror=null;image.src=cls.icon};image.src=images[id]||gearIcon(id)||cls.icon;image.alt='';
 const text=document.createElement('span'),label=document.createElement('small');
 label.textContent=slot;label.append(' · ',gsTag([slot,ru,en,id,q,points]));text.append(label,ru);a.append(image,text);return a;
}
let member=null;
const sortedRoster=[...members].sort((a,b)=>(b.latest?.gs??-1)-(a.latest?.gs??-1)||a.name.localeCompare(b.name,'ru'));
function populate(){
 const list=el('members'),filter=norm(el('filter').value);
 list.replaceChildren(new Option('Гильдия · '+members.length+'   /   Выбери своего персонажа…',''));
 for(const p of sortedRoster){
  const c=data.find(d=>d.slug===p.slug);
  const text=[p.name,c.name,p.spec&&('На рейд · '+p.spec),p.role,p.latest?.level||p.level,(p.latest?.gs??'—')+' ГС'].filter(Boolean).join(' · ');
  if(norm(text).includes(filter))list.add(new Option(text,p.name));
 }
 list.value=member?.name||'';
 if(list.selectedIndex<0)list.selectedIndex=0;
}
function chooseMember(p,preferred){
 member=p;highlight='';
 if(member){
  cls=data.find(c=>c.slug===p.slug);
  build=preferred||cls.builds.find(b=>b.spec===p.spec&&b.phase==='Пререйд')||cls.builds.find(b=>b.spec===p.spec)||cls.builds.find(b=>b.role===p.role)||cls.builds[0];
 }
 el('filter').value='';populate();render();
}
el('members').onchange=e=>chooseMember(members.find(p=>p.name===e.target.value));
el('filter').oninput=populate;
el('filter').onkeydown=e=>{
 if(e.key==='Enter'&&el('members').options.length>1)chooseMember(members.find(p=>p.name===el('members').options[1].value));
 if(e.key==='Escape'){el('filter').value='';populate()}
};
function difference(n){return (n>0?'+':'')+n}
function targetPoints(g){return pointmap[g[3]][cls.slug==='hunter'?1:0]}
function pairGear(worn,target){
 const pairs=[];
 const unused=new Set(worn);
 const key=g=>g[0]==='Реликвия'?'Дальний бой':g[0];
 const add=(name,from,to)=>{
  from.forEach(g=>unused.delete(g));
  const delta=to.reduce((s,a)=>s+targetPoints(a),0)-from.reduce((s,a)=>s+a[5],0);
  const same=from.map(g=>g[3]).sort().join('/')===to.map(g=>g[3]).sort().join('/');
  pairs.push({name,from,to,same,delta:Math.round(delta*10)/10});
 };
 const hands=g=>['Двуручное','Правая рука','Левая рука'].includes(g[0]);
 const combined=[...worn,...target].some(g=>g[0]==='Двуручное');
 if(combined)add('Оружие',worn.filter(hands),target.filter(hands));
 for(const label of ['Кольцо','Аксессуар']){
  const group=g=>g[0].startsWith(label);
  const remaining=target.filter(group);
  for(const g of [...remaining]){
   const match=[...unused].find(a=>group(a)&&a[3]===g[3]);
   if(match){add(label,[match],[g]);remaining.splice(remaining.indexOf(g),1)}
  }
  const old=[...unused].filter(group).sort((a,b)=>a[5]-b[5]);
  remaining.sort((a,b)=>targetPoints(a)-targetPoints(b));
  remaining.forEach((g,i)=>add(label,old[i]?[old[i]]:[],[g]));
 }
 for(const g of target){
  if((combined&&hands(g))||/^(Кольцо|Аксессуар)/.test(key(g)))continue;
  const prev=[...unused].find(a=>key(a)===key(g));
  add(key(g),prev?[prev]:[],[g]);
 }
 for(const g of unused)add(g[0],[g],[]);
 return pairs.sort((a,b)=>Number(a.same)-Number(b.same)||b.delta-a.delta)
}
function memberPanel(){
 showArmory(member);
 
 document.body.classList.toggle('picked',!!member);
 el('members').value=member?.name||'';


 el('status').textContent='';
 document.querySelector('.change')?.remove();
 document.body.classList.toggle('comparing',!!member?.latest);
 el('classes').hidden=false;
 document.querySelector('.board').hidden=false;
 if(!member){populate();return}
 const snapshot=member.latest;
 const picture=member;
 el('heading').textContent=cls.name+' · '+(snapshot?.level||member.level)+' ур.';
 el('player').href=el('source').href=snapshot?.link||member.link;
 el('player').textContent=member.name+' · '+member.race+' ↗';
 el('art').src=picture.art||cls.icon;
 el('art').alt=member.name;
 el('bounds').style.setProperty('--ratio',picture.ratio||1);
 Object.assign(el('art').style,{width:(picture.width||100)+'%',left:(picture.offsetX||0)+'%',top:(picture.offsetY||0)+'%'});
 const who=member.name+' · '+cls.name;
 if(!snapshot){
  el('status').textContent=who+' · Нет данных об экипировке и ГС.';
  el('status').textContent+=' Ниже показан выбранный комплект.';
  el('heading').textContent=cls.name+' · '+build.spec;
  return;
 }
 const current=snapshot.gear;
 const date=snapshot.date.split('-').reverse().join('.');
 const origin=member;const role=origin?.role==='Уточнить'?'':origin?.role;
 const lines=[who,member.spec&&('На рейд · '+member.spec),role,(member.preview?'Локальный комплект · ':member.stamp?'Изменено вручную · ':'Профиль от ')+date,'ГС ≈ '+snapshot.gs];
 if(!member.spec)lines.push('Специализацию выбери вручную');
 
 
 el('status').textContent=lines.filter(Boolean).join('   ·   ');
 equipCompare(snapshot);
}
const weaponTypes={"647": "Меч", "19107": "Арбалет", "11684": "Дробящее", "19321": "Щит", "18323": "Лук", "1169": "Щит", "22384": "Дробящее", "278666": "Лук", "18717": "Дробящее", "272436": "Манускрипт", "278551": "Дробящее", "279262": "Щит", "279248": "Манускрипт", "2243": "Дробящее", "23203": "Манускрипт", "871": "Топор", "22332": "Меч", "12602": "Щит", "272435": "Манускрипт", "250619": "Древковое", "13285": "Топор", "12590": "Кинжал", "18392": "Кинжал", "1728": "Меч", "2100": "Огнестрельное", "812": "Посох", "22254": "Жезл", "13360": "Кинжал", "15805": "Предмет в левой руке", "13937": "Посох", "13396": "Жезл", "18372": "Кинжал", "18316": "Предмет в левой руке", "228166": "Посох", "278226": "Жезл", "20220": "Посох", "23199": "Тотем", "272683": "Кинжал", "278658": "Щит", "19323": "Дробящее", "272432": "Тотем", "19312": "Предмет в левой руке", "249398": "Тотем", "22383": "Меч", "19315": "Предмет в левой руке", "13938": "Жезл", "17067": "Предмет в левой руке", "944": "Посох", "22335": "Посох", "19108": "Жезл", "13964": "Кинжал", "22253": "Предмет в левой руке", "18534": "Посох", "280082": "Посох", "272430": "Идол", "18531": "Дробящее", "23198": "Идол", "220606": "Идол", "278477": "Посох", "272429": "Идол", "266153": "Посох", "279250": "Идол", "278228": "Древковое", "22329": "Предмет в левой руке", "22408": "Жезл", "2244": "Меч", "280012": "Меч", "13380": "Огнестрельное", "1263": "Топор", "279910": "Древковое", "280056": "Топор", "23201": "Манускрипт", "18737": "Топор", "18696": "Щит", "280022": "Меч", "18352": "Щит", "13161": "Посох", "13534": "Жезл", "12583": "Древковое", "19103": "Топор", "280021": "Кинжал", "13348": "Меч", "18680": "Лук", "13015": "Топор", "16998": "Щит", "22400": "Манускрипт", "22395": "Тотем", "17745": "Жезл", "811": "Топор", "280020": "Огнестрельное", "18388": "Арбалет", "18420": "Дробящее", "276735": "Жезл", "13036": "Меч", "274383": "Кинжал", "13040": "Арбалет", "15418": "Дробящее", "17705": "Меч", "10823": "Меч", "19114": "Лук", "15220": "Меч", "13205": "Щит", "20556": "Посох", "20035": "Кинжал", "7514": "Жезл", "13056": "Древковое", "263411": "Идол", "11809": "Древковое", "17743": "Посох", "11932": "Посох", "13059": "Древковое", "286408": "Меч", "22401": "Манускрипт", "6802": "Меч", "7726": "Щит", "274160": "Метательное", "9400": "Лук", "273037": "Древковое", "19106": "Древковое", "279844": "Посох", "263412": "Тотем", "22208": "Дробящее", "287034": "Кинжал", "221344": "Предмет в левой руке", "287036": "Жезл", "16886": "Меч", "6633": "Меч", "4576": "Лук", "12621": "Топор", "270106": "Метательное", "9416": "Древковое", "22397": "Идол", "9477": "Посох", "281588": "Древковое", "277246": "Меч", "7683": "Кистевое оружие", "273029": "Огнестрельное", "10805": "Топор", "18498": "Топор", "2815": "Топор", "1979": "Щит", "274606": "Посох", "274655": "Жезл", "10844": "Посох", "19118": "Жезл", "271766": "Дробящее", "9413": "Дробящее", "270018": "Дробящее", "281586": "Дробящее", "7685": "Предмет в левой руке", "287025": "Посох", "20082": "Жезл", "11817": "Меч", "12535": "Меч", "1602": "Топор", "287066": "Метательное", "8190": "Меч", "274643": "Метательное", "280604": "Дробящее", "9475": "Древковое", "270108": "Дробящее", "274601": "Древковое", "274084": "Огнестрельное", "20083": "Древковое", "866": "Посох", "15275": "Посох", "6505": "Посох", "12984": "Жезл", "1992": "Предмет в левой руке", "15280": "Жезл", "9449": "Дробящее", "13020": "Лук", "275001": "Меч", "13022": "Лук", "17719": "Меч", "279885": "Дробящее", "7723": "Дробящее", "281648": "Дробящее", "9425": "Топор", "279480": "Дробящее", "13018": "Топор", "1522": "Древковое", "274293": "Арбалет", "279474": "Кинжал", "17752": "Кинжал", "17753": "Лук", "15260": "Дробящее", "7721": "Дробящее", "6803": "Предмет в левой руке", "273043": "Жезл", "274647": "Кинжал", "3430": "Огнестрельное", "286430": "Дробящее", "273052": "Предмет в левой руке", "274425": "Жезл", "277256": "Жезл", "286996": "Меч", "6694": "Щит", "9520": "Кинжал", "273843": "Лук", "17686": "Лук", "280805": "Кинжал", "6220": "Кинжал", "6469": "Лук", "279887": "Топор", "274604": "Огнестрельное", "6692": "Топор", "6725": "Щит", "274608": "Щит", "251533": "Топор", "251485": "Кинжал", "3078": "Лук", "7713": "Посох", "7001": "Жезл", "15444": "Посох", "273040": "Посох", "6729": "Жезл", "6806": "Жезл", "10766": "Жезл", "6738": "Топор", "3463": "Метательное", "10767": "Щит", "274292": "Метательное", "279886": "Меч", "15108": "Предмет в левой руке"};
function handSlots(gear){
 const two=gear.find(g=>g[0]==='Двуручное');
 return [two||gear.find(g=>g[0]==='Правая рука'),two?null:gear.find(g=>g[0]==='Левая рука'),gear.find(g=>['Реликвия','Дальний бой'].includes(g[0]))]
}
function handTitle(index,g){
 if(index<2)return ['Правая рука','Левая рука'][index];
 return weaponTypes[g?.[3]]||'Дальний бой'
}
function handName(g){
 if(g===null)return 'Занята двуручным оружием';
 if(!g)return 'Нет в профиле';
 const type=weaponTypes[g[3]];
 return (g[0]==='Двуручное'?'Двуручное · ':'')+(type?type+' · ':'')+g[1];
}
function handView(snapshot,pairs){
 const goal=handSlots(build.gear);
 const worn=snapshot?handSlots(snapshot.gear):[];
 const both=pairs.find(p=>p.name==='Оружие');
 const cards=goal.map((g,i)=>{
  const title=handTitle(i,g);
  const a=worn[i];
  const same=snapshot&&(g?.[3]===a?.[3])&&(g!==null||both?.same);
  const card=document.createElement('div');
  card.className='equip hand'+(same?' done':'');
  const top=document.createElement('div');top.className='equiphead';
  const heading=document.createElement('span');heading.textContent=title;top.append(heading);card.append(top);
  if(snapshot){
   const badge=document.createElement('b');
   const pair=i<2&&both?both:pairs.find(p=>p.to.includes(g));
   const delta=pair?.delta??0;
   badge.className=same||delta>0?'gain':'neutral';
   badge.textContent=same?'✓ Надето':both&&i===1?'':(both&&i===0?'Обе руки  ':'')+difference(delta).replace('.',',')+' ГС';
   top.append(badge);
  }
  function line(entry,kind){
   const row=document.createElement('div');row.className='piece '+kind;
   if(entry){
    const link=item(entry);link.className='gearlink'+(entry[3]===highlight?' found':'');
    link.querySelector('span').textContent=i===2&&weaponTypes[entry[3]]===title?entry[1]:handName(entry);
    link.append(gsTag(entry));row.append(link)
   }else row.textContent=handName(entry);
   card.append(row)
  }
  if(snapshot&&!same)line(a,'worn');
  line(g,'goal');
  return card;
 });
 el('weapons').replaceChildren(...cards)
}

function equipCompare(snapshot){
 const pairs=pairGear(snapshot.gear,build.gear);
 const same=pairs.filter(p=>p.same).length;
 const delta=Number(build.gs)-snapshot.gs;
 const gain=delta>0?'gain':'neutral';
 el('total').textContent=snapshot.gs+' → '+build.gs;
 const diff=document.createElement('span');
 diff.className='change '+gain;
 diff.textContent=difference(delta)+' ГС   ·   Совпало '+same+' из '+pairs.length;
 document.querySelector('.score').append(diff);
 function card(pair){
  const node=document.createElement('div');
  node.className='equip'+(pair.same?' done':'');
  const top=document.createElement('div');top.className='equiphead';
  const label=document.createElement('span');label.textContent=pair.to.length===1?pair.to[0][0]:pair.name;
  if(pair.name==='Оружие')label.textContent='Оружие';
  const mark=document.createElement('b');
  mark.textContent=pair.same?'✓ Надето':difference(pair.delta).replace('.',',')+' ГС';
  mark.className=pair.same||pair.delta>0?'gain':'neutral';
  top.append(label,mark);node.append(top);
  function line(gear,kind){
   const line=document.createElement('div');line.className='piece '+kind;
   if(!gear.length)line.textContent='Нет в профиле';
   for(const g of gear){
    const link=item(g);
    link.className='gearlink'+(g[3]===highlight?' found':'');
    link.querySelector('small').remove();link.append(gsTag(g));
    link.title=g[1]+' · '+g[2]+' · '+g[3];
    line.append(link);
   }
   node.append(line)
  }
  if(!pair.same)line(pair.from,'worn');
  line(pair.to,'goal');
  return node
 }
 const left=['Голова','Шея','Плечи','Спина','Грудь','Запястья','Кисти рук'];
 const right=['Пояс','Ноги','Ступни','Кольцо 1','Кольцо 2','Аксессуар 1','Аксессуар 2'];
 const remaining=new Set(pairs);
 for(const [id,slots] of [['left',left],['right',right]]){
  el(id).replaceChildren(...slots.map(slot=>{
   const p=pairs.find(p=>p.to.some(g=>g[0]===slot));
   remaining.delete(p);return card(p)
  }))
 }
 handView(snapshot,pairs);
 el('info').textContent='Сверху — надетая вещь, ниже — цель. Зелёная галочка означает совпадение. Изменение ГС рассчитано для всего слота.';
}

function render(){
 if(raidPage)return;
 if(kit.open)kit.close();
 const chooseSpec=(s)=>cls.builds.find(b=>b.spec===s&&b.phase===build.phase&&b.variant===build.variant)||cls.builds.find(b=>b.spec===s&&b.phase===build.phase)||cls.builds.find(b=>b.spec===s);
 choices('classes',data,cls,c=>{member=null;cls=c;build=chooseSpec(c.builds[0].spec)});
 const specs=[...new Set(cls.builds.map(b=>b.spec))];
 choices('specs',specs,build.spec,s=>build=chooseSpec(s));
 [...el('specs').children].forEach((btn,i)=>{
  const role=document.createElement('small');role.textContent=chooseSpec(specs[i]).role;btn.append(role);
  const original=btn.onclick;
  btn.onclick=()=>{if(!kit.open)return original();el('kSpec').value=specs[i];el('kSpec').onchange()};
 });
 const group=cls.builds.filter(b=>b.spec===build.spec);
 choices('phases',['Пререйд','Рейд','T0','T0.5','T1 · крафт','T1 · рейд','PvP · синий','PvP · эпик'].filter(phase=>group.some(b=>b.phase===phase)),build.phase,p=>build=group.find(b=>b.phase===p));
 for(const btn of el('phases').children)if(btn.textContent.startsWith('PvP'))btn.classList.add('pvp');
 if(member){
  const tab=document.createElement('button');tab.id='raidTab';tab.textContent='Указать свой шмот';tab.title='Выбери спек и укажи вещи, которые наденешь на рейд';tab.disabled=loading;
  tab.setAttribute('aria-pressed','false');tab.onclick=()=>{if(!kit.open)editKit()};
  el('phases').append(tab);
 }
 const variants=group.filter(b=>b.phase===build.phase);
 const host=el('variants');host.replaceChildren();
 if(build.setName){
  const name=document.createElement('span');name.textContent=build.setName;host.append(name);
  if(variants.length>1){
   const select=document.createElement('select');select.setAttribute('aria-label','Крафтовые части T1');
   for(const v of variants)select.add(new Option(v.variant+' · '+v.gs+' ГС',v.variant,false,v===build));
   select.onchange=()=>{highlight='';build=variants[select.selectedIndex];render()};host.append(select);
  }
 }else choices('variants',variants.length>1?variants.map(b=>b.variant):[],build.variant,v=>build=variants.find(b=>b.variant===v));
 el('note').textContent=cls.name==='Паладин'&&build.spec==='Защита'?'В таблице для защиты нет отдельного PvP-сета. Синие и эпические комплекты есть у Света и Воздаяния.':'';
 el('guide').textContent=build.setName?'Гайд по специализации ↗':'Гайд Wowhead ↗';
 el('heading').textContent=cls.name+' · '+build.spec;
 el('total').textContent=build.gs;
 el('guide').href=build.link;
 const neutral=cls.slug==='warlock'?members.find(m=>m.slug==='warlock'&&m.name==='Undead Warlockz'&&m.art):null;
 const p=neutral||cls.player;
 el('player').href=p.link;el('source').href=p.link;
 el('player').textContent=p.name+' · '+p.race+' ↗';
 el('player').title='С И Б И Р Ь · На персонаже видна его экипировка из оружейной';
 el('bounds').style.setProperty('--ratio',p.ratio);
 const art=el('art');
 art.alt=p.name+' · '+cls.name;art.src=neutral?.art||cls.art;
 art.style.width=p.width+'%';art.style.left=p.offsetX+'%';art.style.top=p.offsetY+'%';
 const left=['Голова','Шея','Плечи','Спина','Грудь','Запястья','Кисти рук'];
 const right=['Пояс','Ноги','Ступни','Кольцо 1','Кольцо 2','Аксессуар 1','Аксессуар 2'];
 for(const [id,list] of [['left',left],['right',right]])el(id).replaceChildren(...list.map(s=>item(build.gear.find(g=>g[0]===s))));
 handView(null,[]);
 el('info').textContent=build.gear.length+' вещей  ·  '+build.phase+'  ·  '+(build.variant==='Подбор по слотам'?'Пример из вариантов гайда':build.variant);
 if(build.parts){
  const rest=8-build.parts.length;
  el('info').textContent='◆ '+build.parts.length+' ч. сета'+(rest?' + '+rest+' ч. T0.5':'')+'   ·   Остальные вещи из сборки «'+build.base+'»'+(build.parts.length===2?'   ·   Для второй крафтовой вещи нужен Rousing Seed Pod':'');
 }
 memberPanel();
 history.replaceState(null,'',location.pathname+(member?'?player='+encodeURIComponent(member.name):'')+'#'+[data.indexOf(cls),cls.builds.indexOf(build)].join('-'));
}
const [a,b]=location.hash.slice(1).split('-').map(Number);
if(data[a]?.builds[b]){
 cls=data[a];build=cls.builds[b];
 
}
populate();
function norm(s){return s.toLowerCase().replaceAll('ё','е')}
function showBuilds(id){
 const value=norm(el('query').value.trim()),hits=el('hits');hits.replaceChildren();
 if(!value)return;const back=document.createElement('button');back.textContent='← К предметам';back.onclick=showCatalogue;hits.append(back);
 for(const c of data)for(const b of c.builds){
  const match=b.gear.find(g=>g[3]===id);
  if(!match)continue;
  const btn=document.createElement('button'),meta=document.createElement('small');
  meta.textContent=[c.name,b.spec,b.phase,b.variant].join(' · ');
  btn.append(match[1],meta);btn.onclick=()=>{if(member&&member.slug!==c.slug)member=null;cls=c;build=b;highlight=match[3];hits.replaceChildren();el('query').value='';render();document.querySelector('.found')?.scrollIntoView({block:'nearest'})};hits.append(btn);
 }
 if(!hits.children.length)hits.textContent='В готовых сборках совпадений нет';
};
el('query').onkeydown=e=>{if(e.key==='Enter')el('hits').querySelector('button')?.click();if(e.key==='Escape')el('hits').replaceChildren()};
document.addEventListener('click',e=>{if(!e.composedPath().includes(el('searchbox')))el('hits').replaceChildren()});

const raidPage=document.documentElement.classList.contains('raid-page');
if(raidPage){
 document.title='Ониксия · Готовность рейда · Сибирь';
 document.querySelector('.menu [aria-current]').removeAttribute('aria-current');
 document.querySelector('.menu a[href*="view=raid"]').setAttribute('aria-current','page');
}
const plan=[['Танки',3,'#87baff'],['Хилы',10,'#7adbb6'],['ДД + РДД',27,'#f1bc78']];
let raidView='planned';let raidFilter='Все 60';
const raidPool=(view=raidView)=>members.map((entry,i)=>{
 const p=view==='game'?baseProfiles[i]:entry;
 const c=data.find(d=>d.slug===p.slug),a=p.latest;
 const ref=c.builds.filter(b=>b.spec===p.spec&&b.phase==='Пререйд').sort((x,y)=>y.gs-x.gs)[0];
 const role=p.role,group=role==='Танк'?0:role==='Хил'?1:2;
 const noShield=group===0&&p.slug!=='druid'&&!a?.gear.some(g=>g[0]==='Левая рука'&&weaponTypes[g[3]]==='Щит');
 const check=p.gearUnverified?'Хил-шмот':noShield?'Щит / роль':role!==ref?.role?'Роль':'';
 return {p:entry,c,a:p.latest,ref,role,group,check,level:p.armory?.level??p.level};
});
const pool=[];
function raidButton(parent,title,key,tone){
 const btn=document.createElement('button');btn.textContent=title;
 btn.setAttribute('aria-pressed',String(raidFilter===key));
 if(tone)btn.style.setProperty('--tone',tone);
 btn.onclick=()=>{raidFilter=raidFilter===key?'Все 60':key;drawRaid()};
 parent.append(btn);return btn;
}
function showGuildEstimate(limit){
 const rows=raidPool('planned');
 const eligible=rows.filter(r=>r.level===60&&!r.check&&r.ref&&Number.isFinite(r.a?.gs)&&r.a.gs>=Math.ceil(Number(r.ref.gs)*limit/100));
 const count=plan.reduce((sum,[,cap],i)=>sum+Math.min(cap,eligible.filter(r=>r.group===i).length),0);
 const percent=count*100/40;
 el('onyOpen').textContent='Ониксия · Готовность '+count+'/40 · '+percent.toLocaleString('ru')+'%  ›';
 el('onyOpen').title='Расчёт по комплектам из вкладки «Указать свой шмот»';
 el('onyOpen').style.setProperty('--pct',percent+'%');
 el('onyOpen').dataset.source='planned';
}
function drawRaid(){
 pool.splice(0,pool.length,...raidPool());
 const planned=raidView==='planned';
 const equipped=members.filter(p=>p.latest?.gear?.length).length;
 el('planView').textContent='Рейдовые комплекты · '+equipped+' / '+members.length;
 el('planView').setAttribute('aria-pressed',String(planned));
 el('gameView').setAttribute('aria-pressed',String(!planned));
 el('oMethod').textContent=planned?'Готовность гильдии считаем по комплектам из вкладки «Указать свой шмот». Изначально берём вещи из игры. Изменённые комплекты заменяют их только в рейдовом составе.':'Здесь только выгрузка из игры. Изменения рейдовых комплектов в неё не попадают.';
 const limit=Number(el('oLimit').value);
 const rows=pool,sixty=rows.filter(r=>r.level===60);
 const ready=sixty.filter(r=>!r.check&&r.ref&&Number.isFinite(r.a?.gs)&&r.a.gs>=Math.ceil(Number(r.ref.gs)*limit/100));
 const roles=['Танк','Хил','ДД','РДД'];
 const byRole=sixty.filter(r=>roles.includes(r.role));
 const counts=plan.map((_,i)=>ready.filter(r=>r.group===i).length);
 const total=plan.reduce((n,[,cap],i)=>n+Math.min(counts[i],cap),0);
 const percent=total*100/40;
 showGuildEstimate(limit);
 el('oCount').textContent=(planned?'На рейд · ':'Из игры · ')+total+' / 40  ·  '+percent.toLocaleString('ru')+'%  ·  до цели '+(40-total);
 el('oCards').replaceChildren();el('oBar').replaceChildren();
 plan.forEach(([name,cap,color],i)=>{
  const n=counts[i],btn=raidButton(el('oCards'),'',name,color);
  const title=document.createElement('b'),sub=document.createElement('small');
  title.textContent=name+'  '+n+' / '+cap;
  const assigned=byRole.filter(r=>r.group===i);
  sub.textContent='60 ур. · '+assigned.length+' / '+cap+' · не хватает '+Math.max(0,cap-assigned.length);
  btn.append(title,n>cap?'Запас по ГС '+(n-cap):'До цели по ГС · '+(cap-n),sub);
  if(i===2){const split=document.createElement('small');split.textContent='По ГС · ДД '+ready.filter(r=>r.role==='ДД').length+' · РДД '+ready.filter(r=>r.role==='РДД').length;btn.append(split)}
  for(let j=0;j<cap;j++){const bar=document.createElement('i');if(j<n)bar.style.background=color;el('oBar').append(bar)}
 });
 el('oFilters').replaceChildren();
 function matchRole(r,key){
  if(key==='Вся ги')return true;if(key==='1–39')return r.level<40;if(key==='40–59')return r.level>=40&&r.level<60;
  if(r.level!==60)return false;
  if(key==='Все 60')return true;
  if(key==='Без роли'||key==='Смешанные')return !roles.includes(r.role);
  const idx=plan.findIndex(([name])=>name===key);
  return idx>=0?roles.includes(r.role)&&r.group===idx:r.role===key;
 }
 for(const key of ['Вся ги','Все 60','ДД','РДД',planned?'Без роли':'Смешанные','40–59','1–39']){
  raidButton(el('oFilters'),key+' · '+rows.filter(r=>matchRole(r,key)).length,key);
 }
 const term=norm(el('oName').value.trim());
 const filtered=rows.filter(r=>norm(r.p.name+' '+r.c.name).includes(term)&&matchRole(r,raidFilter))
 .sort((a,b)=>b.level-a.level||a.p.name.localeCompare(b.p.name,'ru'));
 el('oLegend').textContent=raidFilter+' · '+filtered.length+'   /   '+(planned?'Нажми на ник, чтобы изменить комплект.':'Нажми на ник, чтобы открыть профиль.')+'';
 const list=el('oRows');list.replaceChildren();
 for(const r of filtered){
  const btn=document.createElement('button'),pic=new Image();pic.src=r.c.icon;pic.alt='';btn.append(pic);
  btn.className='orow';
  function cell(text,hint){const span=document.createElement('span'),sm=document.createElement('small');sm.textContent=hint;span.append(text,sm);btn.append(span)}
  cell(r.p.name,r.c.name);
  cell(r.role,r.level+' ур.');
  cell((r.a?.gs??'—')+' ГС',planned?'На рейд':'Из игры');
  cell(r.a?.date.split('-').reverse().join('.')||'—','К вещам ›');
  btn.onclick=()=>{location.href='gear.html?player='+encodeURIComponent(r.p.name)+(planned?'&edit=1':'')};
  list.append(btn);
 }
 if(!filtered.length)list.textContent='Нет персонажей по этому фильтру';
}
el('planView').onclick=()=>{raidView='planned';raidFilter='Все 60';drawRaid()};
el('gameView').onclick=()=>{raidView='game';raidFilter='Все 60';drawRaid()};
el('onyOpen').onclick=()=>{location.href='gear.html?view=raid'};
el('oName').oninput=drawRaid;el('oLimit').onchange=drawRaid;
window.addEventListener('hashchange',()=>{if(location.hash==='#onyxia')location.replace('gear.html?view=raid')});
const baseProfiles=members.map(p=>({...p}));
const serviceURL='https://script.google.com/macros/s/AKfycbxKRPfpKHY-Bb_Cu5kZfSjbm1gBPcDf2IhiimHeEL36b0mWOmuS4j5gvS7xy-80aHGD/exec';
const slots='Голова|Шея|Плечи|Спина|Грудь|Запястья|Кисти рук|Пояс|Ноги|Ступни|Кольцо 1|Кольцо 2|Аксессуар 1|Аксессуар 2|Правая рука|Левая рука|Дальний бой'.split('|');
const slotIndex=g=>g[0]==='Двуручное'?14:g[0]==='Реликвия'?16:slots.indexOf(g[0]);
const catalogs=slots.map(()=>new Map());
function registerGear(g,hunter){
 const i=slotIndex(g);if(i<0)return;
 const score=g[5],factor=hunter?(i===16?5.3224:i>=14?.3164:1):1;
 const normal=Math.round(score/factor);
 const pts=pointmap[g[3]]||[normal,normal*(i===16?5.3224:i>=14?.3164:1)];
 for(const j of i===10||i===11?[10,11]:i===12||i===13?[12,13]:[i]){
  catalogs[j].set(g[3],{gear:[j===i?g[0]:slots[j],...g.slice(1,5)],pts});
 }
}
for(const p of members)for(const a of [p.yesterday,p.latest])for(const g of a?.gear||[])registerGear(g,p.slug==='hunter');
for(const c of data)for(const b of c.builds)for(const g of b.gear)registerGear(g,c.slug==='hunter');
function currentItems(p){
 if(p.manualItems)return p.manualItems.slice();
 const arr=Array(17).fill(null);
 for(const g of p.latest?.gear||[])arr[slotIndex(g)]=g[3];
 return arr;
}
function resolveItem(p,v,i){
 if(v===null)return null;
 const hunter=p.slug==='hunter';
 if(typeof v==='string'){
  const rec=catalogs[i].get(v);if(!rec)throw Error('Предмет не найден');
  return [...rec.gear,rec.pts[+hunter]];
 }
 if(!Array.isArray(v)||v.length!==5)throw Error('Данные предмета');
 const [id,name,lv,q,two]=v;
 if(typeof id!=='string'||!/^[1-9][0-9]{0,7}$/.test(id)||typeof name!=='string'||!name.trim()||name.length>80||!Number.isInteger(lv)||lv<1||lv>120||![1,2,3,4,5].includes(q)||typeof two!=='boolean'||(two&&i!==14))throw Error('Характеристики предмета');
 if(catalogs[i].has(id))return resolveItem(p,id,i);
 const [x,y]=q>=4?[.25,1.6275]:q===3?[.75,1.8]:[8,2];
 const weight=two?2:[1,.5625,.75,.5625,1,.5625,.75,.75,1,.75,.5625,.5625,.5625,.5625,1,1,.3164][i];
 const score=Math.max(0,Math.floor((lv-x)/y*weight*1.8618*(q<=1?.005:q===5?1.3:1)));
 const label=two?'Двуручное':i===16&&['paladin','shaman','druid'].includes(p.slug)?'Реликвия':slots[i];
 return [label,name,name,id,q,score*(hunter?(i===16?5.3224:i>=14?.3164:1):1)];
}
function resolveSet(p,items){
 if(!Array.isArray(items)||items.length!==17)throw Error('Слоты');
 const all=items.map((v,i)=>resolveItem(p,v,i));
 if(all[14]?.[0]==='Двуручное')all[15]=null;
 const gear=all.filter(Boolean);
 return {gear,gs:Math.floor(gear.reduce((n,g)=>n+g[5],0)),all};
}
const iconFor=(g,c)=>images[g[3]]||gearIcon(g[3])||c.icon;
const kit=el('kit'),picker=el('picker');
document.querySelector('.board').before(kit);
let draft,slotNo,editing,editingClass,previous='',loading=false,online=false;
function gearButton(btn,g,label){
 const copy=document.createElement('span'),sm=document.createElement('small');sm.textContent=label;
 if(g){
  const pic=new Image();pic.loading='lazy';pic.referrerPolicy="no-referrer";pic.onerror=()=>{pic.onerror=null;pic.src=editingClass.icon};pic.src=iconFor(g,editingClass);pic.alt='';btn.append(pic);
  copy.style.color=['#bbb','#fff','#83df8d','#77c1ff','#d7a4ff','#ffbf71'][g[4]];
 }
 if(g)sm.append(' · ',gsTag(g,editingClass));copy.append(sm,g?.[1]||'—');btn.append(copy);
}
function drawKit(){
 const {all,gs,gear}=resolveSet(editing,draft);
 el('status').textContent='Готовность рейда считаем по вкладке «Указать свой шмот». Здесь можно менять спек и вещи.';
 const box=el('kGrid');box.replaceChildren();
 const center=document.createElement('div');center.className='hero kitHero';
 const top=document.createElement('div'),title=document.createElement('h2'),caption=document.createElement('div');
 title.id='kitTitle';title.textContent=editing.name;
 const chosen=editingClass.builds.find(b=>b.spec===el('kSpec').value);
 caption.textContent=chosen?[chosen.role,chosen.spec].join(' · '):editingClass.name+' · '+el('kLevel').value+' ур.';
 caption.style.color='#f1c778';top.append(title,caption);
 const frame=document.createElement('div'),bounds=document.createElement('div'),pic=new Image();
 frame.className='frame';bounds.className='kitBounds';
 const art=editing.art?editing:editingClass.player;
 bounds.style.setProperty('--ratio',art.ratio||1);
 pic.src=art.art||editingClass.art||editingClass.icon;pic.alt=editingClass.name;
 Object.assign(pic.style,{width:(art.width||100)+'%',left:(art.offsetX||0)+'%',top:(art.offsetY||0)+'%'});
 bounds.append(pic);frame.append(bounds);
 const score=document.createElement('div'),value=document.createElement('strong');
 score.className='score';score.id='kScore';value.textContent=gs;score.append('Общий ГС',value);
 if(chosen){
  const best=Math.max(...editingClass.builds.filter(b=>b.spec===chosen.spec&&b.phase==='Пререйд').map(b=>Number(b.gs)));
  const hint=document.createElement('small');hint.className='preraidHint';hint.textContent='Пререйд '+best+' ГС · '+Math.round(gs/best*100)+'% от комплекта';score.append(hint);
 }
 center.append(top,frame,score);box.append(center);
 const hands=document.createElement('div');hands.className='kitHands';box.append(hands);
 all.forEach((g,i)=>{
  const btn=document.createElement('button');
  const lock=i===15&&all[14]?.[0]==='Двуручное';
  const title=i===14?'Правая рука'+(g?.[0]==='Двуручное'?' · двуручное':''):i===16?(g?.[0]==='Реликвия'||['druid','shaman','paladin'].includes(editing.slug)?'Реликвия':'Дальний бой'):slots[i];
  btn.className='item kitCell';btn.dataset.slot=i;btn.disabled=lock;
  gearButton(btn,g,title);
  const span=btn.querySelector('span');btn.style.setProperty('--tone',span.style.color||'#829bb2');
  if(!g){const empty=document.createElement('b');empty.textContent=lock?'—':'+';btn.prepend(empty);span.lastChild.textContent=lock?'Занята двуручным':'Выбрать вещь'}
  if(i<14){btn.style.gridColumn=i<7?'1':'3';btn.style.gridRow=String(i%7+1);btn.style.setProperty('--row',String(i%7+2));if(i<7)btn.classList.add('kLeft');box.append(btn)}else hands.append(btn);
  btn.onclick=()=>openPicker(i);
 });
 for(const b of el('specs').children)b.setAttribute('aria-pressed',String(b.firstChild?.textContent===el('kSpec').value));
}
function editKit(){
 if(!member||loading)return;
 editing=member;editingClass=cls;previous=editing.stamp||'';
 draft=currentItems(editing);

 el('kLevel').value=editing.armory?.level||editing.level;el('kLevel').min=editing.armory?.level||editing.level;
 const select=el('kSpec');select.replaceChildren(new Option('Выбери специализацию',''));
 for(const b of editingClass.builds)if(b.phase==='Пререйд'&&![...select.options].some(o=>o.value===b.spec))select.add(new Option(b.role+' · '+b.spec,b.spec));
 select.value=editing.spec||'';
 el('kMsg').textContent='';
 el('kNote').textContent=online?'Изменения видны всей гильдии.':'Изменения сохраняются только в этом браузере.';
 el('kSave').textContent=online?'Сохранить на рейд':'Сохранить локально';
 updateBasis();
 drawKit();
 if(!kit.open)kit.show();
 for(const btn of el('phases').children)btn.setAttribute('aria-pressed',String(btn.id==='raidTab'));
}
function updateBasis(){
 const list=el('basis');list.replaceChildren(new Option('Текущий набор · можно заменить любую вещь',''));
 if(editing.stamp||editing.preview)list.add(new Option('Назначено на рейд','saved'));
 if(editing.armory)list.add(new Option('Взять вещи из игры','game'));
 editingClass.builds.forEach((b,j)=>{
  if(b.spec===el('kSpec').value)list.add(new Option([b.phase,b.variant,b.gs+' ГС'].filter(Boolean).join(' · '),String(j)));
 });
}
el('kSpec').onchange=()=>{updateBasis();el('kMsg').textContent='';drawKit()};
el('basis').onchange=e=>{
 const value=e.target.value;if(!value)return;
 const gear=value==='game'?editing.armory.gear:value==='saved'?editing.latest.gear:editingClass.builds[+value].gear;
 const next=Array(17).fill(null);
 for(const g of gear)next[slotIndex(g)]=g[3];
 if(value==='saved')draft=currentItems(editing);
 else if(value==='game')draft=next;
 else{
  const blocked=next.findIndex((v,i)=>v&&!fits(v,i,editingClass,+el('kLevel').value,next));
  if(blocked!==-1){el('kMsg').textContent='Комплект не подходит. Проверь требования предмета «'+gearDB[next[blocked]][0]+'».';e.target.value='';return}
  draft=next;
 }
 el('kMsg').textContent='';drawKit()
};
function pick(v){el('kMsg').textContent='';
 el('basis').value='';
 draft[slotNo]=v;
 if(slotNo===14&&resolveItem(editing,v,14)?.[0]==='Двуручное')draft[15]=null;
 picker.close();drawKit();
}

const pos={1:[0],2:[1],3:[2],5:[4],6:[7],7:[8],8:[9],9:[5],10:[6],11:[10,11],12:[12,13],13:[14,15],14:[15],15:[16],16:[3],17:[14],21:[14],22:[15],23:[15],25:[16],28:[16]};
const kinds={'Cloth':'Ткань','Leather':'Кожа','Mail':'Кольчуга','Plate':'Латы','Staff':'Посох','Dagger':'Кинжал','One-Handed Mace':'Одноручное дробящее','One-Handed Sword':'Одноручный меч','One-Handed Axe':'Одноручный топор','Two-Handed Axe':'Двуручный топор','Two-Handed Sword':'Двуручный меч','Two-Handed Mace':'Двуручное дробящее','Wand':'Жезл','Bow':'Лук','Crossbow':'Арбалет','Gun':'Ружьё','Fist Weapon':'Кистевое','Thrown':'Метательное','Polearm':'Древковое','Totem':'Тотем','Idol':'Идол','Libram':'Манускрипт','Shield':'Щит'};
function gearIcon(id){const icon=gearDB[id]?.[10];return /^[a-z0-9_-]+$/i.test(icon||'')?'https://wow.zamimg.com/images/wow/icons/medium/'+icon.toLowerCase()+'.jpg':''}
function fillDB(source=gearDB){
 for(const [id,[ru,en,q,lv,req,typ,cat]] of Object.entries(source)){
  for(const i of pos[typ]){
   const rec=catalogs[i].get(id);
   if(rec){if(ru)rec.gear[1]=ru;continue}
   const [x,y]=q>=4?[.25,1.6275]:q===3?[.75,1.8]:[8,2];
   const weight=typ===17?2:[1,.5625,.75,.5625,1,.5625,.75,.75,1,.75,.5625,.5625,.5625,.5625,1,1,.3164][i];
   const score=Math.max(0,Math.floor((lv-x)/y*weight*1.8618*(q<=1?.005:q===5?1.3:1)));
   const label=typ===17?'Двуручное':typ===28?'Реликвия':slots[i];
   catalogs[i].set(id,{gear:[label,ru||en,en,id,q],pts:[score,score*(i===16?5.3224:i>=14?.3164:1)]});
   if(i>=14&&kinds[cat]&&!weaponTypes[id])weaponTypes[id]=kinds[cat];
  }
 }
}
fillDB();
function fits(id,i,c,level,items){
 const d=gearDB[id];
 if(d&&/^(Knight-Lieutenant|Lieutenant Commander|Lieutenant Commander's|Knight-Captain|Grand Marshal|Marshal's|Field Marshal|Knight-Lieutenant's|Knight-Captain's|Knight-Champion|Commander’s)/i.test(d[1]))return false;
 if(!d||!(d[7]&(1<<data.indexOf(c)))||d[4]>level||!pos[d[5]].includes(i))return false;
 if(d[8]&&items.some((v,n)=>n!==i&&v===id))return false;
 if(i===15&&gearDB[items[14]]?.[5]===17)return false;
 if(i===15&&[13,22].includes(d[5])&&!['warrior','rogue','hunter','shaman'].includes(c.slug))return false;
 return true;
}
function itemSlot(i,id){return i===16?(gearDB[id]?.[5]===28?'Реликвия':'Дальний бой'):slots[i]}
function findSlots(id){
 const all=pos[gearDB[id][5]].filter(i=>fits(id,i,editingClass,+el('kLevel').value,draft));
 return slotNo===-1?all:all.filter(i=>i===slotNo);
}
const matchText=t=>norm(t).replace(/[^a-zа-я0-9]+/g,' ').trim();
const searchIndex=Object.entries(gearDB).map(([id,d])=>[id,matchText([d[0],d[1],kinds[d[6]],d[6]==='Dagger'?'дагер даггер':'',...pos[d[5]].map(i=>itemSlot(i,id))].join(' '))]);
function listGear(){
 if(slotNo>=0){drawTiles();return}
 const q=matchText(el('kSearch').value),tokens=q.split(' ');
 const list=el('kList');list.replaceChildren();
 const skipped=[];
 const found=[];
 let excluded=0;
 for(const [id,text] of searchIndex){
  if(q&&!tokens.every(t=>text.includes(t)))continue;
  const targets=findSlots(id);
  if(!targets.length){excluded++;if(q)skipped.push(id);continue}
  const d=gearDB[id],priority=Number(q&&[d[0],d[1]].some(n=>matchText(n).startsWith(q))||0)*1000+Number(matchText(d[0])===q)*2000+(q?0:d[3]);
  found.push({id,d,targets,priority});
 }
 found.sort((a,b)=>b.priority-a.priority||a.d[0].localeCompare(b.d[0]));
 el('kFound').textContent=found.length?'Подходит по базовым требованиям · '+found.length:(excluded?'Проверь слот, класс, уровень и вторую руку.':'Такого названия в каталоге нет. Попробуй часть названия.');
 let offset=0;
 function more(){
  for(const {id,d,targets} of found.slice(offset,offset+30)){
   const row=document.createElement('div');row.className='kresult';
   const g=catalogs[targets[0]].get(id).gear;
   const link=document.createElement('a');link.href='https://www.wowhead.com/forever/ru/item='+id;link.target='_blank';link.rel='noopener noreferrer';
   link.title='Посмотреть на Wowhead · '+d[1];
   const hint=[kinds[d[6]]||(d[5]===11?'Кольцо':d[5]===12?'Аксессуар':itemSlot(targets[0],id)),d[4]?'с '+d[4]+' ур.':'',d[9]?'оценка':'',d[8]?'уник.':''].filter(Boolean).join(' · ');
   gearButton(link,g,hint+' ↗');row.append(link);
   const actions=document.createElement('div');
   for(const i of targets){
    const btn=document.createElement('button');btn.textContent=draft[i]===id?'Надето':slotNo===-1?itemSlot(i,id):'Надеть';
    btn.disabled=draft[i]===id;
    btn.onclick=()=>{slotNo=i;pick(id)};actions.append(btn);
   }
   row.append(actions);list.append(row);
  }
  offset+=30;
  if(offset<found.length){const btn=document.createElement('button');btn.textContent='Ещё вещи ↓';btn.onclick=()=>{btn.remove();more()};list.append(btn)}
 }
 more();
 if(skipped.length){
  const block=document.createElement('details'),head=document.createElement('summary');head.textContent='Другие слоты и ограничения · '+skipped.length;block.append(head);block.open=!found.length;
  let n=0;function add(){
   for(const id of skipped.slice(n,n+25)){
    const row=document.createElement('div'),d=gearDB[id];row.className='kresult';row.append(hitLink(id,d[0]+' ↗'));
    const target=pos[d[5]].find(i=>fits(id,i,editingClass,+el('kLevel').value,draft));
    if(target!==undefined){const b=document.createElement('button');b.textContent='Перейти · '+itemSlot(target,id);b.onclick=()=>{openPicker(target);el('kSearch').value=d[0];listGear()};row.append(b)}
    else{const sm=document.createElement('small');sm.textContent=whyNot(id,pos[d[5]][0],editingClass,+el('kLevel').value,draft);row.append(sm)}
    block.append(row)
   }
   n+=25;if(n<skipped.length){const b=document.createElement('button');b.textContent='Ещё';b.onclick=()=>{b.remove();add()};block.append(b)}
  }
  add();list.append(block)
 }
 offerMore(list,q,listGear);
}
function drawTiles(){
 const list=el('kList'),q=matchText(el('kSearch').value);list.replaceChildren();list.className='tileResults';
 const found=[];
 for(const [id,text] of searchIndex){
  if(q&&!itemMatches(text,q))continue;
  if(!fits(id,slotNo,editingClass,+el('kLevel').value,draft))continue;
  found.push(id);
 }
 const priority=id=>Number(draft[slotNo]===id)*10000+Number(q&&matchText(gearDB[id][0]).startsWith(q)||0)*2000+gearDB[id][3];
 found.sort((a,b)=>priority(b)-priority(a)||gearDB[a][0].localeCompare(gearDB[b][0],'ru'));
 el('kFound').textContent=found.length?'Подходит · '+found.length:'Нет подходящих вещей для этого слота и класса.';
 let off=0;
 function add(){
  for(const id of found.slice(off,off+48)){
   const d=gearDB[id],g=catalogs[slotNo].get(id).gear;
   const node=document.createElement('div');node.className='tileWrap';
   const btn=document.createElement('button');btn.className='singlePick';
   const meta=[draft[slotNo]===id?'✓ Надето':'',kinds[d[6]],'ур. вещи '+d[3]+(d[9]?' ≈':'')].filter(Boolean).join(' · ');
   gearButton(btn,g,meta);btn.title=d[1];btn.setAttribute('aria-pressed',String(draft[slotNo]===id));
   btn.onclick=()=>pick(id);
   const link=hitLink(id,'↗');link.title='Открыть на Wowhead';link.setAttribute('aria-label','Wowhead · '+g[1]);
   node.append(btn,link);list.append(node)
  }
  off+=48;
  if(off<found.length){const b=document.createElement('button');b.textContent='Ещё вещи ↓';b.className='tileMore';b.onclick=()=>{b.remove();add()};list.append(b)}
 }
 add();offerMore(list,q,listGear);
}
function openPicker(i){
 el('kList').className='';
 slotNo=i;el('pickTitle').textContent=i===-1?'Все слоты · 11 520 вещей':i===16?'Дальний бой / реликвия':slots[i];
 el('kEmpty').hidden=i===-1;el('kSearch').value='';listGear();if(!picker.open)picker.showModal();picker.scrollTop=0;el('kSearch').focus();
}
el('kSearch').oninput=()=>{listGear();picker.scrollTop=0};
el('kEmpty').onclick=()=>pick(null);


el('px').onclick=()=>picker.close();el('kx').onclick=()=>{kit.close();render()};


function applyUpdate(p,x,preview=false){
 const c=data.find(d=>d.slug===p.slug),b=c.builds.find(b=>b.spec===x.spec&&b.phase==='Пререйд');
 if(!b||!Number.isInteger(x.level)||x.level<1||x.level>60||!/^\d{4}-\d\d-\d\dT/.test(x.stamp))throw Error('Профиль');
 const {gear,gs}=resolveSet(p,x.items);
 const date=new Date(Date.parse(x.stamp)+10800000).toISOString().slice(0,10);
 p.latest={gear,gs,level:p.armory?.level||p.level,date,link:p.latest?.link||p.link};
 p.manualItems=x.items;p.role=b.role;p.spec=x.spec;p.gearUnverified=false;p.preview=preview;
 if(!preview)p.stamp=x.stamp;
}
function refreshGuild(){
 sortedRoster.sort((a,b)=>(b.latest?.gs??-1)-(a.latest?.gs??-1)||a.name.localeCompare(b.name,'ru'));
 populate();render();drawRaid();

}
async function requestGuild(payload){
 const opts={credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(payload?30000:6500)};
 if(payload){opts.method='POST';opts.body=JSON.stringify(payload)}
 const res=await fetch(serviceURL,opts);
 if(!res.ok)throw Error('Сервис недоступен');
 return res.json();
}
function restoreLocalKits(){
  for(const p of members){
   if(p.stamp||p.preview)continue;
   try{const x=JSON.parse(localStorage.getItem('sibir.set.v1.'+p.name));if(x?.name===p.name)applyUpdate(p,x,true)}catch{}
  }
}
async function syncGuild(){
 if(loading||kit.open||!serviceURL)return;
 loading=true;if(el('raidTab'))el('raidTab').disabled=true;el('syncText').textContent='Получаем обновления гильдии…';
 try{
  const [,result]=await Promise.all([getGuild(),requestGuild().catch(()=>null)]);
  if(result?.version!==3||!Array.isArray(result.updates))throw Error('Ответ');
  const oldSpec=member?.spec;
  members.forEach((p,i)=>{
   if(p.preview||p.stamp){delete p.manualItems;delete p.stamp;delete p.preview;delete p.gearUnverified;Object.assign(p,baseProfiles[i])}
  });
  let count=0,skipped=0;
  for(const x of result.updates){
   const p=members.find(m=>m.name===x?.name);if(!p)continue;
   try{applyUpdate(p,x);count++}catch{skipped++}
  }
  if(member&&oldSpec!==member.spec)build=cls.builds.find(b=>b.spec===member.spec&&b.phase==='Пререйд')||build;
  online=true;refreshGuild();
  el('syncText').textContent='Изменено вручную · '+count+(skipped?' · пропущено '+skipped:'');
 }catch{
  online=false;
  restoreLocalKits();
  refreshGuild();el('syncText').textContent='Локальный режим · общая запись недоступна'
 }
 finally{loading=false;if(el('raidTab'))el('raidTab').disabled=false;
 if(queryParams.has('player')&&!member)selectLinkedPlayer();
 if(queryParams.get('edit')==='1'&&member?.name===initialPlayer){
  queryParams.delete('edit');editKit()
 }
 }
}
el('syncNow').onclick=syncGuild;
if(serviceURL)setInterval(()=>{if(!document.hidden&&!kit.open&&!members.some(p=>p.preview))syncGuild()},300000);
el('kSave').onclick=async()=>{
 const level=+el('kLevel').value,spec=el('kSpec').value,msg=el('kMsg');
 const orig=currentItems(editing);
 const bad=draft.findIndex((v,i)=>typeof v==='string'&&v!==orig[i]&&!fits(v,i,editingClass,level,draft));
 if(bad>=0){msg.textContent='Проверь слот «'+slots[bad]+'» и требования по уровню.';return}
 if(!spec){msg.textContent='Выбери спек для рейда над ячейками экипировки.';el('specs').querySelector('button').focus();return}
 if(!Number.isInteger(level)||level<+el('kLevel').min||level>60){msg.textContent='Уровень от '+el('kLevel').min+' до 60.';return}
 const p=editing,x={name:p.name,level,spec,items:draft.map(v=>{if(!dynamicGear.has(v))return v;const d=gearDB[v];return [v,d[0],d[3],d[2],d[5]===17]}),previous};
 const preview=!online;
 const controls=kit.querySelectorAll('button,input,select');
 controls.forEach(b=>b.disabled=true);kit.oncancel=e=>e.preventDefault();
 try{
  if(!preview){
   msg.textContent='Сохраняем…';
   const result=await requestGuild(x);
   if(!result.ok){msg.textContent=({roster:'Персонаж пока не добавлен в таблицу рейда.',stale:'Профиль уже изменился. Закрой редактор и обнови состав.',busy:'Таблица занята. Повтори попытку.'})[result.error]||'Запись отклонена. Проверь данные.';return}
   x.stamp=result.stamp;
  }else x.stamp=new Date().toISOString();
  if(preview){
   try{localStorage.setItem('sibir.set.v1.'+p.name,JSON.stringify(x))}
   catch{msg.textContent='Не удалось сохранить в этом браузере.';return}
  }
  applyUpdate(p,x,preview);kit.close();chooseMember(p);refreshGuild();
  el('syncText').textContent=preview?'Сохранено в этом браузере':'Сохранено для гильдии · '+p.name;
 }catch{msg.textContent='Нет подтверждения записи. Обнови состав перед повтором.'}
 finally{controls.forEach(b=>b.disabled=false);kit.oncancel=null;drawKit()}
};

const savedLabels={"280904":"Шлем славы *","280899":"Рукавицы славы *","280903":"Наплечники славы *","280901":"Латы славы *","278412":"Плащ безошибочности *","280900":"Наголенники славы *","280902":"Кираса славы *","278426":"Кольцо бегущего во мраке *","278666":"Роговой лук с хрустальной тетивой *","280910":"Большой шлем славы *","280905":"Боевые рукавицы славы *","280909":"Наплечье славы *","280907":"Набедренники славы *","280906":"Башмаки славы *","280908":"Нагрудный доспех славы *","278239":"Перчатки угасающей жизни *","278303":"Ремень расколотой звезды *","278486":"Набедренники смертного короля *","278452":"Боевой нагрудник бремени *","278322":"Наручи медвежьего когтя *","278453":"Амулет шепчущей цепи *","278272":"Пояс целительных ветров *","280935":"Эполеты справедливости *","280932":"Ботфорты справедливости *","280934":"Мундир справедливости *","278321":"Наручи снежного заноса *","280213":"Печатка темного апофеоза *","278551":"Зов матери *","10795":"Кольцо Когтя дракона защитника","280936":"Головной убор справедливости *","280931":"Перчатки справедливости *","280933":"Латы справедливости *","280937":"Большой шлем справедливости *","280938":"Боевые рукавицы справедливости *","280942":"Наплечье справедливости *","280940":"Набедренники справедливости *","280939":"Башмаки справедливости *","280941":"Нагрудный доспех справедливости *","280930":"Корона справедливости *","280925":"Рукавицы справедливости *","280929":"Наплеч справедливости *","280927":"Поножи справедливости *","280926":"Наголенники справедливости *","280928":"Кираса справедливости *","280898":"Шлем следопыта *","280893":"Рукавицы следопыта *","280897":"Наплеч следопыта *","280895":"Набедренники следопыта *","280894":"Наголенники следопыта *","280896":"Кираса следопыта *","280877":"Маска кровавого хирурга *","280875":"Перчатки кровавого хирурга *","280876":"Наплеч кровавого хирурга *","280872":"Штаны кровавого хирурга *","280878":"Сапоги кровавого хирурга *","280879":"Нагрудник кровавого хирурга *","10252":"Поножи наставника","10247":"Сапоги наставника с силой Тьмы","13409":"Наручи Слезопада","280924":"Корона твердых убеждений *","278495":"Завет короля *","278441":"Эполеты неба без снов *","279495":"Поножи подавляющей мощи *","278539":"Астральная вуаль *","278463":"Туфли пронзительного шага *","280919":"Облачение твердых убеждений *","278226":"Жезл забытых стенаний *","280918":"Нимб твердых убеждений *","280913":"Боевые рукавицы твердых убеждений *","280917":"Наплечье твердых убеждений *","280915":"Поножи твердых убеждений *","280914":"Сапоги твердых убеждений *","280912":"Одеяния твердых убеждений *","280920":"Перчатки твердых убеждений *","280923":"Оплечье твердых убеждений *","280922":"Штаны твердых убеждений *","280921":"Ботфорты твердых убеждений *","280963":"Головной убор призывателя духов *","278320":"Пояс Ала'ро *","278959":"Наплеч небесного воя *","278301":"Фазовые сапоги *","278304":"Призма двойственности *","278542":"Наручи из сока снов *","278395":"Кольцо скованного змея *","278658":"Кристаллический бастион *","280958":"Перчатки призывателя духов *","280962":"Оплечье призывателя духов *","280960":"Килт призывателя духов *","280959":"Сапоги призывателя духов *","280961":"Объятия призывателя духов *","280957":"Корона призывателя духов *","280952":"Захваты призывателя духов *","280956":"Наплеч призывателя духов *","280954":"Поножи призывателя духов *","280953":"Ботфорты призывателя духов *","280955":"Доспехи призывателя духов *","280951":"Шлем призывателя духов *","280949":"Рукавицы призывателя духов *","280944":"Эполеты призывателя духов *","280947":"Штаны призывателя духов *","280945":"Наголенники призывателя духов *","280950":"Кираса призывателя духов *","280455":"Корона вспышки маны *","280451":"Перчатки вспышки маны *","280454":"Оплечье вспышки маны *","278389":"Штаны из дикой ткани *","280452":"Сапоги вспышки маны *","280450":"Одеяния вспышки маны *","278210":"Наручи лунного следа *","10248":"Наручи наставника","279047":"Наручи Черного двора *","278659":"Паутинный кушак *","280453":"Штаны вспышки маны *","279484":"Покров седьмого видения *","280888":"Перчатки сердца демона *","280882":"Наплеч сердца демона *","280887":"Шапка сердца демона *","280889":"Сапоги сердца демона *","280883":"Одеяния сердца демона *","280886":"Поножи сердца демона *","281003":"Захваты хранителя рощи *","278607":"Эполеты северного сияния *","281002":"Тяжелые сапоги хранителя рощи *","278488":"Талорун, корона дикого короля *","278930":"Сапоги тихой воды *","278435":"Наручи Бездны *","278477":"Сорландрис, ветвь тысячи обличий *","280997":"Полуперчатки хранителя рощи *","280993":"Оплечье хранителя рощи *","280995":"Килт хранителя рощи *","280996":"Сандалии хранителя рощи *","280994":"Кожаные доспехи хранителя рощи *","280977":"Шлем хранителя рощи *","280965":"Боевые рукавицы хранителя рощи *","280976":"Наплечье хранителя рощи *","278317":"Покров жизненной силы *","278522":"Сапоги сестричества *","280974":"Нагрудный доспех хранителя рощи *","278505":"Оковы потерянных сестер *","278498":"Обещание Астреи *","266153":"Талдрамир, Шепчущий лес *","280998":"Клобук хранителя рощи *","280999":"Наплечники хранителя рощи *","281001":"Брюки хранителя рощи *","281000":"Жилет хранителя рощи *","280986":"Головной убор хранителя рощи *","280991":"Рукавицы хранителя рощи *","278323":"Знак великого медведя *","280987":"Наплеч хранителя рощи *","280989":"Поножи хранителя рощи *","278446":"Плащ Зеленого конклава *","280990":"Ботфорты хранителя рощи *","280988":"Доспехи хранителя рощи *","278208":"Семя вечности *","278228":"Алебарда сожаления *","279518":"Оберег Нордрассила *","280992":"Рога хранителя рощи *","280971":"Набедренники хранителя рощи *","280967":"Сапоги хранителя рощи *","278616":"Кушак из зимней шкуры *","278958":"Набедренники великого медведя *","278300":"Астральные наручи *"};
const serverSkills={"warrior":{"weapons":["One-Handed Axe","Two-Handed Axe","One-Handed Mace","Two-Handed Mace","One-Handed Sword","Two-Handed Sword","Polearm","Staff","Dagger","Fist Weapon","Bow","Gun","Crossbow","Thrown"],"armor":{"Cloth":1,"Leather":1,"Mail":1,"Plate":40,"Miscellaneous":1,"Cosmetic":1,"Shield":1}},"paladin":{"weapons":["One-Handed Axe","Two-Handed Axe","One-Handed Mace","Two-Handed Mace","One-Handed Sword","Two-Handed Sword","Polearm"],"armor":{"Cloth":1,"Leather":1,"Mail":1,"Plate":40,"Miscellaneous":1,"Cosmetic":1,"Shield":1,"Libram":1}},"hunter":{"weapons":["One-Handed Axe","Two-Handed Axe","One-Handed Sword","Two-Handed Sword","Polearm","Staff","Dagger","Fist Weapon","Bow","Gun","Crossbow","Thrown"],"armor":{"Cloth":1,"Leather":1,"Mail":40,"Miscellaneous":1,"Cosmetic":1}},"rogue":{"weapons":["One-Handed Mace","One-Handed Sword","Dagger","Fist Weapon","Bow","Gun","Crossbow","Thrown","One-Handed Axe"],"armor":{"Cloth":1,"Leather":1,"Miscellaneous":1,"Cosmetic":1}},"priest":{"weapons":["One-Handed Mace","Staff","Dagger","Wand"],"armor":{"Cloth":1,"Miscellaneous":1,"Cosmetic":1}},"shaman":{"weapons":["One-Handed Axe","Two-Handed Axe","One-Handed Mace","Two-Handed Mace","Staff","Dagger","Fist Weapon"],"armor":{"Cloth":1,"Leather":1,"Mail":40,"Miscellaneous":1,"Cosmetic":1,"Shield":1,"Totem":1}},"mage":{"weapons":["One-Handed Sword","Staff","Dagger","Wand"],"armor":{"Cloth":1,"Miscellaneous":1,"Cosmetic":1}},"warlock":{"weapons":["One-Handed Sword","Staff","Dagger","Wand"],"armor":{"Cloth":1,"Miscellaneous":1,"Cosmetic":1}},"druid":{"weapons":["One-Handed Mace","Two-Handed Mace","Polearm","Staff","Dagger","Fist Weapon"],"armor":{"Cloth":1,"Leather":1,"Miscellaneous":1,"Cosmetic":1,"Idol":1}}};
const worldIndex=Object.entries(extraNames).map(([id,name])=>[id,matchText(name)]);
function findText(id,d){
 return matchText([d[0],d[1],savedLabels[id]||'',kinds[d[6]],d[6]==='Dagger'?'дагер даггер':'',...pos[d[5]].map(i=>itemSlot(i,id))].join(' '));
}
for(const pair of searchIndex)pair[1]=findText(pair[0],gearDB[pair[0]]);
function whyNot(id,i,c,l,items){
 const d=gearDB[id];
 if((d[7]&(1<<data.indexOf(c)))===0)return 'Не для класса «'+c.name+'»';
 if(d[4]>l)return 'Нужен '+d[4]+' ур.';
 if(d[8]&&items.includes(id))return 'Уже надето · уникальное';
 if(i===15&&gearDB[items[14]]?.[5]===17)return 'Занята двуручным';
 if(i===15&&[13,22].includes(d[5]))return 'Нельзя во вторую руку';
 return 'Ограничение экипировки';
}
function hitLink(id,label){
 const a=document.createElement('a');a.href='https://www.wowhead.com/forever/ru/item='+id;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;return a;
}
function itemMatches(text,q){return q.split(' ').every(w=>text.includes(w))}
function offerMore(panel,q,again){
 if(q.length<3)return;
 const extra=worldIndex.filter(([id,text])=>!gearDB[id]&&itemMatches(text,q)).sort((a,b)=>a[1].length-b[1].length);
 if(!extra.length)return;
 const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Другие совпадения · '+extra.length+' · проверить на Wowhead';details.append(summary);panel.append(details);
 let count=0;
 function add(){
  for(const [id] of extra.slice(count,count+12)){
   const row=document.createElement('div'),load=document.createElement('button');row.className='kresult';
   row.append(hitLink(id,extraNames[id]+' ↗'),load);details.append(row);
   load.textContent='Проверить';
   load.onclick=async()=>{
    load.disabled=true;load.textContent='Ищу…';
    try{const res=await fetch('https://nether.wowhead.com/forever/ru/tooltip/item/'+id,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
     if(!res.ok){load.textContent=res.status===404?'Нет в Forever':'Нет ответа';return}
     if(!importWH(id,await res.json())){load.textContent='Нет данных о слоте';return}
     if(panel.contains(row))again();
    }catch{load.textContent='Повторить';load.disabled=false}
   };
  }
  count+=12;
  if(count<extra.length){const b=document.createElement('button');b.textContent='Показать ещё';b.onclick=()=>{b.remove();add()};details.append(b)}
 }
 add();
}
const dynamicGear=new Set();
function importWH(id,x){
 const h=x.tooltip||'',lv=Number(h.match(/<!--ilvl-->(\d+)/)?.[1]),req=Number(h.match(/<!--rlvl-->(\d+)/)?.[1]||0);
 const kind=h.match(/<!--scstart(\d+):(-?\d+)-->/),label=h.match(/<td>([^<>]+)<\/td><(?:th|\/tr)>/)?.[1];
 const typ=({'Голова':1,'Шея':2,'Плечо':3,'Плечи':3,'Грудь':5,'Пояс':6,'Ноги':7,'Ступни':8,'Запястья':9,'Кисти рук':10,'Палец':11,'Аксессуар':12,'Одноручное':13,'Дальний бой':15,'Спина':16,'Двуручное':17,'Правая рука':21,'Левая рука':kind?.[1]==='2'?22:kind?.[2]==='6'?14:23,'Метательное оружие':25,'Реликвия':28})[label];
 if(!typ||!lv||lv>120||req>60||![1,2,3,4,5].includes(x.quality))return false;
 let cat='Miscellaneous';
 if(kind?.[1]==='2')cat=({0:'One-Handed Axe',1:'Two-Handed Axe',2:'Bow',3:'Gun',4:'One-Handed Mace',5:'Two-Handed Mace',6:'Polearm',7:'One-Handed Sword',8:'Two-Handed Sword',10:'Staff',13:'Fist Weapon',15:'Dagger',16:'Thrown',18:'Crossbow',19:'Wand'})[kind[2]];
 if(kind?.[1]==='4'&&![2,11,12,16,23].includes(typ))cat=({1:'Cloth',2:'Leather',3:'Mail',4:'Plate',6:'Shield',7:'Libram',8:'Idol',9:'Totem'})[kind[2]];
 if(!cat)return false;
 const classes=Array.from(h.split('<!--rr-->')[0].matchAll(/\/class=(\d+)\//g),m=>Number(m[1]));
 let mask=0;
 data.forEach((c,j)=>{
  const sk=serverSkills[c.slug];
  if((!classes.length||classes.includes([1,2,3,4,5,7,8,9,11][j]))&&(sk.weapons.includes(cat)||sk.armor[cat]))mask|=1<<j;
 });
 if(!mask)return false;
 const d=[extraNames[id],x.name,x.quality,lv,req,typ,cat,mask,Number(h.includes('Уникальн')),0,x.icon];
 gearDB[id]=d;dynamicGear.add(id);fillDB({[id]:d});searchIndex.push([id,findText(id,d)]);return true;
}
function showCatalogue(){
 const q=matchText(el('query').value),hits=el('hits');hits.replaceChildren();
 if(!q)return;
 const c=cls,l=member?.latest?.level||member?.level||60,items=member?currentItems(member):Array(17).fill(null);
 const matches=searchIndex.filter(([id,text])=>itemMatches(text,q)).map(([id])=>id);
 const rank=id=>([gearDB[id][0],gearDB[id][1]].some(n=>matchText(n)===q)?4:matchText(gearDB[id][0]).startsWith(q)?1:0)+(pos[gearDB[id][5]].some(i=>fits(id,i,c,l,items))?2:0);
 matches.sort((a,b)=>rank(b)-rank(a)||gearDB[a][0].localeCompare(gearDB[b][0],'ru'));
 const cap=document.createElement('div');cap.className='kcap';cap.textContent='Каталог · '+matches.length+'   /   '+(member?.name||c.name)+' · '+l+' ур.';hits.append(cap);
 if(!matches.length)hits.append('Нет в каталоге экипировки. Попробуй другое написание.');
 let offset=0;
 function more(){
  for(const id of matches.slice(offset,offset+25)){
   const d=gearDB[id],targets=pos[d[5]].filter(i=>fits(id,i,c,l,items));
   const row=document.createElement('div');row.className='kresult';
   const link=hitLink(id,''),pic=new Image(),title=document.createElement('span'),sm=document.createElement('small');
   pic.referrerPolicy='no-referrer';pic.alt='';pic.loading='lazy';pic.onerror=()=>{pic.onerror=null;pic.src=c.icon};pic.src=images[id]||gearIcon(id)||c.icon;
   title.textContent=d[0]+' ↗';title.style.color=['#bbb','#fff','#83df8d','#77c1ff','#d7a4ff','#ffbf71'][d[2]];
   sm.textContent=[d[5]===11?'Кольцо':d[5]===12?'Аксессуар':itemSlot(pos[d[5]][0],id),kinds[d[6]],targets.length?(d[4]?'с '+d[4]+' ур.':''):whyNot(id,pos[d[5]][0],c,l,items)].filter(Boolean).join(' · ');
   sm.append(' · ',gsTag(catalogs[pos[d[5]][0]].get(id).gear,c));title.append(sm);link.append(pic,title);row.append(link);
   const actions=document.createElement('div');
   if(member&&targets.length){
    const btn=document.createElement('button');btn.textContent='Примерить';btn.disabled=loading;
    btn.onclick=()=>{el('query').value='';hits.replaceChildren();editKit();if(targets.length===1){slotNo=targets[0];pick(id)}else{openPicker(-1);el('kSearch').value=d[0];listGear()}};actions.append(btn);
   }
   if(data.some(c=>c.builds.some(b=>b.gear.some(g=>g[3]===id)))){
    const btn=document.createElement('button');btn.textContent='Сборки';btn.onclick=()=>showBuilds(id);actions.append(btn);
   }
   if(actions.childElementCount)row.append(actions);hits.append(row)
  }
  offset+=25;
  if(offset<matches.length){const b=document.createElement('button');b.textContent='Ещё предметы ↓';b.onclick=()=>{b.remove();more()};hits.append(b)}
 }
 more();offerMore(hits,q,showCatalogue);hits.scrollTop=0;
}
el('query').oninput=showCatalogue;
el('query').onfocus=showCatalogue;
el('query').onkeydown=e=>{if(e.key==='Escape')el('hits').replaceChildren();if(e.key==='Enter')el('hits').querySelector('a')?.focus()};


const packedGuild={"stamp":"2026-12-17T06:43+00:00","players":[{"name":"Geffesta Doomthunder","slug":"shaman","race":"Orc","level":54,"key":"geffesta-doomthunder","info":{"date":"2026-12-17","gear":{"HEAD":"274644","NECK":"19159","SHOULDER":"281277","BACK":"271719","CHEST":"276739","WRIST":"8198","HANDS":"9704","WAIST":"274653","LEGS":"274943","FEET":"252564","FINGER_1":"275045","FINGER_2":"18586","TRINKET_1":"19120","TRINKET_2":"275009","MAIN_HAND":"280604","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Gorgelina Deadlight","slug":"paladin","race":"Undead","level":16,"key":"gorgelina-deadlight","info":{"date":"2026-12-16","gear":{"BACK":"6508","CHEST":"2864","WRIST":"14147","HANDS":"3472","WAIST":"9788","LEGS":"15451","FEET":"250620","MAIN_HAND":"15424"},"spec":"Retribution"}},{"name":"Veratrum Mosshorn","slug":"druid","race":"Tauren","level":30,"key":"veratrum-mosshorn","info":{"date":"2026-12-15","gear":{"NECK":"273088","SHOULDER":"5254","BACK":"6614","CHEST":"270043","WRIST":"270032","HANDS":"5299","WAIST":"15308","LEGS":"5327","FEET":"16977","FINGER_1":"6414","FINGER_2":"281673","MAIN_HAND":"270018","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Praes Forgotten","slug":"priest","race":"Undead","level":60,"key":"praes-forgotten","info":{"date":"2026-12-14","gear":{"HEAD":"22267","NECK":"22403","SHOULDER":"226955","BACK":"272411","CHEST":"280057","WRIST":"226953","HANDS":"18407","WAIST":"18405","LEGS":"226956","FEET":"226959","FINGER_1":"272406","FINGER_2":"276073","TRINKET_1":"13968","TRINKET_2":"272438","MAIN_HAND":"18372","OFF_HAND":"22253","RANGED":"13396"},"spec":"Shadow Magic"}},{"name":"Dtx Forgotten","slug":"mage","race":"Undead","level":26,"key":"dtx-forgotten","info":{"date":"2026-12-14","gear":{"HEAD":"4368","BACK":"5542","CHEST":"253909","WRIST":"14148","HANDS":"3275","WAIST":"253885","LEGS":"14119","FEET":"14114","MAIN_HAND":"3446","RANGED":"286743"},"spec":"Fire"}},{"name":"Zzimba Graves","slug":"rogue","race":"Undead","level":46,"key":"zzimba-graves","info":{"date":"2026-12-01","gear":{"HEAD":"252512","NECK":"12019","SHOULDER":"15127","BACK":"15153","CHEST":"7407","WRIST":"270032","HANDS":"4253","WAIST":"279846","LEGS":"9862","FEET":"16977","FINGER_1":"285330","FINGER_2":"277210","MAIN_HAND":"9520","OFF_HAND":"277246","RANGED":"273843"},"spec":"Subtlety"}},{"name":"Kas Truman","slug":"paladin","race":"Undead","level":30,"key":"kas-truman","info":{"date":"2026-12-12","gear":{"HEAD":"4385","SHOULDER":"9817","BACK":"14752","CHEST":"270043","WRIST":"273036","HANDS":"6481","WAIST":"16987","LEGS":"15470","FEET":"6601","FINGER_1":"3739","FINGER_2":"6414","MAIN_HAND":"267369"},"spec":"Retribution"}},{"name":"Gromra Vulgar","slug":"hunter","race":"Orc","level":26,"key":"gromra-vulgar","info":{"date":"2026-12-15","gear":{"NECK":"273457","SHOULDER":"3748","BACK":"15508","CHEST":"286536","WRIST":"6583","HANDS":"15334","WAIST":"10412","LEGS":"10410","FEET":"10411","FINGER_1":"6414","FINGER_2":"5351","MAIN_HAND":"271203","RANGED":"217314"},"spec":"Beast Mastery"}},{"name":"Тралл Натурал","slug":"shaman","race":"Orc","level":27,"key":"тралл-натурал","info":{"date":"2026-11-23","gear":{"HEAD":"3732","SHOULDER":"3324","BACK":"277289","CHEST":"286978","WRIST":"14148","HANDS":"286979","WAIST":"6319","LEGS":"273647","FEET":"271214","FINGER_1":"6414","FINGER_2":"1156","MAIN_HAND":"5194","RANGED":"263412"},"spec":"Restoration"}},{"name":"Владимир Ильич","slug":"paladin","race":"Undead","level":26,"key":"владимир-ильич","info":{"date":"2026-12-16","gear":{"HEAD":"250530","SHOULDER":"3480","BACK":"14149","CHEST":"6627","WRIST":"4534","HANDS":"250510","WAIST":"250514","LEGS":"2865","FEET":"10658","FINGER_1":"6414","FINGER_2":"6321","TRINKET_1":"273643","MAIN_HAND":"2194","OFF_HAND":"12997"},"spec":"Protection"}},{"name":"Shipoopi Forgotten","slug":"rogue","race":"Undead","level":60,"key":"shipoopi-forgotten","info":{"date":"2026-12-14","gear":{"HEAD":"12587","NECK":"15411","SHOULDER":"226826","BACK":"13340","CHEST":"13378","WRIST":"226830","HANDS":"226828","WAIST":"272395","LEGS":"226827","FEET":"226831","FINGER_1":"13098","FINGER_2":"272408","TRINKET_1":"11815","TRINKET_2":"22321","MAIN_HAND":"2244","OFF_HAND":"280012","RANGED":"13380"},"spec":"Subtlety"}},{"name":"Berserk Nya","slug":"rogue","race":"Windshaper Skyborne","level":60,"key":"berserk-nya","info":{"date":"2026-12-16","gear":{"HEAD":"13404","NECK":"19159","SHOULDER":"22241","BACK":"11626","CHEST":"19127","WRIST":"16710","HANDS":"15063","WAIST":"16713","LEGS":"15062","FEET":"16711","FINGER_1":"276734","FINGER_2":"17713","TRINKET_1":"17774","TRINKET_2":"19120","MAIN_HAND":"14024","OFF_HAND":"14024","RANGED":"274643"},"spec":"Subtlety"}},{"name":"Chippy Chappa","slug":"shaman","race":"Troll","level":60,"key":"chippy-chappa","info":{"date":"2026-12-16","gear":{"HEAD":"270123","NECK":"12929","SHOULDER":"18494","BACK":"12465","CHEST":"16666","WRIST":"16671","HANDS":"17721","WAIST":"16673","LEGS":"13169","FEET":"18424","FINGER_1":"12545","FINGER_2":"12038","TRINKET_1":"18471","TRINKET_2":"13968","MAIN_HAND":"20556","RANGED":"22395"},"spec":"Elemental Combat"}},{"name":"Oferos Erdely","slug":"paladin","race":"Undead","level":60,"key":"oferos-erdely","info":{"date":"2026-12-16","gear":{"HEAD":"12633","NECK":"279833","SHOULDER":"22234","BACK":"13860","CHEST":"15824","WRIST":"13179","HANDS":"18309","WAIST":"274605","LEGS":"14545","FEET":"18424","FINGER_1":"12545","FINGER_2":"18103","TRINKET_1":"18472","TRINKET_2":"11122","MAIN_HAND":"15220","OFF_HAND":"15805","RANGED":"272436"},"spec":"Holy"}},{"name":"Ыван Ыч","slug":"rogue","race":"Undead","level":60,"key":"ыван-ыч","info":{"date":"2026-12-13","gear":{"HEAD":"19984","NECK":"15411","SHOULDER":"16708","BACK":"10267","CHEST":"252483","WRIST":"226830","HANDS":"15063","WAIST":"16713","LEGS":"15062","FEET":"20255","FINGER_1":"17713","FINGER_2":"22255","TRINKET_1":"13965","TRINKET_2":"19120","MAIN_HAND":"19103","OFF_HAND":"280021","RANGED":"18323"},"spec":"Combat"}},{"name":"Sazon Unstoppable","slug":"hunter","race":"Troll","level":48,"key":"sazon-unstoppable","info":{"date":"2026-12-06","gear":{"HEAD":"6720","NECK":"277981","SHOULDER":"14573","BACK":"4114","CHEST":"4119","WRIST":"4061","HANDS":"6419","WAIST":"277232","LEGS":"4108","FEET":"16977","FINGER_1":"12010","FINGER_2":"6693","TRINKET_1":"276895","TRINKET_2":"10587","MAIN_HAND":"279887","OFF_HAND":"274598","RANGED":"274604"},"spec":"Survival"}},{"name":"Оргнил Молотобой","slug":"shaman","race":"Orc","level":53,"key":"оргнил-молотобой","info":{"date":"2026-11-30","gear":{"HEAD":"7719","NECK":"10824","SHOULDER":"15617","BACK":"7436","CHEST":"1715","WRIST":"10333","HANDS":"10331","WAIST":"10329","LEGS":"10330","FEET":"10332","FINGER_1":"6414","FINGER_2":"9588","TRINKET_1":"273840","TRINKET_2":"280766","MAIN_HAND":"13018","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Hollyjoy Hunted","slug":"hunter","race":"Troll","level":33,"key":"hollyjoy-hunted","info":{"date":"2026-12-01","gear":{"HEAD":"279391","SHOULDER":"14573","BACK":"6629","CHEST":"15471","WRIST":"15462","HANDS":"10413","WAIST":"10412","LEGS":"252500","FEET":"6668","FINGER_1":"11983","FINGER_2":"11965","MAIN_HAND":"6909","RANGED":"273843"},"spec":"Marksmanship"}},{"name":"Toxa Kan","slug":"priest","race":"Undead","level":60,"key":"toxa-kan","info":{"date":"2026-12-07","gear":{"HEAD":"22225","NECK":"16787","SHOULDER":"13185","BACK":"10843","CHEST":"274611","WRIST":"16697","HANDS":"16692","WAIST":"16696","LEGS":"11123","FEET":"18102","FINGER_1":"275043","FINGER_2":"18103","TRINKET_1":"13968","TRINKET_2":"17774","MAIN_HAND":"13937","RANGED":"276735"},"spec":"Shadow Magic"}},{"name":"Desik Abob","slug":"shaman","race":"Orc","level":60,"key":"desik-abob","info":{"date":"2026-12-16","gear":{"HEAD":"16667","NECK":"276740","SHOULDER":"276741","BACK":"272414","CHEST":"276739","WRIST":"227017","HANDS":"15063","WAIST":"11686","LEGS":"15062","FEET":"13210","FINGER_1":"270119","FINGER_2":"22255","TRINKET_1":"22321","TRINKET_2":"11815","MAIN_HAND":"18420","RANGED":"22395"},"spec":"Enhancement"}},{"name":"Yutos Guard","slug":"druid","race":"Tauren","level":49,"key":"yutos-guard","info":{"date":"2026-12-16","gear":{"HEAD":"13404","NECK":"15411","SHOULDER":"12927","BACK":"19982","CHEST":"15825","WRIST":"16710","HANDS":"13957","WAIST":"272395","LEGS":"12963","FEET":"280078","FINGER_1":"13098","FINGER_2":"12548","TRINKET_1":"270275","TRINKET_2":"276337","MAIN_HAND":"228162","OFF_HAND":"280021","RANGED":"13380"},"spec":"Assassination"}},{"name":"Mulgore Bulls","slug":"warrior","race":"Tauren","level":58,"key":"mulgore-bulls","info":{"date":"2026-12-01","gear":{"HEAD":"7719","NECK":"15690","SHOULDER":"274607","BACK":"10776","CHEST":"10775","WRIST":"13199","HANDS":"1988","WAIST":"10329","LEGS":"10330","FEET":"273842","FINGER_1":"6414","FINGER_2":"12010","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"6802","OFF_HAND":"7726","RANGED":"274160"},"spec":"Protection"}},{"name":"Voted Voted","slug":"mage","race":"Undead","level":49,"key":"voted-voted","info":{"date":"2026-12-03","gear":{"HEAD":"4041","NECK":"4743","SHOULDER":"4197","BACK":"277206","CHEST":"2800","WRIST":"4545","HANDS":"279877","WAIST":"6392","LEGS":"6282","FEET":"7472","FINGER_1":"6750","FINGER_2":"281673","TRINKET_1":"280766","MAIN_HAND":"6505","RANGED":"5214"},"spec":"Frost"}},{"name":"Старик Хинкалыч","slug":"hunter","race":"Tauren","level":60,"key":"старик-хинкалыч","info":{"date":"2026-12-16","gear":{"HEAD":"18421","NECK":"19159","SHOULDER":"276741","BACK":"10159","CHEST":"11193","WRIST":"226885","HANDS":"13963","WAIST":"22207","LEGS":"276746","FEET":"13210","FINGER_1":"9533","FINGER_2":"22255","TRINKET_1":"19991","TRINKET_2":"19120","MAIN_HAND":"279910","RANGED":"18388"},"spec":"Beast Mastery"}},{"name":"Демандред Отрекшийся","slug":"hunter","race":"Orc","level":45,"key":"демандред-отрекшийся","info":{"date":"2026-12-15","gear":{"HEAD":"287011","NECK":"7722","SHOULDER":"282004","BACK":"274612","CHEST":"9928","WRIST":"7545","HANDS":"8347","WAIST":"9931","LEGS":"9933","FEET":"6423","FINGER_1":"5011","FINGER_2":"275045","TRINKET_1":"276895","MAIN_HAND":"279887","OFF_HAND":"6802","RANGED":"274604"},"spec":"Beast Mastery"}},{"name":"Немой Варлок","slug":"warlock","race":"Undead","level":40,"key":"немой-варлок","info":{"date":"2026-12-01","gear":{"HEAD":"7048","SHOULDER":"17695","BACK":"271719","CHEST":"14150","WRIST":"271740","HANDS":"14377","WAIST":"6908","LEGS":"9797","FEET":"4320","FINGER_1":"17692","FINGER_2":"5313","TRINKET_1":"280766","MAIN_HAND":"15109","RANGED":"7001"},"spec":"Affliction"}},{"name":"Колбаска Охотничья","slug":"hunter","race":"Tauren","level":60,"key":"колбаска-охотничья","info":{"date":"2026-12-16","gear":{"HEAD":"2245","NECK":"275736","SHOULDER":"13116","BACK":"13122","CHEST":"252483","WRIST":"13135","HANDS":"15063","WAIST":"274757","LEGS":"15062","FEET":"13125","FINGER_1":"275044","FINGER_2":"18701","TRINKET_1":"17759","TRINKET_2":"1713","MAIN_HAND":"13036","OFF_HAND":"274383","RANGED":"13040"},"spec":"Marksmanship"}},{"name":"Dead Rockstar","slug":"mage","race":"Undead","level":60,"key":"dead-rockstar","info":{"date":"2026-12-16","gear":{"HEAD":"280072","NECK":"7722","SHOULDER":"13867","BACK":"19121","CHEST":"20642","WRIST":"279883","HANDS":"10019","WAIST":"273039","LEGS":"280066","FEET":"4320","FINGER_1":"270081","FINGER_2":"275043","TRINKET_1":"274641","TRINKET_2":"270225","MAIN_HAND":"287034","OFF_HAND":"221344","RANGED":"287036"},"spec":"Frost"}},{"name":"Хикадува Великолепный","slug":"druid","race":"Tauren","level":57,"key":"хикадува-великолепный","info":{"date":"2026-12-04","gear":{"HEAD":"9978","NECK":"9641","SHOULDER":"10774","BACK":"275050","CHEST":"4119","WRIST":"270100","HANDS":"6784","WAIST":"279846","LEGS":"274602","FEET":"9633","FINGER_1":"274642","FINGER_2":"275045","TRINKET_1":"2820","TRINKET_2":"11122","MAIN_HAND":"9475","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Nina Elle","slug":"warlock","race":"Orc","level":41,"key":"nina-elle","info":{"date":"2026-12-16","gear":{"NECK":"5003","SHOULDER":"4197","BACK":"271719","CHEST":"10762","WRIST":"279883","HANDS":"273034","WAIST":"7476","LEGS":"6737","FEET":"279843","FINGER_1":"270081","FINGER_2":"279845","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"7713","RANGED":"7001"},"spec":"Affliction"}},{"name":"Highspeed Tape","slug":"priest","race":"Undead","level":52,"key":"highspeed-tape","info":{"date":"2026-12-13","gear":{"HEAD":"7720","NECK":"10769","SHOULDER":"19507","BACK":"274149","CHEST":"9415","WRIST":"9448","HANDS":"18083","WAIST":"274605","LEGS":"9407","FEET":"287007","FINGER_1":"274295","FINGER_2":"286428","TRINKET_1":"274648","TRINKET_2":"11122","MAIN_HAND":"17743","RANGED":"276735"},"spec":"Discipline"}},{"name":"Плюшевый Сердечный","slug":"druid","race":"Tauren","level":60,"key":"плюшевый-сердечный","info":{"date":"2026-12-16","gear":{"HEAD":"270117","NECK":"13177","SHOULDER":"15058","BACK":"276737","CHEST":"15064","WRIST":"226796","HANDS":"18744","WAIST":"280070","LEGS":"18298","FEET":"18043","FINGER_1":"11669","FINGER_2":"260216","TRINKET_1":"19287","TRINKET_2":"13966","MAIN_HAND":"18531","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Моно Кун","slug":"paladin","race":"Undead","level":60,"key":"моно-кун","info":{"date":"2026-12-17","gear":{"HEAD":"16731","NECK":"11755","SHOULDER":"13166","BACK":"11812","CHEST":"280027","WRIST":"226985","HANDS":"280028","WAIST":"16723","LEGS":"279902","FEET":"14537","FINGER_1":"11669","FINGER_2":"275000","TRINKET_1":"11810","TRINKET_2":"272440","MAIN_HAND":"280022","OFF_HAND":"18352","RANGED":"23201"},"spec":"Protection"}},{"name":"Кентуш Оркиш","slug":"hunter","race":"Orc","level":60,"key":"кентуш-оркиш","info":{"date":"2026-12-17","gear":{"HEAD":"252605","NECK":"15411","SHOULDER":"18686","BACK":"13340","CHEST":"252483","WRIST":"226885","HANDS":"15063","WAIST":"22232","LEGS":"15062","FEET":"13967","FINGER_1":"272408","FINGER_2":"272406","TRINKET_1":"22321","TRINKET_2":"13965","MAIN_HAND":"279910","RANGED":"18680"},"spec":"Marksmanship"}},{"name":"Агроссх Мьелнирович","slug":"mage","race":"Undead","level":58,"key":"агроссх-мьелнирович","info":{"date":"2026-12-14","gear":{"HEAD":"270093","NECK":"6723","SHOULDER":"4197","BACK":"19121","CHEST":"9415","WRIST":"11917","HANDS":"18083","WAIST":"10771","LEGS":"7469","FEET":"287007","FINGER_1":"275043","FINGER_2":"270081","TRINKET_1":"270225","TRINKET_2":"10455","MAIN_HAND":"10844","RANGED":"19118"},"spec":"Frost"}},{"name":"Triot Pale","slug":"priest","race":"Undead","level":51,"key":"triot-pale","info":{"date":"2026-12-17","gear":{"HEAD":"7720","NECK":"279833","SHOULDER":"4197","BACK":"19121","CHEST":"10021","WRIST":"279860","HANDS":"18083","WAIST":"16975","LEGS":"274999","FEET":"279843","FINGER_1":"275043","FINGER_2":"286428","TRINKET_1":"276744","TRINKET_2":"270225","MAIN_HAND":"274647","OFF_HAND":"6803","RANGED":"17745"},"spec":"Shadow Magic"}},{"name":"Teraist Rayban","slug":"shaman","race":"Orc","level":60,"key":"teraist-rayban","info":{"date":"2026-12-15","gear":{"HEAD":"9534","NECK":"17707","SHOULDER":"272648","BACK":"19121","CHEST":"272487","WRIST":"16671","HANDS":"16672","WAIST":"16673","LEGS":"274657","FEET":"16670","FINGER_1":"11118","FINGER_2":"17045","TRINKET_1":"13968","TRINKET_2":"274444","MAIN_HAND":"11922","OFF_HAND":"13205","RANGED":"272431"},"spec":"Elemental Combat"}},{"name":"Охо Род","slug":"druid","race":"Tauren","level":59,"key":"охо-род","info":{"date":"2026-12-03","gear":{"HEAD":"9479","NECK":"19159","SHOULDER":"10774","BACK":"10776","CHEST":"9473","WRIST":"270100","HANDS":"7443","WAIST":"6421","LEGS":"274602","FEET":"12470","FINGER_1":"6414","FINGER_2":"9533","TRINKET_1":"276895","TRINKET_2":"274444","MAIN_HAND":"9477"},"spec":"Feral Combat"}},{"name":"Mino Cat","slug":"druid","race":"Tauren","level":60,"key":"mino-cat","info":{"date":"2026-12-16","gear":{"HEAD":"260212","NECK":"279833","SHOULDER":"16718","BACK":"18389","CHEST":"14626","WRIST":"16714","HANDS":"13184","WAIST":"18391","LEGS":"11823","FEET":"22275","FINGER_1":"286428","FINGER_2":"12545","TRINKET_1":"276744","TRINKET_2":"270225","MAIN_HAND":"11932","RANGED":"263411"},"spec":"Restoration"}},{"name":"Tom Farr","slug":"paladin","race":"Undead","level":60,"key":"tom-farr","info":{"date":"2026-12-14","gear":{"HEAD":"16727","NECK":"19491","SHOULDER":"16729","BACK":"272414","CHEST":"250594","WRIST":"16722","HANDS":"16724","WAIST":"16723","LEGS":"280024","FEET":"13070","FINGER_1":"270119","FINGER_2":"22255","TRINKET_1":"13965","TRINKET_2":"270225","MAIN_HAND":"12583","RANGED":"272435"},"spec":"Retribution"}},{"name":"Maksustomsk Maksustomsk","slug":"hunter","race":"Orc","level":55,"key":"maksustomsk-maksustomsk","info":{"date":"2026-12-17","gear":{"HEAD":"270117","NECK":"19159","SHOULDER":"274996","BACK":"14261","CHEST":"281299","WRIST":"270110","HANDS":"8110","WAIST":"6425","LEGS":"276746","FEET":"9398","FINGER_1":"9533","FINGER_2":"276734","TRINKET_1":"19120","TRINKET_2":"10455","MAIN_HAND":"275001","RANGED":"13022"},"spec":"Beast Mastery"}},{"name":"Loortz Burton","slug":"paladin","race":"Undead","level":60,"key":"loortz-burton","info":{"date":"2026-12-16","gear":{"HEAD":"22223","NECK":"279833","SHOULDER":"11632","BACK":"19121","CHEST":"12422","WRIST":"16722","HANDS":"16724","WAIST":"16723","LEGS":"287013","FEET":"260185","FINGER_1":"18522","FINGER_2":"17045","TRINKET_1":"270225","TRINKET_2":"19120","MAIN_HAND":"280056","RANGED":"22401"},"spec":"Retribution"}},{"name":"Kataich Undertaker","slug":"paladin","race":"Undead","level":60,"key":"kataich-undertaker","info":{"date":"2026-12-17","gear":{"HEAD":"16727","NECK":"15411","SHOULDER":"16729","BACK":"12967","CHEST":"10845","WRIST":"226985","HANDS":"226990","WAIST":"226986","LEGS":"16728","FEET":"16725","FINGER_1":"272408","FINGER_2":"272409","TRINKET_1":"11810","TRINKET_2":"17774","MAIN_HAND":"280056","RANGED":"23201"},"spec":"Retribution"}},{"name":"Ginry Wirw","slug":"warlock","race":"Undead","level":33,"key":"ginry-wirw","info":{"date":"2026-12-16","gear":{"HEAD":"7357","NECK":"281265","SHOULDER":"270046","BACK":"15468","CHEST":"7065","WRIST":"6407","HANDS":"14377","WAIST":"9799","LEGS":"7368","FEET":"14195","FINGER_1":"3739","FINGER_2":"15467","TRINKET_1":"276895","MAIN_HAND":"6505","RANGED":"217287"},"spec":"Affliction"}},{"name":"Meilo Suffering","slug":"shaman","race":"Orc","level":35,"key":"meilo-suffering","info":{"date":"2026-12-16","gear":{"HEAD":"6720","NECK":"286984","SHOULDER":"273047","BACK":"9847","CHEST":"273038","WRIST":"271732","HANDS":"10413","WAIST":"15469","LEGS":"9624","FEET":"10411","FINGER_1":"273032","FINGER_2":"6414","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"280604","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Nobody Awful","slug":"rogue","race":"Undead","level":27,"key":"nobody-awful","info":{"date":"2026-11-23","gear":{"HEAD":"3732","NECK":"281265","SHOULDER":"270023","BACK":"4706","CHEST":"3750","WRIST":"279875","HANDS":"6586","WAIST":"6558","LEGS":"270020","FEET":"3741","FINGER_1":"6414","FINGER_2":"277210","MAIN_HAND":"271204","OFF_HAND":"251485","RANGED":"281660"},"spec":"Combat"}},{"name":"Korbn Dallas","slug":"paladin","race":"Undead","level":43,"key":"korbn-dallas","info":null},{"name":"Chaos Pewpew","slug":"hunter","race":"Orc","level":39,"key":"chaos-pewpew","info":{"date":"2026-12-15","gear":{"HEAD":"6720","NECK":"273049","SHOULDER":"14182","BACK":"16658","CHEST":"273038","WRIST":"15462","HANDS":"10413","WAIST":"16659","LEGS":"9624","FEET":"251963","FINGER_1":"6748","FINGER_2":"5351","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"279844","RANGED":"274084"},"spec":"Beast Mastery"}},{"name":"Вялый Дед","slug":"warlock","race":"Undead","level":35,"key":"вялый-дед","info":{"date":"2026-12-15","gear":{"HEAD":"14410","NECK":"273049","SHOULDER":"273051","BACK":"4732","CHEST":"273044","WRIST":"4036","HANDS":"286989","WAIST":"273039","LEGS":"286988","FEET":"286987","FINGER_1":"12010","FINGER_2":"9447","MAIN_HAND":"273053","OFF_HAND":"2565","RANGED":"7001"},"spec":"Destruction"}},{"name":"Bublik Na","slug":"priest","race":"Undead","level":45,"key":"bublik-na","info":{"date":"2026-12-11","gear":{"HEAD":"14189","NECK":"12029","SHOULDER":"273051","BACK":"6901","CHEST":"273044","WRIST":"9793","HANDS":"286989","WAIST":"273039","LEGS":"286988","FEET":"286987","FINGER_1":"273031","FINGER_2":"279845","TRINKET_1":"280766","TRINKET_2":"3456","MAIN_HAND":"7713","RANGED":"6806"},"spec":"Discipline"}},{"name":"Черный Клык","slug":"warlock","race":"Troll","level":41,"key":"черный-клык","info":{"date":"2026-12-15","gear":{"HEAD":"14246","NECK":"5003","SHOULDER":"4197","BACK":"7524","CHEST":"274611","WRIST":"279883","HANDS":"14253","WAIST":"14258","LEGS":"14257","FEET":"279843","FINGER_1":"4135","FINGER_2":"11987","MAIN_HAND":"279886","OFF_HAND":"15108","RANGED":"7001"},"spec":"Affliction"}},{"name":"Про Тер","slug":"druid","race":"Tauren","level":59,"key":"про-тер","info":{"date":"2026-12-02","gear":{"HEAD":"275002","NECK":"275004","SHOULDER":"10774","BACK":"274612","CHEST":"277221","WRIST":"270032","HANDS":"9632","WAIST":"273041","LEGS":"9414","FEET":"9398","FINGER_1":"9533","FINGER_2":"274642","TRINKET_1":"280766","TRINKET_2":"273840","MAIN_HAND":"9416","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Гаррет Несломленный","slug":"paladin","race":"Undead","level":44,"key":"гаррет-несломленный","info":{"date":"2026-11-30","gear":{"HEAD":"7719","NECK":"4430","SHOULDER":"273028","BACK":"273045","CHEST":"2870","WRIST":"10333","HANDS":"10331","WAIST":"10329","LEGS":"274161","FEET":"271211","FINGER_1":"6414","FINGER_2":"9447","TRINKET_1":"280766","TRINKET_2":"3456","MAIN_HAND":"6692","OFF_HAND":"6725"},"spec":"Protection"}},{"name":"Kas Venom","slug":"rogue","race":"Undead","level":56,"key":"kas-venom","info":{"date":"2026-12-17","gear":{"HEAD":"11735","NECK":"19159","SHOULDER":"22241","BACK":"274612","CHEST":"15064","WRIST":"13120","HANDS":"15063","WAIST":"13118","LEGS":"15062","FEET":"11675","FINGER_1":"22255","FINGER_2":"9533","TRINKET_1":"19120","TRINKET_2":"12846","MAIN_HAND":"13036","OFF_HAND":"8190","RANGED":"274643"},"spec":"Subtlety"}},{"name":"Темный Светлый","slug":"priest","race":"Undead","level":60,"key":"темный-светлый","info":{"date":"2026-12-15","gear":{"HEAD":"226947","NECK":"18723","SHOULDER":"226951","BACK":"13386","CHEST":"226945","WRIST":"226949","HANDS":"226950","WAIST":"272394","LEGS":"226946","FEET":"226952","FINGER_1":"272407","FINGER_2":"16058","TRINKET_1":"19990","TRINKET_2":"18469","MAIN_HAND":"13360","OFF_HAND":"15805","RANGED":"22408"},"spec":"Holy"}},{"name":"Мог Безжалостный","slug":"warrior","race":"Tauren","level":33,"key":"мог-безжалостный","info":{"date":"2026-12-12","gear":{"HEAD":"15533","NECK":"5002","SHOULDER":"15698","BACK":"14582","CHEST":"2870","WRIST":"2868","HANDS":"16978","WAIST":"9405","LEGS":"13010","FEET":"7417","FINGER_1":"6693","FINGER_2":"6749","TRINKET_1":"274152","TRINKET_2":"276895","MAIN_HAND":"6687","RANGED":"274160"},"spec":"Arms"}},{"name":"Градимир Кровогрив","slug":"druid","race":"Tauren","level":39,"key":"градимир-кровогрив","info":{"date":"2026-12-15","gear":{"HEAD":"252512","NECK":"7731","SHOULDER":"5964","BACK":"13121","CHEST":"4119","WRIST":"270032","HANDS":"7756","WAIST":"252459","LEGS":"4108","FEET":"251963","FINGER_1":"6321","FINGER_2":"11972","TRINKET_1":"3456","TRINKET_2":"280766","MAIN_HAND":"279885","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Ырога Синяк","slug":"rogue","race":"Windshaper Skyborne","level":60,"key":"ырога-синяк","info":{"date":"2026-12-17","gear":{"HEAD":"18325","NECK":"19159","SHOULDER":"17749","BACK":"19982","CHEST":"10264","WRIST":"18375","HANDS":"18344","WAIST":"10259","LEGS":"270115","FEET":"20255","FINGER_1":"9533","FINGER_2":"276734","TRINKET_1":"276337","TRINKET_2":"18465","MAIN_HAND":"280021","OFF_HAND":"279474","RANGED":"270106"},"spec":"Subtlety"}},{"name":"Monsieur Adventurer","slug":"priest","race":"Undead","level":55,"key":"monsieur-adventurer","info":{"date":"2026-12-13","gear":{"HEAD":"10041","NECK":"1315","SHOULDER":"19507","BACK":"19121","CHEST":"10806","WRIST":"16683","HANDS":"16684","WAIST":"16685","LEGS":"11123","FEET":"13100","FINGER_1":"286428","FINGER_2":"13096","TRINKET_1":"270225","TRINKET_2":"19990","MAIN_HAND":"287025","RANGED":"20082"},"spec":"Shadow Magic"}},{"name":"Меровин Первый","slug":"warrior","race":"Windshaper Skyborne","level":16,"key":"меровин-первый","info":{"date":"2026-11-23","gear":{"BACK":"14724","CHEST":"3306","WRIST":"14147","HANDS":"14726","WAIST":"2857","LEGS":"15485","FEET":"6350","FINGER_1":"264908","MAIN_HAND":"12976","OFF_HAND":"15494","RANGED":"4576"},"spec":"Arms"}},{"name":"Регар Зверь","slug":"hunter","race":"Orc","level":58,"key":"регар-зверь","info":{"date":"2026-12-16","gear":{"HEAD":"274644","NECK":"19159","SHOULDER":"22212","BACK":"284866","CHEST":"11820","WRIST":"12112","HANDS":"11730","WAIST":"22207","LEGS":"15646","FEET":"11627","FINGER_1":"9533","FINGER_2":"275044","TRINKET_1":"286556","TRINKET_2":"19120","MAIN_HAND":"13059","RANGED":"13022"},"spec":"Beast Mastery"}},{"name":"Poga Sham","slug":"shaman","race":"Troll","level":60,"key":"poga-sham","info":{"date":"2026-12-14","gear":{"HEAD":"270117","NECK":"19159","SHOULDER":"22212","BACK":"20219","CHEST":"11820","WRIST":"227017","HANDS":"227022","WAIST":"227018","LEGS":"11749","FEET":"16670","FINGER_1":"275044","FINGER_2":"260219","TRINKET_1":"280074","TRINKET_2":"19120","MAIN_HAND":"280056","RANGED":"22395"},"spec":"Enhancement"}},{"name":"Plohoy Rem","slug":"mage","race":"Undead","level":55,"key":"plohoy-rem","info":{"date":"2026-12-16","gear":{"HEAD":"10041","NECK":"20037","SHOULDER":"13013","BACK":"10174","CHEST":"14136","WRIST":"286998","HANDS":"10019","WAIST":"254039","LEGS":"253989","FEET":"13101","FINGER_1":"275043","FINGER_2":"942","TRINKET_1":"274615","TRINKET_2":"276744","MAIN_HAND":"20035","OFF_HAND":"1992","RANGED":"15280"},"spec":"Frost"}},{"name":"Акапулько Айайайай","slug":"shaman","race":"Troll","level":57,"key":"акапулько-айайайай","info":{"date":"2026-12-15","gear":{"HEAD":"10123","NECK":"19159","SHOULDER":"10237","BACK":"10212","CHEST":"10118","WRIST":"13135","HANDS":"15662","WAIST":"16673","LEGS":"10124","FEET":"10119","FINGER_1":"275044","FINGER_2":"17713","TRINKET_1":"276895","TRINKET_2":"17774","MAIN_HAND":"15271","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Hypnomoo Dreamwalker","slug":"druid","race":"Tauren","level":60,"key":"hypnomoo-dreamwalker","info":{"date":"2026-12-04","gear":{"HEAD":"11925","NECK":"11755","SHOULDER":"11871","BACK":"11930","CHEST":"22274","WRIST":"270124","HANDS":"16712","WAIST":"11866","LEGS":"270115","FEET":"12470","FINGER_1":"9533","FINGER_2":"22255","TRINKET_1":"17774","TRINKET_2":"260308","MAIN_HAND":"11809","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Calm Disaster","slug":"paladin","race":"Undead","level":44,"key":"calm-disaster","info":{"date":"2026-12-15","gear":{"HEAD":"9394","NECK":"274385","SHOULDER":"10092","BACK":"4326","CHEST":"250540","WRIST":"8273","HANDS":"13071","WAIST":"286993","LEGS":"13074","FEET":"7933","FINGER_1":"270081","FINGER_2":"6750","TRINKET_1":"3456","TRINKET_2":"280766","MAIN_HAND":"9425"},"spec":"Retribution"}},{"name":"Cruel Grase","slug":"priest","race":"Undead","level":44,"key":"cruel-grase","info":{"date":"2026-12-13","gear":{"HEAD":"7720","NECK":"10824","SHOULDER":"19507","BACK":"274613","CHEST":"9415","WRIST":"7475","HANDS":"7471","WAIST":"14255","LEGS":"9407","FEET":"274294","FINGER_1":"274295","FINGER_2":"11118","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"7721","OFF_HAND":"273052","RANGED":"274425"},"spec":"Holy"}},{"name":"Unshrivn Kohl","slug":"paladin","race":"Undead","level":47,"key":"unshrivn-kohl","info":{"date":"2026-11-17","gear":{"NECK":"281265","SHOULDER":"270023","BACK":"6629","CHEST":"2989","WRIST":"276722","HANDS":"271208","WAIST":"271201","LEGS":"271209","FEET":"270009","FINGER_1":"6414","FINGER_2":"281673","MAIN_HAND":"251533"},"spec":"Retribution"}},{"name":"Шамче Провидец","slug":"shaman","race":"Tauren","level":60,"key":"шамче-провидец","info":{"date":"2026-12-17","gear":{"HEAD":"274644","NECK":"275004","SHOULDER":"22212","BACK":"18328","CHEST":"11926","WRIST":"17714","HANDS":"18349","WAIST":"227010","LEGS":"16719","FEET":"10846","FINGER_1":"286428","FINGER_2":"12545","TRINKET_1":"270225","TRINKET_2":"19120","MAIN_HAND":"22208","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Prosevere Billybutcher","slug":"shaman","race":"Orc","level":60,"key":"prosevere-billybutcher","info":{"date":"2026-12-16","gear":{"HEAD":"20134","NECK":"15411","SHOULDER":"227019","BACK":"272414","CHEST":"276739","WRIST":"227017","HANDS":"227022","WAIST":"227018","LEGS":"227020","FEET":"227023","FINGER_1":"13098","FINGER_2":"18522","TRINKET_1":"22321","TRINKET_2":"13965","MAIN_HAND":"1263","RANGED":"23199"},"spec":"Enhancement"}},{"name":"Blessed Blad","slug":"paladin","race":"Undead","level":36,"key":"blessed-blad","info":{"date":"2026-12-16","gear":{"HEAD":"6720","NECK":"5003","SHOULDER":"15698","BACK":"6629","CHEST":"2870","WRIST":"15459","HANDS":"6906","WAIST":"250556","LEGS":"15470","FEET":"3482","FINGER_1":"12054","FINGER_2":"281673","TRINKET_1":"276895","MAIN_HAND":"282003"},"spec":"Retribution"}},{"name":"Lvstasik Staleonz","slug":"shaman","race":"Windshaper Skyborne","level":14,"key":"lvstasik-staleonz","info":{"date":"2026-11-23","gear":{"BACK":"1421","CHEST":"3288","WRIST":"263336","HANDS":"273876","WAIST":"263424","LEGS":"263307","FEET":"273875","FINGER_1":"264908","MAIN_HAND":"257346","OFF_HAND":"263305"},"spec":"Elemental Combat"}},{"name":"Bloom Lola","slug":"rogue","race":"Orc","level":60,"key":"bloom-lola","info":{"date":"2026-12-17","gear":{"HEAD":"287019","NECK":"19159","SHOULDER":"22241","BACK":"274035","CHEST":"12793","WRIST":"226830","HANDS":"15063","WAIST":"16713","LEGS":"15062","FEET":"287021","FINGER_1":"275831","FINGER_2":"9533","TRINKET_1":"10455","TRINKET_2":"19120","MAIN_HAND":"12621","OFF_HAND":"280021","RANGED":"280020"},"spec":"Subtlety"}},{"name":"Excelsior Way","slug":"warlock","race":"Orc","level":28,"key":"excelsior-way","info":{"date":"2026-12-16","gear":{"HEAD":"279391","NECK":"277203","SHOULDER":"4315","BACK":"4311","CHEST":"271206","WRIST":"251486","HANDS":"286979","WAIST":"253885","LEGS":"7046","FEET":"6482","FINGER_1":"5313","FINGER_2":"281673","MAIN_HAND":"251534","RANGED":"8071"},"spec":"Affliction"}},{"name":"Габриэль Кроу","slug":"hunter","race":"Windshaper Skyborne","level":60,"key":"габриэль-кроу","info":{"date":"2026-12-16","gear":{"HEAD":"16677","NECK":"15411","SHOULDER":"15628","BACK":"10224","CHEST":"15787","WRIST":"226885","HANDS":"226883","WAIST":"226888","LEGS":"13130","FEET":"16675","FINGER_1":"9533","FINGER_2":"13217","TRINKET_1":"260308","TRINKET_2":"13382","MAIN_HAND":"13952","OFF_HAND":"13246","RANGED":"18680"},"spec":"Survival"}},{"name":"Pike Reverend","slug":"paladin","race":"Undead","level":49,"key":"pike-reverend","info":{"date":"2026-12-01","gear":{"HEAD":"15540","NECK":"273088","SHOULDER":"279842","BACK":"4643","CHEST":"273035","WRIST":"251965","HANDS":"15560","WAIST":"273846","LEGS":"9625","FEET":"273042","FINGER_1":"9588","FINGER_2":"6414","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"16886","OFF_HAND":"6725"},"spec":"Protection"}},{"name":"Traxer Milk","slug":"shaman","race":"Tauren","level":35,"key":"traxer-milk","info":{"date":"2026-12-14","gear":{"HEAD":"4052","NECK":"273457","SHOULDER":"9807","BACK":"284383","CHEST":"273038","WRIST":"274742","HANDS":"16741","WAIST":"16987","LEGS":"270037","FEET":"251963","FINGER_1":"6414","FINGER_2":"281673","TRINKET_1":"273643","MAIN_HAND":"279844","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Кап Капских","slug":"warrior","race":"Tauren","level":38,"key":"кап-капских","info":{"date":"2026-12-13","gear":{"HEAD":"6686","NECK":"12029","SHOULDER":"4443","BACK":"279848","CHEST":"9866","WRIST":"274599","HANDS":"4107","WAIST":"16659","LEGS":"6671","FEET":"3741","FINGER_1":"13097","FINGER_2":"6749","MAIN_HAND":"13042","RANGED":"274604"},"spec":"Arms"}},{"name":"Jaho Green","slug":"rogue","race":"Orc","level":60,"key":"jaho-green","info":{"date":"2026-12-16","gear":{"HEAD":"19984","NECK":"15411","SHOULDER":"276741","BACK":"19982","CHEST":"275708","WRIST":"226830","HANDS":"16712","WAIST":"16713","LEGS":"16709","FEET":"17728","FINGER_1":"9533","FINGER_2":"275044","TRINKET_1":"19120","TRINKET_2":"276337","MAIN_HAND":"17705","OFF_HAND":"10823","RANGED":"13380"},"spec":"Combat"}},{"name":"Няки Беласлава","slug":"warrior","race":"Windshaper Skyborne","level":56,"key":"няки-беласлава","info":{"date":"2026-12-12","gear":{"HEAD":"20521","NECK":"19159","SHOULDER":"20517","BACK":"10138","CHEST":"10775","WRIST":"13076","HANDS":"7938","WAIST":"276742","LEGS":"17711","FEET":"250546","FINGER_1":"17713","FINGER_2":"275045","TRINKET_1":"1490","TRINKET_2":"17774","MAIN_HAND":"2815","OFF_HAND":"1979","RANGED":"9400"},"spec":"Protection"}},{"name":"Harry Dotterv","slug":"warlock","race":"Undead","level":60,"key":"harry-dotterv","info":{"date":"2026-12-17","gear":{"HEAD":"272643","NECK":"279833","SHOULDER":"11624","BACK":"19085","CHEST":"11924","WRIST":"226907","HANDS":"226911","WAIST":"226905","LEGS":"280025","FEET":"272552","FINGER_1":"275740","FINGER_2":"275738","TRINKET_1":"18467","TRINKET_2":"270225","MAIN_HAND":"13161","RANGED":"13534"},"spec":"Affliction"}},{"name":"Kiyo Ru","slug":"druid","race":"Windshaper Skyborne","level":51,"key":"kiyo-ru","info":{"date":"2026-12-17","gear":{"HEAD":"9534","NECK":"19159","SHOULDER":"270098","BACK":"14292","CHEST":"11876","WRIST":"4059","HANDS":"19119","WAIST":"11909","LEGS":"270122","FEET":"270104","FINGER_1":"275043","FINGER_2":"5011","TRINKET_1":"276895","TRINKET_2":"19120","MAIN_HAND":"279480","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Ма Ша","slug":"mage","race":"Troll","level":28,"key":"ма-ша","info":{"date":"2026-12-13","gear":{"HEAD":"279391","NECK":"277203","SHOULDER":"4315","BACK":"2580","CHEST":"7510","WRIST":"251486","HANDS":"4768","WAIST":"14173","LEGS":"7046","FEET":"4320","FINGER_1":"5313","FINGER_2":"281673","MAIN_HAND":"251534","RANGED":"8071"},"spec":"Arcane"}},{"name":"Serj Aventine","slug":"shaman","race":"Troll","level":50,"key":"serj-aventine","info":{"date":"2026-12-16","gear":{"HEAD":"279448","NECK":"274955","SHOULDER":"279829","BACK":"15624","CHEST":"277221","WRIST":"276736","HANDS":"10331","WAIST":"10329","LEGS":"270074","FEET":"4109","FINGER_1":"275044","FINGER_2":"9533","TRINKET_1":"275009","TRINKET_2":"4130","MAIN_HAND":"9425","RANGED":"249398"},"spec":"Enhancement"}},{"name":"Гравицапо Злобный","slug":"warrior","race":"Windshaper Skyborne","level":60,"key":"гравицапо-злобный","info":{"date":"2026-12-16","gear":{"HEAD":"11746","NECK":"11755","SHOULDER":"9476","BACK":"11311","CHEST":"13394","WRIST":"226865","HANDS":"226870","WAIST":"226866","LEGS":"287013","FEET":"250546","FINGER_1":"18315","FINGER_2":"275000","TRINKET_1":"20130","TRINKET_2":"19120","MAIN_HAND":"18044","OFF_HAND":"279831","RANGED":"9400"},"spec":"Protection"}},{"name":"Барнаулроман Тв","slug":"hunter","race":"Troll","level":22,"key":"барнаулроман-тв","info":{"date":"2026-12-13","gear":{"HEAD":"279391","NECK":"273088","BACK":"15519","CHEST":"2973","WRIST":"1844","HANDS":"5299","WAIST":"14373","LEGS":"10410","FEET":"15305","FINGER_1":"12053","FINGER_2":"5351","MAIN_HAND":"277288","OFF_HAND":"11855","RANGED":"11304"},"spec":"Beast Mastery"}},{"name":"Krosto Four","slug":"warlock","race":"Troll","level":32,"key":"krosto-four","info":{"date":"2026-12-16","gear":{"HEAD":"14189","NECK":"12020","SHOULDER":"14212","BACK":"15468","CHEST":"7065","WRIST":"251486","HANDS":"7433","WAIST":"7438","LEGS":"9851","FEET":"9845","FINGER_1":"1156","FINGER_2":"12010","MAIN_HAND":"15109","RANGED":"7001"},"spec":"Affliction"}},{"name":"Мифий Восточный","slug":"druid","race":"Windshaper Skyborne","level":59,"key":"мифий-восточный","info":{"date":"2026-12-16","gear":{"HEAD":"252485","NECK":"19159","SHOULDER":"272469","BACK":"276737","CHEST":"22274","WRIST":"272582","HANDS":"272614","WAIST":"280070","LEGS":"270115","FEET":"10801","FINGER_1":"22255","FINGER_2":"276734","TRINKET_1":"276743","TRINKET_2":"19120","MAIN_HAND":"19106","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Richer Richer","slug":"paladin","race":"Undead","level":53,"key":"richer-richer","info":{"date":"2026-12-11","gear":{"HEAD":"275006","NECK":"274955","SHOULDER":"287014","BACK":"271719","CHEST":"14835","WRIST":"270073","HANDS":"4072","WAIST":"9968","LEGS":"287013","FEET":"14951","FINGER_1":"6749","FINGER_2":"275045","TRINKET_1":"276895","TRINKET_2":"274648","MAIN_HAND":"279885"},"spec":"Retribution"}},{"name":"Комок Шерстии","slug":"warrior","race":"Orc","level":34,"key":"комок-шерстии","info":{"date":"2026-12-16","gear":{"HEAD":"3836","NECK":"273088","SHOULDER":"4443","BACK":"15579","CHEST":"2870","WRIST":"3835","HANDS":"6906","WAIST":"6742","LEGS":"250524","FEET":"3482","FINGER_1":"6414","FINGER_2":"6321","MAIN_HAND":"6975","RANGED":"274292"},"spec":"Arms"}},{"name":"Бычара Майк","slug":"warrior","race":"Tauren","level":13,"key":"бычара-майк","info":{"date":"2026-11-23","gear":{"BACK":"1733","CHEST":"15010","WRIST":"2643","HANDS":"4910","WAIST":"5328","LEGS":"3282","FEET":"2642","MAIN_HAND":"7328","OFF_HAND":"4967"},"spec":"Protection"}},{"name":"Samb Sambyko","slug":"mage","race":"Undead","level":52,"key":"samb-sambyko","info":{"date":"2026-12-11","gear":{"HEAD":"10041","NECK":"279833","SHOULDER":"17732","BACK":"274613","CHEST":"10021","WRIST":"11469","HANDS":"14253","WAIST":"17755","LEGS":"6903","FEET":"20641","FINGER_1":"270081","FINGER_2":"273031","TRINKET_1":"276744","TRINKET_2":"273643","MAIN_HAND":"17719","OFF_HAND":"221344","RANGED":"274655"},"spec":"Arcane"}},{"name":"Убило Сильно","slug":"druid","race":"Tauren","level":17,"key":"убило-сильно","info":{"date":"2026-11-23","gear":{"BACK":"9770","CHEST":"4243","WRIST":"15112","HANDS":"10401","WAIST":"9775","LEGS":"15312","FEET":"9776","MAIN_HAND":"4778"},"spec":"Feral Combat"}},{"name":"Belui Belui","slug":"druid","race":"Tauren","level":53,"key":"belui-belui","info":{"date":"2026-12-16","gear":{"HEAD":"270117","NECK":"19159","SHOULDER":"276741","BACK":"13109","CHEST":"22274","WRIST":"16710","HANDS":"252548","WAIST":"252520","LEGS":"270115","FEET":"17728","FINGER_1":"9533","FINGER_2":"7686","TRINKET_1":"19120","TRINKET_2":"17774","MAIN_HAND":"9416","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Марио Нет","slug":"paladin","race":"Undead","level":60,"key":"марио-нет","info":{"date":"2026-12-17","gear":{"HEAD":"22411","NECK":"9641","SHOULDER":"13533","BACK":"10249","CHEST":"15413","WRIST":"226985","HANDS":"226990","WAIST":"226986","LEGS":"11927","FEET":"16725","FINGER_1":"276396","FINGER_2":"12544","TRINKET_1":"11810","TRINKET_2":"19812","MAIN_HAND":"13015","OFF_HAND":"12602","RANGED":"22400"},"spec":"Protection"}},{"name":"Vervan Forever","slug":"druid","race":"Tauren","level":25,"key":"vervan-forever","info":{"date":"2026-12-11","gear":{"HEAD":"279391","SHOULDER":"14368","BACK":"2316","CHEST":"5317","WRIST":"7281","HANDS":"14572","WAIST":"10412","LEGS":"7282","FEET":"252425","FINGER_1":"5313","FINGER_2":"281252","MAIN_HAND":"276887","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Хонкай Анима","slug":"druid","race":"Windshaper Skyborne","level":9,"key":"хонкай-анима","info":null},{"name":"Зуг Гар","slug":"hunter","race":"Troll","level":28,"key":"зуг-гар","info":{"date":"2026-12-12","gear":{"HEAD":"279391","SHOULDER":"4251","BACK":"6667","CHEST":"5317","WRIST":"274742","HANDS":"5299","WAIST":"16987","LEGS":"5961","FEET":"2315","FINGER_1":"11967","FINGER_2":"5351","MAIN_HAND":"15444","RANGED":"13019"},"spec":"Marksmanship"}},{"name":"Нувроде Охотник","slug":"hunter","race":"Orc","level":33,"key":"нувроде-охотник","info":{"date":"2026-11-30","gear":{"HEAD":"6720","NECK":"15690","SHOULDER":"5964","BACK":"273654","CHEST":"7374","WRIST":"274742","HANDS":"6784","WAIST":"15587","LEGS":"14585","FEET":"16977","FINGER_1":"5351","FINGER_2":"15467","TRINKET_1":"276895","TRINKET_2":"7148","MAIN_HAND":"6738","OFF_HAND":"15213","RANGED":"6739"},"spec":"Marksmanship"}},{"name":"Троло Лололо","slug":"hunter","race":"Troll","level":52,"key":"троло-лололо","info":{"date":"2026-11-23","gear":{"NECK":"12040","SHOULDER":"273047","BACK":"271719","CHEST":"13110","WRIST":"9803","HANDS":"274159","WAIST":"273041","LEGS":"273022","FEET":"251963","FINGER_1":"6693","FINGER_2":"6748","TRINKET_1":"276895","TRINKET_2":"280766","MAIN_HAND":"1522","RANGED":"274293"},"spec":"Beast Mastery"}},{"name":"Undead Warlockz","slug":"warlock","race":"Undead","level":60,"key":"undead-warlockz","info":{"date":"2026-12-16","gear":{"HEAD":"22267","NECK":"12929","SHOULDER":"16701","BACK":"19121","CHEST":"11924","WRIST":"16703","HANDS":"10019","WAIST":"16702","LEGS":"13170","FEET":"18102","FINGER_1":"22433","FINGER_2":"12545","TRINKET_1":"18467","TRINKET_2":"13968","MAIN_HAND":"22335","RANGED":"12605"},"spec":"Demonology"}},{"name":"Bearing Death","slug":"priest","race":"Undead","level":38,"key":"bearing-death","info":{"date":"2026-12-11","gear":{"HEAD":"10289","NECK":"281265","SHOULDER":"12998","BACK":"6901","CHEST":"286978","WRIST":"271740","HANDS":"270030","WAIST":"273039","LEGS":"6282","FEET":"273024","FINGER_1":"273030","FINGER_2":"279845","TRINKET_1":"280766","MAIN_HAND":"271767","RANGED":"7001"},"spec":"Discipline"}},{"name":"Какандрий Великолепный","slug":"paladin","race":"Undead","level":24,"key":"какандрий-великолепный","info":{"date":"2026-12-12","gear":{"NECK":"281265","SHOULDER":"3480","BACK":"5444","CHEST":"271205","WRIST":"286981","HANDS":"2230","WAIST":"15528","LEGS":"271209","FEET":"273646","FINGER_1":"281673","FINGER_2":"6414","MAIN_HAND":"267369"},"spec":"Retribution"}},{"name":"Туз Лохватый","slug":"druid","race":"Tauren","level":58,"key":"туз-лохватый","info":{"date":"2026-11-27","gear":{"HEAD":"7441","NECK":"4430","SHOULDER":"5964","BACK":"14219","CHEST":"252450","WRIST":"270032","HANDS":"4253","WAIST":"252520","LEGS":"270083","FEET":"251963","FINGER_1":"6414","FINGER_2":"277208","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"271766","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Пассивная Регенерация","slug":"warrior","race":"Undead","level":36,"key":"пассивная-регенерация","info":{"date":"2026-12-14","gear":{"HEAD":"274291","NECK":"281265","SHOULDER":"270024","BACK":"6629","CHEST":"2870","WRIST":"13012","HANDS":"12994","WAIST":"273846","LEGS":"273048","FEET":"10332","FINGER_1":"17694","FINGER_2":"6414","TRINKET_1":"273840","MAIN_HAND":"16886","OFF_HAND":"7002","RANGED":"273029"},"spec":"Protection"}},{"name":"Heimdall Thatstheway","slug":"paladin","race":"Undead","level":60,"key":"heimdall-thatstheway","info":{"date":"2026-12-13","gear":{"HEAD":"16731","NECK":"11933","SHOULDER":"287014","BACK":"18689","CHEST":"13168","WRIST":"16735","HANDS":"16737","WAIST":"16736","LEGS":"11802","FEET":"16734","FINGER_1":"9533","FINGER_2":"17713","TRINKET_1":"270225","TRINKET_2":"19120","MAIN_HAND":"647","RANGED":"23201"},"spec":"Retribution"}},{"name":"Жма Пажилой","slug":"hunter","race":"Tauren","level":26,"key":"жма-пажилой","info":{"date":"2026-12-13","gear":{"HEAD":"279391","SHOULDER":"10657","BACK":"6667","CHEST":"6473","WRIST":"14569","HANDS":"5299","WAIST":"16987","LEGS":"6480","FEET":"10411","FINGER_1":"5351","FINGER_2":"5313","MAIN_HAND":"276888","OFF_HAND":"5279","RANGED":"5309"},"spec":"Beast Mastery"}},{"name":"Бабушка Ива","slug":"mage","race":"Undead","level":40,"key":"бабушка-ива","info":{"date":"2026-11-18","gear":{"SHOULDER":"10657","BACK":"15114","CHEST":"6465","WRIST":"9768","HANDS":"14124","WAIST":"253887","LEGS":"15449","FEET":"14129","FINGER_1":"11981","MAIN_HAND":"4575","RANGED":"8071"},"spec":"Frost"}},{"name":"Heavy Horn","slug":"warrior","race":"Orc","level":46,"key":"heavy-horn","info":{"date":"2026-12-16","gear":{"HEAD":"275006","NECK":"9641","SHOULDER":"287014","BACK":"274645","CHEST":"275005","WRIST":"274600","HANDS":"287012","WAIST":"10329","LEGS":"287013","FEET":"6412","FINGER_1":"275000","FINGER_2":"9533","TRINKET_1":"276895","TRINKET_2":"11122","MAIN_HAND":"286430","OFF_HAND":"7726","RANGED":"274643"},"spec":"Protection"}},{"name":"Фростгард Варвар","slug":"mage","race":"Troll","level":60,"key":"фростгард-варвар","info":{"date":"2026-12-12","gear":{"HEAD":"270099","NECK":"20037","SHOULDER":"11782","BACK":"11623","CHEST":"14136","WRIST":"11962","HANDS":"10019","WAIST":"12083","LEGS":"13170","FEET":"22231","FINGER_1":"275043","FINGER_2":"12545","TRINKET_1":"270225","TRINKET_2":"274641","MAIN_HAND":"20035","OFF_HAND":"18316","RANGED":"7514"},"spec":"Frost"}},{"name":"Xtra Rogue","slug":"rogue","race":"Undead","level":60,"key":"xtra-rogue","info":{"date":"2026-12-17","gear":{"HEAD":"13404","NECK":"15411","SHOULDER":"226826","BACK":"272414","CHEST":"11193","WRIST":"226830","HANDS":"15063","WAIST":"226832","LEGS":"15062","FEET":"226831","FINGER_1":"19325","FINGER_2":"272408","TRINKET_1":"18465","TRINKET_2":"13382","MAIN_HAND":"19324","OFF_HAND":"13368","RANGED":"19107"},"spec":"Assassination"}},{"name":"Месть Пушкина","slug":"hunter","race":"Troll","level":36,"key":"месть-пушкина","info":{"date":"2026-12-15","gear":{"HEAD":"7413","NECK":"12019","SHOULDER":"273047","BACK":"13108","CHEST":"273038","WRIST":"18948","HANDS":"15355","WAIST":"15148","LEGS":"9624","FEET":"15350","FINGER_1":"6414","FINGER_2":"9588","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"279844","RANGED":"274084"},"spec":"Beast Mastery"}},{"name":"Джуду Вуду","slug":"hunter","race":"Troll","level":23,"key":"джуду-вуду","info":{"date":"2026-12-12","gear":{"SHOULDER":"14573","BACK":"9794","CHEST":"4243","WRIST":"6583","HANDS":"4253","WAIST":"4249","LEGS":"14574","FEET":"252425","FINGER_1":"281268","FINGER_2":"5351","MAIN_HAND":"5540","OFF_HAND":"2236","RANGED":"3021"},"spec":"Beast Mastery"}},{"name":"Dvalin Wildfire","slug":"hunter","race":"Orc","level":43,"key":"dvalin-wildfire","info":{"date":"2026-12-16","gear":{"HEAD":"7456","NECK":"15690","SHOULDER":"16793","BACK":"279884","CHEST":"9866","WRIST":"270032","HANDS":"7756","WAIST":"286658","LEGS":"274602","FEET":"7458","FINGER_1":"13093","FINGER_2":"4135","MAIN_HAND":"274601","RANGED":"274604"},"spec":"Beast Mastery"}},{"name":"Пивная Жужелица","slug":"priest","race":"Undead","level":39,"key":"пивная-жужелица","info":{"date":"2026-12-16","gear":{"HEAD":"4322","NECK":"12030","SHOULDER":"19507","BACK":"274613","CHEST":"7054","WRIST":"4545","HANDS":"7433","WAIST":"6418","LEGS":"7062","FEET":"254001","FINGER_1":"6750","FINGER_2":"279845","MAIN_HAND":"2816","OFF_HAND":"6803","RANGED":"273043"},"spec":"Discipline"}},{"name":"Cpt Pepperoni","slug":"druid","race":"Tauren","level":56,"key":"cpt-pepperoni","info":{"date":"2026-11-30","gear":{"HEAD":"3020","NECK":"10769","SHOULDER":"9894","BACK":"7492","CHEST":"6682","WRIST":"15160","HANDS":"9861","WAIST":"9916","LEGS":"15157","FEET":"9917","FINGER_1":"9447","FINGER_2":"270081","MAIN_HAND":"866","RANGED":"263411"},"spec":"Restoration"}},{"name":"Сэр Пожелтел","slug":"priest","race":"Undead","level":29,"key":"сэр-пожелтел","info":{"date":"2026-12-13","gear":{"HEAD":"14178","NECK":"281265","SHOULDER":"6461","BACK":"15559","CHEST":"6324","WRIST":"7355","HANDS":"286979","WAIST":"6392","LEGS":"9797","FEET":"9820","FINGER_1":"11967","FINGER_2":"281252","MAIN_HAND":"272996","OFF_HAND":"15928","RANGED":"11289"},"spec":"Discipline"}},{"name":"Беги Брат","slug":"druid","race":"Tauren","level":35,"key":"беги-брат","info":{"date":"2026-12-13","gear":{"NECK":"15690","SHOULDER":"273047","BACK":"6745","CHEST":"273026","WRIST":"270032","HANDS":"9832","WAIST":"279846","LEGS":"9624","FEET":"9450","FINGER_1":"6414","FINGER_2":"17694","TRINKET_1":"276895","TRINKET_2":"280766","MAIN_HAND":"273037","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Оверхелминг Мейдж","slug":"mage","race":"Undead","level":43,"key":"оверхелминг-мейдж","info":{"date":"2026-11-25","gear":{"HEAD":"253977","NECK":"5002","SHOULDER":"4197","BACK":"271719","CHEST":"6465","WRIST":"271740","HANDS":"6565","WAIST":"286980","LEGS":"253943","FEET":"273024","FINGER_1":"6750","FINGER_2":"6414","TRINKET_1":"280766","TRINKET_2":"276895","MAIN_HAND":"15444","RANGED":"7001"},"spec":"Frost"}},{"name":"Chimba Limba","slug":"hunter","race":"Orc","level":30,"key":"chimba-limba","info":{"date":"2026-12-15","gear":{"HEAD":"279391","SHOULDER":"270023","BACK":"16990","CHEST":"270043","WRIST":"270032","HANDS":"270008","WAIST":"15469","LEGS":"15017","FEET":"9802","FINGER_1":"6414","FINGER_2":"17694","MAIN_HAND":"6505","RANGED":"273843"},"spec":"Survival"}},{"name":"Karumar Gosugor","slug":"shaman","race":"Orc","level":51,"key":"karumar-gosugor","info":{"date":"2026-12-15","gear":{"HEAD":"276105","NECK":"10769","SHOULDER":"13115","BACK":"15624","CHEST":"281299","WRIST":"7493","HANDS":"19119","WAIST":"281262","LEGS":"6690","FEET":"6423","FINGER_1":"11973","FINGER_2":"270081","TRINKET_1":"280766","MAIN_HAND":"9413","RANGED":"263412"},"spec":"Enhancement"}},{"name":"Локтар Локтар","slug":"warrior","race":"Orc","level":40,"key":"локтар-локтар","info":{"date":"2026-12-16","gear":{"HEAD":"9870","NECK":"13087","SHOULDER":"15698","BACK":"7483","CHEST":"10775","WRIST":"13199","HANDS":"7457","WAIST":"9405","LEGS":"287002","FEET":"1678","FINGER_1":"4135","FINGER_2":"10710","MAIN_HAND":"6802","OFF_HAND":"10767","RANGED":"274292"},"spec":"Protection"}},{"name":"Вду Тень","slug":"rogue","race":"Undead","level":26,"key":"вду-тень","info":{"date":"2026-12-17","gear":{"HEAD":"7997","SHOULDER":"270023","BACK":"5193","CHEST":"10399","WRIST":"279875","HANDS":"10401","WAIST":"10403","LEGS":"15336","FEET":"10402","FINGER_1":"6414","FINGER_2":"11965","MAIN_HAND":"5191","OFF_HAND":"280805","RANGED":"285292"},"spec":"Combat"}},{"name":"Перзунул Громобой","slug":"shaman","race":"Troll","level":48,"key":"перзунул-громобой","info":{"date":"2026-12-10","gear":{"HEAD":"6720","NECK":"12019","SHOULDER":"4197","BACK":"274149","CHEST":"274946","WRIST":"2032","HANDS":"277223","WAIST":"16975","LEGS":"270031","FEET":"7481","FINGER_1":"6750","FINGER_2":"9622","TRINKET_1":"276895","TRINKET_2":"2820","MAIN_HAND":"280607","OFF_HAND":"280696","RANGED":"263412"},"spec":"Elemental Combat"}},{"name":"Orma Gedon","slug":"paladin","race":"Undead","level":23,"key":"orma-gedon","info":{"date":"2026-12-14","gear":{"SHOULDER":"270024","BACK":"4695","CHEST":"6627","WRIST":"286981","HANDS":"271208","WAIST":"6548","LEGS":"271209","FEET":"271211","FINGER_1":"279867","FINGER_2":"11981","MAIN_HAND":"251533"},"spec":"Retribution"}},{"name":"Каваксий Балагур","slug":"hunter","race":"Tauren","level":56,"key":"каваксий-балагур","info":{"date":"2026-12-03","gear":{"HEAD":"10406","NECK":"12029","SHOULDER":"9872","BACK":"273045","CHEST":"273038","WRIST":"19508","HANDS":"273054","WAIST":"10412","LEGS":"10410","FEET":"7444","FINGER_1":"6414","FINGER_2":"4135","TRINKET_1":"273643","TRINKET_2":"276895","MAIN_HAND":"274601","RANGED":"274084"},"spec":"Beast Mastery"}},{"name":"Killa Pal","slug":"paladin","race":"Undead","level":25,"key":"killa-pal","info":{"date":"2026-12-14","gear":{"HEAD":"273645","NECK":"273088","SHOULDER":"13131","BACK":"14149","CHEST":"6627","WRIST":"286981","HANDS":"271208","WAIST":"271201","LEGS":"271209","FEET":"273646","FINGER_1":"6414","FINGER_2":"6321","MAIN_HAND":"6504","OFF_HAND":"6320"},"spec":"Protection"}},{"name":"Сидни Свуини","slug":"paladin","race":"Undead","level":60,"key":"сидни-свуини","info":{"date":"2026-12-16","gear":{"HEAD":"10749","NECK":"19159","SHOULDER":"13166","BACK":"20219","CHEST":"14624","WRIST":"13951","HANDS":"16724","WAIST":"13077","LEGS":"19117","FEET":"13381","FINGER_1":"275738","FINGER_2":"281288","TRINKET_1":"13382","TRINKET_2":"17759","MAIN_HAND":"19022","RANGED":"23201"},"spec":"Retribution"}},{"name":"Shoriz Loosebone","slug":"mage","race":"Undead","level":34,"key":"shoriz-loosebone","info":{"date":"2026-12-17","gear":{"HEAD":"7048","NECK":"273457","SHOULDER":"10657","BACK":"9822","CHEST":"9515","WRIST":"273036","HANDS":"279877","WAIST":"6780","LEGS":"7046","FEET":"15697","FINGER_1":"6414","FINGER_2":"273030","TRINKET_1":"276895","TRINKET_2":"280766","MAIN_HAND":"279844","RANGED":"273043"},"spec":"Frost"}},{"name":"Мамкин Хастлер","slug":"mage","race":"Undead","level":33,"key":"мамкин-хастлер","info":{"date":"2026-12-06","gear":{"BACK":"6378","CHEST":"7510","WRIST":"3323","HANDS":"6541","WAIST":"6539","LEGS":"271207","FEET":"271214","MAIN_HAND":"251534","RANGED":"5071"},"spec":"Frost"}},{"name":"Сова Анархист","slug":"druid","race":"Windshaper Skyborne","level":60,"key":"сова-анархист","info":{"date":"2026-12-17","gear":{"HEAD":"22267","NECK":"274384","SHOULDER":"15067","BACK":"19121","CHEST":"15066","WRIST":"226775","HANDS":"226777","WAIST":"226772","LEGS":"252486","FEET":"252532","FINGER_1":"275043","FINGER_2":"275738","TRINKET_1":"270225","TRINKET_2":"19120","MAIN_HAND":"281586","OFF_HAND":"7685","RANGED":"23197"},"spec":"Balance"}},{"name":"Крувик Блохоносец","slug":"druid","race":"Windshaper Skyborne","level":53,"key":"крувик-блохоносец","info":{"date":"2026-12-04","gear":{"HEAD":"15373","NECK":"12023","SHOULDER":"7532","BACK":"271810","CHEST":"4119","WRIST":"15172","HANDS":"287010","WAIST":"13117","LEGS":"274602","FEET":"4109","FINGER_1":"11996","FINGER_2":"9588","TRINKET_1":"276895","TRINKET_2":"280766","MAIN_HAND":"7723","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Лопой Попой","slug":"paladin","race":"Undead","level":34,"key":"лопой-попой","info":{"date":"2026-12-14","gear":{"HEAD":"6686","NECK":"277204","SHOULDER":"279842","BACK":"4643","CHEST":"2870","WRIST":"251965","HANDS":"3483","WAIST":"6742","LEGS":"250524","FEET":"3482","FINGER_1":"6414","FINGER_2":"11971","TRINKET_1":"276895","MAIN_HAND":"16886","OFF_HAND":"7002"},"spec":"Protection"}},{"name":"Потненький Шалунишка","slug":"priest","race":"Undead","level":20,"key":"потненький-шалунишка","info":{"date":"2026-12-14","gear":{"NECK":"281265","SHOULDER":"14368","BACK":"6378","CHEST":"286978","WRIST":"15452","HANDS":"286979","WAIST":"286980","LEGS":"271207","FEET":"271214","FINGER_1":"279867","FINGER_2":"11965","MAIN_HAND":"251534","RANGED":"11288"},"spec":"Discipline"}},{"name":"Браток Беги","slug":"hunter","race":"Tauren","level":29,"key":"браток-беги","info":{"date":"2026-12-12","gear":{"HEAD":"279391","NECK":"12028","SHOULDER":"14573","BACK":"16990","CHEST":"15471","WRIST":"9829","HANDS":"15125","WAIST":"5355","LEGS":"5961","FEET":"15121","FINGER_1":"15467","FINGER_2":"5313","MAIN_HAND":"6505","RANGED":"217314"},"spec":"Beast Mastery"}},{"name":"Horwut Tame","slug":"druid","race":"Tauren","level":21,"key":"horwut-tame","info":{"date":"2026-12-15","gear":{"HEAD":"4385","SHOULDER":"1793","BACK":"14149","CHEST":"15304","WRIST":"15453","HANDS":"270008","WAIST":"16608","LEGS":"15312","FEET":"273007","FINGER_2":"5351","MAIN_HAND":"270018","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Orhideya Tame","slug":"druid","race":"Tauren","level":21,"key":"orhideya-tame","info":{"date":"2026-12-13","gear":{"SHOULDER":"10657","BACK":"9770","CHEST":"6465","WRIST":"15112","HANDS":"4768","WAIST":"273089","LEGS":"6480","FEET":"4789","FINGER_1":"5351","MAIN_HAND":"6505","RANGED":"263411"},"spec":"Balance"}},{"name":"Упырь Озлобленный","slug":"mage","race":"Undead","level":18,"key":"упырь-озлобленный","info":{"date":"2026-12-16","gear":{"BACK":"5343","CHEST":"14150","WRIST":"15452","HANDS":"10637","WAIST":"253885","LEGS":"15449","FEET":"3274","FINGER_1":"5351","MAIN_HAND":"15444","RANGED":"11287"},"spec":"Frost"}},{"name":"Соня Самогон","slug":"priest","race":"Undead","level":44,"key":"соня-самогон","info":{"date":"2026-12-16","gear":{"HEAD":"275010","NECK":"10769","SHOULDER":"279889","BACK":"275050","CHEST":"10762","WRIST":"279860","HANDS":"273034","WAIST":"271210","LEGS":"6737","FEET":"279843","FINGER_1":"279845","FINGER_2":"286428","TRINKET_1":"273643","MAIN_HAND":"7721","OFF_HAND":"6803","RANGED":"277256"},"spec":"Discipline"}},{"name":"Тип Очек","slug":"warlock","race":"Undead","level":19,"key":"тип-очек","info":{"date":"2026-12-06","gear":{"BACK":"3449","CHEST":"4782","WRIST":"3365","HANDS":"1498","WAIST":"3442","LEGS":"281283","FEET":"14174","MAIN_HAND":"282064","RANGED":"5071"},"spec":"Affliction"}},{"name":"Панцу Доробо","slug":"paladin","race":"Undead","level":36,"key":"панцу-доробо","info":{"date":"2026-11-30","gear":{"HEAD":"279391","NECK":"281265","SHOULDER":"276720","BACK":"5969","CHEST":"3733","WRIST":"276722","HANDS":"276723","WAIST":"271201","LEGS":"15451","FEET":"3057","FINGER_1":"279867","FINGER_2":"281673","MAIN_HAND":"5322"},"spec":"Holy"}},{"name":"Stitch Blade","slug":"rogue","race":"Undead","level":38,"key":"stitch-blade","info":{"date":"2026-12-02","gear":{"NECK":"281265","SHOULDER":"4709","BACK":"286744","CHEST":"271212","WRIST":"3202","HANDS":"7285","WAIST":"15110","LEGS":"6587","FEET":"6582","FINGER_1":"6414","FINGER_2":"281673","MAIN_HAND":"6220","OFF_HAND":"2236","RANGED":"281660"},"spec":"Combat"}},{"name":"Errorat Forgotten","slug":"rogue","race":"Undead","level":34,"key":"errorat-forgotten","info":{"date":"2026-12-17","gear":{"HEAD":"15339","NECK":"281265","SHOULDER":"15116","BACK":"6314","CHEST":"270043","WRIST":"3230","HANDS":"9806","WAIST":"273041","LEGS":"273022","FEET":"251963","FINGER_1":"6414","FINGER_2":"277210","TRINKET_1":"276895","MAIN_HAND":"7761","OFF_HAND":"934","RANGED":"273033"},"spec":"Subtlety"}},{"name":"Новосибирск Форевер","slug":"paladin","race":"Undead","level":28,"key":"новосибирск-форевер","info":{"date":"2026-12-13","gear":{"HEAD":"3732","SHOULDER":"270024","BACK":"4706","CHEST":"271205","WRIST":"4534","HANDS":"6906","WAIST":"4697","LEGS":"3751","FEET":"276727","FINGER_1":"17694","FINGER_2":"6414","TRINKET_1":"273643","MAIN_HAND":"267369"},"spec":"Protection"}},{"name":"Несы Отхилю","slug":"priest","race":"Undead","level":29,"key":"несы-отхилю","info":{"date":"2026-12-16","gear":{"HEAD":"273645","NECK":"273457","SHOULDER":"12998","BACK":"6901","CHEST":"6324","WRIST":"271740","HANDS":"12977","WAIST":"6908","LEGS":"12987","FEET":"4320","FINGER_1":"5313","FINGER_2":"6414","TRINKET_2":"280766","MAIN_HAND":"6318","RANGED":"7001"},"spec":"Discipline"}},{"name":"Edgedze Nosferaty","slug":"priest","race":"Undead","level":37,"key":"edgedze-nosferaty","info":{"date":"2026-12-14","gear":{"HEAD":"7432","NECK":"281265","SHOULDER":"13103","BACK":"15153","CHEST":"9844","WRIST":"9846","HANDS":"9395","WAIST":"13105","LEGS":"14203","FEET":"9845","FINGER_1":"11971","FINGER_2":"13093","MAIN_HAND":"15226","OFF_HAND":"15918","RANGED":"13063"},"spec":"Shadow Magic"}},{"name":"Diman Vs","slug":"mage","race":"Undead","level":24,"key":"diman-vs","info":{"date":"2026-12-16","gear":{"HEAD":"7048","NECK":"281265","SHOULDER":"14182","BACK":"6667","CHEST":"5766","WRIST":"251486","HANDS":"12977","WAIST":"14173","LEGS":"7046","FEET":"6612","FINGER_1":"11981","FINGER_2":"281673","MAIN_HAND":"251534","RANGED":"11288"},"spec":"Frost"}},{"name":"Neuronix Ttv","slug":"paladin","race":"Undead","level":39,"key":"neuronix-ttv","info":{"date":"2026-12-16","gear":{"HEAD":"13127","NECK":"273088","SHOULDER":"279842","BACK":"271719","CHEST":"6627","WRIST":"251965","HANDS":"286992","WAIST":"250556","LEGS":"250494","FEET":"3482","FINGER_1":"6414","FINGER_2":"273032","TRINKET_1":"260802","TRINKET_2":"274152","MAIN_HAND":"267369"},"spec":"Retribution"}},{"name":"Шнайдер Ваис","slug":"paladin","race":"Undead","level":32,"key":"шнайдер-ваис","info":{"date":"2026-12-09","gear":{"HEAD":"273645","NECK":"281265","SHOULDER":"3480","BACK":"6314","CHEST":"271205","WRIST":"6550","HANDS":"271208","WAIST":"271201","LEGS":"271209","FEET":"6459","FINGER_1":"6414","FINGER_2":"6321","MAIN_HAND":"6641"},"spec":"Retribution"}},{"name":"Каин Моэрте","slug":"druid","race":"Tauren","level":25,"key":"каин-моэрте","info":{"date":"2026-12-15","gear":{"HEAD":"252504","SHOULDER":"5404","BACK":"274740","CHEST":"252490","WRIST":"274742","HANDS":"10413","WAIST":"252428","LEGS":"252501","FEET":"252425","FINGER_1":"279867","FINGER_2":"12007","MAIN_HAND":"5322","RANGED":"263411"},"spec":"Feral Combat"}},{"name":"Желтый Дед","slug":"rogue","race":"Undead","level":32,"key":"желтый-дед","info":{"date":"2026-12-14","gear":{"HEAD":"252504","NECK":"12047","SHOULDER":"9807","BACK":"16658","CHEST":"252490","WRIST":"270032","HANDS":"10413","WAIST":"16659","LEGS":"10410","FEET":"10411","FINGER_1":"17694","FINGER_2":"277210","TRINKET_1":"276895","TRINKET_2":"280766","MAIN_HAND":"16886","OFF_HAND":"1292","RANGED":"273033"},"spec":"Combat"}},{"name":"Ustin Mag","slug":"mage","race":"Undead","level":30,"key":"ustin-mag","info":{"date":"2026-12-11","gear":{"SHOULDER":"10657","BACK":"15309","CHEST":"14150","WRIST":"14148","HANDS":"14117","WAIST":"14131","LEGS":"15449","FEET":"3307","MAIN_HAND":"15444","RANGED":"5207"},"spec":"Frost"}},{"name":"Новосиб Рулит","slug":"warlock","race":"Orc","level":18,"key":"новосиб-рулит","info":{"date":"2026-12-14","gear":{"BACK":"15501","CHEST":"14150","WRIST":"15452","HANDS":"14367","WAIST":"14113","LEGS":"14097","FEET":"14174","MAIN_HAND":"281274","RANGED":"11288"},"spec":"Affliction"}},{"name":"Джон Рамбо","slug":"warlock","race":"Undead","level":58,"key":"джон-рамбо","info":{"date":"2026-12-16","gear":{"HEAD":"14281","NECK":"279833","SHOULDER":"11624","BACK":"19121","CHEST":"20530","WRIST":"279883","HANDS":"13253","WAIST":"12083","LEGS":"13170","FEET":"11822","FINGER_1":"12545","FINGER_2":"12038","TRINKET_1":"20534","TRINKET_2":"270225","MAIN_HAND":"20536","RANGED":"276735"},"spec":"Affliction"}},{"name":"Эндемик Омуль","slug":"hunter","race":"Tauren","level":60,"key":"эндемик-омуль","info":{"date":"2026-12-16","gear":{"HEAD":"18421","NECK":"280009","SHOULDER":"16708","BACK":"18734","CHEST":"14611","WRIST":"16681","HANDS":"16676","WAIST":"16680","LEGS":"18524","FEET":"16711","FINGER_1":"9533","FINGER_2":"13217","TRINKET_1":"19120","TRINKET_2":"280074","MAIN_HAND":"279910","RANGED":"280020"},"spec":"Beast Mastery"}},{"name":"Roks May","slug":"shaman","race":"Windshaper Skyborne","level":41,"key":"roks-may","info":{"date":"2026-12-11","gear":{"HEAD":"4048","NECK":"12019","SHOULDER":"9834","BACK":"15124","CHEST":"270043","WRIST":"7410","HANDS":"14583","WAIST":"16987","LEGS":"270031","FEET":"15131","FINGER_1":"6414","FINGER_2":"11968","TRINKET_1":"280766","MAIN_HAND":"3203","RANGED":"263412"},"spec":"Restoration"}},{"name":"Твоя Прэшма","slug":"rogue","race":"Troll","level":54,"key":"твоя-прэшма","info":{"date":"2026-12-16","gear":{"HEAD":"9479","NECK":"276740","SHOULDER":"274751","BACK":"8259","CHEST":"11193","WRIST":"13120","HANDS":"8260","WAIST":"13118","LEGS":"8262","FEET":"12470","FINGER_1":"9533","FINGER_2":"7552","TRINKET_1":"17774","TRINKET_2":"19120","MAIN_HAND":"17705","OFF_HAND":"279474","RANGED":"270106"},"spec":"Combat"}},{"name":"Moroes Foreverpvp","slug":"warrior","race":"Undead","level":58,"key":"moroes-foreverpvp","info":{"date":"2026-12-16","gear":{"HEAD":"20521","NECK":"19159","SHOULDER":"272637","BACK":"10231","CHEST":"272479","WRIST":"10377","HANDS":"272478","WAIST":"19087","LEGS":"272481","FEET":"272477","FINGER_1":"19325","FINGER_2":"9533","TRINKET_1":"274444","TRINKET_2":"19120","MAIN_HAND":"19323","RANGED":"274643"},"spec":"Arms"}},{"name":"Билли Бонсс","slug":"hunter","race":"Orc","level":51,"key":"билли-бонсс","info":{"date":"2026-12-11","gear":{"HEAD":"15602","NECK":"277981","SHOULDER":"274996","BACK":"9890","CHEST":"9928","WRIST":"7545","HANDS":"8347","WAIST":"252521","LEGS":"9933","FEET":"15614","FINGER_1":"275044","FINGER_2":"18586","TRINKET_1":"280766","TRINKET_2":"3456","MAIN_HAND":"279887","OFF_HAND":"275007","RANGED":"13039"},"spec":"Beast Mastery"}},{"name":"Хабар Свежеватель","slug":"hunter","race":"Orc","level":30,"key":"хабар-свежеватель","info":{"date":"2026-12-14","gear":{"HEAD":"279391","SHOULDER":"7415","BACK":"6667","CHEST":"5317","WRIST":"15331","HANDS":"7285","WAIST":"5355","LEGS":"5961","FEET":"16977","FINGER_1":"11984","FINGER_2":"5351","MAIN_HAND":"13016","RANGED":"15285"},"spec":"Beast Mastery"}},{"name":"Данлидан Гулданович","slug":"warlock","race":"Orc","level":28,"key":"данлидан-гулданович","info":{"date":"2026-12-17","gear":{"HEAD":"7050","SHOULDER":"4314","BACK":"2584","CHEST":"14150","WRIST":"9793","HANDS":"9795","WAIST":"9799","LEGS":"14165","FEET":"9792","FINGER_1":"11994","FINGER_2":"5351","MAIN_HAND":"15443","OFF_HAND":"16887","RANGED":"7001"},"spec":"Demonology"}},{"name":"Ушел Вотьму","slug":"priest","race":"Troll","level":50,"key":"ушел-вотьму","info":{"date":"2026-12-02","gear":{"HEAD":"277211","NECK":"277981","SHOULDER":"4197","BACK":"15468","CHEST":"271206","WRIST":"279883","HANDS":"273034","WAIST":"6392","LEGS":"6903","FEET":"286987","FINGER_1":"279845","FINGER_2":"6750","MAIN_HAND":"2816","OFF_HAND":"273137","RANGED":"7001"},"spec":"Shadow Magic"}},{"name":"Ignatiy Lapkin","slug":"mage","race":"Undead","level":57,"key":"ignatiy-lapkin","info":{"date":"2026-12-16","gear":{"HEAD":"272457","NECK":"19096","SHOULDER":"11624","BACK":"19121","CHEST":"272459","WRIST":"272454","HANDS":"22256","WAIST":"14309","LEGS":"274999","FEET":"18697","FINGER_1":"18586","FINGER_2":"11118","TRINKET_1":"274444","TRINKET_2":"274641","MAIN_HAND":"274606","RANGED":"276735"},"spec":"Frost"}},{"name":"Memoryof Zitzy","slug":"druid","race":"","level":22,"key":"memoryof-zitzy","pendingRoster":true,"info":{"date":"2026-12-17","gear":{"SHOULDER":"7352","BACK":"6629","CHEST":"6473","WRIST":"15453","HANDS":"10413","WAIST":"10412","LEGS":"10410","FEET":"10411","FINGER_1":"5351","MAIN_HAND":"6505"},"spec":"Feral Combat"}}]};
const originalGuild=new Map(members.map(p=>[p.name,{...p}]));
const apiSlots='HEAD NECK SHOULDER BACK CHEST WRIST HANDS WAIST LEGS FEET FINGER_1 FINGER_2 TRINKET_1 TRINKET_2 MAIN_HAND OFF_HAND RANGED'.split(' ');
const specMap={'Enhancement':'Совершенствование','Retribution':'Воздаяние','Beast Mastery':'Повелитель зверей','Frost':'Лёд','Protection':'Защита','Combat':'Бой','Affliction':'Колдовство','Discipline':'Послушание','Arms':'Оружие','Holy':'Свет','Shadow Magic':'Тьма','Marksmanship':'Стрельба','Elemental Combat':'Стихии','Survival':'Выживание','Subtlety':'Скрытность','Restoration':'Исцеление','Balance':'Баланс','Arcane':'Тайная магия','Destruction':'Разрушение','Demonology':'Демонология','Fury':'Неистовство','Fire':'Огонь','Assassination':'Ликвидация'};
let lastGuild='';
function loadGuild(g){
 if(!g||!Array.isArray(g.players)||g.players.length<75||!Number.isFinite(Date.parse(g.stamp))||g.stamp<=lastGuild)return;
 const next=[];
 for(const r of g.players){
  const c=data.find(d=>d.slug===r.slug);
  if(!c||!Number.isInteger(r.level)||r.level<1||r.level>60||typeof r.name!=='string'||!/^[-\p{L}0-9_]+$/u.test(r.key))throw Error('Состав');
  const link='https://outof.games/realms/forever/character/eu/'+encodeURIComponent(r.key)+'/';
  const base=originalGuild.get(r.name);
  const a=r.info;
  const spec=specMap[a?.spec]||null;
  const p={...(base||{name:r.name,slug:r.slug,race:({Orc:'Орк',Undead:'Нежить',Troll:'Тролль',Tauren:'Таурен'})[r.race]||'Орда',spec,role:c.builds.find(b=>b.spec===spec)?.role||'Уточнить',latest:null,yesterday:null,link}),key:r.key,level:r.level};
  if(a&&(!p.latest||a.date>=p.latest.date)){
   const items=apiSlots.map(k=>a.gear[k]||null);
   try{
    const {gear,gs}=resolveSet(p,items);
    if(gear.length)p.latest={gear,gs,level:r.level,date:a.date,link};
   }catch{p.incomplete=true}
  }
  if(p.latest)p.latest={...p.latest,level:Math.max(p.latest.level,r.level)};
  p.armory=p.latest;
  next.push(p);
 }
 if(new Set(next.map(p=>p.name)).size!==next.length)throw Error('Повтор');
 const selected=member?.name;
 const existing=new Map(members.map(p=>[p.name,p]));
 members.splice(0,members.length,...next.map(p=>{
  const before=existing.get(p.name);
  if(before?.stamp||before?.preview)return {...p,latest:before.latest,stamp:before.stamp,manualItems:before.manualItems,spec:before.spec,role:before.role,preview:before.preview,gearUnverified:false};
  return p;
 }));
 baseProfiles.splice(0,baseProfiles.length,...next.map(p=>({...p})));
 sortedRoster.splice(0,sortedRoster.length,...members);
 member=members.find(p=>p.name===selected)||null;
 lastGuild=g.stamp;
 el('guildStamp').textContent='Гильдия · '+members.length+'   /   Профили · '+members.filter(p=>p.armory).length+'   /   Сбор данных '+new Date(g.stamp).toLocaleString('ru-RU',{timeZone:'Europe/Minsk',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' МСК';
}
async function getGuild(){
 if(location.protocol==='file:')return;
 try{
  const res=await fetch('./guild.json',{credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error();
  const before=lastGuild;loadGuild(await res.json());if(lastGuild!==before){restoreLocalKits();refreshGuild()}
 }catch{if(!el('guildStamp').textContent.includes('копия'))el('guildStamp').textContent+=' · сохранённая копия'}
}
loadGuild(packedGuild);restoreLocalKits();populate();

if(serviceURL)syncGuild();else{el('syncNow').hidden=true;el('syncText').textContent='Локальный предпросмотр · изменения не публикуются'}


const queryParams=new URLSearchParams(location.search);
const initialPlayer=queryParams.get('player');
function selectLinkedPlayer(){
 const requested=queryParams.get('player');
 if(!requested||raidPage)return;
 const match=members.find(p=>p.name===requested);
 if(match){chooseMember(match);queryParams.delete('player')}
}
selectLinkedPlayer();render();drawRaid();

