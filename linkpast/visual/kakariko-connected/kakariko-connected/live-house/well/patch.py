"""Install the Western Well without changing the pinned character or overworld."""
from pathlib import Path
import json
from .compile import compile_well

here=Path(__file__).resolve().parent

def install_well(s,out):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:140],s.count(a))
        s=s.replace(a,b,1)
    data=json.JSONDecoder().raw_decode(s.split('const CONNECTED_WORLD=',1)[1])[0]
    facts=compile_well(here.parents[2],data['rooms']['47'])
    model='const WEST_WELL='+json.dumps(facts,separators=(',',':'))+';\n'+(here/'state.js').read_text()+(here/'room.js').read_text()+(here/'motion.js').read_text()
    one('const conn=(()=>{',model+'\nconst conn=(()=>{\n const wellMouth=fitWellMouth(data.parts);\n const westWell=makeWesternWell(WEST_WELL);\n const lightSave=makeLightSave({getItem:k=>globalThis.localStorage?.getItem(k)??null,setItem:(k,v)=>{if(!globalThis.localStorage)throw Error(\'disabled\');globalThis.localStorage.setItem(k,v);}});\n let wellNotice=\'\';')
    one('  if(!s)return walkWorld.at(x,z);\n  for(const', "  if(!s)return walkWorld.at(x,z);\n  if(s.type==='room'&&s.id===47)return westWell.at(x,z,r);\n  if(smithyPropHit(s,x,z,r))return null;\n  for(const")
    one("  if(s?.type!=='room')return [];", "  if(s?.type!=='room')return [];if(s.id===47)return portals.filter(p=>p.id===57);")
    one("const q=find(s,x,z+inward*.85,3);doorCache.set('in'+p.id,q);return q;",
        """const q=s.id===47?(p.hole?westWell.at(-9.44,9.375):westWell.at(8,12.78)):find(s,x,z+inward*.85,3);doorCache.set('in'+p.id,q);return q;""")
    one("function enter(p){if(p.id===75)", "function enter(p){if(p.id===128)return false;if(p.id===75)")
    one("function visualHeight(w){if(!w.drop)", "function visualHeight(w){if(!w.drop||w.drop.duration)")
    one(" function auto(m){", (here/'air.js').read_text()+"\n function auto(m){")
    one("conn.tickPractice(now);const has=", "conn.tickPractice(now);if(conn.tickAir(dt))return;const has=")
    one("let next=conn.walk(walker,m.dx,m.dz);", "if(conn.startWell(m,dt))return;let next=conn.walk(walker,m.dx,m.dz);if(next.smithyPortal&&conn.enterSmithyOpening(next,m,dt))return;")
    one("moveLinkDraft(walker,next,dt);linkMotionTime=", "if(next.drop&&conn.startEdge(walker,next,m,dt))return;moveLinkDraft(walker,next,dt);linkMotionTime=")
    one("for(const p of portals.filter(p=>p.area===currentOutside()))", "for(const p of portals.filter(p=>p.area===currentOutside()&&p.id!==128))")
    one("escapeBtn.hidden=!indoors()||cameraMode==='map';", "escapeBtn.hidden=!indoors()||scene?.id===47||cameraMode==='map';")
    one("  if(indoors()){\n    let best=null;", """  if(indoors()){
    if(scene.id===47){
     if(walker.drop)return null;
     const c=westWell.nearChest(walker);
     if(c&&!lightSave.open(c)&&[1,2,3].includes(c.index))return {label:'Open chest',call:()=>{
       const r=lightSave.grant(c);wellNotice=r.ok?(r.amount===20?'Found 20 rupees · saved':('Added '+r.amount+' rupees · saved')):r.reason;
       if(r.ok){
        const old=chunks.get(scene.base.image);if(old&&gl)gl.deleteBuffer(old[0]);
        chunks.delete(scene.base.image);geometry.delete(scene.base.image);dirty=true;
        if(typeof globalThis.dispatchEvent==='function')globalThis.dispatchEvent(new Event('kakariko-save'));
       }
       refresh();return r.ok;
     }};
    }
    let best=null;""")
    one("  if(!indoors())return outdoorStep(p,dx,dz);\n  let q=p;", """  if(!indoors())return outdoorStep(p,dx,dz);
  if(scene.id===47){
    if(p.drop&&performance.now()-p.drop.t0<325)return {...p,reason:''};
    return westWell.step(p,dx,dz,performance.now());
  }
  let q=p;""")
    one("  if(s.type==='area'&&(s.id===26||s.id===34)){emitQuarryGround", """  if(s.type==='room'&&s.id===47){
   emitWesternWell(westWell,s,v,put,box,lightSave);const result=new Float32Array(v);geometry.set(s.base.image,result);return result;
  }
  if(s.type==='area'&&(s.id===26||s.id===34)){emitQuarryGround""")
    one("function cam(x,z,y){return scene?", """function cam(x,z,y){if(scene?.type==='room'&&scene.id===47)return !westWell.cell(x,z)&&y<2.66;return scene?""")
    one("escapeBtn.hidden=!indoors();lastEnter=", "escapeBtn.hidden=!indoors()||s?.id===47;lastEnter=")
    one("const title=s=>s?.type==='room'?s.portal.pretty:", "const title=s=>s?.type==='room'?s.id===47?'Western Well':s.portal.pretty:")
    one("  const ok=place==='lake'?", """  if(place==='well'){
   const ok=set(null,walkWorld.at(wellMouth.cx,-22.02),Math.PI);if(ok)$('cameraHint').textContent='Walk or run straight off the ledge into the well';syncExplore(true);return ok;
  }
  const ok=place==='lake'?""")
    one("  if(handset)section('Start exploring',[", "  if(handset)section('Start exploring',[['Western Well',()=>readyExplore('well')],")
    one("document.body.append(dialog,fade,spriteAtlas,globalMap);", """const wellHud=document.createElement('div');wellHud.id='well-save';wellHud.hidden=true;wellHud.setAttribute('aria-live','polite');document.body.append(wellHud);
 document.body.append(dialog,fade,spriteAtlas,globalMap);""")
    one("function refresh(){if(!worldReady)return;", """function refresh(){if(!worldReady)return;
 const inWell=scene?.id===47,saved=lightSave.get();const showWallet=inWell||saved.data.rupees>0;
 wellHud.hidden=!showWallet;
 if(showWallet){const label=saved.data.rupees+' rupees'+(inWell&&wellNotice?' · '+wellNotice:'');if(wellHud.textContent!==label)wellHud.textContent=label;}""")
    one("return {musicLocation:()=>", "return {tickAir,startWell,startEdge,enterSmithyOpening,wellDebug:()=>({saved:lightSave.get(),inWell:scene?.id===47,player:{...walker},phase:walker.drop?(walker.drop.through?'shaft':'air'):'ground'}),musicLocation:()=>")
    one("window.connectedVillage=conn.debug;","window.connectedVillage=conn.debug;window.westernWell=conn.wellDebug;")
    one('<style>#inside,#secret',"""<style>#well-save[hidden]{display:none!important}#well-save{position:fixed;z-index:8;left:10px;top:64px;background:#1d3227ed;color:#fff3cc;border:1px solid #b5aa74;border-radius:8px;padding:5px 9px;font:600 12px system-ui;pointer-events:none;max-width:62vw}</style><style>#inside,#secret""")
    return s
