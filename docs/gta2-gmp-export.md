# Tomsk map conversion for GTA2

## Current conversion layers

- `public/tomsk-map.json`: compact OSM geometry for the central Tomsk area.
- `public/tomsk-gta2-grid.json`: 256 × 256 semantic raster used to create the tile map.
- `prototype/tomsk.gmp`: GBMP v500 container with a 256 × 256 × 8 DMAP and placeholder optional chunks.
- `prototype/tomsk_custom.sty`: independently generated custom GBST style; it does not contain Rockstar art.
- `tools/build_tomsk_road_graph.py`: splits OSM road polylines at geometric crossings and emits a routable graph for the future native RGEN writer.

## Road graph

Run:

```sh
python3 tools/build_tomsk_road_graph.py
```

Outputs:

- `prototype/tomsk-road-network.json`: nodes, split road edges, road classes, names and junction list.
- `prototype/tomsk-road-network-report.json`: compact QA metrics.

The graph is an intermediate representation, **not a native GTA2 RGEN chunk**. The compact OSM extract does not retain bridge/tunnel tags, so geometric crossings are currently assumed to be at-grade. This must be reconciled against source OSM tags before final traffic routing.

## Current measured coverage

The central extract contains 1,157 road features, 1,788 buildings, 720 green areas and 67 water features. The road graph generator currently processes 3,491 source segments and finds 484 nodes with degree 3 or higher. These figures are regenerated from the checked-in OSM extract by the branch CI.

## Remaining work before original-engine playability

1. Match the generated tile IDs to a tested GTA2 style file.
2. Write and validate the native RGEN junction/traffic graph format.
3. Add native map objects, garages, zones and spawn points.
4. Compile mission scripts and verify the district in the original GTA2 browser port.
5. Test rendering and collisions in the actual engine; the GMP prototype is not yet a playable district.

OpenStreetMap data © OpenStreetMap contributors. See `public/OSM-LICENSE.txt`.
