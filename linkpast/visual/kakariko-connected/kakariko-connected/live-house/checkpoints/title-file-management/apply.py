from pathlib import Path
import shutil,sys
here=Path(__file__).resolve().parent
dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
scripts=dist/'title-art'/'files'
for name in ('slots.js','manage.js'):shutil.copyfile(here/name,scripts/name)
p=dist/'connected-village'/'index.html'
s=p.read_text()
def edit(a,b):
 global s
 assert s.count(a)==1,(s.count(a),a[:100])
 s=s.replace(a,b,1)
if 'function ensureSelectedFile()' not in s:
 edit('<script src="/title-art/files/slots.js"></script>','<script src="/title-art/files/slots.js?v=manage1"></script>')
 edit('globalThis.ZeldaPlayerFiles.key(baseAdventureKey,selectedPlayerFile.id)','globalThis.ZeldaPlayerFiles.key(baseAdventureKey,selectedPlayerFile)')
 edit(' let replaySave=null;\n const storage={\n  getItem:()=>invalidPlayerFile?null:openingReplay?replaySave:globalThis.localStorage?.getItem(adventureKey)??null,\n  setItem:(_,v)=>{if(invalidPlayerFile)throw Error(\'Choose a valid player file first\');if(openingReplay)replaySave=v;else globalThis.localStorage.setItem(adventureKey,v);}\n };',''' let replaySave=null;
 function ensureSelectedFile(){
  if(invalidPlayerFile||selectedPlayerFile&&!globalThis.ZeldaPlayerFiles.current(globalThis.localStorage,selectedPlayerFile))
   throw Error('This player file is no longer registered. Return to Player Select.');
 }
 const storage={
  getItem:()=>{
   if(invalidPlayerFile)return null;
   if(openingReplay)return replaySave;
   ensureSelectedFile();
   return globalThis.localStorage?.getItem(adventureKey)??globalThis.ZeldaPlayerFiles?.seed(selectedPlayerFile,baseAdventureKey)??null;
  },
  setItem:(_,v)=>{
   if(invalidPlayerFile)throw Error('Choose a valid player file first');
   if(!openingReplay)ensureSelectedFile();
   if(openingReplay)replaySave=v;else globalThis.localStorage.setItem(adventureKey,v);
  }
 };''')
 p.write_text(s)
p=scripts/'menu.js';s=p.read_text()
if 'setupFileManager' not in s:
 edit('  launch(result.id);','''  if(e.submitter?.id==='register-play'){launch(result.id);return;}
  const id=result.id,n=result.name;panel.close();render();msg.textContent=n+' registered in file '+id+'.';
  $('slot-'+id)?.focus();''')
 edit(' render();\n})();',''' globalThis.setupFileManager({kit,store,render,announce:text=>{msg.textContent=text;}});
 render();
})();''')
 p.write_text(s)
p=scripts/'index.html';s=p.read_text()
if 'id="manage-files"' not in s:
 edit('</style><main>','''
 .manager-buttons{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:13px}
 .manager-buttons button{padding:8px 10px;background:#202a21}
 #manage-heading{font:700 1.56rem Georgia,serif;margin:0 0 7px;color:#f5dcaa}
 #manage-body{color:#ded5be;margin:6px 0 13px}
 #manage-options{display:grid;gap:8px;margin:9px 0 15px}
 #manage-options button{text-align:left;padding:8px 12px;line-height:1.25}
 .manage-actions{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
 .manage-actions button{padding:7px 12px}
 .danger{background:#783b39;color:#fff0d8;border-color:#e69788}
 #manage-title{font:700 1.56rem Georgia,serif;margin:0 0 7px;color:#f5dcaa;text-align:left}
 @media(max-width:380px){.register-actions button{flex:1 0 auto}}
 </style><main>''')
 edit('<div class="files" id="files" aria-label="Player files"></div>','''<div class="files" id="files" aria-label="Player files"></div>
<div class="manager-buttons" aria-label="Manage player files"><button type="button" id="copy-player">Copy Player</button><button type="button" id="erase-player">Erase Player</button></div>''')
 edit('<button type="submit" class="primary">Create and play</button>','''<button type="submit" id="register-only">Register name</button><button type="submit" class="primary" id="register-play">Create and play</button>''')
 edit('<audio id="music"','''<dialog id="manage-files" aria-labelledby="manage-title">
 <h2 id="manage-title"></h2><p id="manage-body"></p>
 <div id="manage-options"></div>
 <p class="menu-error" id="manage-error" role="status"></p>
 <div class="manage-actions"><button id="manage-cancel" type="button">Cancel</button><button id="manage-commit" type="button" hidden></button></div>
</dialog>
<audio id="music"''')
 edit('<script src="slots.js"></script><script src="menu.js"></script>', '<script src="slots.js?v=manage1"></script><script src="manage.js"></script><script src="menu.js?v=manage1"></script>')
 p.write_text(s)
