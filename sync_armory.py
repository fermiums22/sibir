"""Refresh only public Forever EU armory fields, independently of raid edits."""
import concurrent.futures as cf
import json
import time
from pathlib import Path
from urllib.parse import quote, unquote
from sync_guild import fetch

BASE = 'https://worldofwarcraft.blizzard.com/ru-ru/forever/eu/armory/character/'
FILE = Path('armory.json')


class CharacterMismatch(ValueError):
    pass


def page(p, tab=''):
    time.sleep(.45)
    html = fetch(BASE + quote(p['key']) + tab, 16)
    state = json.JSONDecoder().raw_decode(html.split('var characterProfileInitialState = ', 1)[1])[0]
    c = state['character']
    if (unquote(c['slug']).casefold() != p['key'].casefold() or
            c['region'] != 'eu' or c['class']['slug'] != p['slug'] or
            (c.get('guild') or {}).get('slug') != 'с-и-б-и-р-ь'):
        raise CharacterMismatch()
    return state


def summary(c):
    groups = c.get('stats', {}).get('groups', [])
    stats = {v['slug']: v['value']['value'] for v in
             [i for g in groups for i in g['stats']] + c.get('stats', {}).get('overview', [])
             if isinstance(v.get('value', {}).get('value'), (int, float))}
    specs = [dict(name=b['name'], points=b.get('spentPoints'), active=b.get('active'),
                  talents=[[t['name'], t.get('rank')] for t in b.get('talents', [])])
             for b in c.get('specs', [])]
    gear = {v['slot']['type']: [v['id'], v['name'], v['quality']['type']]
            for v in c.get('gear', {}).values() if v.get('id')}
    pvp = c.get('pvp') or {}
    title = (c.get('title') or '').replace('{name}', '').strip(' ,')
    return dict(title=title, level=c['level'], race=c['race']['name'], updated=c['lastUpdatedTimestamp']['iso8601'],
                stats=stats, specs=specs, rank=(pvp.get('rank') or {}).get('value'),
                kills=(pvp.get('honorableKills') or {}).get('value'), gear=gear)


def refresh(p, old):
    if p['level'] < 10 or time.monotonic() > deadline:
        return old
    try:
        record = summary(page(p)['character'])
    except CharacterMismatch:
        return None
    except Exception as exc:
        print(p['key'], 'profile', type(exc).__name__, flush=True)
        return old
    if old and old['updated'] > record['updated']:
        return old
    for field in ('reputation','repUpdated'):
        if old and field in old:
            record[field] = old[field]
    if old and record['updated'] == old.get('repUpdated'):
        return record
    try:
        state = page(p, '/reputation')
        groups = state['reputations']['reputations']
        record['reputation'] = [[g['name'], [[r['name'], r['standing'], r.get('value'), r.get('maxValue')]
                                              for r in g['reputations']]] for g in groups]
        record['repUpdated'] = state['character']['lastUpdatedTimestamp']['iso8601']
    except Exception as exc:
        print(p['key'], 'reputation', type(exc).__name__, flush=True)
    return record


if __name__ == '__main__':
    deadline = time.monotonic() + 720
    players = json.loads(Path('guild.json').read_bytes())['players']
    previous = json.loads(FILE.read_bytes()) if FILE.exists() else {}
    output = {}
    with cf.ThreadPoolExecutor(4) as pool:
        results = pool.map(lambda p: refresh(p, previous.get(p['key'])), players)
        for p, r in zip(players, results):
            if r:
                output[p['key']] = r
    print('Official profiles', len(output), 'reputation', sum('reputation' in v for v in output.values()))
    if output:
        FILE.write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')), 'utf8')
    else:
        raise RuntimeError('No armory profiles available')
