'use strict';
const SERVICE='https://script.google.com/macros/s/AKfycbxoIFt6QULFsY6qKD95ne5L6WTRLQDTjmfDls5u8o_SnDBqhSeDGhVRCOf18X511ea1/exec';
const $=id=>document.getElementById(id);
const form=$('report'), editor=$('editor'), photo=$('photo');
const classes={warrior:'Воин',paladin:'Паладин',hunter:'Охотник',rogue:'Разбойник',priest:'Жрец',shaman:'Шаман',mage:'Маг',warlock:'Чернокнижник',druid:'Друид'};
const key=s=>s.toLowerCase().replaceAll('ё','е').trim();
const date=s=>new Date(s).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})+' МСК';
function add(parent,tag,text='',cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
}
let left=false,topics=[],events=[],image='',busy=false,loading=false,failed=false,revision=0,fileVersion=0;
const storage='sibir.board.local.v1';
function local(){try{return JSON.parse(localStorage.getItem(storage)||'[]')}catch{return []}}
async function json(url,body){
 const opts={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)};
 if(body){opts.method='POST';opts.body=JSON.stringify(body)}
 const r=await fetch(url,opts);
 if(!r.ok)throw Error('http');
 const data=await r.json();if(data.error)throw Error(data.error);return data;
}
// Read captions published by the original one-time editor.
let editing=null;
const receiptPrefix='Скриншот без описания · ';
const captionPrefix='Описание скриншота · ';

async function commitment(receipt){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(receipt));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function resolveCaptions(items){
 const captions=new Map(),reports=[];
 for(const item of items){
  const receipt=item.title?.slice(captionPrefix.length);
  if(!item.photo&&item.title?.startsWith(captionPrefix)&&/^[a-f0-9-]{36}$/.test(receipt)){
   const digest=await commitment(receipt);
   const first=captions.get(digest);
   if(!first||item.time<first.time||(item.time===first.time&&item.id<first.id))captions.set(digest,item);
  }else reports.push(item);
 }
 return reports.map(t=>{
  const digest=t.text?.slice(receiptPrefix.length);
  if(!t.photo||!t.text?.startsWith(receiptPrefix)||!/^[a-f0-9]{64}$/.test(digest))return t;
  const caption=captions.get(digest);
  return {...t,text:caption?.text||''};
 });
}
// The sheet returns newest first. Only the first edit of a given version wins.
// Keep the original topic ID and its position, even after a photo replacement.
const editPattern=/^Правка:([a-f0-9-]{36}):([a-f0-9-]{36}):([01])$/;
async function resolveTopics(items){
 const roots=new Map(),reports=[];
 for(const item of (await resolveCaptions(items)).reverse()){
  const edit=editPattern.exec(item.title);
  if(!edit){
   const topic={...item,version:item.id,photoId:item.id};
   roots.set(item.id,topic);reports.push(topic);
   continue;
  }
  const topic=roots.get(edit[1]);
  if(!topic||topic.version!==edit[2])continue;
  const [title,...lines]=item.text.split('\n');
  if(!title||title.length>100)continue;
  Object.assign(topic,{title,text:lines.join('\n'),names:edit[3]==='1'?item.names:[],
   kind:item.kind,version:item.id,edited:item.time});
  if(item.photo){topic.photo=item.photo;topic.photoId=item.id}
 }
 return reports.reverse();
}
async function readTopics(){
 const items=SERVICE?(await json(SERVICE)).items:local();
 if(!Array.isArray(items))throw Error('data');
 return resolveTopics(items);
}
const pictures=new Map();
async function picture(t){
 if(typeof t.photo==='string')return 'data:image/jpeg;base64,'+t.photo;
 if(!pictures.has(t.photoId)){
  const request=json(SERVICE+'?photo='+encodeURIComponent(t.photoId)).then(({photo:bytes})=>{
   if(typeof bytes!=='string'||!bytes.startsWith('/9j/'))throw Error('photo');
   return 'data:image/jpeg;base64,'+bytes;
  }).catch(err=>{pictures.delete(t.photoId);throw err});
  pictures.set(t.photoId,request);
  if(pictures.size>48)pictures.delete(pictures.keys().next().value);
 }
 return pictures.get(t.photoId);
}
const visible=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  visible.unobserve(entry.target);entry.target.loadPicture();
 }
},{rootMargin:'350px'});
function thumbnail(box,t){
 const button=add(box,'button','Загрузка скриншота…','thumb');
 button.loadPicture=async()=>{
  button.disabled=true;
  try{
   const src=await picture(t);
   button.replaceChildren();const img=add(button,'img');img.alt='Увеличить скриншот';img.src=src;
   button.onclick=()=>{photo.querySelector('img').src=src;photo.showModal()};
  }catch{button.textContent='Загрузить скриншот ещё раз';button.onclick=button.loadPicture}
  finally{button.disabled=false}
 };
 visible.observe(button);
}
function names(){return [...new Set(form.elements.namedItem('names').value.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean))]}
function matches(){
 const ns=names().map(key);
 const n=topics.filter(t=>t.id!==editing?.id&&t.names.some(x=>ns.includes(key(x)))).length;
 $('matches').textContent=n?'Совпадений с этими никами в других темах — '+n:'';
}
function render(){
 const q=key($('search').value).split(/\s+/);
 const data=left?events:topics;
 const selected=left?$('state').value:$('kind').value;
 const rows=data.filter(t=>{
  const label=left?(t.returned?'Вернулись':'Вне гильдии'):t.kind;
  const text=key(left?[t.name,classes[t.slug],t.level].join(' '):[t.title,t.text,...t.names].join(' '));
  return (!selected||selected===label)&&q.every(x=>text.includes(x));
 });
 $('count').textContent=(left?'Выходы':'Темы')+' · '+rows.length+' из '+data.length;
 const list=$('list');visible.disconnect();list.replaceChildren();
 if(!rows.length){
  const box=add(list,'div','','empty');
  add(box,'h3',loading?'Загружаем…':failed?'Не удалось получить данные':data.length?'Совпадений нет':left?'Нет подтверждённых выходов':SERVICE?'Тем пока нет':'Предпросмотр тем');
  if(!loading)add(box,'p',failed?'Нажми «Обновить», чтобы повторить запрос.':data.length?'Проверь написание ника или сбрось фильтры.':left?'Новые выходы появятся после сверки состава.':SERVICE?'Добавь первый скриншот.':'До подключения общего хранилища записи доступны только в этом браузере.');
 }
 for(const t of rows){
  const box=add(list,'article'), row=add(box,'div','','row');
  if(left){
   const title=add(row,'h3');
   if(t.key){
    const player=add(title,'a',t.name+' ↗','realm');
    player.href=t.returned?'gear.html?player='+encodeURIComponent(t.name):'https://worldofwarcraft.blizzard.com/ru-ru/forever/eu/armory/character/'+encodeURIComponent(t.key);
    if(!t.returned){player.target='_blank';player.rel='noopener noreferrer'}
   }else title.textContent=t.name;
   add(row,'span',t.returned?'Вернулся':'Вне гильдии','label');
   add(box,'p',(classes[t.slug]||t.slug)+' · '+t.level+' ур. при выходе');
   add(box,'time','Выход подтверждён '+date(t.detected)+(t.returned?' · Возвращение подтверждено '+date(t.returned):''));
   continue;
  }
  add(row,'span',t.kind,'label');add(row,'time',date(t.time));
  add(box,'h3',t.title);const tags=add(box,'div','','pills');
  for(const name of t.names){
   const b=add(tags,'button',name);
   b.title='Найти все темы по нику';
   b.onclick=()=>{$('search').value=name;$('kind').value='';render();$('search').focus()};
  }
  if(t.photo)thumbnail(box,t);
  if(t.text)add(box,'p',t.text);
  if(t.edited)add(box,'time','Изменено '+date(t.edited));
  const edit=add(row,'button','Редактировать','captionButton');
  edit.onclick=()=>openEdit(t);
  if(!SERVICE){
   const del=add(box,'button','Удалить локальную запись');
   del.onclick=()=>{if(confirm('Удалить эту запись из браузера?')){localStorage.setItem(storage,JSON.stringify(local().filter(x=>x.id!==t.id)));load()}};
  }
 }
}
async function load(){
 const rev=++revision;loading=true;failed=false;$('status').textContent='Загрузка…';render();
 try{
  const data=left?await json('departures.json'):await readTopics();
  if(rev!==revision)return;
  if(left)events=data.reverse();
  else{topics=data;matches()}
  $('status').textContent=left?'По данным сверки состава':SERVICE?'Общие темы':'Только в этом браузере';
 }catch{if(rev===revision){failed=true;$('status').textContent='Ошибка обновления'}}
 finally{if(rev===revision){loading=false;render()}}
}
function drafts(){
 const box=$('drafts'),list=box.querySelector('div');
 list.replaceChildren();
 const data=local();
 box.hidden=left||!SERVICE||!data.length;
 if(box.hidden)return;
 for(const t of data){
  const row=add(list,'div','','row');add(row,'span',t.title);
  const review=add(row,'button','Открыть для публикации');
  review.onclick=()=>{
   clearImage();
   for(const k of ['title','kind','text'])form.elements.namedItem(k).value=t[k];
   form.elements.namedItem('names').value=t.names.join(', ');
   if(t.photo){
    image=t.photo;$('preview').querySelector('img').src='data:image/jpeg;base64,'+image;$('preview').hidden=false;
   }
   form.dataset.draft=t.id;matches();$('create').click();
  }
 }
}
function route(){
 left=location.hash==='#left';
 const title=left?'Вышли из гильдии':'Таёжный розыск';
 $('heading').textContent=title;document.title=title+' · Сибирь';
 drafts();$('create').hidden=$('kind').hidden=left;$('state').hidden=!left;
 $('search').placeholder=left?'Найти ник или класс…':'Найти ник, тему или описание…';
 $('search').value=$('state').value=$('kind').value='';
 for(const a of document.querySelectorAll('.tabs a')){
  if(a.hash===(left?'#left':'#reports'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 }
 $('note').textContent=left?'Выход из гильдии сам по себе не считается нарушением. Время показывает, когда изменение обнаружили при сверке, и может отличаться от времени выхода.':'Ищи по нику перед набором в гильдию или расскажи, что случилось в группе или в открытом мире. Сводки публикуются без проверки. Уточни детали у участников.';
 load();
}
function clearImage(){
 fileVersion++;image='';$('preview').hidden=true;$('preview').querySelector('img').removeAttribute('src');$('file').value='';$('send').disabled=false;
}
async function attach(f){
 if(!f||busy)return;
 clearImage();const version=fileVersion;
 $('send').disabled=true;$('error').textContent='Подготовка скриншота…';
 try{
  if(!['image/jpeg','image/webp','image/png'].includes(f.type)||f.size>16*1024*1024)throw Error();
  const pic=await createImageBitmap(f);
  if(version!==fileVersion){pic.close();return}
  const canvas=document.createElement('canvas');
  let scale=Math.min(1,1920/Math.max(pic.width,pic.height));
  for(let i=0;i<6;i++){
   canvas.width=Math.max(1,Math.round(pic.width*scale));canvas.height=Math.max(1,Math.round(pic.height*scale));
   canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height);
   const url=canvas.toDataURL('image/jpeg',.88-i*.045);
   if(url.length<600000){image=url.split(',')[1];$('preview').querySelector('img').src=url;break}
   scale*=.85;
  }
  pic.close();if(!image)throw Error();
  $('preview').hidden=false;$('error').textContent='';
 }catch{if(version===fileVersion)$('error').textContent='Выбери PNG, JPEG или WebP до 16 МБ.'}
 finally{if(version===fileVersion)$('send').disabled=false}
}
$('category').replaceChildren(...Array.from($('kind').options).slice(1).map(o=>o.cloneNode(true)));
$('category').value='Другое';$('category').selectedOptions[0].defaultSelected=true;
$('create').onclick=()=>{
 $('caption').textContent='Новая тема';$('existing').hidden=true;
 $('remove').textContent='Убрать скриншот';
 $('warning').textContent='Обязателен только скриншот. Любой посетитель сможет редактировать тему. Скрой личную переписку и реальные имена. '+(SERVICE?'Тема сразу станет видна всем в интернете.':'Локальная запись будет видна только тебе.');
 $('send').textContent=SERVICE?'Опубликовать':'Сохранить локально';
 editor.showModal();
};
function openEdit(t){
 if((image||names().length||form.elements.namedItem('title').value||form.elements.namedItem('text').value)&&
    !confirm('Закрыть несохранённый черновик и перейти к редактированию темы?'))return;
 editing=t;form.reset();clearImage();
 for(const k of ['title','kind','text'])form.elements.namedItem(k).value=t[k];
 form.elements.namedItem('names').value=t.names.join(', ');
 $('caption').textContent='Редактирование темы';
 $('error').textContent='';$('send').textContent='Сохранить изменения';
 $('remove').textContent='Отменить замену';
 $('existing').hidden=!t.photo;
 $('existing').replaceChildren();
 if(t.photo){
  const preview=add($('existing'),'img');preview.alt='Текущий скриншот';
  picture(t).then(src=>{preview.src=src}).catch(()=>{preview.alt='Скриншот сохранён, но предпросмотр недоступен'});
 }
 $('warning').textContent='Без замены останется прежний скриншот. Изменения увидят все. Предыдущие версии останутся доступны через сервис.';
 matches();editor.showModal();
}
$('file').onchange=e=>attach(e.target.files[0]);
$('remove').onclick=clearImage;
document.addEventListener('paste',e=>{
 if(left||photo.open||busy)return;
 const clipboard=e.clipboardData;if(!clipboard)return;
 const file=Array.from(clipboard.files).find(f=>f.type.startsWith('image/'))
  ||Array.from(clipboard.items).find(i=>i.kind==='file'&&i.type.startsWith('image/'))?.getAsFile();
 if(!file)return;
 e.preventDefault();if(!editor.open)$('create').click();attach(file);
});
editor.ondragover=e=>{e.preventDefault();$('drop').classList.add('overfile')};
editor.ondragleave=()=>$('drop').classList.remove('overfile');
editor.ondrop=e=>{e.preventDefault();$('drop').classList.remove('overfile');attach(e.dataTransfer.files[0])};
for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close();
form.elements.namedItem('names').oninput=matches;
editor.onclose=()=>{
 if(editing||form.dataset.draft){
  editing=null;delete form.dataset.draft;form.reset();clearImage();matches();
  $('existing').replaceChildren();$('error').textContent='';
 }
};
editor.oncancel=e=>{if(busy)e.preventDefault()};
form.onsubmit=async e=>{
 e.preventDefault();if(busy||$('send').disabled)return;
 const t={...Object.fromEntries(new FormData(form)),names:names(),photo:image};t.title=t.title.trim();t.text=t.text.trim();
 const error=$('error');error.textContent='';
 if(/^[=+@-]/.test(t.title)||/^[=+@-]/.test(t.text)){error.textContent='Начни тему и описание со слов.';return}
 if(!image&&!editing?.photo){error.textContent='Вставь или выбери скриншот.';return}
 if(t.names.length>12||!t.names.every(n=>/^[\p{L}][\p{L} ’'-]{0,47}$/u.test(n))){error.textContent='Укажи до 12 ников, каждый до 48 знаков. Разделяй запятой или новой строкой.';return}
 busy=true;for(const c of form.elements)c.disabled=true;
 try{
  t.title=t.title||'Скриншот';t.kind=t.kind||'Другое';
  if(editing){
   const current=(await readTopics()).find(x=>x.id===editing.id);
   if(current?.version!==editing.version)throw Error('stale');
   t.text=t.title+'\n'+t.text;
   if(t.text.length>1600){error.textContent='Сократи заголовок или описание на '+(t.text.length-1600)+' зн.';return}
   t.title='Правка:'+editing.id+':'+editing.version+':'+Number(t.names.length>0);
   if(!t.names.length)t.names=['Правка'];
  }else{
   if(editPattern.test(t.title)||t.title.startsWith(captionPrefix)){error.textContent='Выбери другое название темы.';return}
   if(!t.text)t.text=receiptPrefix+await commitment(crypto.randomUUID());
  }
  let savedId;
  if(SERVICE){
   const res=await json(SERVICE,t);if(!res.ok||!res.id)throw Error();savedId=res.id;
   if(form.dataset.draft){
    localStorage.setItem(storage,JSON.stringify(local().filter(x=>x.id!==form.dataset.draft)));
    delete form.dataset.draft;drafts();
   }
  }else{
   t.time=new Date().toISOString();t.id=crypto.randomUUID();savedId=t.id;localStorage.setItem(storage,JSON.stringify([t,...local()]));
  }
  if(editing){
   const updated=await readTopics();
   const current=updated.find(x=>x.id===editing.id);
   if(current?.version!==savedId)throw Error('stale');
   topics=updated;$('search').value=$('kind').value='';render();$('status').textContent='Изменения сохранены';
   editor.close();
  }else{
   editor.close();form.reset();clearImage();$('search').value=$('kind').value='';await load();
  }
 }catch(e){error.textContent=e.message==='stale'?'Тема уже изменилась или снята с публикации. Скопируй свои правки, закрой окно и обнови список.':e.name==='QuotaExceededError'?'В браузере нет места. Удали ненужные локальные записи.':e.message==='busy'?'Слишком много запросов. Повтори через минуту.':'Не удалось подтвердить сохранение. Проверь список перед повторной отправкой.'}
 finally{busy=false;for(const c of form.elements)c.disabled=false}
};
$('search').oninput=$('state').onchange=$('kind').onchange=render;
$('reload').onclick=load;
window.addEventListener('hashchange',route);route();
function refreshVisible(){
 if(!document.hidden&&!editor.open&&!photo.open&&!left&&!loading&&!busy)load();
}
if(SERVICE){
 setInterval(refreshVisible,15000);
 document.addEventListener('visibilitychange',refreshVisible);
}
