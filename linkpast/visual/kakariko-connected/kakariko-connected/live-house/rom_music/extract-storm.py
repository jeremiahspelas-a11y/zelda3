"""Capture opening rain and other SPC commands directly from the supplied US ROM."""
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
  for cue,port,command,secs in [('rain',1,1,16),('indoor-rain',1,3,16),('thunder',2,54,5),('message',3,36,2),('glyph',3,12,2),('door',3,21,3)]:
   subprocess.run([str(bin),str(ram),f'{entry:x}',str(command),str(secs),str(pcm),str(w/'trace'),str(port)],check=True)
   samples=np.fromfile(pcm,dtype='<i2').reshape(-1,2)
   active=np.flatnonzero(np.max(np.abs(samples.astype(np.int32)),axis=1)>35)
   assert len(active)>45,(cue,len(active))
   if cue in ('rain','indoor-rain'):
    assert active[-1]>RATE*12,'Ambient rain must keep playing'
    # Steady original sample, overlapping the matching loop seam for 50 ms.
    lo,hi=RATE*2,RATE*12
    snippet=samples[lo:hi].copy();fade=int(RATE*.05);r=np.linspace(0,1,fade)[:,None]
    snippet[:fade]=np.rint(samples[hi:hi+fade]*(1-r)+snippet[:fade]*r).astype('<i2')
   else:
    lo,hi=max(0,int(active[0])-RATE//160),min(len(samples),int(active[-1])+RATE//12)
    snippet=samples[lo:hi]
   data=snippet.tobytes();file='opening-'+cue+'.opus'
   subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-c:a','libopus','-b:a','52k',str(out/file)],input=data,check=True)
   cues[cue]={'file':file,'apuPort':port,'command':command,'seconds':len(snippet)/RATE,'pcmSha256':hashlib.sha256(data).hexdigest()}
  (out/'opening-storm.json').write_text(json.dumps({'romSha1':SHA,'cues':cues},separators=(',',':'))+'\n')
  print({k:(v['apuPort'],v['command'],v['seconds']) for k,v in cues.items()})
if __name__=='__main__':main()
