"""One continuous vertical lake ring and water surface, guided by the joined ROM."""
from pathlib import Path
import hashlib, json, math
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter1d
from PIL import Image

here=Path(__file__).resolve().parent
def soften_render_rim(native):
    """Round only the render edge. The ROM/walking profile is never mutated."""
    z=np.asarray([r[0] for r in native])
    x=np.asarray([r[3] for r in native])
    lo,hi=z[0],z[-1]
    # Convolve in world units, not in row indices (the native rows are uneven).
    grid=np.linspace(lo,hi,math.ceil((hi-lo)/.1)+1)
    sample=np.interp(grid,z,x)
    blend=gaussian_filter1d(sample,.78/(grid[1]-grid[0]),mode='nearest')
    broad=CubicSpline(grid,blend,bc_type='natural')
    base=PchipInterpolator(z,x)
    def curb(t):
        feather=min(1,max(0,min(t-lo,hi-t)/1.75))
        feather=feather**2*(3-2*feather)
        ox=float(np.interp(t,z,x))
        y=.78*float(broad(t))+.22*float(base(t))
        return max(32,ox+feather*min(.18,max(-.18,y-ox)))
    # Add stations only where the smoothly fitted rim bends enough to show
    # a straight chord; this keeps the mobile terrain batch small.
    stations=list(z)
    for a,b in zip(z,z[1:]):
        m=(a+b)*.5
        if abs(curb(m)-(curb(a)+curb(b))*.5)>.012:
            stations.append(m)
    return [[round(float(t),7),round(float(np.interp(t,z,[r[1] for r in native])),7),
             round(float(np.interp(t,z,[r[2] for r in native])),7),round(curb(t),7),
             round(float(np.interp(t,z,[r[4] for r in native])),7)] for t in sorted(stations)]

def build_ring(data, hydro, dist):
    cid=next(i for i,p in enumerate(data['parts']) if p[0]=='east bank vertical cliff')
    wid=next(i for i,p in enumerate(data['parts']) if p[0]=='east lake')
    old=data['parts'][cid]
    west=np.asarray(old[1][::2])
    first,last=west[0,2],west[-1,2]
    assert np.all(np.diff(west[:,2])>0) and west[0,0]==west[-1,0]==32
    # Sample the same connected lake from both sides of the world join. The
    # opposite edge follows the actual shore's broad curves, not tile steps.
    meta=json.loads((dist/'overworld-light.json').read_text())
    atlas=np.asarray(Image.open(dist/meta['full']).convert('RGB'),dtype=np.int16)
    registered=json.loads((dist/'kakariko-combined.json').read_text())
    for k in [25,26,33,34]:
        X,Z=k%8*512,k//8*512
        assert hashlib.sha256(atlas[Z:Z+512,X:X+512].astype(np.uint8).tobytes()).hexdigest()==registered['checks'][str(k)]
    body=hydro['bodies']
    samples=[]
    for k0,k1,z0 in [(25,26,-32),(33,34,0)]:
        for j in range(64):
            z=z0+(j+.5)*.5
            wet=[i*.5+offset for k,offset in [(k0,0),(k1,32)] for i in range(64) if body[str(k)][j*64+i]=='3']
            if not wet or z<=first or z>=last:continue
            p=(max(wet)+.5)
            # Fit to the first actual dark/gold embankment on the outside of
            # the blue channel. Reject brown far from this connected body.
            apx=round((p+32)*16);apz=round((z+128)*16)
            r,g,b=atlas[apz,apx:apx+22].T
            rock=(r>72)&(r<174)&(r-g>14)&(g-b>12)
            score=(np.convolve(rock.astype(int),np.ones(6,int),'same')>=4)
            hit=np.flatnonzero(score)
            offset=.28 if not len(hit) else min(.95,(hit[-1]+1)/16)
            samples.append((z,max(32,p+offset)))
    a=np.asarray(samples)
    assert len(a)>50 and np.max(np.diff(a[:,0]))<=1.
    # Keep the two substantial native bulges, remove stair-step scallops.
    xs=gaussian_filter1d(a[:,1],2.6,mode='nearest')
    east=PchipInterpolator(np.r_[first,a[:,0],last],np.r_[32,xs,32])
    # Terrain-grade references only. The actual rock wall is always vertical.
    erim=PchipInterpolator([first,-21,-13,-2,1.5,6,12,last],[west[0,1],2.20513,2.20513,2.20513,1.28,.79,.45,west[-1,1]])
    z=sorted(set(west[:,2])|set(np.arange(math.ceil(first*2)*.5,last,.5)))
    rows=[[round(float(t),7),round(float(np.interp(t,west[:,2],west[:,0])),7),round(float(np.interp(t,west[:,2],west[:,1])),7),round(max(32.,float(east(t))),7),round(float(erim(t)),7)] for t in z]
    assert all(r[3]>=r[1] for r in rows)
    native_rows=rows
    rows=soften_render_rim(native_rows)
    floor=hydro['surfaces'][3]-.26;water=hydro['surfaces'][3]
    # Whole ring. At both tips, share the top and bottom indices, not just X/Z.
    ring=[(x,y,z) for z,x,y,_,_ in rows]+[(x,y,z) for z,_,_,x,y in rows[-2:0:-1]]
    v=[q for x,y,z in ring for q in [[x,y,z],[x,floor,z]]]
    f=[]
    for i in range(len(ring)):
        a=2*i;b=2*((i+1)%len(ring))
        f.extend([[a,b,a+1],[a+1,b,b+1]])
    data['parts'][cid]=[old[0],v,f,old[3]]
    # A single stitched water mesh, with no gap or texture shift at x=32.
    wv=[[p,water,z] for z,x,_,X,_ in rows for p in [x,X]]
    wf=[]
    for j in range(len(rows)-1):
        a=j*2;wf.extend([[a,a+2,a+1],[a+1,a+2,a+3]])
    data['parts'][wid]=[data['parts'][wid][0],wv,wf,data['parts'][wid][3]]
    return native_rows,rows

def apply_quarry(s,out):
    def decode(mark):
        i=s.index(mark)+len(mark)
        d,n=json.JSONDecoder().raw_decode(s[i:]);return i,d,n
    _,hydro,_=decode('const HYDRO=')
    i,d,n=decode('const data=')
    rows,render_rows=build_ring(d,hydro,out.parent/'world')
    s=s[:i]+json.dumps(d,separators=(',',':'))+s[i+n:]
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    one('const HYDRO=', 'const QUARRY='+json.dumps(rows,separators=(',',':'))+';\nconst QUARRY_RENDER='+json.dumps(render_rows,separators=(',',':'))+';\nconst HYDRO=')
    one(' const BASIN_LAKE_COLOR=',(here/'environment'/'quarry.js').read_text()+'\n const BASIN_LAKE_COLOR=')
    one(' function eastHeight(x,z){',' function eastTerrainBeforeQuarry(x,z){')
    one(' function drawDrainage(s,put){',' function eastHeight(x,z){return quarryGrade(x,z,eastTerrainBeforeQuarry(x,z));}\n function drawDrainage(s,put){')
    one('    if(!body)continue;','    if(!body||body===3)continue;')
    one(' function smithyHeight(x,z){',' function smithyTerrainBeforeQuarry(x,z){')
    one(' let heldSmithyLedge=null;', ' function smithyHeight(x,z){return z===0?eastHeight(x,0):quarryGrade(x,z,smithyTerrainBeforeQuarry(x,z));}\n let heldSmithyLedge=null;')
    one('if(s.type===\'area\'&&(s.id===16',"""if(s.type==='area'&&(s.id===26||s.id===34)){emitQuarryGround(s,v,put,MAZE_PIXELS?29:32);}
  else if(s.type==='area'&&(s.id===16""")

    one("  function lowShrub(x,z){","  function lowShrub(x,z){\n   if(quarryInterior(x,z))return;")
    one("for(const [i,j] of config.stumps){\n    const [x,z]=local(i,j),y=sample(x,z);","for(const [i,j] of config.stumps){\n    const [x,z]=local(i,j),y=sample(x,z);if(quarryInterior(x,z))continue;")
    # Block the new rim conservatively with the same outline as the renderer.
    one("function eastBlocked(s,k){", """function quarryFoot(s,x,z){
  if(s.type!=='area')return false;
  if(s.id===34&&z>=s.oz&&z<s.oz+SMITHY_MODULE.cliff.eastBank.at(-1)[0]&&x>=s.ox+smithyEastAt(z-s.oz)[0])return true;
  return (s.id===26||s.id===34)&&quarryInterior(x,z);
 }
 function eastBlocked(s,k){""")
    one("if(hard(k,s.type==='room')||eastBlocked(s,k))return null;","if(((hard(k,s.type==='room')||eastBlocked(s,k))&&!smithyProjectedFace(s,x+dx,z+dz,k)&&!smithyPropMasksTile(s,x+dx,z+dz,k))||quarryFoot(s,x+dx,z+dz))return null;")
    # No mask-made ramps on the quarry itself. Vertical walls borrow the exact
    # original cliff material; separate river banks retain the shore kit.
    one("    if(wall>.01){", """    if(connArea==26.||connArea==34.){
     float nearQuarry=(1.-smoothstep(38.5,40.4,world.x))*smoothstep(-26.,-24.,world.z)*(1.-smoothstep(16.6,18.2,world.z));
     vec3 cleanTurf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),noise(uv*.43));
     cleanTurf*=.87+.23*noise(uv*1.8)+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
     col=mix(col,cleanTurf,nearQuarry);
     wall*=1.-nearQuarry;
    }
    if(wall>.01){""")
    # Fly mode must cull about the actual camera, not Link's parked spot.
    one("const pad=cameraMode==='map'?58:10;", "const pad=cameraMode==='map'?58:cameraMode==='fly'?27:10;")
    one("const x=cameraMode==='map'?tx:walker.x,z=cameraMode==='map'?tz:walker.z;", "const x=cameraMode==='map'?tx:cameraMode==='fly'?eye.x:walker.x,z=cameraMode==='map'?tz:cameraMode==='fly'?eye.z:walker.z;")
    one(" function shoreView(){"," function shoreView(full=false){")
    one("  yaw=Math.PI/2;pitch=-.52;eye={x:46,y:9.8,z:-13.85};","  yaw=Math.PI/2;pitch=full?-.67:-.52;eye=full?{x:55,y:21.4,z:-3.4}:{x:46,y:9.8,z:-13.85};")
    one("if(new URLSearchParams(location.search).get('shore')==='woods'&&gl)requestAnimationFrame(()=>conn.shoreView());","const shoreMode=new URLSearchParams(location.search).get('shore');if((shoreMode==='woods'||shoreMode==='quarry')&&gl)requestAnimationFrame(()=>conn.shoreView(shoreMode==='quarry'));")
    # Smooth along the circumference, but not from grass down into the rock.
    one('const smooth=/^(hedge|tree canopy|cuttable bush|trunk)/.test(name)',"const smooth=/^(hedge|tree canopy|cuttable bush|trunk|east bank vertical cliff)/.test(name)")
    return s
