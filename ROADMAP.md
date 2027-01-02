# Across the Neman roadmap

**Current release — [1.15.7](https://github.com/CommanderCRM/across-the-neman/releases/tag/v1.15.7)**

**Next — 1.16.0, holiday morning and street life.**

Across the Neman is a browser-based trucking simulator set in the Baltic region on 1 January 2000. The near-term goal is to make the existing routes more satisfying to drive. Regional expansion follows once longer trips can stream reliably and each new town has a delivery worth making.

## What you can play today

The offline ZIP includes four trucks, four jobs and free driving from ten businesses. Take mail from Pagėgiai to Sovetsk and back, collect milk for Vilkyškiai, deliver city mail or exchange bread trays at three shops. Dispatch, GPS and driving instructions support English and Russian. Signs keep their local spelling.

The game includes three 3D cab interiors. Hold Z or X to glance at a side mirror. Traffic reacts to the truck on the main roads and selected city streets. The [mapping tools](docs/mapping.md) already build sectors, connect local streets and check the road network. The [release](https://github.com/CommanderCRM/across-the-neman/releases/latest) includes the game, source and checksums.

## 1.15 — Driving the truck

### 1.15.0 — Cab and mirrors

**Player test:** collect mail in Pagėgiai, cross the bridge, reverse into the Sovetsk post office bay using the mirrors and deliver the return load without leaving the cab.

Added vehicle-specific glazing, steering wheels, instruments, automatic lighting and wipers. Mirror quality and refresh rate have separate controls. Repeat the player test with an F8 recording to evaluate frame pacing on real hardware. Suspension was added in 1.15.6.

### 1.15.1 — Cab camera stability

Removed speed-dependent vertical shake from all four cabs. The Mercedes regression test accelerates past 50 km/h on two road sections and the bridge.

### 1.15.2–1.15.7 — Traffic, grip and suspension

| Version | Work | Acceptance drive |
| --- | --- | --- |
| 1.15.2 | Added two-way traffic through the Talakha junction, priority signs, following distance, braking and collisions. | Approach from each direction, stop in traffic and turn into a yard. Check that vehicles yield, clear the junction and leave room to reverse. |
| 1.15.3 | Regional traffic, turning movements, shared freight models and four density options. | Drive both corridors and the bridge. Check queues, service entrances and distant models. |
| 1.15.4 | Added three period car profiles, turn signals, low beams, tail lamps and stereo passing sounds. | Check turns, mirrors, lighting and sound from both the cab and the chase camera. |
| 1.15.5 | Added grip for four weather settings, shoulder contact, tanker inertia, slip-driven sound, bridge joints and yard reflections. | Compare loaded and empty braking on the same stretch. Recover from a brief shoulder excursion without hitting a small roadside marker. |
| 1.15.6 | Added suspension travel, load-dependent body movement, filtered cab movement and three more passenger cars. | Cross the Pagėgiai junctions and bridge approaches in a loaded tanker and an empty van. Check tyre contact and camera stability. |
| 1.15.7 | Added an intermediate tanker model and earlier queue release after turns. | Approach a tanker and follow a turning car through a junction. |

The first group draws on the VAZ-2106, VAZ-2109 and Opel Kadett E estate. 1.15.6 adds the Passat B3 Variant, Audi 80 B4 and VAZ-21099. Future candidates include the W124, Volga, KamAZ, MAZ and Ikarus. Compare proportions and distant meshes before adding more models.

## 1.16 — New Year's morning and longer journeys

### Historical references for Sovetsk

- **1.16.0 — Retail and street life.** Use Buchhofer and Kornejewez (1998), [figure 4 on page 29 and the discussion on page 30](https://d-nb.info/1192196414/34#page=6), to guide shopfront density around Pobedy Street and Shevchenko Square, market stalls and kiosks near the station. The field survey dates from September 1996. Verify individual names, goods, delivery entrances and New Year opening hours independently.
- **1.16.1 — Street layout.** Compare the [1995 bilingual plan, Bildarchiv Ostpreußen 3114](https://www.bildarchiv-ostpreussen.de/cgi-bin/bildarchiv/suche/show_karteninfos.cgi?id=3114&typ=o) with the current OSM geometry. Start with Pobedy and Lenina, the station and market approaches. Record discrepancies before changing the road graph. Recheck GPS and yard access after each edit.
- **1.16.2 — Mapping tools.** Track the reference date, source link and confidence separately for each proposed site and street change. Treat both maps as historical evidence with gaps before 1 January 2000. Keep scans out of the distribution and check reuse terms before digitising any geometry.

### Release sequence

- **1.16.0 — Holiday morning.** Add light traffic, frost on vehicles, exhaust, chimney smoke, window decorations, fireworks debris and late-1990s advertising. Check both countries by day and night, in fog and snow. Give each working business a plausible holiday receiving arrangement.
- **1.16.1 — Landscape.** Refine light, materials and vegetation. Compare the floodplain, village approaches, industrial yards and town centre from the cab at the same time of day.
- **1.16.2 — Regional streaming.** Keep one GPS graph across regions. Prefetch the next road section and release distant geometry. Test turning back across a region boundary and rerouting after a missed turn. Document how to regenerate the milk corridor and distinguish the shipped snapshot from newly imported data.
- **1.16.3 — Endurance.** Repeat an out-and-back drive through several sector loads. Compare frame times and memory after each return. Investigate sustained growth, missing roads and visible loading stalls before extending the network.

## 1.17 — Dispatch and shifts

**1.17.0 — Job selection.** Filter by town, cargo, truck, distance and stop count. Show the delivery sequence and return requirements before departure. Keep independent free driving from any business.

**1.17.1 — A working shift.** Optionally continue the Mercedes mail delivery in the GAZ-2705 at the same Sovetsk post office. Save the vehicle, cargo, next stop and completed deliveries locally. Keep a separate shift reset and direct access to every job. Test reloads, unavailable storage and migration from earlier versions.

## 1.18–1.24 — Around the Curonian Lagoon

The first regional network links Sovetsk and Neman with Klaipėda and Zelenogradsk. Start with a short extension to Neman to test the full process before building longer corridors. The order below is provisional. The depots and jobs are design proposals, not verified historical businesses.

| Version | Proposed corridor or area | First job to prototype |
| --- | --- | --- |
| 1.18 | Sovetsk → Neman | Take mail to a second post office and collect a return load. Test two distinct yard layouts. |
| 1.19 | Pagėgiai → Šilutė | Collect milk at multiple farms with a shared tanker capacity. |
| 1.20 | Sovetsk → Slavsk → Bolshakovo | Extend the bread route to rural shops and account for empty trays at each stop. |
| 1.21 | Polessk and Guryevsk | Transfer mail between depots, then switch to a smaller van for local drops. |
| 1.22 | Zelenogradsk | Deliver bread to coastal shops with limited unloading space. |
| 1.23 | Šilutė → Klaipėda | Take an intercity mail load to a sorting depot and distribute it around the city. |
| 1.24 | Curonian Spit and ferry | Complete a through delivery with ferry boarding, disembarkation and uninterrupted GPS and cargo state. |

For each corridor, record real road distance, compressed driving distance and expected trip time separately. Verify period roads and access points, mark fictional details and document source licences. Build a connected road, working depots and one complete job before filling in scenery. Verify the return trip, free starts, route recovery and repeated sector loading.

Kaliningrad and Kaunas remain candidates beyond the first regional network.

## 2.0 — Readiness

Drive every job in each supported direction. Test vehicle changes, navigation, saves, sound, long trips with city reloads, offline ZIP startup and source builds. Choose further areas according to the new jobs they enable.

## Release checks

- Preserve offline startup, separate source archives and instructions. Avoid runtime downloads.
- Exercise existing routes and the new scenario. Compare views near Pagėgiai at s≈428, 492 and 540, the floodplain, both checkpoints, bridge, post office and milk route.
- Compare F8 reports using the same route, weather, camera and resolution. Track median and p95 frame time, 1% lows, pauses over 50 ms and sector loading. Aim for steady 60 FPS on the agreed profile. Record browser power saving and display refresh.
- Report automated Chromium tests separately from manual Safari and Yandex Browser checks. Record provenance, licensing and artistic assumptions for new assets.
- Switch languages mid-job and verify the load, GPS destination, action labels and selected vehicle. Test both a fresh profile and blocked browser storage.
- Follow the [local checks](CONTRIBUTING.md#local-checks). Verify both ZIPs, the map database, attribution, checksums and the English player guide. Keep screenshots representative of the current release.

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
