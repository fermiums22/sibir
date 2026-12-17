"""Refresh only public Forever EU armory fields, independently of raid edits."""
import concurrent.futures as cf
import json
import time
from pathlib import Path
from urllib.parse import quote, unquote
from sync_guild import alternate, fetch
from datetime import datetime, timezone

BASE = 'https://worldofwarcraft.blizzard.com/ru-ru/forever/eu/armory/character/'
FILE = Path('armory.json')


GUILD = 'с-и-б-и-р-ь'
LEFT = object()
NO_GUILD = object()


class OutsideGuild(ValueError):
    def __init__(self, guild, updated):
        self.guild = guild
        self.updated = updated


def page(p, tab=''):
    time.sleep(.45)
    html = fetch(BASE + quote(p['key']) + tab, 16)
    state = json.JSONDecoder().raw_decode(html.split('var characterProfileInitialState = ', 1)[1])[0]
    c = state['character']
    if (unquote(c['slug']).casefold() != p['key'].casefold() or
            c['region'] != 'eu' or c['class']['slug'] != p['slug']):
        raise ValueError('Wrong character')
    guild = c.get('guild')
    if not guild or guild.get('slug') != GUILD:
        if c.get('isOutdated') or (guild and not guild.get('slug')):
            raise ValueError('Unverified guild')
        raise OutsideGuild(guild, c['lastUpdatedTimestamp']['iso8601'])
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
    except OutsideGuild as exc:
        if old and exc.updated < old['updated']:
            return old
        # A valid other guild is conclusive. For a missing guild field,
        # require a second, independent roster check.
        return LEFT if exc.guild else NO_GUILD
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


def confirmed_departures(players, results):
    removed = {k for k, v in results.items() if v is LEFT}
    uncertain = {k for k, v in results.items() if v is NO_GUILD}
    if uncertain:
        try:
            seen = {p['key'] for p in alternate()}
            if len(seen) >= max(75, len(players) * .8):
                removed.update(uncertain - seen)
        except Exception as exc:
            print('Roster check unavailable:', type(exc).__name__)
    if len(removed) > max(5, len(players) * .2):
        raise ValueError('Unexpected number of departures. Check data sources.')
    return removed


def update_history(history, players, removed, results, stamp):
    """Deduplicate stale listings and mark confirmed returns without erasing exits."""
    away = {event['key']: event for event in history if not event.get('returned')}
    for player in players:
        key = player['key']
        if key in removed:
            if key not in away:
                history.append(dict(key=key, name=player['name'], slug=player['slug'],
                                    level=player['level'], detected=stamp))
        elif key in away and isinstance(results.get(key), dict):
            away[key]['returned'] = stamp
    return history


def save_verified(roster, previous, results):
    removed = confirmed_departures(roster['players'], results)
    output = {}
    for p in roster['players']:
        key = p['key']
        if key in removed:
            print('Removed from active roster:', p['name'])
            continue
        r = results.get(key)
        if r is NO_GUILD:
            r = previous.get(key)
        if r:
            output[key] = r
    if not output:
        raise RuntimeError('No armory profiles available')
    stamp = datetime.now(timezone.utc).isoformat(timespec='seconds')
    log = Path('departures.json')
    history = json.loads(log.read_bytes()) if log.exists() else []
    update_history(history, roster['players'], removed, results, stamp)
    log.write_text(json.dumps(history, ensure_ascii=False, indent=2), 'utf8')
    if removed:
        roster['players'] = [p for p in roster['players'] if p['key'] not in removed]
        roster['stamp'] = stamp
        Path('guild.json').write_text(json.dumps(roster, ensure_ascii=False, separators=(',', ':')), 'utf8')
    FILE.write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')), 'utf8')
    print('Official profiles', len(output), 'reputation', sum('reputation' in v for v in output.values()))


if __name__ == '__main__':
    deadline = time.monotonic() + 720
    roster = json.loads(Path('guild.json').read_bytes())
    players = roster['players']
    previous = json.loads(FILE.read_bytes()) if FILE.exists() else {}
    with cf.ThreadPoolExecutor(4) as pool:
        results = dict(zip((p['key'] for p in players),
                           pool.map(lambda p: refresh(p, previous.get(p['key'])), players)))
    save_verified(roster, previous, results)
