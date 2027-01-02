# Changelog

## 1.15.7 — Traffic stability

- Replaced the oversized distant milk truck with two lighter models based on the GAZ-53 dimensions. Separate approach and departure distances prevent rapid switching.
- Cars can restart once a vehicle turning from their approach has cleared their path. Drivers account for moving queues at the exit and give reversing trucks extra room at service entrances.

## 1.15.6 — Suspension and regional traffic

- All four trucks now sample the surface under each wheel. Payload affects ride height and settling time. The body pitches under braking, rolls in bends and responds to bridge joints and shoulders. The cab camera follows only part of the movement.
- Added Passat B3 Variant, Audi 80 B4 and VAZ-21099 profiles to the existing traffic mix. Near and distant models share proportions. Following distance and collisions use each car's length. F4 identifies the passenger car model.
- Traffic density settings and available delivery vehicles are unchanged.

## 1.15.5+fix.2 — Compact point reports

F4 copies a single JSON line in either language. It includes the selected object and point, vehicle and payload, road position, camera, weather, rendering settings and the latest FPS sample even when the counter is hidden.

## 1.15.5+fix.1 — Stable vehicle shadows

- Keep moving vehicles out of the cached distant shadow map. Nearby shadows still follow the vehicles every frame. This prevents a previous truck position from shading the rear doors in sunlight.
- Added an offline MSAA regression test for the westbound Mercedes near the milk route junction.

## 1.15.5 — Grip and road surfaces

- Linked the four weather settings to dry asphalt, slush, packed snow and wet asphalt. The weather button shows the current road condition. Road reflections follow the surface.
- Added a shared grip limit for turning, acceleration and braking. Tyre contact with the shoulder now uses all four wheel positions. Sliding affects the path, wheel speed and sound.
- Added longitudinal and lateral liquid motion to the loaded GAZ-53. Axles now sound the eleven bridge joints individually. Service yards add short sound reflections.

## 1.15.4 — Passing traffic

- Introduced three passenger car silhouettes inspired by the VAZ-2106, VAZ-2109 and Opel Kadett E estate. Their simplified models keep the same roof lines at a distance.
- Added blinking indicators, low beams, tail lamps, a separate brake light layer and pools of light on the road. Nearby vehicles follow the road grade and use contact shadows.
- Added stereo exhaust and tyre noise for passing vehicles with distance falloff, Doppler shift and quieter sound inside the cab. The existing sound switch controls the whole mix.

## 1.15.3 — Regional traffic

- Extended two-way traffic to six settlements, both highways, the bridge and checkpoint approaches. Drivers slow for bends, give way at junctions and react to reversing trucks near service entrances.
- Added vans, postal trucks and milk tankers to traffic. The menu saves four density options independently of graphics presets. Performance recordings include this setting.
- Added distance-based models and planning intervals, local neighbour searches and offline checks for the regional fleet.

## 1.15.2 — Traffic in Sovetsk

- Twelve sedans share a two-way street circuit with the player. They follow their lanes, slow for bends, brake behind other vehicles and wait for room beyond the Talakha Street junction.
- Added priority and yield signs, brake lights, vehicle contact and space for reversing at the print works. The older traffic outside the circuit remains decorative.
- Added simulations for all four approaches, queues, collisions and print yard manoeuvres, plus offline browser checks.

## 1.15.1 — Cab camera stability

Removed distance-based vertical oscillation from the cab camera and instruments. The road gradient and cornering roll still affect the view.

## 1.15.0 — Driving from the cab

- Replaced the flat dashboard with a left-hand driving position for the Mercedes-Benz 814 E, GAZ-53 and both GAZelles. Each cab family has its own windscreen, instrument cluster and wheel.
- Hold Z or X for a side view. Mirrors show the active body, traffic and loading bay. Change mirror resolution and refresh rate independently in graphics settings.
- Added sideMirrorCalls to F8 reports. The existing mirrorCalls column still measures river reflections.

## 1.14.6 — English interface

Added Russian and English selectors in dispatch and the pause menu. Switching languages preserves the current job, load and GPS destination. Localised the map, cargo actions, settings, diagnostics and accessible control labels. Roadside signs retain local spelling.

## 1.14.5 — Source distribution

- Added English documentation, the MIT software licence and a [resource inventory](THIRD_PARTY.md). Playable builds include the adapted database, source modules and attribution. Added OSRM to the on-screen credits.
- Main route, street and building imports default to map-output/. Review changes before moving them to assets/. Street and footprint extraction no longer needs an elevation tile.

## 1.14.4 — Map remaster

Rebuilt intersections, access roads and paths to building entrances. Added automated geometry and connectivity checks. See the [map guide](docs/mapping.md).

## 1.14.0–1.14.3 — City deliveries

Expanded Sovetsk, added free starts at businesses, introduced the GAZ-2705 mail van and GAZ-3302 bread truck, and moved deliveries to shared contracts. See [completed milestones](ROADMAP.md#completed-milestones).

## 1.13.3 — Engine synthesis

Cylinder pulses now drive idle and acceleration. The browser builds exhaust and mechanical layers on first use. Only the road and air-release samples remain from 1.13.2. The OM 366 uses firing order 1–5–3–6–2–4 and the ZMZ-53 uses 1–5–4–2–6–3–7–8. Delay and level differences model the two V8 exhaust banks. [Diesel reference](https://lume.ufrgs.br/bitstream/10183/13473/1/000645914.pdf#page=133) · [V8 reference](https://www.uazbuka.ru/lib/carb/carb126.pdf#page=7)

## 1.13.2 — Field recordings

Introduced four CC0 Freesound excerpts for diesel and V8 idle, rolling noise and pneumatic release. Later synthesis replaced the two idle recordings. See [current recording credits](THIRD_PARTY.md#sound).

## 1.13.1 — Truck audio

Audio starts with dispatch. N toggles the mix and V changes the acoustics. Local Web Audio layers cover acceleration, coasting, shifts, reverse, pavement and shoulder noise, braking and impacts. Estimated lateral acceleration drives sliding sound. Two early engine sounds generated in Sound were downmixed and looped with overlap. Gear and RPM follow handling and the tachometer. The references were the [OM 366 inline-six](https://www.camperonline.it/magazine/cataloghi/N%2BB-Listino-ClouL-1996.pdf#page=3) and [ZMZ-53 petrol V8](https://www.zr.ru/content/articles/934569-gaz-53-istoriya-gruzovika/).

## 1.13.0 — Floodplain and Mercedes-Benz 814 E

Fields gained tracks, furrows under snow, drainage swales, embankments, shelter belts, reeds, shrubs and dry grass. The two-axle box truck has a short cab, paired rear tyres, external tank and underslung spare. Revised acceleration and steering accompany the model.

A [1994 box truck](https://www.truck1.eu/trucks/box-trucks/mercedes-benz-814-e-box-with-laderbordwand-1000-kg-a976246.html) and [1996 chassis catalogue](https://www.camperonline.it/magazine/cataloghi/N%2BB-Listino-ClouL-1996.pdf#page=3) informed the design. The game uses a 4,250 mm wheelbase and 235/75 R17.5 tyres. The body, PAŠTAS livery and handling are adaptations. Historical use by the Lithuanian postal service in 2000 is unconfirmed.

## 1.12.10 — Leaving Pagėgiai

Four entrances share vertices with the highway. Curves share cross-sections. The right-hand exits now meet local streets with a snow island between them. Connected Sodų g. to the next street and removed barriers and markings across entrances. src/sedan.js supplies parked and moving saloons. Vans remain separate. tests/exit.cjs checks traffic dimensions and three clear-weather views.

## 1.12.9 — Dispatch and approaches

The simulation waits for a job selection. F2 reopens dispatch and Esc resumes driving. Floodplain houses and route 141 barns now share footprint, model and access coordinates. Entrances reach across shoulders to the asphalt. Levelled the base near Mikytai. tools/lanes.js groups streets by intersections and width, checks links up to 300 m against buildings and water, and flags disconnected streets.

## 1.12.8 — Places and streets

Linked town and business selectors served four businesses in three towns. Changing a GPS destination preserved cargo and job progress. Moved the GAZ-53 ladder uprights behind the tank. tools/lanes.js combined local roads with pedestrian approaches. src/lanes.js encoded roads, pavements and paths in the red, green and blue channels of each sector mask for both detail levels.

## 1.12.7 — Milk run

F2 switched job and truck. The two post offices kept indices 0 and 1, the farm and dairy gained indices 2 and 3. assets/dairy.json stores offsets from Mikytai, elevations, distance and building outlines. Sources include OpenStreetMap, the OSRM demo router and Mapzen Skadi. See tools/dairy.py and the extra Lumpėnai extract bounds 21.987,55.101,22.052,55.121. The rural section uses a 0.39 scale, smoothed profile and adapted bends. The farm and yards are stylised.

## 1.12.6 — Graphics controls and reports

src/graphics.js separates scale, antialiasing and effects. The WebGL canvas has no hardware antialiasing. MSAA uses four scene samples. Three.js FXAA runs after tone mapping. With screen effects and smoothing off, the renderer draws directly. Contact shadows reduce the weight of samples across large depth jumps. tests/graphics.cjs covers modes, reloads and portrait layout.

Report schema 3 preserves the first 13 columns. callbackLagMs compares performance.now at entry with the requestAnimationFrame timestamp. drawSubmitMs is part of cpuMs. rafMs includes every interval up to the next accepted frame, so its length is skippedRAF + 1. summary.callbacks counts callback intervals, timeSharePct groups active time by frame duration and unskippedLongMs totals intervals of at least 29 ms with no cap skips. These metrics cannot determine physical display latency or refresh.

## 1.12.5 — Frame timing and water

The limiter recalculates its deadline after browser delays. tests/detail.cjs covers 30–240 Hz and dropped callbacks. prepareRiver warms a 128 × 80 bridge target and the Water reflection buffer. The main and F4 cameras see layers 0 and 1. Reflections see layer 0. tests/perf.cjs compares water and ice programs on startup and first use. High quality uses six depth pairs for contact shadows and up to ten wet-road reflection steps.

Schema 2 preserved eight initial columns. cpuMs covers frame processing through draw submission, including driver stalls. waitMs covers the interval to the next accepted frame. gpuMs uses asynchronous EXT_disjoint_timer_query_webgl2 queries and may overlap both. Never sum all three. gpuTimer indicates extension support. Unavailable, pending or invalid GPU times are null. skippedRAF counts rejected callbacks. mirrorCalls counts river reflection draws within drawCalls. Zero can mean reuse or an absent pass.

## 1.12.4 — Drive reports

src/report.js records on request. Each rendered frame owns the interval to its successor, including cap skips. samples follows columns. settings.from is the first zero-based row with those settings. See legend for values. dtMs measures browser frame intervals.

Summary FPS divides interval count by total seconds. Percentiles use nearest rank rounded up. low1Fps requires 100 intervals. samples[summary.worstSampleIndex] identifies the longest pause. tests/report.cjs verifies download, excluded pauses, camera and cap changes, retry and fresh sessions.

## 1.12.3 — Frame pacing

src/pacing.js uses requestAnimationFrame time. Uncapped mode keeps a 60 FPS adaptation target. Auto reduces resolution and small-detail range after sustained shortfalls over 1.2 seconds. Recovery takes several stable windows. The horizon stays visible. Distant shadows refresh every 0.25 game seconds or after 6 m of movement. River reflections refresh after 1/24 s or significant camera changes. tests/perf.cjs compares 16 fixed-step cab frames on the road and bridge.

## 1.12.2 — Signs

src/signage.js draws faces on Canvas and builds thin panels with grey backs. Shapes and colours follow regional references. Street addresses use OSM data. tests/signs.cjs covers eight cab and close-up views. Approach and plate captures stay outside the release archives.

## 1.12.1 — Diagnostics

src/diagnostics.js measures rendered frames from requestAnimationFrame timestamps. Use pos(s) and the Three.js coordinate conversion in the [developer guide](DEVELOPMENT.md#reading-a-point-report) to locate a report.

## 1.12.0 — Buildings

src/architecture.js selects a building by footprint, floor count, district and index. src/facades.js generates surface textures and illuminated window masks. src/district.js manages local geometry.

## 1.11.1 — Distance and level of detail

Fog density and quality set a practical range of 175–650 game metres. Sector loading remains independent. Distant terrain preserves tile outlines with 240 triangles instead of 800.

After a test build, tests/render-load.cjs measures draw calls and triangles including shadows, reflections and postprocessing. It uses 17 ms steps, 800 × 500, snow, daytime and the second camera. It measures scene complexity. tests/detail.cjs checks seams, adaptation and elevations.

## 1.11.0 — Materials

src/materials.js handles trunk roads, side streets, postal yards, patchy snow, shoulders, snowbanks and oxidised metal. tests/check-stream.cjs captures surface views on slopes, at checkpoints, on the bridge and in town.

## 1.10.0 — Rendering

High quality passes linear colour and depth from engine.js to optics.js. EXT_color_buffer_float enables RGBA16F with RGBA8 as fallback. Asphalt alpha stores wetness for screen-space reflections. weather.js controls lighting, fog and headlights. Light quality uses direct rendering and distance fog. tests/check-stream.cjs captures time and weather combinations.
