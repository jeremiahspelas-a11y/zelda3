"""Capture only distinct UI one-shots from the owner's verified ROM."""
import hashlib,json,subprocess,sys
from pathlib import Path
import numpy as np

cap,rom,audio=map(Path,sys.argv[1:])
events=json.loads((Path(__file__).parent/'cue-events.json').read_text())
assert hashlib.sha1(rom.read_bytes()).hexdigest()==events['romSha1']
tmp=cap.parent
sample_rate=32040
manifest={}
for label in ['cursor','letter','confirm','blocked','erase']:
 cue=events['evidence']['menu.'+label]
 file='menu-'+label+'.opus'
 raw=tmp/(label+'.pcm')
 subprocess.run([str(cap),str(rom),'1130',str(raw),str(cue['apuPort']),format(cue['command'],'02x')],check=True,stdout=subprocess.DEVNULL)
 a=np.fromfile(raw,dtype='<i2').reshape((-1,2))
 peak=np.abs(a.astype('i4')).max(axis=1)
 heard=np.flatnonzero(peak>12)
 assert heard.size>80
 assert (peak[-1600:]<18).all(),label+' cue did not finish'
 lo=max(0,heard[0]-64); hi=min(len(a),heard[-1]+256)
 pcm=a[lo:hi].copy(); pcm[-160:]=(pcm[-160:].astype(float)*np.linspace(1,0,160)[:,None]).astype('<i2')
 subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(sample_rate),'-ac','2','-i','-',
                 '-c:a','libopus','-b:a','64k',str(audio/file)],input=pcm.tobytes(),check=True)
 manifest[label]={**cue,'file':file,'duration':round(len(pcm)/sample_rate,5),'pcmSha256':hashlib.sha256(pcm.tobytes()).hexdigest()}
(audio/'opening-menu-effects.json').write_text(json.dumps({'romSha1':events['romSha1'],'cues':manifest},indent=2)+'\n')
print('Isolated five menu effects from the cartridge:', ', '.join(manifest))
