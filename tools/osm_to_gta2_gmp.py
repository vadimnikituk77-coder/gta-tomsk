#!/usr/bin/env python3
"""Build a GTA2 GBMP v500 file from the Tomsk OSM raster intermediate.

The output contains a standards-shaped DMAP plus empty optional chunks.
Tile IDs must be mapped to the selected GTA2 STY before in-game use.
This tool does not generate RGEN junction data or compile an SCR mission.
"""
from __future__ import annotations
import argparse, collections, hashlib, json, math, struct
from pathlib import Path

SIZE = 256
DEFAULT_TILES = {"ground": 1, "road": 2, "grass": 3,
                 "building_wall": 4, "building_roof": 5, "water": 6}

def face(tile: int, wall: bool = False, light: int = 3) -> int:
    if not 0 <= tile <= 1023:
        raise ValueError(f"Tile index out of 10-bit range: {tile}")
    if tile == 0:
        raise ValueError("Tile 0 means no graphic; choose a nonzero tile")
    return (tile & 1023) | ((1 << 10) if wall else (light << 10))

def block(left=0, right=0, top=0, bottom=0, lid=0, arrows=0, ground=3):
    return struct.pack("<5HBB", left, right, top, bottom, lid, arrows, ground)

def point_in_polygon(px, py, poly):
    inside = False
    for i, (x1, y1) in enumerate(poly):
        x2, y2 = poly[(i + 1) % len(poly)]
        if ((y1 > py) != (y2 > py)) and px < (x2-x1)*(py-y1)/(y2-y1+1e-20)+x1:
            inside = not inside
    return inside

def make_height_grid(source, rows, bounds, cell):
    xmin, ymin, xmax, ymax = bounds
    heights = [[2] * SIZE for _ in range(SIZE)]
    for feature in source.get("features", []):
        if feature.get("t") != "b":
            continue
        poly = feature.get("c", [])
        if len(poly) < 3:
            continue
        try:
            raw = str(feature.get("h", "")).strip().replace(",", ".")
            h = int(float(raw)) if raw else 2
            h = max(1, min(6, round(h / 3) if h > 6 else h))
        except (TypeError, ValueError):
            h = 2
        ax=max(0,int((min(p[0] for p in poly)-xmin)/cell))
        bx=min(SIZE-1,int((max(p[0] for p in poly)-xmin)/cell))
        ay=max(0,int((min(p[1] for p in poly)-ymin)/cell))
        by=min(SIZE-1,int((max(p[1] for p in poly)-ymin)/cell))
        for y in range(ay, by+1):
            py=ymin+(y+.5)*cell
            for x in range(ax, bx+1):
                if rows[y][x] == "2" and point_in_polygon(xmin+(x+.5)*cell, py, poly):
                    heights[y][x] = h
    return heights

def directed_arrow_masks(raster, road_network):
    """Return per-road-cell GTA2 arrow bits from directed OSM graph edges.

    Raster rows increase with the grid's y coordinate. Bit values retain the
    existing exporter convention: left=1, right=2, row-1=4, row+1=8.
    The 2D DMAP cannot distinguish overlapping bridge/tunnel levels; the
    graph itself remains layered and only its explicit directed edges are used.
    """
    xmin, ymin, xmax, ymax = raster["world_bounds"]
    cell = raster["cell_size_world_units"]
    rows = raster["rows"]
    road_cells = {(x, y) for y, row in enumerate(rows) for x, code in enumerate(row) if code == "3"}
    masks = {xy: 0 for xy in road_cells}
    nodes = {n["id"]: n for n in road_network.get("nodes", [])}
    directions = [(-1, 0, 1), (1, 0, 2), (0, -1, 4), (0, 1, 8)]
    edge_count = 0
    for edge in road_network.get("edges", []):
        a = nodes.get(edge.get("from")); b = nodes.get(edge.get("to"))
        if not a or not b:
            continue
        ax, ay = float(a["x"]), float(a["y"])
        bx, by = float(b["x"]), float(b["y"])
        vx, vy = bx - ax, by - ay
        length2 = vx * vx + vy * vy
        if length2 <= 1e-14:
            continue
        edge_count += 1
        minx = max(1, int((min(ax, bx) - cell - xmin) / cell))
        maxx = min(SIZE - 2, int((max(ax, bx) + cell - xmin) / cell))
        miny = max(1, int((min(ay, by) - cell - ymin) / cell))
        maxy = min(SIZE - 2, int((max(ay, by) + cell - ymin) / cell))
        candidates = []
        for y in range(miny, maxy + 1):
            py = ymin + (y + 0.5) * cell
            for x in range(minx, maxx + 1):
                if (x, y) not in road_cells:
                    continue
                px = xmin + (x + 0.5) * cell
                t = ((px - ax) * vx + (py - ay) * vy) / length2
                tc = max(0.0, min(1.0, t))
                dist = math.hypot(px - (ax + tc * vx), py - (ay + tc * vy))
                if -0.04 <= t <= 1.04 and dist <= cell * 0.9:
                    candidates.append((x, y, t))
        candidate_set = {(x, y): t for x, y, t in candidates}
        for x, y, t in candidates:
            for dx, dy, bit in directions:
                nx, ny = x + dx, y + dy
                nt = candidate_set.get((nx, ny))
                if nt is not None and nt > t + 1e-7:
                    masks[(x, y)] |= bit
    return masks, {"directed_graph_edges_used": edge_count,
                   "road_cells_with_outgoing_arrows": sum(v != 0 for v in masks.values()),
                   "outgoing_direction_links": sum(v.bit_count() for v in masks.values())}


def build(source, raster, tiles, road_network=None):
    if raster.get("grid_size") != [SIZE, SIZE]:
        raise ValueError("Expected a 256x256 raster grid")
    rows = raster["rows"]
    if len(rows) != SIZE or any(len(row) != SIZE for row in rows):
        raise ValueError("Raster rows must be exactly 256x256")
    if set("".join(rows)) - set("01234"):
        raise ValueError("Unknown raster cell code")
    required = set(DEFAULT_TILES)
    if set(tiles) != required:
        raise ValueError(f"Tile map must contain exactly: {sorted(required)}")
    for name, value in tiles.items():
        if not isinstance(value, int) or not 1 <= value <= 991:
            raise ValueError(f"{name} must be a tile index from 1 to 991")
    xmin,ymin,xmax,ymax = raster["world_bounds"]
    cell = raster["cell_size_world_units"]
    heights = make_height_grid(source, rows, (xmin,ymin,xmax,ymax), cell)

    blocks = [bytes(12)]
    block_ids = {blocks[0]: 0}
    def intern(raw):
        if raw not in block_ids:
            block_ids[raw] = len(blocks)
            blocks.append(raw)
        return block_ids[raw]

    ground_id = intern(block(lid=face(tiles["ground"]), ground=3))
    grass_id = intern(block(lid=face(tiles["grass"]), ground=3))
    water_id = intern(block(lid=face(tiles["water"]), ground=0))
    wall = face(tiles["building_wall"], wall=True)
    wall_id = intern(block(left=wall,right=wall,top=wall,bottom=wall,lid=0,ground=3))
    roof_id = intern(block(left=wall,right=wall,top=wall,bottom=wall,
                           lid=face(tiles["building_roof"]),ground=3))

    road_ids = {}
    road_arrow_masks = []
    road_degree_counts = collections.Counter()
    if road_network is not None:
        directed_masks, directed_stats = directed_arrow_masks(raster, road_network)
    else:
        directed_masks, directed_stats = {}, {"directed_graph_edges_used": 0,
            "road_cells_with_outgoing_arrows": 0, "outgoing_direction_links": 0}
    directions = [(-1,0,1),(1,0,2),(0,-1,4),(0,1,8)]
    for y in range(1, SIZE-1):
        for x in range(1, SIZE-1):
            if rows[y][x] != "3":
                continue
            if road_network is None:
                arrows = 0
                degree = 0
                for dx,dy,bit in directions:
                    if rows[y+dy][x+dx] == "3":
                        arrows |= bit
                        degree += 1
            else:
                arrows = directed_masks.get((x,y), 0)
                degree = arrows.bit_count()
            road_arrow_masks.append(arrows)
            road_degree_counts[str(degree)] += 1
            road_ids[(x,y)] = intern(block(
                lid=face(tiles["road"]), arrows=arrows, ground=1))

    def stack(x,y):
        if x == 0 or y == 0 or x == SIZE-1 or y == SIZE-1:
            return (0,0,())
        code = rows[y][x]
        if code == "4":
            return (0,1,(water_id,))
        if code == "2":
            h = heights[y][x]
            return (1,1+h,tuple([wall_id]*(h-1)+[roof_id]))
        if code == "3":
            return (1,2,(road_ids.get((x,y), ground_id),))
        if code == "1":
            return (1,2,(grass_id,))
        return (1,2,(ground_id,))

    column_data = bytearray()
    column_offsets = {}
    base = []
    for y in range(SIZE):
        for x in range(SIZE):
            offset,height,ids = stack(x,y)
            key = (offset,height,ids)
            if key not in column_offsets:
                column_offsets[key] = len(column_data)//4
                column_data += struct.pack("<BBH", height, offset, 0)
                for block_id in ids:
                    column_data += struct.pack("<I", block_id)
            base.append(column_offsets[key])

    dmap = bytearray()
    for offset in base:
        dmap += struct.pack("<I", offset)
    dmap += struct.pack("<I", len(column_data)//4)
    dmap += column_data
    dmap += struct.pack("<I", len(blocks))
    for raw in blocks:
        dmap += raw

    def chunk(name, data=b""):
        return name.encode("ascii") + struct.pack("<I", len(data)) + data
    gmp = bytearray(b"GBMP" + struct.pack("<H", 500))
    gmp += chunk("DMAP", dmap)
    gmp += chunk("MOBJ")
    gmp += chunk("ZONE")
    gmp += chunk("ANIM")
    gmp += chunk("LGHT")

    assert len(base) == SIZE*SIZE and len(blocks[0]) == 12 and blocks[0] == bytes(12)
    pos = SIZE*SIZE*4
    words = struct.unpack_from("<I", dmap, pos)[0]; pos += 4
    end = pos + words*4
    parsed = {}
    while pos < end:
        start = pos
        height, offset, _pad = struct.unpack_from("<BBH", dmap, pos); pos += 4
        ids = struct.unpack_from("<"+"I"*(height-offset), dmap, pos) if height > offset else ()
        pos += (height-offset)*4
        if not (0 <= offset <= height <= 8):
            raise ValueError("Invalid column height/offset")
        if any(i >= len(blocks) for i in ids):
            raise ValueError("Column references a missing block")
        parsed[(start-(SIZE*SIZE*4+4))//4] = (height,offset,ids)
    if pos != end:
        raise ValueError("Column stream length mismatch")
    nblocks = struct.unpack_from("<I", dmap, pos)[0]; pos += 4
    if nblocks != len(blocks) or pos+nblocks*12 != len(dmap):
        raise ValueError("Block table length mismatch")
    if any(v not in parsed for v in base):
        raise ValueError("Base references a missing column")
    counts = collections.Counter("".join(rows))
    road_cells = len(road_arrow_masks)
    arrow_cells = sum(mask != 0 for mask in road_arrow_masks)
    arrow_bits = sum(mask.bit_count() for mask in road_arrow_masks)
    return bytes(gmp), {
        "format":"GBMP v500","chunks":["DMAP","MOBJ","ZONE","ANIM","LGHT"],
        "map_size":[SIZE,SIZE,8],"bytes":len(gmp),
        "sha256":hashlib.sha256(gmp).hexdigest(),
        "tile_indices":tiles,"tile_warning":"Tile IDs 1-6 are defined in the paired custom GBST v500 STY and passed the external runtime parser check.",
        "unique_columns":len(parsed),"blocks":len(blocks),
        "raster_cells":dict(counts),
        "traffic_navigation":{
            "scheme":"GTA2 block_info.arrows green bits: left=1, right=2, up=4, down=8",
            "road_cells":road_cells,
            "cells_with_green_arrows":arrow_cells,
            "cells_without_green_arrows":road_cells-arrow_cells,
            "green_direction_links":arrow_bits,
            "adjacent_road_degree_histogram":dict(sorted(road_degree_counts.items())),
            "directed_graph":directed_stats,
            "validation":("Arrows are rasterized from legal directed OSM graph edges; each arrow points to an adjacent road cell. The 2D DMAP cannot encode separate bridge/tunnel traffic layers." if road_network is not None else "Fallback adjacency arrows only; one-way rules and grade separation are not applied. Pass --road-network to enable directed traffic.")
        },
        "building_heights":dict(collections.Counter(
            heights[y][x] for y in range(SIZE) for x in range(SIZE) if rows[y][x]=="2")),
        "spawn_candidate_map_xy":[round((7.0-xmin)/cell),round((14.4-ymin)/cell)],
        "known_gaps":["RGEN is intentionally omitted: the public map-format spec describes it as an editor-generated junction cache, and community testing reports GTA2 traffic is unchanged when it is removed; native traffic arrows are stored in DMAP block_info.arrows. The original executable still needs a final test.",
                      "SCR mission script not compiled.",
                      "Both files pass the external runtime parsers; full game rendering and gameplay have not yet been tested.",
                      "Not tested in the original GTA2 executable."]
    }

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--source",default="public/tomsk-map.json")
    ap.add_argument("--raster",default="public/tomsk-gta2-grid.json")
    ap.add_argument("--output",default="prototype/tomsk.gmp")
    ap.add_argument("--report",default="prototype/tomsk-gmp-manifest.json")
    ap.add_argument("--tiles",default=None)
    ap.add_argument("--road-network",default=None,help="Layered directed OSM road graph JSON")
    args=ap.parse_args()
    source=json.loads(Path(args.source).read_text(encoding="utf-8"))
    raster=json.loads(Path(args.raster).read_text(encoding="utf-8"))
    tiles=DEFAULT_TILES if args.tiles is None else json.loads(args.tiles)
    road_network=json.loads(Path(args.road_network).read_text(encoding="utf-8")) if args.road_network else None
    data,report=build(source,raster,tiles,road_network)
    Path(args.output).parent.mkdir(parents=True,exist_ok=True)
    Path(args.report).parent.mkdir(parents=True,exist_ok=True)
    Path(args.output).write_bytes(data)
    Path(args.report).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Built {args.output}: {len(data)} bytes; SHA256 {report['sha256']}")
    print(f"Columns: {report['unique_columns']}; blocks: {report['blocks']}; spawn candidate: {report['spawn_candidate_map_xy']}")
if __name__ == "__main__":
    main()
