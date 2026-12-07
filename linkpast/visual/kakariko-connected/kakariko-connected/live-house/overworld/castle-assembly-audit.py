#!/usr/bin/env python3
"""Read-only: check Castle registration against local ROM evidence and built preview."""
import json
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'kak-source/assets'
BUILD = ROOT / 'kakariko-reference/private-site/dist/connected-village'


def yaml_asset(kind, number):
    return yaml.safe_load((SOURCE / kind / f'{kind}-{number}.yaml').read_text())


def exactly(rows, predicate):
    found = [r for r in rows if predicate(r)]
    assert len(found) == 1, found
    return found[0]


over = yaml_asset('overworld', 27)
sanctuary_over = yaml_asset('overworld', 19)
sewers_over = yaml_asset('overworld', 20)
rooms = {n: yaml_asset('dungeon', n) for n in (17, 18, 81, 85, 96, 97, 98, 128, 224)}
atlas = json.loads((BUILD / 'world/overworld-light.json').read_text())
castle_screens = [s['id'] for s in atlas['screens'] if s['owner'] == 27]
assert castle_screens == [27, 28, 35, 36]
html = (BUILD / 'index.html').read_text()
world = json.loads(re.search(r'^const WIDE_LIGHT=(.*);$', html, flags=re.M)[1])
built = json.loads(re.search(r'^const CASTLE_ROOM_DATA=(.*);$', html, flags=re.M)[1])
working = {p['id']: p['room'] for p in built['portals']}
assert {4: 97, 50: 85}.items() <= working.items()

# Entrance IDs, exterior local tiles, destination room, entrance floor and spawn.
expected = [(3, (18, 2), 96, 0, (376, 472)),
            (4, (31, 15), 97, 0, (248, 448)),
            (5, (44, 2), 98, 0, (120, 472)),
            (36, (31, 5), 224, 1, (120, 472)),
            (50, (44, 13), 85, -1, (120, 472)),
            (125, (56, 10), 85, -1, (415, 150))]
rows = []
for eid, local, room, floor, spawn in expected:
    source = exactly(over['Holes' if eid == 125 else 'Entrances'], lambda a: a['entrance_id'] == eid)
    target = exactly(rooms[room]['Entrances'], lambda a: a['entrance_index'] == eid)
    assert tuple(source[k] for k in ('x', 'y')) == local
    assert target['floor'] == floor and tuple(target['player_xy']) == spawn
    if eid != 125:
        ret = exactly(over['Exits'], lambda a: a['room'] == room)
        assert ret['index'] == {3: 2, 4: 3, 5: 4, 36: 37, 50: 51}[eid]
    rows.append(dict(entry=eid, room=room, floor=floor, source=local,
                     world=(64.5 + local[0], -31.5 + local[1]), spawn=spawn,
                     implementation='linked' if working.get(eid) == room else 'native anchor only'))

for eid, room in ((2, 18), (129, 17)):
    exactly(sewers_over['Holes'] if eid == 129 else sanctuary_over['Entrances'], lambda a: a['entrance_id'] == eid)
    exactly(rooms[room]['Entrances'], lambda a: a['entrance_index'] == eid)

# The ROM reciprocates boundary slots (E=dir3/pos10 and W=dir2/pos4).
# The pair proves the shared shell interface, not shutter/key progression.
for left, right in ((96, 97), (97, 98)):
    def door_types(room, direction, pos):
        return sorted(d['type'] for d in rooms[room]['Layer3.doors']
                      if d['dir'] == direction and d['pos'] == pos)
    assert door_types(left, 3, 10) == ([22, 64] if left == 96 else [2, 22])
    assert door_types(right, 2, 4) == ([2, 22] if right == 97 else [22, 64])

# These are independently supported explicit stair/object pairs, not
# speculative links from unused destination slots.
assert rooms[97]['Header']['stair0_dest'] == [81, 2]
assert rooms[81]['Header']['stair0_dest'][0] == 97
assert any('Staircase going Up(Up)' in a['n'] for a in rooms[97]['Layer1'])
assert any('Staircase Going Down (Lower)' in a['n'] for a in rooms[81]['Layer1'] + rooms[81]['Layer2'])
assert exactly(rooms[81]['Entrances'], lambda a: a['entrance_index'] == 116)['floor'] == -1
assert exactly(rooms[81]['StartingPoints'], lambda a: a['associated_entrance_index'] == 4)['floor'] == 1
assert exactly(rooms[128]['Entrances'], lambda a: a['entrance_index'] == 115)['floor'] == -1
for key, val in (('x', 96), ('room', 97), ('floor', 0)):
    assert world['masonry']['lower'][key] == val

print(json.dumps(dict(owner=27, screens=castle_screens, portals=rows,
                      pairedWingDoors=[[96, 97], [97, 98]], hallThroneStair=[97, 81],
                      offsiteSanctuaryOwner=19, offsiteSewersHoleOwner=20), indent=2))
