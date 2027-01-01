const es = require('esbuild');
const js = es.buildSync({
  entryPoints: ['tests/routes.js'],
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const routes = {};
new Function('module', 'require', js)(routes, require);
routes.exports.suite().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
