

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
// The Russian client uses identical names for some different equipment types.
const ambiguousNames=new Set(),firstType=new Map();
for(const [ru,,,,,type] of Object.values(gearDB)){
 if(!ru)continue;
 const key=ru.toLowerCase();
 if(firstType.has(key)&&firstType.get(key)!==type)ambiguousNames.add(key);
 firstType.set(key,type);
}
function itemName(id,name){
 if(!name||!ambiguousNames.has(name.toLowerCase()))return name;
 const type=gearDB[id]?.[5];
 const hint=({9:'запястья',10:'кисти рук',13:'одноручное',17:'двуручное',21:'правая рука',22:'левая рука',23:'левая рука'})[type];
 return hint?name+' ('+hint+')':name;
}
function item([slot,ru,en,id,q,points]){
 const a=document.createElement('a');
 a.className='item'+(id===highlight?' found':'');
 a.href='https://www.wowhead.com/forever/ru/item='+id;a.target='_blank';a.rel='noopener';
 a.title=en+' · '+id+' · Wowhead';
 a.style.setProperty('--q',['#999','#eee','#84e893','#73bcff','#d09bff','#ffad54'][q]);
 if(build.parts?.includes(slot))a.classList.add('part');const image=new Image();image.referrerPolicy="no-referrer";image.onerror=()=>{image.onerror=null;image.src=cls.icon};image.src=images[id]||gearIcon(id)||cls.icon;image.alt='';
 const text=document.createElement('span'),label=document.createElement('small');
 label.textContent=slot;label.append(' · ',gsTag([slot,ru,en,id,q,points]));text.append(label,itemName(id,ru));a.append(image,text);return a;
}
let member=null;
const sortedRoster=[...members].sort((a,b)=>(b.latest?.gs??-1)-(a.latest?.gs??-1)||a.name.localeCompare(b.name,'ru'));
// Guild-confirmed roles apply before shared raid edits, without freezing gear.
const guildNotes=new Map([
 ['плюшевый-сердечный',{alias:'Пушистый',spec:'Медведь'}]
]);
function matchesPlayer(p,text,query){
 const terms=norm(query).trim().split(/[\s-]+/);
 const value=norm([text,p.key,guildNotes.get(p.key)?.alias].join(' '));
 return terms.every(term=>value.includes(term));
}
function populate(){
 const list=el('members'),filter=norm(el('filter').value);
 list.replaceChildren(new Option('Гильдия · '+members.length+'   /   Выбери своего персонажа…',''));
 for(const p of sortedRoster){
  const c=data.find(d=>d.slug===p.slug);
  const text=[p.name,c.name,p.spec&&('На рейд · '+p.spec),p.role,p.latest?.level||p.level,(p.latest?.gs??'—')+' ГС'].filter(Boolean).join(' · ');
  if(matchesPlayer(p,text,filter))list.add(new Option(text,p.name));
 }
 list.value=member?.name||'';
 if(list.selectedIndex<0)list.selectedIndex=0;
}
const queryParams=new URLSearchParams(location.search);
function defaultBuild(c,p){
 return c.builds.find(b=>b.spec===p.spec&&b.phase==='Пререйд')||c.builds.find(b=>b.spec===p.spec)||c.builds.find(b=>b.role===p.role)||c.builds[0];
}
function gearLink(p,c,target,limit){
 const player=p?'?player='+encodeURIComponent(p.name):'';
 const raid=p&&limit?'&from=raid&limit='+limit:'';
 return 'gear.html'+player+raid+'#'+data.indexOf(c)+'-'+c.builds.indexOf(target);
}
function chooseMember(p,preferred){
 member=p;highlight='';
 if(member){
  cls=data.find(c=>c.slug===p.slug);
  build=preferred||defaultBuild(cls,p);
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
const modelBounds=new Map();
function characterArt(pic,bounds,p,c){
 const src=/^\d+\/\d+\/\d+$/.test(p.renderId)?'https://render.worldofwarcraft.com/forever-eu/character/'+p.renderId+'-main-raw.png':'';
 function place(box){
  bounds.style.setProperty('--ratio',box.ratio);
  Object.assign(pic.style,{width:box.width+'%',left:box.offsetX+'%',top:box.offsetY+'%',visibility:'visible'});
 }
 function fallback(){
  pic.onload=pic.onerror=null;
  if(p.art){
   pic.src=p.art;place(p);
  }else{
   pic.removeAttribute('src');pic.style.visibility='hidden';
   bounds.dataset.missing='Модель недоступна';
  }
 }
 delete bounds.dataset.missing;
 pic.alt=p.name+' · '+c.name;
 if(!src)return fallback();
 pic.style.visibility='hidden';
 pic.crossOrigin='anonymous';pic.referrerPolicy='no-referrer';
 pic.onerror=fallback;
 pic.onload=()=>{
  if(modelBounds.has(src))return place(modelBounds.get(src));
  // Blizzard leaves transparent margins of different sizes around each model.
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const w=canvas.width=400,h=canvas.height=Math.round(w*pic.naturalHeight/pic.naturalWidth);
  if(!ctx||!h)return fallback();
  ctx.drawImage(pic,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  let l=w,t=h,r=0,b=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(pixels[(y*w+x)*4+3]<25)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(r<=l||b<=t)return fallback();
  const width=r-l+9,height=b-t+9;
  const box={ratio:width/height,width:100*w/width,offsetX:100*(4-l)/width,offsetY:100*(4-t)/height};
  modelBounds.set(src,box);place(box);
 };
 pic.src=src;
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
 const snapshot=member.showGame?member.armory:member.latest;
 el('heading').textContent=cls.name+' · '+(snapshot?.level||member.level)+' ур.';
 el('player').href=el('source').href=member.verifiedUrl||snapshot?.link||member.link;
 el('player').textContent=member.name+' · '+member.race+' ↗';
 characterArt(el('art'),el('bounds'),member,cls);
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
 const lines=[who,member.spec&&('На рейд · '+member.spec),role,(snapshot.updated?'WoW Forever Armory · ':member.preview?'Локальный комплект · ':member.stamp?'Изменено вручную · ':'Профиль от ')+date,'ГС ≈ '+snapshot.gs];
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
 const name=itemName(g[3],g[1]);
 return (g[0]==='Двуручное'&&name===g[1]?'Двуручное · ':'')+(type?type+' · ':'')+name;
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
    if(!pair.same&&pair.from.length&&pair.to.length&&pair.from[0][1].toLowerCase()===pair.to[0][1].toLowerCase()){
     link.querySelector('span').append(' · ID '+g[3]);
    }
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
 if(!member)characterArt(art,el('bounds'),{...p,art:neutral?.art||cls.art},cls);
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
 const url=gearLink(member,cls,build,queryParams.get('from')==='raid'?el('oLimit').value:null);
 if(location.href!==new URL(url,location.href).href)history.replaceState(null,'',url);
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
let raidFilter='Все 60';
function readiness(p,a,limit){
 const c=data.find(d=>d.slug===p.slug);
 const ref=c.builds.filter(b=>b.spec===p.spec&&b.phase==='Пререйд').sort((x,y)=>y.gs-x.gs)[0];
 const role=p.role,group=role==='Танк'?0:role==='Хил'?1:2;
 const level=p.level,threshold=ref?Math.ceil(Number(ref.gs)*limit/100):null;
 const shield=a?.gear.some(g=>gearDB[g[3]]?.[6]==='Shield'||weaponTypes[g[3]]==='Щит');
 const reason=level<60?'Нужен 60 ур.':
  !ref||role!==ref.role?'Укажите роль':
  !a?.gear.length||!Number.isFinite(a.gs)?'Укажите вещи':
  p.gearUnverified?'Проверьте комплект':
  group===0&&p.slug!=='druid'&&!shield?'Нужен щит':
  a.gs<threshold?'Не хватает '+(threshold-a.gs)+' ГС':'';
 return {p,c,a,role,group,level,threshold,reason,ready:!reason};
}
function raidButton(parent,title,key,tone){
 const btn=document.createElement('button');btn.textContent=title;
 btn.setAttribute('aria-pressed',String(raidFilter===key));
 if(tone)btn.style.setProperty('--tone',tone);
 btn.onclick=()=>{raidFilter=raidFilter===key?'Все 60':key;drawRaid()};
 parent.append(btn);return btn;
}
function drawRaid(){
 const limit=Number(el('oLimit').value);
 const rows=members.map(p=>readiness(p,p.latest,limit));
 const sixty=rows.filter(r=>r.level===60);
 const ready=sixty.filter(r=>r.ready);
 const roles=['Танк','Хил','ДД','РДД'];
 const byRole=sixty.filter(r=>roles.includes(r.role));
 el('oMethod').textContent='Нажмите на персонажа для сравнения вещей. Чтобы изменить роль или комплект, выберите «Указать свой шмот». Пока комплект не задан, используем последнюю загруженную экипировку.'+
  (online?' Изменения видны гильдии.':' Сейчас изменения видны только в этом браузере.');
 const counts=plan.map((_,i)=>ready.filter(r=>r.group===i).length);
 const total=plan.reduce((n,[,cap],i)=>n+Math.min(counts[i],cap),0);
 const percent=total*100/40;
 el('onyOpen').textContent='Ониксия · Готовность '+total+'/40 · '+percent.toLocaleString('ru')+'%  ›';
 el('onyOpen').style.setProperty('--pct',percent+'%');
 el('oCount').textContent='Готовы по ролям · '+total+' / 40  ·  '+percent.toLocaleString('ru')+'%  ·  до цели '+(40-total);
 el('oCards').replaceChildren();el('oBar').replaceChildren();
 plan.forEach(([name,cap,color],i)=>{
  const n=counts[i],btn=raidButton(el('oCards'),'',name,color);
  const title=document.createElement('b'),sub=document.createElement('small');
  title.textContent=name+' · готовы '+n;
  const assigned=byRole.filter(r=>r.group===i);
  const reserve=rows.filter(r=>r.group===i&&roles.includes(r.role)&&r.level<60).length;
  sub.textContent='60 ур. · '+assigned.length+'   /   ниже 60 · '+reserve;
  btn.append(title,'Мест · '+cap+(n>cap?' · запас '+(n-cap):' · не хватает '+(cap-n)),sub);
  if(i===2){const split=document.createElement('small');split.textContent='По ГС · ДД '+ready.filter(r=>r.role==='ДД').length+' · РДД '+ready.filter(r=>r.role==='РДД').length;btn.append(split)}
  for(let j=0;j<cap;j++){const bar=document.createElement('i');if(j<n)bar.style.background=color;el('oBar').append(bar)}
 });
 el('oFilters').replaceChildren();
 function matchRole(r,key){
  if(key==='Вся ги')return true;if(key==='1–39')return r.level<40;if(key==='40–59')return r.level>=40&&r.level<60;
  if(key==='Танки')return r.role==='Танк';
  if(key==='Танк / ДД')return r.role?.includes('Танк')&&r.role!=='Танк';
  if(key==='Хилы')return r.role==='Хил';
  if(r.level!==60)return false;
  if(key==='Готовы')return r.ready;
  if(key==='Не готовы')return !r.ready;
  if(key==='Все 60')return true;
  if(key==='Без роли')return !roles.includes(r.role);
  const idx=plan.findIndex(([name])=>name===key);
  return idx>=0?roles.includes(r.role)&&r.group===idx:r.role===key;
 }
 for(const key of ['Вся ги','Все 60','Готовы','Не готовы','Танки','Танк / ДД','Хилы','ДД','РДД','Без роли','40–59','1–39']){
  raidButton(el('oFilters'),key+' · '+rows.filter(r=>matchRole(r,key)).length,key);
 }
 const term=norm(el('oName').value.trim());
 const sort=el('oSort').value;
 const matches=rows.filter(r=>matchesPlayer(r.p,r.p.name+' '+r.c.name,term));
 const inFilter=matches.filter(r=>matchRole(r,raidFilter));
 const outside=term&&matches.length&&!inFilter.length;
 const filtered=outside?matches:inFilter;
 filtered.sort((a,b)=>{
  if(sort!=='default'){
   const x=a.a?.gs,y=b.a?.gs;
   if(Number.isFinite(x)!==Number.isFinite(y))return Number.isFinite(x)?-1:1;
   if(x!==y&&Number.isFinite(x))return sort==='asc'?x-y:y-x;
  }
  return b.level-a.level||Number(b.ready)-Number(a.ready)||a.p.name.localeCompare(b.p.name,'ru');
 });
 el('oLegend').textContent=raidFilter+' · '+filtered.length+(['Танки','Хилы'].includes(raidFilter)?' · Все уровни':raidFilter==='Танк / ДД'?' · Все уровни. Укажите роль для рейда.':['Готовы','Не готовы','Без роли','ДД','РДД'].includes(raidFilter)?' · Только 60-й уровень':'');
 if(outside)el('oLegend').textContent='Вне фильтра «'+raidFilter+'» · найдено по всей гильдии: '+filtered.length;
 const list=el('oRows');list.replaceChildren();
 for(const r of filtered){
  const btn=document.createElement('a'),pic=new Image();pic.src=r.c.icon;pic.alt='';btn.append(pic);
  btn.className='orow';
  function cell(text,hint){const span=document.createElement('span'),sm=document.createElement('small');sm.textContent=hint;span.append(text,sm);btn.append(span)}
  const alias=guildNotes.get(r.p.key)?.alias;
  cell(r.p.name,alias?r.c.name+' · '+alias:r.c.name);
  cell(r.role,r.level+' ур.'+(r.p.spec?' · '+r.p.spec:''));
  cell((r.a?.gs??'—')+' ГС',r.threshold?'Порог '+r.threshold:'Нет порога');
  cell(r.ready?'✓ Готов':'Не готов',r.reason||'Порог пройден');
  btn.lastChild.className=r.ready?'ready':'pending';
  cell(r.a?.date.split('-').reverse().join('.')||'—',r.p.preview?'Локально ›':r.p.stamp?'Указано ›':'Сравнить ›');
  btn.href=gearLink(r.p,r.c,defaultBuild(r.c,r.p),limit);
  list.append(btn);
 }
 if(!filtered.length)list.textContent=term?'В гильдии нет совпадений':'Нет персонажей по этому фильтру';
}
const requestedLimit=new URLSearchParams(location.search).get('limit');
if([...el('oLimit').options].some(o=>o.value===requestedLimit))el('oLimit').value=requestedLimit;
el('onyOpen').onclick=()=>{location.href='gear.html?view=raid'};
el('oName').oninput=drawRaid;el('oLimit').onchange=drawRaid;el('oSort').onchange=drawRaid;
window.addEventListener('hashchange',()=>{if(location.hash==='#onyxia')location.replace('gear.html?view=raid')});
const baseProfiles=members.map(p=>({...p}));
const serviceURL='https://script.google.com/macros/s/AKfycbxXZUxNAwAF1yf3T4d3ZqB5-1nEi-wXFn-glcyEOx1NgT9G2BAv5ofohzV7P2pRhkDA/exec';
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
  const gear=[...rec.gear,rec.pts[+hunter]];
  const slot=apiSlots[i];
  if(p.info?.gear[slot]===v&&p.info.names?.[slot])gear[1]=p.info.names[slot];
  return gear;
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
 if(g)sm.append(' · ',gsTag(g,editingClass));copy.append(sm,g?itemName(g[3],g[1]):'—');btn.append(copy);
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
 characterArt(pic,bounds,editing,editingClass);
 bounds.append(pic);frame.append(bounds);
 const score=document.createElement('div'),value=document.createElement('strong');
 score.className='score';score.id='kScore';value.textContent=gs;score.append('Общий ГС',value);
 if(chosen){
  const result=readiness({...editing,role:chosen.role,spec:chosen.spec,gearUnverified:false},{gs,gear},+el('oLimit').value);
  const hint=document.createElement('small');hint.className='preraidHint';
  hint.textContent=(result.ready?'✓ Готов':result.reason)+' · порог '+result.threshold+' ГС';score.append(hint);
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
const kinds={'Fishing Pole':'Удочка','Cloth':'Ткань','Leather':'Кожа','Mail':'Кольчуга','Plate':'Латы','Staff':'Посох','Dagger':'Кинжал','One-Handed Mace':'Одноручное дробящее','One-Handed Sword':'Одноручный меч','One-Handed Axe':'Одноручный топор','Two-Handed Axe':'Двуручный топор','Two-Handed Sword':'Двуручный меч','Two-Handed Mace':'Двуручное дробящее','Wand':'Жезл','Bow':'Лук','Crossbow':'Арбалет','Gun':'Ружьё','Fist Weapon':'Кистевое','Thrown':'Метательное','Polearm':'Древковое','Totem':'Тотем','Idol':'Идол','Libram':'Манускрипт','Shield':'Щит'};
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
 const opts={credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(payload?30000:15000)};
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
 loading=true;el('syncNow').disabled=true;if(el('raidTab'))el('raidTab').disabled=true;el('syncText').textContent='Получаем обновления гильдии…';
 try{
  const [,result]=await Promise.all([getGuild(),requestGuild().catch(()=>null)]);
  if(result?.version!==3||!Array.isArray(result.updates))throw Error('Ответ');
  members.forEach((p,i)=>{
   if(p.preview||p.stamp){delete p.manualItems;delete p.stamp;delete p.preview;delete p.gearUnverified;Object.assign(p,baseProfiles[i])}
  });
  let count=0,skipped=0;
  for(const x of result.updates){
   const p=members.find(m=>m.name===x?.name);if(!p)continue;
   try{applyUpdate(p,x);count++}catch{skipped++}
  }
  online=true;restoreLocalKits();refreshGuild();
  el('syncText').textContent='Изменено вручную · '+count+(skipped?' · пропущено '+skipped:'');
 }catch{
  online=false;
  restoreLocalKits();
  refreshGuild();el('syncText').textContent='Локальный режим · общая запись недоступна'
 }
 finally{loading=false;el('syncNow').disabled=false;if(el('raidTab'))el('raidTab').disabled=false;
 if(queryParams.has('player')&&!member)selectLinkedPlayer();
 }
}
async function fetchEquipment(p){
 const link='https://outof.games/realms/forever/character/eu/'+encodeURIComponent(p.key)+'/';
 const res=await fetch(link,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('Armory');
 const html=await res.text();
 // Keep external markup inert, including scripts and image requests.
 const template=document.createElement('template');
 template.innerHTML=html;
 const root=template.content;
 const title=root.querySelector('title')?.textContent.match(/^(.+) - Level (\d+) .* (\w+) \|/i);
 const updated=Date.parse(html.match(/"dateModified"\s*:\s*"([^"]+)"/)?.[1]);
 const level=Number(title?.[2]);
 if(title?.[1].toLowerCase()!==p.name.toLowerCase()||title[3].toLowerCase()!==p.slug||
    !Number.isFinite(updated)||level<p.level||level>60)throw Error('Профиль');
 const date=new Date(updated).toISOString().slice(0,10);
 if(date<p.armory?.date||updated<p.armory?.updated)throw Error('Старый профиль');
 const equipped=root.querySelectorAll('.wf-slot[data-forever-slot]');
 if(equipped.length+root.querySelectorAll('.wf-slot-empty').length!==19)throw Error('Слоты');
 const bySlot=new Map();
 for(const node of equipped){
  const {foreverSlot:slot,foreverItem:id}=node.dataset;
  if(bySlot.has(slot)||!/^\d+$/.test(id)||![...apiSlots,'SHIRT','TABARD'].includes(slot))throw Error('Предмет');
  bySlot.set(slot,[id,node.querySelector('.wf-slot-name')?.textContent.trim()||id,'COMMON']);
 }
 const items=apiSlots.map(k=>bySlot.get(k)?.[0]||null);
 if(!items.some(Boolean))throw Error('Пустой профиль');
 await Promise.all(items.map(async(id,i)=>{
  if(!id||catalogs[i].has(id)||gearDB[id])return;
  const tip=await fetch('https://nether.wowhead.com/forever/ru/tooltip/item/'+id,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
  if(tip.ok)importWH(id,await tip.json());
 }));
 const {gear,gs,all}=resolveSet(p,items);
 if(!Number.isFinite(gs))throw Error('ГС');
 items.forEach((id,i)=>{
  if(!id)return;
  const g=all[i];
  if(!g)throw Error('Слоты');
  bySlot.set(apiSlots[i],[id,g[1],['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY'][g[4]]||'COMMON']);
 });
 return {gear,gs,level,date,updated,link,bySlot};
}
async function refreshPlayer(){
 if(!member||raidPage)return syncGuild();
 if(loading||kit.open)return;
 const p=member,button=el('syncNow'),msg=el('syncText');
 loading=true;button.disabled=true;el('raidTab').disabled=true;
 msg.textContent='Загружаем профиль '+p.name+'…';
 try{
  const snapshot=await fetchEquipment(p);
  const base=baseProfiles[members.indexOf(p)];
  base.level=p.level=snapshot.level;
  base.latest=base.armory=p.armory=snapshot;
  if(!p.manualItems)p.latest=snapshot;
  p.showGame=true;
  msg.textContent=p.name+' · WoW Forever Armory · '+snapshot.gs+' ГС'+(p.manualItems?' · рейдовый комплект сохранён отдельно':'');
 }catch{
  msg.textContent=p.name+' · Не удалось обновить экипировку и ГС. Попробуйте ещё раз.';
 }finally{
  loading=false;button.disabled=false;refreshGuild();
 }
}
el('syncText').setAttribute('role','status');
el('syncNow').onclick=refreshPlayer;
if(serviceURL)setInterval(()=>{if(!document.hidden&&!kit.open&&(raidPage||!members.some(p=>p.preview)))syncGuild()},raidPage?60000:300000);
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
   try{localStorage.removeItem('sibir.set.v1.'+p.name)}catch{}
  }else x.stamp=new Date().toISOString();
  if(preview){
   try{localStorage.setItem('sibir.set.v1.'+p.name,JSON.stringify(x))}
   catch{msg.textContent='Не удалось сохранить в этом браузере.';return}
  }
  applyUpdate(p,x,preview);p.showGame=false;kit.close();chooseMember(p);refreshGuild();
  if(queryParams.get('from')==='raid'){
   location.href='gear.html?view=raid&limit='+el('oLimit').value;
   return;
  }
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
   title.textContent=itemName(id,d[0])+' ↗';title.style.color=['#bbb','#fff','#83df8d','#77c1ff','#d7a4ff','#ffbf71'][d[2]];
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


const originalGuild=new Map(members.map(p=>[p.name,{...p}]));
const apiSlots='HEAD NECK SHOULDER BACK CHEST WRIST HANDS WAIST LEGS FEET FINGER_1 FINGER_2 TRINKET_1 TRINKET_2 MAIN_HAND OFF_HAND RANGED'.split(' ');
const specMap={'Enhancement':'Совершенствование','Retribution':'Воздаяние','Beast Mastery':'Повелитель зверей','Frost':'Лёд','Protection':'Защита','Combat':'Бой','Affliction':'Колдовство','Discipline':'Послушание','Arms':'Оружие','Holy':'Свет','Shadow Magic':'Тьма','Marksmanship':'Стрельба','Elemental Combat':'Стихии','Survival':'Выживание','Subtlety':'Скрытность','Restoration':'Исцеление','Balance':'Баланс','Arcane':'Тайная магия','Destruction':'Разрушение','Demonology':'Демонология','Fury':'Неистовство','Fire':'Огонь','Assassination':'Ликвидация'};
let lastGuild='';
function loadGuild(g){
 if(!g||!Array.isArray(g.players)||g.players.length<75||!Number.isFinite(Date.parse(g.stamp))||g.stamp<=lastGuild)return;
 const existing=new Map(members.map(p=>[p.name,p]));
 const next=[];
 for(const r of g.players){
  const c=data.find(d=>d.slug===r.slug);
  if(!c||!Number.isInteger(r.level)||r.level<1||r.level>60||typeof r.name!=='string'||!/^[-\p{L}0-9_]+$/u.test(r.key))throw Error('Состав');
  const link='https://outof.games/realms/forever/character/eu/'+encodeURIComponent(r.key)+'/';
  const base=originalGuild.get(r.name);
  const a=r.info;
  const spec=guildNotes.get(r.key)?.spec||a?.specialization||specMap[a?.spec]||null;
  const p={...(base||{name:r.name,slug:r.slug,race:({Orc:'Орк',Undead:'Нежить',Troll:'Тролль',Tauren:'Таурен'})[r.race]||'Орда',spec,role:c.builds.find(b=>b.spec===spec)?.role||'Уточнить',latest:null,yesterday:null,link}),key:r.key,level:r.level};
  p.renderId=r.renderId;p.info=a;
  const assigned=c.builds.find(b=>b.spec===spec);
  if(assigned){
   p.spec=spec;p.role=assigned.role;delete p.gearUnverified;
  }else if(a?.spec==='Feral Combat'){
   p.spec=null;p.role='Танк / ДД';
  }
  if(a&&(!p.latest||a.date>=p.latest.date)){
   const items=apiSlots.map(k=>a.gear[k]||null);
   try{
    const {gear,gs}=resolveSet(p,items);
    if(gear.length)p.latest={gear,gs,level:r.level,date:a.date,link};
   }catch{p.incomplete=true}
  }
  if(p.latest)p.latest={...p.latest,level:Math.max(p.latest.level,r.level)};
  const live=existing.get(p.name)?.armory;
  if(live?.updated&&(!p.latest||live.date>=p.latest.date)&&live.level>=p.level){
   p.latest=live;p.level=live.level;
  }
  p.armory=p.latest;
  next.push(p);
 }
 if(new Set(next.map(p=>p.name)).size!==next.length)throw Error('Повтор');
 const selected=member?.name;
 members.splice(0,members.length,...next.map(p=>{
  const before=existing.get(p.name);
  if(before?.stamp||before?.preview)return {...p,showGame:before.showGame&&!!p.armory,latest:before.latest,stamp:before.stamp,manualItems:before.manualItems,spec:before.spec,role:before.role,preview:before.preview,gearUnverified:false};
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

if(serviceURL)syncGuild();else{el('syncText').textContent='Локальный предпросмотр · изменения не публикуются'}


function selectLinkedPlayer(){
 const requested=queryParams.get('player');
 if(!requested||raidPage)return;
 const match=members.find(p=>p.name===requested);
 if(match){chooseMember(match,data[a]?.slug===match.slug?data[a].builds[b]:undefined);queryParams.delete('player')}
}
selectLinkedPlayer();render();drawRaid();

