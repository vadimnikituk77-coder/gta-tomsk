# Tomsk GTA2 GMP prototype

tools/osm_to_gta2_gmp.py converts the OSM-derived 256x256 Tomsk raster into a GBMP v500 file containing a DMAP chunk and empty optional MOBJ/ZONE/ANIM/LGHT chunks.

## Build

From the repository root:

    python3 tools/osm_to_gta2_gmp.py

The default outputs are prototype/tomsk.gmp and prototype/tomsk-gmp-manifest.json.

## Tile mapping

The default tile numbers (1–6) are placeholders. GTA2 tile graphics are references into the selected .STY; they must be matched to that style before the map can render correctly. Override them with a JSON object mapping ground, road, grass, building_wall, building_roof and water to tile indices.

## Included

- 256x256 map with the required unused outer border;
- z=0 lid-only water columns;
- flat road/field blocks and green road direction arrows;
- raised building columns based on OSM height/level tags (clamped to 1–6 blocks);
- DMAP block table with 12-byte block records.

## Not yet playable

This is a real-format GMP prototype, not a finished playable GTA2 district. The current output has no generated RGEN junction graph, no map objects, no compiled SCR mission, and no matched STY tile set. It has passed an internal binary-structure round-trip check against the published DMAP layout, but has not yet been loaded by the original GTA2 executable or the browser port. Do not replace the live Phaser game with it yet.

The output format follows DMA's GBMP v500 / DMAP specification. The code does not bundle original GTA2 assets.
