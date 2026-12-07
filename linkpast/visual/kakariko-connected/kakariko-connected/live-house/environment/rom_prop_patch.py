from pathlib import Path
import json
from .rom_prop_models import compile_props

def install(s,out):
    here=Path(__file__).resolve().parent
    root=here.parents[2]
    bundle=compile_props(root,out.parent/'world')
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    one('const data={"source_extent":', 'const ROM_PROP='+json.dumps(bundle,separators=(',',':'))+';\n'+
        "const ROM_PROP_MODE=new URLSearchParams(location.search).get('props')!=='classic';\n"+
        (here/'rom-props.js').read_text()+'\nconst data={"source_extent":')
    # Let the full-world renderer suppress only the generic blocks owned by
    # these stamps. Never write a byte of their gameplay collision field.
    one('legacyGround,castleOakMode);mountainPassage=', "legacyGround,castleOakMode,typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE?ROM_PROP:null);mountainPassage=")
    one('    const props=[];\n    wideLight.mesh', '''    const hasRomProps=typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE;
    const propStudy=new URLSearchParams(location.search).get('bush')==='sprite'&&s.id===27;
    const props=[];
    wideLight.mesh''')
    one('    if(s.id===WIDE_LIGHT.courtyard.screen){', '''    if(hasRomProps)for(const rec of romPropRecords(ROM_PROP,s.id)){
     const [kind]=rec;
     if(kind==='bush'&&propStudy)continue;
     const [x,z]=romPropPosition(rec);
     if(kind==='bush'&&wideLight.cellarBushRemoved(x,z))continue;
     romPropDraw(ROM_PROP.models[kind],x,wideLight.height(x,z),z,v);
    }
    if(s.id===WIDE_LIGHT.courtyard.screen){''')
    one('     drawCourtyardProps(c,wideLight.height,put,a.reuseFence,','''     const propsOnly=hasRomProps?{...c,props:c.props.filter(p=>p.kind!=='boulder'&&(p.kind!=='bush'||propStudy))}:c;
     drawCourtyardProps(propsOnly,wideLight.height,put,a.reuseFence,''')
    one('    if(s.id===WIDE_LIGHT.eastGarden.screen){','    if(!hasRomProps&&s.id===WIDE_LIGHT.eastGarden.screen){')
    # Legacy scenes are checked against the actual live grid before their
    # old meshes may be replaced. Real edits made to a scene remain authoritative.
    one('   const author=s.id===34?', '''   const hasRomProps=typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE;
   const verifiedProps=hasRomProps?romPropRecords(ROM_PROP,s.id).filter(r=>romPropForArea(ROM_PROP,s,r)):[];
   if(s.id!==34)for(const rec of verifiedProps){
    const [x,z]=romPropPosition(rec);
    romPropDraw(ROM_PROP.models[rec[0]],x,areaHeight(s,x,z),z,v);
   }
   const notReplaced=cfg=>{
    if(!hasRomProps||!cfg?.shrubs?.length)return cfg;
    return {...cfg,shrubs:cfg.shrubs.filter(([u,w])=>!verifiedProps.some(r=>{
     if(r[0]!=='bush'&&r[0]!=='dryBush')return false;
     const [x,z]=romPropPosition(r);
     return Math.hypot(x-s.ox-u,z-s.oz-w)<.46;
    }))};
   };
   const author=s.id===34?''')
    one('const kit=author?environmentKit(s,author,v,put,box):null;','const kit=author?environmentKit(s,notReplaced(author),v,put,box):null;')
    one('const ecological=environmentKit(s,EAST_TERRAIN.kit[s.id],v,put,box);','const ecological=environmentKit(s,notReplaced(EAST_TERRAIN.kit[s.id]),v,put,box);')
    one('if(s.id===50)environmentKit(s,TERRACE_KIT,v,put,box).shrub();','if(s.id===50)environmentKit(s,notReplaced(TERRACE_KIT),v,put,box).shrub();')
    return s
