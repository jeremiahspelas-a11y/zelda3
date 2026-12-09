from pathlib import Path
import shutil,sys
here=Path(__file__).resolve().parent
dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
scripts=dist/'title-art'/'files';scripts.mkdir(parents=True,exist_ok=True)
for name in ('slots.js','menu.js','index.html'):
 shutil.copyfile(here/name,scripts/name)
p=dist/'connected-village'/'index.html'
s=p.read_text()
def edit(a,b,n=1):
 global s
 assert s.count(a)==n,(s.count(a),a[:80])
 s=s.replace(a,b,1)
if 'const titleFileQuery=' not in s:
 edit("// One startup decision shared by default, saved links, HUD, terrain and gameplay.\nfunction romWorldLaunch(query){",'''// One startup decision shared by default, saved links, HUD, terrain and gameplay.
const titleFileQuery=new URLSearchParams(location.search);
let selectedPlayerFile=null;
if(titleFileQuery.has('slot')){
 try{
  const match=globalThis.ZeldaPlayerFiles?.read(globalThis.localStorage,titleFileQuery.get('slot'));
  if(match?.ok&&!match.empty)selectedPlayerFile=match;
 }catch{}
 if(!selectedPlayerFile)location.replace('/title-art/files/?notice=choose');
}
function romWorldLaunch(query){''',n=2)
 edit('<script src="./opening-storm.js?doorsill=1"></script>','<script src="./opening-storm.js?doorsill=1"></script><script src="/title-art/files/slots.js"></script>')
 edit("else if(cmd==='Name')append('Link');","else if(cmd==='Name')append(typeof selectedPlayerFile!=='undefined'&&selectedPlayerFile?selectedPlayerFile.name:'Link');")
 edit(''' const adventureKey=openingPlaythrough?OPENING_SAVE_KEY:LIGHT_SAVE_KEY;''',''' const baseAdventureKey=openingPlaythrough?OPENING_SAVE_KEY:LIGHT_SAVE_KEY;
 const invalidPlayerFile=openingQuery.has('slot')&&!selectedPlayerFile;
 const adventureKey=selectedPlayerFile?globalThis.ZeldaPlayerFiles.key(baseAdventureKey,selectedPlayerFile.id):baseAdventureKey;''')
 edit('''  getItem:()=>openingReplay?replaySave:globalThis.localStorage?.getItem(adventureKey)??null,
  setItem:(_,v)=>{if(openingReplay)replaySave=v;else globalThis.localStorage.setItem(adventureKey,v);}''','''  getItem:()=>invalidPlayerFile?null:openingReplay?replaySave:globalThis.localStorage?.getItem(adventureKey)??null,
  setItem:(_,v)=>{if(invalidPlayerFile)throw Error('Choose a valid player file first');if(openingReplay)replaySave=v;else globalThis.localStorage.setItem(adventureKey,v);}''')
 p.write_text(s)
for p in (dist/'title-art'/'reveal'/'index.html',dist/'title-art'/'motion'/'index.html'):
 s=p.read_text()
 s=s.replace('02-triforce-entrance-1920x1080.png','02-triforce-clean-1920x1080.png')
 if '/reveal/' in str(p):
  s=s.replace('<a href="/connected-village/?play=light-world&amp;start=prologue">Start the 3D prologue</a>','<a href="/title-art/files/">Player select</a>')
  if 'id="start-game"' not in s:
   s=s.replace('<span id="time">0.0 / 13.9 s</span></div>','<span id="time">0.0 / 13.9 s</span><a id="start-game" class="play" href="/title-art/files/">Start game</a></div>')
  # Read more clearly at a narrow portrait when there are two buttons.
  s=s.replace('.bar{display:flex;align-items:center;gap:12px;', '.bar{display:flex;align-items:center;flex-wrap:wrap;gap:10px;')
  s=s.replace('font-weight:750;padding:9px 16px}', 'font-weight:750;padding:9px 12px;text-decoration:none;border-radius:9px;white-space:nowrap}')
  s=s.replace('poster="../04-title-reveal-1920x1080.png"', 'poster="../04-title-reveal-1920x1080.png?v=gold2"').replace('src="title-opening.mp4"', 'src="title-opening.mp4?v=gold2"')
 else:
  s=s.replace('src="opening-motion.mp4"', 'src="opening-motion.mp4?v=gold2"')
 p.write_text(s)
