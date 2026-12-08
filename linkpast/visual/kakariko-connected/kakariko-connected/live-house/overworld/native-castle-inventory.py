#!/usr/bin/env python3
"""Print the selected ROM placements; no ROM or sprite images are written."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('rom',type=Path)
p.add_argument('decomp',type=Path)
args=p.parse_args()
sys.path.insert(0,str(args.decomp.resolve()/'assets'))
import util, extract_resources as er, tables
import yaml

util.load_rom(str(args.rom.resolve()))
room_ids=[85,96,97,98,80,81,82,19,35,260]
source=(args.decomp/'src/dungeon.c').read_text()
doors=[
 [int(v,16) for v in re.search(r'kDoorPositionToTilemapOffs_'+d+r'\[\] = \{([^}]+)\}',source).group(1).split(',') if v.strip()]
 for d in ['Up','Down','Left','Right']
]
def door(raw):
 kind,pos,d=(raw[n] for n in ('type','pos','dir'))
 offset=doors[d][pos]
 tx,ty=(offset//2)%64,(offset//2)//64
 return {'type':kind,'side':'NSWE'[d],'position':pos,'nativeWordOffset':offset,'tile':[tx,ty],'pixelTopLeft':[tx*8,ty*8]}
def raw_sprites(i):
 start=0x890000|er.get_word(0x89D62E+i*2)
 records=[]
 for address in range(start+1, start+100, 3):
  y=er.get_byte(address)
  if y==0xff:
   break
  x,t=er.get_byte(address+1),er.get_byte(address+2)
  if t==0xe4 and y in (0xfd,0xfe):
   records[-1]['enemyDropKey' if y==0xfe else 'enemyDropBigKey']=True
   continue
  overlord=t!=0xe4 and x>=0xe0
  records.append({'nativeAddress':f'{address:06X}','rawYXType':[y,x,t],
    'name':tables.kSpriteNames[t+(0x100 if overlord else 0)],
    'subtype':0 if overlord else (x>>5)|((y&0x60)>>2),
    'floor':'lower' if y&0x80 else 'upper',
    'nativeLocalPx':[(x<<4)&0x1ff,(y<<4)&0x1ff]})
 return records
def chest_table(i):
 result=[]
 for j in range(168):
  address=0x81e96e+3*j
  r=er.get_word(address)
  if (r&0x7fff)==i:
   result.append({'nativeAddress':f'{address:06X}','item':er.get_byte(address+2),'bigKey':bool(r&0x8000)})
 return result
def secrets(i):
 start=0x810000|er.get_word(0x81DB69+i*2)
 result=[]
 for j in range(16):
  address=start+j*3
  packed=er.get_word(address)
  if packed==0xffff: break
  n=er.get_byte(address+2)
  result.append({'nativeAddress':f'{address:06X}','tile':[(packed//2)%64,(packed//2)//64],'code':n,'name':tables.kSecretNames[n]})
 return result
def placements(i):
 r=yaml.safe_load(er.print_room(i))
 layer_objs=[{'layer':n,**o,'pixelTopLeft':[o['x']*8,o['y']*8]} for n in ('Layer1','Layer2','Layer3') for o in r[n] if any(name in o['n'] for name in ('Pot','Chest','Stair'))]
 return {'sprites':raw_sprites(i),'objects':layer_objs,'chestRewards':chest_table(i),
         'potSecrets':secrets(i),'doors':[door(o) for o in r.get('Layer3.doors',[])],
         'entrances':[{k:x[k] for k in ('entrance_index','name','player_xy','plane','floor')} for x in (r.get('Entrances') or [])],
         'nativeTransitionHeader':{k:v for k,v in r['Header'].items() if k.startswith(('stair','hole'))}}
print(json.dumps({'romSha1':hashlib.sha1(args.rom.read_bytes()).hexdigest(),'units':{
 'sprites':'local 512px room origin; native positions are 16px starts, floor bit separate',
 'objects':'64 by 64 tile grid, 8px per tile; anchors are sprite object top-left; project physical base separately',
 'doors':'native draw anchor, not the physical shared plane; multiple records at same position may be visual door plus transition'
 },'rooms':{i:placements(i) for i in room_ids}},indent=2))
