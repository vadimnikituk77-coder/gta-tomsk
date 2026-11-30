#!/usr/bin/env python3
"""Structural and cross-file validation for GTA: TOMSK GBMP/GBST assets."""
import json, struct, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def chunks(path,signature):
 b=path.read_bytes(); assert b[:4]==signature.encode() and len(b)>=6
 version=struct.unpack_from('<H',b,4)[0]; out={}; pos=6
 while pos<len(b):
  assert pos+8<=len(b), 'truncated chunk header'
  tag=b[pos:pos+4].decode('ascii'); n=struct.unpack_from('<I',b,pos+4)[0]; pos+=8
  assert pos+n<=len(b), f'truncated {tag}'
  out[tag]=b[pos:pos+n]; pos+=n
 assert pos==len(b); return version,out,b
v,sty,raw=chunks(ROOT/'prototype/tomsk_custom.sty','GBST'); assert v==500
for key in ('TILE','PPAL','PALX','PALB','SPRX','SPRG','SPRB','CARI'): assert key in sty,key
ntiles=len(sty['TILE'])//4096; assert len(sty['TILE'])==ntiles*4096 and ntiles==64
assert len(sty['PPAL'])==65536 and len(sty['PALX'])==32768 and len(sty['PALB'])==16
assert len(sty['SPRX'])%8==0 and len(sty['SPRX'])//8==992
banks=struct.unpack('<4H',sty['SPRB']); assert banks==(77,316,546,53) and sum(banks)==992
for i in range(992):
 ptr,w,h,_=struct.unpack_from('<IBBH',sty['SPRX'],i*8)
 assert w and h and ptr+(h-1)*256+w<=len(sty['SPRG']), f'bad sprite {i}'
assert len(sty['CARI'])%15==0
v2,gmp,rawg=chunks(ROOT/'prototype/tomsk.gmp','GBMP'); assert v2==500 and 'DMAP' in gmp
m=json.loads((ROOT/'prototype/tomsk-gmp-manifest.json').read_text()); assert m['map_size']==[256,256,8]
dmap=gmp['DMAP']; pos=256*256*4; words=struct.unpack_from('<I',dmap,pos)[0]; pos+=4+words*4
nblocks=struct.unpack_from('<I',dmap,pos)[0]; pos+=4; refs=set()
for _ in range(nblocks):
 faces=struct.unpack_from('<5H',dmap,pos); pos+=12
 refs.update(face & 1023 for face in faces if (face & 1023)!=0)
assert pos==len(dmap), 'unexpected DMAP block table tail'
assert refs and max(refs)<ntiles, f'GMP references absent tile ids {sorted(refs)}'
assert refs=={1,2,3,4,5,6}, refs
print(json.dumps({'status':'PASS','style_bytes':len(raw),'map_bytes':len(rawg),'tiles':ntiles,'sprites':992,'sprite_banks':banks,'car_records':len(sty['CARI'])//15,'gmp_referenced_tile_ids':sorted(refs),'style_sha256':hashlib.sha256(raw).hexdigest(),'map_sha256':hashlib.sha256(rawg).hexdigest()},indent=2))
