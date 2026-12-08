"""Capture native chest receipt and dry pit entrance/landing sounds from the USA ROM."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
import numpy as np
from extract import decode, here, RATE, SHA

EFFECTS = {
    'dungeon.treasure.receipt': ('treasure-receipt', 3, 0x0f),
    'dungeon.treasure.heartpiece': ('treasure-heartpiece', 3, 0x2d),
    'entrance.pit.fall': ('entrance-pit-fall', 3, 0x1f),
    'entrance.pit.land': ('entrance-pit-land', 2, 0x21),
}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ('rom', 'zelda3', 'output'):
        p.add_argument(arg, type=Path)
    a = p.parse_args()
    out, src = a.output.resolve(), a.zelda3.resolve()
    out.mkdir(parents=True, exist_ok=True)
    _, banks = decode(a.rom.read_bytes())
    with tempfile.TemporaryDirectory() as d:
        w = Path(d)
        binary, ram, pcm = w/'capture', w/'ram', w/'fx.pcm'
        subprocess.run(['cc', '-O3', '-I', str(src), str(here/'capture.c'),
                        *(str(src/'snes'/f'{x}.c') for x in ('apu','spc','dsp')),
                        '-o', str(binary)], check=True)
        mem, entry = banks['overworld']
        ram.write_bytes(mem)
        cues = {}
        for key, (stem, port, command) in EFFECTS.items():
            subprocess.run([str(binary), str(ram), f'{entry:x}', str(command),
                            '4', str(pcm), str(w/'trace'), str(port)], check=True)
            samples = np.fromfile(pcm, dtype='<i2').reshape(-1, 2)
            active = np.flatnonzero(np.max(np.abs(samples.astype(np.int32)), axis=1) > 35)
            assert len(active) > 45 and active[-1] < RATE*3, (key, len(active))
            lo, hi = max(0, int(active[0])-RATE//160), min(len(samples), int(active[-1])+RATE//12)
            data, file = samples[lo:hi].tobytes(), stem+'.opus'
            subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 's16le',
                            '-ar', str(RATE), '-ac', '2', '-i', '-', '-c:a', 'libopus',
                            '-b:a', '52k', str(out/file)], input=data, check=True)
            cues[key] = {'file':file, 'apuPort':port, 'command':command, 'seconds':(hi-lo)/RATE,
                         'pcmSha256':hashlib.sha256(data).hexdigest()}
    assert len({v['pcmSha256'] for v in cues.values()}) == len(cues)
    (out/'treasure-entry-effects.json').write_text(json.dumps({'romSha1':SHA,'cues':cues},
                                                              separators=(',', ':'))+'\n')
    print({k:(v['apuPort'], v['command'], v['seconds']) for k,v in cues.items()})

if __name__ == '__main__':
    main()
