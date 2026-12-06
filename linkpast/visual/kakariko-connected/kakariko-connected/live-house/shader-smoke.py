"""Compile and link the actual emitted surface shaders on headless GLES2."""
import ctypes as c
import os
from pathlib import Path
import re

os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
os.environ.setdefault('MESA_SHADER_CACHE_DISABLE','true')
egl=c.CDLL('libEGL.so.1')
gl=c.CDLL('libGLESv2.so.2')
I,P,U,S=c.c_int,c.c_void_p,c.c_uint,c.c_char_p

def bind(lib,name,rt,*args):
    f=getattr(lib,name);f.restype=rt;f.argtypes=args
    return f

def values(*x):
    return (I*len(x))(*x)

display=bind(egl,'eglGetDisplay',P,P)(None)
assert display and bind(egl,'eglInitialize',U,P,c.POINTER(I),c.POINTER(I))(display,None,None), 'EGL unavailable'
assert bind(egl,'eglBindAPI',U,U)(0x30A0)
conf=P();count=I()
assert bind(egl,'eglChooseConfig',U,P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I))(display,values(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3038),c.byref(conf),1,c.byref(count)) and count.value
surface=bind(egl,'eglCreatePbufferSurface',P,P,P,c.POINTER(I))(display,conf,values(0x3057,16,0x3056,16,0x3038))
ctx=bind(egl,'eglCreateContext',P,P,P,P,c.POINTER(I))(display,conf,None,values(0x3098,2,0x3038))
assert surface and ctx and bind(egl,'eglMakeCurrent',U,P,P,P,P)(display,surface,surface,ctx)
make=bind(gl,'glCreateShader',U,U)
put=bind(gl,'glShaderSource',None,U,I,c.POINTER(S),c.POINTER(I))
compile_shader=bind(gl,'glCompileShader',None,U)
get_param=bind(gl,'glGetShaderiv',None,U,U,c.POINTER(I))
get_log=bind(gl,'glGetShaderInfoLog',None,U,I,c.POINTER(I),P)
def shader(stage,source):
    obj=make(stage);b=source.encode()
    put(obj,1,(S*1)(b),values(len(b)))
    compile_shader(obj)
    ok=I();get_param(obj,0x8b81,c.byref(ok))
    if not ok.value:
        log=c.create_string_buffer(8192);get_log(obj,len(log),None,log)
        raise RuntimeError(log.value.decode())
    return obj
html=Path('kakariko-reference/private-site/dist/connected-village/index.html').read_text()
start=html.index('const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,')
code=html[start:html.index('gl.linkProgram(p)',start)]
v,f=re.findall(r'`([\s\S]+?)`',code)
assert '${' not in v and '${' not in f
vert=shader(0x8b31,v)
ext=bind(gl,'glGetString',S,U)(0x1f03)
checks=['']
if ext and b'GL_OES_standard_derivatives' in ext:
    checks.append('#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIVATIVES\n')
for prefix in checks:
    frag=shader(0x8b30,prefix+f)
    program=bind(gl,'glCreateProgram',U)()
    attach=bind(gl,'glAttachShader',None,U,U)
    attach(program,vert);attach(program,frag)
    bind(gl,'glLinkProgram',None,U)(program)
    ok=I();bind(gl,'glGetProgramiv',None,U,U,c.POINTER(I))(program,0x8b82,c.byref(ok))
    if not ok.value:
        log=c.create_string_buffer(8192)
        bind(gl,'glGetProgramInfoLog',None,U,I,c.POINTER(I),P)(program,len(log),None,log)
        raise RuntimeError(log.value.decode())
print('Main terrain and actor shaders compile and link in',len(checks),'GLES2 configurations')
