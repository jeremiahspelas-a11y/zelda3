#!/usr/bin/env python3
"""Render the provided USA ROM via its own SPC program. Never commit the outputs."""
import argparse, concurrent.futures, hashlib, json, subprocess, tempfile
from pathlib import Path
import numpy as np

here=Path(__file__).resolve().parent
SHA='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
RATE=32000
NAMES=['','Title Screen','Light World Overworld','Beginning of the Journey','Bunny Theme','Lost Woods','Introduction','Kakariko Village','Warp','Dark World','Master Sword','File Select','Soldiers','Death Mountain','Shop','Fanfare','Hyrule Castle','Light World Dungeon','Cave','Dungeon Clear','Sanctuary','Boss','Dark World Dungeon','Fortune Teller','Secret Passage','Rescue','Crystal','Fairy Fountain','Pyramid','Agahnim Defeated','Ganon’s Room','Ganon Battle','Triforce Chamber','Ending','Staff Credits']
def decode(rom):
 if len(rom)%0x8000==512:rom=rom[512:]
 if hashlib.sha1(rom).hexdigest()!=SHA:raise ValueError('Expected clean A Link to the Past (USA) ROM')
 def byte(a):
  if not a&0x8000:raise ValueError(hex(a))
  return rom[((a>>16)&127)*0x8000+(a&0x7fff)]
 def bank(addr,parent=None):
  mem=bytearray(parent or bytes(65536))
  def stream():
   a=addr
   while True:
    yield byte(a);a+=1
    if not a&0x8000:a+=0x8000
  s=stream()
  for _ in range(256):
   size=next(s)+(next(s)<<8);target=next(s)+(next(s)<<8)
   if not size:return bytes(mem),target
   for k in range(size):mem[(target+k)&65535]=next(s)
  raise ValueError('Invalid audio bank')
 intro=bank(0x998000)
 return byte,{'overworld':intro,'indoor':bank(0x9b8000,intro[0]),'ending':bank(0x9ad380,intro[0])}
def song_loop(trace,n,source):
 def word(p):return source[p&65535]+(source[(p+1)&65535]<<8)
 p=word(0xd000+(n-1)*2)
 for _ in range(256):
  t=word(p)
  if t==0:return None
  if 129<t<=255:
   # The original driver reads count and jump target, then writes the target
   # back to $40. Stable phrase start is the first completed pointer after it.
   target=word(p+2)
   if not target:return None
   events=[(int(a),int(b,16),int(c)) for a,b,c in (line.split(',') for line in trace.splitlines())]
   wanted=(target+2)&65535
   begin=next((s for s,e,k in events if k==n and e==wanted),None)
   ix=next((i for i,(s,e,k) in enumerate(events) if e==(p+4)&65535 and k==n),None)
   if begin is None or ix is None:return None
   end=next((s for s,e,k in events[ix:] if k==n and e==wanted),None)
   if end is not None and end-begin>RATE:return begin,end
   return None
  p+=4 if 0<t<128 else 2
 return None
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('rom',type=Path);ap.add_argument('zelda3',type=Path);ap.add_argument('output',type=Path);ap.add_argument('--jobs',type=int,default=4);a=ap.parse_args()
 src=a.zelda3.resolve();out=a.output.resolve();out.mkdir(parents=True,exist_ok=True)
 read,banks=decode(a.rom.read_bytes())
 with tempfile.TemporaryDirectory() as td:
  temp=Path(td);bin=temp/'capture'
  subprocess.run(['cc','-O3','-I',str(src),str(here/'capture.c'),*[str(src/'snes'/f'{x}.c') for x in ['apu','spc','dsp']],'-o',str(bin)],check=True)
  for name,(mem,_) in banks.items():(temp/name).write_bytes(mem)
  def capture(n):
   bank='overworld' if n<=15 else 'indoor' if n<=31 else 'ending'
   r=temp/f'{n}.pcm';t=temp/f'{n}.txt';source,entry=banks[bank]
   assert int.from_bytes(source[0xd000+(n-1)*2:0xd000+n*2],'little')>0x100,(n,bank)
   subprocess.run([str(bin),str(temp/bank),f'{entry:x}',str(n),'285',str(r),str(t)],check=True)
   samples=np.fromfile(r,dtype='<i2').reshape(-1,2)
   peak=np.max(np.abs(samples.astype(np.int32)).reshape(-1,RATE//100*2),axis=1)
   good=np.flatnonzero(peak>42)
   if not len(good):return {'id':n,'name':NAMES[n],'bank':bank,'silent':True}
   start=max(0,(int(good[0])-3)*RATE//100)
   loop=song_loop(t.read_text(),n,source)
   end=(int(good[-1])+1)*RATE//100+RATE//3
   if loop:
    end=loop[1]
    if loop[0]<start: start=loop[0]
    # Short anti-click blend matching the source loop entry, not a remix.
    fade=min(192,loop[0])
    aa=np.linspace(0,1,fade,endpoint=True)[:,None]
    samples[end-fade:end]=(samples[end-fade:end]*(1-aa)+samples[loop[0]-fade:loop[0]]*aa).astype('<i2')
   binary=samples[start:end].tobytes()
   f=f'track-{n:02}.opus'
   subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-c:a','libopus','-b:a','56k','-application','audio',str(out/f)],input=binary,check=True)
   r.unlink();t.unlink()
   row={'id':n,'name':NAMES[n],'bank':bank,'file':f,'seconds':(end-start)/RATE,'pcmHash':hashlib.sha256(binary).hexdigest()}
   if loop:row.update(loopStart=(loop[0]-start)/RATE,loopEnd=(loop[1]-start)/RATE)
   return row
  with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,min(a.jobs,8))) as pool:
   tracks=[]
   for row in pool.map(capture,range(1,35)):
    tracks.append(row);print(row['id'],row['name'],round(row.get('seconds',0),2),'loop',row.get('loopStart'),flush=True)
 m={'romSha1':SHA,'tracks':tracks,'outdoors':[read(0x82c303+64+i)&15 for i in range(64)],'entrances':[read(0x82d82e+i) for i in range(133)]}
 assert m['outdoors'][24]==7 and m['entrances'][75]==242
 (out/'manifest.json').write_text(json.dumps(m,separators=(',',':'))+'\n')
if __name__=='__main__':main()
