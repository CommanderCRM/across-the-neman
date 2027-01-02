# Developer guide

Use Node.js 24+ and npm. The [player guide](PLAY.txt) covers the standalone ZIP. Source archives include dependency manifests, tests and these notes.

## Where to make changes

| Task | Starting points |
| --- | --- |
| Startup, local packets and sector selection | src/start.js, src/resources.js, src/stream.js |
| Truck dimensions, axles, acceleration and braking | src/vehicle-specs.js |
| Cab, box body, tanker and van | src/mb814.js, src/vehicles.js, src/tanker.js, src/gazelle.js |
| Road network and physics | src/network.js, src/physics.js |
| Map, routing and instruments | src/map.js, src/routing.js, src/instruments.js |
| Order and sequence of stops | src/contracts.js, src/orders.js, src/delivery.js |
| Sovetsk streets and service yards | src/sovetsk.js, src/city-roads.js, src/city-yards.js |
| Local lanes and paths | tools/lanes.js, src/lanes.js |
| Sector grid and streaming thresholds | src/world-config.js |
| Menus and controls | src/index.html, src/style.css, src/game.js |

Edit src/, tools/ and assets/. The build creates dist/ for release and .trial/ for tests. Only production JavaScript is minified. The production build copies the map inputs and local modules used by the sector and game bundles to map-source/ for offline access. See [licensing](THIRD_PARTY.md) before distributing a modified build.

## Interface language

Use the language selector in dispatch or the pause menu. Russian is the default. src/language.js reads and stores the preference under `neman.language` when local storage is available. A language change updates labels in place. Keep vehicle identifiers, place keys, route selection and the model/job fields of performance reports stable across languages.

Use data-en on static text elements in src/index.html. Keep nested controls outside those elements. Dynamic labels use tr() and the catalogue in src/english.js. Use onLanguageChange for labels that would otherwise stay stale while paused. Cargo quantities use language-specific number and plural forms. Physical signs and liveries retain their local spelling.

Run `node tests/language.cjs` after building to exercise switching and persistence in Chromium. Pass an extracted index.html path as the first argument to test an offline ZIP.

## Reading a point report

X and Y are map coordinates in game metres. X increases westward, Y southward and h measures elevation. Three.js uses `(x, h, -y)`. The point `(-610.34, -1994.83, 11.89)` becomes `new THREE.Vector3(-610.34, 11.89, 1994.83)`.

- `s` is the station along the compressed main road. Side roads inherit the station of their junction. Keep X and Y to locate a point precisely.
- `pos(s, offset)` uses positive offsets to the right when moving towards increasing s.
- `xy(origin, lateral, forward)` converts local offsets into world coordinates. `localXY` reverses the transformation. Heading t is in radians, with forward vector `(sin(t), cos(t))`.
- `near` finds the nearest terrain profile sample. Physics and GPS use `nearest` to project onto the closest graph edge.
- The profile in assets/route.json starts at −100 m in 5 m steps. Each row has X and Y followed by 21 height samples across the road. The centre is at zero-based index 12.

## Roads

In network.js, `edge` joins nodes, adds travel costs to both adjacency lists and indexes the segment spatially. Radius `r` measures pavement coverage. `driveRadius` can include a shoulder. Building footprints constrain motion separately. Check centrelines, surface joins, snowbank openings and bollards after editing a junction.

GPS measures travel cost along the graph to the chosen business. Costs account for compressed sections. Map length and displayed trip distance can therefore differ. Use stable place keys for jobs. Local lines from tools/lanes.js feed both map and ground rendering. A truck route also needs a graph edge.

## Vehicle geometry

Local −Z points towards the cab. Parts use metres. The mail truck's bodyPanel takes a centre, width, height, length and slope. Tank dimensions are independent of end caps and hoops. After a size change check collision margins, rear axle offset, wheelbase and each vehicle's halfTrack. Driving parameters use m/s², m/s and radians.

In primitives.js, `box(parent, color, x, y, z, width, height, depth, geometry, rotateZ, rotateX)` scales geometry about its centre. Static components can be batched. Moving components keep local transforms.

## Streaming and detail

tools/sectors.js divides the world into 480 × 480 m sectors. Each holds up to sixteen 120 m terrain tiles. A 6 m grid gives 21 × 21 vertices including edges. Heights are stored in millimetres. Coarse and full meshes share their boundaries to avoid cracks.

resources.js loads local script packets so file URLs work. stream.js measures distance to the nearest point of each sector square.

| Distance | Action |
| --- | --- |
| Up to 640 m | Load before opening dispatch |
| Up to 840 m | Fetch missing nearby sectors in the background |
| Beyond 1,060 m | Unload and release resources |

Weather and workload also affect visibility and detail. district.js constructs geometry and releases it on eviction. random.js provides separate deterministic sequences. Preserve call order within each sequence when visuals should stay unchanged.

## Local verification

Follow [the command list](CONTRIBUTING.md#local-checks). Run `npm run format` to apply Prettier to JS, HTML and CSS including tests and build scripts. Python 3.10+ and external extracts are only needed for geography import. Optional checks include `ruff check tools` and `ruff format --check tools`.

### Comparing two versions

Run the first pair of commands in the reference tree and the second in the candidate tree. Use sibling checkouts and separate output directories.

```sh
node tools/build.cjs --test
node tests/visual.cjs ../reference

node tools/build.cjs --test
node tests/visual.cjs ../candidate ../reference
```

For 1.12.10, invoke the newer tests/visual.cjs by absolute path from the older project root. Keep Chromium, fonts and graphics driver consistent. The script fixes the viewport, frame step, random seed and version text. It compares ten complete PNGs and exits with the mismatched names on failure.

## Landscape and Mercedes chassis

Version 1.13.0 introduced terrainCoverage in src/world-config.js. Rectangles in districts use west, east, north and south in metres. They extend terrain generation beyond the route corridor. Supply new streets, addresses and elevation data separately.

Keep the parcel formula and 184 m interval in src/landscape.js in sync with the fields shader in src/materials.js. Added relief fades to zero within 13 m of the closest route sample.

In tools/sectors.js, tiles contain coordinates, millimetre elevations and a 0–255 field mask. Each cover entry stores species, X, Y, ground elevation and plant height in metres. The fourth trees value supplies the base elevation for distant tree belts. Near trees retain their three-value format.

src/mb814.js builds the cab and chassis. src/vehicles.js adds the box and switches vehicles. Wheel positions, tyre radius and handling live in src/vehicle-specs.js. Run tests/exit.cjs on the test build to capture the postal and fields views.

## Audio

### Current synthesis

Since 1.13.3, synthesize in src/combustion.js creates 40 four-stroke cycles at 1,200 RPM. Mechanical and exhaust layers have equal length. Pulse tails wrap to the start. In src/soundscape.js both layers play at current RPM divided by reference RPM. src/drivetrain.js derives load from throttle, slope, direction, shifts and tanker payload. Index zero of rates is reverse. The tachometer and audio share RPM calculations even while muted.

src/physics.js reports impactSpeed immediately before a blocked move and shoulder as the fraction of track outside the pavement. These are sound inputs. src/audio.js handles resources, pause and volume. The mixer combines engine, exhaust, transmission, road and short events. Cab filtering precedes the master compressor.

Reference playback in Chromium suggested peaks near 47 and 93 Hz at 9–12 seconds in the Mercedes clip. The first eight seconds of the GAZ-53 clips had energy around 110–170 and 540–620 Hz. Ambient noise limits these observations. They cannot establish exact RPM, pressures or pipe lengths. [Mercedes reference](https://www.youtube.com/watch?v=d9qgLXwQyEI) · [GAZ-53 reference A](https://www.youtube.com/watch?v=Y06GKM5Cpok) · [GAZ-53 reference B](https://www.youtube.com/watch?v=uhQNvOU-6rs)

### Historical sample layers

Version 1.13.1 streamed five-second mono 24 kHz PCM16 om366 and zmz53 loops, caching decoded buffers per session. In 1.13.2, idle and power used sine/cosine crossfades driven by speed and load. The old dieselIdle excerpt started at 3.3 s and lasted 5 s. v8Idle started at 14.55 s and lasted 3.2 s. Crossfades lasted 0.35 s. Only rolling and airRelease remain. Road playback follows speed. Air release plays once after braking or stopping. See [sample provenance](THIRD_PARTY.md#sound).

### Audio checks

After a normal build, run `node tests/sound.cjs`. It checks harmonics, hill load, resources and output in OfflineAudioContext. Set NEMAN_CAPTURE to an existing directory to save mono 24 kHz s16le PCM. tests/browser.cjs checks the live signal after compression, N mute and map pause.

## Sovetsk

Version 1.14.0 offered two jobs and an empty city drive. orders.js resolves place keys to map indices at startup. The former city mode advanced with E only when stopped in the correct bay. exitVia indicates departure direction. Leaving the planned route or choosing another place triggers a shortest-path search.

### Geography and assumptions

[OpenStreetMap around Sovetsk](https://www.openstreetmap.org/#map=16/55.0823/21.8936) supplies street geometry. Example way IDs include Gagarina 757910070, Goncharova 67826886, Baumana 187771198 and 193110366, Talakha 187771215 and 187771216, Komsomolskaya 68020519 and Studencheskaya 192217074. Elevations are smoothed between nodes and anchored to the main road because adjacent urban samples from N55E021 vary sharply.

A [period photograph](https://etoretro.ru/pic237639.htm) and [pedestrian street description](https://autotravel.ru/otklik.php/20077) informed Pobedy Street. Way 1085809723 was residential in the extract. Trucks avoid it while retaining post office access. Historical one-way rules, pedestrian limits and yard access in winter 2000 remain uncertain. Game streets run both ways. The print works and warehouse are fictional. Generic façades use procedural floor counts where data is missing.

### City tests and rendering cost

Run `node tests/city.cjs` to check six directions between three sites, deviations, circuit segments and yard manoeuvres. Some manoeuvres use preset starting positions. After a test build, run tests/city-browser.cjs for dispatch and the map, then tests/city-load.cjs in each checkout. Street segments belong to sectors by midpoint. Their geometry unloads with the district while service locations and the graph remain available to GPS.

Historical means over 16 renders after loading each site in offline Chromium with SwiftShader, 1024 × 640, cab view and 600 m range. These counts describe scene complexity. They do not measure real GPU speed or driving stalls.

| Station | Draw calls 1.13.3 → 1.14.0 | Triangles 1.13.3 → 1.14.0 |
| --- | ---: | ---: |
| Bridge (2670) | 737 → 743 | 323,333 → 337,883 |
| Talakha (3866) | 550 → 586 | 228,136 → 264,608 |
| Post office (4032) | 441 → 391 | 156,349 → 199,913 |
| Sector edge x = 960 (4104) | 350 → 333 | 130,072 → 157,914 |

Geometry near the post office increased by about 28%. Small façade details use 60 m groups and disappear 105 m from the group boundary. Building range stayed unchanged.

## Free driving and dispatch

Version 1.14.1 removed the dedicated city loop. Free driving keeps a single starting business in the itinerary. src/places.js uses the same town and location data for dispatch and GPS. Starting applies the selection. Esc preserves the current vehicle, position and load. A reset targets the second stop when present, otherwise it clears the route. The initial test matrix covered two trucks at six businesses. It now covers four trucks at ten businesses.

The four job selectors in src/game.js share a row index into orders. Free driving selects the vehicle and business independently. F8 reports record model and job.

## GAZ-2705 and city mail

The post office appears at both ends of the itinerary. Stage identifies the next action. The initial load equals the sum of the drops. Confirm both handovers and return to the post office to increment the trip count. A manual GPS choice leaves the job stage unchanged. The city route can prefer an alternative exit via an adjacent block. Free driving disables that preference.

The [1995–2002 three-seat GAZ-2705 with ZMZ-4026](https://www.drom.ru/catalog/lcv/gaz/gazelle/272216/) measures 5.47 × 2.075 × 2.20 m. Wheelbase is 2.90 m, front and rear track 1.70 and 1.56 m. An [early body photograph](https://oldcarfoto.ru/photo/111441/) informed the proportions. Estimated overhangs are 0.99 and 1.58 m, wheel radius 0.345 m. Livery, plate, load, handling and gear ratios are fictional. Edit geometry in src/gazelle.js and axle positions and bounds in src/vehicle-specs.js.

The inline-four petrol profile uses [firing order 1–2–4–3](https://auto.kombat.com.ua/dvigatel-zmz-4025-i-zmz-4026-gazel-gaz-3302-gaz-2705-obshhee-ustroystvo/), individual resonances, idle speed, five forward gears and reverse. Web Audio generates the engine sound.

## Bread and shared contracts

In src/contracts.js each stop defines a site key, load change and optional action label. Positive quantities load the vehicle, negative quantities unload it. Bread and empties change hands in one action. Mail allows a return job at the destination. Milk requires a new pickup at the farm. City circuits finish on confirmation at the starting depot.

src/companies.js links sites, regions and GPS nodes. src/cargo.js defines units, nominal weight and body type. src/orders.js checks compatibility, locations and balance and computes the load at each stage. src/delivery.js checks position, speed and pause state. The fraction of maximum job payload interpolates acceleration and braking. This approximates mass effects. The GAZ-3302 shares a cab and engine profile with the GAZ-2705 but has a different cargo body.

Additional footprints come from a local OSM snapshot. See [import instructions](docs/mapping.md). Street layouts, storeys and yards are simplified. A [2006 document](https://www.garant.ru/hotlaw/kaliningrad/144495/) informed the bakery address. A [current shop](https://api.spar-online.ru/contacts/stores/1177/) locates Gagarina Street and a [body reference](https://www.26auto.ru/gaz/lmg/gmd04/gaz3302fh/) informed the sections. Receiving bays, livery, weights and holiday shifts are fictional.

Run `node tests/city.cjs` to drive both city circuits without moving the truck between stops. Run `node tools/build.cjs --test && node tests/gazelle.cjs` for Chromium checks that place the truck at each bay. These cover automatic selection, cab view, keyboard and screen actions, wrong yards, repeated actions, restart and free driving.

## Map generation

The [map guide](docs/mapping.md) covers the inputs. tools/infill.py adds streets and paths in the uncompressed area. It skips known post-1999 additions, private access, bridges, tunnels, area features and duplicate lines. Most features lack reliable construction dates.

- tools/lanes.js joins road fragments, chooses a façade entrance and searches for straight or bent approaches. Later passes can reuse earlier paths. tools/gardens.js leaves gate openings. architecture.js and sectors.js choose building types, floors, roofs and materials.
- tools/roadworks.js samples shoulders 8.6 m from the centreline. It rejects nearly parallel roads and occupied yards, then cuts kerbs and outlines entrances. Sovetsk junctions use shared central polygons. Mikytai fork triangles join metre-spaced samples. The bridge, checkpoints and difficult Pagėgiai joins have local adjustments.
- tools/sectors.js assigns the results to sectors. src/city-roads.js lowers ramp ends using the same triangles as the terrain. src/district.js assembles entrances and fences. Rebuild after changing source data.

## Map validation

`npm run map:check` writes map-report.json and fails on errors. It checks graph and local street connectivity, edge costs, grades above 10%, degenerate or inverted junction triangles and overlapping cuts. Façade and straight yard checks sample at intervals of at most 0.5 m. Three samples along the outer ramp edge flag height differences over 1.6 m. These are thresholds for finding outliers on this map.

The access count means a path connects a façade to a street or shared trail. Many paths are pedestrian only. Visual intersections still need review. Use tests/map-audit.cjs for negative cases and journey.cjs, dairy-drive.cjs and city.cjs for physics and deliveries.

Run `node tools/build.cjs --test` then `node tests/remaster.cjs views`. The output contains 14 images and render.json. Calls and triangles are measured with the normal camera before switching to overhead views. Measure player FPS separately with F8.

## Additional visual references

The [Pagėgiai post office](https://www.info.lt/imones/Pag%C4%97gi%C5%B3-pa%C5%A1tas/2059480) at Vilniaus g. 26 informed the starting location. The project also consulted [Tilsit photographs](https://www.kuzmitch.ru/tilsit/go/tilsit-17.html), [a bridge illustration](https://cbr.ru/cash_circulation/memorable_coins/coins_base/ShowCoins/?cat_num=5111-0362), [Sovetsk photographs](https://www.gw2ru.com/education/238448-sovetsk-in-3-russian-words) and [Lithuanian road regulations](https://www.e-tar.lt/rs/legalact/TAR.6843273ED80A/). These links document design research. No rights to the linked material are implied.

## Driver view in 1.15.0

The world and the interior use the same vertical field of view and head angles. src/seat.js holds the eye position, glazing and mirror mounts in metres relative to each truck. The geometry follows the game's exterior models. The viewpoint and trim are approximations. Use the same seat for both GAZelles. Their rear bodies come from the active exterior mesh.

The instrument layouts draw on the [Mercedes 814 cluster](https://www.njuskalo.hr/mali-kamioni/mercedes-814-oglas-2522334), [GAZ-53 cab](https://t-magazine.ru/pages/gaz53/) and [early GAZelle instruments](https://www.gazelleclub.ru/forum/topic/58879-priborka-gazelsobol-do-2002-gv-bu-moskva/). The separate tachometer on the GAZ-53 is an imagined retrofit. No reference photos are distributed.

src/cab.js draws a separate near-field scene after the road pass. src/mirrors.js temporarily restores the active truck and uses flat water and existing shadows. The F8 sideMirrorCalls column counts draw calls for the side views. A zero means the mirrors were disabled, out of view or reusing their last frame.

After building with node tools/build.cjs --test, run node tests/cab.cjs for cab views and reversing at both postal yards. This test places the truck on the approach to each bay. The independent node tests/journey.cjs simulation drives the full road in both directions. Run node tests/cab-cost.cjs to compare F8 draw counts during identical short drives with a fixed simulation clock. Measure physical frame rates separately on the target machine.
