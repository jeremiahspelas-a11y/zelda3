"""Capture original bush, lift and door sounds directly from the supplied US ROM."""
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
  for key,cue,port,command,secs in [('bush.cut','bush-cut',2,21,4),('bush.break','bush-break',2,30,4),('outdoor.lift','outdoor-lift',2,29,4),('cottage.door','cottage-door',3,21,4)]:
   subprocess.run([str(bin),str(ram),f'{entry:x}',str(command),str(secs),str(pcm),str(w/'trace'),str(port)],check=True)
   samples=np.fromfile(pcm,dtype='<i2').reshape(-1,2)
   active=np.flatnonzero(np.max(np.abs(samples.astype(np.int32)),axis=1)>35)
   assert len(active)>45,(cue,len(active))
   assert active[-1]<RATE*2,(cue,'effect did not end')
   lo,hi=max(0,int(active[0])-RATE//160),min(len(samples),int(active[-1])+RATE//12)
   snippet=samples[lo:hi]
   data=snippet.tobytes();file=cue+'.opus'
   subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-c:a','libopus','-b:a','52k',str(out/file)],input=data,check=True)
   cues[key]={'file':file,'apuPort':port,'command':command,'seconds':len(snippet)/RATE,'pcmSha256':hashlib.sha256(data).hexdigest()}
  assert len({v['pcmSha256'] for v in cues.values()})==len(cues)
  (out/'threshold-effects.json').write_text(json.dumps({'romSha1':SHA,'cues':cues},separators=(',',':'))+'\n')
  print({k:(v['apuPort'],v['command'],v['seconds']) for k,v in cues.items()})
if __name__=='__main__':main()
