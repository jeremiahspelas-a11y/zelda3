import ctypes as c, math, re, sys
from pathlib import Path
E=c.CDLL('libEGL.so.1'); G=c.CDLL('libGLESv2.so.2'); I=c.c_int; F=c.c_float; V=c.c_void_p; S=c.c_char_p
def proc(lib,name,args,res=None):
  f=getattr(lib,name);f.argtypes=args;f.restype=res;return f
display=proc(E,'eglGetPlatformDisplay',[c.c_uint,V,V],V)(0x31dd,None,None)
assert proc(E,'eglInitialize',[V,V,V],I)(display,None,None)
assert proc(E,'eglBindAPI',[I],I)(0x30a0)
def ints(*a):return (I*len(a))(*a)
conf=V(); n=I()
assert proc(E,'eglChooseConfig',[V,V,V,I,V],I)(display,ints(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3038),c.byref(conf),1,c.byref(n)) and n.value
w,h=393,590
surf=proc(E,'eglCreatePbufferSurface',[V,V,V],V)(display,conf,ints(0x3057,w,0x3056,h,0x3038))
context=proc(E,'eglCreateContext',[V,V,V,V],V)(display,conf,None,ints(0x3098,2,0x3038))
assert proc(E,'eglMakeCurrent',[V,V,V,V],I)(display,surf,surf,context)
def gl(name,args,res=None):return proc(G,'gl'+name,args,res)
def shader(ty,src):
  id=gl('CreateShader',[I],I)(ty)
  st=S(src.encode());gl('ShaderSource',[I,I,V,V])(id,1,c.byref(st),None)
  gl('CompileShader',[I])(id);st=I()
  gl('GetShaderiv',[I,I,V])(id,0x8b81,c.byref(st))
  if not st.value:
    log=c.create_string_buffer(4096);gl('GetShaderInfoLog',[I,I,V,V])(id,4096,None,log)
    raise RuntimeError(log.value.decode())
  return id
def program(v,f):
  id=gl('CreateProgram',[],I)()
  for ty,src in [(0x8b31,v),(0x8b30,f)]:gl('AttachShader',[I,I])(id,shader(ty,src))
  gl('LinkProgram',[I])(id);st=I();gl('GetProgramiv',[I,I,V])(id,0x8b82,c.byref(st))
  if not st.value:
   log=c.create_string_buffer(4096);gl('GetProgramInfoLog',[I,I,V,V])(id,4096,None,log)
   raise RuntimeError(log.value.decode())
  return id
site=Path(sys.argv[1])
s=(site/'index.html').read_text()
js=(site/'opening-storm.js').read_text()
sky=s[s.index(' let skyPass=null;'):]
v=re.search(r"compile\(gl\.VERTEX_SHADER,'(.*?)'\)",sky,re.S)[1]
f=re.search(r"compile\(gl\.FRAGMENT_SHADER,`(.*?)`\)",sky,re.S)[1]
# Same WebGL source used by the main renderer, including the isolated
# exterior-only grading, on both optional derivative paths.
main=s[s.rfind("gl.attachShader(p,compile(gl.VERTEX_SHADER",0,s.index("uniform vec4 openingLampPoint")):s.index("let skyPass=null;")]
mainvs=re.search(r"compile\(gl\.VERTEX_SHADER,`(.*?)`\)",main,re.S)[1]
mainfs=re.search(r"compile\(gl\.FRAGMENT_SHADER,\(derivatives.*?\)\+`(.*?)`\)",main,re.S)[1]
program(mainvs,mainfs)
program(mainvs,"#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIVATIVES 1\n"+mainfs)
sky=program(v,f); rain=program(*(re.search(r'const '+k+r'=`(.*?)`',js,re.S)[1] for k in ['vertex','fragment']))
def draw(pr,attr,size,values,uniforms,mode):
 gl('UseProgram',[I])(pr)
 buf=I();gl('GenBuffers',[I,V])(1,c.byref(buf))
 gl('BindBuffer',[I,I])(0x8892,buf)
 data=(F*len(values))(*values);gl('BufferData',[I,c.c_long,V,I])(0x8892,c.sizeof(data),data,0x88e4)
 loc=gl('GetAttribLocation',[I,S],I)(pr,attr.encode());assert loc>=0
 gl('EnableVertexAttribArray',[I])(loc);gl('VertexAttribPointer',[I,I,I,c.c_ubyte,I,V])(loc,size,0x1406,0,0,None)
 for k,v in uniforms.items():
  locu=gl('GetUniformLocation',[I,S],I)(pr,k.encode());assert locu>=0,k
  if not isinstance(v,tuple):v=(v,)
  gl('Uniform'+str(len(v))+'f',[I]+[F]*len(v))(locu,*v)
 gl('DrawArrays',[I,I,I])(mode,0,len(values)//size)
 gl('DisableVertexAttribArray',[I])(loc);gl('DeleteBuffers',[I,V])(1,c.byref(buf))
gl('Viewport',[I,I,I,I])(0,0,w,h)
eye=(120.5,1.1,-20.3);right=(1,0,0);up=(0,1,0);back=(0,-.14,math.sqrt(1-.14**2));lens=(1.73,1.155)
n=0x8373acd2
def rnd():
 global n;n=(n*1664525+1013904223)&0xffffffff;return n/4294967296
seeds=[]
for i in range(1050):
 seed=[rnd(),rnd(),rnd()]
 seeds.extend(seed+[0]+seed+[1])
def render(flash,t,includeRain,porch=(0,0)):
 gl('Clear',[I])(0x4100)
 gl('Disable',[I])(0x0b71);gl('Disable',[I])(0x0be2)
 draw(sky,'xy',2,[-1,-1,3,-1,-1,3],dict(right=right,up=up,back=back,eye=eye,sun=(.3,.7,.5),top=(.4,.5,.7),fog=(.3,.4,.5),lens=lens,weather=0,clock=t,stormSky=1,stormLight=flash,stormBolt=flash,stormCycle=0),4)
 if includeRain:
  gl('Enable',[I])(0x0b71);gl('Enable',[I])(0x0be2)
  gl('BlendFuncSeparate',[I,I,I,I])(0x0302,0x0303,1,0x0303)
  draw(rain,'seedEnd',4,seeds,dict(viewR=right,viewU=up,viewB=back,eye=eye,lens=lens,time=t,farPlane=180,flash=flash,amount=1,porchClip=porch),1)
 rgba=(c.c_ubyte*(w*h*4))();gl('ReadPixels',[I,I,I,I,I,I,V])(0,0,w,h,0x1908,0x1401,rgba)
 err=gl('GetError',[],I)();assert not err,hex(err)
 return bytes(rgba)
with_rain=render(1,4.412,True);clouds=render(1,4.412,False);dim=render(0,4.412,False)
rain_delta=sum(a!=b for a,b in zip(with_rain[::4],clouds[::4]))
flash_delta=sum(abs(a-b)>7 for a,b in zip(dim[::4],clouds[::4]))
assert rain_delta>100 and flash_delta>5000,(rain_delta,flash_delta)
wind_delta=sum(a!=b for a,b in zip(clouds[::4],render(1,8.412,False)[::4]))
assert wind_delta>5000,wind_delta

clear=render(.2,4.412,False)
all_outside=render(.2,4.412,True,(1,50))
all_under_cover=render(.2,4.412,True,(1,-88))
part=render(.2,4.412,True,(1,-23))
assert all_outside==clear,'No rain overlay anywhere on the sheltered side when sill lies beyond the view'
dose=lambda img:sum(a!=b for a,b in zip(img[::4],clear[::4]))
assert dose(all_under_cover)>100 and 0<dose(part)<dose(all_under_cover),(dose(part),dose(all_under_cover))
print(f'GLES 2 fixed-camera porch proof: {dose(part)} visible exterior pixels vs {dose(all_under_cover)} unmasked on the same compact rain draw, zero behind the sill.')
