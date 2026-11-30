# GTA2 browser-port experiment

This branch keeps the current Phaser game on `main` untouched while testing a top-down Tomsk runtime.

## Imported code
`third_party/m1stermo-gta2-browser/` contains only the portions explicitly covered by the upstream MIT license, with its license and import notes preserved. The upstream decompilation patches are excluded because `CriminalRETeam/gta2_re` has no published license in its repository metadata. No original GTA2 game data is included.

## Current prototype
`src/scenes/Gta2TomskScene.ts` is an independent Phaser implementation using the real OSM footprint from `public/tomsk-map.json`: roads, buildings, parks, water, top-down player movement, a drivable VAZ-2109, basic building collision, and keyboard/touch controls. It is inspired by the visual language of GTA2 but does not claim to run Rockstar's original engine.

## Validation
- TypeScript project build passed in the remote workbench.
- Vite production bundling timed out in the constrained workbench; the branch-only GitHub Actions workflow `experiment-build.yml` performs the production build and uploads `dist/` as an artifact.
- Not tested in Safari/iPhone yet.
