#!/usr/bin/env python3
"""Extract a labeled tile atlas from a GTA2 PC GBST .STY file.

Requires Pillow: python -m pip install pillow
Does not modify or redistribute the supplied game asset.
"""
from __future__ import annotations
import argparse, csv, struct
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

def read_chunks(path):
    data=Path(path).read_bytes()
    if len(data)<6 or data[:4]!=b"GBST":
        raise ValueError("Not a PC GTA2 GBST style file")
    version=struct.unpack_from("<H",data,4)[0]
    pos=6; chunks={}
    while pos<len(data):
        if pos+8>len(data): raise ValueError("Truncated chunk header")
        name=data[pos:pos+4].decode("ascii"); size=struct.unpack_from("<I",data,pos+4)[0]
        pos+=8
        if pos+size>len(data): raise ValueError(f"Truncated {name} chunk")
        chunks[name]=data[pos:pos+size]
        pos+=size
    return version,chunks

def decode_tiles(chunks):
    for name in ("PALB","PALX","PPAL","TILE"):
        if name not in chunks: raise ValueError(f"Missing required {name} chunk")
    if len(chunks["PALB"])<16: raise ValueError("PALB chunk is too short")
    palb=struct.unpack_from("<8H",chunks["PALB"])
    tile_palette_base=0
    palx=chunks["PALX"]
    ppal=chunks["PPAL"]
    tile_data=chunks["TILE"]
    if len(palx)<32768: raise ValueError("PALX must contain 16384 uint16 entries")
    if len(ppal)%65536: raise ValueError("PPAL length must be a whole number of 64KB palette pages")
    if len(tile_data)%4096: raise ValueError("TILE length is not a multiple of 4096")
    tile_count=len(tile_data)//4096
    physical_palette_count=(len(ppal)//65536)*64
    if physical_palette_count==0: raise ValueError("No physical palettes in PPAL")
    def palette_for_tile(i):
        virtual=i+tile_palette_base
        physical=struct.unpack_from("<H",palx,virtual*2)[0]
        if physical>=physical_palette_count:
            raise ValueError(f"Tile {i} references missing physical palette {physical}")
        colors=[]
        page=physical//64; palette=physical%64
        for c in range(256):
            off=page*65536 + (palette+c*64)*4
            if off+4>len(ppal):
                raise ValueError(f"Palette {physical} exceeds PPAL")
            b,g,r,a=ppal[off:off+4]
            colors.append((r,g,b,0 if c==0 else 255))
        return colors,physical
    return tile_count,tile_data,palette_for_tile,{"version":struct.unpack_from("<H",b"\x00\x00")[0] if False else None,"palette_base":palb,"physical_palette_count":physical_palette_count}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("sty")
    ap.add_argument("--out",default="sty-atlas")
    ap.add_argument("--columns",type=int,default=16)
    ap.add_argument("--rows",type=int,default=16)
    args=ap.parse_args()
    version,chunks=read_chunks(args.sty)
    count,tile_data,palette_for_tile,meta=decode_tiles(chunks)
    out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    tw=64;th=64;label_h=14;cols=args.columns;rows=args.rows
    per=cols*rows
    font=ImageFont.load_default()
    stats=[]
    for start in range(0,count,per):
        n=min(per,count-start)
        sheet=Image.new("RGBA",(cols*tw,rows*(th+label_h)),(36,36,36,255))
        draw=ImageDraw.Draw(sheet)
        for j in range(n):
            tid=start+j
            pix=tile_data[tid*4096:(tid+1)*4096]
            pal,pid=palette_for_tile(tid)
            tile=Image.new("RGBA",(64,64))
            tile.putdata([pal[v] for v in pix])
            x=(j%cols)*tw;y=(j//cols)*(th+label_h)
            sheet.alpha_composite(tile,(x,y))
            draw.text((x+2,y+th),f"{tid} [P{pid}]",font=font,fill=(255,255,255,255))
            unique=len(set(pix));transparent=pix.count(0)/len(pix)
            stats.append((tid,pid,unique,round(transparent,4)))
        idx=start//per
        sheet.save(out/f"tiles-{idx:02d}.png")
    with (out/"tiles.csv").open("w",newline="",encoding="utf-8") as f:
        w=csv.writer(f);w.writerow(["tile_id","physical_palette","unique_indices","transparent_ratio"]);w.writerows(stats)
    print(f"STY version: {version}; tiles: {count}; physical palettes: {meta['physical_palette_count']}")
    print(f"Atlas: {out.resolve()} ({(count+per-1)//per} sheets; {cols}x{rows} tiles each)")
if __name__=="__main__":main()
