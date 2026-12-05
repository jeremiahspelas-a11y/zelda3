"""Build a sibling of Kakariko V32. Does not edit the source V32 file."""
import base64,json,re,sys
from pathlib import Path
root=Path(__file__).resolve().parent
priv=root/'private'
html=(root/'v32.html').read_text()
meta=json.loads((priv/'reference.json').read_text())
enc=lambda p:'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
shelf={k:meta[k] for k in ['entrances','holes','actors','animation']}
shelf.update(maps=[enc(priv/f'village-{i}.png') for i in range(3)],sheet=enc(priv/'Link-body-frames.png'),timing=json.loads((priv/'link-timing.json').read_text()))
def replace(old,new):
    global html
    assert html.count(old)==1,(old,html.count(old))
    html=html.replace(old,new,1)
replace('<title>Kakariko V32 — doors, shadows and banks</title>','<title>Kakariko · Original map and animation comparison</title>')
replace('const data=', 'const data=')
pos=html.index('const data=')+len('const data=')
data,end=json.JSONDecoder().raw_decode(html[pos:])
parts=data['parts']; basecount=len(parts); sp=[p for p in parts if p[0].startswith('Interior Cucco ')][:3]
assert len(sp)==3 and sp[0][0].endswith('body')
center=lambda p:[sum(v[i] for v in p[1])/len(p[1]) for i in range(3)]
cx,cy,cz=center(sp[0])
chickens=[(x-31.5,z-31.5) for x,z,name in meta['actors']['FirstPart'] if name.startswith('0B-')]
assert len(chickens)==2
# Smooth 3D shapes placed using the original map's tile grid, not billboard sprites.
from math import sin,cos,pi
def oval(name,xyz,scale,color,angle=0):
    n,m=12,8
    verts=[]; faces=[]
    for j in range(m+1):
        v=pi*j/m
        for i in range(n):
            u=2*pi*i/n
            x=scale[0]*sin(v)*cos(u); y=scale[1]*cos(v); z=scale[2]*sin(v)*sin(u)
            verts.append([round(x*cos(angle)-z*sin(angle)+xyz[0],5),round(y+xyz[1],5),round(x*sin(angle)+z*cos(angle)+xyz[2],5)])
    for j in range(m):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;c=b+n;d=a+n
            if j: faces.append([a,b,d])
            if j<m-1: faces.append([b,c,d])
    parts.append([name,verts,faces,color])
for i,(x,z) in enumerate(chickens):
    side=1 if i==0 else -1
    def f(name,dx,y,dz,scale,color,angle=0):oval(f'Source Cucco {i} '+name,(x+dx*side,y,z+dz),scale,color,angle*side)
    f('body',0,.318,0,(.28,.215,.255),[244,235,210])
    for k in [-1,1]:
        f('wing',-.03,.335,k*.19,(.225,.145,.105),[222,210,188],k*.23)
        f('foot',.078,.038,k*.102,(.11,.033,.047),[196,123,32])
        f('leg',.048,.105,k*.102,(.029,.095,.026),[208,143,48])
        f('eye',.263,.525,k*.121,(.035,.028,.023),[32,28,25])
    f('head',.197,.486,0,(.153,.148,.133),[251,242,219])
    f('beak',.337,.465,0,(.112,.049,.056),[237,163,42])
    for j in range(3):
        f('comb',.144+j*.041,.617+(j%2)*.024,0,(.036,.052,.028),[205,56,49])
    for k in [-1,1]:
        f('tail',-.243,.424,k*.061,(.119,.112,.054),[236,227,204],k*.24)
html=html[:pos]+json.dumps(data,separators=(',',':'))+html[pos+end:]
dx=(chickens[0][0]+chickens[1][0])/2;dz=(chickens[0][1]+chickens[1][1])/2
replace('<button id=refEntry>', '<button id=refEntry>') if '<button id=refEntry>' in html else None
# Hook before renderer construction; use original camera, ground solver and model.
old='// Offline renderer: orthographic projection, GPU depth test, flat directional shading.'
replace(old,f'''const sourceMotionInfo={{chickens:{json.dumps(chickens)},baseParts:{basecount},waterPhaseMs:150}};
const cuccoCam=document.createElement('button'); cuccoCam.id='cuccoCam';cuccoCam.hidden=true;document.body.append(cuccoCam);
cuccoCam.onclick=()=>{{if(interior)$('inside').onclick(); if(walkMode)stopWalk(); if(cameraMode!=='map')setCamMapForCuccos(); az=.45;el=.53;tx={dx};tz={dz};zoom=9;show=false;dirty=true;$('status').textContent='Two Cuccos at original story-phase spawn points · idle and hop';}};
function setCamMapForCuccos(){{cameraMode='map'; $('cameraMode').textContent='Camera: Map';}}
{old}''')
replace('uniform vec2 lens;varying vec3 vcolor;void main(){vec3 d=pos-target;',
'''uniform vec2 lens;uniform float sourceTime;varying vec3 vcolor;
void main(){vec3 p=pos;
 if(mat>19.5&&mat<22.5){
  float j=step(20.5,mat);float ph=mod(sourceTime+j*0.53,2.3);
  float h=mod(max(0.,ph-0.9),0.185)/0.185;
  p.y+=step(0.9,ph)*step(ph,1.64)*(4.*h*(1.-h))*.135;
  p.z+=step(0.9,ph)*step(ph,1.64)*sin(ph*16.)*.036;
 }
 vec3 d=p-target;''')
replace('vcolor=color;world=pos;normal=norm;kind=mat;','vcolor=color;world=p;normal=norm;kind=(mat>19.5&&mat<22.5)?0.:mat;')
replace('cap?3.25:/ (?:arch frame|timber jamb)$/.test(name)?5:material(name,c)',"cap?3.25:/^Source Cucco /.test(name)?20+Number(name.split(' ')[2]):/ (?:arch frame|timber jamb)$/.test(name)?5:material(name,c)")
replace('lastW=0,lastH=0,lastCloudFrame=0;function draw()', 'lastW=0,lastH=0,lastCloudFrame=0,lastSourceFrame=0;function draw()')
replace('clock=now*.001;if(!interior&&weatherPreset>0', 'clock=now*.001;if(document.getElementById("srcShelf")&&!document.getElementById("srcShelf").hidden)return;if(!interior&&now-lastSourceFrame>(zoom>2?50:150)){lastSourceFrame=now;dirty=true;}if(!interior&&weatherPreset>0')
replace("uniform float shadowExtent,shadowTexel,shadowEnabled,sunWarm,materialDetail;", "uniform float shadowExtent,shadowTexel,shadowEnabled,sunWarm,materialDetail,sourceTime;")
replace("float a=world.x*5.4+world.z*2.7,b=world.x*-3.2+world.z*7.6;", "float phase=mod(floor(sourceTime/.15),3.);float delta=phase*2.0944;float a=world.x*5.4+world.z*2.7+delta,b=world.x*-3.2+world.z*7.6-delta;")
replace("gl.uniform1f(gl.getUniformLocation(p,'cloudTime'),clock);", "gl.uniform1f(gl.getUniformLocation(p,'cloudTime'),clock);gl.uniform1f(gl.getUniformLocation(p,'sourceTime'),clock);")
html=html.replace("window.previewReady=true;","window.previewReady=true;window.sourceMotionInfo=sourceMotionInfo;")
# Insert drawer before script: all nodes exist when renderer makes its first draw call.
i=html.index('<script>');html=html[:i]+(root/'drawer.html').read_text()+html[i:]
i=html.rindex('</script>');html=html[:i]+"\nconst KAK_SOURCE="+json.dumps(shelf,separators=(',',':'))+";\n"+(root/'drawer.js').read_text()+html[i:]
out=root/'Kakariko-Map-and-Animation.html'
out.write_text(html)
print(out.name,out.stat().st_size,'bytes; baseline plus',len(parts)-basecount,'Cucco mesh parts')
