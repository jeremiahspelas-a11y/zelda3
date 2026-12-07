"""Build closed 3D models and placement records from verified private ROM stamps."""
from pathlib import Path
import json
import subprocess
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, binary_fill_holes
from overworld.rom_objects import SMALL,LARGE

KINDS={0x50:'bush',0x51:'dryBush',0x52:'small',0x53:'darkSmall',0x55:'large',0x56:'darkLarge',0x57:'pile'}

def compile_props(root,world):
    from collision.compile import compiler
    art=np.asarray(Image.open(world/'overworld-light.png').convert('RGB'))
    rom,=root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    read=compiler(root/'kak-source',rom)
    blocks=np.block([[np.array(read(z*8+x,blocks=True)).reshape(32,32) for x in range(8)] for z in range(8)])
    grid=np.frombuffer((world/'light-field.bin').read_bytes()[:512**2],np.uint8).reshape(512,512)
    catalog={};screens={};used=np.zeros_like(grid,bool);counts={}
    for key,(_,code) in [*(( (v,),spec) for v,spec in SMALL.items()),*LARGE.items()]:
        if code not in KINDS:continue
        w=1 if len(key)==1 else 2
        name=KINDS[code];counts[name]=0
        for z,x in np.argwhere(blocks==key[0]):
            z,x=int(z),int(x)
            if tuple(blocks[z:z+w,x:x+w].flat)!=key:continue
            sl=np.s_[z*2:(z+w)*2,x*2:(x+w)*2]
            assert (grid[sl]==code).all() and not used[sl].any()
            used[sl]=True;counts[name]+=1
            s=z//32*8+x//32
            screens.setdefault(str(s),[]).append([name,x*16,z*16,w*16,code])
            if name not in catalog:
                catalog[name]=(x*16,z*16,art[z*16:(z+w)*16,x*16:(x+w)*16,:].copy())
    assert np.array_equal(used,np.isin(grid,list(KINDS)))
    assert counts==dict(bush=794,dryBush=22,small=87,darkSmall=25,large=13,darkLarge=2,pile=8)
    models={}
    sources={}
    for name,(px,pz,image) in catalog.items():
        kind='bush' if name in ('bush','dryBush') else 'small' if name in ('small','darkSmall') else 'large' if name in ('large','darkLarge') else 'pile'
        exemplar=catalog[kind][2]
        red,green,blue=np.moveaxis(exemplar.astype(np.int16),-1,0)
        if kind=='bush':
            # Dark gaps between leaf clusters stay a material cue, not holes through the plant.
            mask=green>red+35
        else:
            # Only the mint/blue-gray body; don't extrude painted drop shadows and ground.
            mask=(blue>red+10)&(green>blue+5)
        models[name]=mesh(name,kind,image,mask)
        sources[name]=[px,pz,len(image)]
    classic_bush=models['bush']
    stamp=catalog['bush'][2].reshape(-1,3).tolist()
    greens=sorted({tuple(rgb) for rgb in stamp if rgb[1]>rgb[0]+35 and rgb[1]>rgb[2]+35}, key=lambda rgb:rgb[1])
    assert len(greens)==2
    module=(Path(__file__).resolve().parent/'approved-bush.mjs').as_uri()
    node=f'import fs from "node:fs";import {{approvedBushMesh}} from "{module}"; const [stamp,greens]=JSON.parse(fs.readFileSync(0,"utf8")); console.log(JSON.stringify(approvedBushMesh(stamp,greens,8,"game")));'
    models['bush']=json.loads(subprocess.check_output(['node','--input-type=module','-e',node],
                             input=json.dumps([stamp,greens]),text=True))
    return dict(models=models,classicBush=classic_bush,sources=sources,screens=screens,counts=counts)

def mesh(name,kind,image,mask):
    size=len(image)
    P=[];F=[];C=[]
    def rock(cx,cz,r,scale,angle,top,center_height=0):
        # Recover each lobe perimeter in source space by tracing the final
        # foreground pixel along each radial slice; smooth only subpixel steps.
        n=len(r);angles=angle+np.arange(n)*2*np.pi/n
        ix=np.cos(angles);iz=np.sin(angles)
        def vert(x,y,z,band):
            P.append([round((x-size/2)/16,5),round(y,5),round((z-size/2)/16,5)])
            i,j=np.clip([int(x),int(z)],0,size-1)
            rgb=image[j,i].astype(float)
            if kind=='bush':
                a,b=(np.array((41,123,57)),np.array((74,156,74))) if name=='bush' else (np.array((107,99,41)),np.array((140,132,66)))
                if rgb[1]<85:rgb=a*.66
                g=np.clip(rgb*.75+(a*(1-band)+b*band)*.25,0,255)
            else:
                a,b=(np.array((49,57,41)),np.array((123,189,148))) if name.startswith('dark') else (np.array((82,132,115)),np.array((181,242,189)))
                if rgb[2]<rgb[0]+8 and not name.startswith('dark'):rgb=a
                if rgb[2]<rgb[0]+8 and name.startswith('dark'):rgb=a*.8+b*.2
                g=np.clip(rgb*.58+(a*(1-band)+b*band)*.42,0,255)
            C.append([int(round(c)) for c in g])
        start=len(P)
        if kind=='bush':
            rings=((.76,-.03,.08),(.97,.050,.26),(1,.125,.46),(.84,.202,.59),(.62,.247,.77),(.26,.279,.86))
        else:
            rings=((.77,-.032,.05),(.95,top*.22,.25),(1,top*.51,.48),(.88,top*.83,.65),(.63,top,.80),(.29,top*1.018,.92))
        for i,(rad,h,band) in enumerate(rings):
            for k,a in enumerate(angles):
                x=cx+r[k]*rad*ix[k];z=cz+r[k]*rad*iz[k]*scale
                if kind=='bush':
                    # The dark seams separate four rounded leaves and a fifth
                    # center. Translate the sprite pattern into crown volume,
                    # not sharp radial grooves between heavily pinched rings.
                    lobe=max(np.exp(-((x-u)**2+(z-v)**2)/5.5) for u,v in
                             ((4.7,4.3),(11.4,4.9),(4.2,11.4),(11.3,11.1),(8.2,8.2)))
                    dy=.092*lobe*[0,.12,.35,.87,1,.7][i]
                else:
                    waves=1+.036*np.cos(a*3+angle)+.043*np.sin(a*4+.32)
                    dy=0 if i==0 else (waves-1)*.14*min(1,rad*1.8)
                vert(x,h+dy+center_height,z,band)
        for j in range(len(rings)-1):
            for i in range(n):
                p=start+j*n+i;q=start+j*n+(i+1)%n
                F.extend([[p,p+n,q+n],[p,q+n,q]])
        # Welded pole vertices, no disconnected sheets inside the form.
        lo,hi=len(P),len(P)+1
        vert(cx,rings[0][1]+center_height,cz,0)
        vert(cx,rings[-1][1]+center_height+(.073 if kind=='bush' else 0),cz,1)
        end=start+(len(rings)-1)*n
        for i in range(n):
            j=(i+1)%n
            F.extend([[lo,start+i,start+j],[hi,end+j,end+i]])
    def radii(m,cx,cz,n,cap=100):
        dist=np.arange(.3,min(size*.85,cap),.25)
        angle=np.arange(n)*2*np.pi/n
        out=[]
        for a in angle:
            u=np.floor(cx+dist*np.cos(a)).astype(int);v=np.floor(cz+dist*np.sin(a)).astype(int)
            ok=(u>=0)&(v>=0)&(u<size)&(v<size)
            q=dist[ok][m[v[ok],u[ok]]]
            out.append(max(1.0,float(q[-1]) if len(q) else 1))
        return gaussian_filter1d(out,.72,mode='wrap')
    if kind=='pile':
        # Top-left, top-right, center, bottom-left, bottom-right: exact motif
        # layout. Make the center higher, while all five still meet the ground.
        yy,xx=np.mgrid[:size,:size]
        for x,z,h in [(8,8,.272),(24,8,.277),(8,24,.269),(24,24,.284),(16,16,.39)]:
            region=mask&(((xx+.5-x)**2+(yy+.5-z)**2)<8.7**2)
            rock(x,z,radii(region,x,z,12,8.6),.99,0,h)
    else:
        mid=size/2
        m=binary_fill_holes(mask)
        rock(mid,mid,radii(m,mid,mid,24 if kind=='bush' else 20),
             1,0,.48 if kind=='large' else .235)
    return dict(p=P,f=F,c=C,mat=8 if kind=='bush' else 11)
