"""Install the owner-only original score; never ship source ROM/bank data."""
from pathlib import Path
import json,shutil
here=Path(__file__).resolve().parent
music=here/'rom_music'

def add_rom_music(s,out):
    # Output is generated from the owner's provided ROM, outside public Git.
    source=here.parent.parent/'work-rom-audio-final'
    data=json.loads((source/'manifest.json').read_text())
    assert data['romSha1']=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    assert [r['id'] for r in data['tracks'] if r.get('file')]==list(range(1,35))
    assert data['tracks'][6]['loopEnd']>80
    d=out.parent/'rom-audio'
    d.mkdir(exist_ok=True)
    (d/'manifest.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    for r in data['tracks']:
        f=r['file']
        assert f==f'track-{r["id"]:02}.opus'
        shutil.copyfile(source/f,d/f)
    fxdir=here.parent.parent/'work-rom-effects'
    fx=json.loads((fxdir/'manifest.json').read_text())
    assert fx['romSha1']==data['romSha1']
    assert {k:(v['apuPort'],v['command'],v['file']) for k,v in fx['cues'].items()}=={
        'sword.swish':(2,1,'sword-swish.opus'),'shield.block':(2,6,'shield-block.opus')}
    for r in fx['cues'].values():shutil.copyfile(fxdir/r['file'],d/r['file'])
    # Distinguish catalogued N64 gear cues from our authenticated SNES captures.
    from runpy import run_path
    verifier=run_path(str(music/'prepare_oot_gear.py'))
    oot_dir=here.parent.parent/'work-oot-gear-audio'
    oot=json.loads((oot_dir/'manifest.json').read_text())
    assert oot['catalog']==verifier['CATALOG'] and oot['commandReference']==verifier['SFX_TABLE']
    assert set(oot['cues'])=={cue[0] for cue in verifier['GEAR']}
    for cue in verifier['GEAR']:
        name=cue[0]
        r=oot['cues'][name]
        f=oot_dir/('oot-'+name.replace('.','-')+'.wav')
        assert verifier['verify_wav'](cue,f.read_bytes())==r
        shutil.copyfile(f,d/r['file'])
    fx={**fx,'cues':{**fx['cues'],**oot['cues']},'ootGear':{
        'catalog':oot['catalog'],'commandReference':oot['commandReference']}}
    (d/'effects.json').write_text(json.dumps(fx,separators=(',',':'))+'\n')
    scene='return {referenceOpen,'
    init='window.connectedVillage=conn.debug;'
    assert s.count(scene)==1 and s.count(init)==1
    field="""musicLocation:()=>{
      const portal=scene?.type==='room'?scene.portal:null;
      const area=portal?owner(portal.wx,portal.wz):owner(walker.x,walker.z);
      return {area,door:portal?.id??(nativeHouse.inside(walker)?75:null)};
    },"""
    s=s.replace(scene,'return {'+field+'referenceOpen,',1)
    anchor="globalMap.open||padMenu.open||"
    assert s.count(anchor)==1
    s=s.replace(anchor,anchor+"document.querySelector('dialog[aria-label=\"Original SNES soundtrack\"][open]')||",1)
    code='const SNES_MUSIC='+json.dumps(data,separators=(',',':'))+';\n'
    code+='const GAME_EFFECTS='+json.dumps(fx['cues'],separators=(',',':'))+';\n'
    code+=(music/'player.js').read_text()+'\n'+(music/'effects.js').read_text()+'\n'+(music/'ui.js').read_text()
    return s.replace(init,init+'\n'+code,1)
