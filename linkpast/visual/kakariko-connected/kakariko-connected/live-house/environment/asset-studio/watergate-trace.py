"""Measure visible Watergate profiles at one native pixel scale."""
import json
from pathlib import Path
import sys
from PIL import Image

im=Image.open(Path(sys.argv[1])).convert("RGB")
shadow=(41,49,41)
light=(181,239,189)
mint=(123,189,148)
green=(82,132,115)
def assert_px(x,y,color):
    assert im.getpixel((x,y))==color,(x,y,color)
def run(x,y,color):
    assert_px(x,y,color)
    a,b=x,x+1
    while im.getpixel((a-1,y))==color:a-=1
    while im.getpixel((b,y))==color:b+=1
    return [a,b]
mouth=[[row,*run(1919,row,shadow)] for row in range(3824,3834)]
west_outer=run(1888,3851,shadow)
east_outer=run(1951,3851,shadow)
west_inner=run(1904,3851,shadow)
east_inner=run(1935,3851,shadow)
assert west_inner==[1903,1906] and east_inner==[1934,1937]
rims=[[west_outer[0],west_inner[0]],[east_inner[1],east_outer[1]]]
assert rims==[[1888,1903],[1937,1952]]
rail_bands=[y for y in range(3842,3880) if all(im.getpixel((x,y))==green for x in range(1890,1902))]
assert rail_bands==[3842,3850,3858,3866,3874]
lower=[y for y in range(3888,3904) if im.getpixel((1919,y))==light and im.getpixel((1919,y-1))!=light]
upper=[y for y in range(3834,3846) if im.getpixel((1919,y)) in (green,mint) and im.getpixel((1919,y-1))==shadow]
assert upper==[3834,3837,3841] and lower==[3888,3892,3896,3900]
# Trace each bright tread, its green face and its dark bottom seam.
# The fourth light tread is not the approach landing.
lower_bands=[]
for row in lower:
    left,right=run(1919,row,light)
    assert run(1919,row+1,light)==[left,right]
    assert run(1919,row+2,green)==[left,right]
    for px in range(left,right):assert_px(px,row+3,shadow)
    lower_bands.append(dict(row=row,left=left,right=right,face=row+2,seam=row+3))
assert len(lower_bands)==4 and all((b['left'],b['right'])==(1907,1933) for b in lower_bands)
# Six medallions are plan details. Their projected widths are traced at
# the center rows, separating their surrounding relief from the rails.
rosettes=[]
for row in (3779,3787,3795):
    for lo,hi in ((1907,1918),(1922,1933)):
        points=[x for x in range(lo,hi) if im.getpixel((x,row))==light]
        assert len(points)>=6
        rosettes.append([min(points),max(points)+1,row+.5])
# Use the exact blue water swatches sampled from this Light World crop.
# A scan from the stone edge out distinguishes left and right shore.
waters={(57,99,165),(57,99,173),(90,132,198)}
sample_rows=(3768,3778,3789,3815,3829,3861,3869,3879,3884)
banks=[]
for columns in (range(1888,1871,-1),range(1951,1968)):
    banks.append([[y,next((x+.5 for x in columns if im.getpixel((x,y)) in waters),None)] for y in sample_rows])
print(json.dumps(dict(banks=banks,mouth=mouth,rims=rims,railBands=rail_bands,upper=upper,lower=lower,lowerBands=lower_bands,rosettes=rosettes)))
