"""Read the combined sprite and collision layer; collapse drawn cliff pixels to bank edges."""
import json,hashlib,sys
from collections import deque,Counter
from pathlib import Path
from PIL import Image
D=Path(sys.argv[1]);N=512;P=N*N
orig=(D/'world/light-field.bin').read_bytes();assert len(orig)==P*6
im=Image.open(D/'world/overworld-light.png').convert('RGB')
h=(D/'index.html').read_text();i=h.index('const WIDE_LIGHT=');meta=json.JSONDecoder().raw_decode(h[i+17:])[0]
assert im.size==(4096,4096) and meta['origin']==[-32,-128]
moatColors={(140,123,74),(123,99,57),(99,74,41),(74,57,41),(41,41,41)}
edgeColors={(49,74,123),(115,181,247),(90,132,198),(57,99,173)}
feature=orig[5*P:6*P]
def point(x,z):return int((z+128)*2)*N+int((x+32)*2)
def world(i,j):return i*.5-32,j*.5-128
def wet(k):return orig[k] in (8,9,10)
def edges(k):
 i,j=k%N,k//N
 for a,b in ((i-1,j),(i+1,j),(i,j-1),(i,j+1)):
  if 0<=a<N and 0<=b<N:yield b*N+a
# Water outside the bank reconstruction box retains all its authored shore
# shapes. Follow actual contiguous wet tiles farther when matching levels.
box=(56,152,-39,55)
def inBox(k):
 x,z=world(k%N,k//N);a,b,c,d=box;return a<=x<b and c<=z<d
p=im.load()
def face(k):
 if not inBox(k) or feature[k] or orig[k] not in {1,2,3,*range(0x10,0x14),*range(0x18,0x1c),*range(0x28,0x30)}:return False
 i,j=(k%N)*8,(k//N)*8
 colors=Counter(p[i+x,j+z] for z in range(8) for x in range(8))
 earth=sum(colors[c] for c in moatColors)
 edge=sum(colors[c] for c in edgeColors)
 # Require positive sprite evidence; naked collision codes also occur on
 # masonry, plants and paths. Never erase actual walkable pixels/bridges.
 return earth>=35 or edge>=29 and earth+edge>=50
faceBits={k for j in range(int((box[2]+128)*2),int((box[3]+128)*2)) for i in range(int((box[0]+32)*2),int((box[1]+32)*2)) if face(k:=j*N+i)}
seeds=[(64,-25),(64,-1),(107,20),(136,-6)]
# A rock face must run directly into water along at least one cardinal
# direction. Do not follow right turns around dry obstacles or follow an
# unrelated brown road far from the original waterline.
native=set();new=set();q=deque(point(x,z) for x,z in seeds)
# Both ends of the known eastern covered channels use the common basin
# plane. Identify the original wet neighbors before shifting that plane.
for k in [*meta['eastRoutes']['stone']['channelCells'],*meta['eastExpansion']['bridge']['channelCells']]:
 for t in edges(k):
  if wet(t) and inBox(t):q.append(t)

vectors=[(-1,0),(1,0),(0,-1),(0,1)]
while q:
 k=q.popleft()
 if k in native:continue
 native.add(k)
 n,j=k%N,k//N
 for dx,dz in vectors:
  strip=[]
  for t in range(1,8):
   i,h=n+dx*t,j+dz*t
   if not (0<=i<N and 0<=h<N):break
   u=h*N+i
   if wet(u):q.append(u);break
   if u not in faceBits:break
   strip.append(u)
  new.update(strip)
# Leave isolated native stepping stones and tiny islands visible. A face
# projection must actually touch the contiguous dry shore.
todo=set(new)
while todo:
 first=todo.pop();group={first};q=[first];touch=False
 for k in q:
  for t in edges(k):
   if t in todo:todo.remove(t);group.add(t);q.append(t)
   if t not in new and t not in native:touch=True
 if not touch:new.difference_update(group)
seen=native|new
# Preserve roofs and physical bridge decking. An independent underdeck
# water curtain spans the entire registered bridge, sampled from both banks.
bridge=meta['bridge'];l=bridge['rails'][0][0];r=bridge['rails'][-1][1]
channels=[]
for j in range(int((bridge['run'][0]+128)*2),int((bridge['run'][1]+128)*2)):
 z=j/2-128
 if point(l-.25,z) in seen and point(r+.25,z) in seen:channels.append(j)
assert channels==list(range(min(channels),max(channels)+1)),channels
assert set(point(x,z) for x,z in seeds)<=native
assert len(new)>500 and len(native)<20000,(len(new),len(native))
def runs(cells):
 rows=[]
 for k in sorted(cells):
  j,i=divmod(k,N)
  if rows and rows[-1][0]==j and rows[-1][2]==i:rows[-1][2]+=1
  else:rows.append([j,i,i+1])
 return rows
fit={'level':-.78,'box':box,'water':runs(seen),'projected':runs(new),'bridgeSpan':[min(channels)/2-128,(max(channels)+1)/2-128],
 'witness':seeds,'spriteSha':hashlib.sha256((D/'world/overworld-light.png').read_bytes()).hexdigest()}
print('native',len(native),'projected',len(new),'seeds',seeds,'bridge',fit['bridgeSpan'],'bounds',
      (min(k%N for k in seen)/2-32,max(k%N for k in seen)/2-32,min(seen)//N/2-128,max(seen)//N/2-128))
Path(sys.argv[2]).write_text(json.dumps(fit,separators=(',',':'))+'\n')
