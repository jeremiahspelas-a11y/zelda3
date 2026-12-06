from pathlib import Path
import shutil
here=Path(__file__).resolve().parent
src=here/'../kakariko-reference/private-site/dist/play-link'
dest=here/'../kakariko-reference/private-site/dist/connected-village'
dest.mkdir(exist_ok=True)
def swap(a,b):
 global page
 assert page.count(a)==1,(a[:120],page.count(a))
 page=page.replace(a,b,1)
page=(src/'index.html').read_text()
swap('</title>','</title><style>'+ (here/'style.css').read_text()+'</style>')
swap('function markerVertices(){','const CONNECTED_WORLD='+ (here/'data/world.json').read_text()+';\n'+(here/'runtime.js').read_text()+'\nfunction markerVertices(){')
swap('const h=walkWorld.height(x,z);\n     if((h!==null&&cy<h+.18)||walkWorld.hit(x,z,cy-.50))','const h=conn.active()?null:walkWorld.height(x,z);\n     if(conn.active()?conn.cam(x,z,cy-.50):(h!==null&&cy<h+.18)||walkWorld.hit(x,z,cy-.50))')
swap("if(mode==='map'){cameraMode='map';","if(mode==='map'){conn.reset();cameraMode='map';")
swap('let next=walkWorld.step(walker,m.dx,m.dz);','if(conn.auto(m))return;let next=conn.walk(walker,m.dx,m.dz);')
swap('const a=walkWorld.step(next,m.dx*.45,0),b=walkWorld.step(next,0,m.dz*.45);','const a=conn.walk(next,m.dx*.45,0),b=conn.walk(next,0,m.dz*.45);')
swap('walker=next;updateGroundCamera();if(next.reason)','walker=next;updateGroundCamera();conn.refresh();if(next.reason)')
swap("setCameraMode('third');$('cameraHint').textContent='Link · left stick moves · drag to orbit';","setCameraMode('third');conn.refresh();$('cameraHint').textContent='Link · left stick moves · drag to orbit';")
swap('uniform sampler2D terrainMask;uniform float weather','uniform sampler2D terrainMask;uniform sampler2D connSampler;uniform vec4 connRect;uniform float weather')
swap('else if(kind>13.5){','else if(kind>28.5){gl_FragColor=vec4(texture2D(connSampler,(world.xz-connRect.xy)/connRect.zw).rgb,1.);return;}\nelse if(kind>13.5){')
swap("gl.uniform2f(gl.getUniformLocation(p,'halfSize'),hx,hy);drawVisible();","gl.uniform2f(gl.getUniformLocation(p,'halfSize'),hx,hy);if(!conn.render(gl,p,attr,bindMain))drawVisible();")
swap("gl.uniform1f(gl.getUniformLocation(p,'weather'),interior?0:weatherPreset)","gl.uniform1f(gl.getUniformLocation(p,'weather'),interior||conn.indoors()?0:weatherPreset)")
swap("drawSky(sun,skyTop,fog,w,h,clock);","if(!conn.indoors())drawSky(sun,skyTop,fog,w,h,clock);else{gl.clearColor(.105,.070,.049,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}")
swap('<title>','<title>Connected village · ')
(base:=dest/'index.html').write_text(page)
shutil.copytree(here/'data',dest/'world',dirs_exist_ok=True,ignore=shutil.ignore_patterns('world.json','a26.png'))
for file in ['link-poses.json','Link-Kakariko-Preview.glb','Link-Kakariko-Preview.blend']:
 shutil.copy2(src/file,dest/file)
print(dest)
