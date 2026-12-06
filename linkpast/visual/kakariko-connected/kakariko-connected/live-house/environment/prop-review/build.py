"""Package private sprite reference crops and the exact in-game model data."""
from pathlib import Path
import re,json
from PIL import Image
r=Path.cwd()
site=r/'kakariko-reference/private-site/dist/connected-village'
v=json.loads(re.search(r'const ROM_PROP=(.*);', (site/'index.html').read_text())[1])
out=site/'sprite-props';out.mkdir(exist_ok=True)
art=Image.open(site/'world/overworld-light.png')
for k,(x,z,w) in v['sources'].items():
    art.crop((x,z,x+w,z+w)).save(out/f'{k}.png')
(out/'models.json').write_text(json.dumps({'models':v['models']},separators=(',',':')))
(out/'index.html').write_text(Path(__file__).with_name('index.html').read_text())
