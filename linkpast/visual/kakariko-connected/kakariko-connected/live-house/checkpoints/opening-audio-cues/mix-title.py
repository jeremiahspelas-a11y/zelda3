"""Combine the native music and two one-shots without re-encoding the signed-off picture."""
import json,subprocess,sys
from pathlib import Path
clip,bank,out=map(Path,sys.argv[1:])
j=json.loads((Path(__file__).parent/'cue-events.json').read_text())['title']
ms,sw,st=(j[x] for x in ('musicAtMs','swooshAtMs','strikeAtMs'))
seconds=j['durationMs']/1000
# Original 5-frame offset between swoosh and contact. Blend the samples
# against music with headroom, so a loud coincident note never clips.
flt=(
 f'[1:a]volume=.74,adelay={ms}:all=1[m];'
 f'[2:a]volume=.82,adelay={sw}:all=1[w];'
 f'[3:a]volume=.75,adelay={st}:all=1[s];'
 f'[m][w][s]amix=3:duration=longest:normalize=0,alimiter=limit=.96:level=0:latency=1,'
 f'apad=whole_dur={seconds},atrim=duration={seconds}[out]'
)
subprocess.run(['ffmpeg','-v','error','-y','-i',str(clip),'-i',str(bank/'track-01.opus'),
 '-i',str(bank/'sword-swish.opus'),'-i',str(bank/'menu-confirm.opus'),
 '-filter_complex',flt,'-map','0:v','-map','[out]','-c:v','copy','-c:a','aac','-b:a','144k',
 '-t',str(seconds),'-movflags','+faststart',str(out)],check=True)
