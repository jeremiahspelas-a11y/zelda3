"""Run the actual main WebGL shader in native GLES and inspect output pixels."""
import ctypes as c, re, sys
from pathlib import Path
import numpy as np
base=Path(__file__).resolve().parents[1]/'continuous-opening-shot/porch-gpu.py'
exec(compile(base.read_text().split('site=Path(sys.argv[1])')[0],str(base),'exec'))
s=(Path(sys.argv[1])/'index.html').read_text()
left=s.index('if(!gl){$(\'error\').style.display=')
right=s.index('const cullCoarseOnly=',left)
body=s[left:right]
f=re.search(r"compile\(gl\.FRAGMENT_SHADER,\(derivatives.*?\)\+`(.*?)`\)",body,re.S)[1]
# The shipping fragment shader and grade wrapper; pass unlit swatches to
# isolate exact display-colour behavior without fixture texture variability.
v='''attribute vec2 xy; varying vec2 vOotUv;
varying vec3 world,normal,vcolor; varying float kind;
void main(){
 gl_Position=vec4(xy,0.,1.);world=vec3(xy.x,0.,0.);normal=vec3(0.,1.,0.);
 vcolor=xy.y<0.?vec3(.54,.40,.26):vec3(.71,.66,.86);
 kind=63.5;vOotUv=vec2(0.);
}'''
pr=program(v,f)
gl('Viewport',[I,I,I,I])(0,0,w,h)
def u(key,*vals):
 loc=gl('GetUniformLocation',[I,S],I)(pr,key.encode());assert loc>=0,key
 gl('Uniform'+str(len(vals))+'f',[I]+[F]*len(vals))(loc,*vals)
gl('UseProgram',[I])(pr)
buf=I();gl('GenBuffers',[I,V])(1,c.byref(buf))
gl('BindBuffer',[I,I])(0x8892,buf)
verts=(F*6)(-1.,-1.,3.,-1.,-1.,3.)
gl('BufferData',[I,c.c_long,V,I])(0x8892,c.sizeof(verts),verts,0x88e4)
loc=gl('GetAttribLocation',[I,S],I)(pr,b'xy')
gl('EnableVertexAttribArray',[I])(loc)
gl('VertexAttribPointer',[I,I,I,c.c_ubyte,I,V])(loc,2,0x1406,False,0,None)
u('bedroomRoom',0,1.1,-1,1)
for key,row in [('bedroomRed',(.137,.029,.019,.003)),('bedroomGreen',(.036,.085,.020,0)),('bedroomBlue',(.092,.172,.438,.048))]:u(key,*row)
def draw(active):
 u('bedroomLight',active);gl('DrawArrays',[I,I,I])(4,0,3)
 rgba=(c.c_ubyte*(w*h*4))();gl('ReadPixels',[I,I,I,I,I,V])(0,0,w,h,0x1908,0x1401,rgba)
 assert gl('GetError',[],I)()==0
 return np.frombuffer(rgba,dtype='u1').reshape(h,w,4).copy()
reference=draw(0);cool=draw(1)
assert np.all(cool[:,:w//3]==reference[:,:w//3]),'Room grade leaked outside'
i=tuple(cool[h//4,3*w//4,:3]);k=tuple(cool[3*h//4,3*w//4,:3])
assert i[2]>i[0]*2 and int(k[2])>int(i[2])+15, (i,k)
assert np.mean(cool[:,:,0:3])<np.mean(reference[:,:,0:3]), (i,k)
print('GLES2:',i,'floor,',k,'quilt; exterior pixels unchanged.')
