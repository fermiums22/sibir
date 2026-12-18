"""Keep the fast startup copy identical to the verified guild roster."""
import json
from pathlib import Path

roster = json.loads(Path('guild.json').read_bytes())
armory = json.loads(Path('armory.json').read_bytes())
aliases = {'Темная магия': 'Тьма', 'Чувство зверя': 'Повелитель зверей', 'Лед': 'Лёд'}
for player in roster['players']:
    profile = armory.get(player['key'])
    if not profile:
        continue
    player['level'] = max(player['level'], profile['level'])
    info = player.get('info') or {}
    date = profile['updated'][:10]
    if date < info.get('date', ''):
        continue
    gear = {slot: str(item[0]) for slot, item in profile['gear'].items()
            if slot not in ('SHIRT', 'TABARD')}
    if not gear:
        continue
    # Use the same profile for equipment and talents. Feral alone cannot
    # distinguish a bear from a cat, so leave that choice to the player.
    trees = sorted((s for s in profile['specs'] if s.get('active') is not False and s.get('points')),
                   key=lambda s: s['points'], reverse=True)
    if len(trees) == 1 or (trees and trees[0]['points'] > trees[1]['points']):
        tree = trees[0]['name']
        spec = {'spec': 'Feral Combat'} if tree == 'Сила зверя' else {'specialization': aliases.get(tree, tree)}
    else:
        spec = {'spec': info.get('spec', '')}
    player['info'] = dict(date=date, gear=gear, **spec)

# A single item ID can roll different suffixes. Keep the name from the
# character's own slot only while that same item is still equipped.
for player in roster['players']:
    info = player.get('info')
    if not info:
        continue
    equipped = armory.get(player['key'], {}).get('gear', {})
    info['names'] = {slot: item[1] for slot, item in equipped.items()
                     if info['gear'].get(slot) == str(item[0]) and item[1]}
data = json.dumps(roster, ensure_ascii=False, separators=(',', ':'))
Path('guild.json').write_text(data, encoding='utf8')
Path('roster.js').write_text('const packedGuild=' + data + ';\n', encoding='utf8')
