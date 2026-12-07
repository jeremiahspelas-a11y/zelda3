"""Register only surveyed Kakariko hedge-tip interruptions."""
from .compile import compiler

# Each southern hedge begins at a native 0x3e7 end cap. The two
# immediately preceding tiles are discrete, removable bushes (0x036).
EXACT_TIPS=((20,-24,-10),(21,-15,-9),(11,16,-4))


def build_hedge_tip_plan(root, rom):
    read=compiler(root/'kak-source',rom)
    plan=[]
    for number,x,z in EXACT_TIPS:
        u,v=x+32,z+128
        screen=u//32+8*(v//32)
        lx,lz=u%32,v%32
        stamps=read(screen,blocks=True)
        flags=read(screen)
        assert [stamps[(lz+d)*32+lx] for d in (-3,-2,-1,0,1)]==[0x3ea,0x036,0x036,0x3e7,0x3f6]
        for d in (-2,-1):
            assert [flags[(2*(lz+d)+a)*64+2*lx+b] for a in (0,1) for b in (0,1)]==[0x50]*4
        assert [flags[(2*lz+a)*64+2*lx+b] for a in (0,1) for b in (0,1)]==[1]*4
        plan.append([number,x,z])
    return plan


def fit_hedge_tips(parts, plan):
    """Move each north tip inward with its existing faces and dome preserved."""
    for number,x,z in plan:
        hedge, = (part for part in parts if part[0]==f'hedge continuous {number}')
        points=hedge[1]
        old_tip=min(p[2] for p in points)
        width=(min(p[0] for p in points),max(p[0] for p in points))
        assert x-.12<=width[0]<=x+.10 and x+.9<=width[1]<=x+1.12
        assert 0.25<z-old_tip<2
        # Let the old mesh ease back into the undisturbed body. The extrema
        # map to the native cap boundary and the latter profile is unchanged.
        join=z+1.4
        scale=(join-z)/(join-old_tip)
        for p in points:
            if p[2]<join:
                p[2]=round(z+(p[2]-old_tip)*scale,6)
