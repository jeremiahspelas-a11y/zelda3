#!/usr/bin/env python3
"""Verify the rendered transport and actual visible beats, not only constants."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

art=Path(sys.argv[1])
movie=art/'reveal/title-opening.mp4'

def run(*args):
 return subprocess.check_output(args)

probe=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-of','json',str(movie)))
video,audio=probe['streams']
assert (video['width'],video['height'],video['r_frame_rate'],video['nb_frames'])==(1920,1080,'30/1','660')
assert (video['codec_name'],video['pix_fmt'],audio['codec_name'])==('h264','yuv420p','aac')
assert abs(float(probe['format']['duration'])-22)<0.035

def frame(seconds):
 b=run('ffmpeg','-v','error','-ss',str(seconds),'-i',str(movie),'-frames:v','1',
       '-vf','scale=480:270','-c:v','rawvideo','-threads','1','-f','rawvideo','-pix_fmt','rgb24','-')
 return np.frombuffer(b,dtype='u1').reshape(270,480,3).astype('i2')

# Wide coordinates below are the actual frames sampled from the delivered MP4.
pre_join,post_join=frame(11.5667),frame(11.60)
assert np.mean(np.abs(pre_join-post_join))<.27,'Visible jump at the cut'
letters=frame(14.12)
assert letters[84:115,165:295,0].max()>182,'Letters should show before the sword'
assert letters[20:45,141:159,:].max()<22,'The sword should not be visible before its entrance'
landed=frame(15.96)
y,x=np.nonzero(landed[22:39,135:170,:].max(axis=2)>72)
assert y.size>35 and 147<x.mean()+135<154,'Sword axis drifted from the left leg of Z'
y,x=np.nonzero(landed[89:178,138:159,2]>105)
assert y.size>55,'Exposed blade should be visible beside the Z diagonal'
assert landed[55:77,20:100].mean()<6,'Landscape should still be black on the strike'
full=frame(20.40)
assert full[52:70,20:100,2].mean()>120
assert full[73:130,434:466].mean()>55
assert np.abs(full-frame(21.90)).mean()>0.05,'Final hold should retain moving water'

pcm=np.frombuffer(run('ffmpeg','-v','error','-i',str(movie),'-map','0:a','-ac','1','-ar','8000','-f','f32le','-'),dtype='f4')
rms=lambda a,b: np.std(pcm[round(a*8000):round(b*8000)])
html=(art/'reveal/index.html').read_text()
if 'title-opening.mp4?v=rom-cues1' in html:
 assert rms(.10,6.47)<.0004 and rms(6.70,7.65)>.02
 assert rms(15.2,17.2)>.03 and rms(20.1,21.5)>.02
 # De-mix track and test waveform correlation against the two original
 # one-shots at their expected offsets. The initial approved visual is unchanged.
 bank=art.parent/'connected-village/rom-audio'
 def mono(name):
  return np.frombuffer(run('ffmpeg','-v','error','-i',str(bank/name),'-ac','1','-ar','8000','-f','f32le','-'),dtype='f4')
 count=len(pcm)
 def layer(name,gain,offset):
  s=mono(name); r=np.zeros(count,dtype='f4'); delay=round(8000*offset); n=min(len(s),count-delay)
  r[delay:delay+n]=s[:n]*gain;return r
 score=layer('track-01.opus',.74,6.523)
 strike=layer('menu-confirm.opus',.75,15.78)
 slash=layer('sword-swish.opus',.82,15.697)
 def corr(a,b,lo,hi):
  x=slice(round(8000*lo),round(8000*hi));return np.corrcoef(a[x],b[x])[0,1]
 assert corr(pcm-score-slash,strike,15.81,16.23)>.84,'Native contact cue missing or off time'
 assert corr(pcm-score-strike,slash,15.72,15.91)>.77,'Original swoosh missing before strike'
else:
 assert rms(.10,2.22)<.0004 and rms(2.35,3.25)>.02
 assert rms(15.2,17.2)>.03 and rms(19.2,21.9)<.0004
 assert 'title-opening.mp4?v=side-sword22' in html
assert 'data-time="15.96"' in html and 'href="/title-art/files/"' in html
print('Verified 22 seconds, preserved picture, and timed native soundtrack.')
