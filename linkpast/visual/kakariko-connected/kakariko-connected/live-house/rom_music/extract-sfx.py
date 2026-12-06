#!/usr/bin/env python3
"""Capture the original USA ROM's sword swing and shield repulse commands."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
import numpy as np
from extract import decode,here,RATE,SHA

def main():
 p=argparse.ArgumentParser(description=__doc__)
 for n in ('rom','zelda3','output'):p.add_argument(n,type=Path)
 a=p.parse_args();out=a.output.resolve();out.mkdir(parents=True,exist_ok=True);src=a.zelda3.resolve()
 _,banks=decode(a.rom.read_bytes())
 with tempfile.TemporaryDirectory() as d:
  w=Path(d);bin=w/'capture';ram=w/'ram';pcm=w/'fx.pcm'
  subprocess.run(['cc','-O3','-I',str(src),str(here/'capture.c'),*[str(src/'snes'/f'{x}.c') for x in ['apu','spc','dsp']],'-o',str(bin)],check=True)
  mem,entry=banks['overworld'];ram.write_bytes(mem);cues={}
  for cue,command in [('sword.swish',1),('shield.block',6)]:
   subprocess.run([str(bin),str(ram),f'{entry:x}',str(command),'3',str(pcm),str(w/'trace'),'2'],check=True)
   samples=np.fromfile(pcm,dtype='<i2').reshape(-1,2)
   active=np.flatnonzero(np.max(np.abs(samples.astype(np.int32)),axis=1)>28)
   assert len(active)>100 and int(active[-1])<RATE*2,(cue,len(active))
   lo,hi=max(0,int(active[0])-(RATE//150)),min(len(samples),int(active[-1])+RATE//15)
   data=samples[lo:hi].tobytes();file=cue.replace('.','-')+'.opus'
   subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-c:a','libopus','-b:a','52k',str(out/file)],input=data,check=True)
   cues[cue]={'file':file,'apuPort':2,'command':command,'seconds':(hi-lo)/RATE,'pcmHash':hashlib.sha256(data).hexdigest()}
  assert len({c['pcmHash'] for c in cues.values()})==2
  (out/'manifest.json').write_text(json.dumps({'romSha1':SHA,'cues':cues},separators=(',',':'))+'\n')
if __name__=='__main__':main()
