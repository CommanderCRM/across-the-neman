const es = require('esbuild');
const js = es.buildSync({
  entryPoints: ['tests/dairy-drive.js'],
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
new Function('require', js)(require);
