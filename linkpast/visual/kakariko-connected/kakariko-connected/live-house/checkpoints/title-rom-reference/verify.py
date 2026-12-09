import json,sys
from pathlib import Path
from PIL import Image
p=Path(sys.argv[1]); fs=json.loads((p/'frames.json').read_text()); byid={f['id']:f for f in fs}
assert len(fs)==len(byid)
assert set('publisher main-title title-return legend-map legend-throne legend-prison legend-altar empty-slots filled-slots name-grid copy-menu erase-menu bed-iris bed-first-message uncle-talk uncle-departs house-control'.split())<=set(byid),byid.keys()
for k, state in {'empty-slots':'01-05','name-grid':'04-03','copy-menu':'02-03','erase-menu':'03-03','bed-first-message':'0e-02','uncle-talk':'0e-02','house-control':'07-00'}.items():
 assert byid[k]['state']==state,(k,byid[k]['state'])
for f in fs:
 d=p/f['id']; assert Image.open(d/'frame.png').size==(256,224)
 for _,name in f['views']: Image.open(d/name).verify()
 assert len((d/'video-state.bin').read_bytes())==66648
 assert json.loads((d/'ppu.json').read_text())['mode'] in range(8)
assert Image.open(p/'legend-map/mode7.png').size==(1024,1024)
print(f'{len(fs)} distinct verified frames, including native optional save menus, original Mode 7 map and first house gameplay.')
