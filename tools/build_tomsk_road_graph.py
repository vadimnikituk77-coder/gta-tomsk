#!/usr/bin/env python3
"""Build a layered, directed Tomsk road graph from tagged OSM geometry."""
from __future__ import annotations
import argparse, collections, itertools, json, math
from pathlib import Path

def cross(ax, ay, bx, by): return ax*by-ay*bx

def segment_intersection(a,b,c,d):
    rx,ry=b[0]-a[0],b[1]-a[1]; sx,sy=d[0]-c[0],d[1]-c[1]
    den=cross(rx,ry,sx,sy)
    if abs(den)<1e-10: return None
    qx,qy=c[0]-a[0],c[1]-a[1]
    t=cross(qx,qy,sx,sy)/den; u=cross(qx,qy,rx,ry)/den
    if -1e-8<=t<=1+1e-8 and -1e-8<=u<=1+1e-8:
        return (a[0]+t*rx,a[1]+t*ry)
    return None

def truthy(value): return str(value or "").lower() in ("yes","true","1")
def effective_layer(tags):
    if "layer" in tags:
        try: return int(float(tags["layer"]))
        except (TypeError,ValueError): return 0
    if truthy(tags.get("bridge")): return 1
    if truthy(tags.get("tunnel")): return -1
    return 0

def oneway_mode(tags):
    value=str(tags.get("oneway", "")).lower()
    if value in ("yes","true","1") or (not value and tags.get("junction")=="roundabout"): return "forward"
    if value in ("-1","reverse"): return "reverse"
    if value in ("reversible","alternating"): return "reversible"
    return "both"

def build_graph(source, snap=0.01, bucket_size=0.25):
    roads=[f for f in source.get("features",[]) if f.get("t")=="r" and len(f.get("c",[]))>=2]
    segments=[]
    for ri,f in enumerate(roads):
        tags=f.get("tags",{}) or {}; coords=f["c"]; level=effective_layer(tags)
        for si,(a,b) in enumerate(zip(coords,coords[1:])):
            if math.dist(a,b)>1e-8:
                segments.append({"road":ri,"segment":si,"a":tuple(a),"b":tuple(b),"class":int(f.get("r",3)),"name":f.get("n", ""),"osm_id":f.get("osm_id"),"tags":tags,"layer":level})
    buckets=collections.defaultdict(list)
    for i,s in enumerate(segments):
        a,b=s["a"],s["b"]
        for gx in range(math.floor(min(a[0],b[0])/bucket_size),math.floor(max(a[0],b[0])/bucket_size)+1):
            for gy in range(math.floor(min(a[1],b[1])/bucket_size),math.floor(max(a[1],b[1])/bucket_size)+1): buckets[(gx,gy)].append(i)
    pairs=set()
    for ids in buckets.values(): pairs.update(itertools.combinations(sorted(set(ids)),2))
    cuts=[[(0.0,s["a"]),(1.0,s["b"])] for s in segments]; crossings=0; skipped_levels=0
    for i,j in pairs:
        a,b=segments[i],segments[j]
        if a["road"]==b["road"] and abs(a["segment"]-b["segment"])<=1: continue
        if a["layer"]!=b["layer"]:
            # Count geometric crossings at grade-separated levels for QA, but never connect them.
            if segment_intersection(a["a"],a["b"],b["a"],b["b"]) is not None: skipped_levels+=1
            continue
        p=segment_intersection(a["a"],a["b"],b["a"],b["b"])
        if p is not None: cuts[i].append((None,p)); cuts[j].append((None,p)); crossings+=1
    node_ids={}; nodes=[]; arcs=[]; physical=0
    def node_id(point,layer):
        key=(layer,round(point[0]/snap),round(point[1]/snap))
        if key not in node_ids:
            identifier=f"n{len(nodes):05d}"; node_ids[key]=identifier
            nodes.append({"id":identifier,"x":round(key[1]*snap,3),"y":round(key[2]*snap,3),"layer":layer})
        return node_ids[key]
    for seg,points in zip(segments,cuts):
        a,b=seg["a"],seg["b"]; dx,dy=b[0]-a[0],b[1]-a[1]; denom=dx*dx+dy*dy
        ordered=[]
        for _,p in points:
            t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/denom
            if -1e-7<=t<=1+1e-7: ordered.append((max(0,min(1,t)),p))
        ordered.sort(key=lambda z:z[0]); ded=[]
        for t,p in ordered:
            if not ded or abs(t-ded[-1][0])>1e-5: ded.append((t,p))
        tags=seg["tags"]; mode=oneway_mode(tags)
        access_values=[tags.get(k) for k in ("access","vehicle","motor_vehicle") if tags.get(k)]
        restricted=any(str(v).lower() in ("no","private") for v in access_values)
        for (_,p1),(_,p2) in zip(ded,ded[1:]):
            length=math.dist(p1,p2)
            if length<snap*0.5: continue
            physical+=1; u=node_id(p1,seg["layer"]); v=node_id(p2,seg["layer"])
            if u==v: continue
            lanes=tags.get("lanes"); lanes_f=tags.get("lanes:forward"); lanes_b=tags.get("lanes:backward")
            common={"road":seg["road"],"osm_id":seg["osm_id"],"source_segment":seg["segment"],"class":seg["class"],"name":seg["name"],"highway":tags.get("highway"),"service":tags.get("service"),"surface":tags.get("surface"),"lit":tags.get("lit"),"turn_lanes":tags.get("turn:lanes"),"turn_lanes_forward":tags.get("turn:lanes:forward"),"turn_lanes_backward":tags.get("turn:lanes:backward"),"length":round(length,4),"layer":seg["layer"],"bridge":tags.get("bridge"),"tunnel":tags.get("tunnel"),"lanes":lanes,"lanes_forward":tags.get("lanes:forward"),"lanes_backward":tags.get("lanes:backward"),"maxspeed":tags.get("maxspeed"),"access_restricted":restricted,"oneway_conditional":tags.get("oneway:conditional"),"reversible_oneway":mode=="reversible"}
            if mode in ("both","forward","reversible"):
                arcs.append({"from":u,"to":v,"direction":"forward",**common})
            if mode in ("both","reverse","reversible"):
                arcs.append({"from":v,"to":u,"direction":"reverse",**common})
    adjacency=collections.defaultdict(set)
    for a in arcs: adjacency[a["from"]].add(a["to"]); adjacency[a["to"]].add(a["from"])
    degree={n:len(neighbours) for n,neighbours in adjacency.items()}
    junctions=[{"node":n,"degree":d} for n,d in sorted(degree.items()) if d>=3]
    tags_by_id={str(f.get("osm_id",f"part-{i}")): (f.get("tags",{}) or {}) for i,f in enumerate(roads)}
    tags_all=list(tags_by_id.values())
    stats={"osm_road_features":len(roads),"unique_osm_ways":len(tags_all),"source_segments":len(segments),"candidate_pairs":len(pairs),"same_level_intersections_split":crossings,"grade_separated_geometric_crossings_not_connected":skipped_levels,"nodes":len(nodes),"physical_segments":physical,"directed_edges":len(arcs),"junctions_degree_3_plus":len(junctions),"ways_with_oneway_tag":sum(bool(t.get("oneway")) for t in tags_all),"oneway_ways":sum(oneway_mode(t)!="both" for t in tags_all),"reversible_oneway_ways":sum(oneway_mode(t)=="reversible" for t in tags_all),"bridge_ways":sum(truthy(t.get("bridge")) for t in tags_all),"tunnel_ways":sum(truthy(t.get("tunnel")) for t in tags_all),"ways_with_lanes":sum(bool(t.get("lanes")) for t in tags_all),"ways_with_maxspeed":sum(bool(t.get("maxspeed")) for t in tags_all),"access_restricted_ways":sum(any(str(t.get(k,"")).lower() in ("no","private") for k in ("access","vehicle","motor_vehicle")) for t in tags_all),"layers":dict(collections.Counter(str(e["layer"]) for e in segments)),"note":"Directed arcs preserve OSM way direction and oneway tags. Crossings connect only at equal effective layers; bridge/tunnel infer +1/-1 only when explicit layer is absent. Missing OSM tags remain unknown, not guessed."}
    return {"format":"tomsk-gta2-directed-road-network-v2","source":"OpenStreetMap contributors","projection":source.get("projection"),"bbox":source.get("bbox"),"snap_tolerance":snap,"nodes":nodes,"edges":arcs,"junctions":junctions,"stats":stats}

def main():
    ap=argparse.ArgumentParser(); ap.add_argument("--source",default="public/tomsk-roads-osm.json"); ap.add_argument("--output",default="prototype/tomsk-road-network.json"); ap.add_argument("--report",default="prototype/tomsk-road-network-report.json"); ap.add_argument("--snap",type=float,default=0.01); args=ap.parse_args()
    source=json.loads(Path(args.source).read_text(encoding="utf-8")); graph=build_graph(source,args.snap)
    if not graph["nodes"] or not graph["edges"]: raise SystemExit("Road graph is empty; check the OSM source.")
    Path(args.output).parent.mkdir(parents=True,exist_ok=True); Path(args.report).parent.mkdir(parents=True,exist_ok=True)
    Path(args.output).write_text(json.dumps(graph,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    Path(args.report).write_text(json.dumps(graph["stats"],ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(graph["stats"],ensure_ascii=False))
if __name__=="__main__": main()
