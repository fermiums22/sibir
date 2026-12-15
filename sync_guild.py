import concurrent.futures as cf,urllib.request as req,urllib.parse as url,re,datetime,json,html,time
from pathlib import Path
src='https://forever.watefu.com/en/eu/guild/'+url.quote('с-и-б-и-р-ь')
profile='https://outof.games/realms/forever/character/eu/'
def fetch(u):
 with req.urlopen(req.Request(u,headers={'User-Agent':'Mozilla/5.0 (Sibir guild roster sync)'}),timeout=14) as r:
  return r.read().decode('utf8','replace')
def readguild():
 t=fetch(src).replace('\\"','"')
 rows=[json.loads(i) for i in re.findall(r'\{[^{}]*?"slug"[^{}]*?"rank"[^{}]*?\}',t)]
 return [dict(name=r['name'],slug=r['className'].lower(),race=r['raceName'],level=r['level'],key=r['slug']) for r in rows if re.fullmatch(r'[\w-]+',r['slug']) and 1<=r['level']<=60]
def readplayer(r):
 time.sleep(.28)
 try:
  h=fetch(profile+url.quote(r['key'])+'/')
  if not re.search('<title>'+re.escape(r['name'])+' - Level ',h,re.I):return
  date=re.search(r'"dateModified":\s*"([0-9-]+)',h)[1]
  gear={slot:i for i,slot in re.findall(r'data-forever-item="(\d+)"[^>]*data-forever-slot="([A-Z_0-9]+)"',h) if slot not in ['SHIRT','TABARD']}
  if not gear:return
  spec=re.search(r'wf-hero-spec">([^<]+)',h)
  return dict(date=date,gear=gear,spec=html.unescape(spec[1]) if spec else '')
 except Exception:return
def run():
 path=Path('guild.json')
 old=json.loads(path.read_bytes())['players'] if path.exists() else []
 rows=readguild()
 if len(set(r['name'] for r in rows))!=len(rows) or len(rows)<max(75,len(old)*.8):raise ValueError('Incomplete roster')
 # The public roster may lag behind levels and new members seen in game.
 previous={r['key']:r for r in old}
 keys={r['key'] for r in rows}
 for r in rows:
  if r['key'] in previous:
   r['level']=max(r['level'],previous[r['key']]['level'])
 rows.extend(r for r in old if r.get('pendingRoster') and r['key'] not in keys)
 cache={r['name']:r.get('info') for r in old}
 with cf.ThreadPoolExecutor(3) as pool:
  for r,new in zip(rows,pool.map(readplayer,rows)):
   prev=cache.get(r['name'])
   r['info']=prev if prev and (not new or prev['date']>new['date']) else new
 stamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')
 print(stamp,len(rows),sum(bool(r['info']) for r in rows),flush=True)
 path.write_text(json.dumps(dict(stamp=stamp,players=rows),ensure_ascii=False,separators=(',',':')),'utf8')
if __name__=='__main__':run()
