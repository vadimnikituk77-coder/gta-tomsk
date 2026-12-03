# Tomsk map conversion for GTA2

## Current conversion layers

- `public/tomsk-map.json`: compact OSM geometry for the central Tomsk game area.
- `public/tomsk-gta2-grid.json`: 256 × 256 semantic raster over a 21 × 21 local world.
- `tools/fetch_tomsk_roads.py`: downloads current drivable OSM ways from Overpass, retains routing/grade tags, clips geometry to the exact game bounds and projects it into the same local 21 × 21 coordinates. It tries three public Overpass instances.
- `public/tomsk-roads-osm.json`: CI-generated tagged OSM snapshot (uploaded as part of the map artifact, not committed as a large generated file).
- `tools/build_tomsk_road_graph.py`: builds a directed, layered road graph. It respects `oneway=yes/-1`, preserves lane counts and speed limits, marks access-restricted ways, and does not connect crossings at different effective layers.
- `tools/osm_to_gta2_gmp.py`: builds the GBMP v500 container and writes the current raster-derived green traffic-arrow mask into DMAP blocks.
- `prototype/tomsk.gmp`: generated GBMP v500 map with a 256 × 256 × 8 DMAP and optional placeholder chunks.
- `prototype/tomsk_custom.sty`: independently generated custom GBST style; it contains no Rockstar art.

## Live OSM road-tag snapshot (2026-11-30)

The Overpass query covers `[84.930, 56.462]` to `[84.995, 56.502]`. The downloader returned 4,639 unique drivable OSM ways (4,647 clipped geometry parts). All geometries are clipped to local coordinates 0–21 so the graph cannot extend outside the game map.

Tag coverage in this snapshot:

- `oneway`: 722 unique ways have an explicit value (including `no`); 336 unique ways are treated as one-way after interpreting `yes`, `-1` and roundabouts.
- `lanes`: 885 ways; `lanes:forward`: 52; `lanes:backward`: 44.
- `maxspeed`: 863 ways.
- Active bridge tags: 7; active tunnel tags: 13; explicit `layer`: 22.
- `access` / vehicle access restrictions: 442 unique ways.
- Named roads: 1,111.

## Directed and layered road graph

The latest live snapshot produced (the graph counts clipped geometry parts for topology, but tag coverage is deduplicated by OSM way ID):

- 4,639 unique OSM ways (4,647 clipped parts).
- 17,436 source geometry segments.
- 10,174 same-level geometric crossings split into graph junctions.
- 59 geometric crossings at different effective levels deliberately left unconnected.
- 16,206 nodes, 17,336 physical graph segments and 32,927 directed edges.
- 3,752 nodes with at least three unique neighbouring nodes.

Each directed edge retains OSM way ID, highway class, road name, service type, surface, lighting, lane data, turn-lane tags, maxspeed, bridge/tunnel/layer and access restriction. `oneway=-1` reverses the directed edge. `oneway=reversible` remains represented as two arcs with an explicit reversible flag; missing tags are not guessed. If a bridge/tunnel has no explicit `layer`, the graph uses +1/-1 as a provisional effective level; explicit OSM `layer` always wins.

## Important current limitation

The directed OSM graph is now correct enough for route-planning and traffic-navigation work, but the GMP writer still derives its green-arrow masks from adjacent raster road cells. It does **not yet** rasterize the new directed graph into GTA2 block arrows, so one-way rules are not yet enforced by cars in the native map. That is the next integration task. The graph also does not yet model turn restrictions/conditional access or lane-specific turn movements as a complete GTA2 traffic simulation.

The map-format notes describe `RGEN` as an editor-generated junction list/cache. The operative normal-traffic directions are stored in `block_info.arrows`. This pipeline does not invent an unverified RGEN binary layout. The original editor/runtime still needs to regenerate/validate any required auxiliary data.

## Remaining work before original-engine playability

1. Rasterize the directed graph into per-block green-arrow masks, respecting one-way direction and grade-separated crossings.
2. Validate arrow orientation against the GTA2 coordinate convention and inspect one-way streets visually.
3. Match generated tile IDs to a tested GTA2 style file.
4. Add native map objects, traffic-light/restart zones, garages and spawn points.
5. Compile mission scripts and verify rendering, collision and traffic in the original GTA2 engine/browser port.

The current GMP and STY pass external structural parsing, but the district has not yet been validated in the original GTA2 executable.

OpenStreetMap data © OpenStreetMap contributors. See `public/OSM-LICENSE.txt`.
