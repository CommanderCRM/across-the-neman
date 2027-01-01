# Across the Neman roadmap

**Next milestone: the driver's workplace in 1.15.0**, starting with the Mercedes-Benz 814 E. Later milestones describe the intended order of work. Scope can change as we test new routes.

## Current release

On 1 January 2000, four trucks serve ten businesses. Lithuanian and Russian locations retain their local spellings in the game. Dispatch supports four jobs and free driving. Choose a town and a business on the full map, follow GPS directions, then manoeuvre into the service yard. Roads and shoulders allow free steering.

The winter landscape includes regional signs and façades. The Mercedes gained a revised chassis and body in 1.13.0. Versions 1.13.1–1.13.3 added road audio and engine synthesis driven by RPM, gear and load. Offline ZIPs include sector streaming, multiple levels of detail, graphics settings, an FPS display, point selection and performance recording.

## Completed milestones

### 1.14.0 — Sovetsk

The first city pass added about 2.85 km of side streets including replacements for dead ends. A 1.61 km circuit links two fictional service yards. Free driving initially started at the post office in the Mercedes. The centre uses drains and manholes. Ditches and culverts belong on rural sections. Historical traffic rules remain uncertain.

The original city checklist remains useful for future expansions.

1. Separate vehicles, cargo, places and stop order. Check loading, return mail and GPS on existing jobs before expanding the network.
2. Compare the bridge approach, post office and Pobedy, Talakha, Gagarina, Baumana and Goncharova streets against maps and period photos. Mark fictional depots and reconstructed access roads.
3. Build a circuit with two different unloading manoeuvres. Match surface, graph, navigation and collisions. Test tight turns, reversing and rerouting.
4. Mix pre-war façades, five-storey blocks, garages and yards. Place footways, parking, gates, cables, snowbanks and drains where they fit.
5. Extend terrainCoverage.districts, elevations, buildings and streets. Compare bridge, centre and sector-boundary loads on the same hardware and settings.
6. Recheck both intercity jobs, yard access, navigation and streaming after a return visit.

### 1.14.1 — Free driving

The dedicated Sovetsk scenario gave way to independent truck and starting location choices. Both original vehicles could start from all six sites. The city yards remained available on the map.

### 1.14.2 — GAZ-2705 and city mail

Four linked fields select a fixed job. The late-1990s panel van has its own sound, dimensions and handling. Load ten bags, make two drops and return to the shared post office. Each stop updates the remaining load and GPS. The route can start independently of the Mercedes job. Test starting, reversing, coasting, engine load, stop order and wrong-yard handling.

### 1.14.3 — Bread deliveries

The GAZ-3302 exchanges 48 trays at three shops before returning to the bakery. Shared definitions now describe loads, depots and orders.

### 1.14.4 — Map tools and remaster

The combined map update covered Pagėgiai, Mikytai, Panemunė, Lumpėnai, Vilkyškiai and Sovetsk. It introduced junction surfaces, flared entrances, paths to buildings and an automated map audit. The bridge gained reflectors and drainage. Both checkpoints gained inspection aprons.

### 1.14.5 — Source distribution

Local builds, import documentation, software licensing and asset notices. The playable ZIP includes a machine-readable copy of the map.

### 1.14.6 — English interface

Added live language switching to dispatch and the pause menu. The same offline ZIP supports both languages.

## Planned milestones

### 1.15 — Vehicles and handling

- **1.15.0 — Cab.** Build a three-dimensional Mercedes cab with instruments, reversing mirrors, lights, wipers and suspension. Add mirror quality settings. Reuse shared systems for the GAZ-53 and GAZelle with separate seating positions and dashboards.
- **1.15.1 — Traffic.** Test lanes, priority, spacing, stopping and collisions at one urban junction. Expand to the town and highway in small batches. Candidates include the Passat B3/B4, Audi 80, Kadett, W124, VAZ-2106/2109/21099, Volga, KamAZ, MAZ and Ikarus. Check proportions and distant meshes.
- **1.15.2 — Grip and sound.** Distinguish wet pavement, snow and shoulders. Check stopping distance, roll and tanker inertia. Drive tyre squeal from wheel slip. Add passing vehicles, bridge joints and yard acoustics. Keep shoulder recovery possible.
- **1.15.3 — Suspension.** Tune body roll and response to uneven surfaces.

### 1.16 — New Year's morning and world scale

- **1.16.0.** Add light holiday traffic, frost on vehicles, exhaust, chimney smoke, window decorations, fireworks debris and late-1990s advertising. Check both countries by day and night, in fog and snow. Give each working business a plausible holiday receiving arrangement.
- **1.16.1.** Refine materials, light and vegetation.
- **1.16.2.** Stream regions with shared navigation, prefetching and memory release.
- **1.16.3.** Test long journeys, frame pacing and sustained load.

### 1.17 — Dispatch and shifts

Filter jobs by town, cargo, truck, distance and stop count. Keep independent depot starts. In 1.17.1, save progress locally, add a shift reset and optionally link intercity and local mail. Keep every job immediately available. Test reloads, unavailable storage and migration from earlier versions.

### 1.18–1.24 — Around the Curonian Lagoon

| Version | Proposed area |
| --- | --- |
| 1.18 | Neman |
| 1.19 | Šilutė |
| 1.20 | Slavsk and Bolshakovo |
| 1.21 | Polessk and Guryevsk |
| 1.22 | Zelenogradsk |
| 1.23 | Klaipėda |
| 1.24 | Curonian Spit and ferry |

Kaliningrad and Kaunas are beyond the first regional expansion.

### 2.0 — Readiness

Drive every job in each supported direction. Test vehicle changes, navigation, saves, sound, long trips with city reloads, offline ZIP startup and source builds. Choose further areas according to the new jobs they enable.

## Release checks

- Preserve offline startup, separate source archives and instructions. Avoid runtime downloads.
- Exercise existing routes and the new scenario. Compare views near Pagėgiai at s≈428, 492 and 540, the floodplain, both checkpoints, bridge, post office and milk route.
- Compare F8 reports using the same route, weather, camera and resolution. Track median and p95 frame time, 1% lows, pauses over 50 ms and sector loading. Aim for steady 60 FPS on the agreed profile. Record browser power saving and display refresh.
- Report automated Chromium tests separately from manual Safari and Yandex Browser checks. Record provenance, licensing and artistic assumptions for new assets.
