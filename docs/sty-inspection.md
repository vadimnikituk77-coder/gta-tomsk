# GTA2 STY tile inspection

Use tools/inspect_gta2_sty.py with a PC GTA2 style file (.sty) from your own installation:

    python3 -m pip install pillow
    python3 tools/inspect_gta2_sty.py /path/to/ste.sty --out /tmp/ste-atlas

The tool decodes the GBST chunk structure, TILE pixels and virtual-to-physical palettes, then exports labeled PNG contact sheets and a CSV. Tile IDs are printed directly on each tile. This lets us select real road, grass, water, wall and roof tiles for the Tomsk GMP.

The script only reads the supplied STY and does not upload, modify or redistribute it.
