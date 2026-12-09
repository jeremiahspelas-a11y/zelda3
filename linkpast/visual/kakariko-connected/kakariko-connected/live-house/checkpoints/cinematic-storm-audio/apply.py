"""Update only the opening audio harness and weather event clock. No deployment."""
from pathlib import Path
import argparse

HERE=Path(__file__).resolve().parent

def one(s,a,b):
    assert s.count(a)==1,(a[:140],s.count(a))
    return s.replace(a,b,1)

def storm_js(s):
    if 'function makeStormTimeline(' in s:return s
    s=one(s,' function makeSeeds(', (HERE/'organic-timeline.js').read_text()+' function makeSeeds(')
    return one(s,'{stormBeat,makeSeeds,createRain}','{stormBeat,makeStormTimeline,makeSeeds,createRain}')

def index(s):
    if 'window.startOpeningAudio=' in s:return s
    s=one(s,' let filmLens=null,openingStormBeat=null;',
          ' let filmLens=null,openingStormBeat=null,organicOpeningWeather=null;')
    s=one(s,'  // Port 2 command 54 on native frame 36 of every 256, outdoors only.',
          '  // Native thunder sample, bound to an organic outdoor lighting event.')
    s=one(s,'  openingStormBeat=globalThis.LightWorldStorm?.stormBeat(clock,outside,!!gentlerStorm?.matches)??null;',
          '''  organicOpeningWeather??=globalThis.LightWorldStorm?.makeStormTimeline?.();
  openingStormBeat=organicOpeningWeather?.(clock,outside,!!gentlerStorm?.matches)
   ??globalThis.LightWorldStorm?.stormBeat(clock,outside,!!gentlerStorm?.matches)??null;''')
    s=one(s,' async function audioReady(tryResume=true){',
          ''' let openingRainSoundAt=null;
 async function audioReady(tryResume=true){''')
    s=one(s,'storm=makeRomStorm(audio,bytes,conn.rainAudible);',
          'storm=makeRomStorm(audio,bytes,()=>{openingRainSoundAt=performance.now();conn.rainAudible();});')
    s=one(s,''' document.addEventListener('rom-storm-cue',e=>{
  if(e.detail==='start'){
   // Try immediately but don't tie startup or Continue to autoplay permission.
   void audioReady(false).then(async ok=>{
    if(!ok)return;
    if(audio.state!=='running')await audio.resume();
    storm?.update({...conn.stormAudioState(),enabled:fxEnabled});
    if(armed&&!player?.status().enabled)void start();
   }).catch(()=>{});
  }else if(e.detail==='music-state')markCue(false);else storm?.play(e.detail?.name??e.detail,e.detail?.delay??0);
 });''',
          ''' function kickOpeningAudio(){
  // audioReady() calls AudioContext.resume before its first await. Run the
  // gesture path itself in the trusted click, not from a Timer or callback.
  void audioReady().then(ok=>{
   if(!ok||audio?.state!=='running')return;
   storm?.update({...conn.stormAudioState(),enabled:fxEnabled});
   if(armed&&!player?.status().enabled)void start();
  }).catch(()=>{});
 }
 window.startOpeningAudio=e=>{
  if(!e?.isTrusted)return false;
  kickOpeningAudio();return true;
 };
 window.openingAudioStatus=()=>({
  effectsEnabled:fxEnabled, contextRunning:audio?.state==='running',
  rainStartedAt:openingRainSoundAt
 });
 document.addEventListener('rom-storm-cue',e=>{
  // Try autoplay where the browser allows it, let the Start click retry where
  // it does not. A pending resume is never used as a progression gate.
  if(e.detail==='start')kickOpeningAudio();
  else if(e.detail==='music-state')markCue(false);
  else storm?.play(e.detail?.name??e.detail,e.detail?.delay??0);
 });''')
    return s

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('input_index',type=Path)
    ap.add_argument('input_storm_js',type=Path)
    ap.add_argument('output_dir',type=Path)
    a=ap.parse_args()
    a.output_dir.mkdir(parents=True,exist_ok=True)
    (a.output_dir/'index.html').write_text(index(a.input_index.read_text()))
    (a.output_dir/'opening-storm.js').write_text(storm_js(a.input_storm_js.read_text()))

if __name__=='__main__':main()
