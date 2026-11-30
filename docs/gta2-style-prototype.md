# GTA: TOMSK — custom GTA2-format prototype

This package contains an original `GBST v500` style and a `GBMP v500` map generated without Rockstar game files or proprietary artwork.

## Files

- `prototype/tomsk_custom.sty` — 64 indexed-colour 64×64 tiles packed into the GTA2 256-pixel-wide atlas; palette lookup chunks; 992 synthetic sprite slots; four sprite banks; two synthetic vehicle metadata records.
- `prototype/tomsk.gmp` — 256×256×8 Tomsk map generated from OpenStreetMap.
- `prototype/tomsk_custom.png` — tile contact sheet.
- `prototype/tomsk-sprite-preview.png` — preview of generated placeholder sprites.
- `prototype/tomsk-map-tile-preview.png` — top-down overview rasterized from the same map tile IDs.
- `prototype/*manifest.json` and `runtime-validation.json` — file hashes and validation results.

## Runtime parser validation

The pair was decoded using the actual `parseStyle` and `parseMap` functions from the open-source GTA2 WebGL research runtime (used only as an external test harness; no engine code or game assets are bundled). Results: 64/64 tiles decoded; 992 sprite records parsed; sprite banks 77/316/546/53; two CARI vehicle records parsed; 546 code-object sprites decoded; player and civilian animation sets created; 256 map rows parsed; 22,140 road entries returned; all six tile IDs referenced by the map exist in the style. The runtime's source-presentation audit returned `ok: true`, with zero errors and zero warnings.

This is a **binary/parser compatibility milestone, not yet a playable-game milestone**. The generated sprites are original placeholders, not authentic GTA2 character/car art. The map has no authored RGEN junction/traffic-light graph, compiled SCR mission, or MOBJ/OBJI map-object records. Full browser rendering, collision, player movement, traffic and mission flow still need an end-to-end playtest. It has not been tested in the original GTA2 executable.

## Rebuild and validate

```bash
python3 -m pip install pillow
python3 tools/generate_tomsk_sty.py --output prototype/tomsk_custom.sty
python3 tools/osm_to_gta2_gmp.py --source public/tomsk-map.json --raster public/tomsk-gta2-grid.json --output prototype/tomsk.gmp --report prototype/tomsk-gmp-manifest.json
python3 tools/validate_gta2_assets.py
```

All graphics are original procedural pixel art. Map geometry is derived from OpenStreetMap; see `public/OSM-LICENSE.txt` for ODbL 1.0 attribution.
