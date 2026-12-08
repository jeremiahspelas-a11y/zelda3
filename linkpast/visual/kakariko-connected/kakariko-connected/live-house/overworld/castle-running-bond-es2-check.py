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
a=(I*13)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)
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
uniform('target',0,1.42,-3);uniform('halfSize',2.74,1.42);uniform('right',1,0,0);uniform('up',0,1,0);uniform('forward',0,0,1)
uniform('sunDir',.39,.54,.72);uniform('viewDir',0,0,1);uniform('sourceTime',1);uniform('materialDetail',1)
verts=[]
for l,r,col in [(-2.7,-.03,(.365,.331,.243)),(.03,2.7,(.322,.290,.482))]:
 for x,y in [(l,0),(r,0),(r,2.8),(l,0),(r,2.8),(l,2.8)]:verts.extend([x,y,0,*col,193,0,0,1])
v=(F*len(verts))(*verts)
bo=U();proc('glGenBuffers',None,I,P)(1,C.byref(bo));proc('glBindBuffer',None,U,U)(0x8892,bo.value)
proc('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,C.sizeof(v),v,0x88e4)
for name,size,offset in [('pos',3,0),('color',3,12),('mat',1,24),('norm',3,28)]:
 loc=proc('glGetAttribLocation',I,U,S)(p,name.encode());assert loc>=0
 proc('glEnableVertexAttribArray',None,U)(loc);proc('glVertexAttribPointer',None,U,I,U,B,I,P)(loc,size,0x1406,0,40,offset)
proc('glDrawArrays',None,U,I,I)(4,0,12)
buf=(B*(w*h*4))();proc('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,buf)
assert proc('glGetError',U)()==0
im=Image.frombytes('RGBA',(w,h),bytes(buf)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
assert im.getpixel((250,135))[0]>38 and im.getpixel((630,150))[2]>55
if len(sys.argv)>2: im.save(sys.argv[2])
