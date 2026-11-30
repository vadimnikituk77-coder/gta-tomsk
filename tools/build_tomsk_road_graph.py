#!/usr/bin/env python3
"""Build a routable, intersection-split road graph from the Tomsk OSM extract.

The graph is an intermediate road-network representation used for traffic-arrow QA
and junction analysis; it is not itself a native GTA2 map chunk.
"""
from __future__ import annotations

import argparse
import collections
import itertools
import json
import math
from pathlib import Path


def cross(ax: float, ay: float, bx: float, by: float) -> float:
    return ax * by - ay * bx


def segment_intersection(a, b, c, d):
    rx, ry = b[0] - a[0], b[1] - a[1]
    sx, sy = d[0] - c[0], d[1] - c[1]
    den = cross(rx, ry, sx, sy)
    if abs(den) < 1e-10:
        return None
    qx, qy = c[0] - a[0], c[1] - a[1]
    t = cross(qx, qy, sx, sy) / den
    u = cross(qx, qy, rx, ry) / den
    if -1e-8 <= t <= 1 + 1e-8 and -1e-8 <= u <= 1 + 1e-8:
        return (a[0] + t * rx, a[1] + t * ry)
    return None


def build_graph(source: dict, snap: float = 0.01, bucket_size: float = 0.25) -> dict:
    roads = [
        f for f in source.get("features", [])
        if f.get("t") == "r" and len(f.get("c", [])) >= 2
    ]
    segments = []
    for road_index, feature in enumerate(roads):
        coords = feature["c"]
        road_class = int(feature.get("r", 3))
        for segment_index, (a, b) in enumerate(zip(coords, coords[1:])):
            if math.dist(a, b) > 1e-8:
                segments.append((
                    road_index, segment_index, tuple(a), tuple(b),
                    road_class, feature.get("n", "")
                ))

    buckets = collections.defaultdict(list)
    for index, segment in enumerate(segments):
        _, _, a, b, _, _ = segment
        for gx in range(math.floor(min(a[0], b[0]) / bucket_size),
                        math.floor(max(a[0], b[0]) / bucket_size) + 1):
            for gy in range(math.floor(min(a[1], b[1]) / bucket_size),
                            math.floor(max(a[1], b[1]) / bucket_size) + 1):
                buckets[(gx, gy)].append(index)

    candidate_pairs = set()
    for indices in buckets.values():
        unique = sorted(set(indices))
        candidate_pairs.update(itertools.combinations(unique, 2))

    cuts = [[(0.0, s[2]), (1.0, s[3])] for s in segments]
    crossing_count = 0
    for i, j in candidate_pairs:
        first, second = segments[i], segments[j]
        if first[0] == second[0] and abs(first[1] - second[1]) <= 1:
            continue
        point = segment_intersection(first[2], first[3], second[2], second[3])
        if point is not None:
            cuts[i].append((None, point))
            cuts[j].append((None, point))
            crossing_count += 1

    node_ids = {}
    nodes = []
    edges = []

    def node_id(point):
        key = (round(point[0] / snap), round(point[1] / snap))
        if key not in node_ids:
            identifier = f"n{len(nodes):05d}"
            node_ids[key] = identifier
            nodes.append({
                "id": identifier,
                "x": round(key[0] * snap, 3),
                "y": round(key[1] * snap, 3),
            })
        return node_ids[key]

    for segment, points in zip(segments, cuts):
        road_index, segment_index, a, b, road_class, name = segment
        dx, dy = b[0] - a[0], b[1] - a[1]
        denom = dx * dx + dy * dy
        ordered = []
        for _, point in points:
            t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / denom
            if -1e-7 <= t <= 1 + 1e-7:
                ordered.append((max(0.0, min(1.0, t)), point))
        ordered.sort(key=lambda item: item[0])
        deduped = []
        for t, point in ordered:
            if not deduped or abs(t - deduped[-1][0]) > 1e-5:
                deduped.append((t, point))
        for (_, p1), (_, p2) in zip(deduped, deduped[1:]):
            if math.dist(p1, p2) < snap * 0.5:
                continue
            start, end = node_id(p1), node_id(p2)
            if start != end:
                edges.append({
                    "from": start,
                    "to": end,
                    "road": road_index,
                    "source_segment": segment_index,
                    "class": road_class,
                    "name": name,
                    "length": round(math.dist(p1, p2), 4),
                })

    degree = collections.Counter()
    for edge in edges:
        degree[edge["from"]] += 1
        degree[edge["to"]] += 1

    junctions = [
        {"node": node, "degree": count}
        for node, count in sorted(degree.items()) if count >= 3
    ]
    return {
        "format": "tomsk-gta2-road-network-v1",
        "source": "OpenStreetMap contributors",
        "projection": source.get("projection"),
        "bbox": source.get("bbox"),
        "snap_tolerance": snap,
        "nodes": nodes,
        "edges": edges,
        "junctions": junctions,
        "stats": {
            "osm_road_features": len(roads),
            "source_segments": len(segments),
            "candidate_pairs": len(candidate_pairs),
            "intersections_found": crossing_count,
            "nodes": len(nodes),
            "edges": len(edges),
            "junctions_degree_3_plus": len(junctions),
            "dead_ends_degree_1": sum(value == 1 for value in degree.values()),
            "road_classes": dict(collections.Counter(str(s[4]) for s in segments)),
            "note": "Crossings are treated as at-grade junctions; OSM bridge/tunnel attributes are not present in the compact source extract."
        },
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="public/tomsk-map.json")
    parser.add_argument("--output", default="prototype/tomsk-road-network.json")
    parser.add_argument("--report", default="prototype/tomsk-road-network-report.json")
    parser.add_argument("--snap", type=float, default=0.01)
    args = parser.parse_args()
    source = json.loads(Path(args.source).read_text(encoding="utf-8"))
    graph = build_graph(source, snap=args.snap)
    if not graph["nodes"] or not graph["edges"]:
        raise SystemExit("Road graph is empty; check the OSM source.")
    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    Path(args.report).parent.mkdir(parents=True, exist_ok=True)
    Path(args.output).write_text(
        json.dumps(graph, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    Path(args.report).write_text(
        json.dumps(graph["stats"], ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps(graph["stats"], ensure_ascii=False))


if __name__ == "__main__":
    main()
