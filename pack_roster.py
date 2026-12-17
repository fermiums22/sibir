"""Keep the fast startup copy identical to the verified guild roster."""
import json
from pathlib import Path

roster = json.loads(Path('guild.json').read_bytes())
data = json.dumps(roster, ensure_ascii=False, separators=(',', ':'))
Path('roster.js').write_text('const packedGuild=' + data + ';\n', encoding='utf8')
