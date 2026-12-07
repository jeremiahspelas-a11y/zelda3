"""Fit visible Hyrule Castle architecture to sprite source and native wall behavior."""
import numpy as np
import yaml

def compile_masonry(art,tiles,material,atlas,source):
    region=[s['id'] for s in atlas['screens'] if s['owner']==27]
    assert region==[27,28,35,36]
    u,v=atlas['screens'][27]['x'],atlas['screens'][27]['y']
    shade=art[v:v+1024,u:u+1024]
    # The red grille bounds are from the original sprite palette, not a centered guess.
    gate=np.all(shade[592:688,448:576]==[140,57,57],axis=2)
    y,x=np.nonzero(gate)
    assert 376<=len(x)<=450
    lo,hi=int(x.min())+448,int(x.max())+449
    front=int(y.max())+593
    x0,x1=64+lo/16,64+hi/16
    z=-32+front/16
    # Confirm the original static gate blocks the center while its approach is open.
    i,j=int((96+32)*2),int((z+128)*2)
    assert tiles[j,i] in (1,2,0x43) and tiles[j+2,i] in (0,0x48)
    doors=yaml.safe_load((source/'assets/overworld/overworld-27.yaml').read_text())['Entrances']
    main,=[d for d in doors if d['entrance_id']==4]
    assert [main['x'],main['y']]==[31,15]
    central=yaml.safe_load((source/'assets/dungeon'/'dungeon-97.yaml').read_text())['Entrances']
    room,=[d for d in central if d['entrance_index']==4]
    assert (room['name'],room['floor'],room['plane'],room['player_xy'])==('Hyrule Castle Central',0,1,[248,448])
    # The mint approach ends at four one-quarter-unit pale tread bands.
    # Their north edge meets the dry, separate cobalt entry mat below the roof.
    central_x=u+512
    assert np.all(art[v+272:v+288,central_x]==(33,107,123))
    for row in range(v+288,v+304,4):
        assert tuple(art[row,central_x])==(231,214,198)
    assert tuple(art[v+304,central_x])==(123,189,148)
    ki=(central_x-24)//8;ji=(v+272)//8
    assert (tiles[ji-2:ji,ki:ki+6]==2).all()  # existing generic arch-wall proxy
    assert (tiles[ji:ji+2,ki:ki+6]==0).all()  # landing mat
    assert (tiles[ji+2:ji+4,ki:ki+6]==0x22).all()
    assert (material[ji-2:ji,ki:ki+6]==3).all()
    foot=(v+304)/16-128;landing=(v+288)/16-128;back=(v+256)/16-128
    # The original lower threshold is NOT the raised teal walkway.
    lowerX=96;lowerZ=-14.95
    assert material[int((lowerZ+128)*2),int((lowerX+32)*2)]!=8
    corbels=[]
    for x in (376,440,584,648):
        crop=shade[224:288,x-11:x+12].astype(int)
        R,G,B=np.moveaxis(crop,-1,0)
        assert np.count_nonzero((G>R+30)&(G>B+30)&(R<110))==110
        i0=(u+x)//8
        assert all(tiles[j0,i0] in (1,2) for j0 in range((v+224)//8,(v+288)//8))
        corbels.append([64+x/16,-32+279/16])
    return dict(corbels=corbels,owner=27,screens=region,gate=dict(x0=x0,x1=x1,x=(x0+x1)/2,z=z),
                lower=dict(id=4,room=97,plane=room['plane'],floor=room['floor'],spawn=room['player_xy'],
                           x=lowerX,z=lowerZ,bounds=[ki*.5-32,(ki+6)*.5-32],
                           foot=foot,landing=landing,back=back,cut=ji*.5-128,treads=4,rise=.135,
                           pillars=[[x,z+.53] for x,z in corbels]))

def compile_castle_ramparts(art,tiles,material,atlas,terrace,bridge):
    """Register protective rails on the outer cobalt walk; retain the main keep."""
    u,v=atlas['screens'][27]['x'],atlas['screens'][27]['y']
    i0,j0=u//8,v//8
    colors=((255,255,247),(231,214,198),(165,156,123),(123,115,90),(57,49,41))
    crop=art[v:v+1024,u:u+1024]
    tone=np.any([np.all(crop==c,axis=2) for c in colors],axis=0)
    share=tone.reshape(128,8,128,8).mean((1,3))
    def stone(i,j):
        return (i0<=i<i0+128 and j0<=j<j0+128 and
                tiles[j,i] in (1,2,3,0x42) and material[j,i] in (0,3) and
                share[j-j0,i-i0]>.39)
    dirs=((1,0),(-1,0),(0,1),(0,-1))
    rails=set()
    edges=[]
    # Restrict to the screenshot's outer western route, its east counterpart
    # and the adjoining south parapets; keep major frontispiece/doors intact.
    def outer(i,j):
        x,z=i*.5-31.75,j*.5-127.75
        return -32<=z<=6.5 and (x<82 or x>110 or (z>=3.5 and not 92.5<x<99.5))
    for j in range(j0,j0+128):
        for i in range(i0,i0+128):
            if material[j,i]!=8 or not outer(i,j):
                continue
            for a,b in dirs:
                k,l=i+a,j+b
                if material[l,k]==8:
                    continue
                assert stone(k,l), (i,j,k,l)
                assert tiles[l,k] in (2,0x42)
                edges.append((i,j,a,b))
                for s in (0,1):
                    if a:
                        rails.add((i*2+(2 if a==1 else -1),j*2+s))
                    else:
                        rails.add((i*2+s,j*2+(2 if b==1 else -1)))
    assert len(edges)==420
    # Fill quarter-cell elbows only where both meeting rail edges exist;
    # avoid disconnected corner posts or leaking over a live doorway.
    tips=set()
    for i,j,a,b in edges:
        for side in (-1,1):
            p,q=(-b*side,a*side)
            k,l=i+a+p,j+b+q
            x=i*2+(2 if a+p==1 else -1)
            z=j*2+(2 if b+q==1 else -1)
            if (x-a,z-b) in rails and (x-p,z-q) in rails and stone(k,l):
                tips.add((x,z))
    rails|=tips
    supports={(x//2,z//2) for x,z in rails}
    # The white stone shoulder runs below the rail lip, not above it.
    # Reach the pale outer courses at the source buttress bulges, while
    # preserving the door frames and raised keep behind the walkway.
    def shoulder(i,j):
        x,z=i*.5-31.75,j*.5-127.75
        if z < -23:
            return outer(i,j)
        return (-23<=z<10 and (x<84 or x>108 or
                (z>=3.5 and not 92.5<x<99.5)))
    side=sorted(supports)
    for _ in range(6):
        side=sorted({(i+a,j+b) for i,j in side for a,b in dirs if
                     stone(i+a,j+b) and shoulder(i+a,j+b) and (i+a,j+b) not in supports})
        supports.update(side)
    # Palette-confirmed corner infills and enclosed inset cells are all
    # on the modeled upper plane. Keep raw behaviors (including the eight
    # lower 0x44 pockets) untouched in the ROM/source readout.
    pinholes=set()
    for i,j in supports:
        for a,b in dirs:
            k,l=i+a,j+b
            if tiles[l,k] not in (0,0x44) or material[l,k]!=0 or not shoulder(k,l):
                continue
            if share[l-j0,k-i0]<=.79:
                continue
            joins={(a,b) for a,b in dirs if (k+a,l+b) in supports or material[l+b,k+a]==8}
            flag=tiles[l,k]
            if (flag==0 and any(a for a,b in joins) and any(b for a,b in joins)) or (flag==0x44 and len(joins)==4):
                pinholes.add((k,l))
    assert all(stone(i,j) for i,j in supports)
    assert all(material[j,i]!=8 for i,j in supports)
    # The quarter-cell rail belongs on the outside of the whole raised stone
    # footprint, not at the seam between original cobalt and the old beige
    # shoulder. Source stone on the far side is not an open-air edge.
    paving=supports|pinholes
    rim=set()
    rim_edges=[]
    for i,j in sorted(paving):
        for a,b in dirs:
            k,l=i+a,j+b
            if not (i0<=k<i0+128 and j0<=l<j0+128):
                continue
            if (k,l) in paving or material[l,k] in (3,8) or share[l-j0,k-i0]>=.79:
                continue
            # Retain the ROM's stair/ledge passages and any existing wall
            # across a courtyard boundary; this is a railing, not a new wall.
            flag=tiles[l,k]
            if flag in (1,2,3,0x10,0x11,0x12,0x13,0x18,0x19,0x1a,0x1b,0x22,0x42,0x43,0x46) or 0x28<=flag<=0x37:
                continue
            rim_edges.append((i,j,a,b))
            for s in (0,1):
                if a:
                    rim.add((i*2+int(a>0),j*2+s))
                else:
                    rim.add((i*2+s,j*2+int(b>0)))
    # Close re-entrant elbows between two confirmed segments, including
    # seams between screen buffers. Leave a single-ended segment untouched.
    rim0=rim.copy()
    for i,j in list(rim0):
        for x,z in ((1,1),(1,-1),(-1,1),(-1,-1)):
            q=i+x,j+z
            if q in rim0 and ((i+x,j) in rim0 or (i,j+z) in rim0):
                continue
            if q in rim0:
                for a,b in ((i+x,j),(i,j+z)):
                    if (a//2,b//2) in paving and (a//2,b//2) not in supports:
                        continue
                    if (a//2,b//2) in paving and any((a+u,b+v) in rim0 and (a+u,b+v) not in {(i,j),q} for u,v in dirs):
                        rim.add((a,b))
    assert len(supports)>600 and len(rim_edges)>300
    screens=sorted({(j//64)*8+i//64 for i,j in supports})
    assert screens==terrace['screens']
    # Two transverse traces on each matching exterior wall. The 2D
    # projection includes its own heavy wall shoulder, so use the measured
    # base:crown proportion (8:12), not its full sprite width, on our existing
    # quarter-unit guide. The crown's extra width projects out over the wall.
    traces=[]
    for y in (v+328,v+520):
        for side in (-1,1):
            x=u+192
            xs=[x+n if side<0 else 2*(u+512)-1-x-n for n in range(27)]
            col=[tuple(art[y,k]) for k in xs]
            assert col[:8]==[(57,49,41),(165,156,123)]+[(123,115,90)]*6
            assert col[15:]==[(231,214,198)]+[(255,255,247)]*10+[(231,214,198)]
            traces.append([int(xs[0]),int(y),side])
    profile=dict(basePixels=8,crownPixels=12,traces=traces,footWidth=.25,crownWidth=.375)
    return dict(owner=terrace['owner'],screens=screens,capHeight=bridge['capHeight'],
                 edgeFaces=rim_edges,profile=profile,
                supports=sorted(j*512+i for i,j in supports),
                pinholes=sorted(j*512+i for i,j in pinholes),
                rails=sorted(z*1024+x for x,z in rim),
                edgeCount=len(edges),rimEdgeCount=len(rim_edges))
