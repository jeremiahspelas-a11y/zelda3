from pathlib import Path
p=Path('../kakariko-reference/private-site/dist/ledge-test/index.html')
s=p.read_text()
def r(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b,1)
r('<title>Kakariko · Source ledges and third-person test</title>','<title>Kakariko · Playable Link rig</title>')
r('Kakariko · Ledge test</','Kakariko · Link rig</')
r("btnThird.textContent='Third-person Link';","btnThird.textContent='Play as Link';")
r("Third-person draft · left stick moves · drag to orbit","Link · left stick moves · drag to orbit")
r("const btnThird=document.createElement('button');", """const statButton=document.createElement('button');statButton.textContent='Link stats';$('bar').append(statButton);
const statCard=document.createElement('dialog');statCard.innerHTML='<h2>Link · A Link to the Past</h2><p><b>Original game:</b> Starts with 3 hearts, up to 20. Equipment and magic change what Link can do; there are no RPG ability scores.</p><p><b>Village model:</b> 1.50 m (4 ft 11 in) to the cap tip. A scale choice, not an official height. A youthful hero in a green cap and tunic, shaped from the ROM views.</p><p>Movement, ledge drops and full camera controls are in this test. Combat, damage and gear are not implemented here.</p><p><a href="./Link-Kakariko-Preview.blend" download>Blender rig</a> · <a href="./Link-Kakariko-Preview.glb" download>Animated GLB</a></p><form method=dialog><button>Close</button></form>';statCard.style.cssText='color:#f6f1dc;background:#23312e;border:1px solid #e7c981;border-radius:12px;max-width:min(520px,88vw);padding:20px';document.body.append(statCard);statButton.onclick=()=>statCard.showModal();
const btnThird=document.createElement('button');""")
r("uniform float sourceTime;varying vec3 vcolor;", """uniform float sourceTime;uniform float linkSkin;uniform vec4 linkRoot;
uniform mat4 linkMatrices[12];attribute vec4 jointIndex;attribute vec4 jointWeight;
varying vec3 vcolor;
mat4 jointAt(float i){
 if(i<0.5)return linkMatrices[0];if(i<1.5)return linkMatrices[1];if(i<2.5)return linkMatrices[2];if(i<3.5)return linkMatrices[3];
 if(i<4.5)return linkMatrices[4];if(i<5.5)return linkMatrices[5];if(i<6.5)return linkMatrices[6];if(i<7.5)return linkMatrices[7];
 if(i<8.5)return linkMatrices[8];if(i<9.5)return linkMatrices[9];if(i<10.5)return linkMatrices[10];return linkMatrices[11];
}
vec3 actorYaw(vec3 v){float c=cos(linkRoot.w);float s=sin(linkRoot.w);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
""")
r('void main(){vec3 p=pos;\n if(mat>19.5','''void main(){vec3 p=pos,N=norm;
 if(linkSkin>.5){
   mat4 a=jointAt(jointIndex.x)*jointWeight.x+jointAt(jointIndex.y)*jointWeight.y+jointAt(jointIndex.z)*jointWeight.z+jointAt(jointIndex.w)*jointWeight.w;
   p=actorYaw((a*vec4(p,1.)).xyz)+linkRoot.xyz;
   N=actorYaw((a*vec4(N,0.)).xyz);
 }
 if(mat>19.5''')
r('world=p;normal=norm;','world=p;normal=N;')
r('const norm3=a=>',Path('runtime.js').read_text()+'\nconst norm3=a=>')
r("if((cameraMode==='third'||cameraMode==='map'&&walkMode)&&!interior){const verts=cameraMode==='third'?linkDraftVertices():markerVertices();",
"""if(cameraMode==='third'&&!interior&&linkGameState.asset)drawRiggedLink(clock);
else if((cameraMode==='third'||cameraMode==='map'&&walkMode)&&!interior){const verts=cameraMode==='third'?linkDraftVertices():markerVertices();""")
r("V32 door / shadow / bank polish · ","ROM Link rig · preserved V32 scene · ")
r("href=\"./Kakariko-reference.zip\"","href=\"../Kakariko-reference.zip\"")
Path('dist/index.html').write_text(s)
