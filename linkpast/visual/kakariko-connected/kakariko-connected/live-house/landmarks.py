from pathlib import Path
import numpy as np
from PIL import Image
import json
def landmarks(root,atlas=None):
 def pix(i):
  return np.asarray(Image.open((atlas if i in (18,26,42) and atlas else root)/f'a{i}.png').convert('RGB')).astype('int32')
 src=pix(16); forests={}
 # Original canopy tile: compare interior landmark pixels, ignoring surrounding terrain/palette.
 tl=(119,174)
 taps=[(0,0),(4,0),(12,0),(0,6),(8,8),(12,9),(1,13),(8,17),(13,19),(0,24),(12,24),(6,31)]
 for i in [16,17,34,40,41]+([18,26,42] if atlas else []):
  a=pix(i);hits=np.ones((480,494),dtype=bool)
  for dx,dy in taps:
   hits &= (a[dy:dy+480,dx:dx+494]==src[tl[1]+dy,tl[0]+dx]).all(axis=-1)
  arr=[]
  for y,x in np.argwhere(hits):
   cx,cz=(x+9)/16,(y+53)/16
   if cx<.05 or cx>31.95 or cz<.15 or cz>31.8: continue
   if any((cx-u)**2+(cz-v)**2<2.6**2 for u,v in arr):continue
   arr.append([cx,cz])
  forests[i]=arr
 # Roof silhouettes read against the room image, not guessed from portal spawn.
 # [left, top, right, bottom of wall, palette, façade entrance x]
 houses={
 17:[[13.0,13.0,19.1,19.25,0,15.5]],
 34:[[11.07,4.10,17.25,9.87,1,13.5]],
 40:[[25.13,18.12,32.03,24.05,0,27.5]],
 41:[[0,18.12,7.13,24.05,0,3.5],[4.77,4.93,11.15,9.82,0,7.5],[19.73,15.03,26.15,20.68,0,22.5]]
 }
 return json.dumps(dict(forests=forests,houses=houses),separators=(',',':'))
if __name__=='__main__':
 print(landmarks(Path(__file__).resolve().parents[1]/'data'))
