#!/usr/bin/env python3
"""Fetch tagged, drivable Tomsk OSM ways and project them into the GTA TOMSK 21x21 world."""
from __future__ import annotations
import argparse, json, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

WEST, SOUTH, EAST, NORTH = 84.93, 56.462, 84.995, 56.502
WORLD_SIZE = 21.0
HIGHWAYS = ("motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified", "residential", "living_street", "service", "road", "track")
TAGS = ("highway", "name", "ref", "oneway", "lanes", "lanes:forward", "lanes:backward", "bridge", "tunnel", "layer", "maxspeed", "access", "vehicle", "motor_vehicle", "service", "junction", "surface", "lit", "turn:lanes", "turn:lanes:forward", "turn:lanes:backward", "oneway:conditional")
ENDPOINTS = ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter")

def fetch(query: str, timeout: int = 120) -> dict:
    body = query.encode("utf-8")
    errors = []
    for endpoint in ENDPOINTS:
        for attempt in range(2):
            req = urllib.request.Request(endpoint, data=body, headers={"Content-Type":"application/x-www-form-urlencoded", "User-Agent":"GTA-TOMSK-map-builder/1.0 (OpenStreetMap data consumer)"})
            try:
                with urllib.request.urlopen(req, timeout=timeout) as response:
                    payload = json.loads(response.read().decode("utf-8"))
                if not payload.get("elements"):
                    raise RuntimeError("Overpass returned no road elements")
                return payload
            except Exception as exc:
                errors.append(f"{endpoint} attempt {attempt+1}: {exc}")
                time.sleep(2 + attempt * 3)
    raise RuntimeError("All Overpass endpoints failed: " + " | ".join(errors))

def clip_segment(a, b):
    x0,y0=a; x1,y1=b; dx=x1-x0; dy=y1-y0; lo,hi=0.0,1.0
    for p,q in ((-dx,x0),(dx,WORLD_SIZE-x0),(-dy,y0),(dy,WORLD_SIZE-y0)):
        if abs(p)<1e-12:
            if q<0: return None
            continue
        t=q/p
        if p<0: lo=max(lo,t)
        else: hi=min(hi,t)
        if lo>hi: return None
    return ((round(x0+lo*dx,5),round(y0+lo*dy,5)),(round(x0+hi*dx,5),round(y0+hi*dy,5)))

def clipped_parts(coords):
    parts=[]
    for a,b in zip(coords,coords[1:]):
        clipped=clip_segment(a,b)
        if clipped is None: continue
        p1,p2=clipped
        if parts and abs(parts[-1][-1][0]-p1[0])<1e-4 and abs(parts[-1][-1][1]-p1[1])<1e-4:
            if math_dist(parts[-1][-1],p2)>1e-6: parts[-1].append(list(p2))
        else:
            parts.append([list(p1),list(p2)])
    return [part for part in parts if len(part)>=2]

def math_dist(a,b):
    return ((a[0]-b[0])**2+(a[1]-b[1])**2)**0.5

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--output", default="public/tomsk-roads-osm.json")
    ap.add_argument("--timeout", type=int, default=120)
    args = ap.parse_args()
    highway_re = "|".join(HIGHWAYS)
    query = f'[out:json][timeout:{args.timeout}];way["highway"~"^({highway_re})$"]({SOUTH},{WEST},{NORTH},{EAST});out tags geom;'
    data = fetch(query, args.timeout)
    features = []
    for way in data["elements"]:
        tags = way.get("tags", {})
        geometry = way.get("geometry", [])
        if tags.get("highway") not in HIGHWAYS or len(geometry) < 2:
            continue
        coords = [[(p["lon"]-WEST)/(EAST-WEST)*WORLD_SIZE, (p["lat"]-SOUTH)/(NORTH-SOUTH)*WORLD_SIZE] for p in geometry]
        parts=clipped_parts(coords)
        # Preserve OSM tags and clip full ways to the exact 21x21 game-world extent.
        for part_index, part in enumerate(parts):
            features.append({"t":"r", "osm_id":way["id"], "part":part_index, "c":part, "r":1 if tags.get("highway") in ("motorway","motorway_link","trunk","trunk_link","primary","primary_link") else 2 if tags.get("highway") in ("secondary","secondary_link","tertiary","tertiary_link") else 3, "n":tags.get("name", ""), "tags":{k:tags[k] for k in TAGS if k in tags}})
    if len(features) < 100:
        raise RuntimeError(f"Unexpectedly small OSM extract: {len(features)} road ways")
    out = {"source":"OpenStreetMap contributors", "attribution":"© OpenStreetMap contributors", "downloaded":datetime.now(timezone.utc).isoformat(), "bbox":[WEST,SOUTH,EAST,NORTH], "projection":"local-square-21x21", "world_bounds":[-0.5,-0.5,21.5,21.5], "features":features, "stats":{"clipped_way_parts":len(features), "unique_osm_ways":len(set(f["osm_id"] for f in features)), "tag_coverage":{k:sum(k in f["tags"] for f in features) for k in TAGS}}}
    path=Path(args.output); path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(out,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(json.dumps(out["stats"],ensure_ascii=False))
if __name__ == "__main__": main()
