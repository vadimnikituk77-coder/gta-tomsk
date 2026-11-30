# Tomsk map conversion for GTA2

## Current conversion layers

- `public/tomsk-map.json`: compact OSM geometry for central Tomsk.
- `public/tomsk-gta2-grid.json`: 256 × 256 semantic raster used by the map exporter.
- `tools/build_tomsk_road_graph.py`: splits OSM road polylines at geometric crossings and creates a routable intermediate graph for QA.
- `tools/osm_to_gta2_gmp.py`: builds the GBMP v500 container and writes native GTA2 green traffic arrows into each road block's `block_info.arrows` field.
- `prototype/tomsk.gmp`: generated GBMP v500 map with a 256 × 256 × 8 DMAP and optional placeholder chunks.
- `prototype/tomsk_custom.sty`: independently generated custom GBST style; it contains no Rockstar art.

## Native traffic navigation

The GTA2 map specification defines `block_info.arrows` as an 8-bit mask: green bits 0–3 are left, right, up and down for normal traffic; red bits 4–7 are reserved for special/emergency routes. The exporter now derives the green mask from the four cardinally adjacent road cells and validates that each emitted direction points to a road cell.

Latest deterministic export from the checked-in OSM raster:

- 22,140 road cells; all 22,140 have at least one green direction.
- 75,673 green direction links.
- Adjacent-road degree: 32 cells with 1 neighbour, 2,163 with 2, 8,465 with 3, and 11,480 with 4.
- GMP output: 262,706 bytes; 21 unique blocks in the DMAP block table.

These are raster adjacency directions, not verified lane-level traffic rules. The compact OSM extract does not retain `oneway`, `lanes`, `bridge`, `tunnel` or `layer` tags. Until those tags are restored, the map treats every connected road cell as traversable in both directions and treats geometric crossings as at-grade. This is a prototype navigation layer, not a final traffic simulation.

## Why there is no generated RGEN chunk yet

The DMA map-format document describes `RGEN` as an editor-generated junction list/cache (junction records plus horizontal and vertical segment arrays), while the operative normal-traffic directions are explicitly stored in `block_info.arrows`. Community testing of GTA2 map tools reports that removing `RGEN` did not change traffic behaviour and that the editor regenerates it when needed. Because the public description does not fully specify the binary field widths/packing for `search_type` and the four link descriptors, this pipeline deliberately does not invent an RGEN binary layout. The current GMP contains no `RGEN` chunk; the original editor/runtime should be used to regenerate it if a target tool requires it.

## Current source coverage

The central extract contains 1,157 road features, 1,788 buildings, 720 green areas and 67 water features. The road-graph pass processes 3,491 source segments and reports 3,374 nodes, 3,583 edges, 484 degree-3-or-higher junction candidates and 233 degree-1 dead ends. Junction candidates are geometric graph nodes, not manually verified GTA2 junctions.

## Remaining work before original-engine playability

1. Re-fetch OSM roads with routing tags (`oneway`, `lanes`, `bridge`, `tunnel`, `layer`, `highway`) and preserve them in the compact source.
2. Convert lane direction and level separation into correct GTA2 green arrows; inspect intersections visually.
3. Match generated tile IDs to a tested GTA2 style file.
4. Add native map objects, navigation/traffic-light/restart zones, garages and spawn points.
5. Compile mission scripts and verify rendering, collision and traffic in the original GTA2 engine/browser port.

The current GMP and STY pass external structural parsing, but the district has not yet been validated in the original GTA2 executable.

OpenStreetMap data © OpenStreetMap contributors. See `public/OSM-LICENSE.txt`.
