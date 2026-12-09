"""Capture ALttP AncillaAdd_LampFlame $2a on the original APU port 2."""
import argparse, hashlib, json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('rom','decomp','out'):p.add_argument(n,type=Path)
    args=p.parse_args(); out=args.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    root=args.decomp.resolve()
    sys.path.insert(0,str(root/'linkpast/visual/kakariko-connected/kakariko-connected/live-house/rom_music'))
    from extract import decode, here, RATE, SHA
    _,banks=decode(args.rom.read_bytes())
    with tempfile.TemporaryDirectory() as work:
        w=Path(work); exe,ram,pcm=w/'capture',w/'ram',w/'pcm'
        subprocess.run(['cc','-O3','-I',str(root),str(here/'capture.c'),*[str(root/'snes'/f'{x}.c') for x in ('apu','spc','dsp')],'-o',str(exe)],check=True)
        mem,entry=banks['overworld']; ram.write_bytes(mem)
        subprocess.run([str(exe),str(ram),f'{entry:x}','42','4',str(pcm),str(w/'trace'),'2'],check=True)
        samples=np.fromfile(pcm,dtype='<i2').reshape(-1,2)
        active=np.flatnonzero(np.max(np.abs(samples.astype(np.int32)),axis=1)>35)
        assert len(active)>45 and active[-1]<RATE*3,len(active)
        lo,hi=max(0,int(active[0])-RATE//160),min(len(samples),int(active[-1])+RATE//12)
        data=samples[lo:hi].tobytes(); file='lamp-flame.opus'
        subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-c:a','libopus','-b:a','52k',str(out/file)],input=data,check=True)
        (out/'lamp-flame.json').write_text(json.dumps({'romSha1':SHA,'cues':{'item.lamp':{'file':file,'apuPort':2,'command':42,'seconds':(hi-lo)/RATE,'pcmSha256':hashlib.sha256(data).hexdigest()}}},separators=(',',':'))+'\n')
if __name__=='__main__':main()
