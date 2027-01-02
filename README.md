# Across the Neman

An open-source, browser-based trucking simulator set in the Baltic region at the turn of the millennium. Built with Three.js and real-world geographic data.

Your shift starts on **1 January 2000**. Pick up mail in Pagėgiai and cross the Neman into Sovetsk, haul milk through Lumpėnai or deliver bread along snowy city streets. At each stop, pull into the service yard and line up with the loading bay.

The roads and buildings draw on OpenStreetMap, with elevations from Mapzen Terrain Tiles. Some rural stretches are compressed to keep trips short. The [mapping tools](docs/mapping.md) are included so you can edit the road network and rebuild the scenery.

![A Mercedes-Benz 814 E at the loading bay of the Pagėgiai post office](docs/pagegiai.png)

## Play offline

Download the game ZIP from the [latest release](https://github.com/CommanderCRM/across-the-neman/releases/latest), extract the entire folder and open **index.html** in a browser with WebGL 2. Keep the assets folder next to the HTML file. If you see package.json and src/ instead, follow the build instructions below.

Choose **English** or **Русский** at the top right of dispatch or in the pause menu. The [player guide](PLAY.txt) explains the controls and routes in English.

| Vehicle | Job |
| --- | --- |
| Mercedes-Benz 814 E | Carry mail from Pagėgiai to Sovetsk, with an optional return run |
| GAZ-53 tanker | Collect milk at the farm and deliver it to Vilkyškiai |
| GAZ-2705 van | Deliver mail to two businesses in Sovetsk |
| GAZ-3302 box truck | Deliver bread to three shops and return the empty trays |

For free driving, choose any vehicle and one of ten businesses. Press **F2** for dispatch, **M** for the map and **E** to handle cargo on a job.

Press **V** for the driver's seat. Hold **Z** to check the left mirror or **X** for the right one. Release the key to face the road. Mirror resolution and refresh rate are in the graphics menu.

Press **F** to switch between slush, packed snow, wet pavement and dry asphalt. The player's truck responds to wheel contact, braking and cargo. Try the same bend with an empty and a loaded milk tanker.

Share the road with six period passenger cars (VAZ-2106, VAZ-2109, VAZ-21099, Opel Kadett E estate, Passat B3 Variant and Audi 80 B4), vans, Mercedes-Benz 814 E postal trucks and GAZ-53 milk tankers. Two-way traffic serves Pagėgiai, Mikytai, Panemunė, Sovetsk, Lumpėnai and Vilkyškiai, including the bridge and checkpoint approaches. Watch for turn signals and listen for passing traffic from the cab or chase camera. Use Traffic density in the menu to adjust the flow or switch it off.

## Build from source

Install Node.js 24 or later and npm. The repository includes all game data.

```sh
npm ci
npm run build
```

Open **dist/index.html** directly. To create both ZIPs, install the zip command and run `npm run package`. The playable archive and the archive ending in `-source.zip` appear in releases/.

## Work on the game

[Contributing](CONTRIBUTING.md) · [Developer guide](DEVELOPMENT.md) · [Mapping](docs/mapping.md) · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md)

## Licensing

Original software and tools are available under [MIT](LICENSE). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](assets/ODbL.txt). The game ZIP includes the corresponding map data. See [third-party notices](THIRD_PARTY.md) for elevation, textures, audio, Three.js and redistribution details.

This is an independent project with no affiliation to the manufacturers or postal operators shown in the game.
