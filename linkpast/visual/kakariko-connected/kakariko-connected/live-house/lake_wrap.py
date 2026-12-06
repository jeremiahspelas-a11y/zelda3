"""Rebuild the approved west crest with continuous ROM-constrained adjoining banks."""
from pathlib import Path
import json, math

def sample_sections(points,spacing=.29):
    total=0.;out=[]
    for a,b in zip(points,points[1:]):
        d=math.hypot(a[0]-b[0],a[2]-b[2])
        n=max(1,math.ceil(d/spacing))
        for i in range(n):
            t=i/n
            out.append((tuple(x+(y-x)*t for x,y in zip(a,b)),total+d*t))
        total+=d
    out.append((points[-1],total))
    return out

def fit_bank(old,hydro):
    _,verts,_,color=old
    crest=verts[::2]
    assert crest[0][0]==crest[-1][0]==32
    masks=hydro['bodies']
    north=[j for j in range(64) if masks['25'][j*64+63]==masks['26'][j*64]=='3']
    south=[j for j in range(64) if masks['33'][j*64+63]==masks['34'][j*64]=='3']
    assert north and south
    waters=(-32+north[0]*.5,(south[-1]+1)*.5)
    water=hydro['surfaces'][3]
    floor=water-.26
    ends=[crest[0],crest[-1]]
    ratios={i/13 for i in range(14)}|{.055,.095,.145,.195,.245,.29,.85}
    for end,toward in zip(ends,waters):
        lo,hi=sorted([end[2],toward])
        for k in range(math.ceil(lo*2),math.floor(hi*2)+1):
            ratios.add((k*.5-end[2])/(toward-end[2]))
    ratios=sorted(ratios)
    collapse=lambda x:max(0,min(1,x))
    smooth=lambda x:collapse(x)**2*(3-2*collapse(x))
    def drop(u,crest_y):
        # A brief rounded lip, then a near-vertical drop. The remaining ROM
        # shoulder is a low rock toe, not a walkable slope connected to the top.
        knee=water-.10
        return crest_y+(knee-crest_y)*smooth((u-.018)/.272)+(floor-knee)*smooth((u-.78)/.22)
    sections=sample_sections(crest); total=sections[-1][1]
    rows=[]
    for i,((x,y,z),d) in enumerate(sections):
        p=sections[max(0,i-1)][0];q=sections[min(i+1,len(sections)-1)][0]
        dx,dz=q[0]-p[0],q[2]-p[2];length=math.hypot(dx,dz)
        nx,nz=dz/length,-dx/length
        A,B=(1-smooth(d/5.1)),(1-smooth((total-d)/4.7))
        # The center of the escarpment stays steep. Its ends turn around the
        # existing crest and land on the atlas water edge without a screen cap.
        run=.68+.18*min(1,max(0,(y-floor)/3.5))
        wx=nx*run*(1-A-B);wz=nz*run*(1-A-B)+A*(waters[0]-ends[0][2])+B*(waters[1]-ends[1][2])
        row=[]
        for u in ratios:
            ripple=.040*math.sin(d*2.7+u*5.)*math.sin(math.pi*u)*(1-A-B)
            row.append([round(min(32.,x+u*wx+ripple*nx),7),round(drop(u,y),7),round(z+u*wz+ripple*nz,7)])
        rows.append(row)
    width=len(ratios);faces=[]
    for i in range(len(rows)-1):
        for j in range(width-1):
            a=i*width+j;b=a+width
            faces.extend([[a,b,a+1],[a+1,b,b+1]])
    # The emitted profiles are also the only source for the new side's seam.
    ends_xyz=[sorted(rows[0],key=lambda p:p[2]),sorted(rows[-1],key=lambda p:p[2])]
    assert all(all(p[0]==32 for p in row) for row in ends_xyz)
    k=ratios.index(.29)
    for row in rows:
        upper,face=row[0],row[k]
        assert abs(face[1]-(water-.10))<1e-6
        assert upper[1]-face[1]>2.2*math.hypot(face[0]-upper[0],face[2]-upper[2])
    verts=[p for row in rows for p in row]
    assert all(any(math.dist(p,a)<1e-6 for p in verts) for a in crest)
    return [old[0],verts,faces,color],ends_xyz

def apply_wrap(s):
    token='const data='
    i=s.index(token)+len(token);data,n=json.JSONDecoder().raw_decode(s[i:])
    j=s.index('const HYDRO=')+len('const HYDRO=')
    hydro,_=json.JSONDecoder().raw_decode(s[j:])
    pid=next(i for i,p in enumerate(data['parts']) if p[0]=='east bank vertical cliff')
    data['parts'][pid],ends=fit_bank(data['parts'][pid],hydro)
    s=s[:i]+json.dumps(data,separators=(',',':'))+s[i+n:]
    # Same sampled bends on both sides of the border.
    module=(Path(__file__).with_name('environment')/'lake_wrap.js').read_text()
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    one('const HYDRO=', 'const LAKE_JOIN='+json.dumps(ends,separators=(',',':'))+';\nconst HYDRO=')
    one(' const BASIN_LAKE_COLOR=',module+'\n const BASIN_LAKE_COLOR=')
    one(' function eastHeight(x,z){',' function eastBaseHeight(x,z){')
    one(' function drawDrainage(s,put){',' function eastHeight(x,z){return wrapBankHeight(x,z,eastBaseHeight(x,z));}\n function drawDrainage(s,put){')
    one(' function smithyHeight(x,z){',' function smithyJoinBase(x,z){')
    one(' let heldSmithyLedge=null;', ' function smithyHeight(x,z){return wrapBankHeight(x,z,smithyJoinBase(x,z));}\n let heldSmithyLedge=null;')
    one('   if(s.id!==18)return;','   drawBankWaterReturn(s,put);\n   if(s.id!==18)return;')
    one('  drawDrainage(s,put);\n  const [l,t,u,w]', '  drawDrainage(s,put);\n  drawBankWaterReturn(s,put);\n  const [l,t,u,w]')
    # The edge strip has exact fractional breakpoints from the original crest.
    one('    if(EAST_IDS.has(s.id)){', '''    if(i===0&&(s.id===26||s.id===34)&&emitWrappedEdge(s,x,z,y,v,MAZE_PIXELS?29:32))continue;
    if(EAST_IDS.has(s.id)){''')
    one('const smooth=/^(hedge|tree canopy|cuttable bush|trunk)/.test(name)',"const smooth=/^(hedge|tree canopy|cuttable bush|trunk|east bank vertical cliff)/.test(name)")
    one('    if(wall>.01){vec4 kak=', '''    if(connArea==26.||connArea==34.){
     float endNorth=smoothstep(-24.08,-23.79,world.z)*(1.-smoothstep(-20.84,-20.48,world.z));
     float endSouth=smoothstep(14.98,15.38,world.z)*(1.-smoothstep(16.92,17.17,world.z));
     wall=max(wall,max(endNorth,endSouth)*(1.-smoothstep(.09,1.64,world.x-32.))*smoothstep(.055,.35,1.-N.y));
    }
    if(wall>.01){vec4 kak=''')
    return s
