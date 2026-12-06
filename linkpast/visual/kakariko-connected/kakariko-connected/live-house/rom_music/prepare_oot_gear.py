#!/usr/bin/env python3
"""Pin catalogued OoT gear effects for private playback (not a ROM extraction)."""
from pathlib import Path
from urllib.request import urlopen
import argparse
import hashlib
import io
import json
import wave

CATALOG = "https://noproblo.dayjo.org/zeldasounds/oot/"
SFX_TABLE = "https://github.com/zeldaret/oot/blob/main/include/tables/sfx/itembank_table.h"
# key, catalogue file, bank ID, decompilation name, pinned WAV hash
GEAR = [
    ('sword.draw', 'OOT_Sword_Draw.wav', 0x1803, 'NA_SE_IT_SWORD_PICKOUT', 'f22c6e1d71393bb03202629e95a31c2228640ff5e85af7c01dff23a6339f6b9d'),
    ('sword.stow', 'OOT_Sword_Away.wav', 0x1802, 'NA_SE_IT_SWORD_PUTAWAY', 'b8bd73c41958779fb7af38a2934ac770f10e7585e6e5e38635077d46172ac9af'),
    ('shield.raise', 'OOT_Shield_Out1.wav', 0x181f, 'NA_SE_IT_SHIELD_POSTURE', 'ed3de713cf9c7fb92fac1cb26f72d76c81bad270d4481e97b707be64aaeef272'),
    ('shield.lower', 'OOT_Shield_In.wav', 0x1826, 'NA_SE_IT_SHIELD_REMOVE', '0b0cbb4998b5b9dd231d90b34a8fbe20ef30ced054c8167394136c19ef0be482'),
]


def verify_wav(cue, raw):
    key, name, command, symbol, digest = cue
    assert hashlib.sha256(raw).hexdigest() == digest, f"Unexpected payload at {name}"
    with wave.open(io.BytesIO(raw), 'rb') as w:
        assert w.getcomptype() == 'NONE' and w.getnchannels() == 1
        assert w.getsampwidth() == 2 and w.getframerate() in (22050, 32000)
        length = w.getnframes() / w.getframerate()
    assert .2 < length < .65
    return {
        'file': 'oot-' + key.replace('.', '-') + '.wav',
        'game': 'Ocarina of Time (N64)',
        'command': command, 'symbol': symbol,
        'seconds': round(length, 6), 'wavSha256': digest,
        'source': CATALOG + name,
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path)
    p.add_argument('--local-catalog-wavs', type=Path)
    a = p.parse_args()
    a.output.mkdir(parents=True, exist_ok=True)
    cues = {}
    for cue in GEAR:
        key, name, *_ = cue
        if a.local_catalog_wavs:
            raw = (a.local_catalog_wavs / name).read_bytes()
        else:
            with urlopen(CATALOG + name, timeout=30) as f:
                raw = f.read(100_000)
        info = verify_wav(cue, raw)
        (a.output / info['file']).write_bytes(raw)
        cues[key] = info
    (a.output / 'manifest.json').write_text(json.dumps(
        {'catalog': CATALOG, 'commandReference': SFX_TABLE, 'cues': cues},
        separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
