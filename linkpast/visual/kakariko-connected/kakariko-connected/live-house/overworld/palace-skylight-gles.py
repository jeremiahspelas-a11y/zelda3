"""Use the production GLES2 shader, actual shaft mesh and framebuffer stencil."""
import json
from pathlib import Path
# Reuse the same native software-GLES context, production shader extraction,
# and derivative/no-derivative compilation setup as the front-door regression.
setup=(Path(__file__).parent/'castle-front-stencil-test.py').read_text().split("print('Actual GLES2",1)[0]
exec(compile(setup,'front-connector-shader-fixture','exec'))
mesh=json.loads(Path(sys.argv[2]).read_text())
f=lambda n,r,*args:proc(n,r,*args)
do=lambda n,*args:f(n,None,*args)
def use(program):
    do('glUseProgram',U)(program)
    do('glViewport',I,I,I,I)(0,0,w,h)
def uniform(k,*val):
    loc=f('glGetUniformLocation',I,U,S)(p,k.encode())
    do(f'glUniform{len(val)}f',I,*([F]*len(val)))(loc,*val)
bo=U();do('glGenBuffers',I,P)(1,C.byref(bo))
buf=do('glBindBuffer',U,U)
def draw(rows):
    buf(0x8892,bo.value)
    a=(F*len(rows))(*rows);do('glBufferData',U,C.c_ssize_t,P,U)(0x8892,C.sizeof(a),a,0x88e4)
    for name,size,offset in [('pos',3,0),('color',3,12),('mat',1,24),('norm',3,28)]:
        loc=f('glGetAttribLocation',I,U,S)(p,name.encode())
        do('glEnableVertexAttribArray',U)(loc);do('glVertexAttribPointer',U,I,U,B,I,P)(loc,size,0x1406,0,40,offset)
    do('glDrawArrays',U,I,I)(4,0,len(rows)//10)

sp=f('glCreateProgram',U)()
for kind,code in [(0x8b31,'attribute vec2 xy;void main(){gl_Position=vec4(xy,0.,1.);}'),
 (0x8b30,'precision mediump float;void main(){gl_FragColor=vec4(.17,.43,.86,1.);}')] :
    do('glAttachShader',U,U)(sp,shader(kind,code))
do('glLinkProgram',U)(sp)
loc=f('glGetAttribLocation',I,U,S)(sp,b'xy');assert loc>=0
def sky():
    use(sp);buf(0x8892,bo.value)
    a=(F*6)(-1,-1,3,-1,-1,3);do('glBufferData',U,C.c_ssize_t,P,U)(0x8892,C.sizeof(a),a,0x88e4)
    do('glDisable',U)(0x0b71);do('glEnableVertexAttribArray',U)(loc)
    do('glVertexAttribPointer',U,I,U,B,I,P)(loc,2,0x1406,0,0,None)
    do('glDrawArrays',U,I,I)(4,0,3);do('glDisableVertexAttribArray',U)(loc);do('glEnable',U)(0x0b71);use(p)

def pixel(x,y):
    a=(B*4)();do('glReadPixels',I,I,I,I,U,U,P)(x,y,1,1,0x1908,0x1401,a);return tuple(a)
sm=do('glStencilMask',U);st=do('glStencilFunc',U,I,U);so=do('glStencilOp',U,U,U)
en=do('glEnable',U);disable=do('glDisable',U);cm=do('glColorMask',B,B,B,B);dm=do('glDepthMask',B);depth=do('glDepthFunc',U)
def render(opened):
    use(p);sm(255);disable(0x0b90);dm(1);depth(0x0201)
    do('glClearColor',F,F,F,F)(.05,.058,.07,1);do('glClear',U)(0x4500)
    en(0x0b71)
    for k,v in {'perspective':(1,), 'target':(mesh['center']['x'],.966,mesh['center']['z']),
       'right':(1,0,0),'up':(0,0,1),'forward':(0,-1,0),'viewDir':(0,-1,0),
       'worldFar':(180,), 'lens':(4,5),'weather':(0,),'sunDir':(0,1,0),'sourceTime':(1,),
       'palaceCut':(0,),'portalDrawMode':(0,),'fogColor':(.13,.14,.16)}.items(): uniform(k,*v)
    draw(mesh['shell'])
    if not opened:draw(mesh['sealed']);return
    en(0x0b90);sm(255);do('glClearStencil',I)(0);do('glClear',U)(0x0400)
    st(0x0207,1,255);so(0x1e00,0x1e00,0x1e01);cm(0,0,0,0);dm(0);depth(0x0203)
    uniform('portalDrawMode',1);draw(mesh['aperture']);uniform('portalDrawMode',0)
    sm(0);st(0x0202,1,255);so(0x1e00,0x1e00,0x1e00);cm(1,1,1,1);sky()
    dm(1);depth(0x0201);sm(255);disable(0x0b90)
render(True)
checks=[pixel(w//2,h//2),pixel(w//2+180,h//2),pixel(w//2+181,h//2+99),pixel(w//2+240,h//2)]
is_sky=lambda tex:abs(tex[0]-43)<3 and abs(tex[1]-110)<3 and abs(tex[2]-219)<3
assert [is_sky(c) for c in checks]==[True,True,False,False],checks
render(False)
assert not is_sky(pixel(w//2,h//2)),pixel(w//2,h//2)
print('Actual GLES2 readback: sky in the rounded opening from the floor; no seep through the corner or unlifted cover.')
