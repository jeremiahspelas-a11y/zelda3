"""Wire ROM-sourced guard posts and the unique entry 125 into the live world."""
from pathlib import Path
HERE=Path(__file__).parent

def apply(s):
    if 'const PALACE_POSTS=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a,s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{', (HERE/'palace_approach.js').read_text()+'const conn=(()=>{')
    # Existing wide-world mesh and prop collision share the verified four cells.
    one('const k=cell(i,j),c=color(i,j,k),wet=deep(k)||shallow(k),floor=surface(i,j);',
        '''const k=cell(i,j),c=color(i,j,k),wet=deep(k)||shallow(k),floor=surface(i,j);
   if(palaceShaftCell(i,j)&&removedNativePropCells.has(j*N+i)){
    palaceShaftMesh(i,j,floor,put);continue;
   }''')
    one('if(s.portal.castleEntry)return [s.portal];if(s.id===47)',
        '''if(s.portal.id===PALACE_HOLE.portal.id)return CASTLE_ROOM_DATA.portals.filter(p=>p.id===50);
  if(s.portal.castleEntry)return [s.portal];if(s.id===47)''')
    one("return !!(dialog.open||spriteAtlas.open||globalMap.open||padMenu.open||",
        "return !!(palaceTalk?.open||dialog.open||spriteAtlas.open||globalMap.open||padMenu.open||")
    one("if(specialRomReveal(o)){msg('This stone covers", "if(!isPalaceBush(o)&&specialRomReveal(o)){msg('This stone covers")
    one("if(specialRomReveal(o)||!eraseProp(o,owners))continue;",
        "if((specialRomReveal(o)&&!isPalaceBush(o))||!eraseProp(o,owners))continue;")
    one("spawnOriginalDrop(o,now);addPropBreak(o,linkYaw,now,470);n++;",
        "if(!isPalaceBush(o))spawnOriginalDrop(o,now);addPropBreak(o,linkYaw,now,470);n++;")
    one("spawnOriginalDrop(o,now);propHeld=o;touchActor?.setCarrying(true);dirty=true;msg('Carrying · tap A to throw');refresh();",
        """if(!isPalaceBush(o))spawnOriginalDrop(o,now);
   propHeld=o;touchActor?.setCarrying(true);dirty=true;
   msg(isPalaceBush(o)?'A passage! Walk into the opening to drop.':'Carrying · tap A to throw');refresh();""")
    one("if(o.rec){wideLight?.restoreProp(o.rec);invalidatePropOwner(o.screen);}else if(o.i!==undefined)",
        "if(o.rec){if(!isPalaceBush(o)){wideLight?.restoreProp(o.rec);invalidatePropOwner(o.screen);}}else if(o.i!==undefined)")
    one("if(wideLight.cellarBushNear?.(walker.x,walker.z))candidates",
        "if(!palaceChapter()&&wideLight.cellarBushNear?.(walker.x,walker.z))candidates")
    one("const at=p.id===50?wideLight.eastPocketEntrance?.(walker.x,walker.z):",
        "const at=p.id===50?(!palaceChapter()&&wideLight.eastPocketEntrance?.(walker.x,walker.z)):")
    one("  if(!indoors())return walkWide(p,dx,dz);",
        """  if(!indoors()){
   if(palaceChapter()&&palaceGuardActor&&!shellInside()&&!p.drop){
    const blockedBy=palacePostBlock(palacePosts(),p,dx,dz);
    if(blockedBy){
     if(p===walker)palaceWarning(blockedBy);
     return {...p,reason:'Palace Guard'};
    }
   }
   const q=walkWide(p,dx,dz);
   if(!q.reason&&!q.drop&&!p.drop&&palaceShaftReady(q))return {...q,palaceShaft:true};
   return q;
  }""")
    one("if(f.smithy)return tickSmithyShaft(f,dt);",
        "if(f.palace)return tickPalaceDescent(f,dt);\n  if(f.smithy)return tickSmithyShaft(f,dt);")
    one("let next=conn.walk(walker,m.dx,m.dz);if(next.smithyPortal",
        "let next=conn.walk(walker,m.dx,m.dz);if(next.palaceShaft&&conn.startPalaceDescent(next))return;if(next.smithyPortal")
    one("if(next.drop&&conn.startEdge(walker,next,m,dt))return;",
        "if(next.palaceShaft&&conn.startPalaceDescent(next))return;if(next.drop&&conn.startEdge(walker,next,m,dt))return;")
    one("moveLinkDraft(walker,next,.09);walker=next;refresh();",
        "if(next.palaceShaft&&startPalaceDescent(next))return;moveLinkDraft(walker,next,.09);walker=next;refresh();")
    one("    stormAudioState,openingPress,filmLens:", "    stormAudioState,openingPress,startPalaceDescent,filmLens:")
    one(" let tableau=null,tableauCard=null,uncleActor", (HERE/'palace_approach_runtime.js').read_text()+" let tableau=null,tableauCard=null,uncleActor")
    one("  if(!localRoom)drawWideLight(gl,program,attr,restore,frame,debugBaseline);",
        "  if(!localRoom)drawWideLight(gl,program,attr,restore,frame,debugBaseline);\n  drawPalaceGuardPosts(gl,program,attr,restore,view,now);")
    one("   if(start==='prologue'){",
        """   if(start==='castle-secret-approach'||start==='opening-guard-post'){
    const marks=start==='castle-secret-approach'?[[120.5,-20.25,0],[121.75,-21.5,Math.PI/2]]:
      [[110.5,59.75,Math.PI],[110.25,60.25,Math.PI]];
    for(const [x,z,heading] of marks)if(w.canStand(x,z,.17)&&set(null,{x,z,y:w.height(x,z)},heading))return;
    throw Error('No safe start at the requested palace reference');
   }
   if(start==='prologue'){""")
    # Prevent a second drop when stepping away after the normal exit or entering
    # the pool probe. Keep the existing ordinary room exit behavior.
    return s

def install_guard(site):
    import os, shutil
    from equipment.sentinel_mobile import optimize_sentinel
    target=site/'palace-guards'
    target.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(HERE.parent/'equipment/palace-guard-actor.js',target/'palace-guard-actor.js')
    mobile=target/'golden-sentinel-mobile.glb'
    if not mobile.exists():
        configured=os.getenv('ZELDA_SENTINEL_GLB')
        choices=[Path(configured)] if configured else [
            p/'source-assets/palace-guard/golden-sentinel.glb' for p in HERE.parents
        ]
        original=next((p for p in choices if p.is_file()),None)
        if original is None: raise FileNotFoundError('Set ZELDA_SENTINEL_GLB to the original Golden Sentinel GLB')
        optimize_sentinel(original,mobile)

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
