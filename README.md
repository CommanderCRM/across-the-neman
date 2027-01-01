# Across the Neman

A winter trucking simulator for the browser. Start your shift on 1 January 2000, collect mail in Pagėgiai, haul milk through Lumpėnai or deliver bread along the snowy streets of Sovetsk. Choose **English** or **Русский** at the top right of dispatch or in the pause menu. The [player guide](PLAY.txt) explains the controls and routes in English.

![A Mercedes-Benz 814 E at the loading bay of the Pagėgiai post office](docs/pagegiai.png)

## Play offline

Extract the entire game ZIP and open **index.html** in a browser with WebGL 2. Keep the assets folder next to the HTML file. If you see package.json and src/ instead, follow the build instructions below.

| Vehicle | Job |
| --- | --- |
| Mercedes-Benz 814 E | Carry mail from Pagėgiai to Sovetsk, with an optional return run |
| GAZ-53 tanker | Collect milk at the farm and deliver it to Vilkyškiai |
| GAZ-2705 van | Deliver mail to two businesses in Sovetsk |
| GAZ-3302 box truck | Deliver bread to three shops and return the empty trays |

For free driving, choose any vehicle and one of ten businesses. Press **F2** for dispatch, **M** for the map and **E** to handle cargo on a job.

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
