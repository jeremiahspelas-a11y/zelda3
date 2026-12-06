"""Register ROM room 264 to the playable cottage, not to the unused room quadrants."""
import bisect,json,math,re
from pathlib import Path
from PIL import Image
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent

def piece(v,p,q):
    k=max(0,min(len(p)-2,bisect.bisect_right(p,v)-1)); return q[k]+(q[k+1]-q[k])*(v-p[k])/(p[k+1]-p[k])

def apply(fit,output):
    a,b=fit['shells']; seam=a['x1']; join=fit['join']; door=fit['doors'][0]['at']
    # Coordinates measured from the original room mosaic, not the object YAML's storage tile order.
    def axis(source,world):return {'source':source,'world':world}
    specs=[
        {'name':'main','s':a,'x':axis([16,128,240],[a['x0'],door[0],seam]),'z':axis([288,392,492],[a['z0'],join,door[1]])},
        {'name':'annex','s':b,'x':axis([272,432],[seam,b['x1']]),'z':axis([320,392,464],[b['z0'],join,b['z1']])}
    ]
    source=Image.open(HERE.parent/'data/r264.png').convert('RGB')
    room=json.loads((HERE.parent/'data/world.json').read_text())['rooms']['264']
    rd=lambda n:round(n,5)
    for i,t in enumerate(specs):
        s=t['s']; tx,tz=t['x'],t['z']; lx,lz,ux,uz=[s[k] for k in ('x0','z0','x1','z1')]
        rawx=tx['source'];rawz=tz['source'];w=rawx[-1]-rawx[0];h=rawz[-1]-rawz[0]
        # Destination image contains no resizing across the unused gap between stored rooms.
        xs=[int(piece(lx+(ux-lx)*(x+.5)/w,tx['world'],rawx)) for x in range(w)]
        zs=[int(piece(lz+(uz-lz)*(z+.5)/h,tz['world'],rawz)) for z in range(h)]
        im=Image.new('RGB',(w,h));im.putdata([source.getpixel((x,z)) for z in zs for x in xs])
        name='room264-'+t['name']+'-guide.png';im.save(output/name,optimize=True)
        def pt(x,z):return rd(piece(x,rawx,tx['world'])),rd(piece(z,rawz,tz['world']))
        def bounds(l,t,u,v):return [*pt(l,t),*pt(u,v)]
        def prop(kind,contacts,label,silhouette):
            # contacts traced around the painted ground edge; silhouettes recorded separately.
            l,t,u,v=bounds(*contacts)
            if kind=='Bed':
                # The art's footboard anchors the far end. Extend the mattress back to
                # the north wall instead of treating its foreshortened sprite as a square.
                t=max(t-0.71,s['z0']+.12)
            x,z=rd((l+u)/2),rd((t+v)/2)
            roundkind=kind in ('Barrel','Pot','Stool')
            if roundkind:
                # Tilt compresses the painted bottom oval. Physical round objects use a rounder plan.
                r=(u-l)*.5;depth=r*(.88 if kind=='Barrel' else .94)
                t,v=rd(z-depth),rd(z+depth)
                foot={'Barrel':.79,'Pot':.54,'Stool':1}[kind]
                outline=[[rd(x+r*foot*math.cos(j*math.tau/16)),rd(z+depth*foot*math.sin(j*math.tau/16))] for j in range(16)]
            else:
                q=.025;outline=[[l+q,t],[u-q,t],[u,t+q],[u,v-q],[u-q,v],[l+q,v],[l,v-q],[l,t+q]]
            feet=[]
            if kind in ('Bed','Table / Rock','Stool'):
                edge=.055 if kind=='Bed' else .048
                feet=[[rd(X),rd(Z)] for X in (l+edge,u-edge) for Z in (t+edge,v-edge)]
            color={'Bed':'#a96b5c','Table / Rock':'#996133','Barrel':'#936741','Chest':'#b56a38','Pot':'#977367','Stool':'#995e32'}[kind]
            return dict(kind=kind,label=label,color=color,rect=[l,t,u,v],sourceRect=contacts,painted=silhouette,pivot=[x,.035,z],outline=outline,feet=feet,round=roundkind,
                        dims=[rd(u-l),rd(v-t),{'Bed':.64,'Table / Rock':.57,'Barrel':.365,'Chest':.37,'Pot':.265,'Stool':.28}[kind]])
        items=[]
        for o in room['objects']:
            x,z=o['x']*8,o['y']*8;n=o['n']
            if not (rawx[0]+12<x<rawx[-1]-12 and rawz[0]+12<z<rawz[-1]-12):continue
            k=next((k for k in ['Bed','Table / Rock','Barrel','Chest','Pot','Chair'] if k in n),None)
            if not k:continue
            if k=='Barrel':pp=[x+1,z+10,x+15,z+17];ob=[x,z,x+16,z+18];label='Bound wooden barrel'
            elif k=='Bed':pp=[x+1,z+6,x+33,z+39];ob=[x,z,x+34,z+40];label='Wooden bed and quilt'
            elif k=='Table / Rock':pp=[x+4,z+12,x+45,z+31];ob=[x,z,x+48,z+33];label='Carved wooden table'
            elif k=='Chest':pp=[x+1,z+8,x+15,z+16];ob=[x,z,x+16,z+16];label='Red-and-gold arrow chest'
            elif k=='Pot':pp=[x+2,z+8,x+14,z+14];ob=[x,z,x+16,z+16];label='Round ceramic pot'
            else:k='Stool';pp=[x+1,z+7,x+15,z+15];ob=[x,z,x+16,z+16];label='Round wooden stool'
            items.append(prop(k,pp,label,ob))
        if i==0:
            items.append(prop('Stool',[121,409,135,417],'Round wooden stool',[120,401,136,419]))
            assert pt(128,492)==tuple(map(rd,door));assert pt(240,392)==(rd(seam),rd(join))
            fit['rugs']=[[*bounds(104,425,152,472),'#667044'],[*bounds(168,369,216,415),'#6e724b']]
            fit['northDecor']=pt(128,309)
            # Four loose Cucco placements are stored as sprites, not painted into the room mosaic.
            dungeon=(ROOT/'kak-source/assets/dungeon/dungeon-264.yaml').read_text()
            birds=[(int(x),int(z)) for x,z in re.findall(r'\[([0-9]+), ([0-9]+), upper, 0B-Chicken\]',dungeon)]
            assert len(birds)==4
            fit['cuccos']=[[*pt(x*16+8,z*16+11),.035] for x,z in birds]
        else:assert pt(272,392)==(rd(seam),rd(join))
        fit['rooms'][i]['items']=items
        fit['rooms'][i]['guide']={'texture':name,'rect':[lx,lz,ux,uz],'axes':[tx,tz]}
    # Retuned proof path skirts the corrected barrel bank while using the unchanged wall opening.
    fit['tests'][1]['points']=[[door[0],9.12], [-5.7,9.12],[seam,join], [seam+.25,join], [seam+.25,8.85],[-3.27,8.85]]
    fit['pixelRegistration']={'roomId':264,'threshold':[128,492],'seam':[240,392,272,392]}
    return fit
