import ctypes as C, os, re, sys
from pathlib import Path
from PIL import Image
os.environ['EGL_PLATFORM']='surfaceless'
os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
I=C.c_int;U=C.c_uint;P=C.c_void_p;F=C.c_float;B=C.c_ubyte;S=C.c_char_p
def bind(lib,n,ret,*args):
 f=getattr(lib,n);f.restype=ret;f.argtypes=args;return f
d=bind(E,'eglGetDisplay',P,P)(None);v0,v1=I(),I()
assert bind(E,'eglInitialize',U,P,P,P)(d,C.byref(v0),C.byref(v1))
assert bind(E,'eglBindAPI',U,U)(0x30a0)
a=(I*17)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3026,8,0x3038)
cfg=P();n=I();assert bind(E,'eglChooseConfig',U,P,P,P,I,P)(d,a,C.byref(cfg),1,C.byref(n)) and n.value
w,h=800,422
sf=bind(E,'eglCreatePbufferSurface',P,P,P,P)(d,cfg,(I*5)(0x3057,w,0x3056,h,0x3038))
ct=bind(E,'eglCreateContext',P,P,P,P,P)(d,cfg,None,(I*3)(0x3098,2,0x3038))
assert bind(E,'eglMakeCurrent',U,P,P,P,P)(d,sf,sf,ct)
proc=lambda n,r,*a:bind(G,n,r,*a)
text=Path(sys.argv[1]).read_text()
vs=text.split('compile(gl.VERTEX_SHADER,`',1)[1].split('`',1)[0]
fs=text.split("compile(gl.FRAGMENT_SHADER,(derivatives?",1)[1].split('`',1)[1].split('`',1)[0]
def shader(kind,text):
 sh=proc('glCreateShader',U,U)(kind)
 src=S(text.encode());proc('glShaderSource',None,U,I,P,P)(sh,1,C.byref(src),None)
 proc('glCompileShader',None,U)(sh);status=I();proc('glGetShaderiv',None,U,U,P)(sh,0x8b81,C.byref(status))
 if not status.value:
  err=C.create_string_buffer(16384);proc('glGetShaderInfoLog',None,U,I,P,P)(sh,len(err),None,err);raise AssertionError(err.value)
 return sh
for deriv in [False,True]:
 p=proc('glCreateProgram',U)()
 a=shader(0x8b31,vs);b=shader(0x8b30,('#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIVATIVES\n' if deriv else '')+fs)
 for s in [a,b]:proc('glAttachShader',None,U,U)(p,s)
 proc('glLinkProgram',None,U)(p)
 status=I();proc('glGetProgramiv',None,U,U,P)(p,0x8b82,C.byref(status));assert status.value
print('Actual GLES2 vertex and fragment programs compiled and linked with and without derivatives.')
proc('glUseProgram',None,U)(p);proc('glViewport',None,I,I,I,I)(0,0,w,h)
proc('glClearColor',None,F,F,F,F)(.06,.06,.06,1);proc('glClear',None,U)(0x4000)
def uniform(k,*val):
 loc=proc('glGetUniformLocation',I,U,S)(p,k.encode());proc(f'glUniform{len(val)}f',None,I,*([F]*len(val)))(loc,*val)

uniform('target',0,1.1,2);uniform('lens',1,1);uniform('perspective',1);uniform('worldFar',75)
uniform('right',1,0,0);uniform('up',0,1,0);uniform('forward',0,0,1)
uniform('sunDir',0,0,1);uniform('viewDir',0,0,1);uniform('sourceTime',1)
Pfun=lambda n,*a:proc(n,None,*a)
en=Pfun('glEnable',U);dmask=Pfun('glDepthMask',B);depth=Pfun('glDepthFunc',U);cmask=Pfun('glColorMask',B,B,B,B)
st=Pfun('glStencilFunc',U,I,U);so=Pfun('glStencilOp',U,U,U);sm=Pfun('glStencilMask',U);clear=Pfun('glClear',U)
en(0x0b71); en(0x0b90);sm(255);clear(0x4500)
bo=U();proc('glGenBuffers',None,I,P)(1,C.byref(bo));proc('glBindBuffer',None,U,U)(0x8892,bo.value)
for name,size,offset in [('pos',3,0),('color',3,12),('mat',1,24),('norm',3,28)]:
 loc=proc('glGetAttribLocation',I,U,S)(p,name.encode());assert loc>=0
 proc('glEnableVertexAttribArray',None,U)(loc);proc('glVertexAttribPointer',None,U,I,U,B,I,P)(loc,size,0x1406,0,40,offset)
def quad(l,r,low,hi,z,col):
 verts=[]
 for x,y in [(l,low),(r,low),(r,hi),(l,low),(r,hi),(l,hi)]:verts.extend([x,y,z,*col,0,0,0,1])
 v=(F*len(verts))(*verts);proc('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(v),v,0x88e4)
 proc('glDrawArrays',None,U,I,I)(4,0,6)
def pixel(x,y):
 b=(B*4)();proc('glReadPixels',None,I,I,I,I,U,U,P)(x,y,1,1,0x1908,0x1401,b);return tuple(b)
st(0x0207,0,255);so(0x1e00,0x1e00,0x1e00)
quad(-.22,-.03,.64,1.58,.37,(.8,.13,.08)) # foreground occluder
quad(-5,5,-4,5,-.44,(.13,.18,.27))     # main exterior backdrop
left,mid,right=pixel(370,211),pixel(425,211),pixel(615,211)
st(0x0207,1,255);so(0x1e00,0x1e00,0x1e01)
dmask(0);cmask(0,0,0,0);depth(0x0203);uniform('portalDrawMode',1)
quad(-.50,.50,0,2,0,(1,1,1))
sm(0);st(0x0202,1,255);so(0x1e00,0x1e00,0x1e00)
cmask(1,1,1,1);dmask(1);depth(0x0207);uniform('portalDrawMode',2)
quad(-.50,.50,0,2,0,(1,1,1))
depth(0x0201);uniform('portalDrawMode',0);uniform('portalClip',-1,0)
quad(-4,4,-3,5,-1,(.11,.68,.20))      # destination room
before=pixel(425,211)
quad(-4,4,-3,5,.5,(.86,.08,.09))       # clipped near-side destination geometry
assert pixel(425,211)==before and before!=mid and before[1]>before[0]*2
assert pixel(370,211)==left,'Exterior foreground must occlude the aperture'
assert pixel(615,211)==right,'Destination must not leak beyond the doorway'
assert proc('glGetError',U)()==0
print('GLES depth/stencil readback: actual portal visible, foreground occludes it, near-plane geometry clipped, no bleed around the opening.')
