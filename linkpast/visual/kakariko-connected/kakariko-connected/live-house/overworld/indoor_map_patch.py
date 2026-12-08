"""Add a current-room reference map without replacing the outside atlas."""
import argparse
from pathlib import Path

def apply(s):
    here=Path(__file__).resolve().parent
    if 'id=\'active-room-map\'' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1, (a[:105],s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{',(here/'indoor-map.js').read_text()+'\nconst conn=(()=>{')
    one(' /* The world atlas is a live reference, not another gameplay scene. */',(here/'indoor-map-ui.js').read_text()+'\n /* The world atlas is a live reference, not another gameplay scene. */')
    one('function openAtlas(){if(directHouse)return false;','function openAtlas(){if(openRoomMap())return true;if(directHouse)return false;')
    one("function openFullAtlas(world='light'){if(directHouse)return false;",
        "function openFullAtlas(world='light',outside=false){if(!outside&&openRoomMap())return true;if(directHouse)return false;")
    one("  if(mini.hidden||!miniCtx||!miniImage?.complete||!miniImage.naturalWidth)return;",
        """  const roomRef=activeIndoorMap();const mapLabel=roomRef?'Room map':'World map';
  if(worldToggle.textContent!==mapLabel)worldToggle.textContent=mapLabel;
  if(directHouse)worldToggle.hidden=!roomRef;
  worldToggle.setAttribute('aria-label',roomRef?'Open the current room sprite map':'Open the full original world map');
  mini.setAttribute('aria-label',roomRef?'Open the current room sprite map':'Open the original Kakariko sprite map');
  if(!mini.hidden&&miniCtx&&roomRef){
   const art=roomArtwork(roomRef),key=[roomRef.key,roomRef.x.toFixed(1),roomRef.z.toFixed(1),Math.round(linkYaw*100),!!art?.image].join(':');
   if(force||key!==miniKey){miniKey=key;paintIndoorMap(miniCtx,roomRef,art,indoorMapHeading(linkYaw));}
   if(miniCaptionKey!==roomRef.key){miniCaptionKey=roomRef.key;miniCaption.textContent=roomRef.label;}
   return;
  }
  if(mini.hidden||!miniCtx||!miniImage?.complete||!miniImage.naturalWidth)return;""")
    one('if(directHouse)phoneButtons.append(travelToggle);','if(directHouse){worldToggle.hidden=true;phoneButtons.append(travelToggle,worldToggle);}')
    one('spriteAtlas.open||globalMap.open||padMenu.open','spriteAtlas.open||globalMap.open||indoorMap.open||padMenu.open')
    one("conn.openFullAtlas('light');document.querySelector", "conn.openFullAtlas('light',true);document.querySelector")
    one("conn.openFullAtlas(atlasHint==='dark'?'dark':'light'))","conn.openFullAtlas(atlasHint==='dark'?'dark':'light',true))")
    one('function spriteAtlasOpen(){return document.getElementById(\'combined-sprite-map\')?.open===true;}',
        "function spriteAtlasOpen(){return !!(document.getElementById('combined-sprite-map')?.open||document.getElementById('active-room-map')?.open);}")
    css="""#active-room-map{width:min(520px,95vw);max-height:92dvh;padding:0;border-radius:14px;border:1px solid #928760;background:#0e1c16;color:#f5ebcf}
#active-room-map[open]{display:flex;flex-direction:column}
#active-room-map::backdrop{background:#0b1511e8}
#active-room-map canvas{display:block;width:min(100%,68dvh);height:auto;align-self:center;aspect-ratio:1;image-rendering:pixelated}
#active-room-map button{min-height:44px;flex-shrink:0}
#active-room-map footer{border-top:1px solid #596850}"""
    one('</style><style>#full-overworld{','</style><style>\n'+css+'\n</style><style>#full-overworld{')
    return s

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('index',type=Path)
    ap.add_argument('--out',type=Path)
    args=ap.parse_args()
    (args.out or args.index).write_text(apply(args.index.read_text()))
