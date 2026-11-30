#!/usr/bin/env python3
"""Convert the Tomsk OSM feature JSON into a deterministic 256x256 GTA2 map-grid intermediate.

This is deliberately not a GMP exporter. It preserves city geometry as semantic cells;
a later stage must map cells to valid GTA2 block/tile IDs and emit/compress GMP chunks.
"""
from __future__ import annotations
import argparse, collections, json, math
from pathlib import Path

SIZE = 256
BOUNDS = (-0.5, -0.5, 21.5, 21.5)
PRIORITY = {0: 0, 1: 1, 2: 2, 4: 3, 3: 4}

def point_in_polygon(px, py, poly):
    inside = False
    for i, (x1, y1) in enumerate(poly):
        x2, y2 = poly[(i + 1) % len(poly)]
        if ((y1 > py) != (y2 > py)) and px < (x2-x1)*(py-y1)/(y2-y1+1e-20)+x1:
            inside = not inside
    return inside

def distance_to_segment(px, py, a, b):
    dx, dy = b[0]-a[0], b[1]-a[1]
    if dx == dy == 0: return math.hypot(px-a[0], py-a[1])
    t = max(0.0, min(1.0, ((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(px-(a[0]+t*dx), py-(a[1]+t*dy))

def convert(source):
    xmin, ymin, xmax, ymax = BOUNDS
    cell = (xmax-xmin)/SIZE
    grid = bytearray(SIZE*SIZE)
    def put(x, y, value):
        if xmin <= x < xmax and ymin <= y < ymax:
            iy, ix = int((y-ymin)/cell), int((x-xmin)/cell)
            i = iy*SIZE+ix
            if PRIORITY[value] >= PRIORITY[grid[i]]: grid[i] = value
    def polygon(poly, value):
        if len(poly) < 3: return
        minx=max(xmin,min(p[0] for p in poly)); maxx=min(xmax,max(p[0] for p in poly))
        miny=max(ymin,min(p[1] for p in poly)); maxy=min(ymax,max(p[1] for p in poly))
        if minx>=maxx or miny>=maxy: return
        for iy in range(max(0,int((miny-ymin)/cell)),min(SIZE-1,int((maxy-ymin)/cell))+1):
            py=ymin+(iy+.5)*cell
            for ix in range(max(0,int((minx-xmin)/cell)),min(SIZE-1,int((maxx-xmin)/cell))+1):
                px=xmin+(ix+.5)*cell
                if point_in_polygon(px,py,poly): put(px,py,value)
    def line(coords, width, value):
        rad=width/2
        for a,b in zip(coords,coords[1:]):
            minx=max(xmin,min(a[0],b[0])-rad); maxx=min(xmax,max(a[0],b[0])+rad)
            miny=max(ymin,min(a[1],b[1])-rad); maxy=min(ymax,max(a[1],b[1])+rad)
            if minx>=maxx or miny>=maxy: continue
            for iy in range(max(0,int((miny-ymin)/cell)),min(SIZE-1,int((maxy-ymin)/cell))+1):
                py=ymin+(iy+.5)*cell
                for ix in range(max(0,int((minx-xmin)/cell)),min(SIZE-1,int((maxx-xmin)/cell))+1):
                    px=xmin+(ix+.5)*cell
                    if distance_to_segment(px,py,a,b)<=rad: put(px,py,value)
    features=source['features']
    for f in features:
        if f['t']=='g': polygon(f.get('c',[]),1)
        elif f['t']=='b': polygon(f.get('c',[]),2)
    for f in features:
        if f['t']=='w': line(f.get('c',[]),0.72,4)
    for f in features:
        if f['t']=='r':
            width={1:0.34,2:0.24,3:0.15}.get(int(f.get('r',3)),0.15)
            line(f.get('c',[]),width,3)
    counts=collections.Counter(grid)
    rows=[''.join(str(grid[y*SIZE+x]) for x in range(SIZE)) for y in range(SIZE)]
    return {'format':'gta2-tomsk-grid-v1','source':'OpenStreetMap contributors',
      'source_file':'public/tomsk-map.json','source_projection':source.get('projection'),
      'grid_size':[SIZE,SIZE],'world_bounds':list(BOUNDS),'cell_size_world_units':cell,
      'legend':{'0':'ground','1':'green','2':'building','3':'road','4':'water'},
      'counts':{str(k):counts[k] for k in range(5)},'rows':rows,
      'notes':'Intermediate raster only; not a GTA2 .GMP file. A later stage must map cells to valid GTA2 block/tile IDs and emit/compress GMP chunks.'}

def write_svg(data, path):
    colors=['#77736c','#477b3f','#b7a58a','#454545','#315f78']
    parts=['<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 256 256" shape-rendering="crispEdges">','<rect width="256" height="256" fill="#77736c"/>']
    for y,row in enumerate(data['rows']):
        x=0
        while x<256:
            ch=row[x]; end=x+1
            while end<256 and row[end]==ch: end+=1
            if ch!='0': parts.append(f'<rect x="{x}" y="{y}" width="{end-x}" height="1" fill="{colors[int(ch)]}"/>')
            x=end
    parts.append('</svg>')
    Path(path).write_text('\n'.join(parts),encoding='utf-8')

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--input',default='public/tomsk-map.json')
    ap.add_argument('--output',default='public/tomsk-gta2-grid.json')
    ap.add_argument('--preview',default='docs/tomsk-gta2-grid.svg')
    args=ap.parse_args()
    source=json.loads(Path(args.input).read_text(encoding='utf-8'))
    data=convert(source)
    Path(args.output).write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
    write_svg(data,args.preview)
    print('Grid:',data['grid_size'],'features:',len(source['features']),'cells:',data['counts'])
if __name__=='__main__': main()
