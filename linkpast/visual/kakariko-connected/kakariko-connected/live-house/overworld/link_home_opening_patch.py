"""Opt-in prologue patch for the existing cottage and Young Link renderer."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

CSS="""<style>
#link-opening{position:absolute;z-index:36;left:50%;bottom:calc(13px + env(safe-area-inset-bottom));width:min(92vw,550px);max-height:43dvh;overflow:auto;transform:translateX(-50%);padding:12px 15px;border:1px solid #af9474;border-radius:12px;color:#f8edda;background:#151b20f5;box-shadow:0 4px 24px #0009;line-height:1.41}
#link-opening[hidden],#link-opening button[hidden]{display:none}
#link-opening strong{color:#ffe6ae}
#link-opening p{margin:4px 0 8px}
#link-opening button{min-height:44px;padding-inline:16px}
body.link-opening-active #fpsControls,body.link-opening-active #bar{display:none!important}
body.link-opening-night>canvas{filter:brightness(var(--opening-light,.66)) saturate(.86)}
body.link-opening-rain:after{content:'';position:fixed;z-index:11;inset:0;pointer-events:none;background:repeating-linear-gradient(113deg,transparent 0 21px,#b3d3ff36 21px 22px,transparent 23px 42px);background-size:120px 210px;mask-image:repeating-linear-gradient(0deg,transparent 0 11px,#0009 13px 33px,transparent 36px 49px);animation:link-rain .23s linear infinite}
@keyframes link-rain{to{background-position:-60px 210px}}
@media(prefers-reduced-motion:reduce){body.link-opening-rain:after{animation:none}}
</style>"""
UI="""
 let homeOpening=null,openingPose=null,openingRoom=null,openingLayout=null,openingCard=null,lastOpeningCard='',openingRain=false,openingBuffer=null;
 function prepareLinkOpening(w,home){
  fetch('./world/link-home-prologue.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(copy=>{
   if(!Array.isArray(copy)||copy[0]?.rom!==31||copy[1]?.rom!==13)throw Error('Unexpected prologue dialogue');
   const layout=linkOpeningLayout(home,linkHomePlan(home));
   if(!layout||!set(null,layout.floor,.40))throw Error('No clear dismount path');
   openingRoom=home;openingLayout=layout;homeOpening=makeLinkOpening(layout,copy);openingRain=true;warmLinkHome();
   document.body.classList.add('link-opening-active');
   const panel=document.createElement('section');panel.id='link-opening';panel.setAttribute('aria-label','Beginning of the journey');
   const box=document.createElement('div');box.setAttribute('aria-live','polite');
   const speaker=document.createElement('strong'),line=document.createElement('p');
   box.append(speaker,line);
   const button=document.createElement('button');button.type='button';panel.append(box,button);document.body.append(panel);
   panel.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key)||e.target===button)return;e.preventDefault();button.click();});
   button.onclick=()=>{if(!ocarinaActor&&ocarinaState!=='failed')return;if(homeOpening?.next(performance.now()))dirty=true;};
   openingCard={panel,speaker,line,button};dirty=true;refresh();
  }).catch(e=>{
   console.warn('Prologue unavailable',e);
   const z=home.front+.648;set(null,{x:home.x,z,y:w.height(home.x,z)},0);
   $('status').textContent='The prologue could not load; normal play is available';
  });
 }
 function updateLinkOpening(t){
  if(openingRain){
   document.body.classList.add('link-opening-night');
   document.body.classList.toggle('link-opening-rain',!homeOpening?.active&&!shellInside()&&!indoors());
  }
  if(!homeOpening||!homeOpening.active){openingPose=null;return false;}
  const {pose,stage,page,card,label,elapsed}=homeOpening.sample(t);openingPose=pose;
  if(stage===2&&elapsed>=3200&&elapsed<4270&&!linkHomeDoor.target())linkHomeDoor.toggle(t);
  if((stage===2&&elapsed>=4270||stage===3)&&linkHomeDoor.target())linkHomeDoor.toggle(t);
  document.body.style.setProperty('--opening-light',stage===5?'.74':(.49+.25*pose.prop).toFixed(3));
  if(stage===5){
   openingPose=null;document.body.classList.remove('link-opening-active');openingCard.panel.hidden=true;
   clearCameraInput();updateGroundCamera();dirty=true;refresh();return true;
  }
  const key=stage+':'+page;
  if(key!==lastOpeningCard){
   lastOpeningCard=key;openingCard.speaker.textContent=card.speaker;openingCard.line.textContent=card.text;
  }
  const ready=!!ocarinaActor||ocarinaState==='failed';
  const next=ready?label:'Loading Link…';
  if(openingCard.button.textContent!==next)openingCard.button.textContent=next;
  openingCard.button.disabled=!ready;openingCard.button.hidden=!label;
  const target=[pose.x,openingLayout.bedY+.17,pose.z-.12];
  eye=openingLayout.eye;
  const [dx,dz]=[eye.x-target[0],eye.z-target[2]];
  yaw=Math.atan2(dx,dz);pitch=Math.atan2(target[1]-eye.y,Math.hypot(dx,dz));
  return true;
 }
 function renderOpeningQuilt(gl,attr,restore,room){
  if(!openingPose||room!==openingRoom)return;
  if(!openingBuffer)openingBuffer=gl.createBuffer();
  const v=openingQuilt(openingLayout,openingPose);
  gl.bindBuffer(gl.ARRAY_BUFFER,openingBuffer);gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);
  linkHomeDrawBuffer(gl,attr,openingBuffer,v.length/10);restore();
 }
"""
POSE="""
   if(storyPose){
    const {tilt,breath}=storyPose, cos=Math.cos(tilt), sin=Math.sin(tilt);
    const pivot=.52*Math.abs(sin), dx=.002*Math.abs(sin)*Math.sin(clock*2);
    for(let k=0;k<data.length;k+=12){
     const Y=data[k+1]-y-pivot,Z=data[k+2]-z;
     data[k]+=dx;data[k+1]=y+cos*Y-sin*Z+breath*Math.abs(sin)*.35;
     data[k+2]=z+sin*Y+cos*Z;
     const NY=data[k+8],NZ=data[k+9];
     data[k+8]=cos*NY-sin*NZ;data[k+9]=sin*NY+cos*NZ;
    }
   }
"""
def apply_actor(s):
    if 'if(storyPose){' in s:return s
    assert s.count('drop,onEvent,chargeSide=false}')==1
    s=s.replace('drop,onEvent,chargeSide=false}','drop,onEvent,chargeSide=false,storyPose=null}')
    s=s.replace('const visible=a=>showGear(a.gear,swordActive,shieldActive);',
        'const visible=a=>(!storyPose||!a.gear)&&showGear(a.gear,swordActive,shieldActive);')
    s=s.replace('   restore();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);',
        POSE+'   restore();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);')
    assert 'if(storyPose){' in s
    return s

def apply(s):
    if 'function prepareLinkOpening(' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one('</title>','</title>'+CSS)
    one('const conn=(()=>{',(HERE/'link_home_opening.js').read_text()+'\nconst conn=(()=>{')
    one(' function openWideLight(){',UI+'\n function openWideLight(){')
    one("   if(start?.startsWith('cottage-')){","""   if(start==='prologue'){
    const home=findLinkHome();
    if(!home)throw Error('Native room 260 unavailable');
    prepareLinkOpening(w,home);return;
   }
   if(start?.startsWith('cottage-')){""")
    one('lookOnly:()=>looking,','lookOnly:()=>looking||!!homeOpening?.active,openingActive:()=>!!homeOpening?.active,openingPose:()=>openingPose,openingUpdate:updateLinkOpening,openingMusic:()=>openingRain?(homeOpening?.active?homeOpening.cue:3):null,')
    one('   drawLinkHomeFurnishings(gl,attr,restore,home);','   drawLinkHomeFurnishings(gl,attr,restore,home);\n   renderOpeningQuilt(gl,attr,restore,home);')
    one("  const wanted=manual===null?romRouteCue(SNES_MUSIC,area,door):{id:manual,level:1};",
        "  const intro=conn.openingMusic();\n  const wanted=manual===null?(intro===null?romRouteCue(SNES_MUSIC,area,door):{id:intro,level:.87}):{id:manual,level:1};")
    one('const now=performance.now(),clock=now*.001,cottageCutaway=', 'const now=performance.now();if(conn.openingUpdate(now))dirty=true;const clock=now*.001,cottageCutaway=')
    one("import('./young/actor.js?motion=2')","import('./young/actor.js?motion=3')")
    one("  const info=ocarinaActor.draw(clock,{x:walker.x,y:visualHeight(walker)+conn.swordLift(now),z:walker.z,yaw:linkYaw,",
        """  const pose=conn.openingPose();
  const info=ocarinaActor.draw(clock,{storyPose:pose,x:pose?.x??walker.x,y:pose?.y??(visualHeight(walker)+conn.swordLift(now)),z:pose?.z??walker.z,yaw:pose?(pose.rise*Math.PI*.5):linkYaw,""")
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1]);path.write_text(apply(path.read_text()))
    actor=Path(sys.argv[2]);actor.write_text(apply_actor(actor.read_text()))
