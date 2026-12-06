"""Emit a reviewed, source-only GitHub sync plan for the existing playtest branch."""
from pathlib import Path
import sys,json,re
root=Path(__file__).resolve().parents[2]
src=root/'kakariko-connected'
files={}
for parent in [src,root/'young-link-import/web']:
 for p in parent.rglob('*'):
  if not p.is_file():
   continue
  r=p.relative_to(root).as_posix()
  if r.startswith('kakariko-connected/release/') or p.name=='baseline.html':
   continue
  if r in {'kakariko-connected/live-house/environment/asset-studio/index.html','kakariko-connected/live-house/environment/prop-review/index.html','kakariko-connected/live-house/environment/forest-map.html','kakariko-connected/live-house/underlay/review.html','kakariko-connected/live-house/evidence/review.html','kakariko-connected/live-house/evidence/claims.json'}:
   files[r]=p
   continue
  if p.suffix not in {'.py','.js','.mjs','.css','.glsl','.md','.sh'}:
   if r not in {'kakariko-connected/live-house/environment/annex.json','kakariko-connected/live-house/environment/maze.json','kakariko-connected/live-house/environment/smithy.json','kakariko-connected/live-house/rom_music/capture.c'}:
    continue
  files[r]=p
files['README.md']=src/'release/GITHUB-README.md'
files['RELEASE.md']=Path(sys.argv[1])
files['LIGHT-WORLD-WORKPLAN.md']=src/'release/LIGHT-WORLD-WORKPLAN.md'
files['ORCHESTRATION.md']=src/'release/ORCHESTRATION.md'
for name in ('production-gate.py','production.html','PRODUCTION.md'):
 files['kakariko-connected/release/'+name]=src/'release'/name
files['kakariko-connected/release/stage-github.py']=Path(__file__)
prefix='linkpast/visual/kakariko-connected/'
payload=[]
for name,p in sorted(files.items()):
 data=p.read_bytes()
 assert not data.startswith((b'glTF',b'PK\x03\x04',b'\x89PNG')),p
 assert len(data)<45000,p
 text=data.decode('utf-8')
 assert not re.search(r'data:image/png;base64,[A-Za-z0-9+/=]{200,}',text),p
 payload.append({'path':prefix+name,'mode':'100755' if p.suffix=='.sh' else '100644','type':'blob','content':text})
print(json.dumps(payload,ensure_ascii=True))
