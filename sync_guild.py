import concurrent.futures as cf,urllib.request as req,urllib.parse as url,re,datetime,json,html,time
from pathlib import Path
from http.client import HTTPException
src='https://forever.watefu.com/en/eu/guild/'+url.quote('с-и-б-и-р-ь')
profile='https://outof.games/realms/forever/character/eu/'
def fetch(u,timeout=14):
 with req.urlopen(req.Request(u,headers={'User-Agent':'Mozilla/5.0 (Sibir guild roster sync)'}),timeout=timeout) as r:
  return r.read().decode('utf8','replace')
def readguild():
 t=fetch(src,25).replace('\\"','"')
 rows=[json.loads(i) for i in re.findall(r'\{[^{}]*?"slug"[^{}]*?"rank"[^{}]*?\}',t)]
 return [dict(name=r['name'],slug=r['className'].lower(),race=r['raceName'],level=r['level'],key=r['slug']) for r in rows if re.fullmatch(r'[\w-]+',r['slug']) and 1<=r['level']<=60]
def alternate():
 # Other character links on the page include unrelated guilds.
 page=fetch(profile.replace('/character/','/guild/')+src.split('/')[-1]+'/',25)
 if '<title>С И Б И Р Ь - ' not in page:
  raise ValueError('Unexpected guild')
 table=next((x for x in re.findall(r'<table\b.*?</table>',page,re.S) if '<th>Character</th>' in x),'')
 rows=[]
 for tr in re.findall(r'<tr\b.*?</tr>',table,re.S):
  link=re.search(r'/character/eu/([^"/]+)/" class="wf-char wf-class-([a-z]+)"',tr)
  name=re.search(r'class="wf-char-name">([^<]+)<',tr)
  meta=re.search(r'class="wf-char-meta">(\d+) (.+?) ([A-Za-z]+)<',tr)
  if not (link and name and meta and link[2]==meta[3].lower()):
   continue
  rows.append(dict(name=html.unescape(name[1]),slug=link[2],race=meta[2],
                   level=int(meta[1]),key=url.unquote(link[1])))
 return rows

def load_roster(old):
 for attempt,reader in enumerate((readguild,alternate,readguild,alternate)):
  if attempt==2:
   time.sleep(4)
  try:
   rows=reader()
   classes={'warrior','paladin','hunter','rogue','priest','shaman','mage','warlock','druid'}
   if (not max(75,len(old)*.8)<=len(rows)<=1500 or
       any(len({r[k] for r in rows})!=len(rows) for k in ('key','name')) or
       any(not re.fullmatch(r'[\w-]+',r['key']) or r['slug'] not in classes or
           not 1<=r['level']<=60 for r in rows)):
    raise ValueError('Invalid or incomplete roster')
   print(f'{reader.__name__}: {len(rows)} characters',flush=True)
   # Both public lists can be incomplete. Confirm departures in sync_armory.
   seen={r['key'] for r in rows}
   rows.extend(p for p in old if p['key'] not in seen)
   return rows
  except (OSError,HTTPException,ValueError,TypeError,KeyError) as exc:
   print(f'{reader.__name__}: {type(exc).__name__} (attempt {attempt+1})',flush=True)
 if not old:
  raise RuntimeError('No usable roster')
 print('::warning::Roster sources unavailable. Refreshing existing profiles only.')
 return old

def readplayer(r):
 time.sleep(.28)
 try:
  h=fetch(profile+url.quote(r['key'])+'/')
  # A slug can resolve to a namesake on another realm. Check class before
  # taking either the model or the equipment from the profile.
  title=re.search(r'<title>'+re.escape(r['name'])+r' - Level \d+ [^<]+ ([A-Za-z]+) \|',h,re.I)
  if not title or title[1].lower()!=r['slug']:return
  model=re.search(r'https://render\.worldofwarcraft\.com/forever-eu/character/(\d+/\d+/\d+)-main-raw\.png',h)
  if model:r['renderId']=model[1]
  date=re.search(r'"dateModified":\s*"([0-9-]+)',h)[1]
  gear={slot:i for i,slot in re.findall(r'data-forever-item="(\d+)"[^>]*data-forever-slot="([A-Z_0-9]+)"',h) if slot not in ['SHIRT','TABARD']}
  if not gear:return
  spec=re.search(r'wf-hero-spec">([^<]+)',h)
  return dict(date=date,gear=gear,spec=html.unescape(spec[1]) if spec else '')
 except (OSError,HTTPException,TypeError,ValueError):return
def run():
 path=Path('guild.json')
 old=json.loads(path.read_bytes())['players'] if path.exists() else []
 rows=load_roster(old)
 # The public roster may lag behind levels and new members seen in game.
 previous={r['key']:r for r in old}
 for r in rows:
  if r['key'] in previous:
   r['level']=max(r['level'],previous[r['key']]['level'])
   if previous[r['key']].get('renderId'):r['renderId']=previous[r['key']]['renderId']
 if len(set(r['name'] for r in rows))!=len(rows):
  raise ValueError('Duplicate character after merging sources')
 cache={r['key']:r.get('info') for r in old}
 refreshed=0
 deadline=time.monotonic()+780
 def bounded(row):
  return readplayer(row) if time.monotonic()<deadline else None
 with cf.ThreadPoolExecutor(3) as pool:
  for r,new in zip(rows,pool.map(bounded,rows)):
   refreshed+=bool(new)
   prev=cache.get(r['key'])
   r['info']=prev if prev and (not new or prev['date']>new['date']) else new
 print(f'Fetched {refreshed}/{len(rows)} profiles',flush=True)
 if refreshed==0 and rows==old:
  print('::warning::No fresh profiles available. Keeping original file and timestamp.')
  return
 stamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')
 print(stamp,len(rows),sum(bool(r['info']) for r in rows),flush=True)
 path.write_text(json.dumps(dict(stamp=stamp,players=rows),ensure_ascii=False,separators=(',',':')),'utf8')
if __name__=='__main__':run()
