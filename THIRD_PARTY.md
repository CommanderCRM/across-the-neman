# Data, assets and third-party notices

Across the Neman is an independent simulation. Vehicle manufacturers, postal operators and other organisations depicted in the game do not sponsor or endorse this project. The [MIT licence](LICENSE) covers the original software, tools and documentation. It grants no rights to third-party names or marks. The following terms apply to the bundled materials.

## Map database

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted geographic database is distributed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The data include filtered roads, simplified outlines, projected and compressed coordinates, a routing graph, and local edits to intersections, entrances and buildings.

**Where to get the data.** The playable ZIP includes the machine-readable database and source modules in `map-source/`. In the source archive or Git checkout, use the same paths from the project root. Keep `assets/ODbL.txt` with these data. If you republish a build, keep the matching data available without charge online, retain the in-game attribution and follow sections 4.2–4.6 of the licence for your changes. The JavaScript and Python implementations in the source distribution are MIT-licensed. Geographic data embedded in them remain subject to the database terms.

| Path | Contents |
| --- | --- |
| assets/route.json | Main route, building outlines, roads and height samples |
| assets/addresses.json | Addresses keyed to buildings |
| assets/gps.json | Road and navigation features |
| assets/dairy.json | Eastern route from [OSRM](https://project-osrm.org/) directions and OSM extracts, with elevation |
| assets/sovetsk.json | Additional building outlines |
| assets/infill.json | Local streets and paths |
| src/ and tools/ | Hand-edited geography, road construction and sector generation. The source distribution also contains the Python importers |

Mapzen Terrain Tiles, [Skadi N55E021](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N55/N55E021.hgt.gz) and [N55E022](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N55/N55E022.hgt.gz). Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global GMTED2010 and SRTM data courtesy of the U.S. Geological Survey. Global ETOPO1 data from NOAA. The game samples and smooths elevations. See [Mapzen's source and attribution notes](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

## Renderer

Three.js r170 and its bundled add-ons, © 2010–2024 three.js authors, [MIT](https://github.com/mrdoob/three.js/blob/r170/LICENSE). The game includes THREE-LICENSE.txt. In a source checkout, npm ci installs the same notice at node_modules/three/LICENSE. The build and test dependencies listed in package-lock.json run locally and are not shipped as installed packages.

## Textures and environment

[Poly Haven assets](https://polyhaven.com/license) are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The nine original files below were matched by checksum against the publisher's file metadata. Names in the first column are relative to assets/.

| Files | Asset | Publisher metadata |
| --- | --- | --- |
| snow_field_2_puresky_hdri.hdr | [Snow Field 2](https://polyhaven.com/a/snow_field_2_puresky) | [HDR](https://api.polyhaven.com/files/snow_field_2_puresky) |
| snow_02_Diffuse.jpg, snow_02_nor_gl.jpg | [Snow 02](https://polyhaven.com/a/snow_02) | [Maps](https://api.polyhaven.com/files/snow_02) |
| asphalt_snow_Diffuse.jpg | [Asphalt Snow](https://polyhaven.com/a/asphalt_snow) | [Maps](https://api.polyhaven.com/files/asphalt_snow) |
| worn_asphalt_Diffuse.jpg, worn_asphalt_Rough.jpg, worn_asphalt_nor_gl.jpg | [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) | [Maps](https://api.polyhaven.com/files/worn_asphalt) |
| bark_willow_Diffuse.jpg | [Bark Willow](https://polyhaven.com/a/bark_willow) | [Maps](https://api.polyhaven.com/files/bark_willow) |
| withered_grass_Diffuse.jpg | [Withered Grass](https://polyhaven.com/a/withered_grass) | [Maps](https://api.polyhaven.com/files/withered_grass) |

## Sound

The following Freesound recordings are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Both WAVs were reproduced byte for byte from the retained high-quality MP3 previews. Both use a mono 24 kHz mix with filtering and gain adjustment.

- assets/rolling.wav — [Inside Car Noise While Driving](https://freesound.org/people/jackthemurray/sounds/439311/) by jackthemurray. Six-second loop from 3 seconds, 32–1800 Hz, with a 350 ms crossfade.
- assets/airRelease.wav — [air_brakes_loud_fade_out](https://freesound.org/people/rabbydaw/sounds/504865/) by rabbydaw. First 1.35 seconds, 480–10500 Hz, with an attack and fade.

Engine sounds are synthesised at runtime. The videos and photographs referenced in the manuals are research references only. The repository does not include their recordings or images.
