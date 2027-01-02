const es = require('esbuild');
const js = es.buildSync({
  stdin: {
    contents:
      "import {setRoadWeather} from './src/grip.js';setRoadWeather(forecast);require('./tests/dairy-drive.js');",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const run = new Function('require', 'forecast', js);
for (const forecast of [0, 1, 2, 3]) {
  run(require, forecast);
}
