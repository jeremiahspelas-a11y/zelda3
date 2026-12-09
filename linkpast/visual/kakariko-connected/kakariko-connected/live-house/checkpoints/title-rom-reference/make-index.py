"""Build a manifest from the captures; omit unavailable future snapshots while recording."""
from pathlib import Path
import argparse,json
p=argparse.ArgumentParser()
p.add_argument('captures',type=Path); p.add_argument('output',type=Path); a=p.parse_args()
entries=[]
def scene(group,route,t,id,title,note,state=None):
 c=sorted((a.captures/('title-color-'+route)).glob(f'{t:05d}-*.ppm'))
 if state:c=[v for v in c if v.stem.split('-')[1]==state]
 if c:entries.append(dict(group=group,id=id,title=title,note=note,snapshot=str(c[0].with_suffix(''))))
t='Boot and title'
for f in [
 (90,'publisher','Nintendo Presents','The publisher screen appears before the title.'),
 (270,'triforce-entry','Triforce enters','The three pieces enter over black. Capture the animation as geometry, not a flat logo.'),
 (540,'triforce-rotation','Triforce rotating','Use these poses to match rotation, timing and screen-space spacing.'),
 (720,'triforce-joined','Triforce assembled','The pieces lock into their emblem before the logo fades in.'),
 (810,'logo-fade','Logo fade-in','Logo and subtitle fade above the assembled Triforce.'),
 (900,'sword-strike','Sword and logo entrance','The title sword enters before the landscape is fully lit.'),
 (1080,'main-title','Complete title','Castle, treeline and horizon sit behind separate title art and the sword.'),
 ]:scene(t,'full',*f)
t='Idle legend (wait at title)'
for f in [
 (1800,'legend-land','Legend: Hyrule','The idle story opens with a framed illustration and separately scrolling text.'),
 (3150,'legend-golden','Legend: Golden Land','The panoramic illustration changes while the frame remains.'),
 (4770,'legend-sages','Legend: Seven wise men','The sage illustration belongs to its own composition.'),
 (5310,'legend-seal','Legend: the seal','A separate illustration and text close the parchment portion.'),
 (5850,'legend-map','Legend: castle map','The perspective is an SNES Mode 7 effect. Inspect the flat source map separately.'),
 (6390,'legend-throne','Legend: throne room','The throne room has real tilemap geometry and independently staged actors.'),
 (6930,'legend-throne-later','Legend: throne room (later)','Useful reference for text timing without changing the room footprint.'),
 (7470,'legend-prison','Legend: Zelda in prison','The palace vignette changes to the prison scene.'),
 (8010,'legend-prison-later','Legend: prison (later)','Inspect the object layer independently from dungeon walls.'),
 (8550,'legend-altar','Legend: altar','The last story vignette uses its own room tiles.'),
 (9090,'legend-altar-end','Legend: altar (final text)','The idle sequence returns toward the title after the story.'),
 (10080,'title-return','Title returns','The unattended story loops back to the original title.'),
 ]:scene(t,'full',*f)
t='Player select and registration'
for f in [
 ('path',1175,'empty-slots','Player Select: empty slots','Fresh SRAM opens the original three-slot menu.'),
 ('path',1300,'name-grid','Register Your Name','Native name-entry grid, frame, cursor and glyph palette.'),
 ('path',1475,'name-letter','Register Your Name: letter entered','The captured letter is test input, not a required name.'),
 ('path',1575,'filled-slots','Player Select: registered slot','A confirmed name returns to Player Select with the new file.'),
 ('copy',1950,'copy-menu','Copy Player','Optional branch reached from Player Select. No owner save was modified.'),
 ('erase',1950,'erase-menu','Erase Player','Optional branch reached from Player Select. No owner save was modified.'),
 ]:scene(t,*f)
t='Load the file and enter the house'
for f in [
 ('path',1825,'bed-iris','Opening iris','The room reveal uses a hardware window; compare with the complete composite.'),
 ('path',1875,'bed-first-message','Link in bed: first voice','Link’s first interior, room $104, with Zelda’s telepathic text.'),
 ('path',2550,'bed-zelda','Link in bed: message continues','The same room persists beneath the message.'),
 ]:scene(t,*f)
for f in [
 (3645,'uncle-talk','Uncle’s first message','Uncle’s dialogue uses a separate cartridge text state.'), (3735,'uncle-departs','Uncle walks to the door','The original sprite walks away as play begins.'),
 (5490,'house-control','Link’s house gameplay','The camera remains in the house when player control is returned.'),
 ]:scene(t,'wake',*f)
a.output.write_text(json.dumps(entries,indent=2))
