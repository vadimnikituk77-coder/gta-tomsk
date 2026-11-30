#!/usr/bin/env python3
"""Generate an original GTA2 GBST style for GTA: TOMSK (no Rockstar assets)."""
from __future__ import annotations
import argparse, hashlib, json, struct
from pathlib import Path
from PIL import Image, ImageDraw

N=64; S=64
# Palette index 0 is transparent; all visible pixels use indices 1..255.
COLORS=[(0,0,0,0),(31,34,38,255),(43,47,51,255),(56,60,64,255),(73,78,82,255),
 (96,101,103,255),(125,127,122,255),(158,158,148,255),(190,188,174,255),
 (218,211,190,255),(34,58,43,255),(48,82,52,255),(67,105,61,255),(90,128,70,255),
 (118,145,82,255),(147,155,94,255),(32,55,77,255),(43,77,102,255),(57,101,128,255),
 (78,127,151,255),(113,151,164,255),(79,49,38,255),(103,62,43,255),(128,78,51,255),
 (153,98,65,255),(177,126,86,255),(198,151,108,255),(205,190,157,255),
 (150,146,128,255),(113,111,101,255),(87,87,82,255),(232,220,184,255),
 (186,55,43,255),(212,82,57,255),(232,142,72,255),(225,185,108,255),
 (75,83,91,255),(91,102,111,255),(109,119,124,255),(135,142,143,255)]
# deterministic palette expansion to 256 entries
while len(COLORS)<256:
 i=len(COLORS); base=COLORS[1+(i*7)% (len(COLORS)-1)]; COLORS.append(base)

def base_tile(c): return Image.new('P',(S,S),c)
def pix(img,x,y,c):
 if 0<=x<S and 0<=y<S: img.putpixel((x,y),c)
def tile(i):
 im=base_tile(1); d=ImageDraw.Draw(im)
 if i==0:
  return base_tile(0)
 if i in (1,2,7,8,9,10,11,12):
  im=base_tile(2 if i!=1 else 4); d=ImageDraw.Draw(im)
  # fine asphalt/concrete grain
  for y in range(3,62,7):
   for x in range((y*3)%9,62,13): pix(im,x,y,3+(x+y)%3)
  if i==2: # road lane dashes
   d.rectangle((30,3,33,13),fill=31); d.rectangle((30,25,33,39),fill=31); d.rectangle((30,51,33,61),fill=31)
  if i==7: # sidewalk with curb edge
   d.rectangle((0,0,63,5),fill=7); d.line((0,6,63,6),fill=8,width=2)
   for x in range(0,64,16): d.line((x,8,x,63),fill=6,width=1)
  if i==8: # crosswalk
   for x in range(4,64,12): d.rectangle((x,4,x+5,59),fill=31)
  if i==9: # manhole
   d.ellipse((17,17,46,46),fill=29,outline=8,width=3); d.ellipse((22,22,41,41),outline=6,width=2)
  if i==10: # parking bay markings
   d.line((5,5,5,59),fill=31,width=2); d.line((58,5,58,59),fill=31,width=2); d.line((5,5,58,5),fill=31,width=2)
  if i==11: # brick paved plaza
   for y in range(0,64,12):
    d.line((0,y,63,y),fill=6,width=1)
    off=0 if (y//12)%2==0 else 16
    for x in range(off,64,32): d.line((x,y,x,y+12),fill=6,width=1)
  if i==12: # concrete slabs
   for x in range(0,64,16): d.line((x,0,x,63),fill=6,width=1)
   for y in range(0,64,16): d.line((0,y,63,y),fill=6,width=1)
 elif i in (3,13,14,15):
  im=base_tile(11); d=ImageDraw.Draw(im)
  for y in range(2,64,8):
   for x in range((y*5)%11,64,9): pix(im,x,y,12+(x+y)%4)
  if i==13: # grass/dirt edge
   d.line((0,61,63,61),fill=9,width=3)
  if i==14: # shrub patches
   for x,y in [(12,15),(40,22),(25,48)]: d.ellipse((x-7,y-5,x+7,y+5),fill=13,outline=10)
  if i==15: # snowy ground
   for y in range(5,64,12): d.line((0,y,63,y),fill=9,width=1)
 elif i==6:
  im=base_tile(17); d=ImageDraw.Draw(im)
  for y in range(4,64,10):
   x=(y*7)%24; d.line((x,y,x+18,y),fill=19,width=2); d.line((x+24,y+3,x+38,y+3),fill=18,width=1)
 elif i in (4,5,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39):
  wallcols={4:22,5:25,16:36,17:37,18:28,19:29,20:30,21:23,22:24,23:26,24:27,25:22,26:25,27:8,28:7,29:6,30:5,31:9,32:33,33:34,34:35,35:23,36:36,37:37,38:38,39:39}
  c=wallcols.get(i,22); im=base_tile(c); d=ImageDraw.Draw(im)
  # masonry courses and windows / roof machinery
  if i in (4,16,17,18,19,20,21,22,23,24,25,26):
   for y in range(0,64,12):
    d.line((0,y,63,y),fill=max(1,c-2),width=1)
    off=0 if (y//12)%2==0 else 16
    for x in range(off,64,32): d.line((x,y,x,y+12),fill=max(1,c-2),width=1)
  if i in (5,27,28,29,30,31,32,33,34,35,36,37,38,39):
   d.rectangle((3,3,60,60),outline=max(1,c-2),width=2)
   d.rectangle((9,9,54,54),outline=min(255,c+2),width=1)
   for x in range(15,55,16): d.rectangle((x,15,x+5,22),fill=36 if c<30 else 3)
   if i%3==0: d.rectangle((25,28,39,39),fill=3)
 elif i==40: # wooden Tomsk facade
  im=base_tile(22); d=ImageDraw.Draw(im)
  for y in range(0,64,8): d.line((0,y,63,y),fill=24,width=2)
  d.rectangle((9,12,25,35),fill=36,outline=31,width=2); d.rectangle((38,12,54,35),fill=36,outline=31,width=2)
  d.rectangle((5,4,58,9),fill=25); d.rectangle((5,38,58,43),fill=25)
 elif i==41: # ornate wooden trim motif
  im=base_tile(24); d=ImageDraw.Draw(im)
  d.rectangle((5,5,58,58),outline=31,width=3); d.rectangle((12,12,51,51),outline=26,width=2)
  d.polygon([(31,2),(39,12),(31,22),(23,12)],fill=34); d.ellipse((25,25,38,38),fill=35,outline=31,width=2)
 elif i==42: # rooftop HVAC
  im=base_tile(28); d=ImageDraw.Draw(im); d.rectangle((8,8,55,55),fill=29,outline=7,width=3)
  d.rectangle((15,15,28,28),fill=36,outline=31,width=2); d.rectangle((35,15,48,28),fill=36,outline=31,width=2)
  d.line((15,39,48,39),fill=6,width=3); d.line((15,46,48,46),fill=6,width=2)
 elif i==43: # water bank
  im=base_tile(17); d=ImageDraw.Draw(im); d.rectangle((0,0,63,8),fill=8); d.line((0,10,63,10),fill=9,width=2)
  for y in range(18,64,12): d.line((4,y,25,y),fill=19,width=2)
 else:
  im=base_tile(4); d=ImageDraw.Draw(im)
 return im

def chunk(tag,data): return tag.encode('ascii')+struct.pack('<I',len(data))+data

def build(out):
 tiles=[tile(i) for i in range(N)]
 # GTA2 stores four 64×64 tiles per 256-pixel-wide row.
 atlas=Image.new('P',(256,((N+3)//4)*64),0)
 for i,im in enumerate(tiles): atlas.paste(im,((i%4)*64,(i//4)*64))
 tile_bytes=bytes(atlas.getdata())
 # PALX is a virtual-to-physical palette lookup; 64 physical palettes in PPAL.
 palx=struct.pack('<16384H',*([0]*16384))
 ppal=bytearray(65536)
 for physical in range(64):
  for color,(r,g,b,a) in enumerate(COLORS):
   off=(physical+color*64)*4
   ppal[off:off+4]=bytes((b,g,r,a))
 # Eight documented palette-base counters: tile, sprite, car, ped, code-object,
 # map-object, user, font. All custom sprite banks start at palette zero.
 palb=struct.pack('<8H',0,0,0,0,0,0,0,0)
 # SPRB bank sizes: cars 77, pedestrians 316, code objects 546, map objects 53.
 sprb=struct.pack('<4H',77,316,546,53)
 # 992 synthetic sprite slots, enough for the retail player/civilian index space.
 # Sprite 0 is a 32×64 red top-down car, stored after the 8×8 sprite grid.
 sprite_w,sprite_h=256,312
 graphics=Image.new('P',(sprite_w,sprite_h),0)
 car=Image.new('P',(32,64),0); d=ImageDraw.Draw(car)
 d.rounded_rectangle((4,2,27,61),radius=6,fill=33,outline=31,width=2)
 d.rectangle((7,13,24,24),fill=36,outline=31,width=1)
 d.rectangle((7,39,24,50),fill=36,outline=31,width=1)
 d.rectangle((2,12,5,23),fill=30); d.rectangle((26,12,29,23),fill=30)
 d.rectangle((2,42,5,53),fill=30); d.rectangle((26,42,29,53),fill=30)
 d.rectangle((10,4,21,8),fill=35); d.rectangle((10,56,21,60),fill=35)
 graphics.paste(car,(0,248))
 index=bytearray()
 for sprite_id in range(992):
  if sprite_id==0:
   ptr,w,h=248*256,32,64
  else:
   slot=sprite_id-1; x=(slot%32)*8; y=(slot//32)*8; ptr=y*256+x; w=h=8
   icon=Image.new('P',(8,8),0); q=ImageDraw.Draw(icon)
   # compact original pixel-art silhouettes: pedestrians, signs, props, effects.
   if sprite_id%5==0:
    q.rectangle((3,1,4,3),fill=35); q.rectangle((2,4,5,6),fill=22); q.point((1,7),fill=31); q.point((6,7),fill=31)
   elif sprite_id%5==1:
    q.rectangle((1,2,6,6),fill=33); q.rectangle((2,1,5,2),fill=35); q.point((1,6),fill=31); q.point((6,6),fill=31)
   elif sprite_id%5==2:
    q.rectangle((1,1,6,6),fill=24,outline=31); q.line((2,3,5,3),fill=9)
   elif sprite_id%5==3:
    q.ellipse((1,1,6,6),fill=13,outline=14); q.point((3,3),fill=9)
   else:
    q.rectangle((1,1,6,6),fill=36,outline=31); q.line((2,2,5,5),fill=9)
   graphics.paste(icon,(x,y))
  index += struct.pack('<IBBH',ptr,w,h,0)
 # CARI records use the runtime's 14-byte header + door-count byte.
 def car_record(model,sprite,width,height,passengers,flags=0):
  return bytes((model,sprite,width,height,0,passengers,255,1,0,0,0,0,flags,0,0))
 cari=car_record(0,1,32,64,2)+car_record(12,0,32,64,4,2)
 data=b'GBST'+struct.pack('<H',500)+chunk('PALX',palx)+chunk('PPAL',bytes(ppal))+chunk('PALB',palb)+chunk('TILE',tile_bytes)+chunk('SPRX',bytes(index))+chunk('SPRG',bytes(graphics.getdata()))+chunk('SPRB',sprb)+chunk('CARI',cari)
 Path(out).parent.mkdir(parents=True,exist_ok=True); Path(out).write_bytes(data)
 # Tile contact sheet and a separate sprite-bank preview.
 sheet=Image.new('RGB',(8*96,8*112),(32,32,32)); d=ImageDraw.Draw(sheet)
 for i,im in enumerate(tiles):
  x=(i%8)*96; y=(i//8)*112; sheet.paste(im.convert('RGB').resize((88,88),Image.Resampling.NEAREST),(x+4,y+2)); d.text((x+4,y+92),f'{i:02d}',fill='white')
 preview=Path(out).with_suffix('.png'); sheet.save(preview)
 report={'format':'GBST v500','tile_count':N,'tile_size':[64,64],'tile_atlas':[256,((N+3)//4)*64],'sprite_count':992,'sprite_banks':{'cars':77,'pedestrians':316,'code_objects':546,'map_objects':53},'sprite_atlas':[256,312],'car_records':2,'chunks':['PALX','PPAL','PALB','TILE','SPRX','SPRG','SPRB','CARI'],'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'preview':str(preview),'original_assets_used':False,'notes':['All tiles and sprite placeholders are original generated pixel art.','Synthetic sprites are structural placeholders, not authentic GTA2 pedestrian/car artwork.','RGEN and SCR mission data are not included.']}
 Path(out).with_suffix('.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
 return report
if __name__=='__main__':
 ap=argparse.ArgumentParser(); ap.add_argument('--output',default='prototype/tomsk_custom.sty'); a=ap.parse_args(); print(json.dumps(build(a.output),indent=2))
