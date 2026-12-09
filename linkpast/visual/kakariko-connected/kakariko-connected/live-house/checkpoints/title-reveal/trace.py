#!/usr/bin/env python3
"""Trace native title-layer silhouettes as smooth, independently colored
vector paths. Use the private cartridge capture locally, not in GitHub."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom,label,distance_transform_edt
from contourpy import contour_generator
src=Image.open(sys.argv[1]).convert('RGBA').crop((47,62,227,153))
pix=np.asarray(src)
r,g,b,a=pix.transpose(2,0,1)
sel,n=label(a>0)
areas=np.bincount(sel.flatten());areas[0]=0;word=(sel==areas.argmax())
black=word&(r<16)
ink=(a>0)&~word
cream=(ink&(r>109)&(g>109)&(b>109)&(abs(r.astype(int)-g.astype(int))<10))
# Concentric bevels are continuous, unlike the sparse SNES highlight and
# dither indices. Keep the native negative spaces and outline.
dist=distance_transform_edt(np.pad(word,1))[1:-1,1:-1]
lip=(dist>1.21)&word
recess=(dist>1.78)&word
inside=(dist>2.48)&word
def shape(mask,smoothing=.20):
 u=4
 f=gaussian_filter(zoom(np.pad(mask.astype(float),2),u,order=1),smoothing*u)
 coords=np.arange(f.shape[1])/u-2
 y=np.arange(f.shape[0])/u-2
 contours=contour_generator(x=coords,y=y,z=f).lines(.495)
 return ''.join('M'+' '.join(f'{x:.2f},{v:.2f}' for x,v in c)+'Z' for c in contours if len(c)>4)
parts={
 'word':shape(word,.43),'cream':shape(cream,.267),'ink':shape(ink,.28),
 'lip':shape(lip,.40),'recess':shape(recess,.34),'core':shape(inside,.40)
}
svg='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="728" viewBox="0 0 180 91"><defs>'
colors={
 'frame':[(0,'#dca862'),(.42,'#8a3c1d'),(.76,'#d18d45'),(1,'#503221')],
 'high':[(0,'#fff8de'),(.46,'#f6d38b'),(.70,'#eaa355'),(1,'#ffe5a0')],
 'red':[(0,'#c3202c'),(.38,'#a20f21'),(.58,'#df3135'),(.81,'#941721'),(1,'#64141d')],
 'letter':[(0,'#fffdf5'),(.65,'#f5ead2'),(1,'#d9c39c')]
}
for key,stops in colors.items():
 svg+=f'<linearGradient id="{key}" x1="0" x2="0" y2="1">'
 for at,col in stops:svg+=f'<stop offset="{at}" stop-color="{col}"/>'
 svg+='</linearGradient>'
svg+='</defs><g fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round">'
def add(part,c,st=None,w=1,opacity=1):
 global svg
 svg+=f'<path d="{parts[part]}" fill="{c}" opacity="{opacity}"'+('>' if not st else f' stroke="{st}" stroke-width="{w}">')+'</path>'
# The exterior and inset bevel are still separate vector curves. Their
# alignment was traced from the actual BG1 pixels, not a font guess.
add('word','#191016','#1d1822',1.32)
add('word','url(#frame)','#7f492a',.31)
add('lip','url(#high)')
add('recess','#5f211a')
add('core','url(#red)','#9b4730',.07)
add('ink','#170f17','#201b23',.62)
add('cream','url(#letter)','#dcc9a5',.10)
Path(sys.argv[2]).write_text(svg+'</g></svg>')
