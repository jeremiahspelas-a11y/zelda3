"""Produce private, lossless opening-reference metadata from a verified local ROM."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

ROOM = 0x104
UNCLE = 0x73
MESSAGES = (0x1f, 0x0d, 0x0e)

def room_objects(rom, room):
    addr = 0x890001 + rom.get_word(0x89d62e + room * 2)
    result = []
    for _ in range(256):
        y = rom.get_byte(addr)
        if y == 0xff:
            return result
        x, kind = rom.get_byte(addr+1), rom.get_byte(addr+2)
        result.append({'type': kind, 'tile16': [x & 31, y & 31],
                       'layer': y >> 7, 'encoded': [y, x, kind]})
        addr += 3
    raise ValueError(f'Unterminated sprite list for room {room}')

def table(text, name):
    match = re.search(r'\b' + name + r'\[\d+\]\s*=\s*\{([\d,\s-]+)\};', text)
    if not match:
        raise ValueError(f'Missing source table {name}')
    return [int(value) for value in match[1].split(',') if value.strip()]

def extract(repo, rom_path):
    sha1 = hashlib.sha1(rom_path.read_bytes()).hexdigest()
    if sha1 != '6d4f10a8b10e10dbe624cb23cf03b88bb8252973':
        raise ValueError('Expected the verified US ROM')
    sys.path.insert(0, str(repo / 'assets'))
    try:
        import util
        from text_compression import decode_strings_generic
        rom = util.load_rom(str(rom_path))
        strings = decode_strings_generic(rom.get_byte, rom.language)
        actors = room_objects(rom, ROOM)
    finally:
        sys.path.pop(0)
    uncle = next(o for o in actors if o['type'] == UNCLE)
    sprite = (repo/'src/sprite_main.c').read_text()
    message = (repo/'src/messaging.c').read_text()
    delays = table(sprite, 'kUncle_LeaveHouse_Delay')
    dirs = table(sprite, 'kUncle_LeaveHouse_Dir')
    vx = table(sprite, 'kUncle_LeaveHouse_Xvel')
    vy = table(sprite, 'kUncle_LeaveHouse_Yvel')
    steps = [{'frames': delay, 'facing': facing,
              'velocity16': [vx[d],vy[d]],
              'deltaPx': [vx[d]*delay/16,vy[d]*delay/16]}
             for d, facing, delay in zip(dirs, ('west','south'), delays)]
    wait = table(message, 'kText_WaitDurations')
    def tokens(n):
        return [{'command': value[1:-1]} if value.startswith('[') and value.endswith(']')
                else {'text':value} for value in re.findall(r'\[[^\]]+\]|[^\[\]]+',strings[n][0])]
    data = {
        'rom_sha1': sha1, 'house_room': ROOM, 'uncle': uncle,
        'sleep_start_engine_xy': [0x940,0x215a],
        'awake_engine_xy': [0x940,0x2157],
        'uncle_departure': {'firstLegYAdjustPx': -2, 'steps': steps},
        'text_wait_frames_by_argument': wait, 'music_cue':3,
        'messages': {f'{n:02x}': tokens(n) for n in MESSAGES},
    }
    assert uncle['tile16'] == [26,23] and len(actors) == 1
    assert sum(t['frames'] for t in steps)==288
    assert steps[0]['deltaPx']==[-48,0] and steps[1]['deltaPx']==[0,168]
    commands=[t['command'] for t in data['messages']['1f'] if 'command' in t]
    assert commands[:2]==['Window 02','Speed 03'] and 'Wait 01' in commands
    assert commands.count('Waitkey')==5 and wait[1]==63
    return data

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('repo', type=Path)
    parser.add_argument('rom', type=Path)
    parser.add_argument('private_output', type=Path)
    args=parser.parse_args()
    data=extract(args.repo.resolve(),args.rom.resolve())
    args.private_output.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    print('Verified ROM spawn, departure vectors and original dialogue controls.')
