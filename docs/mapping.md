# Building the map

The six JSON files in assets/ are the reference inputs for this release. They are sufficient to build the game. Python and the original extracts are only needed when reimporting geography. The winter 2000 setting uses simplified geometry and distances.

## From coordinates to roads

1. In tools/geo.py, 21.906° E, 55.08° N maps to (0, 0). X increases westward and Y southward. The main corridor uses 63,800 metres per degree of longitude and 111,320 per degree of latitude. tools/dairy.py compresses part of the eastern road.
2. Check assets/route.json and assets/infill.json. tools/lanes.js connects local streets to buildings. A footpath alone does not add a truck route. Truck navigation uses a separate graph.
3. Edit tools/roadworks.js for ramps and kerb openings. In Sovetsk, check src/city-roads.js and src/city-yards.js too. Register new depots in src/companies.js and check their navigation nodes.
4. Run `npm run map:check` and inspect map-report.json. Run `npm run build` to bake sectors with tools/sectors.js. Open dist/index.html to check turning clearance, grades, snow and collisions.

After installing Chromium, run `node tools/build.cjs --test` then `node tests/remaster.cjs views` for 14 camera positions. Keep reference shots in a separate directory. At the Mikytai fork, check that the shoulder stays out of the lane and GPS follows the correct branch.

## Main corridor import

Use Python 3.10+ and the standard library. Put two OpenStreetMap XML extracts and a compressed Mapzen Skadi tile in map-input/. The raw snapshots are external. These SHA-256 values identify the inputs that reproduced five JSON files in 1.14.5.

| File | Bounding box (west, south, east, north) or tile | SHA-256 |
| --- | --- | --- |
| osm.xml | 21.88,55.072,21.927,55.141 | `6b1e534825bd52e9844cddd14fd6d1c17abf47f1bd27445ece25f4831f2e4178` |
| east.xml | 21.926,55.091,21.956,55.141 | `ba520100ff664025148dc9ac2973ea05ef81780521f6023b41dd0f0a288c9816` |
| alt.gz | N55E021.hgt.gz | `015ad042735f4afe36660d43e32b86372697d762749b3efc86a58bfadb40e30b` |

```sh
python3 tools/gps.py map-input
python3 tools/infill.py map-input/osm.xml --base map-output
python3 tools/sovetsk_blocks.py map-input/osm.xml --base map-output
```

The first command runs extract.py and writes route.json, addresses.json and gps.json. The other commands write infill.json and sovetsk.json. Without --base they read the current assets/route.json. All three default to map-output/ and accept --out. When using a newer snapshot, check way IDs in extract.py. Compare the output with assets/ before moving verified files into place.

## Milk route

Use the shipped assets/dairy.json. Reimporting requires a separate OSRM response, two XML files and tiles N55E021 and N55E022. See tools/dairy.py for coordinates and argument order. It writes directly to assets/dairy.json under the working directory. Run it from a scratch directory with an empty assets/ subdirectory and pass absolute paths. The original inputs are not bundled, and new OSRM responses may differ. Check the compressed distances and run `node tests/dairy-drive.cjs` after rebuilding.

[Data licences](../THIRD_PARTY.md) · [Validation limits](../DEVELOPMENT.md#map-validation)
